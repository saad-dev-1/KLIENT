import { useState, useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { useTheme } from '../../context/ThemeContext';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import UpgradeDialog from '../billing/UpgradeDialog';
import TrialBanner from '../billing/TrialBanner';

export default function AppLayout({ title }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  const { theme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const isDark = theme === 'dark';

  useEffect(() => {
    document.title = `${title} · Klient`;
  }, [title]);

  if (loading) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center ${
          isDark ? 'bg-[#09090B]' : 'bg-slate-50'
        }`}
      >
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-violet-500 border-t-transparent" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  }

  if (user.must_verify_email) {
    return <Navigate to="/verify-email" replace state={{ from: location.pathname + location.search }} />;
  }

  return (
    <div
      className={`min-h-screen ${
        isDark ? 'bg-[#09090B] text-white' : 'bg-slate-50 text-slate-900'
      }`}
    >
      {/* Ambient Background Glow */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[400px] bg-violet-500/5 dark:bg-violet-500/10 blur-[120px] pointer-events-none z-0" />

      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="lg:ml-64 relative z-10">
        <Topbar
          title={title}
          onMenuClick={() => setSidebarOpen(true)}
        />
        <main className="p-4 sm:p-6 lg:p-8 max-w-[1400px] mx-auto">
          <TrialBanner />
          <Outlet />
        </main>
      </div>
      <UpgradeDialog />
    </div>
  );
}