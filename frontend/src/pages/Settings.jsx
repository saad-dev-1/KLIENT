import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { User, Lock, Loader2, Save, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/useAuth';
import { settingsApi } from '../api/settings';
import { getErrorMessage } from '../utils/errors';
import { CURRENCIES } from '../utils/currency';
import BillingSection from '../components/billing/BillingSection';
import TwoFactorSection from '../components/settings/TwoFactorSection';
import BrandingSection from '../components/billing/BrandingSection';

export default function Settings() {
  const { user } = useAuth();
  const { hash } = useLocation();

  // Links like /settings#billing open the right section.
  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [hash]);

  return (
    <div className="max-w-3xl mx-auto font-sans">
      <div className="mb-8">
        <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-2">
          Settings
        </h2>
        <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-medium">
          Manage your plan, profile and preferences.
        </p>
      </div>

      <div className="space-y-6">
        <section id="billing" className="scroll-mt-24"><BillingSection /></section>
        <section id="branding" className="scroll-mt-24"><BrandingSection key={user?.plan} user={user} /></section>
        <section id="profile" className="scroll-mt-24"><ProfileSection user={user} /></section>
        <section id="currency" className="scroll-mt-24"><CurrencySection key={user?.currency} user={user} /></section>
        <section id="password" className="scroll-mt-24"><PasswordSection /></section>
        <section id="two-factor" className="scroll-mt-24"><TwoFactorSection /></section>
      </div>
    </div>
  );
}

function ProfileSection({ user }) {
  const { updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const emailChanged = email.trim().toLowerCase() !== (user?.email || '').toLowerCase();
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await settingsApi.updateProfile({
        name,
        email,
        ...(emailChanged && { current_password: currentPassword }),
      });
      updateUser(response?.user || { name, email });
      setCurrentPassword('');
      toast.success('Profile updated');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update profile'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-6 sm:p-8 shadow-sm">
      <div className="flex items-start gap-4 mb-6 pb-6 border-b border-slate-100 dark:border-white/5">
        <div className="w-12 h-12 rounded-xl bg-violet-50 dark:bg-violet-500/10 border border-violet-100 dark:border-violet-500/20 flex items-center justify-center flex-shrink-0">
          <User size={20} className="text-violet-600 dark:text-violet-400" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Profile Information
          </h3>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
            Update your name and email address.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Full Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
            placeholder="Saad Ahmed"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Email Address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
            placeholder="saad@test.com"
            required
          />
        </div>
        {emailChanged && (
          <div>
            <label htmlFor="profile-current-password" className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Current Password</label>
            <input
              id="profile-current-password"
              type="password"
              autoComplete="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
              required
            />
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-2">
              Needed to change your email address.
            </p>
          </div>
        )}
        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center px-5 py-3 text-sm font-bold text-white btn-brand rounded-xl transition-all disabled:opacity-50"
          >
            {loading ? <><Loader2 size={16} className="mr-2 animate-spin" /> Saving...</> : <><Save size={16} className="mr-2" /> Save Changes</>}
          </button>
        </div>
      </form>
    </div>
  );
}

function CurrencySection({ user }) {
  const { updateUser } = useAuth();
  const [currency, setCurrency] = useState(user?.currency || 'USD');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const response = await settingsApi.updateCurrency(currency);
      updateUser(response?.user || { currency });
      toast.success('Currency updated');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update currency'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-6 sm:p-8 shadow-sm">
      <div className="flex items-start gap-4 mb-6 pb-6 border-b border-slate-100 dark:border-white/5">
        <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20 flex items-center justify-center flex-shrink-0">
          <DollarSign size={20} className="text-emerald-600 dark:text-emerald-400" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Currency
          </h3>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
            Choose the currency for your invoices.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Default Currency</label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
          >
            {CURRENCIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} ({c.symbol}) — {c.name}
              </option>
            ))}
          </select>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-2">
            All invoices and PDFs will use this currency symbol.
          </p>
        </div>
        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center px-5 py-3 text-sm font-bold text-white btn-brand rounded-xl transition-all disabled:opacity-50"
          >
            {loading ? <><Loader2 size={16} className="mr-2 animate-spin" /> Saving...</> : <><Save size={16} className="mr-2" /> Save Currency</>}
          </button>
        </div>
      </form>
    </div>
  );
}

function PasswordSection() {
  const [form, setForm] = useState({ current_password: '', password: '', password_confirmation: '' });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await settingsApi.updatePassword(form);
      toast.success('Password updated. Other devices have been signed out.');
      setForm({ current_password: '', password: '', password_confirmation: '' });
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update password'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-6 sm:p-8 shadow-sm">
      <div className="flex items-start gap-4 mb-6 pb-6 border-b border-slate-100 dark:border-white/5">
        <div className="w-12 h-12 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-500/20 flex items-center justify-center flex-shrink-0">
          <Lock size={20} className="text-rose-600 dark:text-rose-400" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Change Password
          </h3>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
            Choose a strong password with at least 8 characters.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Current Password</label>
          <input
            type="password"
            name="current_password"
            value={form.current_password}
            onChange={handleChange}
            className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
            placeholder="••••••••"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">New Password</label>
          <input
            type="password"
            name="password"
            value={form.password}
            onChange={handleChange}
            className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
            placeholder="Minimum 8 characters"
            required
          />
        </div>
        <div>
          <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Confirm New Password</label>
          <input
            type="password"
            name="password_confirmation"
            value={form.password_confirmation}
            onChange={handleChange}
            className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
            placeholder="Re-enter password"
            required
          />
        </div>
        <div className="pt-2">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center px-5 py-3 text-sm font-bold text-white btn-brand rounded-xl transition-all disabled:opacity-50"
          >
            {loading ? <><Loader2 size={16} className="mr-2 animate-spin" /> Updating...</> : <><Lock size={16} className="mr-2" /> Update Password</>}
          </button>
        </div>
      </form>
    </div>
  );
}