import { useState, useEffect, useMemo } from 'react';
import {
  Loader2,
  Search,
  Inbox,
  AlertOctagon,
  RefreshCw,
  CalendarDays,
} from 'lucide-react';
import { useOrders } from '../context/useOrders';
import { OrderCard } from './OrderCard';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

const DATE_FILTERS = [
  { value: 'today', label: 'Today' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'last7', label: 'Last 7 days' },
  { value: 'thisMonth', label: 'This month' },
  { value: 'custom', label: 'Custom' },
];

function getOrderDate(order) {
  const raw =
    order?.created_at ??
    order?.createdAt ??
    order?.Date ??
    order?.date ??
    order?.order_date ??
    order?.orderDate ??
    order?.timestamp ??
    order?.inserted_at ??
    order?.insertedAt;

  if (raw === null || raw === undefined || raw === '') return null;

  if (raw instanceof Date) {
    return Number.isNaN(raw.getTime()) ? null : raw;
  }

  if (typeof raw === 'number') {
    const d = new Date(raw);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  const value = String(raw).trim();
  if (!value) return null;

  // Handle common DD/MM/YYYY or DD-MM-YYYY formats
  const dmy = value.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})(?:\s+.*)?$/);
  if (dmy) {
    const day = Number(dmy[1]);
    const month = Number(dmy[2]) - 1;
    const year = Number(dmy[3]);
    const d = new Date(year, month, day);
    if (
      d.getFullYear() === year &&
      d.getMonth() === month &&
      d.getDate() === day
    ) {
      return d;
    }
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function startOfDay(date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function endOfDay(date) {
  const d = new Date(date);
  d.setHours(23, 59, 59, 999);
  return d;
}

function isSameLocalDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function parseDateInput(value, endOfRange = false) {
  if (!value) return null;
  const parts = value.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return null;
  const [year, month, day] = parts;
  const d = new Date(year, month - 1, day);
  if (Number.isNaN(d.getTime())) return null;
  return endOfRange ? endOfDay(d) : startOfDay(d);
}

function matchesDateFilter(orderDate, filter, customFrom, customTo) {
  const now = new Date();
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  if (filter === 'today') {
    return orderDate >= todayStart && orderDate <= todayEnd;
  }

  if (filter === 'tomorrow') {
    const tomorrow = new Date(todayStart);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return isSameLocalDay(orderDate, tomorrow);
  }

  if (filter === 'last7') {
    const start = new Date(todayStart);
    start.setDate(start.getDate() - 6);
    return orderDate >= start && orderDate <= todayEnd;
  }

  if (filter === 'thisMonth') {
    return (
      orderDate.getFullYear() === now.getFullYear() &&
      orderDate.getMonth() === now.getMonth()
    );
  }

  if (filter === 'custom') {
    const from = parseDateInput(customFrom, false);
    const to = parseDateInput(customTo, true);

    if (from && to) return orderDate >= from && orderDate <= to;
    if (from) return orderDate >= from;
    if (to) return orderDate <= to;
    return true;
  }

  return true;
}

export function OrderList({ pageStatus, title, subtitle, icon: PageIcon }) {
  const { orders, loading, error, fetchOrders, deleteOrder, newOrderIds } = useOrders();
  const [searchQuery, setSearchQuery] = useState('');
  const [orderToDelete, setOrderToDelete] = useState(null);
  const [dateFilter, setDateFilter] = useState('today');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  // Fetch data on page load / when switching pages (bounded silent refresh).
  useEffect(() => {
    fetchOrders(true, { pageStatus });
  }, [pageStatus, fetchOrders]);

  // Auto-refresh fallback so new orders appear without manual reload.
  // Bounded to latest rows overall + latest rows for the current status page.
  useEffect(() => {
    const interval = setInterval(() => {
      fetchOrders(true, { pageStatus });
    }, 10000);
    return () => clearInterval(interval);
  }, [fetchOrders, pageStatus]);

  const hasAnyOrderDate = useMemo(() => {
    return orders.some((order) => getOrderDate(order) !== null);
  }, [orders]);

  // Filter orders by current page's status
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesStatus = (order.status || 'pending').toLowerCase() === pageStatus.toLowerCase();
      if (!matchesStatus) return false;

      if (!searchQuery.trim()) {
        // continue to date filter
      } else {
        const q = searchQuery.toLowerCase();
        const name = (order['Name'] || order['name'] || '').toLowerCase();
        const phone = String(order['Phone number'] || order['phone number'] || order['Phone'] || '').toLowerCase();
        const address = (order['Address'] || order['address'] || '').toLowerCase();
        const orderDesc = String(order['Order'] ?? order['order'] ?? '').toLowerCase();
        const quantity = String(order['Quantity'] ?? order['quantity'] ?? order['Qty'] ?? order['qty'] ?? order['Amount'] ?? order['amount'] ?? order['Items'] ?? order['items'] ?? '').toLowerCase();
        const id = String(order.id || '');
        const matchesSearch = name.includes(q) || phone.includes(q) || address.includes(q) || orderDesc.includes(q) || quantity.includes(q) || id.includes(q);
        if (!matchesSearch) return false;
      }

      // Date filter (default: today). If no orders have a detectable date field,
      // skip date filtering so the dashboard remains usable.
      if (!hasAnyOrderDate) return true;

      const orderDate = getOrderDate(order);
      if (!orderDate) return false;

      return matchesDateFilter(orderDate, dateFilter, customFrom, customTo);
    });
  }, [orders, pageStatus, searchQuery, dateFilter, customFrom, customTo, hasAnyOrderDate]);

  // Theme configuration for page headers
  const themeStyles = {
    pending: {
      badgeBg: 'bg-amber-50 border-amber-200 text-amber-700 dark:bg-amber-500/10 dark:border-amber-500/20 dark:text-amber-300',
      iconColor: 'text-amber-600 dark:text-amber-400',
      ring: '',
    },
    preparing: {
      badgeBg: 'bg-blue-50 border-blue-200 text-blue-700 dark:bg-blue-500/10 dark:border-blue-500/20 dark:text-blue-300',
      iconColor: 'text-blue-600 dark:text-blue-400',
      ring: '',
    },
    confirmed: {
      badgeBg: 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:text-emerald-300',
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      ring: '',
    },
    cancelled: {
      badgeBg: 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-500/10 dark:border-rose-500/20 dark:text-rose-300',
      iconColor: 'text-rose-600 dark:text-rose-400',
      ring: '',
    },
  }[pageStatus] || {
    badgeBg: 'bg-slate-50 border-slate-200 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300',
    iconColor: 'text-slate-500 dark:text-slate-400',
    ring: '',
  };

  return (
    <div className="space-y-6">
      {/* Page Title & Search Bar Header */}
      <div className="flex flex-col gap-5 border-b border-[#E2E8F0] pb-6 dark:border-[#24364F] xl:flex-row xl:items-end xl:justify-between">
        <div className="min-w-0">
          <div className="flex items-start gap-3 sm:gap-4">
            {PageIcon && (
              <div className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border ${themeStyles.badgeBg}`}>
                <PageIcon className={`h-5 w-5 ${themeStyles.iconColor}`} />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-2xl font-semibold tracking-tight text-[#172B4D] dark:text-[#E8EEF6] sm:text-[30px] sm:leading-tight">
                  {title}
                </h2>
                <span className="inline-flex items-center rounded-md border border-[#D7E1EE] bg-white px-2.5 py-1 text-[11px] font-semibold tabular-nums text-[#475569] dark:border-[#2F4460] dark:bg-[#152238] dark:text-[#B7C7D9]">
                  {filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'}
                </span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[#64748B] dark:text-[#9AACBF]">
                {subtitle}
              </p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="w-full xl:w-auto">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end xl:justify-end">
            <div className="w-full sm:w-[190px]">
              <label htmlFor={`order-date-filter-${pageStatus}`} className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-[#9AACBF]">
                Date
              </label>
              <div className="relative">
                <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8A9D] dark:text-[#8FA1B8]" />
                <select
                  id={`order-date-filter-${pageStatus}`}
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="h-11 w-full appearance-none rounded-md border border-[#D7E1EE] bg-white py-2.5 pl-10 pr-9 text-sm text-[#172B4D] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-[#2F4460] dark:bg-[#152238] dark:text-[#E8EEF6] dark:focus:border-[#3B82F6] dark:focus:ring-[#3B82F6]/20"
                >
                  {DATE_FILTERS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#7B8A9D] dark:text-[#8FA1B8]">
                  <svg width="12" height="12" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                    <path d="M5 7.5L10 12.5L15 7.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
              </div>
            </div>

            {dateFilter === 'custom' && (
              <div className="grid w-full grid-cols-2 gap-3 sm:w-auto">
                <div className="sm:w-[150px]">
                  <label htmlFor={`order-date-from-${pageStatus}`} className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-[#9AACBF]">
                    From
                  </label>
                  <input
                    id={`order-date-from-${pageStatus}`}
                    type="date"
                    value={customFrom}
                    onChange={(e) => setCustomFrom(e.target.value)}
                    className="h-11 w-full rounded-md border border-[#D7E1EE] bg-white px-3 text-sm text-[#172B4D] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-[#2F4460] dark:bg-[#152238] dark:text-[#E8EEF6] dark:focus:border-[#3B82F6] dark:focus:ring-[#3B82F6]/20"
                  />
                </div>
                <div className="sm:w-[150px]">
                  <label htmlFor={`order-date-to-${pageStatus}`} className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-[#9AACBF]">
                    To
                  </label>
                  <input
                    id={`order-date-to-${pageStatus}`}
                    type="date"
                    value={customTo}
                    onChange={(e) => setCustomTo(e.target.value)}
                    className="h-11 w-full rounded-md border border-[#D7E1EE] bg-white px-3 text-sm text-[#172B4D] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-[#2F4460] dark:bg-[#152238] dark:text-[#E8EEF6] dark:focus:border-[#3B82F6] dark:focus:ring-[#3B82F6]/20"
                  />
                </div>
              </div>
            )}

            <div className="w-full sm:w-[300px] xl:w-[340px]">
              <label htmlFor={`order-search-${pageStatus}`} className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-[#9AACBF]">
                Search
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7B8A9D] dark:text-[#8FA1B8]" />
                <input
                  id={`order-search-${pageStatus}`}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search name, phone, address, qty..."
                  className="h-11 w-full rounded-md border border-[#D7E1EE] bg-white py-2.5 pl-10 pr-12 text-sm text-[#172B4D] placeholder-[#8A98A9] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-[#2F4460] dark:bg-[#152238] dark:text-[#E8EEF6] dark:placeholder-[#7F93A8] dark:focus:border-[#3B82F6] dark:focus:ring-[#3B82F6]/20"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded px-1.5 py-1 text-xs font-medium text-[#64748B] transition-colors hover:bg-[#F4F7FB] hover:text-[#172B4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 dark:text-[#9AACBF] dark:hover:bg-[#1C2D45] dark:hover:text-[#E8EEF6]"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>
          {!hasAnyOrderDate && orders.length > 0 && (
            <p className="mt-2 text-xs text-[#64748B] dark:text-[#9AACBF]">
              Date filter is ready. No date column was detected in the loaded orders, so results are shown without date filtering.
            </p>
          )}
        </div>
      </div>

      {/* Global Error Banner */}
      {error && (
        <div className="flex flex-col gap-3 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3.5 text-rose-800 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-200 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-rose-100 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400">
              <AlertOctagon className="h-4 w-4" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-rose-900 dark:text-rose-100">
                Couldn&apos;t load orders
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-rose-700 dark:text-rose-200/80">{error}</p>
            </div>
          </div>
          <button
            onClick={() => fetchOrders()}
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-md border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40 dark:border-rose-500/20 dark:bg-transparent dark:text-rose-200 dark:hover:bg-rose-500/10 cursor-pointer"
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
              className="rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-[#24364F] dark:bg-[#152238]"
            >
              <div className="flex items-center justify-between gap-3 border-b border-[#EDF2F7] pb-4 dark:border-[#24364F]">
                <div className="h-6 w-24 animate-pulse rounded bg-[#EDF2F7] dark:bg-[#1D2D42]" />
                <div className="h-6 w-20 animate-pulse rounded-full bg-[#EDF2F7] dark:bg-[#1D2D42]" />
              </div>
              <div className="mt-4 space-y-4">
                {[0, 1, 2, 3].map((row) => (
                  <div key={row} className="flex items-start gap-3">
                    <div className="h-9 w-9 animate-pulse rounded-md bg-[#EDF2F7] dark:bg-[#1D2D42]" />
                    <div className="flex-1 space-y-2">
                      <div className="h-2.5 w-16 animate-pulse rounded bg-[#EDF2F7] dark:bg-[#1D2D42]" />
                      <div className="h-3.5 w-full max-w-[180px] animate-pulse rounded bg-[#EDF2F7] dark:bg-[#1D2D42]" />
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[#EDF2F7] pt-4 dark:border-[#24364F]">
                <div className="h-9 animate-pulse rounded-md bg-[#EDF2F7] dark:bg-[#1D2D42]" />
                <div className="h-9 animate-pulse rounded-md bg-[#EDF2F7] dark:bg-[#1D2D42]" />
                <div className="h-9 animate-pulse rounded-md bg-[#EDF2F7] dark:bg-[#1D2D42]" />
              </div>
            </div>
          ))}
          <div className="col-span-full flex items-center justify-center gap-2 pt-1 text-sm text-[#64748B] dark:text-[#9AACBF]">
            <Loader2 className="h-4 w-4 animate-spin text-[#2563EB] dark:text-[#60A5FA]" />
            <span>Loading orders...</span>
          </div>
        </div>
      ) : filteredOrders.length === 0 ? (
        /* Empty State */
        <div className="flex min-h-[320px] flex-col items-center justify-center rounded-lg border border-dashed border-[#CBD5E1] bg-white px-6 py-14 text-center dark:border-[#344C68] dark:bg-[#132033]">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] text-[#64748B] dark:border-[#2F4460] dark:bg-[#18283D] dark:text-[#9AACBF]">
            <Inbox className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-semibold text-[#172B4D] dark:text-[#E8EEF6]">
            {searchQuery ? 'No matching orders found' : 'No orders found for this date'}
          </h3>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#64748B] dark:text-[#9AACBF]">
            {searchQuery
              ? `No orders in ${title.toLowerCase()} matched "${searchQuery}" for the selected date filter.`
              : `There are no ${pageStatus} orders for the selected date range.`}
          </p>
          {searchQuery ? (
            <button
              onClick={() => setSearchQuery('')}
              className="mt-5 inline-flex items-center gap-2 rounded-md border border-[#D7E1EE] bg-white px-4 py-2.5 text-sm font-medium text-[#172B4D] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 dark:border-[#2F4460] dark:bg-[#152238] dark:text-[#E8EEF6] dark:hover:bg-[#1C2D45]"
            >
              Clear search
            </button>
          ) : (
            <button
              onClick={() => fetchOrders()}
              className="mt-5 inline-flex items-center gap-2 rounded-md border border-[#D7E1EE] bg-white px-4 py-2.5 text-sm font-medium text-[#172B4D] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 dark:border-[#2F4460] dark:bg-[#152238] dark:text-[#E8EEF6] dark:hover:bg-[#1C2D45] cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              Refresh orders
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
              isNew={Boolean(newOrderIds?.[order.id])}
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

