import { Check, Minus } from 'lucide-react';
import MarketingShell from '../components/marketing/MarketingShell';
import PricingPlans from '../components/marketing/PricingPlans';
import { useReveal } from '../hooks/useReveal';
import { formatPrice, planById } from '../utils/plans';

const ROWS = [
  ['Clients and projects', 'Unlimited', 'Unlimited'],
  ['Tasks, Kanban board and files', true, true],
  ['Invoices with tax, discounts and PDF', true, true],
  ['Six currencies', true, true],
  ['Client share pages with approvals', true, true],
  ['Email invoices to clients', true, true],
  ['Automatic overdue reminders', true, true],
  ['Share pages without Klient branding', true, true],
  ['Your business name and colour on invoices', false, true],
  ['Your brand on client share pages', false, true],
  ['Payment details on every invoice', false, true],
  ['Priority email support', false, true],
];

const FAQ = [
  ['How does the free trial work?', 'Every new account gets 30 days with every feature, including Business branding. No card is needed. Pay for a plan any time during the trial; the paid month starts when the trial ends, so you lose no trial days.'],
  ['What happens when the trial ends?', 'If you have not chosen a plan, your account becomes read-only. Nothing is deleted: you can still open your projects, invoices and files, and your client links keep working. Pay for a plan and everything switches back on.'],
  ['How do payments work?', `Pro is ${formatPrice(planById('pro').price)} and Business is ${formatPrice(planById('business').price)} a month. Right now you pay by Easypaisa or NayaPay: send the payment, enter the transaction ID, and your plan switches on as soon as we confirm it. There are no automatic charges. Card payments are coming soon.`],
  ['Can I pay from outside Pakistan?', 'Not yet. Plans are paid in PKR through Easypaisa and NayaPay, so you need a Pakistani wallet for now. Card payments are planned. Your own invoices to clients can still be in any of six currencies.'],
  ['Can I cancel any time?', 'Yes. Nothing renews by itself: if you do not pay for the next month, you keep your plan until the month you paid for ends (plus a few days of grace), then the account becomes read-only until you pay again. We remind you a few days before.'],
  ['Do my clients need an account?', 'No. Clients open the project link in any browser. They can follow progress, download files and approve the work without signing up.'],
  ['Do you offer refunds?', 'If something went wrong, contact us within 14 days of a payment and we will make it right. See the refund policy for details.'],
];

function Cell({ value }) {
  if (value === true) return <Check size={18} strokeWidth={3} className="mx-auto text-violet-600 dark:text-violet-400" aria-label="Included" />;
  if (value === false) return <Minus size={18} className="mx-auto text-slate-300 dark:text-slate-600" aria-label="Not included" />;
  return <span className="font-bold">{value}</span>;
}

export default function Pricing() {
  useReveal();

  return (
    <MarketingShell title="Pricing">
      <section className="px-4 sm:px-6 pt-20 pb-16">
        <div data-reveal className="text-center max-w-2xl mx-auto mb-16">
          <p className="text-sm font-bold uppercase tracking-widest text-violet-600 dark:text-violet-400 mb-3">Pricing</p>
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight mb-4">Simple, honest pricing</h1>
          <p className="text-lg font-medium text-slate-500 dark:text-slate-400">
            Try every feature free for 30 days, no card needed. Then pick Pro for your client work, or Business when clients should see your brand.
          </p>
        </div>
        <PricingPlans />
      </section>

      <section className="px-4 sm:px-6 py-16">
        <div data-reveal className="max-w-4xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-center mb-8">Compare plans</h2>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121214]">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03]">
                  <th scope="col" className="text-left font-bold px-5 py-4">Feature</th>
                  <th scope="col" className="w-32 font-bold px-5 py-4 text-violet-600 dark:text-violet-400">Pro</th>
                  <th scope="col" className="w-32 font-bold px-5 py-4 text-amber-600 dark:text-amber-400">Business</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {ROWS.map(([label, pro, business]) => (
                  <tr key={label}>
                    <th scope="row" className="text-left font-medium text-slate-700 dark:text-slate-300 px-5 py-3.5">{label}</th>
                    <td className="text-center px-5 py-3.5"><Cell value={pro} /></td>
                    <td className="text-center px-5 py-3.5"><Cell value={business} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="px-4 sm:px-6 py-16 pb-24">
        <div className="max-w-3xl mx-auto">
          <h2 data-reveal className="text-2xl sm:text-3xl font-extrabold tracking-tight text-center mb-8">Questions</h2>
          <div className="space-y-3">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121214] px-6 py-5 open:shadow-lg transition-shadow">
                <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-bold">
                  {q}
                  <span className="w-6 h-6 flex-shrink-0 rounded-full bg-slate-100 dark:bg-white/10 flex items-center justify-center text-slate-500 group-open:rotate-45 transition-transform" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed font-medium text-slate-500 dark:text-slate-400">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}
