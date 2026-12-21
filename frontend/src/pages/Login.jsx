import { useState, useEffect } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { useTheme } from '../context/ThemeContext';
import toast from 'react-hot-toast';
import { Mail, Lock, Loader2, ArrowRight, Eye, EyeOff, Sun, Moon, Sparkles, ShieldCheck, CheckCircle2, PlayCircle } from 'lucide-react';
import { getErrorMessage } from '../utils/errors';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [codeNeeded, setCodeNeeded] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const { user, login, loginDemo } = useAuth();
  const location = useLocation();
  // Send people back to the page they were trying to open.
  const redirectTo = location.state?.from || '/dashboard';

  useEffect(() => {
    if (new URLSearchParams(location.search).has('expired')) {
      toast('Your session expired. Please sign in again.', { id: 'expired' });
    }
  }, [location.search]);
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await login({ email, password, ...(codeNeeded && { code }) });
      if (res.code_required) {
        setCodeNeeded(true);
        toast.success('We emailed you a sign-in code');
        return;
      }
      toast.success('Welcome back!');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      toast.error(err.response?.status === 502 ? err.response.data.message : getErrorMessage(err, 'Login failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  // Signing in again without a code sends a new one.
  const resendCode = async () => {
    setLoading(true);
    try {
      await login({ email, password });
      setCode('');
      toast.success('New code sent');
    } catch (err) {
      toast.error(err.response?.status === 502 ? err.response.data.message : getErrorMessage(err, 'Could not send a new code'));
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setDemoLoading(true);
    try {
      await loginDemo();
      toast.success('Welcome to the Klient demo!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.response?.status === 404 ? 'The demo is not available right now.' : getErrorMessage(err, 'Could not open the demo'));
    } finally {
      setDemoLoading(false);
    }
  };

  if (user) return <Navigate to={redirectTo} replace />;

  return (
    <div className={`min-h-screen flex ${isDark ? 'bg-[#09090B] text-white' : 'bg-[#FAFAFA] text-slate-900'}`}>
      
      {/* Left side - Branding (Desktop Only) */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-slate-950 overflow-hidden flex-col justify-between p-12">
        {/* Background Effects */}
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,#6D28D9_0%,transparent_50%)] opacity-30" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] [background-size:32px_32px]" />
        
        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-2.5 group">
            <div className="relative">
              <div className="absolute inset-0 bg-violet-600 blur-md opacity-50 group-hover:opacity-80 transition-opacity" />
              <img src="/logo.svg" alt="Klient" className="w-8 h-8 rounded-lg relative z-10 border border-white/20" />
            </div>
            <span className="text-lg font-bold text-white tracking-tight">Klient</span>
          </Link>
        </div>

        <div className="relative z-10 max-w-md">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 text-white/80 text-xs font-semibold mb-6 backdrop-blur-md">
            <Sparkles size={14} className="text-violet-400" />
            <span>The client portal for freelancers</span>
          </div>
          <h1 className="text-4xl font-extrabold text-white mb-6 leading-tight">
            Welcome back to your <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-blue-400">workspace.</span>
          </h1>
          <p className="text-slate-400 text-lg mb-10 leading-relaxed">
            Sign in to manage your clients, projects, and invoices in one clean, shareable link.
          </p>

          {/* Replaced Testimonial with Checkmarks (Same as Register) */}
          <ul className="space-y-4 mb-10">
            {[
              'Manage projects & tasks effortlessly',
              'Create & send premium invoices',
              'Share progress with public links',
              'Secure, encrypted authentication'
            ].map((item, i) => (
              <li key={i} className="flex items-center gap-3 text-slate-300 text-sm font-medium">
                <div className="w-5 h-5 rounded-full bg-emerald-500/20 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={12} className="text-emerald-400" />
                </div>
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative z-10 flex items-center gap-4 text-xs font-medium text-slate-500">
          <span>© 2026 Klient</span>
          <span className="w-1 h-1 rounded-full bg-slate-700" />
          <a href="/" className="hover:text-white transition-colors">Home</a>
          <a href="https://github.com/saad-dev-1/Klient" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">GitHub</a>
        </div>
      </div>

      {/* Right side - Form */}
      <div className="w-full lg:w-1/2 flex flex-col relative">
        <div className="absolute top-0 right-0 p-6 flex items-center gap-2 z-20">
          <button onClick={toggleTheme} className={`p-2 rounded-full transition-all ${isDark ? 'text-slate-400 hover:text-white hover:bg-white/10' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}>
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>

        <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-12">
          <div className="w-full max-w-sm">
            <div className="flex lg:hidden items-center justify-center gap-2 mb-10">
              <img src="/logo.svg" alt="Klient" className="w-10 h-10 rounded-xl" />
              <span className="text-2xl font-bold tracking-tight">Klient</span>
            </div>

            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-2 tracking-tight">Sign in to Klient</h2>
              <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Enter your email and password to access your dashboard.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className={`block text-xs font-bold mb-1.5 uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Email Address
                </label>
                <div className="relative">
                  <Mail size={18} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={`w-full pl-10 pr-4 py-3 rounded-xl border text-sm font-medium transition-all outline-none ${
                      isDark 
                        ? 'bg-[#18181B] border-white/10 text-white placeholder-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20' 
                        : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20'
                    }`}
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className={`block text-xs font-bold uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Password
                  </label>
                  <Link to="/forgot-password" className="text-xs font-semibold text-violet-500 hover:text-violet-600 transition-colors">
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock size={18} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`w-full pl-10 pr-10 py-3 rounded-xl border text-sm font-medium transition-all outline-none ${
                      isDark 
                        ? 'bg-[#18181B] border-white/10 text-white placeholder-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20' 
                        : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20'
                    }`}
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className={`absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-slate-200 dark:hover:bg-white/10 transition-colors ${isDark ? 'text-slate-400' : 'text-slate-400'}`}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              {codeNeeded && (
                <div>
                  <label htmlFor="login-code" className={`block text-xs font-bold mb-1.5 uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Code from your email
                  </label>
                  <input
                    id="login-code"
                    type="text"
                    autoComplete="one-time-code"
                    maxLength={20}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    className={`w-full px-4 py-3 rounded-xl border text-sm font-medium transition-all outline-none ${
                      isDark
                        ? 'bg-[#18181B] border-white/10 text-white placeholder-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20'
                        : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20'
                    }`}
                    placeholder="6-digit code"
                    required
                    autoFocus
                  />
                  <button type="button" onClick={resendCode} disabled={loading} className="mt-2 text-xs font-semibold text-violet-500 hover:text-violet-600 transition-colors disabled:opacity-60">
                    Send a new code
                  </button>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className={`w-full flex justify-center items-center gap-2 py-3.5 rounded-xl text-sm font-bold transition-all shadow-lg hover:-translate-y-0.5 btn-brand`}
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : null}
                {loading ? 'Signing in...' : 'Sign in'}
                {!loading && <ArrowRight size={16} />}
              </button>
            </form>

            <div className="flex items-center gap-3 my-6">
              <span className={`h-px flex-1 ${isDark ? 'bg-white/10' : 'bg-slate-200'}`} />
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400">or</span>
              <span className={`h-px flex-1 ${isDark ? 'bg-white/10' : 'bg-slate-200'}`} />
            </div>

            <button
              type="button"
              onClick={handleDemo}
              disabled={demoLoading || loading}
              className={`w-full flex justify-center items-center gap-2 py-3.5 rounded-xl text-sm font-bold border transition-all disabled:opacity-60 ${
                isDark
                  ? 'border-violet-500/30 bg-violet-500/10 text-violet-300 hover:bg-violet-500/20'
                  : 'border-violet-200 bg-violet-50 text-violet-700 hover:bg-violet-100'
              }`}
            >
              {demoLoading ? <Loader2 size={18} className="animate-spin" /> : <PlayCircle size={18} />}
              {demoLoading ? 'Opening demo...' : 'Try the demo — no sign-up'}
            </button>

            <p className={`text-sm text-center mt-8 font-medium ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
              Don't have an account?{' '}
              <Link to="/register" className="text-violet-500 hover:text-violet-600 font-bold transition-colors">
                Sign up
              </Link>
            </p>
            
            <div className={`mt-10 flex items-center justify-center gap-2 text-xs font-medium ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>
              <ShieldCheck size={14} />
              <span>Secure, encrypted authentication</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}