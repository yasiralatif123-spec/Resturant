import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase, TABLE_NAME } from '../supabaseClient';
import { OrdersContext } from './ordersContextInstance';

export function OrdersProvider({ children }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);
  const [realtimeStatus, setRealtimeStatus] = useState('connecting');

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

      setOrders(data || []);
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
  }, [showToast]);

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
          setOrders(data || []);
        }
      } catch (err) {
        if (!ignore) {
          console.error('Initial load error:', err);
          setError(err?.message || 'Failed to fetch orders from Supabase.');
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
  }, []);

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
            setOrders((prev) => {
              if (prev.some((o) => o.id === newOrder.id)) return prev;
              return [newOrder, ...prev];
            });
            showToast(`New order received from ${newOrder['Name'] || 'Customer'}!`, 'info');
          } else if (payload.eventType === 'UPDATE') {
            const updated = payload.new;
            setOrders((prev) =>
              prev.map((o) => (o.id === updated.id ? { ...o, ...updated } : o))
            );
          } else if (payload.eventType === 'DELETE') {
            const deletedId = payload.old.id;
            setOrders((prev) => prev.filter((o) => o.id !== deletedId));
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
  }, [showToast]);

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

      const statusLabels = {
        pending: 'Pending',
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
    [orders, showToast]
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
    let confirmed = 0;
    let cancelled = 0;

    for (const order of orders) {
      if (order.status === 'pending') pending++;
      else if (order.status === 'confirmed') confirmed++;
      else if (order.status === 'cancelled') cancelled++;
    }

    return {
      pending,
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
      }}
    >
      {children}
    </OrdersContext.Provider>
  );
}
