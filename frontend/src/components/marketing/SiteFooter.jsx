import { Link } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { REPO_URL } from '../../utils/site';

const columns = [
  {
    title: 'Product',
    links: [
      ['Features', '/#features'],
      ['How it works', '/#howitworks'],
      ['Pricing', '/pricing'],
      ['Live demo', '/#pricing'],
    ],
  },
  {
    title: 'Company',
    links: [
      ['About', '/about'],
      ['Contact', '/contact'],
      ['Security', '/security'],
    ],
  },
  {
    title: 'Legal',
    links: [
      ['Privacy policy', '/privacy'],
      ['Terms of service', '/terms'],
      ['Refund policy', '/refunds'],
    ],
  },
  {
    title: 'Developers',
    links: [
      ['Source code', REPO_URL],
      ['API', `${REPO_URL}/tree/main/backend`],
    ],
  },
];

const linkClass = 'text-sm font-medium text-slate-500 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors';

function FooterLink({ label, href }) {
  if (href.startsWith('http')) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={linkClass}>
        {label}
      </a>
    );
  }
  // Same-page anchors on the landing page.
  if (href.startsWith('/#') && window.location.pathname === '/') {
    return (
      <a href={href.slice(1)} className={linkClass}>
        {label}
      </a>
    );
  }
  return (
    <Link to={href} className={linkClass}>
      {label}
    </Link>
  );
}

export default function SiteFooter() {
  return (
    <footer className="relative z-10 border-t border-slate-200 dark:border-white/10 bg-white dark:bg-[#09090B] pt-14 lg:pt-20 pb-10 px-4 sm:px-6 overflow-hidden">
      <div className="absolute -bottom-6 lg:-bottom-16 left-1/2 -translate-x-1/2 w-full text-center pointer-events-none select-none" aria-hidden="true">
        <span className="text-[22vw] lg:text-[260px] leading-none font-black tracking-tighter text-slate-900/[0.035] dark:text-white/[0.035]">
          KLIENT
        </span>
      </div>

      <div className="max-w-6xl mx-auto relative z-10">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-x-8 gap-y-10 mb-14">
          <div className="col-span-2">
            <Link to="/" className="inline-flex items-center gap-2 mb-4">
              <img src="/logo.svg" alt="" className="w-7 h-7 rounded-md" />
              <span className="text-lg font-bold text-slate-900 dark:text-white">Klient</span>
            </Link>
            <p className="text-sm leading-relaxed max-w-xs font-medium text-slate-500 dark:text-slate-400">
              The client portal for freelancers: projects, tasks, files and invoices your clients can open with one link.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 text-xs font-semibold text-slate-500 dark:text-slate-400">
              <Lock size={12} className="text-emerald-500" aria-hidden="true" />
              Payments secured by Stripe
            </div>
          </div>

          {columns.map((col) => (
            <nav key={col.title} aria-label={col.title}>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white mb-4">{col.title}</h2>
              <ul className="space-y-3">
                {col.links.map(([label, href]) => (
                  <li key={label}>
                    <FooterLink label={label} href={href} />
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="pt-8 border-t border-slate-200 dark:border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs font-medium text-slate-400 dark:text-slate-500">
            © {new Date().getFullYear()} Klient. All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Link to="/privacy" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors">Privacy</Link>
            <Link to="/terms" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors">Terms</Link>
            <Link to="/security" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors">Security</Link>
            <a href={REPO_URL} target="_blank" rel="noreferrer" className="hover:text-violet-600 dark:hover:text-violet-400 transition-colors">GitHub</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
