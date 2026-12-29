import {
  User,
  Phone,
  MapPin,
  FileText,
  Boxes,
  Clock,
  CheckCircle2,
  XCircle,
  Trash2,
  ExternalLink,
} from 'lucide-react';
import { useOrders } from '../context/useOrders';

export function OrderCard({ order, currentPage, onRequestDelete }) {
  const { updateOrderStatus } = useOrders();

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
      badge: 'bg-amber-500/10 text-amber-700 border-amber-500/20 dark:text-amber-300',
      dot: 'bg-amber-400',
    },
    confirmed: {
      label: 'Confirmed',
      badge: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-300',
      dot: 'bg-emerald-400',
    },
    cancelled: {
      label: 'Cancelled',
      badge: 'bg-rose-500/10 text-rose-700 border-rose-500/20 dark:text-rose-300',
      dot: 'bg-rose-400',
    },
  };

  const status = statusConfig[currentStatus] || statusConfig.pending;

  return (
    <article className="group flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md dark:border-[#24324a] dark:bg-[#162033] dark:shadow-[0_1px_2px_rgba(0,0,0,0.2)] dark:hover:border-[#35507a] dark:hover:bg-[#18253a] dark:hover:shadow-[0_12px_28px_rgba(0,0,0,0.28)]">
      {/* Top Header: ID & Status Badge */}
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4 dark:border-[#24324a]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-slate-600 dark:border-[#2f4060] dark:bg-[#111b2d] dark:text-slate-300">
              Order #{order.id}
            </span>
            {formattedQuantity && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-blue-500/15 bg-blue-500/10 px-2.5 py-1 text-[11px] font-semibold text-blue-700 dark:text-blue-300">
                <Boxes className="h-3.5 w-3.5" />
                Qty {formattedQuantity}
              </span>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">Customer order details</p>
        </div>

        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${status.badge}`}>
          <span className={`h-1.5 w-1.5 rounded-full ${status.dot} ${currentStatus === 'pending' ? 'animate-pulse' : ''}`} />
          {status.label}
        </span>
      </div>

      {/* Customer & Order Details */}
      <div className="flex-1 space-y-4 py-4">
        {/* Name */}
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-[#111b2d] dark:text-slate-400">
            <User className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
              Name
            </p>
            <h4 className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-white" title={name}>
              {name}
            </h4>
          </div>
        </div>

        {/* Phone */}
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-[#111b2d] dark:text-slate-400">
            <Phone className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
              Phone
            </p>
            <div className="mt-1 flex items-center gap-2">
              <span className="truncate text-sm text-slate-700 dark:text-slate-200">
                {phone}
              </span>
              {sanitizedPhone && (
                <a
                  href={`tel:${sanitizedPhone}`}
                  aria-label={`Call ${phone}`}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 dark:hover:bg-[#22314a] dark:hover:text-emerald-400"
                  title="Call customer"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Address */}
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-[#111b2d] dark:text-slate-400">
            <MapPin className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
              Address
            </p>
            <p
              className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300"
              title={address}
            >
              {address}
            </p>
          </div>
        </div>

        {/* Order */}
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 dark:bg-[#111b2d] dark:text-slate-400">
            <FileText className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
              Order
            </p>
            <p
              className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-800 dark:text-slate-200"
              title={formattedOrder || 'No order details'}
            >
              {formattedOrder || <span className="italic text-slate-400 dark:text-slate-500">No order details</span>}
            </p>
          </div>
        </div>

        {/* Quantity */}
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
            <Boxes className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 dark:text-slate-500">
              Quantity
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
              {formattedQuantity || (
                <span className="font-normal italic text-slate-400 dark:text-slate-500">Not specified</span>
              )}
            </p>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="mt-auto space-y-3 border-t border-slate-100 pt-4 dark:border-[#24324a]">
        <div className="grid grid-cols-3 gap-2">
          {/* Pending Button */}
          <button
            type="button"
            disabled={currentStatus === 'pending'}
            onClick={() => updateOrderStatus(order.id, 'pending')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40 ${
              currentStatus === 'pending'
                ? 'cursor-default border border-amber-500/25 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-amber-500/25 hover:bg-amber-500/10 hover:text-amber-700 dark:border-[#2a3a55] dark:bg-[#111b2d] dark:text-slate-300 dark:hover:text-amber-300 cursor-pointer'
            }`}
            title={currentStatus === 'pending' ? 'Current status: Pending' : 'Mark as Pending'}
          >
            <Clock className="h-3.5 w-3.5 shrink-0" />
            <span>Pending</span>
          </button>

          {/* Cancel Button */}
          <button
            type="button"
            disabled={currentStatus === 'cancelled'}
            onClick={() => updateOrderStatus(order.id, 'cancelled')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40 ${
              currentStatus === 'cancelled'
                ? 'cursor-default border border-rose-500/25 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-rose-500/25 hover:bg-rose-500/10 hover:text-rose-700 dark:border-[#2a3a55] dark:bg-[#111b2d] dark:text-slate-300 dark:hover:text-rose-300 cursor-pointer'
            }`}
            title={currentStatus === 'cancelled' ? 'Current status: Cancelled' : 'Mark as Cancelled'}
          >
            <XCircle className="h-3.5 w-3.5 shrink-0" />
            <span>Cancel</span>
          </button>

          {/* Confirm Button */}
          <button
            type="button"
            disabled={currentStatus === 'confirmed'}
            onClick={() => updateOrderStatus(order.id, 'confirmed')}
            className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 py-2 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/40 ${
              currentStatus === 'confirmed'
                ? 'cursor-default border border-emerald-500/25 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'border border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-500/25 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-[#2a3a55] dark:bg-[#111b2d] dark:text-slate-300 dark:hover:text-emerald-300 cursor-pointer'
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
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-semibold text-rose-700 transition hover:border-rose-300 hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/15 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete Order Permanently</span>
          </button>
        )}
      </div>
    </article>
  );
}
