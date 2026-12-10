import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CreditCard, Loader2, Sparkles, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { billingApi } from '../../api/billing';
import { useAuth } from '../../context/useAuth';
import { requestUpgrade } from '../../utils/errors';
import { formatDate } from '../../utils/date';
import { formatPrice, isPaidPlan, nextPlan, planById } from '../../utils/plans';
import { secondaryButton, upgradeButton } from '../ui/styles';
import { Skeleton } from '../ui/Skeleton';
import ConfirmModal from '../ui/ConfirmModal';
import { useBillingActions } from './useBillingActions';

function UsageBar({ label, used, limit }) {
  const unlimited = limit === null || limit === undefined;
  const percent = unlimited ? 100 : Math.min(100, Math.round((used / limit) * 100));
  const full = !unlimited && used >= limit;

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5 text-sm">
        <span className="font-semibold text-slate-700 dark:text-slate-300">{label}</span>
        <span className={`font-bold tabular-nums ${full ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`}>
          {unlimited ? `${used} · Unlimited` : `${used} of ${limit}`}
        </span>
      </div>
      <div
        className="h-2 rounded-full bg-slate-100 dark:bg-white/5 overflow-hidden"
        role="progressbar"
        aria-label={`${label} used`}
        aria-valuenow={used}
        aria-valuemin={0}
        aria-valuemax={unlimited ? used : limit}
      >
        <div
          className={`h-full rounded-full transition-all duration-700 ${
            unlimited ? 'bg-gradient-to-r from-violet-500/40 to-indigo-500/40' : full ? 'bg-amber-500' : 'bg-gradient-to-r from-violet-500 to-indigo-500'
          }`}
          style={{ width: `${unlimited ? 100 : Math.max(percent, 4)}%` }}
        />
      </div>
    </div>
  );
}

export default function BillingSection() {
  const { updateUser } = useAuth();
  const [billing, setBilling] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const { busy, cancel } = useBillingActions();
  const [confirmCancel, setConfirmCancel] = useState(false);

  const handleCancel = async () => {
    const res = await cancel();
    setConfirmCancel(false);
    if (res) load();
  };

  const load = useCallback(async () => {
    try {
      const data = await billingApi.get();
      setBilling(data);
      updateUser({ plan: data.plan });
    } catch {
      setBilling((current) => current ?? { failed: true });
    }
  }, [updateUser]);

  useEffect(() => {
    load();
  }, [load]);

  // Coming back from Safepay checkout. Safepay's webhook switches the plan on,
  // usually within a second or two, so look again shortly.
  useEffect(() => {
    // Chose a paid plan on the pricing page before signing up.
    const wanted = searchParams.get('upgrade');
    if (wanted === 'pro' || wanted === 'business') {
      setSearchParams({}, { replace: true });
      requestUpgrade({ plan: wanted });
      return;
    }
    const result = searchParams.get('billing');
    if (!result) return;
    if (result === 'success') {
      toast.success('Payment received. Your new plan is switching on.');
      const timer = setTimeout(load, 2500);
      setSearchParams({}, { replace: true });
      return () => clearTimeout(timer);
    }
    if (result === 'cancelled') toast('Checkout cancelled. You are still on Free.');
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams, load]);

  const isPro = isPaidPlan(billing?.plan);
  const plan = planById(billing?.plan);
  const upgradeTo = nextPlan(billing?.plan);

  return (
    <div className="relative overflow-hidden bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-6 sm:p-8 shadow-sm">
      {isPro && (
        <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-violet-500/10 blur-3xl pointer-events-none" aria-hidden="true" />
      )}
      <div className="relative flex items-start gap-4 mb-6 pb-6 border-b border-slate-100 dark:border-white/5">
        <div className="w-12 h-12 rounded-xl bg-violet-50 dark:bg-violet-500/10 border border-violet-100 dark:border-violet-500/20 flex items-center justify-center flex-shrink-0">
          <CreditCard size={20} className="text-violet-600 dark:text-violet-400" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">Plan &amp; billing</h3>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
            Your plan, what you have used, and your subscription.
          </p>
        </div>
      </div>

      {!billing ? (
        <div className="space-y-4" aria-busy="true" aria-label="Loading your plan">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
        </div>
      ) : billing.failed ? (
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          Your plan details could not be loaded. Refresh the page to try again.
        </p>
      ) : (
        <div className="relative space-y-6">
          <div
            className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 sm:p-5 rounded-xl border ${
              isPro
                ? 'bg-gradient-to-br from-violet-50 to-indigo-50 border-violet-200 dark:from-violet-500/10 dark:to-indigo-500/10 dark:border-violet-500/20'
                : 'bg-slate-50 border-slate-200 dark:bg-white/[0.03] dark:border-white/10'
            }`}
          >
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                  {isPro ? `Klient ${plan.name}` : 'Free plan'}
                </span>
                {isPro && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-[10px] font-bold uppercase tracking-wider">
                    <Sparkles size={10} aria-hidden="true" /> Active
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
                {billing.is_demo
                  ? 'The demo account has every feature switched on.'
                  : isPro
                    ? billing.status === 'canceled' && billing.renews_at
                      ? `Cancelled · your plan stays on until ${formatDate(billing.renews_at)}`
                      : billing.renews_at
                      ? `${formatPrice(plan.price)}/month · renews on ${formatDate(billing.renews_at)}`
                      : `${formatPrice(plan.price)}/month`
                    : `Upgrade from ${formatPrice(planById('pro').price)}/month to remove every limit.`}
              </p>
              {billing.status === 'past_due' && (
                <p className="text-sm font-semibold text-amber-600 dark:text-amber-400 mt-2">
                  Your last payment did not go through. Safepay will try again; check your card or wallet balance to keep your plan.
                </p>
              )}
            </div>

            {!billing.is_demo && (
              <div className="flex-shrink-0">
                <div className="flex flex-wrap gap-2">
                  {billing.can_cancel && (
                    <button type="button" onClick={() => setConfirmCancel(true)} disabled={!!busy} className={secondaryButton}>
                      <XCircle size={16} />
                      Cancel subscription
                    </button>
                  )}
                  {upgradeTo && (
                    <button type="button" onClick={() => requestUpgrade({ plan: upgradeTo })} disabled={!!busy} className={upgradeButton}>
                      <Sparkles size={16} />
                      Upgrade to {planById(upgradeTo).name}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4">
            <UsageBar label="Clients" {...billing.usage.clients} />
            <UsageBar label="Projects" {...billing.usage.projects} />
          </div>

          {!billing.payments_enabled && !isPro && (
            <p className="text-xs font-medium text-slate-400 dark:text-slate-500">
              Online payments are being set up. The upgrade button will open Safepay's secure checkout once they are live.
            </p>
          )}
        </div>
      )}
      <ConfirmModal
        isOpen={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        onConfirm={handleCancel}
        title={`Cancel Klient ${plan.name}?`}
        description={billing?.renews_at
          ? `You will not be charged again. Your plan stays on until ${formatDate(billing.renews_at)}, then your account moves to Free. Nothing is deleted.`
          : 'You will not be charged again and your account moves to Free. Nothing is deleted.'}
        confirmText="Cancel subscription"
        cancelText="Keep my plan"
        loading={busy === 'cancel'}
        variant="danger"
      />
    </div>
  );
}
