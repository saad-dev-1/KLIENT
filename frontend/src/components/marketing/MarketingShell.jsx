import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import MarketingNav from './MarketingNav';
import SiteFooter from './SiteFooter';

/** Layout for the public pages that are not the landing page. */
export default function MarketingShell({ title, children }) {
  const { pathname } = useLocation();

  useEffect(() => {
    document.title = title ? `${title} · Klient` : 'Klient';
    window.scrollTo(0, 0);
  }, [title, pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] dark:bg-[#09090B] text-slate-900 dark:text-white font-sans">
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[420px] bg-violet-500/10 dark:bg-violet-600/15 blur-[130px] rounded-full pointer-events-none" aria-hidden="true" />
      <MarketingNav />
      <main className="relative z-10 flex-1 pt-16">{children}</main>
      <SiteFooter />
    </div>
  );
}
