import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  FileText,
  FolderKanban,
  Link2,
  Lock,
  Mail,
  MessageSquare,
  Moon,
  PlayCircle,
  ShieldCheck,
  Sun,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { useTheme } from '../context/ThemeContext';
import { useReveal } from '../hooks/useReveal';
import PricingPlans from '../components/marketing/PricingPlans';
import SiteFooter from '../components/marketing/SiteFooter';

/** A real screenshot of the app, light or dark to match the page. */
function Screenshot({ name, alt, eager = false }) {
  return (
    <>
      <img
        src={`/screenshots/light-${name}.webp`}
        alt={alt}
        width="1440"
        height="900"
        loading={eager ? 'eager' : 'lazy'}
        fetchPriority={eager ? 'high' : undefined}
        className="block w-full h-auto dark:hidden"
      />
      <img
        src={`/screenshots/dark-${name}.webp`}
        alt={alt}
        width="1440"
        height="900"
        loading="lazy"
        className="hidden w-full h-auto dark:block"
      />
    </>
  );
}

/** Browser chrome around a screenshot. */
function BrowserFrame({ url, children, className = '' }) {
  return (
    <div className={`rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-[#121214] shadow-[0_40px_100px_-30px_rgba(76,29,149,0.35)] dark:shadow-[0_40px_100px_-30px_rgba(0,0,0,0.9)] overflow-hidden ${className}`}>
      <div className="h-9 flex items-center gap-3 px-4 border-b border-slate-100 dark:border-white/5 bg-slate-50 dark:bg-[#18181B]">
        <div className="flex gap-1.5" aria-hidden="true">
          <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F57]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#FEBC2E]" />
          <span className="w-2.5 h-2.5 rounded-full bg-[#28C840]" />
        </div>
        <div className="mx-auto flex items-center gap-1.5 px-3 py-0.5 rounded-md bg-white dark:bg-black/40 border border-slate-200 dark:border-white/10 text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
          <Lock size={10} className="text-emerald-500 flex-shrink-0" aria-hidden="true" /> {url}
        </div>
        <span className="w-[42px]" aria-hidden="true" />
      </div>
      {children}
    </div>
  );
}

const FEATURES = [
  { icon: Link2, title: 'Shareable client portal', text: 'Each project gets a private link. No logins and no apps for your client to install.' },
  { icon: MessageSquare, title: 'Approvals and feedback', text: 'Clients approve work or request changes from the link, and you are notified straight away.' },
  { icon: FileText, title: 'Invoices and PDFs', text: 'Tax, discounts, six currencies and a clean PDF. Mark invoices paid in one click.' },
  { icon: Mail, title: 'Email and reminders', text: 'Send invoices by email. Klient reminds clients politely when a payment is overdue.' },
  { icon: FolderKanban, title: 'Projects and Kanban', text: 'Deadlines, progress and a drag-and-drop board for every project.' },
  { icon: Bell, title: 'Nothing slips', text: 'Notifications, quick search (Ctrl K) and a dashboard that shows what needs you today.' },
];

/** A small "live" card from the app, floating beside the hero on wide screens. */
function FloatingCard({ icon: Icon, tone, title, text, className = '', delay = '0s' }) {
  return (
    <div
      className={`absolute hidden xl:flex items-center gap-3 pl-3 pr-4 py-3 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/90 dark:bg-[#18181B]/90 backdrop-blur-xl shadow-[0_20px_50px_-20px_rgba(76,29,149,0.35)] animate-float motion-reduce:animate-none ${className}`}
      style={{ animationDelay: delay }}
      aria-hidden="true"
    >
      <span className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${tone}`}>
        <Icon size={17} />
      </span>
      <span className="text-left">
        <span className="block text-[13px] font-bold text-slate-900 dark:text-white whitespace-nowrap">{title}</span>
        <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap">{text}</span>
      </span>
    </div>
  );
}

const TRUST = [
  { icon: Link2, label: 'Clients need no account' },
  { icon: Wallet, label: 'PKR, USD and 4 more currencies' },
  { icon: ShieldCheck, label: 'Secure checkout by Safepay' },
];

const eyebrow = 'text-sm font-bold uppercase tracking-widest text-violet-600 dark:text-violet-400 mb-3';
const muted = 'text-slate-500 dark:text-slate-400';

export default function Home() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const { user, loginDemo } = useAuth();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const [demoLoading, setDemoLoading] = useState(false);

  useReveal();

  useEffect(() => {
    document.title = 'Klient · Your clients, in the loop';
  }, []);

  // Links like /#pricing from other pages.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
  }, [hash]);

  const openDemo = async () => {
    if (user) return navigate('/dashboard');
    setDemoLoading(true);
    try {
      await loginDemo();
      navigate('/dashboard');
    } catch {
      toast.error('The demo is not available right now. Please create a free account instead.');
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen font-sans overflow-x-hidden bg-[#FAFAFA] dark:bg-[#09090B] text-slate-900 dark:text-white selection:bg-violet-500/30">
      {/* Background */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,#ffffff12_1px,transparent_1px),linear-gradient(to_bottom,#ffffff12_1px,transparent_1px)] [background-size:96px_96px]"
          style={{
            maskImage: 'radial-gradient(ellipse 70% 55% at 50% 0%, black 20%, transparent 80%)',
            WebkitMaskImage: 'radial-gradient(ellipse 70% 55% at 50% 0%, black 20%, transparent 80%)',
          }}
        />
        <div className="absolute -top-48 left-1/2 -translate-x-1/2 w-[1200px] h-[640px] rounded-full blur-[150px] bg-violet-400/25 dark:bg-violet-600/25" />
        <div className="absolute top-[35%] -right-40 w-[600px] h-[600px] rounded-full blur-[140px] bg-indigo-400/10 dark:bg-indigo-500/10" />
      </div>

      {/* Nav */}
      <header className="fixed top-0 inset-x-0 z-50 h-16 border-b border-slate-200 dark:border-white/10 bg-white/70 dark:bg-[#09090B]/70 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5" aria-label="Klient home">
            <img src="/logo.svg" alt="" className="w-8 h-8 rounded-lg" />
            <span className="text-base font-bold tracking-tight">Klient</span>
          </Link>

          <nav className="hidden md:flex items-center gap-8" aria-label="Main">
            {[
              ['How it works', '#howitworks'],
              ['Features', '#features'],
              ['Pricing', '#pricing'],
            ].map(([label, href]) => (
              <a key={label} href={href} className={`text-sm font-semibold hover:text-slate-900 dark:hover:text-white transition-colors ${muted}`}>
                {label}
              </a>
            ))}
            <Link to="/about" className={`text-sm font-semibold hover:text-slate-900 dark:hover:text-white transition-colors ${muted}`}>
              About
            </Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 transition-colors"
            >
              {isDark ? <Sun size={16} /> : <Moon size={16} />}
            </button>
            {user ? (
              <Link to="/dashboard" className="px-4 py-2 text-sm font-bold rounded-lg btn-brand transition-colors">
                Open app
              </Link>
            ) : (
              <>
                <Link to="/login" className={`hidden sm:block px-2 text-sm font-semibold hover:text-slate-900 dark:hover:text-white transition-colors ${muted}`}>
                  Sign in
                </Link>
                <Link to="/register" className="px-4 py-2 text-sm font-bold rounded-lg btn-brand transition-colors">
                  Get started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="relative pt-28 lg:pt-32 px-4 sm:px-6">
          <div className="relative max-w-6xl mx-auto">
            <FloatingCard
              icon={CheckCircle2}
              tone="bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400"
              title="Invoice INV-0042 paid"
              text="Rs 45,000 · just now"
              className="left-0 top-52 -rotate-2"
            />
            <FloatingCard
              icon={MessageSquare}
              tone="bg-violet-50 text-violet-600 dark:bg-violet-500/15 dark:text-violet-400"
              title="Sarah approved the design"
              text="Brightleaf website · 2 min ago"
              className="right-0 top-48 rotate-2"
              delay="1.5s"
            />
            <FloatingCard
              icon={Bell}
              tone="bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400"
              title="Reminder sent"
              text="Overdue invoice · Omar S."
              className="right-12 top-[21rem] -rotate-1"
              delay="3s"
            />
            <FloatingCard
              icon={FolderKanban}
              tone="bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400"
              title="3 tasks due today"
              text="Pulse Fitness launch"
              className="left-14 top-[22rem] rotate-1"
              delay="4.5s"
            />
          <div className="max-w-4xl mx-auto text-center">
            <div data-reveal className="inline-flex items-center gap-2 px-3 py-1.5 mb-6 rounded-full border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 backdrop-blur-md text-[13px] font-semibold text-slate-600 dark:text-slate-300 shadow-sm">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              The client portal for freelancers
            </div>

            <h1 data-reveal style={{ '--reveal-delay': '80ms' }} className="text-[2.6rem] leading-[1.05] sm:text-6xl lg:text-7xl font-extrabold tracking-[-0.04em] mb-6">
              Your clients,{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-600 via-indigo-500 to-violet-500 dark:from-violet-400 dark:via-indigo-300 dark:to-violet-400">
                in the loop.
              </span>
            </h1>

            <p data-reveal style={{ '--reveal-delay': '160ms' }} className={`text-lg sm:text-xl leading-relaxed max-w-2xl mx-auto mb-9 font-medium ${muted}`}>
              Projects, tasks, files and invoices in one place, and one link your client can open without an account. Less
              chasing, more getting paid.
            </p>

            <div data-reveal style={{ '--reveal-delay': '240ms' }} className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to="/register"
                className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.25),0_10px_30px_-8px_rgba(124,58,237,0.6)] transition-all hover:-translate-y-0.5"
              >
                Start free <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
              </Link>
              <button
                type="button"
                onClick={openDemo}
                disabled={demoLoading}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl text-sm font-bold border border-slate-200 dark:border-white/10 bg-white/80 dark:bg-white/5 hover:bg-white dark:hover:bg-white/10 backdrop-blur-md shadow-sm transition-all disabled:opacity-60"
              >
                <PlayCircle size={16} className="text-violet-600 dark:text-violet-400" />
                {demoLoading ? 'Opening the demo…' : 'Try the live demo'}
              </button>
            </div>
            <ul data-reveal style={{ '--reveal-delay': '300ms' }} className="mt-7 flex flex-wrap items-center justify-center gap-2">
              {TRUST.map(({ icon: Icon, label }) => (
                <li key={label} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-white/5 backdrop-blur-md text-xs font-semibold text-slate-600 dark:text-slate-300">
                  <Icon size={13} className="text-violet-600 dark:text-violet-400" aria-hidden="true" /> {label}
                </li>
              ))}
            </ul>
            <p data-reveal style={{ '--reveal-delay': '340ms' }} className="mt-3 text-xs font-semibold text-slate-400 dark:text-slate-500">
              Free plan forever · No credit card · The demo needs no sign-up
            </p>
          </div>
          </div>

          <div data-reveal style={{ '--reveal-delay': '380ms' }} className="relative max-w-6xl mx-auto mt-12 lg:mt-14 [perspective:2000px]">
            <div className="absolute -inset-x-10 -top-10 bottom-1/3 rounded-[3rem] bg-gradient-to-b from-violet-500/20 via-indigo-500/10 to-transparent blur-3xl pointer-events-none" aria-hidden="true" />
            <BrowserFrame url="klient-app.vercel.app/dashboard" className="relative lg:[transform:rotateX(6deg)] origin-top transition-transform duration-700 hover:[transform:rotateX(0deg)]">
              <Screenshot name="dashboard" alt="The Klient dashboard: revenue, active projects, overdue invoices and recent activity" eager />
            </BrowserFrame>
          </div>
        </section>

        {/* Highlights */}
        <section className="mt-20 border-y border-slate-200 dark:border-white/10 bg-white/60 dark:bg-black/40 backdrop-blur-md overflow-hidden" aria-label="Highlights">
          <div className="flex w-max animate-[marquee_30s_linear_infinite] py-5 motion-reduce:animate-none">
            {[0, 1].map((copy) => (
              <div key={copy} aria-hidden={copy === 1} className="flex items-center gap-12 px-6 text-sm font-bold text-slate-600 dark:text-slate-400">
                {['No sign-up for clients', 'Invoice PDFs', 'Email invoices', 'Overdue reminders', 'Client approvals', 'Kanban tasks', 'Six currencies', 'Dark mode', 'Branded invoices'].map((item) => (
                  <span key={item} className="flex items-center gap-2 whitespace-nowrap">
                    <CheckCircle2 size={16} className="text-violet-500" aria-hidden="true" /> {item}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="howitworks" className="py-20 lg:py-28 px-4 sm:px-6 border-y border-slate-200 dark:border-white/10 bg-white/50 dark:bg-black/30 backdrop-blur-md scroll-mt-16">
          <div className="max-w-6xl mx-auto">
            <div data-reveal className="text-center max-w-2xl mx-auto mb-14">
              <p className={eyebrow}>How it works</p>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">From new client to paid invoice</h2>
            </div>
            <div className="grid md:grid-cols-3 gap-6">
              {[
                ['01', 'Add the client and project', 'A name, a deadline and a few tasks. It takes under a minute.'],
                ['02', 'Share one link', 'Your client follows progress, downloads files and approves the work.'],
                ['03', 'Invoice and get paid', 'Send a PDF invoice. Klient reminds them if the payment is late.'],
              ].map(([num, title, text], i) => (
                <div key={num} data-reveal style={{ '--reveal-delay': `${i * 120}ms` }}>
                  <div className="relative h-full rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121214]/80 p-8 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:-translate-y-1.5 hover:shadow-xl transition-all duration-300">
                    <span className="absolute top-6 right-7 text-7xl font-black text-slate-100 dark:text-white/[0.04] select-none" aria-hidden="true">
                      {num}
                    </span>
                    <div className="relative w-12 h-12 rounded-2xl flex items-center justify-center mb-6 bg-gradient-to-br from-violet-500 to-indigo-600 text-white font-bold shadow-lg shadow-violet-500/30">
                      {num}
                    </div>
                    <h3 className="relative text-xl font-bold tracking-tight mb-2">{title}</h3>
                    <p className={`relative text-sm leading-relaxed font-medium ${muted}`}>{text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="py-20 lg:py-28 px-4 sm:px-6 scroll-mt-16">
          <div className="max-w-6xl mx-auto">
            <div data-reveal className="text-center max-w-2xl mx-auto mb-14">
              <p className={eyebrow}>Features</p>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight mb-4">Everything client work needs</h2>
              <p className={`text-lg font-medium ${muted}`}>Simple enough to start today. Complete enough to run your business on.</p>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {FEATURES.map((f, i) => (
                <div key={f.title} data-reveal style={{ '--reveal-delay': `${(i % 3) * 100}ms` }}>
                  <div className="group h-full rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#121214]/80 p-7 hover:border-violet-300 dark:hover:border-violet-500/40 hover:shadow-xl transition-all duration-300">
                    <div className="w-11 h-11 rounded-xl flex items-center justify-center mb-5 bg-violet-50 dark:bg-violet-500/10 border border-violet-100 dark:border-violet-500/20 group-hover:scale-110 transition-transform">
                      <f.icon size={20} className="text-violet-600 dark:text-violet-400" aria-hidden="true" />
                    </div>
                    <h3 className="text-lg font-bold tracking-tight mb-2">{f.title}</h3>
                    <p className={`text-sm leading-relaxed font-medium ${muted}`}>{f.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Pricing */}
        <section id="pricing" className="py-20 lg:py-28 px-4 sm:px-6 border-t border-slate-200 dark:border-white/10 bg-white/50 dark:bg-black/30 backdrop-blur-md scroll-mt-16">
          <div className="max-w-6xl mx-auto">
            <div data-reveal className="text-center max-w-2xl mx-auto mb-16">
              <p className={eyebrow}>Pricing</p>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight mb-4">Start free. Upgrade when you grow.</h2>
              <p className={`text-lg font-medium ${muted}`}>Simple monthly pricing in USD. Cancel any time.</p>
            </div>

            <PricingPlans />

            <div data-reveal className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 text-sm font-semibold">
              <span className={muted}>Not ready to sign up?</span>
              <button type="button" onClick={openDemo} disabled={demoLoading} className="inline-flex items-center gap-1.5 text-violet-600 dark:text-violet-400 hover:underline disabled:opacity-60">
                {demoLoading ? 'Opening the demo…' : 'Explore the demo workspace'} <ArrowRight size={14} />
              </button>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700">·</span>
              <Link to="/pricing" className="inline-flex items-center gap-1.5 text-violet-600 dark:text-violet-400 hover:underline">
                Compare plans and FAQ <ArrowRight size={14} />
              </Link>
            </div>
          </div>
        </section>

        {/* Final call to action */}
        <section className="py-20 lg:py-28 px-4 sm:px-6">
          <div data-reveal className="max-w-4xl mx-auto relative overflow-hidden rounded-[2.5rem] p-10 sm:p-16 text-center bg-gradient-to-br from-violet-600 via-indigo-600 to-violet-700 text-white shadow-[0_40px_100px_-30px_rgba(76,29,149,0.7)]">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.18),transparent_55%)]" aria-hidden="true" />
            <div className="relative">
              <h2 className="text-3xl sm:text-5xl font-extrabold tracking-tight mb-4">Keep every client in the loop</h2>
              <p className="text-lg font-medium text-violet-100 max-w-lg mx-auto mb-9">
                Set up your first project in under a minute. Free forever for a small client list.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link to="/register" className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-sm font-bold bg-white text-violet-700 hover:bg-violet-50 shadow-xl transition-all hover:-translate-y-0.5">
                  Create your free account <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </Link>
                <button type="button" onClick={openDemo} disabled={demoLoading} className="w-full sm:w-auto px-8 py-4 rounded-xl text-sm font-bold border border-white/30 hover:bg-white/10 transition-colors disabled:opacity-60">
                  {demoLoading ? 'Opening…' : 'Open the live demo'}
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
