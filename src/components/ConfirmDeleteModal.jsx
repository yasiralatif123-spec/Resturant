import { AlertTriangle, Trash2, X } from 'lucide-react';

export function ConfirmDeleteModal({ isOpen, onClose, onConfirm, order }) {
  if (!isOpen || !order) return null;

  const customerName = order['Name'] || order['name'] || 'this customer';
  const orderId = order.id;
  const orderDesc = order['Order'] ?? order['order'] ?? '';
  const rawQuantity = order['Quantity'] ?? order['quantity'] ?? order['Qty'] ?? order['qty'] ?? order['Amount'] ?? order['amount'] ?? order['Items'] ?? order['items'] ?? '';
  const phone = order['Phone number'] || order['phone number'] || order['Phone'] || '';
  const address = order['Address'] || order['address'] || '';

  const formattedOrder = typeof orderDesc === 'object' && orderDesc !== null
    ? (Array.isArray(orderDesc) ? orderDesc.join(', ') : JSON.stringify(orderDesc))
    : String(orderDesc || '');

  const formattedQuantity = String(rawQuantity || '').trim();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-sm animate-fade-in dark:bg-[#050b16]/70">
      <div
        className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-[#2a3a55] dark:bg-[#162033] dark:shadow-[0_24px_80px_rgba(0,0,0,0.45)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <button
          onClick={onClose}
          type="button"
          aria-label="Close dialog"
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 dark:text-slate-500 dark:hover:bg-[#1d2a3f] dark:hover:text-slate-200"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-4 pr-8">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-rose-500/20 bg-rose-500/10 text-rose-600 dark:text-rose-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-rose-600 dark:text-rose-400">
              Permanent action
            </p>
            <h3 id="modal-title" className="mt-1 text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
              Delete Order #{orderId}?
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
              This will permanently remove the order from the dashboard and Supabase. This action cannot be undone.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-[#2a3a55] dark:bg-[#111b2d]">
          <div className="space-y-2.5 text-sm">
            <div className="flex items-start justify-between gap-4">
              <span className="text-slate-500 dark:text-slate-400">Customer</span>
              <span className="text-right font-medium text-slate-900 dark:text-white">{customerName}</span>
            </div>
            {phone && (
              <div className="flex items-start justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Phone</span>
                <span className="text-right text-slate-700 dark:text-slate-200">{phone}</span>
              </div>
            )}
            {formattedOrder && (
              <div className="flex items-start justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Order</span>
                <span className="text-right text-slate-700 dark:text-slate-200">{formattedOrder}</span>
              </div>
            )}
            {formattedQuantity && (
              <div className="flex items-start justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Quantity</span>
                <span className="text-right font-medium text-blue-700 dark:text-blue-300">{formattedQuantity}</span>
              </div>
            )}
            {address && (
              <div className="flex items-start justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Address</span>
                <span className="max-w-[220px] text-right text-slate-700 dark:text-slate-200">{address}</span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 dark:border-[#2a3a55] dark:bg-[#111b2d] dark:text-slate-200 dark:hover:bg-[#1d2a3f] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm(orderId);
              onClose();
            }}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-rose-500/20 bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            Delete permanently
          </button>
        </div>
      </div>
    </div>
  );
}
