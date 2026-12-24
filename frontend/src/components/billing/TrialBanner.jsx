import { Clock, Lock, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import { formatDate } from '../../utils/date';
import { requestUpgrade } from '../../utils/errors';

/**
 * A line above every app page: how much of the free trial is left, or, once
 * it has ended without a plan, that the account is read-only until one is
 * paid for. Hidden on paid plans, the demo and the owner's account.
 */
export default function TrialBanner() {
  const { user } = useAuth();
  if (!user || (!user.on_trial && !user.is_locked)) return null;

  const ends = user.trial_ends_at ? new Date(user.trial_ends_at) : null;
  const daysLeft = ends ? Math.max(0, Math.ceil((ends - new Date()) / 86400000)) : 0;
  const locked = user.is_locked;

  return (
    <div
      className={`mb-6 flex flex-col sm:flex-row sm:items-center gap-3 p-4 rounded-2xl border ${
        locked
          ? 'bg-rose-50 border-rose-200 text-rose-900 dark:bg-rose-500/10 dark:border-rose-500/20 dark:text-rose-200'
          : 'bg-violet-50 border-violet-200 text-violet-900 dark:bg-violet-500/10 dark:border-violet-500/20 dark:text-violet-200'
      }`}
    >
      <div className="flex items-start gap-3 flex-1">
        {locked ? <Lock size={18} className="mt-0.5 flex-shrink-0" aria-hidden="true" /> : <Clock size={18} className="mt-0.5 flex-shrink-0" aria-hidden="true" />}
        <p className="text-sm font-medium leading-relaxed">
          {locked
            ? 'Your 30-day free trial has ended. Your data is safe and you can still open it, but saving changes needs a plan.'
            : `Free trial: ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left${ends ? ` (until ${formatDate(ends)})` : ''}. Every feature is on. Choose a plan any time to keep going after it.`}
        </p>
      </div>
      <button
        type="button"
        onClick={() => requestUpgrade({ plan: 'pro' })}
        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg text-sm font-bold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 transition-all flex-shrink-0"
      >
        <Sparkles size={14} aria-hidden="true" /> Choose a plan
      </button>
    </div>
  );
}
