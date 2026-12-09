import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { useAuth } from '../context/useAuth';
import {
  FolderKanban,
  Link2,
  FileText,
  BarChart3,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Users,
  Shield,
  Sun,
  Moon,
  ChevronRight,
  MessageSquare,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

export default function Home() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';
  const { user, loginDemo } = useAuth();
  const navigate = useNavigate();
  const [demoLoading, setDemoLoading] = useState(false);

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
    <div className={`min-h-screen font-sans selection:bg-violet-500/30 overflow-x-hidden ${isDark ? 'bg-[#09090B] text-white' : 'bg-[#FAFAFA] text-slate-900'}`}>
      
      {/* ============ PREMIUM LAYERED BACKGROUND ============ */}
      <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden">
        <div className={`absolute inset-0 ${isDark ? 'bg-[#09090B]' : 'bg-[#FAFAFA]'}`} />

        <div
          className={`absolute inset-0 ${
            isDark
              ? 'bg-[radial-gradient(circle,#ffffff20_0.7px,transparent_0.7px)]'
              : 'bg-[radial-gradient(circle,#cbd5e1_0.7px,transparent_0.7px)]'
          } [background-size:24px_24px]`}
          style={{
            maskImage: 'radial-gradient(ellipse 90% 80% at 50% 0%, black 40%, transparent 100%)',
            WebkitMaskImage: 'radial-gradient(ellipse 90% 80% at 50% 0%, black 40%, transparent 100%)',
          }}
        />

        <div
          className={`absolute inset-0 ${
            isDark
              ? 'bg-[linear-gradient(to_right,#ffffff15_1px,transparent_1px),linear-gradient(to_bottom,#ffffff15_1px,transparent_1px)]'
              : 'bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)]'
          } [background-size:96px_96px]`}
          style={{
            maskImage: 'radial-gradient(ellipse 70% 60% at 50% 10%, black 20%, transparent 80%)',
            WebkitMaskImage: 'radial-gradient(ellipse 70% 60% at 50% 10%, black 20%, transparent 80%)',
          }}
        />

        <div
          className={`absolute -top-40 left-1/2 -translate-x-1/2 w-[1200px] h-[600px] rounded-full blur-[150px] animate-pulse-slow ${
            isDark ? 'bg-violet-600/20' : 'bg-violet-400/20'
          }`}
        />

        <div
          className={`absolute top-[20%] right-[-10%] w-[600px] h-[600px] rounded-full blur-[130px] ${
            isDark ? 'bg-blue-500/10' : 'bg-blue-400/10'
          }`}
        />

        <div
          className="absolute inset-0 opacity-[0.03] mix-blend-overlay"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
          }}
        />
      </div>

      {/* ============ NAV ============ */}
      <nav className={`fixed top-0 inset-x-0 z-50 border-b transition-colors duration-300 ${isDark ? 'bg-[#09090B]/70 border-white/10' : 'bg-white/70 border-slate-200'} backdrop-blur-xl h-16`}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="relative">
              <div className="absolute inset-0 bg-violet-600 blur-md opacity-30 group-hover:opacity-60 transition-opacity" />
              <img src="/logo.svg" alt="Klient" className="w-8 h-8 rounded-lg relative z-10 border border-slate-200 dark:border-slate-800" />
            </div>
            <span className="text-base font-bold tracking-tight">Klient</span>
          </Link>

          <div className="hidden md:flex items-center gap-8">
            {['Features', 'How it works', 'Pricing'].map((item) => (
              <a
                key={item}
                href={`#${item.toLowerCase().replace(' ', '')}`}
                className={`text-sm font-semibold transition-colors relative group ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}
              >
                {item}
                <span className="absolute -bottom-1.5 left-0 w-full h-[2px] bg-violet-600 scale-x-0 group-hover:scale-x-100 transition-transform origin-left rounded-full" />
              </a>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <button onClick={toggleTheme} className={`p-2 rounded-full transition-all ${isDark ? 'text-slate-400 hover:text-white hover:bg-white/10' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}>
              <span className="relative block w-4 h-4">
                <Sun size={16} className={`absolute inset-0 transition-all duration-500 ${isDark ? 'opacity-100 rotate-0' : 'opacity-0 -rotate-90'}`} />
                <Moon size={16} className={`absolute inset-0 transition-all duration-500 ${!isDark ? 'opacity-100 rotate-0' : 'opacity-0 rotate-90'}`} />
              </span>
            </button>
            <Link to="/login" className={`text-sm font-semibold transition-colors px-2 hidden sm:block ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'}`}>
              Sign in
            </Link>
            <Link 
              to="/register" 
              className={`relative group inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold rounded-lg overflow-hidden transition-all hover:-translate-y-0.5 hover:shadow-lg
                ${isDark 
                  ? 'bg-white text-black shadow-[inset_0_1px_0_0_rgba(255,255,255,1),0_2px_4px_rgba(0,0,0,0.3)] hover:shadow-white/20' 
                  : 'bg-slate-900 text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2),0_2px_4px_rgba(0,0,0,0.1)] hover:shadow-slate-900/30'
                }`}
            >
              <span className="relative z-10 flex items-center gap-1.5">Get started</span>
            </Link>
          </div>
        </div>
      </nav>

      {/* ============ HERO ============ */}
      <section className="relative w-full z-10 pt-28 pb-12 lg:pt-0 lg:pb-0 lg:h-[calc(100vh-4rem)] lg:mt-16 flex flex-col justify-center px-4 sm:px-6">
        <div className="max-w-6xl mx-auto w-full">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-center">
            
            <div className="text-center lg:text-left relative z-10">
              <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-[13px] font-semibold mb-6 backdrop-blur-md shadow-sm ${isDark ? 'bg-white/5 border-white/10 text-slate-300' : 'bg-white border-slate-200 text-slate-600'}`}>
                <Sparkles size={14} className="text-violet-500" />
                <span>Public share links, built in</span>
                <ChevronRight size={14} className="text-slate-400" />
              </div>

              <h1 className="text-4xl sm:text-5xl md:text-[56px] lg:text-[68px] font-extrabold tracking-[-0.04em] mb-5 lg:mb-6 leading-[1.05] lg:leading-[1.02]">
                The client portal,{' '}
                <span className={`text-transparent bg-clip-text bg-gradient-to-br ${isDark ? 'from-white via-white/90 to-white/30' : 'from-slate-900 via-slate-800 to-slate-400'}`}>
                  built for freelancers.
                </span>
              </h1>

              <p className={`text-base sm:text-lg mb-6 lg:mb-8 leading-relaxed max-w-[520px] mx-auto lg:mx-0 font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Turn projects, files, and invoices into one clean, shareable link.
                Your client opens it, no login, no emails, no chaos.
              </p>

              <div className="flex flex-col items-center lg:items-start">
                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 sm:gap-4 w-full">
                  <Link 
                    to="/register" 
                    className={`relative group inline-flex items-center justify-center w-full sm:w-auto px-8 py-3.5 lg:py-4 text-sm font-bold rounded-xl transition-all hover:-translate-y-1 hover:shadow-xl
                      ${isDark 
                        ? 'bg-white text-black shadow-[inset_0_1px_0_0_rgba(255,255,255,1),0_4px_14px_rgba(255,255,255,0.1)] hover:shadow-white/20' 
                        : 'bg-slate-900 text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2),0_4px_14px_rgba(0,0,0,0.2)] hover:shadow-slate-900/30'
                      }`}
                  >
                    <span className="relative z-10 flex items-center gap-2">
                      Start for free <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                    </span>
                  </Link>
                  <a href="#howitworks" className={`inline-flex items-center justify-center w-full sm:w-auto px-8 py-3.5 lg:py-4 text-sm font-bold rounded-xl transition-all border backdrop-blur-md ${isDark ? 'bg-white/5 border-white/10 text-white hover:bg-white/10' : 'bg-white/80 border-slate-200 text-slate-700 hover:bg-white hover:shadow-md'}`}>
                    See how it works
                  </a>
                </div>

                <button
                  type="button"
                  onClick={openDemo}
                  disabled={demoLoading}
                  className={`inline-flex items-center gap-2 mt-4 lg:mt-8 text-xs lg:text-sm font-bold transition-colors disabled:opacity-60 ${isDark ? 'text-violet-300 hover:text-violet-200' : 'text-violet-700 hover:text-violet-900'}`}
                >
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-violet-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-violet-500" />
                  </span>
                  {demoLoading ? 'Opening the demo...' : 'Try the live demo — no sign-up needed'}
                  <ArrowRight size={14} />
                </button>
              </div>
            </div>

            <div className="relative w-full max-w-2xl mx-auto lg:ml-auto perspective-[2000px] mt-2 lg:mt-0">
              <div className="absolute -bottom-6 lg:-bottom-10 left-1/2 -translate-x-1/2 w-[80%] h-10 lg:h-12 bg-black/20 dark:bg-black/50 blur-[20px] lg:blur-[30px] rounded-[100%] pointer-events-none" />
              
              <div 
                className={`relative rounded-2xl border overflow-hidden transform lg:rotate-y-[-8deg] lg:rotate-x-[4deg] hover:rotate-y-0 hover:rotate-x-0 transition-transform duration-700 ease-out 
                  ${isDark 
                    ? 'bg-[#121214] border-white/10 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.1),0_40px_100px_-20px_rgba(0,0,0,1)]' 
                    : 'bg-white border-slate-200 shadow-[inset_0_1px_0_0_rgba(255,255,255,1),0_40px_100px_-20px_rgba(0,0,0,0.15)]'
                  }`}
              >
                <div className="absolute inset-0 bg-gradient-to-tr from-white/5 via-transparent to-transparent pointer-events-none z-20" />
                
                <div className={`h-8 lg:h-10 border-b flex items-center px-4 relative z-10 ${isDark ? 'border-white/10 bg-[#18181B]' : 'border-slate-100 bg-slate-50'}`}>
                  <div className="flex gap-1.5">
                    <div className={`w-2.5 lg:w-3 h-2.5 lg:h-3 rounded-full ${isDark ? 'bg-slate-700' : 'bg-slate-300'}`} />
                    <div className={`w-2.5 lg:w-3 h-2.5 lg:h-3 rounded-full ${isDark ? 'bg-slate-700' : 'bg-slate-300'}`} />
                    <div className={`w-2.5 lg:w-3 h-2.5 lg:h-3 rounded-full ${isDark ? 'bg-slate-700' : 'bg-slate-300'}`} />
                  </div>
                  <div className={`mx-auto flex items-center gap-2 px-3 lg:px-4 py-0.5 lg:py-1 rounded-md border text-[9px] lg:text-[11px] font-medium shadow-inner ${isDark ? 'bg-black border-white/10 text-slate-400' : 'bg-white border-slate-200 text-slate-500'}`}>
                    <Shield size={8} className="lg:w-[10px] lg:h-[10px] text-emerald-500" /> klient.app/dashboard
                  </div>
                </div>

                <div className="flex h-[280px] lg:h-[380px] relative z-10">
                  <div className={`w-28 lg:w-40 border-r p-3 lg:p-4 hidden sm:flex flex-col ${isDark ? 'border-white/10 bg-[#09090B]' : 'border-slate-100 bg-slate-50/50'}`}>
                    <div className="flex items-center gap-2 mb-6 px-2">
                      <img src="/logo.svg" className="w-5 lg:w-6 h-5 lg:h-6 rounded" alt="logo" />
                      <span className="text-[10px] lg:text-xs font-bold">Klient</span>
                    </div>
                    {['Dashboard', 'Clients', 'Projects', 'Invoices', 'Settings'].map((item, i) => (
                      <div key={item} className={`flex items-center gap-2 text-[10px] lg:text-[11px] px-2 lg:px-2.5 py-1.5 lg:py-2 rounded-md mb-1 font-medium ${i === 0 ? 'bg-violet-500/10 text-violet-500' : (isDark ? 'text-slate-500 hover:bg-white/5' : 'text-slate-500 hover:bg-slate-100')}`}>
                        {i === 0 ? <BarChart3 size={12} className="lg:w-[14px] lg:h-[14px]" /> : i === 1 ? <Users size={12} className="lg:w-[14px] lg:h-[14px]" /> : i === 2 ? <FolderKanban size={12} className="lg:w-[14px] lg:h-[14px]" /> : i === 3 ? <FileText size={12} className="lg:w-[14px] lg:h-[14px]" /> : <Shield size={12} className="lg:w-[14px] lg:h-[14px]" />}
                        {item}
                      </div>
                    ))}
                  </div>

                  <div className={`flex-1 p-4 lg:p-6 ${isDark ? 'bg-[#121214]' : 'bg-white'}`}>
                    <div className="flex justify-between items-start mb-4 lg:mb-6">
                      <div>
                        <div className="text-sm lg:text-base font-bold mb-0.5 lg:mb-1">Good morning, Saad</div>
                        <div className={`text-[10px] lg:text-xs ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Here's your overview for today.</div>
                      </div>
                      <div className="w-7 lg:w-8 h-7 lg:h-8 rounded-full bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center text-white text-[10px] lg:text-xs font-bold shadow-lg">
                        S
                      </div>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-2 lg:gap-3 mb-4 lg:mb-6 pr-1">
                      {[
                        { label: 'PROJECTS', value: '8', change: '+2' },
                        { label: 'CLIENTS', value: '12', change: '+3' },
                        { label: 'REVENUE', value: '$8.4K', change: '+12%' },
                      ].map((stat) => (
                        <div key={stat.label} className={`border rounded-xl p-2 lg:p-3 shadow-sm relative overflow-hidden group ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-white'}`}>
                          <div className={`text-[8px] lg:text-[9px] uppercase tracking-wider mb-0.5 lg:mb-1 font-semibold ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>{stat.label}</div>
                          <div className="text-sm lg:text-lg font-bold tabular-nums leading-none mb-1">{stat.value}</div>
                          <div className="text-[8px] lg:text-[9px] text-emerald-500 font-bold bg-emerald-500/10 w-max px-1 lg:px-1.5 py-0.5 rounded">{stat.change}</div>
                        </div>
                      ))}
                    </div>

                    <div className={`border rounded-xl p-3 lg:p-4 shadow-sm pr-2 ${isDark ? 'border-white/10 bg-white/5' : 'border-slate-200 bg-white'}`}>
                      <div className="flex justify-between items-center mb-2 lg:mb-3">
                        <div className="text-[10px] lg:text-xs font-bold flex items-center gap-1.5 lg:gap-2">
                          <div className="w-1.5 lg:w-2 h-1.5 lg:h-2 rounded-full bg-violet-500" />
                          Nexus Store
                        </div>
                        <div className="text-[8px] lg:text-[10px] text-violet-500 font-bold bg-violet-500/10 px-1.5 lg:px-2 py-0.5 rounded border border-violet-500/20">In Progress</div>
                      </div>
                      <div className={`h-1 lg:h-1.5 rounded-full overflow-hidden ${isDark ? 'bg-white/10' : 'bg-slate-100'}`}>
                        <div className="h-full bg-gradient-to-r from-violet-500 to-blue-500 w-3/4 rounded-full" />
                      </div>
                      <div className="flex justify-between text-[8px] lg:text-[10px] mt-1.5 lg:mt-2 text-slate-500 font-medium">
                        <span>75% Done</span>
                        <span>Due in 3 days</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ TRUST STRIP ============ */}
      <section className={`relative z-10 border-y overflow-hidden ${isDark ? 'border-white/10 bg-black/40 backdrop-blur-md' : 'border-slate-200 bg-white/60 backdrop-blur-md'}`}>
        <div className={`absolute inset-0 bg-gradient-to-r z-10 pointer-events-none ${isDark ? 'from-[#09090B] via-transparent to-[#09090B]' : 'from-[#FAFAFA] via-transparent to-[#FAFAFA]'}`} />
        <div className="flex w-max animate-[marquee_30s_linear_infinite] py-4 lg:py-5">
          {[...Array(2)].map((_, i) => (
            <div key={i} className={`flex items-center gap-8 lg:gap-12 px-4 lg:px-6 text-xs lg:text-sm font-bold ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {['No sign-up for clients', 'Invoice PDFs', 'Email invoices to clients', 'Client approvals', 'Kanban tasks', 'Multi-currency', 'Dark mode'].map((item) => (
                <div key={item} className="flex items-center gap-2 whitespace-nowrap">
                  <CheckCircle2 size={14} className="lg:w-4 lg:h-4 text-violet-500" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* ============ HOW IT WORKS ============ */}
      <section id="howitworks" className="py-16 lg:py-28 px-4 sm:px-6 relative z-10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10 lg:mb-16 max-w-2xl mx-auto">
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight mb-3 lg:mb-4">
              From zero to shareable in minutes
            </h2>
            <p className={`text-base lg:text-lg font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Three simple steps. No tutorials needed.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-6">
            {[
              { num: '01', title: 'Create your project', desc: 'Add project details, assign a client, set a deadline. Takes 30 seconds.' },
              { num: '02', title: 'Add tasks & files', desc: 'Break work into tasks. Attach files. Track progress in real-time.' },
              { num: '03', title: 'Share the link', desc: 'One click generates a public link. Send to client. Done.' },
            ].map((step) => (
              <div key={step.num} className={`relative rounded-3xl border p-6 lg:p-8 hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)] hover:-translate-y-2 transition-all duration-300 group backdrop-blur-xl ${isDark ? 'bg-[#121214]/80 border-white/10' : 'bg-white border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)]'}`}>
                <div className={`absolute top-0 right-0 p-6 lg:p-8 text-6xl lg:text-8xl font-black pointer-events-none select-none transition-colors ${isDark ? 'text-white/[0.03] group-hover:text-white/[0.05]' : 'text-slate-50 group-hover:text-slate-100'}`}>
                  {step.num}
                </div>
                <div className={`w-12 lg:w-14 h-12 lg:h-14 rounded-2xl flex items-center justify-center font-bold text-lg lg:text-xl mb-4 lg:mb-6 border shadow-inner ${isDark ? 'bg-violet-500/10 border-violet-500/20 text-violet-400' : 'bg-violet-50 border-violet-100 text-violet-600'}`}>
                  {step.num}
                </div>
                <h3 className="text-lg lg:text-xl font-bold mb-2 lg:mb-3 tracking-tight">{step.title}</h3>
                <p className={`text-sm leading-relaxed font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ FEATURES ============ */}
      <section id="features" className={`py-16 lg:py-28 px-4 sm:px-6 border-y relative z-10 ${isDark ? 'border-white/10 bg-black/40 backdrop-blur-md' : 'border-slate-200 bg-white/40 backdrop-blur-md'}`}>
        <div className="max-w-6xl mx-auto relative z-10">
          <div className="text-center mb-10 lg:mb-16 max-w-2xl mx-auto">
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight mb-3 lg:mb-4">
              Everything you need. Nothing you don't.
            </h2>
            <p className={`text-base lg:text-lg font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Simple enough to start today. Powerful enough to run your business.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 lg:gap-6">
            <div className={`lg:col-span-2 rounded-3xl border p-6 lg:p-8 transition-all group relative overflow-hidden backdrop-blur-xl ${isDark ? 'bg-[#121214]/90 border-white/10 hover:border-white/20' : 'bg-white border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)]'}`}>
              <div className="absolute top-0 right-0 w-64 lg:w-80 h-64 lg:h-80 bg-violet-500/10 blur-[100px] rounded-full pointer-events-none" />
              <div className="relative z-10">
                <div className={`w-12 lg:w-14 h-12 lg:h-14 rounded-2xl flex items-center justify-center mb-4 lg:mb-6 border shadow-sm ${isDark ? 'bg-violet-500/10 border-violet-500/20' : 'bg-violet-50 border-violet-100'}`}>
                  <Link2 size={20} className={isDark ? 'text-violet-400 lg:w-6 lg:h-6' : 'text-violet-600 lg:w-6 lg:h-6'} />
                </div>
                <h3 className="text-xl lg:text-2xl font-bold mb-2 lg:mb-3 tracking-tight">Public share links</h3>
                <p className={`mb-6 lg:mb-8 max-w-md leading-relaxed font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Send your client a link. They see progress, tasks, and files with no account required. The simplest client portal ever made.
                </p>
                <div className={`rounded-xl border p-2 flex items-center gap-3 max-w-md shadow-inner ${isDark ? 'border-white/10 bg-black/50' : 'border-slate-200 bg-slate-50'}`}>
                  <div className={`flex-1 px-3 text-xs lg:text-sm font-mono font-semibold truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    klient.app/p/nexus-store-x7k2
                  </div>
                  <button className={`px-3 lg:px-5 py-2 lg:py-2.5 rounded-lg text-xs font-bold transition-all shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2)] ${isDark ? 'bg-white text-black hover:bg-slate-200' : 'bg-slate-900 text-white hover:bg-slate-800'}`}>
                    Copy Link
                  </button>
                </div>
              </div>
            </div>

            {[
              { icon: FolderKanban, title: 'Projects', desc: 'Track every project, deadline, and progress in one clean view.' },
              { icon: FileText, title: 'Invoices', desc: 'Create, send, and mark paid. Professional PDF export included.' },
              { icon: BarChart3, title: 'Insights', desc: 'See revenue, active projects, and what needs attention in one dashboard.' },
              { icon: Users, title: 'For Freelancers', desc: 'No team onboarding. No client training. Just you and your work.' },
            ].map((f, i) => (
              <div key={i} className={`rounded-3xl border p-6 lg:p-8 transition-all group backdrop-blur-xl ${isDark ? 'bg-[#121214]/90 border-white/10 hover:border-white/20' : 'bg-white border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)]'}`}>
                <div className={`w-10 lg:w-12 h-10 lg:h-12 rounded-xl flex items-center justify-center mb-4 lg:mb-6 transition-colors border shadow-sm ${isDark ? 'bg-white/5 border-white/5 group-hover:bg-violet-500/10' : 'bg-white border-slate-100 group-hover:bg-violet-50'}`}>
                  <f.icon size={20} className={`lg:w-6 lg:h-6 transition-colors ${isDark ? 'text-slate-400 group-hover:text-violet-400' : 'text-slate-500 group-hover:text-violet-600'}`} />
                </div>
                <h3 className="text-base lg:text-lg font-bold mb-2 lg:mb-3 tracking-tight">{f.title}</h3>
                <p className={`text-sm leading-relaxed font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{f.desc}</p>
              </div>
            ))}

            <div className={`rounded-3xl border p-6 lg:p-8 transition-all group backdrop-blur-xl ${isDark ? 'bg-[#121214]/90 border-white/10 hover:border-white/20' : 'bg-white border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)]'}`}>
              <div className={`w-10 lg:w-12 h-10 lg:h-12 rounded-xl flex items-center justify-center mb-4 lg:mb-6 transition-colors border shadow-sm ${isDark ? 'bg-white/5 border-white/5 group-hover:bg-emerald-500/10' : 'bg-white border-slate-100 group-hover:bg-emerald-50'}`}>
                <Shield size={20} className={`lg:w-6 lg:h-6 transition-colors ${isDark ? 'text-slate-400 group-hover:text-emerald-400' : 'text-slate-500 group-hover:text-emerald-600'}`} />
              </div>
              <h3 className="text-base lg:text-lg font-bold mb-2 lg:mb-3 tracking-tight">Secure by default</h3>
              <p className={`text-sm leading-relaxed font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Hashed passwords, expiring sessions, private files and per-account data isolation.</p>
            </div>

            <div className={`md:col-span-2 rounded-3xl border p-6 lg:p-8 transition-all group relative overflow-hidden backdrop-blur-xl ${isDark ? 'bg-[#121214]/90 border-white/10 hover:border-white/20' : 'bg-white border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.05)]'}`}>
              <div className="absolute bottom-0 left-1/3 w-64 h-64 bg-emerald-500/10 blur-[100px] rounded-full pointer-events-none" />
              <div className="relative z-10 grid sm:grid-cols-2 gap-6 items-center">
                <div>
                  <div className={`w-12 lg:w-14 h-12 lg:h-14 rounded-2xl flex items-center justify-center mb-4 lg:mb-6 border shadow-sm ${isDark ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-emerald-50 border-emerald-100'}`}>
                    <MessageSquare size={20} className={isDark ? 'text-emerald-400 lg:w-6 lg:h-6' : 'text-emerald-600 lg:w-6 lg:h-6'} />
                  </div>
                  <h3 className="text-xl lg:text-2xl font-bold mb-2 lg:mb-3 tracking-tight">Client approvals</h3>
                  <p className={`leading-relaxed font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Clients approve or request changes right from the shared link. You get notified instantly.
                  </p>
                </div>
                <div className={`rounded-2xl border p-4 ${isDark ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-emerald-200 bg-emerald-50/60'}`}>
                  <div className="flex items-center gap-3 mb-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${isDark ? 'bg-emerald-500/15' : 'bg-emerald-100'}`}>
                      <CheckCircle2 size={18} className={isDark ? 'text-emerald-400' : 'text-emerald-600'} />
                    </div>
                    <div>
                      <div className={`text-sm font-bold ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>Client approved this project</div>
                      <div className={`text-[11px] font-medium ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>Just now</div>
                    </div>
                  </div>
                  <div className={`rounded-xl border px-3 py-2.5 text-xs font-medium ${isDark ? 'border-white/10 bg-black/40 text-slate-300' : 'border-emerald-100 bg-white text-slate-600'}`}>
                    “Looks great — ship it! 🚀”
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ============ PRICING ============ */}
      <section id="pricing" className="py-16 lg:py-28 px-4 sm:px-6 relative z-10">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-10 lg:mb-16 max-w-2xl mx-auto">
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight mb-3 lg:mb-4">
              Free while in beta
            </h2>
            <p className={`text-base lg:text-lg font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Every feature is free while Klient is in beta. No credit card, no limits.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8 items-center max-w-3xl mx-auto">
            {[
              { name: 'Beta', price: '$0', desc: 'Everything, for every freelancer', features: ['Unlimited clients & projects', 'Invoices with tax, discounts & PDF', 'Email invoices to clients', 'Share links with client approval', 'Kanban tasks & file sharing'], cta: 'Create free account', to: '/register', featured: true },
              { name: 'Live demo', price: 'Try it', desc: 'Explore a workspace full of sample data', features: ['No sign-up', '5 clients, 5 projects, 13 invoices', 'Resets every night'], cta: 'Open the demo', demo: true, featured: false },
            ].map((plan) => (
              <div key={plan.name} className={`relative rounded-[2rem] p-6 lg:p-8 backdrop-blur-md transition-all hover:-translate-y-1 hover:shadow-2xl ${
                plan.featured 
                  ? (isDark ? 'mt-4 lg:mt-0 bg-[#121214]/90 border-2 border-violet-500 shadow-[0_0_50px_-10px_rgba(139,92,246,0.4)] lg:-translate-y-4' : 'mt-4 lg:mt-0 bg-white border-2 border-violet-500 shadow-[0_20px_60px_-15px_rgba(139,92,246,0.3)] lg:-translate-y-4')
                  : (isDark ? 'bg-[#121214]/50 border border-white/10' : 'bg-white border border-slate-200 shadow-[0_8px_30px_rgb(0,0,0,0.04)]')
              }`}>
                {plan.featured && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-gradient-to-r from-violet-600 to-blue-500 text-white text-[11px] font-black uppercase tracking-widest shadow-lg">
                    Free in beta
                  </div>
                )}
                
                <h3 className="text-base lg:text-lg font-bold mb-1 lg:mb-2">{plan.name}</h3>
                <p className={`text-xs lg:text-sm font-medium mb-4 lg:mb-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{plan.desc}</p>
                
                <div className="flex items-baseline gap-1 mb-6 lg:mb-8">
                  <span className="text-4xl lg:text-5xl font-extrabold tracking-tight">{plan.price}</span>
                  {plan.price.startsWith('$') && <span className={`text-xs lg:text-sm font-bold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>/mo</span>}
                </div>

                <ul className="space-y-3 lg:space-y-4 mb-6 lg:mb-8">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 lg:gap-3 text-xs lg:text-sm">
                      <CheckCircle2 size={16} className={`lg:w-[18px] lg:h-[18px] mt-0.5 ${plan.featured ? 'text-violet-500' : (isDark ? 'text-slate-500' : 'text-slate-400')}`} />
                      <span className={`font-medium ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{f}</span>
                    </li>
                  ))}
                </ul>

                {plan.demo ? (
                  <button
                    type="button"
                    onClick={openDemo}
                    disabled={demoLoading}
                    className={`w-full flex justify-center py-3.5 lg:py-4 rounded-xl text-xs lg:text-sm font-bold transition-all disabled:opacity-60 ${isDark ? 'bg-white/10 text-white hover:bg-white/20' : 'bg-slate-100 text-slate-900 hover:bg-slate-200 shadow-sm'}`}
                  >
                    {demoLoading ? 'Opening...' : plan.cta}
                  </button>
                ) : (
                  <Link
                    to={plan.to}
                    className="w-full flex justify-center py-3.5 lg:py-4 rounded-xl text-xs lg:text-sm font-bold transition-all bg-violet-600 text-white hover:bg-violet-700 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2),0_4px_14px_rgba(139,92,246,0.4)]"
                  >
                    {plan.cta}
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============ FINAL CTA ============ */}
      <section className="py-16 lg:py-28 px-4 sm:px-6 relative z-10 overflow-hidden">
        <div className="max-w-4xl mx-auto relative z-10">
          <div className={`rounded-[2rem] lg:rounded-[3rem] border p-8 sm:p-12 md:p-24 text-center relative overflow-hidden group backdrop-blur-xl ${isDark ? 'bg-[#121214]/90 border-white/10' : 'bg-white border-slate-200 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)]'}`}>
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] lg:w-[500px] h-[300px] lg:h-[500px] bg-violet-500/20 blur-[100px] lg:blur-[120px] rounded-full group-hover:bg-violet-500/30 transition-colors duration-500" />
            
            <h2 className="text-3xl sm:text-4xl lg:text-6xl font-extrabold tracking-tight mb-4 lg:mb-6 relative z-10">
              Start shipping work today
            </h2>
            <p className={`text-base lg:text-lg font-medium mb-8 lg:mb-10 max-w-lg mx-auto relative z-10 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Stop chasing clients for updates. Send one link. Done.
            </p>
            <Link to="/register" className={`relative z-10 group inline-flex items-center justify-center px-6 lg:px-10 py-3.5 lg:py-4 text-sm lg:text-base font-bold rounded-xl transition-all shadow-xl overflow-hidden hover:-translate-y-1 hover:shadow-2xl ${isDark ? 'bg-white text-black shadow-[inset_0_1px_0_0_rgba(255,255,255,1),0_4px_14px_rgba(255,255,255,0.1)] hover:shadow-white/20' : 'bg-slate-900 text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2),0_4px_14px_rgba(0,0,0,0.2)] hover:shadow-slate-900/30'}`}>
               <span className="relative z-10 flex items-center">
                 Get started free <ArrowRight size={16} className="lg:w-[18px] lg:h-[18px] ml-2 group-hover:translate-x-1 transition-transform" />
               </span>
            </Link>
            <p className={`text-[10px] lg:text-xs font-semibold mt-4 lg:mt-6 relative z-10 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
              No credit card required
            </p>
          </div>
        </div>
      </section>

      {/* ============ FOOTER ============ */}
      <footer className={`relative z-10 border-t pt-12 lg:pt-20 pb-24 lg:pb-12 px-4 sm:px-6 overflow-hidden ${isDark ? 'border-white/10 bg-[#09090B]' : 'border-slate-200 bg-white'}`}>
        
        <div className="absolute bottom-4 sm:bottom-0 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2 left-1/2 -translate-x-1/2 w-full text-center pointer-events-none select-none flex justify-center z-0">
          <span className={`text-[22vw] lg:text-[320px] leading-[0.8] font-black tracking-tighter ${isDark ? 'text-white/5' : 'text-slate-900/5'}`}>
            KLIENT
          </span>
        </div>

        <div className="max-w-6xl mx-auto relative z-10">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12 lg:mb-16">
            <div className="col-span-2">
              <div className="flex items-center gap-2 mb-3 lg:mb-4">
                <img src="/logo.svg" alt="Klient" className="w-6 lg:w-7 h-6 lg:h-7 rounded" />
                <span className="text-base lg:text-lg font-bold">Klient</span>
              </div>
              <p className={`text-xs lg:text-sm leading-relaxed max-w-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                Where your clients live. Built for freelancers who value their time.
              </p>
              <p className={`text-[10px] lg:text-xs mt-3 lg:mt-4 font-semibold ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                Made in Pakistan
              </p>
            </div>

            {[
              { title: 'Product', links: [['Features', '#features'], ['How it works', '#howitworks'], ['Pricing', '#pricing']] },
              { title: 'Account', links: [['Sign in', '/login'], ['Create account', '/register'], ['Forgot password', '/forgot-password']] },
              { title: 'Source', links: [['Source code', 'https://github.com/saad-dev-1/Klient'], ['Backend API', 'https://github.com/saad-dev-1/Klient/tree/main/backend']] },
            ].map((col) => (
              <div key={col.title}>
                <h4 className="text-xs lg:text-sm font-bold mb-3 lg:mb-4">{col.title}</h4>
                <ul className="space-y-2.5 lg:space-y-3">
                  {col.links.map(([label, href]) => {
                    const className = `text-xs lg:text-sm font-medium transition-colors hover:text-violet-500 ${isDark ? 'text-slate-400' : 'text-slate-500'}`;
                    return (
                      <li key={label}>
                        {href.startsWith('/') ? (
                          <Link to={href} className={className}>{label}</Link>
                        ) : (
                          <a href={href} className={className} {...(href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}>{label}</a>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </div>

          <div className={`pt-6 lg:pt-8 border-t flex flex-col md:flex-row items-center justify-between gap-4 ${isDark ? 'border-white/10' : 'border-slate-200'}`}>
            <p className={`text-[10px] lg:text-xs font-medium ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
              © 2026 Klient. All rights reserved.
            </p>
            <div className={`flex items-center gap-4 lg:gap-6 text-xs lg:text-sm font-semibold ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              <a href="https://github.com/saad-dev-1" target="_blank" rel="noreferrer" className="hover:text-violet-500 transition-colors">GitHub</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}