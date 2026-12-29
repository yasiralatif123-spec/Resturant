import { useState, useEffect, useMemo } from 'react';
import {
  Loader2,
  Search,
  Inbox,
  AlertOctagon,
  RefreshCw
} from 'lucide-react';
import { useOrders } from '../context/useOrders';
import { OrderCard } from './OrderCard';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

export function OrderList({ pageStatus, title, subtitle, icon: PageIcon }) {
  const { orders, loading, error, fetchOrders, deleteOrder } = useOrders();
  const [searchQuery, setSearchQuery] = useState('');
  const [orderToDelete, setOrderToDelete] = useState(null);

  // Fetch data on page load / when switching pages
  useEffect(() => {
    // Silent refetch so there's no jarring flicker, but keeps data 100% fresh
    fetchOrders(true);
  }, [pageStatus, fetchOrders]);

  // Filter orders by current page's status
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesStatus = (order.status || 'pending').toLowerCase() === pageStatus.toLowerCase();
      if (!matchesStatus) return false;

      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase();
      const name = (order['Name'] || order['name'] || '').toLowerCase();
      const phone = String(order['Phone number'] || order['phone number'] || order['Phone'] || '').toLowerCase();
      const address = (order['Address'] || order['address'] || '').toLowerCase();
      const orderDesc = String(order['Order'] ?? order['order'] ?? '').toLowerCase();
      const quantity = String(order['Quantity'] ?? order['quantity'] ?? order['Qty'] ?? order['qty'] ?? order['Amount'] ?? order['amount'] ?? order['Items'] ?? order['items'] ?? '').toLowerCase();
      const id = String(order.id || '');

      return name.includes(q) || phone.includes(q) || address.includes(q) || orderDesc.includes(q) || quantity.includes(q) || id.includes(q);
    });
  }, [orders, pageStatus, searchQuery]);

  // Theme configuration for page headers
  const themeStyles = {
    pending: {
      badgeBg: 'bg-amber-500/10 border-amber-500/20 text-amber-700 dark:text-amber-300',
      iconColor: 'text-amber-500 dark:text-amber-400',
      ring: 'ring-amber-500/10',
    },
    confirmed: {
      badgeBg: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-300',
      iconColor: 'text-emerald-500 dark:text-emerald-400',
      ring: 'ring-emerald-500/10',
    },
    cancelled: {
      badgeBg: 'bg-rose-500/10 border-rose-500/20 text-rose-700 dark:text-rose-300',
      iconColor: 'text-rose-500 dark:text-rose-400',
      ring: 'ring-rose-500/10',
    },
  }[pageStatus] || {
    badgeBg: 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300',
    iconColor: 'text-slate-500 dark:text-slate-400',
    ring: 'ring-slate-500/10',
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Search Bar Header */}
      <div className="flex flex-col gap-4 border-b border-slate-200/80 pb-5 dark:border-[#24324a] xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <div className="flex items-start gap-3 sm:gap-4">
            {PageIcon && (
              <div className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${themeStyles.badgeBg} ring-4 ${themeStyles.ring}`}>
                <PageIcon className={`h-5 w-5 ${themeStyles.iconColor}`} />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                  {title}
                </h2>
                <span className="inline-flex items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 shadow-sm dark:border-[#2a3a55] dark:bg-[#162033] dark:text-slate-300">
                  {filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'}
                </span>
              </div>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">
                {subtitle}
              </p>
            </div>
          </div>
        </div>

        {/* Search Input */}
        <div className="w-full xl:w-[360px]">
          <label htmlFor={`order-search-${pageStatus}`} className="sr-only">
            Search orders
          </label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <input
              id={`order-search-${pageStatus}`}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, phone, address, qty..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-12 text-sm text-slate-900 placeholder-slate-400 shadow-sm transition focus:border-emerald-500/50 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 dark:border-[#2a3a55] dark:bg-[#162033] dark:text-slate-100 dark:placeholder-slate-500 dark:focus:border-emerald-500/50"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md px-1.5 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 dark:text-slate-400 dark:hover:bg-[#22314a] dark:hover:text-white"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Global Error Banner */}
      {error && (
        <div className="flex flex-col gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-rose-800 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-200 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-100 dark:bg-rose-500/10">
              <AlertOctagon className="h-4 w-4 text-rose-600 dark:text-rose-400" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-rose-900 dark:text-rose-100">
                Connection or database error
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-rose-700 dark:text-rose-200/80">{error}</p>
            </div>
          </div>
          <button
            onClick={() => fetchOrders()}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-200 dark:hover:bg-rose-500/15 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading && orders.length === 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-[#24324a] dark:bg-[#162033]"
            >
              <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-4 dark:border-[#24324a]">
                <div className="h-6 w-24 animate-pulse rounded-md bg-slate-100 dark:bg-[#1d2a3f]" />
                <div className="h-6 w-20 animate-pulse rounded-full bg-slate-100 dark:bg-[#1d2a3f]" />
              </div>
              <div className="mt-4 space-y-4">
                {[0, 1, 2, 3].map((row) => (
                  <div key={row} className="flex items-start gap-3">
                    <div className="h-9 w-9 animate-pulse rounded-lg bg-slate-100 dark:bg-[#1d2a3f]" />
                    <div className="flex-1 space-y-2">
                      <div className="h-2.5 w-16 animate-pulse rounded bg-slate-100 dark:bg-[#1d2a3f]" />
                      <div className="h-3.5 w-full max-w-[180px] animate-pulse rounded bg-slate-100 dark:bg-[#1d2a3f]" />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 border-t border-slate-100 pt-4 dark:border-[#24324a]">
                <div className="h-9 animate-pulse rounded-lg bg-slate-100 dark:bg-[#1d2a3f]" />
                <div className="h-9 animate-pulse rounded-lg bg-slate-100 dark:bg-[#1d2a3f]" />
                <div className="h-9 animate-pulse rounded-lg bg-slate-100 dark:bg-[#1d2a3f]" />
              </div>
            </div>
          ))}
          <div className="col-span-full flex items-center justify-center gap-2 pt-1 text-sm text-slate-500 dark:text-slate-400">
            <Loader2 className="h-4 w-4 animate-spin text-emerald-500 dark:text-emerald-400" />
            <span>Fetching orders from Supabase...</span>
          </div>
        </div>
      ) : filteredOrders.length === 0 ? (
        /* Empty State */
        <div className="flex min-h-[320px] flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-14 text-center dark:border-[#2f4060] dark:bg-[#121c2e]">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-500 dark:border-[#2a3a55] dark:bg-[#162033] dark:text-slate-400">
            <Inbox className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            {searchQuery ? 'No matching orders found' : 'No orders here yet'}
          </h3>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            {searchQuery
              ? `No orders in ${title.toLowerCase()} matched "${searchQuery}". Try a different search.`
              : `There are currently no orders in the ${pageStatus} queue.`}
          </p>
          {searchQuery ? (
            <button
              onClick={() => setSearchQuery('')}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 dark:border-[#2a3a55] dark:bg-[#162033] dark:text-slate-200 dark:hover:bg-[#1b2940]"
            >
              Clear search
            </button>
          ) : (
            <button
              onClick={() => fetchOrders()}
              className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 dark:border-[#2a3a55] dark:bg-[#162033] dark:text-slate-200 dark:hover:bg-[#1b2940] cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              Check for new orders
            </button>
          )}
        </div>
      ) : (
        /* Clean, modern card grid: 1 column on mobile, 2 on tablet, 3 on desktop */
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredOrders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              currentPage={pageStatus}
              onRequestDelete={(ord) => setOrderToDelete(ord)}
            />
          ))}
        </div>
      )}

      {/* Confirmation Modal for Permanent Delete (Only used on Cancelled page) */}
      <ConfirmDeleteModal
        isOpen={Boolean(orderToDelete)}
        order={orderToDelete}
        onClose={() => setOrderToDelete(null)}
        onConfirm={(id) => deleteOrder(id)}
      />
    </div>
  );
}
