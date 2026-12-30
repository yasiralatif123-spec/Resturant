import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Package,
  Layers,
  Clock,
  ChefHat,
  CheckCircle2,
  XCircle,
  Sun,
  Moon,
  FileUp,
  Bell,
  BellOff,
  LogOut,
} from 'lucide-react';
import { useOrders } from '../context/useOrders';
import { useTheme } from '../context/useTheme';
import { DocumentUploadModal } from './DocumentUploadModal';
import { supabase } from '../supabaseClient';

export function Navbar() {
  const { counts, realtimeStatus, soundEnabled, toggleSound } = useOrders();
  const { theme, toggleTheme } = useTheme();
  const [loggingOut, setLoggingOut] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);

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

  useEffect(() => {
    const root = document.getElementById('root');
    if (!root) return undefined;

    if (showUploadModal) {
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
  }, [showUploadModal]);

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
              data-tooltip={theme === 'dark' ? 'Light mode' : 'Dark mode'}
              data-tooltip-pos="bottom"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setShowUploadModal(true)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#2A3F5F] bg-[#142944] text-slate-300 transition-colors hover:bg-[#1A3252] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 cursor-pointer"
              data-tooltip="Upload menu"
              data-tooltip-pos="bottom"
              aria-label="Upload menu"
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
              data-tooltip={soundEnabled ? 'Mute alerts' : 'Enable alerts'}
              data-tooltip-pos="bottom"
              aria-label={soundEnabled ? 'Mute new order alerts' : 'Enable new order alerts'}
              aria-pressed={soundEnabled}
            >
              {soundEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#2A3F5F] bg-[#142944] text-slate-300 transition-colors hover:bg-[#1A3252] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
              data-tooltip="Sign out"
              data-tooltip-pos="bottom"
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
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#2A3F5F] bg-[#142944] text-slate-200 transition-colors hover:bg-[#1A3252] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 cursor-pointer"
                  data-tooltip={theme === 'dark' ? 'Light mode' : 'Dark mode'}
                  aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                >
                  {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-slate-300" />}
                </button>
                <button
                  type="button"
                  onClick={() => setShowUploadModal(true)}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#2A3F5F] bg-[#142944] text-slate-200 transition-colors hover:bg-[#1A3252] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 cursor-pointer"
                  data-tooltip="Upload menu"
                  aria-label="Upload menu"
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
                  data-tooltip={soundEnabled ? 'Mute alerts' : 'Enable alerts'}
                  aria-label={soundEnabled ? 'Mute new order alerts' : 'Enable new order alerts'}
                  aria-pressed={soundEnabled}
                >
                  {soundEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#2A3F5F] bg-[#142944] text-slate-200 transition-colors hover:bg-[#1A3252] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3B82F6]/60 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
                  data-tooltip="Sign out"
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>

            </div>
          </div>
        </div>
      </div>

      <DocumentUploadModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
      />
    </aside>
  );
}
