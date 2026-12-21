import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ImageIcon, Loader2, ShieldAlert, Wallet, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import Modal from '../components/ui/Modal';
import ConfirmModal from '../components/ui/ConfirmModal';
import StatusBadge from '../components/ui/StatusBadge';
import { cardClass, dangerButton, inputClass, labelClass, modalActions, primaryButton, secondaryButton } from '../components/ui/styles';
import { adminPaymentsApi } from '../api/adminPayments';
import { useAuth } from '../context/useAuth';
import { getErrorMessage } from '../utils/errors';

const filters = [
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all', label: 'All' },
];

const planNames = { pro: 'Pro', business: 'Business' };

/** Shows a stored UTC time in the zone the API names (Pakistan time). */
function formatTime(value, timeZone) {
  if (!value) return '';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: timeZone || 'Asia/Karachi',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(value));
}

export default function AdminPayments() {
  const { user } = useAuth();
  const [status, setStatus] = useState('pending');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [approving, setApproving] = useState(null);
  const [rejecting, setRejecting] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [storage, setStorage] = useState(null);
  const [checking, setChecking] = useState(false);
  const [mail, setMail] = useState(null);
  const [mailing, setMailing] = useState(false);

  const needsTwoFactor = !!user?.is_billing_owner && user.two_factor_enabled === false;

  const load = useCallback(async () => {
    if (needsTwoFactor) return;
    setLoading(true);
    try {
      setResult(await adminPaymentsApi.list(status));
      setForbidden(false);
    } catch (err) {
      if (err?.response?.status === 403) setForbidden(true);
      else toast.error(getErrorMessage(err, 'Could not load payments'));
    } finally {
      setLoading(false);
    }
  }, [status, needsTwoFactor]);

  useEffect(() => {
    load();
  }, [load]);

  const approve = async () => {
    setBusy(true);
    try {
      const res = await adminPaymentsApi.approve(approving.id);
      toast.success(res.message);
      setApproving(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not confirm the payment'));
    } finally {
      setBusy(false);
    }
  };

  const reject = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await adminPaymentsApi.reject(rejecting.id, note.trim() || null);
      toast.success(res.message);
      setRejecting(null);
      setNote('');
      load();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not reject the payment'));
    } finally {
      setBusy(false);
    }
  };

  const openProof = async (payment) => {
    // Open the tab now, while the click still counts, then point it at the file.
    const tab = window.open('', '_blank');
    try {
      const { url } = await adminPaymentsApi.proofLink(payment.id);
      if (tab) tab.location.replace(url);
      else window.location.assign(url);
    } catch (err) {
      tab?.close();
      toast.error(getErrorMessage(err, 'The screenshot is not available'));
    }
  };

  const checkStorage = async () => {
    setChecking(true);
    try {
      setStorage(await adminPaymentsApi.storageCheck());
    } catch (err) {
      setStorage({ ok: false, output: getErrorMessage(err, 'The check could not run') });
    } finally {
      setChecking(false);
    }
  };

  const sendTestEmail = async () => {
    setMailing(true);
    try {
      setMail(await adminPaymentsApi.mailTest());
    } catch (err) {
      setMail({ ok: false, error: getErrorMessage(err, 'The test could not run') });
    } finally {
      setMailing(false);
    }
  };

  if (needsTwoFactor) {
    return (
      <div className={`${cardClass} max-w-xl mx-auto p-8 text-center`}>
        <ShieldAlert size={32} className="mx-auto text-amber-500 mb-3" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Turn on two-step sign-in first</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
          This page switches paid plans on, so it needs a code from your phone as well as your password.
        </p>
        <Link to="/settings#two-factor" className={primaryButton}>Set it up in Settings</Link>
      </div>
    );
  }

  if (forbidden || (user && user.is_billing_owner === false)) {
    return (
      <div className={`${cardClass} max-w-xl mx-auto p-8 text-center`}>
        <ShieldAlert size={32} className="mx-auto text-rose-500 mb-3" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Only the owner can see payments</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">This page is for the account that confirms payments.</p>
      </div>
    );
  }

  const payments = result?.data ?? [];
  const tz = result?.timezone;

  return (
    <div className="max-w-6xl mx-auto font-sans">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-2">Payments</h2>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-medium">
            Check each transaction in your wallet statement before you confirm it. Times are Pakistan time.
          </p>
        </div>
        <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 self-start overflow-x-auto max-w-full" role="tablist" aria-label="Payment status">
          {filters.map(({ key, label }) => {
            const count = key === 'all' ? null : result?.counts?.[key];
            return (
              <button
                key={key}
                role="tab"
                aria-selected={status === key}
                onClick={() => setStatus(key)}
                className={`px-3 sm:px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap transition-all ${
                  status === key
                    ? 'bg-white dark:bg-[#18181B] text-violet-700 dark:text-violet-400 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {label}
                {count ? <span className="ml-1.5 text-xs opacity-70">{count}</span> : null}
              </button>
            );
          })}
        </div>
      </div>

      {loading && !result ? (
        <div className="py-20 flex justify-center" role="status" aria-label="Loading">
          <Loader2 size={28} className="text-violet-500 animate-spin" />
        </div>
      ) : payments.length === 0 ? (
        <div className={`${cardClass} p-10 text-center`}>
          <Wallet size={30} className="mx-auto text-slate-300 dark:text-slate-600 mb-3" />
          <p className="font-bold text-slate-700 dark:text-slate-200">No {status === 'all' ? '' : status} payments</p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {status === 'pending' ? 'New payments appear here, and you also get an email for each one.' : 'Nothing here yet.'}
          </p>
        </div>
      ) : (
        <div className={`space-y-3 ${loading ? 'opacity-60' : ''}`}>
          {payments.map((p) => (
            <article key={p.id} className={`${cardClass} p-4 sm:p-5`}>
              <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                <div className="flex-1 min-w-0 grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-3 text-sm">
                  <div className="col-span-2 sm:col-span-1 min-w-0">
                    <p className="font-bold text-slate-900 dark:text-white truncate">{p.user?.name ?? 'Deleted user'}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{p.user?.email}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Plan · amount</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">
                      {planNames[p.plan] ?? p.plan} · Rs {Number(p.amount).toLocaleString('en-PK')}
                    </p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">{p.method_label}</p>
                    <p className="font-mono font-semibold text-slate-800 dark:text-slate-200 truncate" title={p.reference}>{p.reference}</p>
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Sent</p>
                    <p className="font-semibold text-slate-800 dark:text-slate-200">{formatTime(p.created_at, tz)}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                  <StatusBadge status={p.status} />
                  {p.has_proof && (
                    <button type="button" onClick={() => openProof(p)} className={`${secondaryButton} !px-3 !py-2`}>
                      <ImageIcon size={15} /> Screenshot
                    </button>
                  )}
                  {p.status === 'pending' && (
                    <>
                      <button type="button" onClick={() => { setRejecting(p); setNote(''); }} className={`${secondaryButton} !px-3 !py-2 !text-rose-600`}>
                        <XCircle size={15} /> Reject
                      </button>
                      <button
                        type="button"
                        onClick={() => setApproving(p)}
                        className="inline-flex items-center gap-2 px-3 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors"
                      >
                        <CheckCircle2 size={15} /> Confirm
                      </button>
                    </>
                  )}
                </div>
              </div>
              {(p.note || p.reviewed_at) && (
                <p className="mt-3 pt-3 border-t border-slate-100 dark:border-white/5 text-xs text-slate-500 dark:text-slate-400">
                  {p.reviewed_at && <>Reviewed {formatTime(p.reviewed_at, tz)}</>}
                  {p.note && <> · Note: {p.note}</>}
                </p>
              )}
            </article>
          ))}
          {result?.meta?.last_page > 1 && (
            <p className="text-xs text-slate-500 text-center pt-2">Showing the latest 25 of {result.meta.total}.</p>
          )}
        </div>
      )}

      <section className={`${cardClass} mt-8 p-4 sm:p-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-bold text-slate-900 dark:text-white">File storage</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">Writes, reads and deletes a small test file, for screenshots and attachments.</p>
          </div>
          <button type="button" onClick={checkStorage} disabled={checking} className={`${secondaryButton} !px-3 !py-2 self-start`}>
            {checking && <Loader2 size={15} className="animate-spin" />} Check file storage
          </button>
        </div>
        {storage && (
          <pre className={`mt-3 p-3 rounded-xl text-xs whitespace-pre-wrap break-all ${storage.ok ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-rose-50 text-rose-800 dark:bg-rose-500/10 dark:text-rose-300'}`}>
            {storage.output}
          </pre>
        )}
      </section>

      <section className={`${cardClass} mt-3 p-4 sm:p-5`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-bold text-slate-900 dark:text-white">Email</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">Sends one test email to the owner address, with the same settings as payment and invoice emails.</p>
          </div>
          <button type="button" onClick={sendTestEmail} disabled={mailing} className={`${secondaryButton} !px-3 !py-2 self-start`}>
            {mailing && <Loader2 size={15} className="animate-spin" />} Send test email
          </button>
        </div>
        {mail && (
          <pre className={`mt-3 p-3 rounded-xl text-xs whitespace-pre-wrap break-all ${mail.ok ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300' : 'bg-rose-50 text-rose-800 dark:bg-rose-500/10 dark:text-rose-300'}`}>
            {mail.ok ? mail.message : mail.error}
            {mail.mailer && `\nMailer: ${mail.mailer} · ${mail.host ?? '-'}:${mail.port ?? '-'} · from ${mail.from ?? '-'} · to ${mail.to}`}
          </pre>
        )}
      </section>

      <ConfirmModal
        isOpen={!!approving}
        onClose={() => setApproving(null)}
        onConfirm={approve}
        loading={busy}
        variant="primary"
        title="Confirm this payment?"
        description={
          approving
            ? `Only confirm if Rs ${Number(approving.amount).toLocaleString('en-PK')} with transaction ID ${approving.reference} is in your ${approving.method_label} statement. ${approving.user?.name ?? 'The user'} gets ${planNames[approving.plan] ?? approving.plan} for one month.`
            : ''
        }
        confirmText="Yes, confirm"
      />

      <Modal
        isOpen={!!rejecting}
        onClose={busy ? () => {} : () => setRejecting(null)}
        title="Reject this payment?"
        description="The user is told and their plan does not change."
        icon={XCircle}
        tone="danger"
        size="sm"
      >
        <form onSubmit={reject} className="space-y-4">
          <div>
            <label htmlFor="reject-note" className={labelClass}>Note for the user (optional)</label>
            <input
              id="reject-note"
              className={inputClass}
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Transaction ID not found"
            />
          </div>
          <div className={modalActions}>
            <button type="button" onClick={() => setRejecting(null)} disabled={busy} className={`${secondaryButton} flex-1`}>Cancel</button>
            <button type="submit" disabled={busy} className={`${dangerButton} flex-1`}>
              {busy && <Loader2 size={16} className="animate-spin" />} Reject
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
