import { useState } from 'react';
import { ArrowLeft, Check, Copy, ImagePlus, Loader2, Send, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { billingApi, notifyBillingChanged } from '../../api/billing';
import { getErrorMessage } from '../../utils/errors';
import { formatPrice } from '../../utils/plans';
import { inputClass, labelClass, modalActions, secondaryButton, upgradeButton } from '../ui/styles';

/**
 * Step two of the upgrade dialog while online checkout is not live:
 * pay into one of the owner's accounts, then send the transaction ID.
 * The plan switches on when the owner confirms the payment.
 */
export default function ManualPaymentForm({ plan, accounts, onBack, onDone }) {
  const [method, setMethod] = useState(accounts[0]?.method);
  const [reference, setReference] = useState('');
  const [proof, setProof] = useState(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(null);
  const account = accounts.find((a) => a.method === method) || accounts[0];

  const copy = (text, key) => {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopied(key);
        setTimeout(() => setCopied(null), 1500);
      })
      .catch(() => toast.error('Could not copy'));
  };

  const pickProof = (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('The screenshot must be 5 MB or smaller.');
      return;
    }
    setProof(file);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!reference.trim()) return;
    setBusy(true);
    try {
      const res = await billingApi.submitManual({ plan: plan.id, method, reference: reference.trim(), proof });
      toast.success(res.message);
      notifyBillingChanged();
      onDone();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not send your payment details. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <ol className="space-y-5">
        <li>
          <p className="text-sm font-bold text-slate-900 dark:text-white mb-2">
            1. Send <span className="text-violet-600 dark:text-violet-400">{formatPrice(plan.price)}</span> to one of these accounts
          </p>

          {accounts.length > 1 && (
            <div role="radiogroup" aria-label="Payment method" className="flex flex-wrap gap-2 mb-3">
              {accounts.map((a) => (
                <button
                  key={a.method}
                  type="button"
                  role="radio"
                  aria-checked={a.method === method}
                  onClick={() => setMethod(a.method)}
                  className={`px-3.5 py-2 rounded-lg text-sm font-bold border transition-all ${
                    a.method === method
                      ? 'bg-violet-50 border-violet-300 text-violet-700 dark:bg-violet-500/15 dark:border-violet-500/40 dark:text-violet-300'
                      : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300 dark:bg-white/[0.03] dark:border-white/10 dark:text-slate-400'
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>
          )}

          {account && (
            <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] divide-y divide-slate-200 dark:divide-white/10">
              {[
                ['Account', account.provider || account.label],
                account.title ? ['Account title', account.title] : null,
                ['Number', account.number, true],
                ['Amount', formatPrice(plan.price), true],
              ]
                .filter(Boolean)
                .map(([label, value, copyable]) => (
                  <div key={label} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</span>
                    <span className="flex items-center gap-2 min-w-0">
                      <span className={`text-sm font-bold text-slate-900 dark:text-white truncate ${label === 'Number' ? 'font-mono' : ''}`}>{value}</span>
                      {copyable && (
                        <button
                          type="button"
                          onClick={() => copy(label === 'Amount' ? String(plan.price) : value, label)}
                          aria-label={`Copy ${label.toLowerCase()}`}
                          className="p-1.5 rounded-md text-slate-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-white/10 transition-colors"
                        >
                          {copied === label ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                        </button>
                      )}
                    </span>
                  </div>
                ))}
            </div>
          )}
        </li>

        <li>
          <label htmlFor="payment-reference" className="block text-sm font-bold text-slate-900 dark:text-white mb-2">
            2. Enter the transaction ID from your receipt
          </label>
          <input
            id="payment-reference"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="e.g. 0123456789"
            maxLength={100}
            required
            autoComplete="off"
            className={`${inputClass} font-mono`}
          />
        </li>

        <li>
          <span className={labelClass}>Screenshot of the payment (optional)</span>
          {proof ? (
            <div className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-slate-200 dark:border-white/10">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">{proof.name}</span>
              <button type="button" onClick={() => setProof(null)} aria-label="Remove screenshot" className="p-1 rounded-md text-slate-400 hover:text-rose-600">
                <X size={16} />
              </button>
            </div>
          ) : (
            <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-dashed border-slate-300 dark:border-white/15 text-sm font-semibold text-slate-500 dark:text-slate-400 cursor-pointer hover:border-violet-400 hover:text-violet-600 transition-colors">
              <ImagePlus size={16} />
              Add screenshot
              <input type="file" accept="image/png,image/jpeg,image/webp,application/pdf" onChange={pickProof} className="sr-only" />
            </label>
          )}
        </li>
      </ol>

      <p className="mt-5 mb-5 text-xs font-medium leading-relaxed text-slate-500 dark:text-slate-400">
        We check every payment by hand. Your plan switches on as soon as it is confirmed, and you get a notification.
      </p>

      <div className={modalActions}>
        <button type="button" onClick={onBack} disabled={busy} className={`${secondaryButton} sm:flex-1`}>
          <ArrowLeft size={16} />
          Back
        </button>
        <button type="submit" disabled={busy || !reference.trim()} className={`${upgradeButton} sm:flex-1`}>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
          {busy ? 'Sending…' : 'I have paid'}
        </button>
      </div>
    </form>
  );
}
