import { Link, NavLink } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/useAuth';

/** Top bar for the pricing, company and policy pages. */
export default function MarketingNav() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const isDark = theme === 'dark';

  const navLink = ({ isActive }) =>
    `text-sm font-semibold transition-colors ${
      isActive ? 'text-slate-900 dark:text-white' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
    }`;

  return (
    <header className="fixed top-0 inset-x-0 z-50 h-16 border-b border-slate-200 dark:border-white/10 bg-white/70 dark:bg-[#09090B]/70 backdrop-blur-xl">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <img src="/logo.svg" alt="" className="w-8 h-8 rounded-lg border border-slate-200 dark:border-white/10" />
          <span className="text-base font-bold tracking-tight text-slate-900 dark:text-white">Klient</span>
        </Link>

        <nav className="hidden md:flex items-center gap-8" aria-label="Main">
          <Link to="/#features" className={navLink({ isActive: false })}>Features</Link>
          <NavLink to="/pricing" className={navLink}>Pricing</NavLink>
          <NavLink to="/about" className={navLink}>About</NavLink>
          <NavLink to="/contact" className={navLink}>Contact</NavLink>
        </nav>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="p-2 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
          >
            {isDark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          {user ? (
            <>
              <Link to="/register" className="hidden sm:block px-2 text-sm font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors">
                Sign up
              </Link>
              <Link to="/dashboard" className="px-4 py-2 text-sm font-bold rounded-lg btn-brand transition-colors">
                Open app
              </Link>
            </>
          ) : (
            <>
              <Link to="/login" className="hidden sm:block px-2 text-sm font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors">
                Sign in
              </Link>
              <Link to="/register" className="px-4 py-2 text-sm font-bold rounded-lg btn-brand transition-colors">
                Get started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
