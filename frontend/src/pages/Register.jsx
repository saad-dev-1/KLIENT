import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { useTheme } from '../context/ThemeContext';
import toast from 'react-hot-toast';
import { Mail, Lock, Loader2, ArrowRight, Eye, EyeOff, Sun, Moon, User, ShieldCheck, Sparkles, CheckCircle2 } from 'lucide-react';

export default function Register() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await register(form);
      toast.success('Account created!');
      // Picked Pro on the pricing page: open the upgrade dialog next.
      navigate(new URLSearchParams(window.location.search).get('plan') === 'pro' ? '/settings?upgrade=pro' : '/dashboard');
    } catch (err) {
      const errors = err.response?.data?.errors;
      const message = errors
        ? Object.values(errors)[0][0]
        : err.response?.data?.message || 'Registration failed.';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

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
            <span>Join 1,000+ freelancers</span>
          </div>
          <h1 className="text-4xl font-extrabold text-white mb-6 leading-tight">
            Start managing your clients <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-blue-400">the smart way.</span>
          </h1>
          <p className="text-slate-400 text-lg mb-8 leading-relaxed">
            Create an account to generate public share links, send premium invoices, and track projects.
          </p>

          <ul className="space-y-4 mb-10">
            {[
              'No credit card required',
              'Free forever plan available',
              'Setup in less than 60 seconds',
              'Cancel anytime'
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
        {/* Top bar for Mobile & Theme Toggle */}
        <div className="absolute top-0 right-0 p-6 flex items-center gap-2 z-20">
          <button onClick={toggleTheme} className={`p-2 rounded-full transition-all ${isDark ? 'text-slate-400 hover:text-white hover:bg-white/10' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}>
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>

        <div className="flex-1 flex flex-col justify-center items-center p-6 sm:p-12">
          <div className="w-full max-w-sm">
            {/* Mobile Logo */}
            <div className="flex lg:hidden items-center justify-center gap-2 mb-10">
              <img src="/logo.svg" alt="Klient" className="w-10 h-10 rounded-xl" />
              <span className="text-2xl font-bold tracking-tight">Klient</span>
            </div>

            <div className="mb-8">
              <h2 className="text-2xl font-bold mb-2 tracking-tight">Create your account</h2>
              <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Enter your details to get started with Klient.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className={`block text-xs font-bold mb-1.5 uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Full Name
                </label>
                <div className="relative">
                  <User size={18} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                  <input
                    name="name"
                    type="text"
                    value={form.name}
                    onChange={handleChange}
                    className={`w-full pl-10 pr-4 py-3 rounded-xl border text-sm font-medium transition-all outline-none ${
                      isDark 
                        ? 'bg-[#121214] border-white/10 text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20' 
                        : 'bg-white border-slate-200 text-slate-900 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20'
                    }`}
                    placeholder="Saad Ahmed"
                    required
                  />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1.5 uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Email Address
                </label>
                <div className="relative">
                  <Mail size={18} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleChange}
                    className={`w-full pl-10 pr-4 py-3 rounded-xl border text-sm font-medium transition-all outline-none ${
                      isDark 
                        ? 'bg-[#121214] border-white/10 text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20' 
                        : 'bg-white border-slate-200 text-slate-900 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20'
                    }`}
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1.5 uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Password
                </label>
                <div className="relative">
                  <Lock size={18} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                  <input
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={handleChange}
                    className={`w-full pl-10 pr-10 py-3 rounded-xl border text-sm font-medium transition-all outline-none ${
                      isDark 
                        ? 'bg-[#121214] border-white/10 text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20' 
                        : 'bg-white border-slate-200 text-slate-900 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20'
                    }`}
                    placeholder="Minimum 8 characters"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className={`absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ${isDark ? 'text-slate-500' : 'text-slate-400'}`}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <div>
                <label className={`block text-xs font-bold mb-1.5 uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock size={18} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                  <input
                    name="password_confirmation"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password_confirmation}
                    onChange={handleChange}
                    className={`w-full pl-10 pr-4 py-3 rounded-xl border text-sm font-medium transition-all outline-none ${
                      isDark 
                        ? 'bg-[#121214] border-white/10 text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20' 
                        : 'bg-white border-slate-200 text-slate-900 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20'
                    }`}
                    placeholder="Re-enter your password"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className={`w-full flex justify-center items-center gap-2 py-3.5 mt-2 rounded-xl text-sm font-bold transition-all shadow-lg hover:-translate-y-0.5 ${
                  isDark 
                    ? 'bg-white text-black shadow-white/10 hover:shadow-white/20' 
                    : 'bg-slate-900 text-white shadow-slate-900/20 hover:shadow-slate-900/30'
                }`}
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : null}
                {loading ? 'Creating account...' : 'Create account'}
                {!loading && <ArrowRight size={16} />}
              </button>
            </form>

            <p className={`text-sm text-center mt-8 font-medium ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
              Already have an account?{' '}
              <Link to="/login" className="text-violet-500 hover:text-violet-600 font-bold transition-colors">
                Sign in
              </Link>
            </p>
            
            <div className={`mt-8 flex items-center justify-center gap-2 text-xs font-medium ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>
              <ShieldCheck size={14} />
              <span>Secure, encrypted authentication</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}