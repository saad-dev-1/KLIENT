import { Sparkles, Crown } from 'lucide-react';
import { planById } from '../../utils/plans';

/** FREE / PRO / BUSINESS chip used in the sidebar and account menu. */
export default function PlanBadge({ plan, trial = false, locked = false, className = '' }) {
  const { id, name } = planById(plan);
  if (id === 'free') {
    const label = trial ? 'Free trial' : locked ? 'Trial ended' : name;
    return (
      <span className={`px-2 py-0.5 rounded-md bg-white dark:bg-white/10 text-slate-700 dark:text-slate-300 text-[10px] font-bold border border-slate-200 dark:border-white/10 ${className}`}>
        {label}
      </span>
    );
  }
  const Icon = id === 'business' ? Crown : Sparkles;
  const colours = id === 'business' ? 'from-amber-500 to-orange-600' : 'from-violet-600 to-indigo-600';
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gradient-to-r ${colours} text-white text-[10px] font-bold shadow-sm ${className}`}>
      <Icon size={10} aria-hidden="true" /> {name}
    </span>
  );
}
