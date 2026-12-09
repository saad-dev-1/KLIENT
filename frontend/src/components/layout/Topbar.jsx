import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Menu,
  Sun,
  Moon,
  Bell,
  ChevronDown,
  User as UserIcon,
  Settings as SettingsIcon,
  LogOut,
  CheckCircle2,
  FileCheck2,
  CheckSquare,
  Clock,
  Search,
  AlertCircle,
  MessageSquare,
  Sparkles,
  CreditCard,
} from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import { useTheme } from '../../context/ThemeContext';
import api from '../../api/axios';
import { requestUpgrade } from '../../utils/errors';
import CommandPalette from './CommandPalette';
import CurrencyMenu from './CurrencyMenu';

export default function Topbar({ title, onMenuClick }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const menuRef = useRef(null);
  const notifRef = useRef(null);
  const location = useLocation();


  // Fetch Notifications
  useEffect(() => {
    const fetchNotifications = async () => {
      // Skip polling while the tab is in the background.
      if (document.visibilityState !== 'visible') return;
      try {
        const res = await api.get('/notifications');
        setNotifications(res.data.notifications);
        setUnreadCount(res.data.unread_count);
      } catch {
        // Try again on the next tick.
      }
    };
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    document.addEventListener('visibilitychange', fetchNotifications);
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', fetchNotifications);
    };
  }, []);

  // Ctrl/Cmd + K opens search from anywhere in the app.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (menuRef.current && !menuRef.current.contains(event.target)) setUserMenuOpen(false);
      if (notifRef.current && !notifRef.current.contains(event.target)) setNotifOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Close dropdowns on route change
  useEffect(() => {
    setUserMenuOpen(false);
    setNotifOpen(false);
  }, [location.pathname]);

  // Handle Bell Click
  const handleBellClick = async () => {
    const newState = !notifOpen;
    setNotifOpen(newState);
    
    // If opening and there are unread notifications, mark them as read
    if (newState && unreadCount > 0) {
      try {
        await api.post('/notifications/mark-read');
        setUnreadCount(0);
        // Update local state to remove unread styling
        setNotifications(prev => prev.map(n => ({ ...n, is_unread: false })));
      } catch {
        // Leave them unread; the next poll will retry.
      }
    }
  };

  return (
    <header className="h-16 bg-white/80 dark:bg-[#09090B]/80 backdrop-blur-xl border-b border-slate-200 dark:border-white/10 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
      {/* Left: Mobile Menu + Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          aria-label="Open menu"
          className="lg:hidden p-2 -ml-1 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
        >
          <Menu size={20} strokeWidth={2} />
        </button>
        <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate tracking-tight">
          {title}
        </h1>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-1 sm:gap-2">
        <button
          onClick={() => setPaletteOpen(true)}
          className="hidden md:inline-flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-medium transition-colors w-56"
          aria-label="Search (Ctrl+K)"
        >
          <Search size={14} />
          <span className="flex-1 text-left">Search...</span>
          <kbd className="text-[10px] font-bold border border-slate-200 dark:border-white/10 rounded px-1.5 py-0.5 bg-white dark:bg-transparent">Ctrl K</kbd>
        </button>
        <button
          onClick={() => setPaletteOpen(true)}
          className="md:hidden p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10"
          aria-label="Search"
        >
          <Search size={18} />
        </button>
        {/* Currency: click to switch */}
        <div className="hidden sm:block">
          <CurrencyMenu />
        </div>

        {/* ===== WORKING NOTIFICATION BELL ===== */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={handleBellClick}
            aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
            className={`relative p-2 rounded-lg transition-colors ${
              notifOpen 
                ? 'bg-slate-100 text-slate-900 dark:bg-white/10 dark:text-white' 
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10'
            }`}
          >
            <Bell size={18} strokeWidth={2} />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 border-2 border-white dark:border-[#09090B] animate-pulse" />
            )}
          </button>

          {/* Notifications Dropdown */}
          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden z-50">
              <div className="p-4 border-b border-slate-100 dark:border-white/5 flex items-center justify-between bg-slate-50/50 dark:bg-white/[0.02]">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Notifications</h3>
                <span className="text-xs font-semibold text-slate-500">{notifications.length} recent</span>
              </div>
              
              <div className="max-h-[300px] overflow-y-auto">
                {notifications.length > 0 ? (
                  <div className="divide-y divide-slate-100 dark:divide-white/5">
                    {notifications.map((notif) => {
                      // Dynamic Icon based on activity type
                      let Icon = Clock;
                      let iconColor = 'text-slate-500';
                      if (notif.action === 'paid' || notif.action === 'approved') { Icon = CheckCircle2; iconColor = 'text-emerald-500'; }
                      else if (notif.action === 'overdue' || notif.action === 'changes_requested') { Icon = AlertCircle; iconColor = 'text-rose-500'; }
                      else if (notif.type === 'feedback') { Icon = MessageSquare; iconColor = 'text-amber-500'; }
                      else if (notif.action === 'created' || notif.action === 'sent') { Icon = FileCheck2; iconColor = 'text-blue-500'; }
                      else if (notif.action === 'completed') { Icon = CheckSquare; iconColor = 'text-violet-500'; }

                      return (
                        <div key={notif.id} className={`p-4 flex items-start gap-3 transition-colors ${notif.is_unread ? 'bg-violet-50/50 dark:bg-violet-500/5' : 'hover:bg-slate-50 dark:hover:bg-white/5'}`}>
                          <div className={`mt-0.5 ${iconColor}`}>
                            <Icon size={16} />
                          </div>
                          <div>
                            <p className={`text-sm ${notif.is_unread ? 'font-bold text-slate-900 dark:text-white' : 'font-medium text-slate-600 dark:text-slate-300'}`}>
                              {notif.description}
                            </p>
                            <p className="text-xs text-slate-400 mt-1 font-medium">{notif.time_ago}</p>
                          </div>
                          {notif.is_unread && (
                            <span className="w-1.5 h-1.5 rounded-full bg-violet-500 mt-1.5 shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-8 text-center">
                    <Bell size={24} className="mx-auto text-slate-300 dark:text-slate-600 mb-2" />
                    <p className="text-sm font-medium text-slate-500">No new notifications</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
        {/* ==================================== */}

        {/* Theme Toggle */}
        <button
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
        >
          <span className="relative block w-[18px] h-[18px]">
            <Sun size={18} strokeWidth={2} className={`absolute inset-0 transition-all duration-300 ${theme === 'dark' ? 'opacity-100 rotate-0' : 'opacity-0 -rotate-90'}`} />
            <Moon size={18} strokeWidth={2} className={`absolute inset-0 transition-all duration-300 ${theme === 'light' ? 'opacity-100 rotate-0' : 'opacity-0 rotate-90'}`} />
          </span>
        </button>

        {/* User Menu */}
        <div className="relative" ref={menuRef}>
          <button onClick={() => setUserMenuOpen(!userMenuOpen)} aria-label="Account menu" aria-expanded={userMenuOpen} className="flex items-center gap-1.5 p-1 pl-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-white/10 transition-colors">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-sm">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <ChevronDown size={14} className={`text-slate-400 transition-transform duration-200 ${userMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 shadow-2xl py-1.5 z-50">
              <div className="px-4 py-2 border-b border-slate-100 dark:border-white/5 mb-1">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{user?.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user?.email}</p>
              </div>
              <Link to="/settings#profile" className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                <UserIcon size={16} /> Profile
              </Link>
              <Link to="/settings#billing" className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                <CreditCard size={16} /> Plan &amp; billing
                <span className={`ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded ${user?.plan === 'pro' ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-400'}`}>
                  {user?.plan === 'pro' ? 'PRO' : 'FREE'}
                </span>
              </Link>
              <Link to="/settings" className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                <SettingsIcon size={16} /> Settings
              </Link>
              {user?.plan !== 'pro' && (
                <button
                  type="button"
                  onClick={() => { setUserMenuOpen(false); requestUpgrade(); }}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm font-bold text-violet-600 dark:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-500/10 transition-colors"
                >
                  <Sparkles size={16} /> Upgrade to Pro
                </button>
              )}
              <hr className="my-1 border-slate-100 dark:border-white/5" />
              <button onClick={logout} className="w-full flex items-center gap-2 px-4 py-2 text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors">
                <LogOut size={16} /> Sign out
              </button>
            </div>
          )}
        </div>
      </div>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </header>
  );
}