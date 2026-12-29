import { NavLink } from 'react-router-dom';
import {
  Package,
  Layers,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Radio,
  Sun,
  Moon,
} from 'lucide-react';
import { useOrders } from '../context/useOrders';
import { useTheme } from '../context/useTheme';

export function Navbar() {
  const { counts, loading, fetchOrders, realtimeStatus } = useOrders();
  const { theme, toggleTheme } = useTheme();

  const navItems = [
    {
      to: '/',
      label: 'Pending',
      count: counts.pending,
      icon: Clock,
      iconColor: 'text-amber-500 dark:text-amber-400',
      activeClasses:
        'border-emerald-500/30 bg-emerald-500/10 text-slate-900 dark:text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]',
      badgeClasses:
        'bg-amber-500/10 text-amber-700 border border-amber-500/20 dark:text-amber-300',
    },
    {
      to: '/confirmed',
      label: 'Confirmed',
      count: counts.confirmed,
      icon: CheckCircle2,
      iconColor: 'text-emerald-500 dark:text-emerald-400',
      activeClasses:
        'border-emerald-500/30 bg-emerald-500/10 text-slate-900 dark:text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]',
      badgeClasses:
        'bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 dark:text-emerald-300',
    },
    {
      to: '/cancelled',
      label: 'Cancelled',
      count: counts.cancelled,
      icon: XCircle,
      iconColor: 'text-rose-500 dark:text-rose-400',
      activeClasses:
        'border-emerald-500/30 bg-emerald-500/10 text-slate-900 dark:text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]',
      badgeClasses:
        'bg-rose-500/10 text-rose-700 border border-rose-500/20 dark:text-rose-300',
    },
  ];

  const realtimeLabel =
    realtimeStatus === 'connected'
      ? 'Live'
      : realtimeStatus === 'connecting'
      ? 'Connecting'
      : 'Offline';

  return (
    <aside className="w-full shrink-0 border-b border-slate-200/80 bg-white/95 backdrop-blur dark:border-[#24324a] dark:bg-[#111a2e] lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-[280px] lg:flex-col lg:border-b-0 lg:border-r">
      <div className="mx-auto flex w-full max-w-7xl flex-col px-4 sm:px-6 lg:h-full lg:max-w-none lg:px-5">
        {/* Brand */}
        <div className="flex items-center justify-between gap-4 border-b border-slate-200/80 py-4 dark:border-[#24324a] lg:py-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-white shadow-lg shadow-emerald-950/20 ring-1 ring-emerald-400/30">
              <Package className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-base font-semibold tracking-tight text-slate-900 dark:text-white">
                  OrderManager
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:border-[#2a3a55] dark:bg-[#162033] dark:text-slate-300">
                  <Radio
                    className={`h-3 w-3 ${
                      realtimeStatus === 'connected'
                        ? 'animate-pulse text-emerald-500 dark:text-emerald-400'
                        : realtimeStatus === 'connecting'
                        ? 'animate-spin text-amber-500 dark:text-amber-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  />
                  {realtimeLabel}
                </span>
              </div>
              <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                Restaurant order dashboard
              </p>
            </div>
          </div>

          {/* Mobile actions */}
          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 dark:border-[#2a3a55] dark:bg-[#162033] dark:text-slate-300 dark:hover:bg-[#1b2940] dark:hover:text-white cursor-pointer"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme mode"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => fetchOrders()}
              disabled={loading}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 disabled:cursor-not-allowed disabled:opacity-70 dark:border-[#2a3a55] dark:bg-[#162033] dark:text-slate-200 dark:hover:bg-[#1b2940] cursor-pointer"
              title="Refresh orders from Supabase"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </div>

        {/* Mobile realtime (visible when brand label hidden) */}
        <div className="flex items-center justify-between gap-3 py-3 sm:hidden">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:border-[#2a3a55] dark:bg-[#162033] dark:text-slate-300">
            <Radio
              className={`h-3 w-3 ${
                realtimeStatus === 'connected'
                  ? 'animate-pulse text-emerald-500 dark:text-emerald-400'
                  : realtimeStatus === 'connecting'
                  ? 'animate-spin text-amber-500 dark:text-amber-400'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
            />
            {realtimeLabel}
          </span>
          <div className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-600 dark:border-[#2a3a55] dark:bg-[#162033] dark:text-slate-300">
            <Layers className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
            <span>Total</span>
            <span className="font-semibold text-slate-900 dark:text-white">{counts.total}</span>
          </div>
        </div>

        {/* Navigation */}
        <div className="py-3 lg:flex lg:flex-1 lg:flex-col lg:py-5">
          <p className="mb-3 hidden px-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500 lg:block">
            Overview
          </p>

          <div className="mb-3 hidden lg:block">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 dark:border-[#24324a] dark:bg-[#162033]">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <Layers className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Total orders</p>
                    <p className="text-lg font-semibold leading-tight text-slate-900 dark:text-white">{counts.total}</p>
                  </div>
                </div>
                <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                  All
                </span>
              </div>
            </div>
          </div>

          <p className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-slate-400 dark:text-slate-500 lg:px-2">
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
                    `group flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 ${
                      isActive
                        ? item.activeClasses
                        : 'border-transparent text-slate-600 hover:border-slate-200 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:border-[#2a3a55] dark:hover:bg-[#162033] dark:hover:text-white'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          className={`h-4 w-4 shrink-0 ${
                            isActive ? 'text-emerald-400' : `${item.iconColor} opacity-90`
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span
                        className={`inline-flex min-w-[1.75rem] items-center justify-center rounded-md px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                          isActive
                            ? item.badgeClasses
                            : 'bg-slate-100 text-slate-600 border border-slate-200 dark:bg-[#1b2940] dark:text-slate-300 dark:border-[#2f4060]'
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
            <div className="space-y-2 border-t border-slate-200/80 pt-4 dark:border-[#24324a]">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 dark:border-[#2a3a55] dark:bg-[#162033] dark:text-slate-200 dark:hover:bg-[#1b2940] dark:hover:text-white cursor-pointer"
                  title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                  aria-label="Toggle theme mode"
                >
                  {theme === 'dark' ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-slate-600" />}
                  <span>{theme === 'dark' ? 'Light mode' : 'Dark mode'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => fetchOrders()}
                  disabled={loading}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60 disabled:cursor-not-allowed disabled:opacity-70 dark:border-[#2a3a55] dark:bg-[#162033] dark:text-slate-200 dark:hover:bg-[#1b2940] dark:hover:text-white cursor-pointer"
                  title="Refresh orders from Supabase"
                  aria-label="Refresh orders"
                >
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
                </button>
              </div>
              <p className="px-1 text-[11px] text-slate-500 dark:text-slate-500">
                Synced with Supabase in real time.
              </p>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
