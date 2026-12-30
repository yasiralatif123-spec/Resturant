import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { supabase, TABLE_NAME } from '../supabaseClient';
import { OrdersContext } from './ordersContextInstance';

const SOUND_PREF_KEY = 'order-alert-sound-enabled';
const PAGE_SIZE = 20;
const STATUS_VALUES = ['pending', 'preparing', 'confirmed', 'cancelled'];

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

function normalizeStatus(status) {
  const value = (status || 'pending').toString().toLowerCase();
  return STATUS_VALUES.includes(value) ? value : 'pending';
}

function sortByDisplaySeq(list) {
  return [...(list || [])].sort((a, b) => {
    const aSeq = Number(a?.display_seq);
    const bSeq = Number(b?.display_seq);
    const aHas = Number.isFinite(aSeq);
    const bHas = Number.isFinite(bSeq);
    if (aHas && bHas && aSeq !== bSeq) return aSeq - bSeq;
    if (aHas && !bHas) return -1;
    if (!aHas && bHas) return 1;
    const aId = Number(a?.id);
    const bId = Number(b?.id);
    if (Number.isFinite(aId) && Number.isFinite(bId)) return aId - bId;
    return 0;
  });
}

function buildSearchOrFilter(search) {
  const raw = (search || '').trim();
  if (!raw) return null;

  const safe = raw
    .replace(/\\/g, '\\\\')
    .replace(/,/g, '\\,')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
    .replace(/\./g, '\\.');

  const pattern = `%${safe}%`;
  const parts = [
    `Name.ilike.${pattern}`,
    `Address.ilike.${pattern}`,
    `Order.ilike.${pattern}`,
    `"Phone number".ilike.${pattern}`,
  ];

  if (/^\d+$/.test(raw)) {
    parts.push(`id.eq.${raw}`);
    parts.push(`display_seq.eq.${raw}`);
  }

  return parts.join(',');
}

function getRange(page, pageSize) {
  const safePage = Math.max(1, Number(page) || 1);
  const safeSize = Math.max(1, Number(pageSize) || PAGE_SIZE);
  const from = (safePage - 1) * safeSize;
  const to = from + safeSize - 1;
  return { from, to, page: safePage, pageSize: safeSize };
}

export function OrdersProvider({ children }) {
  const [pageOrders, setPageOrders] = useState([]);
  const [pageTotalCount, setPageTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [realtimeStatus, setRealtimeStatus] = useState('connecting');
  const [soundEnabled, setSoundEnabled] = useState(getInitialSoundEnabled);
  const [newOrderIds, setNewOrderIds] = useState({});
  const [mutatingOrderIds, setMutatingOrderIds] = useState({});
  const [statusCounts, setStatusCounts] = useState({
    pending: 0,
    preparing: 0,
    confirmed: 0,
    cancelled: 0,
  });
  const [notificationPermission, setNotificationPermission] = useState(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const pageOrdersRef = useRef([]);
  const activePageQueryRef = useRef({
    pageStatus: 'pending',
    page: 1,
    pageSize: PAGE_SIZE,
    search: '',
  });
  const seenOrderIdsRef = useRef(new Set());
  const notifiedOrderIdsRef = useRef(new Set());
  const initialLoadDoneRef = useRef(false);
  const audioCtxRef = useRef(null);
  const soundEnabledRef = useRef(soundEnabled);
  const mutatingOrdersRef = useRef(new Map());
  const pageDataSeqRef = useRef(0);
  const loadingSeqRef = useRef(0);
  const mountedRef = useRef(true);
  const countsRefreshTimerRef = useRef(null);

  useEffect(() => {
    pageOrdersRef.current = pageOrders;
  }, [pageOrders]);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (countsRefreshTimerRef.current) {
        clearTimeout(countsRefreshTimerRef.current);
      }
    };
  }, []);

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

  const beginMutation = useCallback((id, type) => {
    const existing = mutatingOrdersRef.current.get(id);
    if (existing) return null;

    const version = Date.now() + Math.random();
    mutatingOrdersRef.current.set(id, { version, type });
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
        body: bodyParts.join(' â€¢ '),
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

  const fetchStatusCounts = useCallback(async () => {
    const results = await Promise.all(
      STATUS_VALUES.map(async (status) => {
        const { count, error: countErr } = await supabase
          .from(TABLE_NAME)
          .select('id', { count: 'exact', head: true })
          .eq('status', status);
        if (countErr) throw countErr;
        return [status, count || 0];
      })
    );

    if (!mountedRef.current) return null;
    const next = { pending: 0, preparing: 0, confirmed: 0, cancelled: 0 };
    for (const [status, count] of results) next[status] = count;
    setStatusCounts(next);
    return next;
  }, []);

  const scheduleCountsRefresh = useCallback(() => {
    if (countsRefreshTimerRef.current) clearTimeout(countsRefreshTimerRef.current);
    countsRefreshTimerRef.current = setTimeout(() => {
      fetchStatusCounts().catch((err) => {
        console.error('Failed to refresh status counts:', err);
      });
    }, 250);
  }, [fetchStatusCounts]);

  const mergePageRows = useCallback((incomingRows) => {
    const incomingMap = new Map();
    for (const row of incomingRows || []) {
      if (row?.id !== undefined && row?.id !== null) incomingMap.set(row.id, row);
    }

    return (prev) => {
      const prevById = new Map((prev || []).map((o) => [o.id, o]));
      const next = [];

      // Keep in-flight mutated rows visible in place (even if server is stale).
      for (const row of prev || []) {
        if (mutatingOrdersRef.current.has(row.id) && !incomingMap.has(row.id)) {
          // Keep mutating row; it may be temporarily absent due stale server view.
          next.push(row);
        }
      }

      for (const row of incomingRows || []) {
        const id = row?.id;
        if (id === undefined || id === null) continue;
        const mutation = mutatingOrdersRef.current.get(id);
        if (mutation?.type === 'delete') continue;
        if (mutation?.type === 'status') {
          const local = prevById.get(id);
          next.push(local || row);
          continue;
        }
        next.push(row);
      }

      // Deduplicate by id, preserving first occurrence.
      const deduped = [];
      const seen = new Set();
      for (const row of next) {
        if (!row || row.id === undefined || row.id === null) continue;
        if (seen.has(row.id)) continue;
        seen.add(row.id);
        deduped.push(row);
      }

      return sortByDisplaySeq(deduped);
    };
  }, []);

  const fetchOrdersPage = useCallback(async ({
    pageStatus,
    page = 1,
    pageSize = PAGE_SIZE,
    search = '',
    isSilent = false,
  }) => {
    const normalizedStatus = normalizeStatus(pageStatus);
    const { from, to, page: safePage, pageSize: safePageSize } = getRange(page, pageSize);
    const normalizedSearch = (search || '').trim();

    activePageQueryRef.current = {
      pageStatus: normalizedStatus,
      page: safePage,
      pageSize: safePageSize,
      search: normalizedSearch,
    };

    const seq = ++pageDataSeqRef.current;
    const loadSeq = !isSilent ? ++loadingSeqRef.current : null;
    if (!isSilent) setLoading(true);
    setError(null);

    try {
      const orFilter = buildSearchOrFilter(normalizedSearch);

      const runQuery = (orderColumn) => {
        let q = supabase
          .from(TABLE_NAME)
          .select('*', { count: 'exact' })
          .eq('status', normalizedStatus)
          .order(orderColumn, { ascending: true });
        if (orFilter) q = q.or(orFilter);
        return q.range(from, to);
      };

      let { data, error: fetchErr, count } = await runQuery('display_seq');
      if (fetchErr && /display_seq/i.test(fetchErr.message || '')) {
        ({ data, error: fetchErr, count } = await runQuery('id'));
      }
      if (fetchErr) throw fetchErr;

      if (!mountedRef.current || seq !== pageDataSeqRef.current) return { stale: true };

      const rows = data || [];
      const total = typeof count === 'number' ? count : rows.length;
      const totalPages = Math.max(1, Math.ceil(total / safePageSize));

      // Baseline: only first successful full/non-silent page load establishes notification baseline.
      // Silent bounded polls must not set baseline. (H-2 fix preserved)
      if (!initialLoadDoneRef.current) {
        markOrdersSeen(rows);
        // Do not set initialLoadDoneRef here for silent polls; but a page fetch is the primary
        // data load path now. We set baseline only when this is a non-silent initial/baseline fetch.
        if (!isSilent) {
          initialLoadDoneRef.current = true;
        }
      } else {
        notifyForFreshOrders(rows);
      }

      setPageOrders(sortByDisplaySeq(rows));
      setPageTotalCount(total);

      // If page is out of bounds (e.g. last item deleted), caller can refetch with clamped page.
      return { stale: false, total, totalPages, page: safePage, pageSize: safePageSize, rows };
    } catch (err) {
      if (!mountedRef.current || seq !== pageDataSeqRef.current) return { stale: true };
      console.error('Error fetching orders page:', err);
      const errMsg = err?.message || 'Could not load orders. Please try again.';
      setError(errMsg);
      showToast(errMsg, 'error');
      return { stale: false, error: err };
    } finally {
      if (loadSeq !== null && mountedRef.current && loadSeq === loadingSeqRef.current) {
        setLoading(false);
      }
    }
  }, [markOrdersSeen, notifyForFreshOrders, showToast]);

  // Compatibility wrapper for existing callers.
  const fetchOrders = useCallback(async (isSilent = false, options = {}) => {
    const q = activePageQueryRef.current;
    const nextQuery = {
      pageStatus: options.pageStatus || q.pageStatus,
      page: options.page || q.page || 1,
      pageSize: options.pageSize || q.pageSize || PAGE_SIZE,
      search: typeof options.search === 'string' ? options.search : q.search,
    };
    return fetchOrdersPage({ ...nextQuery, isSilent });
  }, [fetchOrdersPage]);

  const refreshActivePage = useCallback(async ({ isSilent = true } = {}) => {
    const q = activePageQueryRef.current;
    const result = await fetchOrdersPage({ ...q, isSilent });
    await fetchStatusCounts().catch(() => {});
    return result;
  }, [fetchOrdersPage, fetchStatusCounts]);

  // Silent 10s poll: refresh current page only (bounded to 20 rows) + counts.
  useEffect(() => {
    const interval = setInterval(() => {
      const q = activePageQueryRef.current;
      const seq = ++pageDataSeqRef.current;
      (async () => {
        try {
          const orFilter = buildSearchOrFilter(q.search);
          const { from, to } = getRange(q.page, q.pageSize);
          const runQuery = (orderColumn) => {
            let qq = supabase
              .from(TABLE_NAME)
              .select('*', { count: 'exact' })
              .eq('status', normalizeStatus(q.pageStatus))
              .order(orderColumn, { ascending: true });
            if (orFilter) qq = qq.or(orFilter);
            return qq.range(from, to);
          };

          let { data, error: pollErr, count } = await runQuery('display_seq');
          if (pollErr && /display_seq/i.test(pollErr.message || '')) {
            ({ data, error: pollErr, count } = await runQuery('id'));
          }
          if (pollErr) throw pollErr;
          if (!mountedRef.current || seq !== pageDataSeqRef.current) return;

          const rows = data || [];
          const total = typeof count === 'number' ? count : rows.length;

          // H-2 baseline rule: bounded/silent poll must NOT establish baseline.
          if (initialLoadDoneRef.current) {
            notifyForFreshOrders(rows);
          } else {
            markOrdersSeen(rows);
          }

          setPageOrders(mergePageRows(rows));
          setPageTotalCount(total);
        } catch (err) {
          if (!mountedRef.current || seq !== pageDataSeqRef.current) return;
          console.error('Polling error:', err);
        }
      })();
    }, 10000);

    return () => clearInterval(interval);
  }, [markOrdersSeen, mergePageRows, notifyForFreshOrders]);

  // Initial counts load (no full-table row fetch).
  useEffect(() => {
    fetchStatusCounts().catch((err) => {
      console.error('Failed to load status counts:', err);
    });
  }, [fetchStatusCounts]);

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

            // Track seen to avoid duplicate notifications.
            if (newOrderId !== undefined && newOrderId !== null) {
              seenOrderIdsRef.current.add(newOrderId);
            }

            scheduleCountsRefresh();

            const q = activePageQueryRef.current;
            const matchesStatus = normalizeStatus(newOrder?.status) === normalizeStatus(q.pageStatus);
            const matchesSearch = !q.search || buildSearchOrFilter(q.search) === null
              ? true
              : (() => {
                  const s = q.search.toLowerCase();
                  const name = String(newOrder?.Name || newOrder?.name || '').toLowerCase();
                  const phone = String(newOrder?.['Phone number'] || newOrder?.['phone number'] || newOrder?.Phone || '').toLowerCase();
                  const address = String(newOrder?.Address || newOrder?.address || '').toLowerCase();
                  const orderDesc = String(newOrder?.Order ?? newOrder?.order ?? '').toLowerCase();
                  const id = String(newOrder?.id ?? '');
                  const seq = String(newOrder?.display_seq ?? '');
                  return name.includes(s) || phone.includes(s) || address.includes(s) || orderDesc.includes(s) || id.includes(s) || seq.includes(s);
                })();

            // Do NOT blindly insert into current page. Refetch current page only when needed.
            if (matchesStatus && matchesSearch) {
              // New orders get highest display_seq and belong to next/last page.
              // Refresh only if user is on last page or counts indicate it may belong.
              const qNow = activePageQueryRef.current;
              const { page, pageSize } = getRange(qNow.page, qNow.pageSize);
              // If on a page that could contain the last slot, refetch; also cheap to refetch when viewing same status.
              // To avoid shifting existing items, we do a server refetch of the current page.
              void fetchOrdersPage({ ...qNow, page, pageSize, isSilent: true });
            }

            if (!initialLoadDoneRef.current) return;
            if (newOrderId !== undefined && newOrderId !== null && notifiedOrderIdsRef.current.has(newOrderId)) return;
            if (newOrderId !== undefined && newOrderId !== null) notifiedOrderIdsRef.current.add(newOrderId);

            setNewOrderIds((prev) => ({ ...prev, [newOrderId]: Date.now() }));
            if (soundEnabledRef.current) playBeep(audioCtxRef);
            notifyBrowserForOrder(newOrder);
            showToast(`New order received from ${newOrder?.['Name'] || newOrder?.['name'] || 'Customer'}!`, 'info');
          } else if (payload.eventType === 'UPDATE') {
            const updated = payload.new;
            const updatedId = updated?.id;
            if (updatedId === undefined || updatedId === null) return;
            if (mutatingOrdersRef.current.has(updatedId)) return;

            scheduleCountsRefresh();
            const q = activePageQueryRef.current;
            const nextStatus = normalizeStatus(updated?.status);
            const onCurrentStatusPage = normalizeStatus(q.pageStatus) === nextStatus;

            setPageOrders((prev) => {
              const exists = prev.some((o) => o.id === updatedId);
              if (!exists) return prev;
              if (!onCurrentStatusPage) {
                return prev.filter((o) => o.id !== updatedId);
              }
              return sortByDisplaySeq(prev.map((o) => (o.id === updatedId ? { ...o, ...updated } : o)));
            });

            // If status changed relative to current page or item may now belong elsewhere, refetch silently.
            if (!onCurrentStatusPage) {
              void fetchOrdersPage({ ...q, isSilent: true });
            }
          } else if (payload.eventType === 'DELETE') {
            const deletedId = payload.old?.id;
            if (deletedId === undefined || deletedId === null) return;
            if (mutatingOrdersRef.current.has(deletedId)) return;

            scheduleCountsRefresh();
            setPageOrders((prev) => prev.filter((o) => o.id !== deletedId));
            setNewOrderIds((prev) => {
              if (!prev[deletedId]) return prev;
              const next = { ...prev };
              delete next[deletedId];
              return next;
            });

            // Reconcile current page/counts (may need to pull next row into page).
            const q = activePageQueryRef.current;
            void fetchOrdersPage({ ...q, isSilent: true });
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
  }, [fetchOrdersPage, notifyBrowserForOrder, scheduleCountsRefresh, showToast]);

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
      const current = pageOrdersRef.current.find((o) => o.id === id);
      if (!current || normalizeStatus(current.status) === normalizeStatus(newStatus)) return;
      if (mutatingOrdersRef.current.has(id)) return;

      const prevStatus = normalizeStatus(current.status);
      const nextStatus = normalizeStatus(newStatus);
      const version = beginMutation(id, 'status');
      if (!version) return;

      const activeStatus = normalizeStatus(activePageQueryRef.current.pageStatus);
      const prevRow = { ...current };

      // Optimistic: if moved off current status page, remove; else update in place.
      setPageOrders((prev) => {
        if (activeStatus !== prevStatus) {
          return prev.map((o) => (o.id === id ? { ...o, status: nextStatus } : o));
        }
        if (nextStatus !== activeStatus) {
          return prev.filter((o) => o.id !== id);
        }
        return prev.map((o) => (o.id === id ? { ...o, status: nextStatus } : o));
      });

      // Optimistic counts.
      setStatusCounts((prev) => {
        const next = { ...prev };
        if (prevStatus !== nextStatus) {
          next[prevStatus] = Math.max(0, (next[prevStatus] || 0) - 1);
          next[nextStatus] = (next[nextStatus] || 0) + 1;
        }
        return next;
      });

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
          .update({ status: nextStatus })
          .eq('id', id);

        if (updateErr) throw updateErr;

        if (mountedRef.current && mutatingOrdersRef.current.get(id)?.version === version) {
          showToast(`Order #${id} marked as ${statusLabels[nextStatus] || nextStatus}`, 'success');
        }

        // Reconcile current page/counts (row may have moved between status pages).
        await fetchStatusCounts().catch(() => {});
        const q = activePageQueryRef.current;
        if (normalizeStatus(q.pageStatus) === prevStatus && nextStatus !== prevStatus) {
          await fetchOrdersPage({ ...q, isSilent: true });
        }
      } catch (err) {
        console.error('Update status failed, rolling back:', err);
        if (mutatingOrdersRef.current.get(id)?.version === version) {
          // Rollback row.
          setPageOrders((prev) => {
            const exists = prev.some((o) => o.id === id);
            const shouldBeOnPage = normalizeStatus(activePageQueryRef.current.pageStatus) === prevStatus;
            if (!shouldBeOnPage) {
              return prev.filter((o) => o.id !== id);
            }
            if (exists) {
              return sortByDisplaySeq(prev.map((o) => (o.id === id ? { ...o, ...prevRow, status: prevStatus } : o)));
            }
            return sortByDisplaySeq([...prev, { ...prevRow, status: prevStatus }]);
          });
          // Rollback counts.
          setStatusCounts((prev) => {
            const next = { ...prev };
            if (prevStatus !== nextStatus) {
              next[nextStatus] = Math.max(0, (next[nextStatus] || 0) - 1);
              next[prevStatus] = (next[prevStatus] || 0) + 1;
            }
            return next;
          });
          const errMsg = err?.message || 'Failed to update order status. Rolled back.';
          if (mountedRef.current) showToast(errMsg, 'error');
        }
      } finally {
        endMutation(id, version);
      }
    },
    [beginMutation, clearNewOrderBadge, endMutation, fetchOrdersPage, fetchStatusCounts, showToast]
  );

  // Optimistic delete with order-specific rollback.
  const deleteOrder = useCallback(
    async (id) => {
      const currentList = pageOrdersRef.current;
      const index = currentList.findIndex((o) => o.id === id);
      if (index === -1) return;
      if (mutatingOrdersRef.current.has(id)) return;

      const prevOrder = currentList[index];
      const version = beginMutation(id, 'delete');
      if (!version) return;

      const prevStatus = normalizeStatus(prevOrder.status);
      setPageOrders((prev) => prev.filter((o) => o.id !== id));
      setPageTotalCount((prev) => Math.max(0, prev - 1));
      setStatusCounts((prev) => ({
        ...prev,
        [prevStatus]: Math.max(0, (prev[prevStatus] || 0) - 1),
      }));
      clearNewOrderBadge(id);

      try {
        const { error: deleteErr } = await supabase
          .from(TABLE_NAME)
          .delete()
          .eq('id', id);

        if (deleteErr) throw deleteErr;

        if (mountedRef.current && mutatingOrdersRef.current.get(id)?.version === version) {
          showToast(`Order #${id} deleted permanently.`, 'success');
        }

        await fetchStatusCounts().catch(() => {});
        // Refetch current page to pull next item into this page if available.
        const q = activePageQueryRef.current;
        await fetchOrdersPage({ ...q, isSilent: true });
      } catch (err) {
        console.error('Delete order failed, rolling back:', err);
        if (mutatingOrdersRef.current.get(id)?.version === version) {
          setPageOrders((prev) => {
            if (prev.some((o) => o.id === id)) return prev;
            const next = [...prev];
            const insertIndex = Math.min(Math.max(index, 0), next.length);
            next.splice(insertIndex, 0, prevOrder);
            return sortByDisplaySeq(next);
          });
          setPageTotalCount((prev) => prev + 1);
          setStatusCounts((prev) => ({
            ...prev,
            [prevStatus]: (prev[prevStatus] || 0) + 1,
          }));
          const errMsg = err?.message || 'Failed to delete order. Rolled back.';
          if (mountedRef.current) showToast(errMsg, 'error');
        }
      } finally {
        endMutation(id, version);
      }
    },
    [beginMutation, clearNewOrderBadge, endMutation, fetchOrdersPage, fetchStatusCounts, showToast]
  );

  const counts = useMemo(() => ({
    pending: statusCounts.pending || 0,
    preparing: statusCounts.preparing || 0,
    confirmed: statusCounts.confirmed || 0,
    cancelled: statusCounts.cancelled || 0,
    total:
      (statusCounts.pending || 0) +
      (statusCounts.preparing || 0) +
      (statusCounts.confirmed || 0) +
      (statusCounts.cancelled || 0),
  }), [statusCounts]);

  return (
    <OrdersContext.Provider
      value={{
        orders: pageOrders,
        pageOrders,
        pageTotalCount,
        loading,
        error,
        toast,
        counts,
        realtimeStatus,
        fetchOrders,
        fetchOrdersPage,
        refreshActivePage,
        fetchStatusCounts,
        updateOrderStatus,
        deleteOrder,
        closeToast,
        soundEnabled,
        toggleSound,
        notificationPermission,
        newOrderIds,
        clearNewOrderBadge,
        mutatingOrderIds,
        pageSize: PAGE_SIZE,
      }}
    >
      {children}
    </OrdersContext.Provider>
  );
}





