import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  CheckSquare,
  FileText,
  Settings,
  LogOut,
  X,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import { requestUpgrade } from '../../utils/errors';

const navItems = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/clients', icon: Users, label: 'Clients' },
  { to: '/projects', icon: FolderKanban, label: 'Projects' },
  { to: '/tasks', icon: CheckSquare, label: 'Tasks' },
  { to: '/invoices', icon: FileText, label: 'Invoices' },
];

export default function Sidebar({ isOpen, onClose }) {
  const { user, logout } = useAuth();

  const isPro = user?.plan === 'pro';

  return (
    <>
      {isOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40"
          onClick={onClose}
        />
      )}

      <aside
        className={`
          fixed left-0 top-0 z-50
          w-64 h-screen
          bg-white dark:bg-[#09090B]
          border-r border-slate-200 dark:border-white/10
          flex flex-col
          transform transition-transform duration-300 ease-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full'}
          lg:translate-x-0
        `}
      >
        {/* Logo */}
        <div className="h-16 flex items-center justify-between gap-2 px-5 border-b border-slate-100 dark:border-white/5">
          <NavLink to="/dashboard" className="flex items-center gap-2.5 group">
            <div className="relative">
              <div className="absolute inset-0 bg-violet-600 blur-md opacity-30 group-hover:opacity-50 transition-opacity" />
              <img
                src="/logo.svg"
                alt="Klient"
                className="w-8 h-8 rounded-lg relative z-10 border border-slate-200 dark:border-white/10"
              />
            </div>
            <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">
              Klient
            </span>
          </NavLink>
          <button
            onClick={onClose}
            className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 overflow-y-auto">
          <p className="px-3 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Workspace
          </p>
          <div className="space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  `group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
                    isActive
                      ? 'bg-gradient-to-r from-violet-50 to-indigo-50 text-violet-700 dark:from-violet-500/10 dark:to-indigo-500/10 dark:text-violet-400'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/5'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute -left-1 top-1/2 -translate-y-1/2 w-1 h-6 bg-violet-600 rounded-r-full" />
                    )}
                    <item.icon
                      size={18}
                      strokeWidth={isActive ? 2.5 : 2}
                      className={
                        isActive
                          ? 'text-violet-600 dark:text-violet-400'
                          : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors'
                      }
                    />
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            ))}
          </div>

          <p className="px-3 mb-2 mt-6 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Account
          </p>
          <div className="space-y-1">
            <NavLink
              to="/settings"
              onClick={onClose}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
                  isActive
                    ? 'bg-gradient-to-r from-violet-50 to-indigo-50 text-violet-700 dark:from-violet-500/10 dark:to-indigo-500/10 dark:text-violet-400'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/5'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute -left-1 top-1/2 -translate-y-1/2 w-1 h-6 bg-violet-600 rounded-r-full" />
                  )}
                  <Settings
                    size={18}
                    strokeWidth={isActive ? 2.5 : 2}
                    className={
                      isActive
                        ? 'text-violet-600 dark:text-violet-400'
                        : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300 transition-colors'
                    }
                  />
                  <span>Settings</span>
                </>
              )}
            </NavLink>
          </div>
        </nav>

        {/* User Section */}
        <div className="p-3 border-t border-slate-100 dark:border-white/5">
          {/* User Card */}
          <div className="mb-2 p-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5">
            <div className="flex items-center gap-3 mb-3">
              <div className="relative">
                <div className="absolute inset-0 bg-violet-500 blur-sm opacity-40" />
                <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white text-sm font-bold shadow-lg relative z-10">
                  {user?.name?.charAt(0).toUpperCase()}
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {user?.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate font-medium">
                  {user?.email}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Plan
              </span>
              {isPro ? (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-[10px] font-bold shadow-sm">
                  <Sparkles size={10} aria-hidden="true" /> Pro
                </span>
              ) : (
                <span className="px-2 py-0.5 rounded-md bg-white dark:bg-white/10 text-slate-700 dark:text-slate-300 text-[10px] font-bold border border-slate-200 dark:border-white/10">
                  Free
                </span>
              )}
            </div>
            {!isPro && (
              <button
                type="button"
                onClick={() => { onClose?.(); requestUpgrade(); }}
                className="mt-3 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-md shadow-violet-600/20 transition-all"
              >
                <Sparkles size={13} aria-hidden="true" /> Upgrade to Pro
              </button>
            )}
          </div>

          {/* Sign out */}
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-all group"
          >
            <LogOut
              size={16}
              strokeWidth={2}
              className="group-hover:translate-x-0.5 transition-transform"
            />
            <span>Sign out</span>
          </button>
        </div>
      </aside>
    </>
  );
}