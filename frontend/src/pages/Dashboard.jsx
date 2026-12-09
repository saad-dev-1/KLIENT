import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  Users,
  CheckSquare,
  Wallet,
  ArrowRight,
  Loader2,
  TrendingUp,
  TrendingDown,
  Plus,
  FileText,
  Briefcase,
  Clock,
  CheckCircle2,
  FileCheck2,
  AlertCircle,
  MessageSquare,
  Circle,
  Calendar,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../context/useAuth';
import { dashboardApi } from '../api/dashboard';
import StatusBadge from '../components/ui/StatusBadge';
import { cardClass, primaryButton, secondaryButton } from '../components/ui/styles';
import { useCurrency } from '../utils/currency';
import { formatDate, daysUntil } from '../utils/date';

export default function Dashboard() {
  const { user } = useAuth();
  const { format } = useCurrency();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const fetchDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setFailed(false);
      setData(await dashboardApi.get());
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const firstName = user?.name?.split(' ')[0] || 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]" role="status" aria-label="Loading dashboard">
        <Loader2 size={32} className="text-violet-500 animate-spin" />
      </div>
    );
  }

  if (failed || !data) {
    return (
      <div className="text-center py-24">
        <AlertCircle size={32} className="mx-auto text-rose-500 mb-4" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Couldn't load your dashboard</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">Check your connection and try again.</p>
        <button onClick={fetchDashboard} className={primaryButton}>
          <RefreshCw size={16} /> Try again
        </button>
      </div>
    );
  }

  const { stats } = data;
  const chart = stats.revenue_chart || [];
  const maxRevenue = Math.max(...chart.map((d) => d.value), 1);
  const steps = data.onboarding ? Object.values(data.onboarding) : [];
  const showOnboarding = steps.length > 0 && steps.some((done) => !done);

  return (
    <div className="max-w-[1400px] mx-auto pb-12 font-sans relative">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <p className="text-sm font-bold text-violet-600 dark:text-violet-400 mb-2">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-[-0.04em] text-slate-900 dark:text-white mb-2">
            {greeting}, {firstName}
          </h1>
          <p className="text-base text-slate-500 dark:text-slate-400 font-medium">
            {stats.overdue_count > 0
              ? `${stats.overdue_count} invoice${stats.overdue_count === 1 ? ' is' : 's are'} overdue. Here's your overview.`
              : "Here's your business overview for today."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link to="/invoices?new=1" className={secondaryButton}>
            <FileText size={18} className="text-slate-400" /> New Invoice
          </Link>
          <Link to="/projects?new=1" className={primaryButton}>
            <Plus size={18} strokeWidth={3} /> New Project
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 md:gap-6 mb-8">
        {/* Revenue with a six-month chart */}
        <div className={`${cardClass} col-span-2 lg:col-span-1 p-6 hover:shadow-xl transition-all`}>
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/20 text-white">
              <Wallet size={22} strokeWidth={2.5} />
            </div>
            {stats.revenue_change !== null && stats.revenue_change !== undefined && (
              <span
                title="This month compared with last month"
                className={`text-xs font-bold px-2 py-1 rounded-md flex items-center gap-1 border ${
                  stats.revenue_change >= 0
                    ? 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 border-emerald-100 dark:border-emerald-500/20'
                    : 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 border-rose-100 dark:border-rose-500/20'
                }`}
              >
                {stats.revenue_change >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                {stats.revenue_change >= 0 ? '+' : ''}
                {stats.revenue_change}%
              </span>
            )}
          </div>
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400 mb-1">Total Revenue</p>
          <p className="text-3xl xl:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">
            {format(stats.revenue, { compact: true })}
          </p>
          <div className="mt-4 grid grid-cols-6 gap-1.5 items-end h-12" aria-label="Revenue for the last six months">
            {chart.map((item, i) => (
              <div
                key={item.month}
                title={`${item.month}: ${format(item.value)}`}
                className={`rounded-t-md transition-all duration-500 hover:opacity-80 ${
                  i === chart.length - 1 ? 'bg-gradient-to-t from-violet-600 to-indigo-400' : 'bg-violet-200 dark:bg-violet-500/30'
                }`}
                style={{ height: `${item.value === 0 ? 6 : Math.max((item.value / maxRevenue) * 100, 12)}%` }}
              />
            ))}
          </div>
          <div className="mt-1.5 grid grid-cols-6 gap-1.5 text-[10px] font-bold text-slate-400 text-center">
            {chart.map((item) => (
              <span key={item.month}>{item.month}</span>
            ))}
          </div>
        </div>

        <StatCard
          to="/invoices"
          icon={FileText}
          label="Outstanding"
          value={format(stats.outstanding, { compact: true })}
          hint={
            stats.overdue > 0
              ? <span className="text-rose-600 dark:text-rose-400">{format(stats.overdue, { compact: true })} overdue</span>
              : `${stats.outstanding_count} unpaid invoice${stats.outstanding_count === 1 ? '' : 's'}`
          }
        />
        <StatCard to="/projects" icon={FolderKanban} label="Active Projects" value={stats.active_projects} hint={`${stats.clients} client${stats.clients === 1 ? '' : 's'}`} />
        <StatCard className="col-span-2 lg:col-span-1" to="/tasks" icon={CheckSquare} label="Open Tasks" value={stats.pending_tasks} hint="Across all projects" />
      </div>

      {showOnboarding && <Onboarding steps={data.onboarding} />}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Panel title="Recent Projects" subtitle="Your latest work" link="/projects">
            {data.recent_projects?.length ? (
              <div className="divide-y divide-slate-100 dark:divide-white/5">
                {data.recent_projects.map((project) => (
                  <Link
                    key={project.id}
                    to={`/projects/${project.id}`}
                    className="group flex flex-col sm:flex-row sm:items-center justify-between p-5 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-violet-50 dark:bg-violet-500/10 border border-violet-100 dark:border-violet-500/20 flex items-center justify-center flex-shrink-0">
                        <FolderKanban size={18} className="text-violet-600 dark:text-violet-400" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5 mb-1">
                          <span className="text-base font-bold text-slate-900 dark:text-white truncate group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                            {project.name}
                          </span>
                          <StatusBadge status={project.status} />
                        </div>
                        {project.client && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                            <Users size={12} /> {project.client.name}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-4 sm:w-56 flex-shrink-0">
                      <div className="flex-1">
                        <div className="flex items-center justify-between text-[11px] font-bold mb-1.5">
                          <span className="text-slate-500 dark:text-slate-400">Progress</span>
                          <span className="text-slate-900 dark:text-white tabular-nums">{project.progress || 0}%</span>
                        </div>
                        <div className="h-1.5 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
                          <div className="h-full bg-slate-900 dark:bg-white rounded-full transition-all duration-700" style={{ width: `${project.progress || 0}%` }} />
                        </div>
                      </div>
                      <ArrowRight size={16} className="text-slate-300 dark:text-slate-600 group-hover:text-slate-900 dark:group-hover:text-white transition-colors" />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <Empty icon={Briefcase} title="No projects yet" text="Create a project to track tasks and share progress with your client." action={{ to: '/projects?new=1', label: 'Create Project' }} />
            )}
          </Panel>

          <Panel title="Recent Invoices" subtitle="What you've billed lately" link="/invoices">
            {data.recent_invoices?.length ? (
              <div className="divide-y divide-slate-100 dark:divide-white/5">
                {data.recent_invoices.map((invoice) => (
                  <Link key={invoice.id} to={`/invoices/${invoice.id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">{invoice.number}</span>
                        <StatusBadge status={invoice.status} />
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1 truncate">
                        {invoice.client?.name || 'No client'} · Due {formatDate(invoice.due_date, { month: 'short', day: 'numeric' })}
                      </p>
                    </div>
                    <span className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">{format(invoice.total)}</span>
                  </Link>
                ))}
              </div>
            ) : (
              <Empty icon={FileText} title="No invoices yet" text="Bill a client in under a minute, then send the PDF by email." action={{ to: '/invoices?new=1', label: 'Create Invoice' }} />
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          <div className={`${cardClass} p-6`}>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-5 flex items-center gap-2">
              <Calendar size={16} className="text-slate-400" /> Coming Up
            </h3>
            {data.upcoming_tasks?.length ? (
              <ul className="space-y-4">
                {data.upcoming_tasks.map((task) => {
                  const days = daysUntil(task.due_date);
                  return (
                    <li key={task.id} className="flex items-start gap-3">
                      {task.status === 'doing' ? (
                        <Clock size={16} className="text-amber-500 mt-0.5 flex-shrink-0" />
                      ) : (
                        <Circle size={16} className="text-slate-300 dark:text-slate-600 mt-0.5 flex-shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <Link to={`/projects/${task.project_id}`} className="text-sm font-bold text-slate-900 dark:text-white hover:text-violet-600 line-clamp-1">
                          {task.title}
                        </Link>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{task.project?.name}</p>
                      </div>
                      <span className={`text-xs font-bold whitespace-nowrap ${days < 0 ? 'text-rose-600 dark:text-rose-400' : days <= 2 ? 'text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-slate-400'}`}>
                        {days < 0 ? `${-days}d late` : days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : formatDate(task.due_date, { month: 'short', day: 'numeric' })}
                      </span>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">No tasks with due dates. Nice and calm.</p>
            )}
          </div>

          <div className={`${cardClass} p-6`}>
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
              <Clock size={16} className="text-slate-400" /> Recent Activity
            </h3>
            {data.recent_activities?.length ? (
              <ol className="relative border-l-2 border-slate-100 dark:border-white/10 ml-2.5 space-y-6 pb-2">
                {data.recent_activities.map((activity) => {
                  const { icon: Icon, color } = activityStyle(activity);
                  return (
                    <li key={activity.id} className="relative pl-6">
                      <span className={`absolute -left-[11px] top-0.5 w-5 h-5 rounded-full border-2 border-white dark:border-[#121214] flex items-center justify-center ${color}`}>
                        <Icon size={10} />
                      </span>
                      <p className="text-sm font-bold text-slate-900 dark:text-white">{activity.description}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{activity.time_ago}</p>
                    </li>
                  );
                })}
              </ol>
            ) : (
              <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">No activity yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function activityStyle({ type, action }) {
  if (action === 'paid' || action === 'approved') {
    return { icon: CheckCircle2, color: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400' };
  }
  if (action === 'overdue' || action === 'changes_requested') {
    return { icon: AlertCircle, color: 'bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-400' };
  }
  if (type === 'feedback') {
    return { icon: MessageSquare, color: 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400' };
  }
  if (action === 'completed') {
    return { icon: CheckSquare, color: 'bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400' };
  }
  return { icon: FileCheck2, color: 'bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400' };
}

function StatCard({ to, icon: Icon, label, value, hint, className = '' }) {
  return (
    <Link to={to} className={`${cardClass} ${className} p-4 sm:p-6 hover:shadow-xl hover:-translate-y-0.5 transition-all group`}>
      <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 flex items-center justify-center mb-4 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
        <Icon size={22} strokeWidth={2} />
      </div>
      <p className="text-xs sm:text-sm font-bold text-slate-500 dark:text-slate-400 mb-1">{label}</p>
      <p className="text-2xl sm:text-3xl xl:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums truncate">{value}</p>
      {hint && <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-2">{hint}</p>}
    </Link>
  );
}

function Panel({ title, subtitle, link, children }) {
  return (
    <section className={`${cardClass} overflow-hidden`}>
      <div className="p-6 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">{title}</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{subtitle}</p>
        </div>
        <Link to={link} className="text-sm font-bold text-slate-600 dark:text-slate-300 hover:text-violet-600 dark:hover:text-violet-400 inline-flex items-center gap-1">
          View all <ArrowRight size={14} />
        </Link>
      </div>
      {children}
    </section>
  );
}

function Empty({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center justify-center p-10 text-center">
      <div className="w-16 h-16 rounded-full bg-slate-50 dark:bg-white/5 border-2 border-dashed border-slate-200 dark:border-white/10 flex items-center justify-center mb-5">
        <Icon size={26} className="text-slate-300 dark:text-slate-600" />
      </div>
      <h4 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{title}</h4>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-sm font-medium">{text}</p>
      <Link to={action.to} className={primaryButton}>
        <Plus size={16} /> {action.label}
      </Link>
    </div>
  );
}

const onboardingSteps = [
  { key: 'client', label: 'Add your first client', to: '/clients?new=1' },
  { key: 'project', label: 'Create a project', to: '/projects?new=1' },
  { key: 'invoice', label: 'Send an invoice', to: '/invoices?new=1' },
  { key: 'shared', label: 'Share a project link with a client', to: '/projects' },
];

function Onboarding({ steps }) {
  const done = onboardingSteps.filter((s) => steps[s.key]).length;
  return (
    <section className="mb-8 rounded-2xl border border-violet-200 dark:border-violet-500/20 bg-gradient-to-br from-violet-50 to-white dark:from-violet-500/10 dark:to-transparent p-6">
      <div className="flex items-center justify-between gap-4 mb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Get set up</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">{done} of {onboardingSteps.length} done</p>
        </div>
        <div className="w-32 h-2 rounded-full bg-violet-100 dark:bg-white/10 overflow-hidden">
          <div className="h-full bg-violet-600 rounded-full transition-all" style={{ width: `${(done / onboardingSteps.length) * 100}%` }} />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {onboardingSteps.map((step) =>
          steps[step.key] ? (
            <div key={step.key} className="flex items-center gap-2 rounded-xl bg-white/60 dark:bg-white/5 px-4 py-3 text-sm font-bold text-slate-400 line-through">
              <CheckCircle2 size={16} className="text-emerald-500 flex-shrink-0" /> {step.label}
            </div>
          ) : (
            <Link key={step.key} to={step.to} className="flex items-center gap-2 rounded-xl bg-white dark:bg-[#121214] border border-violet-200 dark:border-violet-500/20 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white hover:border-violet-400 transition-colors">
              <Circle size={16} className="text-violet-400 flex-shrink-0" /> {step.label}
            </Link>
          )
        )}
      </div>
    </section>
  );
}
