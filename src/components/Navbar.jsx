import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { NavLink } from 'react-router-dom';
import {
  Package,
  Layers,
  Clock,
  ChefHat,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Radio,
  Sun,
  Moon,
  FileUp,
  FilePlus2,
  Files,
  X,
  Bell,
  BellOff,
  LogOut,
} from 'lucide-react';
import { useOrders } from '../context/useOrders';
import { useTheme } from '../context/useTheme';
import { DocumentUploadModal } from './DocumentUploadModal';
import { supabase } from '../supabaseClient';

export function Navbar() {
  const { counts, loading, fetchOrders, realtimeStatus, soundEnabled, toggleSound } = useOrders();
  const { theme, toggleTheme } = useTheme();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
    } catch (err) {
      console.error('Failed to sign out:', err);
      window.alert(err?.message || 'Failed to sign out.');
    } finally {
      setLoggingOut(false);
    }
  };
  const [showUploadChooser, setShowUploadChooser] = useState(false);
  const [uploadMode, setUploadMode] = useState(null);
  const chooserDialogRef = useRef(null);
  const chooserTriggerRef = useRef(null);
  const uploadModeRef = useRef(null);
  const prevModalOpenRef = useRef(false);

  useEffect(() => {
    uploadModeRef.current = uploadMode;
  }, [uploadMode]);

  useEffect(() => {
    const isOpen = showUploadChooser || Boolean(uploadMode);
    if (prevModalOpenRef.current && !isOpen) {
      const trigger = chooserTriggerRef.current;
      if (trigger && typeof trigger.focus === 'function') {
        // Defer to let portals unmount / inert be removed.
        window.requestAnimationFrame(() => trigger.focus());
      }
    }
    prevModalOpenRef.current = isOpen;
  }, [showUploadChooser, uploadMode]);

  const navItems = [
    {
      to: '/',
      label: 'Pending',
      count: counts.pending,
      icon: Clock,
      iconColor: 'text-amber-300',
      activeClasses:
        'border-[#3B82F6]/40 bg-[#1A2D47] text-white',
      badgeClasses:
        'bg-amber-400/10 text-amber-200 border border-amber-400/20',
    },
    {
      to: '/preparing',
      label: 'Preparing',
      count: counts.preparing,
      icon: ChefHat,
      iconColor: 'text-blue-300',
      activeClasses:
        'border-[#3B82F6]/40 bg-[#1A2D47] text-white',
      badgeClasses:
        'bg-blue-400/10 text-blue-200 border border-blue-400/20',
    },
    {
      to: '/confirmed',
      label: 'Confirmed',
      count: counts.confirmed,
      icon: CheckCircle2,
      iconColor: 'text-emerald-300',
      activeClasses:
        'border-[#3B82F6]/40 bg-[#1A2D47] text-white',
      badgeClasses:
        'bg-emerald-400/10 text-emerald-200 border border-emerald-400/20',
    },
    {
      to: '/cancelled',
      label: 'Cancelled',
      count: counts.cancelled,
      icon: XCircle,
      iconColor: 'text-rose-300',
      activeClasses:
        'border-[#3B82F6]/40 bg-[#1A2D47] text-white',
      badgeClasses:
        'bg-rose-400/10 text-rose-200 border border-rose-400/20',
    },
  ];

  const realtimeLabel =
    realtimeStatus === 'connected'
      ? 'Live'
      : realtimeStatus === 'connecting'
      ? 'Connecting'
      : 'Offline';

  const realtimeDotClass =
    realtimeStatus === 'connected'
      ? 'bg-emerald-400'
      : realtimeStatus === 'connecting'
      ? 'bg-amber-400 animate-pulse'
      : 'bg-slate-400';

  const openUploadChooser = (e) => {
    chooserTriggerRef.current = e?.currentTarget || document.activeElement;
    setShowUploadChooser(true);
  };

  const openUploadMode = (mode) => {
    setUploadMode(mode);
    setShowUploadChooser(false);
  };

  const closeUploadModal = () => {
    setUploadMode(null);
  };

  const closeUploadChooser = () => {
    setShowUploadChooser(false);
  };

  useEffect(() => {
    const root = document.getElementById('root');
    if (!root) return undefined;

    const shouldLock = showUploadChooser || Boolean(uploadMode);
    if (shouldLock) {
      root.setAttribute('inert', '');
      root.setAttribute('aria-hidden', 'true');
    } else {
      root.removeAttribute('inert');
      root.removeAttribute('aria-hidden');
    }

    return () => {
      root.removeAttribute('inert');
      root.removeAttribute('aria-hidden');
    };
  }, [showUploadChooser, uploadMode]);

  useEffect(() => {
    if (!showUploadChooser) return undefined;

    const dialog = chooserDialogRef.current;
    const focusableSelector =
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

    const focusFirst = () => {
      if (!dialog) return;
      const focusables = Array.from(dialog.querySelectorAll(focusableSelector));
      (focusables[0] || dialog).focus();
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setShowUploadChooser(false);
        return;
      }

      if (e.key !== 'Tab' || !dialog) return;
      const focusables = Array.from(dialog.querySelectorAll(focusableSelector)).filter(
        (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true'
      );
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
    // Focus after paint.
    const raf = window.requestAnimationFrame(focusFirst);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      window.cancelAnimationFrame(raf);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [showUploadChooser]);

  return (
    <aside className="w-full shrink-0 border-b border-[#1D2F4A] bg-[#102039] text-slate-200 lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[280px] lg:flex-col lg:border-b-0 lg:border-r">
      <div className="mx-auto flex w-full max-w-7xl flex-col px-4 sm:px-6 lg:h-full lg:max-w-none lg:px-5">
        {/* Brand */}
        <div className="flex items-center justify-between gap-4 border-b border-[#1D2F4A] py-4 lg:py-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-sm ring-1 ring-white/10">
              <Package className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-[15px] font-semibold tracking-tight text-white">
                  OrderManager
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#2A3F5F] bg-[#142944] px-2 py-0.5 text-[11px] font-medium text-slate-300">
                  <span className={`h-1.5 w-1.5 rounded-full ${realtimeDotClass}`} />
                  {realtimeLabel}
                </span>
              </div>
              <p className="truncate text-[11px] text-slate-400">
                Restaurant order dashboard
              </p>
            </div>
          </div>

          {/* Mobile actions */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#2A3F5F] bg-[#142944] text-slate-300 transition-colors hover:bg-[#1A3252] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 cursor-pointer"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme mode"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={openUploadChooser}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#2A3F5F] bg-[#142944] text-slate-300 transition-colors hover:bg-[#1A3252] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 cursor-pointer"
              title="Upload document"
              aria-label="Upload document"
            >
              <FileUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleSound}
              className={`inline-flex h-9 w-9 items-center justify-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 cursor-pointer ${
                soundEnabled
                  ? 'border-[#3B82F6]/40 bg-[#1A3252] text-[#93C5FD]'
                  : 'border-[#2A3F5F] bg-[#142944] text-slate-300 hover:bg-[#1A3252] hover:text-white'
              }`}
              title={soundEnabled ? 'Mute new order alerts' : 'Enable new order alerts'}
              aria-label={soundEnabled ? 'Mute new order alerts' : 'Enable new order alerts'}
              aria-pressed={soundEnabled}
            >
              {soundEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => fetchOrders()}
              disabled={loading}
              className="inline-flex h-9 items-center gap-2 rounded-md border border-[#2A3F5F] bg-[#142944] px-3 text-xs font-medium text-slate-200 transition-colors hover:bg-[#1A3252] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
              title="Refresh orders from Supabase"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-[#60A5FA]' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#2A3F5F] bg-[#142944] text-slate-300 transition-colors hover:bg-[#1A3252] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Mobile realtime (visible when brand label hidden) */}
        <div className="flex items-center justify-between gap-3 py-3 sm:hidden">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2A3F5F] bg-[#142944] px-2.5 py-1 text-[11px] font-medium text-slate-300">
            <span className={`h-1.5 w-1.5 rounded-full ${realtimeDotClass}`} />
            {realtimeLabel}
          </span>
          <div className="inline-flex items-center gap-2 rounded-md border border-[#2A3F5F] bg-[#142944] px-2.5 py-1.5 text-[11px] font-medium text-slate-300">
            <Layers className="h-3.5 w-3.5 text-[#60A5FA]" />
            <span>Total</span>
            <span className="font-semibold tabular-nums text-white">{counts.total}</span>
          </div>
        </div>

        {/* Navigation */}
        <div className="py-3 lg:flex lg:flex-1 lg:flex-col lg:py-5">
          <p className="mb-3 hidden px-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400 lg:block">
            Overview
          </p>

          <div className="mb-4 hidden lg:block">
            <div className="rounded-lg border border-[#223650] bg-[#142944] px-4 py-3.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#1C3454] text-[#60A5FA]">
                    <Layers className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-slate-400">Total orders</p>
                    <p className="mt-0.5 text-xl font-semibold leading-tight tabular-nums text-white">{counts.total}</p>
                  </div>
                </div>
                <span className="rounded-md border border-[#2E4A6D] bg-[#193152] px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#93BDF8]">
                  All
                </span>
              </div>
            </div>
          </div>

          <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-400">
            Orders
          </p>

          <nav className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1 lg:gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `group flex items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 ${
                      isActive
                        ? item.activeClasses
                        : 'border-transparent text-slate-300 hover:border-[#223650] hover:bg-[#142944] hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? 'text-[#60A5FA]' : item.iconColor
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span
                        className={`inline-flex min-w-[1.75rem] items-center justify-center rounded px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                          isActive
                            ? item.badgeClasses
                            : 'bg-[#1A2D47] text-slate-300 border border-[#2A3F5F]'
                        }`}
                      >
                        {item.count}
                      </span>
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>


          {/* Desktop bottom actions */}
          <div className="mt-auto hidden pt-6 lg:block">
            <div className="space-y-3 border-t border-[#1D2F4A] pt-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-md border border-[#2A3F5F] bg-[#142944] px-3 text-sm font-medium text-slate-200 transition-colors hover:bg-[#1A3252] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 cursor-pointer"
                  title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                  aria-label="Toggle theme mode"
                >
                  {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-slate-300" />}
                  <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
                </button>
                <button
                  type="button"
                  onClick={openUploadChooser}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#2A3F5F] bg-[#142944] text-slate-200 transition-colors hover:bg-[#1A3252] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 cursor-pointer"
                  title="Upload document"
                  aria-label="Upload document"
                >
                  <FileUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={toggleSound}
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-md border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 cursor-pointer ${
                    soundEnabled
                      ? 'border-[#3B82F6]/40 bg-[#1A3252] text-[#93C5FD]'
                      : 'border-[#2A3F5F] bg-[#142944] text-slate-200 hover:bg-[#1A3252] hover:text-white'
                  }`}
                  title={soundEnabled ? 'Mute new order alerts' : 'Enable new order alerts'}
                  aria-label={soundEnabled ? 'Mute new order alerts' : 'Enable new order alerts'}
                  aria-pressed={soundEnabled}
                >
                  {soundEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => fetchOrders()}
                  disabled={loading}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#2A3F5F] bg-[#142944] text-slate-200 transition-colors hover:bg-[#1A3252] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
                  title="Refresh orders from Supabase"
                  aria-label="Refresh orders"
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-[#60A5FA]' : ''}`} />
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#2A3F5F] bg-[#142944] text-slate-200 transition-colors hover:bg-[#1A3252] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
              <div className="flex items-center gap-2 px-1 text-[11px] text-slate-400">
                <Radio className={`h-3.5 w-3.5 ${realtimeStatus === 'connected' ? 'text-emerald-400' : realtimeStatus === 'connecting' ? 'text-amber-400' : 'text-slate-500'}`} />
                <span>Supabase realtime: {realtimeLabel.toLowerCase()}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Upload mode chooser */}
      {showUploadChooser &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 p-4 animate-fade-in dark:bg-[#050B16]/70"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) closeUploadChooser();
            }}
          >
            <div
              ref={chooserDialogRef}
              className="w-full max-w-md rounded-lg border border-[#E2E8F0] bg-white p-5 shadow-[0_20px_48px_rgba(15,23,42,0.18)] dark:border-[#2A3C55] dark:bg-[#152238]"
              role="dialog"
              aria-modal="true"
              aria-labelledby="upload-chooser-title"
              tabIndex={-1}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2563EB] dark:text-[#7FB0F8]">
                    Document upload
                  </p>
                  <h3 id="upload-chooser-title" className="mt-1 text-lg font-semibold tracking-tight text-[#172B4D] dark:text-[#E8EEF6]">
                    Choose upload option
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#64748B] dark:text-[#9AACBF]">
                    Append adds documents without changing existing data. New menu clears the Supabase documents table first.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeUploadChooser}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#F4F7FB] hover:text-[#172B4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 dark:text-[#9AACBF] dark:hover:bg-[#1C2D45] dark:hover:text-[#E8EEF6]"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-3">
                <button
                  type="button"
                  onClick={() => openUploadMode('append')}
                  className="flex w-full items-start gap-3 rounded-md border border-[#D7E1EE] bg-[#F8FAFC] px-4 py-3.5 text-left transition-colors hover:border-[#93BDF8] hover:bg-[#EFF6FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 dark:border-[#2F4460] dark:bg-[#111C2F] dark:hover:border-[#3B82F6]/40 dark:hover:bg-[#172B45]"
                >
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#EFF6FF] text-[#2563EB] dark:bg-[#1A2C44] dark:text-[#7FB0F8]">
                    <Files className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#172B4D] dark:text-[#E8EEF6]">Append</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#64748B] dark:text-[#9AACBF]">Add document(s) without removing existing Supabase data.</p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => openUploadMode('new')}
                  className="flex w-full items-start gap-3 rounded-md border border-amber-200 bg-amber-50/60 px-4 py-3.5 text-left transition-colors hover:border-amber-300 hover:bg-amber-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/30 dark:border-amber-500/20 dark:bg-amber-500/5 dark:hover:bg-amber-500/10"
                >
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
                    <FilePlus2 className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#172B4D] dark:text-[#E8EEF6]">Upload new menu</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#64748B] dark:text-[#9AACBF]">Remove all old rows from the documents table, then upload new document(s).</p>
                  </div>
                </button>
              </div>

              <div className="mt-5 flex justify-end">
                <button
                  type="button"
                  onClick={closeUploadChooser}
                  className="inline-flex h-9 items-center justify-center rounded-md border border-[#D7E1EE] bg-white px-4 text-sm font-medium text-[#172B4D] transition-colors hover:bg-[#F8FAFC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 dark:border-[#2F4460] dark:bg-[#111C2F] dark:text-[#E8EEF6] dark:hover:bg-[#1C2D45]"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      <DocumentUploadModal
        isOpen={Boolean(uploadMode)}
        mode={uploadMode}
        onClose={closeUploadModal}
      />
    </aside>
  );
}
