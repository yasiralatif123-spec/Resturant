import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase, TABLE_NAME } from '../supabaseClient';
import { OrdersContext } from './ordersContextInstance';

const SOUND_PREF_KEY = 'order-alert-sound-enabled';
const POLL_LIMIT = 10;

function getInitialSoundEnabled() {
  try {
    const saved = localStorage.getItem(SOUND_PREF_KEY);
    if (saved === 'true') return true;
    if (saved === 'false') return false;
  } catch {
    // ignore storage errors
  }
  return false;
}

function playBeep(audioCtxRef) {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioContextClass();
    }

    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const gain = ctx.createGain();
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(660, now + 0.18);
    osc.connect(gain);
    osc.start(now);
    osc.stop(now + 0.46);
  } catch {
    // Ignore audio errors (autoplay restrictions, unsupported API, etc.)
  }
}

function sortOrdersByIdDesc(list) {
  return [...list].sort((a, b) => {
    const aId = typeof a?.id === 'number' ? a.id : Number(a?.id ?? Number.NEGATIVE_INFINITY);
    const bId = typeof b?.id === 'number' ? b.id : Number(b?.id ?? Number.NEGATIVE_INFINITY);
    if (Number.isNaN(aId) && Number.isNaN(bId)) return 0;
    if (Number.isNaN(aId)) return 1;
    if (Number.isNaN(bId)) return -1;
    return bId - aId;
  });
}

function mergeIncomingRows(currentOrders, incomingRows, mutatingOrdersRef, { pruneMissing = false } = {}) {
  const incomingById = new Map();
  for (const row of incomingRows || []) {
    const id = row?.id;
    if (id === undefined || id === null) continue;
    incomingById.set(id, row);
  }

  const result = [];
  const keptIds = new Set();

  for (const order of currentOrders || []) {
    const id = order?.id;
    if (id === undefined || id === null) continue;

    const mutation = mutatingOrdersRef.current.get(id);
    const incoming = incomingById.get(id);

    if (mutation) {
      if (mutation.type === 'delete') {
        // Keep local delete intent; never resurrect an in-flight delete.
        continue;
      }
      // Status/update mutation in flight: keep local optimistic row.
      result.push(order);
      keptIds.add(id);
      continue;
    }

    if (incoming) {
      result.push({ ...order, ...incoming });
      keptIds.add(id);
    } else if (!pruneMissing) {
      // Bounded polling preserves older loaded rows outside the fetch window.
      result.push(order);
      keptIds.add(id);
    }
    // pruneMissing === true and no incoming row => removed on server; drop it.
  }

  for (const row of incomingRows || []) {
    const id = row?.id;
    if (id === undefined || id === null || keptIds.has(id)) continue;

    const mutation = mutatingOrdersRef.current.get(id);
    if (mutation?.type === 'delete') {
      continue;
    }
    if (mutation?.type === 'status') {
      const local = (currentOrders || []).find((o) => o?.id === id);
      if (local) {
        result.push(local);
        keptIds.add(id);
        continue;
      }
    }

    result.push(row);
    keptIds.add(id);
  }

  return sortOrdersByIdDesc(result);
}

export function OrdersProvider({ children }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [realtimeStatus, setRealtimeStatus] = useState('connecting');
  const [soundEnabled, setSoundEnabled] = useState(getInitialSoundEnabled);
  const [newOrderIds, setNewOrderIds] = useState({});
  const [mutatingOrderIds, setMutatingOrderIds] = useState({});
  const [notificationPermission, setNotificationPermission] = useState(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const ordersRef = useRef([]);
  const seenOrderIdsRef = useRef(new Set());
  const notifiedOrderIdsRef = useRef(new Set());
  const initialLoadDoneRef = useRef(false);
  const audioCtxRef = useRef(null);
  const soundEnabledRef = useRef(soundEnabled);
  const mutatingOrdersRef = useRef(new Map());
  const pollSeqRef = useRef(0);
  const manualSeqRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    ordersRef.current = orders;
  }, [orders]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Show a dismissible toast notification
  const showToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random();
    setToast({ id, message, type });
    if (duration > 0) {
      setTimeout(() => {
        setToast((current) => (current?.id === id ? null : current));
      }, duration);
    }
  }, []);

  const closeToast = useCallback(() => {
    setToast(null);
  }, []);

  const markOrdersSeen = useCallback((orderList) => {
    for (const order of orderList || []) {
      if (order?.id !== undefined && order?.id !== null) {
        seenOrderIdsRef.current.add(order.id);
      }
    }
  }, []);

  const clearNewOrderBadge = useCallback((orderId) => {
    setNewOrderIds((prev) => {
      if (!prev[orderId]) return prev;
      const next = { ...prev };
      delete next[orderId];
      return next;
    });
  }, []);

  const beginMutation = useCallback((id, type, meta = {}) => {
    const existing = mutatingOrdersRef.current.get(id);
    if (existing) return null;

    const version = (meta.versionStart || 0) + Date.now() + Math.random();
    mutatingOrdersRef.current.set(id, { version, type, ...meta });
    setMutatingOrderIds((prev) => ({ ...prev, [id]: { type } }));
    return version;
  }, []);

  const endMutation = useCallback((id, version) => {
    const current = mutatingOrdersRef.current.get(id);
    if (!current || current.version !== version) return false;
    mutatingOrdersRef.current.delete(id);
    setMutatingOrderIds((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
    return true;
  }, []);

  const notifyBrowserForOrder = useCallback((order) => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;

    const name = order?.['Name'] || order?.['name'] || 'Customer';
    const quantity = order?.['Quantity'] ?? order?.['quantity'] ?? order?.['Qty'] ?? order?.['qty'] ?? order?.['Amount'] ?? order?.['amount'] ?? order?.['Items'] ?? order?.['items'] ?? '';
    const id = order?.id ?? '?';
    const bodyParts = [`Customer: ${name}`];
    if (String(quantity).trim()) bodyParts.push(`Qty: ${String(quantity).trim()}`);

    try {
      const notification = new Notification(`New order #${id}`, {
        body: bodyParts.join(' • '),
        tag: `order-${id}`,
      });
      notification.onclick = () => {
        try {
          window.focus();
        } catch {
          // ignore
        }
        notification.close();
      };
    } catch {
      // Ignore notification errors
    }
  }, []);

  const notifyForFreshOrders = useCallback((incomingRows) => {
    const freshOrders = (incomingRows || []).filter((order) => {
      const id = order?.id;
      if (id === undefined || id === null) return false;
      return !seenOrderIdsRef.current.has(id);
    });

    if (freshOrders.length === 0) return;

    for (const order of freshOrders) {
      const id = order.id;
      seenOrderIdsRef.current.add(id);
      if (!notifiedOrderIdsRef.current.has(id)) {
        notifiedOrderIdsRef.current.add(id);
        if (soundEnabledRef.current) {
          playBeep(audioCtxRef);
        }
        notifyBrowserForOrder(order);
      }
    }

    setNewOrderIds((prev) => {
      const next = { ...prev };
      const now = Date.now();
      for (const order of freshOrders) {
        next[order.id] = now;
      }
      return next;
    });

    if (freshOrders.length === 1) {
      const only = freshOrders[0];
      showToast(`New order received from ${only['Name'] || only['name'] || 'Customer'}!`, 'info');
    } else {
      showToast(`${freshOrders.length} new orders received.`, 'info');
    }
  }, [notifyBrowserForOrder, showToast]);

  const toggleSound = useCallback(async () => {
    const next = !soundEnabledRef.current;
    setSoundEnabled(next);
    soundEnabledRef.current = next;
    try {
      localStorage.setItem(SOUND_PREF_KEY, String(next));
    } catch {
      // ignore storage errors
    }

    // User interaction: unlock audio and request browser notification permission.
    if (next) {
      try {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (AudioContextClass) {
          if (!audioCtxRef.current) {
            audioCtxRef.current = new AudioContextClass();
          }
          if (audioCtxRef.current.state === 'suspended') {
            await audioCtxRef.current.resume();
          }
        }
      } catch {
        // ignore audio unlock errors
      }

      if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
        try {
          const permission = await Notification.requestPermission();
          setNotificationPermission(permission);
        } catch {
          // ignore permission errors
        }
      } else if (typeof window !== 'undefined' && 'Notification' in window) {
        setNotificationPermission(Notification.permission);
      }
    }
  }, []);

  // Fetch orders from Supabase.
  // Silent polling uses bounded queries (latest 10 overall + latest 10 for current page status)
  // and merges into existing state. Manual/non-silent refresh performs a full reconciliation.
  const fetchOrders = useCallback(async (isSilent = false, options = {}) => {
    const seq = isSilent ? ++pollSeqRef.current : ++manualSeqRef.current;

    if (!isSilent) {
      setLoading(true);
    }
    setError(null);

    try {
      let incomingRows = [];
      const pageStatus = typeof options?.pageStatus === 'string' ? options.pageStatus.toLowerCase() : '';

      if (isSilent) {
        const latestQuery = supabase
          .from(TABLE_NAME)
          .select('*')
          .order('id', { ascending: false })
          .limit(POLL_LIMIT);

        const statusQuery = pageStatus
          ? supabase
              .from(TABLE_NAME)
              .select('*')
              .eq('status', pageStatus)
              .order('id', { ascending: false })
              .limit(POLL_LIMIT)
          : null;

        const [latestRes, statusRes] = await Promise.all([latestQuery, statusQuery || Promise.resolve(null)]);

        if (latestRes?.error) throw latestRes.error;
        if (statusRes?.error) throw statusRes.error;

        const latestRows = latestRes?.data || [];
        const statusRows = statusRes?.data || [];
        const seen = new Set();
        for (const row of [...latestRows, ...statusRows]) {
          const id = row?.id;
          if (id === undefined || id === null || seen.has(id)) continue;
          seen.add(id);
          incomingRows.push(row);
        }
      } else {
        const { data, error: fetchErr } = await supabase
          .from(TABLE_NAME)
          .select('*')
          .order('id', { ascending: false });

        if (fetchErr) throw fetchErr;
        incomingRows = data || [];
      }

      const isStale = isSilent
        ? (!mountedRef.current || seq !== pollSeqRef.current)
        : (!mountedRef.current || seq !== manualSeqRef.current);
      if (isStale) return;

      const isFullFetch = !isSilent;
      if (!initialLoadDoneRef.current) {
        markOrdersSeen(incomingRows);
        if (isFullFetch) {
          initialLoadDoneRef.current = true;
        }
      } else {
        notifyForFreshOrders(incomingRows);
      }

      setOrders((prev) => mergeIncomingRows(prev, incomingRows, mutatingOrdersRef, { pruneMissing: isFullFetch }));
    } catch (err) {
      const isStale = isSilent
        ? (!mountedRef.current || seq !== pollSeqRef.current)
        : (!mountedRef.current || seq !== manualSeqRef.current);
      if (isStale) return;
      console.error('Error fetching orders:', err);
      const errMsg = err?.message || 'Could not load orders. Please try again.';
      setError(errMsg);
      showToast(errMsg, 'error');
    } finally {
      if (!isSilent && mountedRef.current && seq === manualSeqRef.current) {
        setLoading(false);
      }
    }
  }, [markOrdersSeen, notifyForFreshOrders, showToast]);

  // Initial fetch on mount (full baseline) with sequence guard and merge.
  useEffect(() => {
    let ignore = false;
    const seq = ++manualSeqRef.current;

    async function initialLoad() {
      try {
        const { data, error: fetchErr } = await supabase
          .from(TABLE_NAME)
          .select('*')
          .order('id', { ascending: false });

        if (ignore || !mountedRef.current || seq !== manualSeqRef.current) return;
        if (fetchErr) throw fetchErr;

        const nextOrders = data || [];
        markOrdersSeen(nextOrders);
        initialLoadDoneRef.current = true;
        setOrders((prev) => mergeIncomingRows(prev, nextOrders, mutatingOrdersRef, { pruneMissing: true }));
      } catch (err) {
        if (ignore || !mountedRef.current || seq !== manualSeqRef.current) return;
        console.error('Initial load error:', err);
        setError(err?.message || 'Could not load orders. Please try again.');
        // Keep initialLoadDoneRef false so a later successful full fetch can establish
        // a complete baseline without treating existing orders as "new".
      } finally {
        if (!ignore && mountedRef.current && seq === manualSeqRef.current) {
          setLoading(false);
        }
      }
    }

    initialLoad();

    return () => {
      ignore = true;
    };
  }, [markOrdersSeen]);

  // Supabase Realtime Subscription
  useEffect(() => {
    const channel = supabase
      .channel('schema-db-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: TABLE_NAME,
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            const newOrder = payload.new;
            const newOrderId = newOrder?.id;

            let inserted = false;
            setOrders((prev) => {
              if (newOrderId !== undefined && newOrderId !== null && prev.some((o) => o.id === newOrderId)) {
                return prev;
              }
              inserted = true;
              return sortOrdersByIdDesc([newOrder, ...prev]);
            });

            // Always track seen ID to prevent duplicate notifications from polling/fetch.
            if (newOrderId !== undefined && newOrderId !== null) {
              seenOrderIdsRef.current.add(newOrderId);
            }

            // Do not notify for events that arrive before initial load completes
            // (initial fetch already represents current DB state).
            if (!initialLoadDoneRef.current) {
              return;
            }

            // Avoid duplicate notifications/sounds for the same order.
            if (newOrderId !== undefined && newOrderId !== null && notifiedOrderIdsRef.current.has(newOrderId)) {
              return;
            }
            if (newOrderId !== undefined && newOrderId !== null) {
              notifiedOrderIdsRef.current.add(newOrderId);
            }

            if (inserted) {
              if (newOrderId !== undefined && newOrderId !== null) {
                setNewOrderIds((prev) => ({ ...prev, [newOrderId]: Date.now() }));
              }

              if (soundEnabledRef.current) {
                playBeep(audioCtxRef);
              }

              notifyBrowserForOrder(newOrder);
              showToast(`New order received from ${newOrder?.['Name'] || newOrder?.['name'] || 'Customer'}!`, 'info');
            }
          } else if (payload.eventType === 'UPDATE') {
            const updated = payload.new;
            const updatedId = updated?.id;
            if (updatedId === undefined || updatedId === null) return;
            if (mutatingOrdersRef.current.has(updatedId)) return;

            setOrders((prev) =>
              prev.map((o) => (o.id === updatedId ? { ...o, ...updated } : o))
            );
          } else if (payload.eventType === 'DELETE') {
            const deletedId = payload.old?.id;
            if (deletedId === undefined || deletedId === null) return;
            if (mutatingOrdersRef.current.has(deletedId)) return;

            setOrders((prev) => prev.filter((o) => o.id !== deletedId));
            setNewOrderIds((prev) => {
              if (!prev[deletedId]) return prev;
              const next = { ...prev };
              delete next[deletedId];
              return next;
            });
          }
        }
      )
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus('connected');
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          setRealtimeStatus('disconnected');
        } else {
          setRealtimeStatus('connecting');
        }
      });

    return () => {
      supabase.removeChannel(channel);
    };
  }, [showToast, notifyBrowserForOrder]);

  // Auto-clear NEW badges after 2 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      const cutoff = Date.now() - 2 * 60 * 1000;
      setNewOrderIds((prev) => {
        const entries = Object.entries(prev);
        if (entries.length === 0) return prev;
        let changed = false;
        const next = {};
        for (const [id, ts] of entries) {
          if (ts >= cutoff) {
            next[id] = ts;
          } else {
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  // Optimistic status update with order-specific rollback.
  const updateOrderStatus = useCallback(
    async (id, newStatus) => {
      const current = ordersRef.current.find((o) => o.id === id);
      if (!current || (current.status || 'pending') === newStatus) return;
      if (mutatingOrdersRef.current.has(id)) return;

      const prevStatus = current.status || 'pending';
      const version = beginMutation(id, 'status', { prevStatus });
      if (!version) return;

      setOrders((prev) =>
        prev.map((o) => (o.id === id ? { ...o, status: newStatus } : o))
      );
      clearNewOrderBadge(id);

      const statusLabels = {
        pending: 'Pending',
        preparing: 'Preparing',
        confirmed: 'Confirmed',
        cancelled: 'Cancelled',
      };

      try {
        const { error: updateErr } = await supabase
          .from(TABLE_NAME)
          .update({ status: newStatus })
          .eq('id', id);

        if (updateErr) {
          throw updateErr;
        }

        if (mountedRef.current && mutatingOrdersRef.current.get(id)?.version === version) {
          showToast(
            `Order #${id} marked as ${statusLabels[newStatus] || newStatus}`,
            'success'
          );
        }
      } catch (err) {
        console.error('Update status failed, rolling back:', err);
        if (mutatingOrdersRef.current.get(id)?.version === version) {
          setOrders((prev) =>
            prev.map((o) => (o.id === id ? { ...o, status: prevStatus } : o))
          );
          const errMsg = err?.message || 'Failed to update order status. Rolled back.';
          if (mountedRef.current) showToast(errMsg, 'error');
        }
      } finally {
        endMutation(id, version);
      }
    },
    [beginMutation, clearNewOrderBadge, endMutation, showToast]
  );

  // Optimistic delete with order-specific rollback.
  const deleteOrder = useCallback(
    async (id) => {
      const currentList = ordersRef.current;
      const index = currentList.findIndex((o) => o.id === id);
      if (index === -1) return;
      if (mutatingOrdersRef.current.has(id)) return;

      const prevOrder = currentList[index];
      const version = beginMutation(id, 'delete', { prevOrder, prevIndex: index });
      if (!version) return;

      setOrders((prev) => prev.filter((o) => o.id !== id));
      clearNewOrderBadge(id);

      try {
        const { error: deleteErr } = await supabase
          .from(TABLE_NAME)
          .delete()
          .eq('id', id);

        if (deleteErr) {
          throw deleteErr;
        }

        if (mountedRef.current && mutatingOrdersRef.current.get(id)?.version === version) {
          showToast(`Order #${id} deleted permanently.`, 'success');
        }
      } catch (err) {
        console.error('Delete order failed, rolling back:', err);
        if (mutatingOrdersRef.current.get(id)?.version === version) {
          setOrders((prev) => {
            if (prev.some((o) => o.id === id)) return prev;
            const next = [...prev];
            const insertIndex = Math.min(Math.max(prevOrder?.__prevIndex ?? index, 0), next.length);
            next.splice(insertIndex, 0, prevOrder);
            return sortOrdersByIdDesc(next);
          });
          const errMsg = err?.message || 'Failed to delete order. Rolled back.';
          if (mountedRef.current) showToast(errMsg, 'error');
        }
      } finally {
        endMutation(id, version);
      }
    },
    [beginMutation, clearNewOrderBadge, endMutation, showToast]
  );

  // Calculate counts
  const counts = useMemo(() => {
    let pending = 0;
    let preparing = 0;
    let confirmed = 0;
    let cancelled = 0;

    for (const order of orders) {
      const status = (order.status || 'pending').toLowerCase();
      if (status === 'pending') pending++;
      else if (status === 'preparing') preparing++;
      else if (status === 'confirmed') confirmed++;
      else if (status === 'cancelled') cancelled++;
    }

    return {
      pending,
      preparing,
      confirmed,
      cancelled,
      total: orders.length,
    };
  }, [orders]);

  return (
    <OrdersContext.Provider
      value={{
        orders,
        loading,
        error,
        toast,
        counts,
        realtimeStatus,
        fetchOrders,
        updateOrderStatus,
        deleteOrder,
        closeToast,
        soundEnabled,
        toggleSound,
        notificationPermission,
        newOrderIds,
        clearNewOrderBadge,
        mutatingOrderIds,
      }}
    >
      {children}
    </OrdersContext.Provider>
  );
}
