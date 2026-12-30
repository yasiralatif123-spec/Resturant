import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { OrdersProvider } from './context/OrdersContext';
import { useOrders } from './context/useOrders';
import { Navbar } from './components/Navbar';
import { ToastNotification } from './components/ToastNotification';
import { PendingPage } from './pages/PendingPage';
import { PreparingPage } from './pages/PreparingPage';
import { ConfirmedPage } from './pages/ConfirmedPage';
import { CancelledPage } from './pages/CancelledPage';
import { RidersPage } from './pages/RidersPage';
import { LoginPage } from './pages/LoginPage';
import { supabase } from './supabaseClient';

function DashboardLayout() {
  const { toast, closeToast } = useOrders();

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-[#172B4D] dark:bg-[#0D1829] dark:text-[#E8EEF6] transition-colors duration-200">
      <div className="flex min-h-screen flex-col lg:flex-row">
        {/* Navigation (sidebar on desktop, top nav on mobile) */}
        <Navbar />

        {/* Main Content Area */}
        <div className="flex min-w-0 flex-1 flex-col">
          <main className="flex-1 px-4 py-6 sm:px-6 sm:py-7 lg:px-8 lg:py-8">
            <div className="mx-auto w-full max-w-7xl">
              <Routes>
                <Route path="/" element={<PendingPage />} />
                <Route path="/preparing" element={<PreparingPage />} />
                <Route path="/confirmed" element={<ConfirmedPage />} />
                <Route path="/cancelled" element={<CancelledPage />} />
                <Route path="/riders" element={<RidersPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </main>

          {/* Footer */}
          <footer className="border-t border-[#E2E8F0] px-4 py-4 text-center text-xs text-[#64748B] dark:border-[#24364F] dark:text-[#9AACBF] sm:px-6 lg:px-8">
            <p>Order Manager &bull; Real-time Supabase dashboard</p>
          </footer>
        </div>
      </div>

      {/* Floating Toast Notification */}
      <ToastNotification toast={toast} onClose={closeToast} />
    </div>
  );
}

function ProtectedRoute({ session, authLoading, children }) {
  const location = useLocation();

  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F7FB] px-4 text-[#172B4D] dark:bg-[#0D1829] dark:text-[#E8EEF6]">
        <div className="rounded-lg border border-[#E2E8F0] bg-white px-5 py-4 text-sm text-[#64748B] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:border-[#24364F] dark:bg-[#152238] dark:text-[#9AACBF]">
          Checking session...
        </div>
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}

function AppContent() {
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const initAuth = async () => {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (error) throw error;
        if (mounted) setSession(data.session ?? null);
      } catch (err) {
        console.error('Failed to get auth session:', err);
        if (mounted) setSession(null);
      } finally {
        if (mounted) setAuthLoading(false);
      }
    };

    initAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) {
        setSession(nextSession ?? null);
        setAuthLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage session={session} authLoading={authLoading} />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute session={session} authLoading={authLoading}>
            <OrdersProvider>
              <DashboardLayout />
            </OrdersProvider>
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </ThemeProvider>
  );
}
