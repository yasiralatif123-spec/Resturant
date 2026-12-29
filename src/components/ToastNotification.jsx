import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export function ToastNotification({ toast, onClose }) {
  if (!toast) return null;

  const isError = toast.type === 'error';
  const isSuccess = toast.type === 'success';

  const styles = isError
    ? {
        wrap: 'border-rose-500/20 bg-white/95 dark:bg-[#162033]/95',
        iconWrap: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
        title: 'Error',
      }
    : isSuccess
    ? {
        wrap: 'border-emerald-500/20 bg-white/95 dark:bg-[#162033]/95',
        iconWrap: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
        title: 'Success',
      }
    : {
        wrap: 'border-slate-200 bg-white/95 dark:border-[#2a3a55] dark:bg-[#162033]/95',
        iconWrap: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
        title: 'Update',
      };

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex justify-end sm:inset-x-auto sm:right-5 sm:bottom-5">
      <div className="animate-fade-in pointer-events-auto w-full max-w-sm">
        <div
          className={`flex items-start gap-3 rounded-xl border p-4 shadow-lg shadow-slate-950/5 backdrop-blur-md dark:shadow-[0_16px_40px_rgba(0,0,0,0.35)] ${styles.wrap}`}
        >
          <div className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${styles.iconWrap}`}>
            {isError && <AlertCircle className="h-4 w-4" />}
            {isSuccess && <CheckCircle2 className="h-4 w-4" />}
            {!isError && !isSuccess && <Info className="h-4 w-4" />}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
              {styles.title}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-slate-800 dark:text-slate-100">
              {toast.message}
            </p>
          </div>

          <button
            onClick={onClose}
            type="button"
            aria-label="Close notification"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/50 dark:text-slate-500 dark:hover:bg-[#1d2a3f] dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
