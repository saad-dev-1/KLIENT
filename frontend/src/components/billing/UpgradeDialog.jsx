import { useEffect, useState } from 'react';
import { Check, Crown, Loader2, Lock, Sparkles } from 'lucide-react';
import Modal from '../ui/Modal';
import { modalActions, secondaryButton, upgradeButton } from '../ui/styles';
import { PLAN_HIGHLIGHTS, formatPrice, isUpgrade, nextPlan, planById } from '../../utils/plans';
import { useAuth } from '../../context/useAuth';
import { useBillingActions } from './useBillingActions';

// Features only the Business plan has: asking for one preselects Business.
const BUSINESS_FEATURES = ['custom_branding'];

/**
 * Opens whenever something asks for an upgrade: the API answering 402, or a
 * "klient:upgrade" event from a button. Mounted once, in AppLayout.
 */
export default function UpgradeDialog() {
  const { user } = useAuth();
  const [request, setRequest] = useState(null);
  const [plan, setPlan] = useState('pro');
  const { busy, upgrade } = useBillingActions();
  const current = user?.plan || 'free';

  useEffect(() => {
    const open = (e) => {
      const wanted = e.detail?.plan || (BUSINESS_FEATURES.includes(e.detail?.feature) ? 'business' : null);
      setPlan(wanted && isUpgrade(current, wanted) ? wanted : nextPlan(current) || 'business');
      setRequest({ message: e.detail?.message || '' });
    };
    window.addEventListener('klient:upgrade', open);
    return () => window.removeEventListener('klient:upgrade', open);
  }, [current]);

  const choices = ['pro', 'business'].filter((id) => isUpgrade(current, id));
  const chosen = planById(plan);

  return (
    <Modal
      isOpen={request !== null}
      onClose={() => !busy && setRequest(null)}
      title={`Upgrade to Klient ${chosen.name}`}
      description="Pick the plan that fits how you work. Change or cancel any time."
      icon={plan === 'business' ? Crown : Sparkles}
    >
      {request?.message && (
        <div className="flex items-start gap-3 p-3.5 mb-5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 dark:bg-amber-500/10 dark:border-amber-500/20 dark:text-amber-200">
          <Lock size={16} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
          <p className="text-sm font-medium leading-relaxed">{request.message}</p>
        </div>
      )}

      {choices.length > 1 && (
        <div role="radiogroup" aria-label="Plan" className="grid grid-cols-2 gap-2 p-1 mb-5 rounded-xl bg-slate-100 dark:bg-white/5">
          {choices.map((id) => {
            const p = planById(id);
            const active = id === plan;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setPlan(id)}
                className={`py-2.5 rounded-lg text-sm font-bold transition-all ${
                  active ? 'bg-white dark:bg-[#1c1c1f] text-slate-900 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-700'
                }`}
              >
                {p.name} <span className="font-semibold opacity-70">· {formatPrice(p.price)}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="flex items-baseline gap-1.5 mb-4">
        <span className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white">{formatPrice(chosen.price)}</span>
        <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">per month · cancel any time</span>
      </div>

      <ul className="space-y-2.5 mb-6">
        {(PLAN_HIGHLIGHTS[plan] || []).map((item) => (
          <li key={item} className="flex items-center gap-3 text-sm font-medium text-slate-700 dark:text-slate-300">
            <span className="w-5 h-5 rounded-full bg-violet-100 dark:bg-violet-500/15 flex items-center justify-center flex-shrink-0">
              <Check size={12} strokeWidth={3} className="text-violet-600 dark:text-violet-400" />
            </span>
            {item}
          </li>
        ))}
      </ul>

      <div className={modalActions}>
        <button type="button" onClick={() => setRequest(null)} disabled={!!busy} className={`${secondaryButton} sm:flex-1`}>
          Not now
        </button>
        <button type="button" onClick={() => upgrade(plan)} disabled={!!busy || !choices.length} className={`${upgradeButton} sm:flex-1`} autoFocus>
          {busy ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
          {busy ? 'Opening checkout…' : `Get ${chosen.name}`}
        </button>
      </div>
      <p className="mt-4 text-center text-xs font-medium text-slate-400 dark:text-slate-500">
        Secure checkout by Safepay. Klient never sees your card details.
      </p>
    </Modal>
  );
}
