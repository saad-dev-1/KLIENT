import { useEffect, useState } from 'react';
import { Check, Loader2, Lock, Sparkles } from 'lucide-react';
import Modal from '../ui/Modal';
import { modalActions, secondaryButton, upgradeButton } from '../ui/styles';
import { PRO_HIGHLIGHTS, PRO_PRICE } from '../../utils/plans';
import { useBillingActions } from './useBillingActions';

/**
 * Opens whenever something asks for Pro: the API answering 402, or a
 * "klient:upgrade" event from a button. Mounted once, in AppLayout.
 */
export default function UpgradeDialog() {
  const [reason, setReason] = useState(null);
  const { busy, upgrade } = useBillingActions();

  useEffect(() => {
    const open = (e) => setReason(e.detail?.message || '');
    window.addEventListener('klient:upgrade', open);
    return () => window.removeEventListener('klient:upgrade', open);
  }, []);

  const isOpen = reason !== null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !busy && setReason(null)}
      title="Upgrade to Klient Pro"
      description="Everything you need to run client work without limits."
      icon={Sparkles}
    >
      {reason && (
        <div className="flex items-start gap-3 p-3.5 mb-5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 dark:bg-amber-500/10 dark:border-amber-500/20 dark:text-amber-200">
          <Lock size={16} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
          <p className="text-sm font-medium leading-relaxed">{reason}</p>
        </div>
      )}

      <div className="flex items-baseline gap-1.5 mb-4">
        <span className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">${PRO_PRICE}</span>
        <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">per month · cancel any time</span>
      </div>

      <ul className="space-y-2.5 mb-6">
        {PRO_HIGHLIGHTS.map((item) => (
          <li key={item} className="flex items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-300">
            <span className="w-5 h-5 rounded-full bg-violet-100 dark:bg-violet-500/15 flex items-center justify-center flex-shrink-0">
              <Check size={12} strokeWidth={3} className="text-violet-600 dark:text-violet-400" />
            </span>
            {item}
          </li>
        ))}
      </ul>

      <div className={modalActions}>
        <button type="button" onClick={() => setReason(null)} disabled={!!busy} className={`${secondaryButton} sm:flex-1`}>
          Not now
        </button>
        <button type="button" onClick={upgrade} disabled={!!busy} className={`${upgradeButton} sm:flex-1`} autoFocus>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
          {busy ? 'Opening checkout…' : 'Upgrade now'}
        </button>
      </div>
      <p className="mt-4 text-center text-xs font-medium text-slate-400 dark:text-slate-500">
        Secure payment by Stripe. Klient never sees your card details.
      </p>
    </Modal>
  );
}
