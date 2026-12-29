import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileUp, Loader2, Upload, X } from 'lucide-react';

const ACCEPTED_FILE_TYPES = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.txt,.png,.jpg,.jpeg,.webp';

function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentUploadModal({ isOpen, onClose }) {
  const [selectedFile, setSelectedFile] = useState(null);
  const [status, setStatus] = useState('idle'); // idle | uploading | success | error
  const [message, setMessage] = useState('');
  const inputRef = useRef(null);
  const closeTimerRef = useRef(null);

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearCloseTimer();
    };
  }, []);

  if (!isOpen) return null;

  const submissionUrl = import.meta.env.VITE_SUBMISSION_URL;

  const resetState = () => {
    clearCloseTimer();
    setSelectedFile(null);
    setStatus('idle');
    setMessage('');
    if (inputRef.current) inputRef.current.value = '';
  };

  const closeModal = () => {
    if (status === 'uploading') return;
    resetState();
    onClose();
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    setSelectedFile(file);
    if (status !== 'idle') {
      setStatus('idle');
      setMessage('');
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!selectedFile) {
      setStatus('error');
      setMessage('Please select a file to upload.');
      return;
    }

    if (!submissionUrl) {
      setStatus('error');
      setMessage('Submission URL is missing. Set VITE_SUBMISSION_URL in your .env file.');
      return;
    }

    setStatus('uploading');
    setMessage('');

    try {
      const formData = new FormData();
      formData.append('file', selectedFile, selectedFile.name);

      const response = await fetch(submissionUrl, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        let details = '';
        try {
          const text = await response.text();
          details = text ? ` ${text.slice(0, 140)}` : '';
        } catch {
          // Ignore response parsing errors
        }
        throw new Error(`Upload failed (${response.status}).${details}`);
      }

      setStatus('success');
      setMessage('Uploaded successfully.');
      setSelectedFile(null);
      if (inputRef.current) inputRef.current.value = '';

      clearCloseTimer();
      closeTimerRef.current = setTimeout(() => {
        resetState();
        onClose();
      }, 1200);
    } catch (error) {
      console.error('Document upload failed:', error);
      setStatus('error');
      setMessage(error?.message || 'Failed to upload document. Please try again.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 animate-fade-in dark:bg-[#050B16]/70">
      <div
        className="relative w-full max-w-md rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-[0_20px_48px_rgba(15,23,42,0.18)] dark:border-[#2A3C55] dark:bg-[#152238] dark:shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="upload-document-title"
      >
        <button
          onClick={closeModal}
          type="button"
          aria-label="Close dialog"
          disabled={status === 'uploading'}
          className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#F4F7FB] hover:text-[#172B4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 disabled:cursor-not-allowed disabled:opacity-60 dark:text-[#9AACBF] dark:hover:bg-[#1C2D45] dark:hover:text-[#E8EEF6]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="flex items-start gap-4 pr-8">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] text-[#2563EB] dark:border-[#2F4F7A] dark:bg-[#172B45] dark:text-[#7FB0F8]">
            <FileUp className="h-5 w-5" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2563EB] dark:text-[#7FB0F8]">
              Document upload
            </p>
            <h3 id="upload-document-title" className="mt-1 text-lg font-semibold tracking-tight text-[#172B4D] dark:text-[#E8EEF6]">
              Upload document
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#64748B] dark:text-[#9AACBF]">
              Select a PDF or other document to Add menu
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="document-upload-input" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-[#9AACBF]">
              File
            </label>
            <input
              ref={inputRef}
              id="document-upload-input"
              type="file"
              accept={ACCEPTED_FILE_TYPES}
              onChange={handleFileChange}
              disabled={status === 'uploading'}
              className="block w-full rounded-md border border-[#D7E1EE] bg-white px-3 py-2.5 text-sm text-[#172B4D] file:mr-3 file:rounded file:border-0 file:bg-[#EFF6FF] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#1D4ED8] hover:file:bg-[#DBEAFE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 disabled:cursor-not-allowed disabled:opacity-70 dark:border-[#2F4460] dark:bg-[#111C2F] dark:text-[#E8EEF6] dark:file:bg-[#1A2C44] dark:file:text-[#93BDF8]"
            />
            <p className="mt-2 text-xs text-[#64748B] dark:text-[#9AACBF]">
              Accepted: PDF, Word, Excel, PowerPoint, CSV, text, and image files.
            </p>
          </div>

          {selectedFile && (
            <div className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-3 dark:border-[#2A3C55] dark:bg-[#111C2F]">
              <p className="text-sm font-medium text-[#172B4D] dark:text-[#E8EEF6] break-all">
                {selectedFile.name}
              </p>
              <p className="mt-1 text-xs text-[#64748B] dark:text-[#9AACBF]">
                {formatFileSize(selectedFile.size)}
              </p>
            </div>
          )}

          {message && (
            <div
              className={`flex items-start gap-2 rounded-md border px-3 py-2.5 text-sm ${
                status === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300'
                  : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300'
              }`}
              role="status"
              aria-live="polite"
            >
              {status === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{message}</span>
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={closeModal}
              disabled={status === 'uploading'}
              className="inline-flex h-10 items-center justify-center rounded-md border border-[#D7E1EE] bg-white px-4 text-sm font-medium text-[#172B4D] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 disabled:cursor-not-allowed disabled:opacity-70 dark:border-[#2F4460] dark:bg-[#111C2F] dark:text-[#E8EEF6] dark:hover:bg-[#1C2D45] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={status === 'uploading' || status === 'success'}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-[#2563EB] bg-[#2563EB] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] hover:border-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/35 disabled:cursor-not-allowed disabled:opacity-70 dark:border-[#3B82F6] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] cursor-pointer"
            >
              {status === 'uploading' ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : status === 'success' ? (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  Uploaded
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4" />
                  Upload
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
