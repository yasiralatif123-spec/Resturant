import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase, TABLE_NAME } from '../supabaseClient';
import { OrdersContext } from './ordersContextInstance';

const SOUND_PREF_KEY = 'order-alert-sound-enabled';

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

export function OrdersProvider({ children }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [realtimeStatus, setRealtimeStatus] = useState('connecting');
  const [soundEnabled, setSoundEnabled] = useState(getInitialSoundEnabled);
  const [newOrderIds, setNewOrderIds] = useState({});
  const [notificationPermission, setNotificationPermission] = useState(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const seenOrderIdsRef = useRef(new Set());
  const notifiedOrderIdsRef = useRef(new Set());
  const initialLoadDoneRef = useRef(false);
  const audioCtxRef = useRef(null);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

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

  // Fetch all orders from Supabase
  const fetchOrders = useCallback(async (isSilent = false) => {
    if (!isSilent) {
      setLoading(true);
    }
    setError(null);

    try {
      const { data, error: fetchErr } = await supabase
        .from(TABLE_NAME)
        .select('*')
        .order('id', { ascending: false });

      if (fetchErr) {
        throw fetchErr;
      }

      const nextOrders = data || [];

      // Fallback detection: if polling/manual refresh discovers genuinely new orders
      // after initial load, notify once per order ID.
      if (initialLoadDoneRef.current) {
        const freshOrders = nextOrders.filter((order) => {
          const id = order?.id;
          if (id === undefined || id === null) return false;
          return !seenOrderIdsRef.current.has(id);
        });

        if (freshOrders.length > 0) {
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
        }
      } else {
        markOrdersSeen(nextOrders);
      }

      setOrders(nextOrders);
    } catch (err) {
      console.error('Error fetching orders:', err);
      const errMsg = err?.message || 'Failed to fetch orders from Supabase.';
      setError(errMsg);
      showToast(errMsg, 'error');
    } finally {
      if (!isSilent) {
        setLoading(false);
      }
    }
  }, [showToast, markOrdersSeen, notifyBrowserForOrder]);

  // Initial fetch on mount without synchronous setState inside the effect body
  useEffect(() => {
    let ignore = false;

    async function initialLoad() {
      try {
        const { data, error: fetchErr } = await supabase
          .from(TABLE_NAME)
          .select('*')
          .order('id', { ascending: false });

        if (!ignore) {
          if (fetchErr) throw fetchErr;
          const nextOrders = data || [];
          markOrdersSeen(nextOrders);
          initialLoadDoneRef.current = true;
          setOrders(nextOrders);
        }
      } catch (err) {
        if (!ignore) {
          console.error('Initial load error:', err);
          setError(err?.message || 'Failed to fetch orders from Supabase.');
          initialLoadDoneRef.current = true;
        }
      } finally {
        if (!ignore) {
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
              return [newOrder, ...prev];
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
            setOrders((prev) =>
              prev.map((o) => (o.id === updated.id ? { ...o, ...updated } : o))
            );
          } else if (payload.eventType === 'DELETE') {
            const deletedId = payload.old.id;
            setOrders((prev) => prev.filter((o) => o.id !== deletedId));
            if (deletedId !== undefined && deletedId !== null) {
              setNewOrderIds((prev) => {
                if (!prev[deletedId]) return prev;
                const next = { ...prev };
                delete next[deletedId];
                return next;
              });
            }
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

  // Optimistic status update with rollback
  const updateOrderStatus = useCallback(
    async (id, newStatus) => {
      const previousOrders = [...orders];
      const targetOrder = orders.find((o) => o.id === id);
      const prevStatus = targetOrder?.status;

      if (!targetOrder || prevStatus === newStatus) return;

      // 1. Optimistic UI update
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
        // 2. Perform Supabase call
        const { error: updateErr } = await supabase
          .from(TABLE_NAME)
          .update({ status: newStatus })
          .eq('id', id);

        if (updateErr) {
          throw updateErr;
        }

        showToast(
          `Order #${id} marked as ${statusLabels[newStatus] || newStatus}`,
          'success'
        );
      } catch (err) {
        console.error('Update status failed, rolling back:', err);
        // 3. Rollback on failure
        setOrders(previousOrders);
        const errMsg = err?.message || 'Failed to update order status. Rolled back.';
        showToast(errMsg, 'error');
      }
    },
    [orders, showToast, clearNewOrderBadge]
  );

  // Optimistic delete with rollback
  const deleteOrder = useCallback(
    async (id) => {
      const previousOrders = [...orders];
      const targetOrder = orders.find((o) => o.id === id);

      if (!targetOrder) return;

      // 1. Optimistic UI update
      setOrders((prev) => prev.filter((o) => o.id !== id));

      try {
        // 2. Supabase delete call
        const { error: deleteErr } = await supabase
          .from(TABLE_NAME)
          .delete()
          .eq('id', id);

        if (deleteErr) {
          throw deleteErr;
        }

        showToast(`Order #${id} deleted permanently.`, 'success');
      } catch (err) {
        console.error('Delete order failed, rolling back:', err);
        // 3. Rollback
        setOrders(previousOrders);
        const errMsg = err?.message || 'Failed to delete order. Rolled back.';
        showToast(errMsg, 'error');
      }
    },
    [orders, showToast]
  );

  // Calculate counts
  const counts = useMemo(() => {
    let pending = 0;
    let preparing = 0;
    let confirmed = 0;
    let cancelled = 0;

    for (const order of orders) {
      if (order.status === 'pending') pending++;
      else if (order.status === 'preparing') preparing++;
      else if (order.status === 'confirmed') confirmed++;
      else if (order.status === 'cancelled') cancelled++;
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
      }}
    >
      {children}
    </OrdersContext.Provider>
  );
}
