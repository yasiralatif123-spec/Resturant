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
                <Route path="/confirmed" element={<ConfirmedPage />} />
                <Route path="/cancelled" element={<CancelledPage />} />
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
