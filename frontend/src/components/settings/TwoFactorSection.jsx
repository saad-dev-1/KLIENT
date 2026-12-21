import { useState } from 'react';
import { Copy, Loader2, ShieldCheck } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/useAuth';
import { settingsApi } from '../../api/settings';
import { getErrorMessage } from '../../utils/errors';
import { cardClass, dangerButton, inputClass, labelClass, primaryButton, secondaryButton } from '../ui/styles';

/** Two-step sign-in for the owner account (needed for the Payments page). */
export default function TwoFactorSection() {
  const { user, updateUser } = useAuth();
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [setup, setSetup] = useState(null);
  const [recoveryCodes, setRecoveryCodes] = useState(null);
  const [busy, setBusy] = useState(false);
  const enabled = !!user?.two_factor_enabled;

  if (!enabled && !user?.is_billing_owner) return null;

  const run = (action) => async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await action();
    } catch (err) {
      toast.error(getErrorMessage(err, 'That did not work. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const start = run(async () => {
    setSetup(await settingsApi.twoFactorSetup(password));
    setPassword('');
  });

  const confirm = run(async () => {
    const res = await settingsApi.twoFactorConfirm(code);
    setRecoveryCodes(res.recovery_codes);
    setSetup(null);
    setCode('');
    updateUser(res.user);
    toast.success(res.message);
  });

  const disable = run(async () => {
    const res = await settingsApi.twoFactorDisable({ current_password: password, code });
    setPassword('');
    setCode('');
    setRecoveryCodes(null);
    updateUser(res.user);
    toast.success(res.message);
  });

  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success('Copied');
    } catch {
      toast.error('Could not copy. Select the text instead.');
    }
  };

  const passwordField = (
    <div>
      <label htmlFor="tf-password" className={labelClass}>Current Password</label>
      <input id="tf-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} required />
    </div>
  );

  const codeField = (label) => (
    <div>
      <label htmlFor="tf-code" className={labelClass}>{label}</label>
      <input id="tf-code" type="text" autoComplete="one-time-code" value={code} onChange={(e) => setCode(e.target.value)} className={inputClass} maxLength={20} required />
    </div>
  );

  return (
    <div className={`${cardClass} p-6 sm:p-8`}>
      <div className="flex items-start gap-4 mb-6 pb-6 border-b border-slate-100 dark:border-white/5">
        <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20 flex items-center justify-center flex-shrink-0">
          <ShieldCheck size={20} className="text-emerald-600 dark:text-emerald-400" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            Two-step sign-in {enabled && <span className="text-sm text-emerald-600 dark:text-emerald-400">(on)</span>}
          </h3>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
            {enabled
              ? 'Signing in needs your password and a code from your authenticator app.'
              : 'Protect the owner account with a code from your phone. The Payments page needs this.'}
          </p>
        </div>
      </div>

      {recoveryCodes && (
        <div className="mb-6 p-4 rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-500/20 dark:bg-amber-500/10">
          <p className="text-sm font-bold text-slate-900 dark:text-white mb-1">Save these recovery codes now</p>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-3">
            They are shown only once. If you lose your phone, each one signs you in one time.
          </p>
          <ul className="grid grid-cols-2 gap-2 font-mono text-sm text-slate-900 dark:text-white mb-4">
            {recoveryCodes.map((c) => <li key={c}>{c}</li>)}
          </ul>
          <button type="button" onClick={() => copy(recoveryCodes.join('\n'))} className={secondaryButton}>
            <Copy size={16} /> Copy codes
          </button>
        </div>
      )}

      {enabled ? (
        <form onSubmit={disable} className="space-y-4">
          {passwordField}
          {codeField('App code or recovery code')}
          <button type="submit" disabled={busy} className={dangerButton}>
            {busy && <Loader2 size={16} className="animate-spin" />} Turn off
          </button>
        </form>
      ) : setup ? (
        <form onSubmit={confirm} className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            1. Scan this with Google Authenticator, Microsoft Authenticator or a similar app.
          </p>
          <div className="inline-block p-3 bg-white rounded-xl border border-slate-200">
            <QRCodeSVG value={setup.url} size={176} title="Two-step sign-in QR code" />
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Cannot scan it? Type this key into the app:{' '}
            <span className="font-mono font-bold break-all text-slate-900 dark:text-white">{setup.secret}</span>
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300">2. Enter the 6-digit code the app shows.</p>
          {codeField('Code')}
          <button type="submit" disabled={busy} className={primaryButton}>
            {busy && <Loader2 size={16} className="animate-spin" />} Turn on
          </button>
        </form>
      ) : (
        <form onSubmit={start} className="space-y-4">
          {passwordField}
          <button type="submit" disabled={busy} className={primaryButton}>
            {busy && <Loader2 size={16} className="animate-spin" />} Set up
          </button>
        </form>
      )}
    </div>
  );
}
