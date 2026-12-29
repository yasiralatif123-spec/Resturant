import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, FileUp, Loader2, Upload, X } from 'lucide-react';
import { supabase } from '../supabaseClient';

const ACCEPTED_TYPES = '.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp';

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentUploadModal({ isOpen, mode, onClose }) {
  const [files, setFiles] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const inputRef = useRef(null);
  const dialogRef = useRef(null);
  const triggerRef = useRef(null);
  const wasOpenRef = useRef(false);

  const isNewMenu = mode === 'new';
  const title = isNewMenu ? 'Upload new menu' : 'Append document';
  const description = isNewMenu
    ? 'This will remove all existing rows from the Supabase "documents" table, then upload the selected document(s) to n8n.'
    : 'Selected document(s) will be uploaded to n8n. Existing Supabase data will not be changed.';

  const submissionUrl = import.meta.env.VITE_SUBMISSION_URL || '';

  const canSubmit = files.length > 0 && !isSubmitting;

  const totalSize = useMemo(() => files.reduce((sum, f) => sum + (f.size || 0), 0), [files]);

  const resetState = () => {
    setFiles([]);
    setError('');
    setSuccess('');
    setIsSubmitting(false);
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetState();
    onClose();
  };

  useEffect(() => {
    if (isOpen && mode) {
      triggerRef.current = document.activeElement;
      wasOpenRef.current = true;
    }
  }, [isOpen, mode]);

  useEffect(() => {
    if (!isOpen || !mode) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        const trigger = triggerRef.current;
        if (trigger && typeof trigger.focus === 'function' && trigger.isConnected) {
          trigger.focus();
        }
      }
      return undefined;
    }

    const dialog = dialogRef.current;
    const focusableSelector =
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    const getFocusables = () => {
      if (!dialog) return [];
      return Array.from(dialog.querySelectorAll(focusableSelector)).filter(
        (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true'
      );
    };

    const focusFirst = () => {
      const focusables = getFocusables();
      (focusables[0] || dialog)?.focus();
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (!isSubmitting) {
          resetState();
          onClose();
        }
        return;
      }

      if (e.key !== 'Tab' || !dialog) return;
      const focusables = getFocusables();
      if (focusables.length === 0) {
        e.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;

      if (e.shiftKey) {
        if (active === first || !dialog.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (active === last) {
        e.preventDefault();
        first.focus();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const raf = window.requestAnimationFrame(focusFirst);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, mode, isSubmitting, onClose]);

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    setFiles(selected);
    setError('');
    setSuccess('');
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleSubmit = async () => {
    setError('');
    setSuccess('');

    if (!submissionUrl) {
      setError('Missing VITE_SUBMISSION_URL in .env. Add the n8n form/webhook URL and restart the dev server.');
      return;
    }

    if (files.length === 0) {
      setError('Please select at least one document to upload.');
      return;
    }

    setIsSubmitting(true);

    try {
      if (isNewMenu) {
        const { error: deleteError } = await supabase
          .from('documents')
          .delete()
          .not('id', 'is', null);

        if (deleteError) {
          throw new Error(`Failed to clear old data from Supabase: ${deleteError.message}`);
        }
      }

      const formData = new FormData();
      files.forEach((file) => {
        formData.append('file', file, file.name);
      });
      formData.append('uploadMode', isNewMenu ? 'new_menu' : 'append');
      formData.append('source', 'order-manager-webapp');

      const response = await fetch(submissionUrl, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const text = await response.text().catch(() => '');
        const detail = text ? ` ${text.slice(0, 180)}` : '';
        throw new Error(`Upload failed (${response.status} ${response.statusText}).${detail}`);
      }

      setSuccess(
        isNewMenu
          ? 'Old menu data was removed and the new document(s) were uploaded successfully.'
          : 'Document(s) were uploaded successfully.'
      );
      setFiles([]);
      if (inputRef.current) inputRef.current.value = '';
    } catch (err) {
      console.error('Document upload error:', err);
      setError(err?.message || 'Something went wrong while uploading the document.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !mode) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 animate-fade-in dark:bg-[#050B16]/70"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) handleClose();
      }}
    >
      <div
        ref={dialogRef}
        className="relative w-full max-w-lg rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-[0_20px_48px_rgba(15,23,42,0.18)] dark:border-[#2A3C55] dark:bg-[#152238] dark:shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-modal-title"
        tabIndex={-1}
      >
        <button
          onClick={handleClose}
          type="button"
          aria-label="Close dialog"
          disabled={isSubmitting}
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#F4F7FB] hover:text-[#172B4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 disabled:cursor-not-allowed disabled:opacity-60 dark:text-[#9AACBF] dark:hover:bg-[#1C2D45] dark:hover:text-[#E8EEF6]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-4 pr-8">
          <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border ${isNewMenu ? 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300' : 'border-[#BFDBFE] bg-[#EFF6FF] text-[#2563EB] dark:border-[#2F4F7A] dark:bg-[#172B45] dark:text-[#7FB0F8]'}`}>
            {isNewMenu ? <AlertTriangle className="h-5 w-5" /> : <FileUp className="h-5 w-5" />}
          </div>
          <div>
            <p className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${isNewMenu ? 'text-amber-700 dark:text-amber-300' : 'text-[#2563EB] dark:text-[#7FB0F8]'}`}>
              {isNewMenu ? 'Replace menu data' : 'Add to existing data'}
            </p>
            <h3 id="upload-modal-title" className="mt-1 text-lg font-semibold tracking-tight text-[#172B4D] dark:text-[#E8EEF6]">
              {title}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#64748B] dark:text-[#9AACBF]">
              {description}
            </p>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label htmlFor="menu-document-upload" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-[#9AACBF]">
              Document file(s)
            </label>
            <input
              ref={inputRef}
              id="menu-document-upload"
              type="file"
              multiple
              accept={ACCEPTED_TYPES}
              onChange={handleFileChange}
              disabled={isSubmitting}
              className="block w-full rounded-md border border-[#D7E1EE] bg-white px-3 py-2.5 text-sm text-[#172B4D] file:mr-3 file:rounded file:border-0 file:bg-[#EFF6FF] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#1D4ED8] hover:file:bg-[#DBEAFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 disabled:cursor-not-allowed disabled:opacity-70 dark:border-[#2F4460] dark:bg-[#111C2F] dark:text-[#E8EEF6] dark:file:bg-[#1A2C44] dark:file:text-[#93BDF8]"
            />
            <p className="mt-2 text-xs text-[#64748B] dark:text-[#9AACBF]">
              Supported: PDF, Word, Excel, CSV, TXT, images.
            </p>
          </div>

          {files.length > 0 && (
            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-[#2A3C55] dark:bg-[#111C2F]">
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-[#172B4D] dark:text-[#E8EEF6]">
                  Selected file{files.length === 1 ? '' : 's'} ({files.length})
                </p>
                <p className="text-xs text-[#64748B] dark:text-[#9AACBF]">{formatBytes(totalSize)}</p>
              </div>
              <ul className="space-y-2">
                {files.map((file, index) => (
                  <li key={`${file.name}-${file.size}-${index}`} className="flex items-center justify-between gap-3 text-sm">
                    <div className="min-w-0">
                      <p className="truncate text-[#334155] dark:text-[#D5DFEA]" title={file.name}>{file.name}</p>
                      <p className="text-xs text-[#64748B] dark:text-[#9AACBF]">{formatBytes(file.size)}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeFile(index)}
                      disabled={isSubmitting}
                      className="shrink-0 rounded px-2 py-1 text-xs font-medium text-[#64748B] transition-colors hover:bg-white hover:text-[#172B4D] disabled:cursor-not-allowed disabled:opacity-60 dark:text-[#9AACBF] dark:hover:bg-[#1C2D45] dark:hover:text-[#E8EEF6]"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {isNewMenu && (
            <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-relaxed text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
              Warning: this action clears all rows in the <span className="font-semibold">documents</span> table before uploading.
            </div>
          )}

          {error && (
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-200">
              {error}
            </div>
          )}

          {success && (
            <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-200">
              {success}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="inline-flex h-10 items-center justify-center rounded-md border border-[#D7E1EE] bg-white px-4 text-sm font-medium text-[#172B4D] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#2F4460] dark:bg-[#111C2F] dark:text-[#E8EEF6] dark:hover:bg-[#1C2D45]"
          >
            {success ? 'Close' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className={`inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold text-white transition-colors focus-visible:outline-none focus-visible:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${
              isNewMenu
                ? 'border border-amber-600 bg-amber-600 hover:bg-amber-700 hover:border-amber-700 focus-visible:ring-amber-500/35'
                : 'border border-[#2563EB] bg-[#2563EB] hover:bg-[#1D4ED8] hover:border-[#1D4ED8] focus-visible:ring-[#2563EB]/35'
            }`}
          >
            {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            <span>{isSubmitting ? (isNewMenu ? 'Replacing...' : 'Uploading...') : (isNewMenu ? 'Delete old & upload' : 'Upload')}</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
