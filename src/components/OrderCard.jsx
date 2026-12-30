import { useLayoutEffect, useRef, useState } from 'react';
import {
  User,
  Phone,
  MapPin,
  FileText,
  Boxes,
  Clock,
  ChefHat,
  CheckCircle2,
  XCircle,
  Trash2,
  ExternalLink,
  Loader2,
} from 'lucide-react';
import { useOrders } from '../context/useOrders';

export function OrderCard({ order, currentPage, onRequestDelete, isNew = false }) {
  const { updateOrderStatus, mutatingOrderIds } = useOrders();
  const mutation = mutatingOrderIds?.[order.id];
  const isMutating = Boolean(mutation);
  const isDeleting = mutation?.type === 'delete';
  const [showFullOrder, setShowFullOrder] = useState(false);
  const [orderOverflows, setOrderOverflows] = useState(false);
  const orderTextRef = useRef(null);

  const name = order['Name'] || order['name'] || 'Unnamed Customer';
  const phone = order['Phone number'] || order['phone number'] || order['Phone'] || 'No phone provided';
  const address = order['Address'] || order['address'] || 'No address provided';
  const orderDetails = order['Order'] ?? order['order'] ?? '';
  // Read quantity from Quantity, Qty, Amount or Items column
  const rawQuantity = order['Quantity'] ?? order['quantity'] ?? order['Qty'] ?? order['qty'] ?? order['Amount'] ?? order['amount'] ?? order['Items'] ?? order['items'] ?? '';
  const currentStatus = order.status || 'pending';

  // Format order description
  const formattedOrder = typeof orderDetails === 'object' && orderDetails !== null
    ? (Array.isArray(orderDetails) ? orderDetails.join(', ') : JSON.stringify(orderDetails))
    : String(orderDetails || '');

  // Format quantity cleanly without currency symbol
  const formattedQuantity = String(rawQuantity || '').trim();

  // Sanitize phone for tel/whatsapp links
  const sanitizedPhone = phone ? String(phone).replace(/[^0-9+]/g, '') : '';

  const statusConfig = {
    pending: {
      label: 'Pending',
      badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20',
      dot: 'bg-amber-500',
    },
    preparing: {
      label: 'Preparing',
      badge: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:border-blue-500/20',
      dot: 'bg-blue-500',
    },
    confirmed: {
      label: 'Confirmed',
      badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20',
      dot: 'bg-emerald-500',
    },
    cancelled: {
      label: 'Cancelled',
      badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-300 dark:border-rose-500/20',
      dot: 'bg-rose-500',
    },
  };

  const status = statusConfig[currentStatus] || statusConfig.pending;

  useLayoutEffect(() => {
    const el = orderTextRef.current;
    if (!el || showFullOrder) return;
    setOrderOverflows(el.scrollHeight > el.clientHeight + 1);
  }, [formattedOrder, showFullOrder]);

  return (
    <article className={`group flex flex-col rounded-lg border p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-150 ease-out hover:-translate-y-0.5 hover:shadow-[0_6px_16px_rgba(15,23,42,0.08)] dark:shadow-none ${
      isNew
        ? 'border-[#93BDF8] bg-[#F7FAFF] ring-1 ring-[#BFDBFE] dark:border-[#3B82F6]/40 dark:bg-[#162844] dark:ring-[#3B82F6]/20'
        : 'border-[#E2E8F0] bg-white dark:border-[#24364F] dark:bg-[#152238] dark:hover:border-[#345173]'
    }`}>
      {/* Top Header: ID & Status Badge */}
      <div className="flex items-start justify-between gap-3 border-b border-[#EDF2F7] pb-3 dark:border-[#24364F]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded border border-[#D7E1EE] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-semibold tracking-[0.02em] text-[#475569] dark:border-[#2F4460] dark:bg-[#111C2F] dark:text-[#C3D1E2]">
              Order #{order.id}
            </span>
            {isNew && (
              <span className="inline-flex items-center rounded border border-[#BFDBFE] bg-[#DBEAFE] px-2 py-0.5 text-[10px] font-bold tracking-[0.08em] text-[#1D4ED8] dark:border-[#3B82F6]/30 dark:bg-[#1A3352] dark:text-[#93C5FD]">
                NEW
              </span>
            )}
            {formattedQuantity && (
              <span className="inline-flex items-center gap-1.5 rounded border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-semibold text-[#1D4ED8] dark:border-[#2F4F7A] dark:bg-[#172B45] dark:text-[#93BDF8]">
                <Boxes className="h-3 w-3" />
                Qty {formattedQuantity}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-[11px] text-[#64748B] dark:text-[#9AACBF]">
            {isNew ? 'New order received' : 'Customer order details'}
          </p>
        </div>

        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${status.badge}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${status.dot} ${currentStatus === 'pending' ? 'animate-pulse' : ''}`} />
          {status.label}
        </span>
      </div>

      {/* Customer & Order Details */}
      <div className="flex-1 space-y-3 py-3">
        {/* Name */}
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#F4F7FB] text-[#64748B] dark:bg-[#111C2F] dark:text-[#8FA3BA]">
            <User className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7B8A9D] dark:text-[#8FA1B8]">
              Name
            </p>
            <p className="mt-0.5 truncate text-[13px] font-semibold text-[#172B4D] dark:text-[#E8EEF6]" title={name}>
              {name}
            </p>
          </div>
        </div>

        {/* Phone */}
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#F4F7FB] text-[#64748B] dark:bg-[#111C2F] dark:text-[#8FA3BA]">
            <Phone className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7B8A9D] dark:text-[#8FA1B8]">
              Phone
            </p>
            <div className="mt-0.5 flex items-center gap-2">
              <span className="truncate text-[13px] text-[#334155] dark:text-[#D5DFEA]">
                {phone}
              </span>
              {sanitizedPhone && (
                <a
                  href={`tel:${sanitizedPhone}`}
                  aria-label={`Call ${phone}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded p-1 text-[#7B8A9D] transition-colors hover:bg-[#EFF6FF] hover:text-[#2563EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 dark:text-[#8FA1B8] dark:hover:bg-[#1A2C44] dark:hover:text-[#7FB0F8]"
                  title="Call customer"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Address */}
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#F4F7FB] text-[#64748B] dark:bg-[#111C2F] dark:text-[#8FA3BA]">
            <MapPin className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7B8A9D] dark:text-[#8FA1B8]">
              Address
            </p>
            <p
              className="mt-0.5 line-clamp-2 text-[13px] leading-relaxed text-[#475569] dark:text-[#C3D1E2]"
              title={address}
            >
              {address}
            </p>
          </div>
        </div>

        {/* Order */}
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#F4F7FB] text-[#64748B] dark:bg-[#111C2F] dark:text-[#8FA3BA]">
            <FileText className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7B8A9D] dark:text-[#8FA1B8]">
              Order
            </p>
            <p
              ref={orderTextRef}
              className={`mt-0.5 text-[13px] leading-relaxed text-[#334155] dark:text-[#D5DFEA] ${showFullOrder ? '' : 'line-clamp-1'}`}
              title={formattedOrder || 'No order details'}
            >
              {formattedOrder || <span className="italic text-[#94A3B8] dark:text-[#7F93A8]">No order details</span>}
            </p>
            {formattedOrder && (
              <button
                type="button"
                onClick={() => setShowFullOrder((v) => !v)}
                aria-hidden={!(orderOverflows || showFullOrder)}
                tabIndex={orderOverflows || showFullOrder ? 0 : -1}
                className={`mt-1 text-[11px] font-semibold text-[#2563EB] transition-colors hover:text-[#1D4ED8] dark:text-[#7FB0F8] dark:hover:text-[#93C5FD] ${orderOverflows || showFullOrder ? '' : 'invisible pointer-events-none'}`}
              >
                {showFullOrder ? 'Show less' : 'Show more'}
              </button>
            )}
          </div>
        </div>

        {/* Quantity */}
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#EFF6FF] text-[#2563EB] dark:bg-[#172B45] dark:text-[#7FB0F8]">
            <Boxes className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7B8A9D] dark:text-[#8FA1B8]">
              Quantity
            </p>
            <p className="mt-0.5 text-[13px] font-semibold text-[#172B4D] dark:text-[#E8EEF6]">
              {formattedQuantity || (
                <span className="font-normal italic text-[#94A3B8] dark:text-[#7F93A8]">Not specified</span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-auto space-y-2.5 border-t border-[#EDF2F7] pt-3 dark:border-[#24364F]">
        {isMutating && (
          <div className="inline-flex items-center gap-2 text-[11px] font-medium text-[#64748B] dark:text-[#9AACBF]" aria-live="polite">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2563EB] dark:text-[#60A5FA]" />
            <span>{isDeleting ? 'Deleting order...' : 'Saving status...'}</span>
          </div>
        )}

        <div className={`grid gap-2 ${currentStatus === 'pending' ? 'grid-cols-2' : 'grid-cols-3'}`}>
          {/* Pending Button */}
          {currentStatus !== 'pending' && (
            <button
              type="button"
              onClick={() => updateOrderStatus(order.id, 'pending')}
              disabled={isMutating}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-[#D7E1EE] bg-white px-2 text-[11px] font-semibold text-[#475569] transition-colors hover:border-amber-200 hover:bg-amber-50 hover:text-amber-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/35 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#2F4460] dark:bg-[#111C2F] dark:text-[#C3D1E2] dark:hover:border-amber-500/25 dark:hover:bg-amber-500/10 dark:hover:text-amber-300 cursor-pointer"
              title="Mark as Pending"
            >
              <Clock className="h-3.5 w-3.5 shrink-0" />
              <span>Pending</span>
            </button>
          )}

          {/* Preparing Button (only for Pending orders) */}
          {currentStatus === 'pending' && (
            <button
              type="button"
              onClick={() => updateOrderStatus(order.id, 'preparing')}
              disabled={isMutating}
              className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-2 text-[11px] font-semibold text-blue-700 transition-colors hover:bg-blue-100 hover:border-blue-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/30 disabled:cursor-not-allowed disabled:opacity-60 dark:border-blue-500/25 dark:bg-blue-500/10 dark:text-blue-300 dark:hover:bg-blue-500/15 cursor-pointer"
              title="Mark as Preparing"
            >
              <ChefHat className="h-3.5 w-3.5 shrink-0" />
              <span>Preparing</span>
            </button>
          )}

          {/* Cancel Button (hidden on Pending cards; preserved elsewhere) */}
          {currentStatus !== 'pending' && (
            <button
              type="button"
              disabled={currentStatus === 'cancelled' || isMutating}
              onClick={() => updateOrderStatus(order.id, 'cancelled')}
              className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-2 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/30 disabled:cursor-not-allowed disabled:opacity-60 ${
                currentStatus === 'cancelled'
                  ? 'cursor-default border border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/25 dark:bg-rose-500/10 dark:text-rose-300'
                  : 'border border-[#D7E1EE] bg-white text-[#475569] hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 dark:border-[#2F4460] dark:bg-[#111C2F] dark:text-[#C3D1E2] dark:hover:border-rose-500/25 dark:hover:bg-rose-500/10 dark:hover:text-rose-300 cursor-pointer'
              }`}
              title={currentStatus === 'cancelled' ? 'Current status: Cancelled' : 'Mark as Cancelled'}
            >
              <XCircle className="h-3.5 w-3.5 shrink-0" />
              <span>Cancel</span>
            </button>
          )}

          {/* Confirm Button */}
          <button
            type="button"
            disabled={currentStatus === 'confirmed' || isMutating}
            onClick={() => updateOrderStatus(order.id, 'confirmed')}
            className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-2 text-[11px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/35 disabled:cursor-not-allowed disabled:opacity-60 ${
              currentStatus === 'confirmed'
                ? 'cursor-default border border-[#93BDF8] bg-[#DBEAFE] text-[#1D4ED8] dark:border-[#3B82F6]/35 dark:bg-[#1A3352] dark:text-[#93C5FD]'
                : 'border border-[#2563EB] bg-[#2563EB] text-white hover:bg-[#1D4ED8] hover:border-[#1D4ED8] dark:border-[#3B82F6] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] cursor-pointer'
            }`}
            title={currentStatus === 'confirmed' ? 'Current status: Confirmed' : 'Mark as Confirmed'}
          >
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>Confirm</span>
          </button>
        </div>

        {/* ONLY on Cancelled Page: Red Delete Button */}
        {currentPage === 'cancelled' && (
          <button
            type="button"
            onClick={() => onRequestDelete(order)}
            disabled={isMutating}
            className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-rose-200 bg-white px-3 py-2 text-[11px] font-semibold text-rose-700 transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/30 disabled:cursor-not-allowed disabled:opacity-60 dark:border-rose-500/25 dark:bg-transparent dark:text-rose-300 dark:hover:bg-rose-500/10 cursor-pointer"
          >
            {isDeleting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Trash2 className="h-3.5 w-3.5" />}
            <span>{isDeleting ? 'Deleting...' : 'Delete Order Permanently'}</span>
          </button>
        )}
      </div>
    </article>
  );
}

