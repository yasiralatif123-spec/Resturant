import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export function ToastNotification({ toast, onClose }) {
  if (!toast) return null;

  const isError = toast.type === 'error';
  const isSuccess = toast.type === 'success';

  const styles = isError
    ? {
        wrap: 'border-rose-200 dark:border-rose-500/25',
        iconWrap: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400',
        title: 'Error',
      }
    : isSuccess
    ? {
        wrap: 'border-emerald-200 dark:border-emerald-500/25',
        iconWrap: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400',
        title: 'Success',
      }
    : {
        wrap: 'border-[#D7E1EE] dark:border-[#2F4460]',
        iconWrap: 'bg-[#EFF6FF] text-[#2563EB] dark:bg-[#1A2C44] dark:text-[#7FB0F8]',
        title: 'Update',
      };

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-end sm:inset-x-auto sm:right-5 sm:bottom-5">
      <div className="animate-fade-in pointer-events-auto w-full max-w-sm">
        <div
          className={`flex items-start gap-3 rounded-lg border bg-white p-4 shadow-[0_8px_24px_rgba(15,23,42,0.12)] dark:bg-[#152238] dark:shadow-[0_16px_36px_rgba(0,0,0,0.35)] ${styles.wrap}`}
        >
          <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md ${styles.iconWrap}`}>
            {isError && <AlertCircle className="h-4 w-4" />}
            {isSuccess && <CheckCircle2 className="h-4 w-4" />}
            {!isError && !isSuccess && <Info className="h-4 w-4" />}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-[#9AACBF]">
              {styles.title}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-[#172B4D] dark:text-[#E8EEF6]">
              {toast.message}
            </p>
          </div>

          <button
            onClick={onClose}
            type="button"
            aria-label="Close notification"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#7B8A9D] transition-colors hover:bg-[#F4F7FB] hover:text-[#172B4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 dark:text-[#8FA1B8] dark:hover:bg-[#1C2D45] dark:hover:text-[#E8EEF6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
