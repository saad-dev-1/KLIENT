import { Briefcase, Bug, LifeBuoy, Mail } from 'lucide-react';
import MarketingShell from '../components/marketing/MarketingShell';
import { useReveal } from '../hooks/useReveal';
import { CONTACT_EMAIL, ISSUES_URL } from '../utils/site';

export default function Contact() {
  useReveal();

  const mail = (subject) => (CONTACT_EMAIL ? `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}` : ISSUES_URL);

  const options = [
    { icon: LifeBuoy, title: 'Help with your account', text: 'Questions about using Klient, billing or your data.', cta: 'Get help', href: mail('Klient support') },
    { icon: Briefcase, title: 'Business and partnerships', text: 'Licensing, white-label, partnerships or acquiring Klient.', cta: 'Start a conversation', href: mail('Klient business enquiry') },
    { icon: Bug, title: 'Report a bug or idea', text: 'Something broken, or a feature you would love to see.', cta: 'Open an issue', href: ISSUES_URL },
  ];

  return (
    <MarketingShell title="Contact">
      <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-20 pb-24">
        <div data-reveal className="text-center max-w-2xl mx-auto mb-14">
          <p className="text-sm font-bold uppercase tracking-widest text-violet-600 dark:text-violet-400 mb-3">Contact</p>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mb-4">We are happy to help</h1>
          <p className="text-lg font-medium text-slate-500 dark:text-slate-400">Pick what fits best. We usually reply within one business day.</p>
        </div>

        <div className="grid md:grid-cols-3 gap-5">
          {options.map((o, i) => (
            <div key={o.title} data-reveal style={{ '--reveal-delay': `${i * 100}ms` }}>
              <div className="h-full flex flex-col rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121214] p-7 hover:shadow-xl hover:border-violet-300 dark:hover:border-violet-500/40 transition-all">
                <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-5 bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-lg shadow-violet-500/30">
                  <o.icon size={20} aria-hidden="true" />
                </div>
                <h2 className="text-lg font-bold mb-2">{o.title}</h2>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-6 flex-1">{o.text}</p>
                <a href={o.href} target={o.href.startsWith('http') ? '_blank' : undefined} rel="noreferrer" className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-slate-900 text-white hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200 transition-colors">
                  {o.cta}
                </a>
              </div>
            </div>
          ))}
        </div>

        {CONTACT_EMAIL && (
          <p data-reveal className="mt-12 text-center text-sm font-medium text-slate-500 dark:text-slate-400">
            <Mail size={14} className="inline mr-1.5 -mt-0.5" aria-hidden="true" />
            Or email us directly at{' '}
            <a href={`mailto:${CONTACT_EMAIL}`} className="font-bold text-violet-600 dark:text-violet-400 hover:underline">{CONTACT_EMAIL}</a>
          </p>
        )}
      </section>
    </MarketingShell>
  );
}
