import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Package, Eye, EyeOff, LogIn, AlertCircle } from 'lucide-react';
import { supabase } from '../supabaseClient';

export function LoginPage({ session, authLoading }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const from = location.state?.from?.pathname || '/';

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F7FB] px-4 text-[#172B4D] dark:bg-[#0D1829] dark:text-[#E8EEF6]">
        <div className="rounded-lg border border-[#E2E8F0] bg-white px-5 py-4 text-sm text-[#64748B] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-[#24364F] dark:bg-[#152238] dark:text-[#9AACBF]">
          Checking session...
        </div>
      </div>
    );
  }

  if (session) {
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Email and password are required.');
      return;
    }

    setSubmitting(true);
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });

      if (signInError) {
        throw signInError;
      }

      navigate(from, { replace: true });
    } catch (err) {
      setError(err?.message || 'Unable to sign in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FB] px-4 py-10 text-[#172B4D] dark:bg-[#0D1829] dark:text-[#E8EEF6]">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-md items-center justify-center">
        <div className="w-full rounded-lg border border-[#E2E8F0] bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_24px_rgba(15,23,42,0.04)] dark:border-[#24364F] dark:bg-[#152238] sm:p-8">
          <div className="mb-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-[#2563EB] text-white shadow-sm ring-1 ring-[#2563EB]/10">
              <Package className="h-6 w-6" />
            </div>
            <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#64748B] dark:text-[#9AACBF]">
              Order Manager
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#172B4D] dark:text-[#E8EEF6]">
              Sign in to your account
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B] dark:text-[#9AACBF]">
              Enter your credentials to access the dashboard.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="login-email" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-[#9AACBF]">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="h-11 w-full rounded-md border border-[#D7E1EE] bg-white px-3 text-sm text-[#172B4D] placeholder-[#8A98A9] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-[#2F4460] dark:bg-[#111C2F] dark:text-[#E8EEF6] dark:placeholder-[#7F93A8] dark:focus:border-[#3B82F6] dark:focus:ring-[#3B82F6]/20"
                disabled={submitting}
                required
              />
            </div>

            <div>
              <label htmlFor="login-password" className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-[#64748B] dark:text-[#9AACBF]">
                Password
              </label>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  className="h-11 w-full rounded-md border border-[#D7E1EE] bg-white px-3 pr-11 text-sm text-[#172B4D] placeholder-[#8A98A9] shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/15 dark:border-[#2F4460] dark:bg-[#111C2F] dark:text-[#E8EEF6] dark:placeholder-[#7F93A8] dark:focus:border-[#3B82F6] dark:focus:ring-[#3B82F6]/20"
                  disabled={submitting}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#64748B] transition-colors hover:bg-[#F4F7FB] hover:text-[#172B4D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/40 dark:text-[#9AACBF] dark:hover:bg-[#1C2D45] dark:hover:text-[#E8EEF6]"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  title={showPassword ? 'Hide password' : 'Show password'}
                  disabled={submitting}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-start gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2.5 text-sm text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <p>{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-md border border-[#2563EB] bg-[#2563EB] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#1D4ED8] hover:border-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/35 disabled:cursor-not-allowed disabled:opacity-70 cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
              <span>{submitting ? 'Signing in...' : 'Sign in'}</span>
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-[#64748B] dark:text-[#9AACBF]">
            Secure access for restaurant staff and administrators.
          </p>
        </div>
      </div>
    </div>
  );
}
