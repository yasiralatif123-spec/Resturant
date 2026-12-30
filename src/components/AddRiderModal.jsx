import { useState } from 'react';
import { Pencil, UserPlus, X } from 'lucide-react';

export function AddRiderModal({
  isOpen,
  onClose,
  onSubmit,
  submitting = false,
  error = '',
  initialName = '',
  initialPhone = '',
  isEdit = false,
}) {
  const [name, setName] = useState(String(initialName ?? ''));
  const [phone, setPhone] = useState(String(initialPhone ?? ''));
  const [localError, setLocalError] = useState('');

  if (!isOpen) return null;

  const handleClose = () => {
    if (submitting) return;
    setLocalError('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = String(name ?? '').trim();
    const trimmedPhone = String(phone ?? '').trim();

    if (!trimmedName || !trimmedPhone) {
      setLocalError('Name and phone number are required.');
      return;
    }

    setLocalError('');
    await onSubmit({ name: trimmedName, phone: trimmedPhone });
  };

  const displayError = localError || error;
  const Icon = isEdit ? Pencil : UserPlus;
  const title = isEdit ? 'Edit Rider' : 'Add Rider';
  const eyebrow = isEdit ? 'Update rider' : 'New rider';
  const description = isEdit
    ? 'Update the rider details and save your changes.'
    : 'Enter the rider details below to add them to the riders list.';
  const submitText = submitting ? (isEdit ? 'Saving...' : 'Adding...') : (isEdit ? 'Save Changes' : 'Add Rider');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 animate-fade-in dark:bg-[#050B16]/70">
      <div
        className="relative w-full max-w-md rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-[0_20px_48px_rgba(15,23,42,0.18)] dark:border-[#2A3C55] dark:bg-[#152238] dark:shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="rider-modal-title"
      >
        <button
          onClick={handleClose}
          type="button"
          aria-label="Close dialog"
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#F4F7FB] hover:text-[#172B4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 dark:text-[#9AACBF] dark:hover:bg-[#1C2D45] dark:hover:text-[#E8EEF6] disabled:opacity-60"
          disabled={submitting}
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-4 pr-8">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] text-[#2563EB] dark:border-[#2F4F7A] dark:bg-[#172B45] dark:text-[#7FB0F8]">
            <Icon className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2563EB] dark:text-[#7FB0F8]">
              {eyebrow}
            </p>
            <h3 id="rider-modal-title" className="mt-1 text-lg font-semibold tracking-tight text-[#172B4D] dark:text-[#E8EEF6]">
              {title}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#64748B] dark:text-[#9AACBF]">
              {description}
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="rider-name" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-[#9AACBF]">
              Name
            </label>
            <input
              id="rider-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Rider name"
              className="h-11 w-full rounded-md border border-[#D7E1EE] bg-white px-3 text-sm text-[#172B4D] placeholder-[#8A98A9] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-[#2F4460] dark:bg-[#111C2F] dark:text-[#E8EEF6] dark:placeholder-[#7F93A8] dark:focus:border-[#3B82F6] dark:focus:ring-[#3B82F6]/20"
              disabled={submitting}
              autoComplete="off"
            />
          </div>

          <div>
            <label htmlFor="rider-phone" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-[#9AACBF]">
              Phone number
            </label>
            <input
              id="rider-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="03XX XXXXXXX"
              className="h-11 w-full rounded-md border border-[#D7E1EE] bg-white px-3 text-sm text-[#172B4D] placeholder-[#8A98A9] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-[#2F4460] dark:bg-[#111C2F] dark:text-[#E8EEF6] dark:placeholder-[#7F93A8] dark:focus:border-[#3B82F6] dark:focus:ring-[#3B82F6]/20"
              disabled={submitting}
              autoComplete="off"
            />
          </div>

          {displayError && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-200">
              {displayError}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={handleClose}
              disabled={submitting}
              className="inline-flex h-10 items-center justify-center rounded-md border border-[#D7E1EE] bg-white px-4 text-sm font-medium text-[#172B4D] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 disabled:opacity-60 dark:border-[#2F4460] dark:bg-[#111C2F] dark:text-[#E8EEF6] dark:hover:bg-[#1C2D45] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-[#2563EB] bg-[#2563EB] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] hover:border-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/35 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
            >
              <Icon className="h-4 w-4" />
              {submitText}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
