import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { OrdersProvider } from './context/OrdersContext';
import { useOrders } from './context/useOrders';
import { Navbar } from './components/Navbar';
import { ToastNotification } from './components/ToastNotification';
import { PendingPage } from './pages/PendingPage';
import { ConfirmedPage } from './pages/ConfirmedPage';
import { CancelledPage } from './pages/CancelledPage';

function AppContent() {
  const { toast, closeToast } = useOrders();

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900 dark:bg-[#0b1220] dark:text-slate-100 transition-colors duration-200">
      <div className="flex min-h-screen flex-col lg:flex-row">
        {/* Navigation (sidebar on desktop, top nav on mobile) */}
        <Navbar />

        {/* Main Content Area */}
        <div className="flex min-w-0 flex-1 flex-col">
          <main className="flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
            <div className="mx-auto w-full max-w-7xl">
              <Routes>
                <Route path="/" element={<PendingPage />} />
                <Route path="/confirmed" element={<ConfirmedPage />} />
                <Route path="/cancelled" element={<CancelledPage />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </div>
          </main>

          {/* Footer */}
          <footer className="border-t border-slate-200/80 px-4 py-4 text-center text-xs text-slate-500 dark:border-[#24324a] dark:text-slate-400 sm:px-6 lg:px-8">
            <p>Order Manager &bull; Realtime Supabase Dashboard</p>
          </footer>
        </div>
      </div>

      {/* Floating Toast Notification */}
      <ToastNotification toast={toast} onClose={closeToast} />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <OrdersProvider>
          <AppContent />
        </OrdersProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
