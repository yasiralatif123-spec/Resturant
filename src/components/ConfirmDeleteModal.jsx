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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 animate-fade-in dark:bg-[#050B16]/70">
      <div
        className="relative w-full max-w-md rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-[0_20px_48px_rgba(15,23,42,0.18)] dark:border-[#2A3C55] dark:bg-[#152238] dark:shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <button
          onClick={onClose}
          type="button"
          aria-label="Close dialog"
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#F4F7FB] hover:text-[#172B4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 dark:text-[#9AACBF] dark:hover:bg-[#1C2D45] dark:hover:text-[#E8EEF6]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-4 pr-8">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-rose-600 dark:text-rose-400">
              Permanent action
            </p>
            <h3 id="modal-title" className="mt-1 text-lg font-semibold tracking-tight text-[#172B4D] dark:text-[#E8EEF6]">
              Delete Order #{orderId}?
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#64748B] dark:text-[#9AACBF]">
              This will permanently remove the order from the dashboard and Supabase. This action cannot be undone.
            </p>
          </div>
        </div>

        <div className="mt-5 rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-4 dark:border-[#2A3C55] dark:bg-[#111C2F]">
          <div className="space-y-2.5 text-sm">
            <div className="flex items-start justify-between gap-4">
              <span className="text-[#64748B] dark:text-[#9AACBF]">Customer</span>
              <span className="text-right font-medium text-[#172B4D] dark:text-[#E8EEF6]">{customerName}</span>
            </div>
            {phone && (
              <div className="flex items-start justify-between gap-4">
                <span className="text-[#64748B] dark:text-[#9AACBF]">Phone</span>
                <span className="text-right text-[#334155] dark:text-[#D5DFEA]">{phone}</span>
              </div>
            )}
            {formattedOrder && (
              <div className="flex items-start justify-between gap-4">
                <span className="text-[#64748B] dark:text-[#9AACBF]">Order</span>
                <span className="text-right text-[#334155] dark:text-[#D5DFEA]">{formattedOrder}</span>
              </div>
            )}
            {formattedQuantity && (
              <div className="flex items-start justify-between gap-4">
                <span className="text-[#64748B] dark:text-[#9AACBF]">Quantity</span>
                <span className="text-right font-medium text-[#1D4ED8] dark:text-[#93BDF8]">{formattedQuantity}</span>
              </div>
            )}
            {address && (
              <div className="flex items-start justify-between gap-4">
                <span className="text-[#64748B] dark:text-[#9AACBF]">Address</span>
                <span className="max-w-[220px] text-right text-[#334155] dark:text-[#D5DFEA]">{address}</span>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 items-center justify-center rounded-md border border-[#D7E1EE] bg-white px-4 text-sm font-medium text-[#172B4D] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 dark:border-[#2F4460] dark:bg-[#111C2F] dark:text-[#E8EEF6] dark:hover:bg-[#1C2D45] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm(orderId);
              onClose();
            }}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-rose-600 bg-rose-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-rose-700 hover:border-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/35 cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
            Delete permanently
          </button>
        </div>
      </div>
    </div>
  );
}
