import MarketingShell from '../components/marketing/MarketingShell';
import { PAGES } from '../content/pages';
import { POLICY_UPDATED } from '../utils/site';
import NotFound from './NotFound';

/** Privacy, terms, refunds, security and about: one layout, text from content/pages. */
export default function InfoPage({ page }) {
  const content = PAGES[page];
  if (!content) return <NotFound />;

  return (
    <MarketingShell title={content.title}>
      <article className="max-w-3xl mx-auto px-4 sm:px-6 pt-20 pb-24">
        <header className="mb-10 pb-10 border-b border-slate-200 dark:border-white/10 animate-fade-in">
          {page !== 'about' && (
            <p className="text-sm font-bold uppercase tracking-widest text-violet-600 dark:text-violet-400 mb-3">
              Last updated {POLICY_UPDATED}
            </p>
          )}
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mb-5">{content.title}</h1>
          <p className="text-lg leading-relaxed font-medium text-slate-500 dark:text-slate-400">{content.intro}</p>
        </header>
        <div className="prose-legal">{content.body}</div>
      </article>
    </MarketingShell>
  );
}
