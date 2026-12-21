import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Loader2, MailCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/useAuth';
import { authApi } from '../api/auth';
import { settingsApi } from '../api/settings';
import { getErrorMessage } from '../utils/errors';
import { cardClass, inputClass, labelClass, primaryButton, secondaryButton } from '../components/ui/styles';

/** A new account (or a changed address) enters the code from its inbox. */
export default function VerifyEmail() {
  const { user, loading, updateUser, logout } = useAuth();
  const location = useLocation();
  const [code, setCode] = useState('');
  const [editing, setEditing] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = 'Confirm your email · Klient';
  }, []);

  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (!user.must_verify_email) return <Navigate to={location.state?.from || '/dashboard'} replace />;

  const run = (action) => async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await action();
    } catch (err) {
      toast.error(
        err.response?.status === 502
          ? err.response.data.message
          : getErrorMessage(err, 'That did not work. Please try again.')
      );
    } finally {
      setBusy(false);
    }
  };

  const verify = run(async () => {
    const res = await authApi.verifyEmail(code);
    toast.success(res.message);
    updateUser(res.user);
  });

  const resend = run(async () => {
    const res = await authApi.resendCode();
    toast.success(res.message);
  });

  const changeEmail = run(async () => {
    const res = await settingsApi.updateProfile({ name: user.name, email, current_password: password });
    updateUser(res.user);
    setEditing(false);
    setPassword('');
    setCode('');
    toast.success(`Code sent to ${res.user.email}`);
  });

  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-[#09090B] text-slate-900 dark:text-white">
      <div className={`${cardClass} w-full max-w-md p-6 sm:p-8`}>
        <div className="w-12 h-12 rounded-xl bg-violet-50 dark:bg-violet-500/10 border border-violet-100 dark:border-violet-500/20 flex items-center justify-center mb-5">
          <MailCheck size={20} className="text-violet-600 dark:text-violet-400" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight mb-2">Confirm your email</h1>

        {editing ? (
          <form onSubmit={changeEmail} className="space-y-4 mt-6">
            <div>
              <label htmlFor="new-email" className={labelClass}>Email Address</label>
              <input id="new-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} required autoFocus />
            </div>
            <div>
              <label htmlFor="your-password" className={labelClass}>Your Password</label>
              <input id="your-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} required />
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <button type="submit" disabled={busy} className={primaryButton}>
                {busy && <Loader2 size={16} className="animate-spin" />} Save and send code
              </button>
              <button type="button" onClick={() => setEditing(false)} className={secondaryButton}>Back</button>
            </div>
          </form>
        ) : (
          <>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
              Enter the 6-digit code we sent to <strong className="text-slate-900 dark:text-white break-all">{user.email}</strong>. Check your spam folder too.
            </p>
            <form onSubmit={verify} className="space-y-4">
              <div>
                <label htmlFor="email-code" className={labelClass}>Code</label>
                <input
                  id="email-code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={10}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className={inputClass}
                  required
                  autoFocus
                />
              </div>
              <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>
                {busy && <Loader2 size={16} className="animate-spin" />} Confirm
              </button>
            </form>
            <div className="flex flex-wrap gap-x-5 gap-y-2 mt-6 text-sm font-semibold text-violet-600 dark:text-violet-400">
              <button type="button" onClick={resend} disabled={busy} className="hover:underline disabled:opacity-60">Send a new code</button>
              <button type="button" onClick={() => { setEmail(user.email); setEditing(true); }} className="hover:underline">Change email</button>
              <button type="button" onClick={logout} className="hover:underline">Sign out</button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
