import { Link } from 'react-router-dom';
import { Check, Minus, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/useAuth';
import { PAID_PLANS, formatPrice, isUpgrade } from '../../utils/plans';

/** The plan cards, shared by the landing page and /pricing. */
export default function PricingPlans() {
  const { user } = useAuth();

  const ctaFor = (plan) => {
    if (user) return isUpgrade(user.plan, plan.id) ? `/settings?upgrade=${plan.id}` : '/dashboard';
    return plan.price ? `/register?plan=${plan.id}` : '/register';
  };

  const labelFor = (plan) => {
    if (!user) return plan.cta;
    if (user.plan === plan.id) return 'Your current plan';
    return isUpgrade(user.plan, plan.id) ? `Upgrade to ${plan.name}` : 'Open your workspace';
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-7 max-w-4xl mx-auto items-stretch">
      {PAID_PLANS.map((plan, i) => (
        <div key={plan.id} data-reveal style={{ '--reveal-delay': `${i * 120}ms` }} className="flex">
          <div
            className={`relative flex flex-col w-full rounded-[2rem] p-7 lg:p-9 backdrop-blur-md transition-all duration-300 hover:-translate-y-1 ${
              plan.highlight
                ? 'bg-white dark:bg-[#121214]/90 border-2 border-violet-500 shadow-[0_24px_60px_-18px_rgba(139,92,246,0.45)]'
                : 'bg-white dark:bg-[#121214]/60 border border-slate-200 dark:border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-xl'
            }`}
          >
            {plan.highlight && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-violet-600 to-indigo-500 text-white text-[11px] font-black uppercase tracking-widest shadow-lg whitespace-nowrap">
                <Sparkles size={12} aria-hidden="true" /> Most popular
              </div>
            )}

            <h3 className="text-lg font-bold">{plan.name}</h3>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1 mb-6">{plan.tagline}</p>

            <div className="flex items-baseline gap-1.5 mb-7">
              <span className="text-4xl lg:text-5xl font-extrabold tracking-tight">{formatPrice(plan.price)}</span>
              <span className="text-sm font-bold text-slate-500 dark:text-slate-400">
                / month
              </span>
            </div>
            <p className="-mt-5 mb-6 text-xs font-semibold text-slate-500 dark:text-slate-400">after a 30-day free trial · no card needed</p>

            <Link
              to={ctaFor(plan)}
              className={`w-full flex justify-center items-center gap-2 py-3.5 rounded-xl text-sm font-bold transition-all mb-8 ${
                plan.highlight
                  ? 'text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2),0_6px_20px_rgba(139,92,246,0.4)]'
                  : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-white/10 dark:hover:bg-white/20'
              }`}
            >
              {labelFor(plan)}
            </Link>

            <ul className="space-y-3.5 text-sm">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-3">
                  <span className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${plan.highlight ? 'bg-violet-100 dark:bg-violet-500/15' : 'bg-slate-100 dark:bg-white/10'}`}>
                    <Check size={12} strokeWidth={3} className={plan.highlight ? 'text-violet-600 dark:text-violet-400' : 'text-slate-600 dark:text-slate-300'} />
                  </span>
                  <span className="font-medium text-slate-700 dark:text-slate-300">{feature}</span>
                </li>
              ))}
              {plan.missing.map((feature) => (
                <li key={feature} className="flex items-start gap-3">
                  <span className="mt-0.5 w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0">
                    <Minus size={14} className="text-slate-300 dark:text-slate-600" />
                  </span>
                  <span className="font-medium text-slate-400 dark:text-slate-500">{feature}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
    </div>
  );
}
