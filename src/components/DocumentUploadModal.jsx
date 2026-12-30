import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, FileUp, Loader2, Trash2, Upload, X } from 'lucide-react';
import { supabase } from '../supabaseClient';

const ACCEPTED_TYPES = '.pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp';
const MENU_DELETED_MARKER_KEY = 'orderManager.menuDeletedAt';

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function metadataKeysOf(row) {
  if (!row || !row.metadata || typeof row.metadata !== 'object' || Array.isArray(row.metadata)) return [];
  return Object.keys(row.metadata);
}

function contentPreviewOf(row) {
  if (!row || typeof row.content !== 'string') return '';
  const compact = row.content.replace(/\s+/g, ' ').trim();
  if (compact.length <= 140) return compact;
  return `${compact.slice(0, 140)}...`;
}

async function inspectDocuments() {
  const { data, error, count } = await supabase
    .from('documents')
    .select('id, content, metadata', { count: 'exact' })
    .limit(5);

  if (error) {
    throw new Error(error.message || 'Failed to inspect the documents table.');
  }

  const rows = Array.isArray(data) ? data : [];
  return {
    count: typeof count === 'number' ? count : rows.length,
    rows: rows.map((row) => ({
      id: row.id,
      metadataKeys: metadataKeysOf(row),
      contentPreview: contentPreviewOf(row),
    })),
  };
}

function buildAcceptedMessage({ previousMenuDeleted }) {
  const base =
    'Upload accepted by n8n (HTTP 2xx). Parsing, embedding generation, and insertion into Supabase happen asynchronously in n8n — this dashboard cannot confirm they completed. Verify the n8n execution logs or the AI agent before treating the new menu as live.';
  if (previousMenuDeleted) {
    return `${base} The previous menu was deleted; the AI agent has no active menu until n8n finishes inserting the new chunks.`;
  }
  return `${base} Existing menu data in Supabase was left unchanged by this upload.`;
}

export function DocumentUploadModal({ isOpen, onClose }) {
  const [files, setFiles] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadStatus, setUploadStatus] = useState('idle'); // idle | uploading | accepted | error
  const [uploadMessage, setUploadMessage] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [deleteBlocked, setDeleteBlocked] = useState(false);
  const [menuDeletedThisSession, setMenuDeletedThisSession] = useState(false);
  const [deleteNotice, setDeleteNotice] = useState('');
  const [view, setView] = useState('upload'); // upload | confirm-delete
  const [confirmChecked, setConfirmChecked] = useState(false);
  const [inspection, setInspection] = useState({ loading: true, error: '', count: null, rows: [] });

  const inputRef = useRef(null);
  const dialogRef = useRef(null);
  const triggerRef = useRef(null);
  const wasOpenRef = useRef(false);

  const submissionUrl = import.meta.env.VITE_SUBMISSION_URL || '';
  const totalSize = useMemo(() => files.reduce((sum, f) => sum + (f.size || 0), 0), [files]);
  const canUpload = files.length > 0 && !isSubmitting && !isDeleting && !deleteBlocked;

  const resetState = () => {
    setFiles([]);
    setIsSubmitting(false);
    setUploadStatus('idle');
    setUploadMessage('');
    setIsDeleting(false);
    setDeleteError('');
    setDeleteBlocked(false);
    setMenuDeletedThisSession(false);
    setDeleteNotice('');
    setView('upload');
    setConfirmChecked(false);
    setInspection({ loading: true, error: '', count: null, rows: [] });
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleClose = () => {
    if (isSubmitting || isDeleting) return;
    resetState();
    onClose();
  };

  const runInspection = async () => {
    setInspection((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const result = await inspectDocuments();
      setInspection({ loading: false, error: '', count: result.count, rows: result.rows });
      return result;
    } catch (err) {
      const message = err?.message || 'Failed to inspect the documents table.';
      setInspection({ loading: false, error: message, count: null, rows: [] });
      return null;
    }
  };

  useEffect(() => {
    if (!isOpen) return undefined;

    triggerRef.current = document.activeElement;
    wasOpenRef.current = true;

    let cancelled = false;
    (async () => {
      try {
        const result = await inspectDocuments();
        if (cancelled) return;
        setInspection({ loading: false, error: '', count: result.count, rows: result.rows });
      } catch (err) {
        if (cancelled) return;
        const message = err?.message || 'Failed to inspect the documents table.';
        setInspection({ loading: false, error: message, count: null, rows: [] });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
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
        if (isSubmitting || isDeleting) return;
        if (view === 'confirm-delete') {
          setView('upload');
          setConfirmChecked(false);
          setDeleteError('');
          return;
        }
        resetState();
        onClose();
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
  }, [isOpen, isSubmitting, isDeleting, view, onClose]);

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    setFiles(selected);
    setUploadStatus('idle');
    setUploadMessage('');
  };

  const removeFile = (index) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
    if (inputRef.current) inputRef.current.value = '';
  };

  const openDeleteConfirm = async () => {
    if (isSubmitting || isDeleting) return;
    setDeleteError('');
    setDeleteBlocked(false);
    setConfirmChecked(false);
    setView('confirm-delete');
    await runInspection();
  };

  const handleDeleteMenu = async () => {
    if (!confirmChecked || inspection.loading || inspection.error) return;

    setIsDeleting(true);
    setDeleteError('');

    try {
      const { error } = await supabase
        .from('documents')
        .delete()
        .not('id', 'is', null);

      if (error) {
        throw new Error(error.message || 'Supabase delete failed.');
      }

      try {
        sessionStorage.setItem(MENU_DELETED_MARKER_KEY, new Date().toISOString());
      } catch {
        // Ignore storage failures; upload-failure checks also use live Supabase state.
      }

      setMenuDeletedThisSession(true);
      setDeleteBlocked(false);
      setDeleteNotice('Existing menu deleted from Supabase. You can now upload the new menu.');
      setView('upload');
      setConfirmChecked(false);
      await runInspection();
    } catch (err) {
      console.error('Menu delete error:', err);
      setDeleteBlocked(true);
      setDeleteError(`Failed to delete existing menu: ${err?.message || 'Unknown error'}. Upload is blocked until deletion succeeds.`);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSubmit = async () => {
    setUploadStatus('idle');
    setUploadMessage('');

    if (!submissionUrl) {
      setUploadStatus('error');
      setUploadMessage('Missing VITE_SUBMISSION_URL in .env. Add the n8n webhook URL and restart the dev server.');
      return;
    }

    if (files.length === 0) {
      setUploadStatus('error');
      setUploadMessage('Please select at least one document to upload.');
      return;
    }

    if (deleteBlocked) {
      setUploadStatus('error');
      setUploadMessage('Menu deletion failed earlier. Retry deletion successfully before uploading.');
      return;
    }

    setIsSubmitting(true);
    setUploadStatus('uploading');

    try {
      const formData = new FormData();
      files.forEach((file) => {
        formData.append('file', file, file.name);
      });
      formData.append('uploadMode', 'append');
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

      const previousMenuDeleted =
        menuDeletedThisSession || Boolean(sessionStorage.getItem(MENU_DELETED_MARKER_KEY));
      setUploadStatus('accepted');
      setUploadMessage(buildAcceptedMessage({ previousMenuDeleted }));
      setFiles([]);
      if (inputRef.current) inputRef.current.value = '';
      await runInspection();
    } catch (err) {
      console.error('Document upload error:', err);

      let stateNote = '';
      try {
        const snap = await inspectDocuments();
        let markerPresent = false;
        try {
          markerPresent = Boolean(sessionStorage.getItem(MENU_DELETED_MARKER_KEY));
        } catch {
          markerPresent = false;
        }

        const deletedByThisFlow = menuDeletedThisSession || markerPresent;
        if (snap.count === 0 && deletedByThisFlow) {
          stateNote =
            ' The previous menu was already deleted from Supabase and cannot be restored from the dashboard.';
        } else if (snap.count > 0) {
          stateNote = ' Existing menu data in Supabase was left unchanged.';
        } else if (deletedByThisFlow) {
          stateNote =
            ' The previous menu was already deleted from Supabase and cannot be restored from the dashboard.';
        }
      } catch {
        stateNote =
          ' Could not verify current menu state; if you deleted the previous menu, it cannot be restored from the dashboard.';
      }

      setUploadStatus('error');
      setUploadMessage(`${err?.message || 'Something went wrong while uploading the document.'}${stateNote}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const isConfirmView = view === 'confirm-delete';
  const deleteConfirmedReady = confirmChecked && !inspection.loading && !inspection.error;
  const showDeletedWarning =
    menuDeletedThisSession ||
    (inspection.count === 0 && (() => {
      try {
        return Boolean(sessionStorage.getItem(MENU_DELETED_MARKER_KEY));
      } catch {
        return false;
      }
    })());

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 animate-fade-in dark:bg-[#050B16]/70"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !isSubmitting && !isDeleting) handleClose();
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
          disabled={isSubmitting || isDeleting}
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#F4F7FB] hover:text-[#172B4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 disabled:cursor-not-allowed disabled:opacity-60 dark:text-[#9AACBF] dark:hover:bg-[#1C2D45] dark:hover:text-[#E8EEF6]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-4 pr-8">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border ${
              isConfirmView
                ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300'
                : 'border-[#BFDBFE] bg-[#EFF6FF] text-[#2563EB] dark:border-[#2F4F7A] dark:bg-[#172B45] dark:text-[#7FB0F8]'
            }`}
          >
            {isConfirmView ? <AlertTriangle className="h-5 w-5" /> : <FileUp className="h-5 w-5" />}
          </div>
          <div>
            <p
              className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${
                isConfirmView ? 'text-rose-700 dark:text-rose-300' : 'text-[#2563EB] dark:text-[#7FB0F8]'
              }`}
            >
              {isConfirmView ? 'Permanent action' : 'Menu data'}
            </p>
            <h3 id="upload-modal-title" className="mt-1 text-lg font-semibold tracking-tight text-[#172B4D] dark:text-[#E8EEF6]">
              {isConfirmView ? 'Delete all existing menu data?' : 'Upload Menu'}
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#64748B] dark:text-[#9AACBF]">
              {isConfirmView
                ? 'This will permanently remove all rows from the Supabase "documents" table for this restaurant. This cannot be undone. Only do this if the table contains menu data and you are ready to upload a replacement.'
                : 'Uploaded document(s) are sent to n8n and added to Supabase without changing existing menu data. To replace the entire menu, delete the existing menu first, then upload the new one.'}
            </p>
          </div>
        </div>

        {isConfirmView ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-3 text-sm text-rose-800 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-200">
              <p className="font-medium">Before deleting, confirm this table contains only menu data.</p>
              <p className="mt-1 text-xs leading-relaxed text-rose-700 dark:text-rose-200/90">
                The dashboard cannot distinguish menu chunks from other RAG data stored in the same table. Deletion removes every row in <span className="font-semibold">documents</span>.
              </p>
            </div>

            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-[#2A3C55] dark:bg-[#111C2F]">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold uppercase tracking-[0.1em] text-[#64748B] dark:text-[#9AACBF]">
                  Pre-delete inspection
                </p>
                {inspection.loading && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-[#64748B] dark:text-[#9AACBF]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Checking...
                  </span>
                )}
              </div>

              {inspection.error && (
                <div className="mt-3 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-200">
                  Could not inspect documents: {inspection.error}. Deletion is blocked until inspection succeeds.
                </div>
              )}

              {!inspection.loading && !inspection.error && (
                <div className="mt-3 space-y-3">
                  <p className="text-sm text-[#172B4D] dark:text-[#E8EEF6]">
                    Rows in <span className="font-semibold">documents</span>:{' '}
                    <span className="font-semibold tabular-nums">{inspection.count ?? 0}</span>
                  </p>

                  {inspection.rows.length > 0 ? (
                    <div className="space-y-2">
                      <p className="text-xs text-[#64748B] dark:text-[#9AACBF]">
                        Sample rows (metadata keys and content excerpt only; embeddings are not shown):
                      </p>
                      <ul className="space-y-2">
                        {inspection.rows.map((row) => (
                          <li key={String(row.id)} className="rounded border border-[#E2E8F0] bg-white px-2.5 py-2 dark:border-[#2A3C55] dark:bg-[#152238]">
                            <p className="text-[11px] font-medium text-[#475569] dark:text-[#CBD7E6]">
                              ID: <span className="tabular-nums">{String(row.id)}</span>
                            </p>
                            <p className="mt-1 text-[11px] text-[#64748B] dark:text-[#9AACBF]">
                              Metadata keys: {row.metadataKeys.length > 0 ? row.metadataKeys.join(', ') : '(none)'}
                            </p>
                            <p className="mt-1 text-[11px] leading-relaxed text-[#64748B] dark:text-[#9AACBF]">
                              Content: {row.contentPreview || '(empty)'}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="text-xs text-[#64748B] dark:text-[#9AACBF]">
                      No rows found. Deleting is still safe, but there is no existing menu to replace.
                    </p>
                  )}
                </div>
              )}
            </div>

            <label className="flex items-start gap-3 rounded-md border border-[#E2E8F0] bg-white px-3 py-3 text-sm text-[#334155] dark:border-[#2A3C55] dark:bg-[#111C2F] dark:text-[#D5DFEA]">
              <input
                type="checkbox"
                checked={confirmChecked}
                onChange={(e) => setConfirmChecked(e.target.checked)}
                disabled={inspection.loading || Boolean(inspection.error) || isDeleting}
                className="mt-0.5 h-4 w-4 rounded border-[#94A3B8] text-rose-600 focus:ring-rose-500 disabled:cursor-not-allowed disabled:opacity-60"
              />
              <span className="leading-relaxed">
                I confirm this table contains only this restaurant&apos;s menu data and no other RAG data.
              </span>
            </label>

            {deleteError && (
              <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-200">
                {deleteError}
              </div>
            )}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  if (isDeleting) return;
                  setView('upload');
                  setConfirmChecked(false);
                  setDeleteError('');
                }}
                disabled={isDeleting}
                className="inline-flex h-10 items-center justify-center rounded-md border border-[#D7E1EE] bg-white px-4 text-sm font-medium text-[#172B4D] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#2F4460] dark:bg-[#111C2F] dark:text-[#E8EEF6] dark:hover:bg-[#1C2D45]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteMenu}
                disabled={!deleteConfirmedReady || isDeleting}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-rose-600 bg-rose-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-rose-700 hover:border-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/35 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isDeleting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                <span>{isDeleting ? 'Deleting...' : 'Delete permanently'}</span>
              </button>
            </div>
          </div>
        ) : (
          <>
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
                  disabled={isSubmitting || isDeleting}
                  className="block w-full rounded-md border border-[#D7E1EE] bg-white px-3 py-2.5 text-sm text-[#172B4D] file:mr-3 file:rounded file:border-0 file:bg-[#EFF6FF] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#1D4ED8] hover:file:bg-[#DBEAFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 disabled:cursor-not-allowed disabled:opacity-70 dark:border-[#2F4460] dark:bg-[#111C2F] dark:text-[#E8EEF6] dark:file:bg-[#1A2C44] dark:file:text-[#93BDF8]"
                />
                <p className="mt-2 text-xs text-[#64748B] dark:text-[#9AACBF]">
                  Supported: PDF, Word, Excel, CSV, TXT, images. Files are added to the existing menu data in Supabase.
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
                          disabled={isSubmitting || isDeleting}
                          className="shrink-0 rounded px-2 py-1 text-xs font-medium text-[#64748B] transition-colors hover:bg-white hover:text-[#172B4D] disabled:cursor-not-allowed disabled:opacity-60 dark:text-[#9AACBF] dark:hover:bg-[#1C2D45] dark:hover:text-[#E8EEF6]"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="rounded-md border border-rose-200 bg-rose-50/70 p-3 dark:border-rose-500/20 dark:bg-rose-500/5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-rose-800 dark:text-rose-200">Replace entire menu</p>
                    <p className="mt-1 text-xs leading-relaxed text-rose-700 dark:text-rose-200/90">
                      To upload a completely new menu, delete the existing menu data first. Deletion is manual and requires confirmation.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={openDeleteConfirm}
                    disabled={isSubmitting || isDeleting}
                    className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md border border-rose-300 bg-white px-3 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/30 disabled:cursor-not-allowed disabled:opacity-60 dark:border-rose-500/30 dark:bg-transparent dark:text-rose-200 dark:hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete existing menu
                  </button>
                </div>
                {inspection.loading && (
                  <p className="mt-2 text-[11px] text-rose-700/90 dark:text-rose-200/80">Checking current menu data...</p>
                )}
                {!inspection.loading && inspection.error && (
                  <p className="mt-2 text-[11px] text-rose-700/90 dark:text-rose-200/80">
                    Could not inspect current menu data: {inspection.error}
                  </p>
                )}
                {!inspection.loading && !inspection.error && typeof inspection.count === 'number' && (
                  <p className="mt-2 text-[11px] text-rose-700/90 dark:text-rose-200/80">
                    Current documents rows: <span className="font-semibold tabular-nums">{inspection.count}</span>
                  </p>
                )}
              </div>

              {deleteNotice && (
                <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-200">
                  {deleteNotice}
                </div>
              )}

              {deleteBlocked && deleteError && (
                <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-200">
                  {deleteError}
                </div>
              )}

              {showDeletedWarning && !deleteNotice && (
                <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
                  The previous menu was deleted earlier in this browser session. Upload a new menu before relying on the AI agent.
                </div>
              )}

              {uploadStatus === 'error' && uploadMessage && (
                <div className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-200">
                  {uploadMessage}
                </div>
              )}

              {uploadStatus === 'accepted' && uploadMessage && (
                <div className="rounded-md border border-blue-200 bg-blue-50 px-3 py-2.5 text-sm text-blue-800 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-200">
                  {uploadMessage}
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting || isDeleting}
                className="inline-flex h-10 items-center justify-center rounded-md border border-[#D7E1EE] bg-white px-4 text-sm font-medium text-[#172B4D] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#2F4460] dark:bg-[#111C2F] dark:text-[#E8EEF6] dark:hover:bg-[#1C2D45]"
              >
                {uploadStatus === 'accepted' ? 'Close' : 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={!canUpload}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-[#2563EB] bg-[#2563EB] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] hover:border-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/35 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
                <span>{isSubmitting ? 'Uploading...' : 'Upload menu'}</span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}


