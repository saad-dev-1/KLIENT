import { Check, Minus } from 'lucide-react';
import MarketingShell from '../components/marketing/MarketingShell';
import PricingPlans from '../components/marketing/PricingPlans';
import { useReveal } from '../hooks/useReveal';
import { formatPrice, planById } from '../utils/plans';

const ROWS = [
  ['Clients', '3', 'Unlimited', 'Unlimited'],
  ['Projects', '3', 'Unlimited', 'Unlimited'],
  ['Tasks, Kanban board and files', true, true, true],
  ['Invoices with tax, discounts and PDF', true, true, true],
  ['Six currencies', true, true, true],
  ['Client share pages with approvals', true, true, true],
  ['Email invoices to clients', false, true, true],
  ['Automatic overdue reminders', false, true, true],
  ['Share pages without Klient branding', false, true, true],
  ['Your business name and colour on invoices', false, false, true],
  ['Your brand on client share pages', false, false, true],
  ['Payment details on every invoice', false, false, true],
  ['Priority email support', false, false, true],
];

const FAQ = [
  ['Is the Free plan really free?', 'Yes. Free has no time limit and needs no card. It suits freelancers with a few clients, and trying Klient with real work.'],
  ['How do payments work?', `Pro is ${formatPrice(planById('pro').price)} and Business is ${formatPrice(planById('business').price)} a month. Right now you pay by Easypaisa or NayaPay: send the payment, enter the transaction ID, and your plan switches on as soon as we confirm it. There are no automatic charges. Card payments are coming soon.`],
  ['Can I pay from outside Pakistan?', 'Not yet. Plans are paid in PKR through Easypaisa and NayaPay, so you need a Pakistani wallet for now. Card payments are planned. Your own invoices to clients can still be in any of six currencies.'],
  ['Can I cancel any time?', 'Yes. Nothing renews by itself: if you do not pay for the next month, you keep your plan until the month you paid for ends (plus a few days of grace), then move back to Free. We remind you a few days before.'],
  ['What happens to my data if I go back to Free?', 'Nothing is deleted. You can still open and edit everything; you just cannot add clients or projects past the Free limits.'],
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
            Start on Free. Move to Pro when Klient runs your client work, or Business when clients should see your brand.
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
                  <th scope="col" className="w-32 font-bold px-5 py-4">Free</th>
                  <th scope="col" className="w-32 font-bold px-5 py-4 text-violet-600 dark:text-violet-400">Pro</th>
                  <th scope="col" className="w-32 font-bold px-5 py-4 text-amber-600 dark:text-amber-400">Business</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                {ROWS.map(([label, free, pro, business]) => (
                  <tr key={label}>
                    <th scope="row" className="text-left font-medium text-slate-700 dark:text-slate-300 px-5 py-3.5">{label}</th>
                    <td className="text-center px-5 py-3.5"><Cell value={free} /></td>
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
