import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Lock, Loader2, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { authApi } from '../api/auth';
import { useTheme } from '../context/ThemeContext';

export default function ResetPassword() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const [token, setToken] = useState('');
  const [email, setEmail] = useState('');
  const [form, setForm] = useState({ password: '', password_confirmation: '' });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const t = searchParams.get('token');
    const e = searchParams.get('email');
    if (!t || !e) {
      setError('Invalid reset link. Please request a new one.');
    } else {
      setToken(t);
      setEmail(e);
    }
  }, [searchParams]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi.resetPassword({
        email,
        token,
        password: form.password,
        password_confirmation: form.password_confirmation,
      });
      setSuccess(true);
      toast.success('Password reset successfully');
      setTimeout(() => navigate('/login'), 2000);
    } catch (err) {
      const errors = err.response?.data?.errors;
      toast.error(errors ? Object.values(errors)[0][0] : err.response?.data?.message || 'Failed to reset password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`min-h-screen flex ${isDark ? 'bg-[#09090B] text-white' : 'bg-[#FAFAFA] text-slate-900'}`}>
      {/* Left Branding */}
      <div className="hidden lg:flex lg:w-1/2 relative bg-slate-950 overflow-hidden flex-col justify-between p-12">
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
          <h1 className="text-4xl font-extrabold text-white mb-6 leading-tight">
            Set a <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-400 to-blue-400">new password.</span>
          </h1>
          <p className="text-slate-400 text-lg leading-relaxed">
            Choose a strong password to keep your account secure. Use at least 8 characters with a mix of letters and numbers.
          </p>
        </div>

        <div className="relative z-10 flex items-center gap-4 text-xs font-medium text-slate-500">
          <span>© 2026 Klient</span>
          <span className="w-1 h-1 rounded-full bg-slate-700" />
          <a href="/" className="hover:text-white transition-colors">Home</a>
          <a href="https://github.com/saad-dev-1/Klient" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">GitHub</a>
        </div>
      </div>

      {/* Right Form */}
      <div className="w-full lg:w-1/2 flex flex-col justify-center items-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          <div className="flex lg:hidden items-center justify-center gap-2 mb-10">
            <img src="/logo.svg" alt="Klient" className="w-10 h-10 rounded-xl" />
            <span className="text-2xl font-bold tracking-tight">Klient</span>
          </div>

          {error ? (
            <div className="text-center">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 border ${isDark ? 'bg-rose-500/10 border-rose-500/20' : 'bg-rose-50 border-rose-200'}`}>
                <AlertTriangle size={28} className="text-rose-500" />
              </div>
              <h1 className="text-2xl font-bold mb-2 tracking-tight">Link not valid</h1>
              <p className={`text-sm font-medium mb-8 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{error}</p>
              <Link
                to="/forgot-password"
                className={`inline-flex items-center justify-center w-full py-3.5 text-sm font-bold rounded-xl transition-all shadow-md ${isDark ? 'bg-white text-black hover:bg-slate-200' : 'bg-slate-900 text-white hover:bg-slate-800'}`}
              >
                Request New Link
              </Link>
            </div>
          ) : success ? (
            <div className="text-center">
              <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 border ${isDark ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-emerald-50 border-emerald-200'}`}>
                <CheckCircle2 size={28} className="text-emerald-500" />
              </div>
              <h1 className="text-2xl font-bold mb-2 tracking-tight">Password updated</h1>
              <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Redirecting you to sign in...
              </p>
              <div className="mt-6 flex justify-center">
                <Loader2 size={20} className="animate-spin text-violet-500" />
              </div>
            </div>
          ) : (
            <>
              <div className="mb-8">
                <h1 className="text-2xl font-bold mb-2 tracking-tight">Reset your password</h1>
                <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Choose a strong new password for <strong className={`break-all ${isDark ? 'text-white' : 'text-slate-900'}`}>{email}</strong>.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className={`block text-xs font-bold mb-1.5 uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>New Password</label>
                  <div className="relative">
                    <Lock size={18} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                    <input
                      type="password"
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      className={`w-full pl-10 pr-4 py-3 rounded-xl border text-sm font-medium transition-all outline-none ${isDark ? 'bg-[#18181B] border-white/10 text-white placeholder-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20'}`}
                      placeholder="Minimum 8 characters"
                      required
                      minLength={8}
                      autoFocus
                    />
                  </div>
                </div>
                <div>
                  <label className={`block text-xs font-bold mb-1.5 uppercase tracking-wider ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Confirm Password</label>
                  <div className="relative">
                    <Lock size={18} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} />
                    <input
                      type="password"
                      name="password_confirmation"
                      value={form.password_confirmation}
                      onChange={handleChange}
                      className={`w-full pl-10 pr-4 py-3 rounded-xl border text-sm font-medium transition-all outline-none ${isDark ? 'bg-[#18181B] border-white/10 text-white placeholder-slate-500 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20' : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:bg-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20'}`}
                      placeholder="Re-enter password"
                      required
                      minLength={8}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className={`w-full flex justify-center items-center gap-2 py-3.5 rounded-xl text-sm font-bold transition-all shadow-lg hover:-translate-y-0.5 ${isDark ? 'bg-white text-black shadow-white/10 hover:shadow-white/20' : 'bg-slate-900 text-white shadow-slate-900/20 hover:shadow-slate-900/30'}`}
                >
                  {loading ? <Loader2 size={18} className="animate-spin" /> : <Lock size={16} />}
                  {loading ? 'Resetting...' : 'Reset Password'}
                </button>
              </form>
            </>
          )}

          <div className={`mt-10 flex items-center justify-center gap-2 text-xs font-medium ${isDark ? 'text-slate-600' : 'text-slate-400'}`}>
            <ShieldCheck size={14} />
            <span>Secure, encrypted authentication</span>
          </div>
        </div>
      </div>
    </div>
  );
}