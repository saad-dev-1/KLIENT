import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderKanban,
  Users,
  CheckSquare,
  DollarSign,
  ArrowRight,
  Loader2,
  TrendingUp,
  Plus,
  FileText,
  Briefcase,
  Clock,
  CheckCircle2,
  FileCheck2
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/useAuth';
import { dashboardApi } from '../api/dashboard';

const statusStyles = {
  active: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/10 dark:text-violet-400 dark:border-violet-500/20',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20',
  on_hold: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20',
};

export default function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      const response = await dashboardApi.get();
      setData(response);
    } catch (err) {
      console.error('Dashboard fetch error:', err.response?.data);
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const firstName = user?.name?.split(' ')[0] || 'there';
  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 size={32} className="text-violet-500 animate-spin" />
      </div>
    );
  }

  // Calculate max revenue for the mini chart scaling
  const revenueChart = data?.stats?.revenue_chart || [];
  const maxRevenue = Math.max(...revenueChart.map(d => d.value), 1); // Default to 1 to avoid division by zero

  return (
    <div className="max-w-[1400px] mx-auto pb-12 font-sans relative">
      
      {/* Background Ambient Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[300px] bg-violet-500/5 dark:bg-violet-500/10 blur-[120px] pointer-events-none -z-10" />

      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white dark:bg-[#18181B] border border-slate-200 dark:border-white/10 shadow-sm text-xs font-bold text-slate-600 dark:text-slate-300 mb-4">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            All systems operational
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold tracking-[-0.04em] text-slate-900 dark:text-white mb-2">
            {greeting}, {firstName}
          </h1>
          <p className="text-base text-slate-500 dark:text-slate-400 font-medium">
            Here is your business overview for today.
          </p>
        </div>
        
        {/* Action Buttons */}
        <div className="flex items-center gap-3">
          <Link
            to="/invoices"
            className="inline-flex items-center justify-center px-5 py-3 text-sm font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:shadow-sm transition-all dark:bg-[#121214] dark:text-slate-300 dark:border-white/10 dark:hover:bg-white/5"
          >
            <FileText size={18} className="mr-2 text-slate-400" />
            Create Invoice
          </Link>
          <Link
            to="/projects"
            className="inline-flex items-center justify-center px-5 py-3 text-sm font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-all shadow-[inset_0_1px_0_0_rgba(255,255,255,0.2),0_4px_14px_rgba(0,0,0,0.2)] hover:-translate-y-0.5 dark:bg-white dark:text-black dark:hover:bg-slate-200 dark:shadow-[inset_0_1px_0_0_rgba(255,255,255,1),0_4px_14px_rgba(255,255,255,0.1)]"
          >
            <Plus size={18} className="mr-2" strokeWidth={3} />
            New Project
          </Link>
        </div>
      </div>

      {/* Stats Grid (Bento Style) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 md:gap-6 mb-8">
        {/* Card 1: Revenue with Dynamic Mini Chart */}
        <div className="col-span-1 relative overflow-hidden bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all group">
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center shadow-lg shadow-violet-500/20 text-white">
              <DollarSign size={22} strokeWidth={2.5} />
            </div>
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-1 rounded-md flex items-center gap-1 border border-emerald-100 dark:border-emerald-500/20">
              <TrendingUp size={12} /> +12%
            </span>
          </div>
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400 mb-1">Total Revenue</p>
          <div className="flex items-end justify-between">
            <p className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">
              ${data?.stats?.revenue || 0}
            </p>
            
            {/* Dynamic Mini Chart */}
            <div className="flex items-end gap-1.5 h-10 opacity-80 group-hover:opacity-100 transition-opacity">
              {revenueChart.map((item, i) => {
                const heightPercent = item.value === 0 ? 10 : (item.value / maxRevenue) * 100;
                return (
                  <div 
                    key={i} 
                    title={`${item.month}: $${item.value}`}
                    className="w-2 bg-violet-400 dark:bg-violet-500 rounded-t-sm transition-all duration-500 hover:bg-violet-600" 
                    style={{ height: `${heightPercent}%` }} 
                  />
                );
              })}
            </div>
          </div>
        </div>

        {/* Card 2: Active Projects */}
        <div className="relative overflow-hidden bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all">
          <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 flex items-center justify-center mb-4">
            <FolderKanban size={22} strokeWidth={2} />
          </div>
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400 mb-1">Active Projects</p>
          <p className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">
            {data?.stats?.active_projects || 0}
          </p>
        </div>

        {/* Card 3: Total Clients */}
        <div className="relative overflow-hidden bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all">
          <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 flex items-center justify-center mb-4">
            <Users size={22} strokeWidth={2} />
          </div>
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400 mb-1">Total Clients</p>
          <p className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">
            {data?.stats?.clients || 0}
          </p>
        </div>

        {/* Card 4: Pending Tasks */}
        <div className="relative overflow-hidden bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-6 shadow-sm hover:shadow-xl transition-all">
          <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 flex items-center justify-center mb-4">
            <CheckSquare size={22} strokeWidth={2} />
          </div>
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400 mb-1">Pending Tasks</p>
          <p className="text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">
            {data?.stats?.pending_tasks || 0}
          </p>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Recent Projects */}
        <div className="lg:col-span-2 flex flex-col">
          <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm overflow-hidden flex-1 flex flex-col">
            
            <div className="p-6 border-b border-slate-100 dark:border-white/10 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                  Recent Projects
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Your most recently updated work
                </p>
              </div>
              <Link
                to="/projects"
                className="hidden sm:inline-flex items-center justify-center px-4 py-2 bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-lg text-sm font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/10 transition-colors shadow-sm"
              >
                View All
              </Link>
            </div>

            {!data?.recent_projects || data.recent_projects.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center p-10 text-center relative">
                <div className="w-20 h-20 rounded-full bg-slate-50 dark:bg-white/5 border-2 border-dashed border-slate-200 dark:border-white/10 flex items-center justify-center mx-auto mb-6">
                  <Briefcase size={32} className="text-slate-300 dark:text-slate-600" />
                </div>
                <h4 className="text-xl font-bold text-slate-900 dark:text-white mb-2 tracking-tight">
                  No projects yet
                </h4>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-sm mx-auto font-medium">
                  Get started by creating your first project. Track progress, add tasks, and share updates with clients.
                </p>
                <Link
                  to="/projects"
                  className="inline-flex items-center justify-center px-6 py-3 text-sm font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-all shadow-md hover:shadow-lg dark:bg-white dark:text-black dark:hover:bg-slate-200"
                >
                  <Plus size={18} className="mr-2" />
                  Create Project
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-white/5">
                {data.recent_projects.map((project) => (
                  <Link
                    key={project.id}
                    to={`/projects/${project.id}`}
                    className="group flex flex-col sm:flex-row sm:items-center justify-between p-5 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors gap-4"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-violet-50 dark:bg-violet-500/10 border border-violet-100 dark:border-violet-500/20 flex items-center justify-center flex-shrink-0 group-hover:scale-105 transition-transform">
                        <FolderKanban size={18} className="text-violet-600 dark:text-violet-400" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2.5 mb-1">
                          <span className="text-base font-bold text-slate-900 dark:text-white truncate group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                            {project.name}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border ${statusStyles[project.status] || 'bg-slate-100 text-slate-600'}`}>
                            {(project.status || 'active').replace('_', ' ')}
                          </span>
                        </div>
                        {project.client && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                            <Users size={12} /> {project.client.name}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-4 sm:w-56 flex-shrink-0">
                      <div className="flex-1 w-full">
                        <div className="flex items-center justify-between text-[11px] font-bold mb-1.5">
                          <span className="text-slate-500 dark:text-slate-400">Progress</span>
                          <span className="text-slate-900 dark:text-white">{project.progress || 0}%</span>
                        </div>
                        <div className="h-1.5 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-slate-900 dark:bg-white transition-all duration-1000 rounded-full"
                            style={{ width: `${project.progress || 0}%` }}
                          />
                        </div>
                      </div>
                      <ArrowRight size={16} className="text-slate-300 dark:text-slate-600 group-hover:text-slate-900 dark:group-hover:text-white transition-colors" />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Dynamic Recent Activity */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
              <Clock size={16} className="text-slate-400" />
              Recent Activity
            </h3>
            
            <div className="relative border-l-2 border-slate-100 dark:border-white/10 ml-2.5 space-y-6 pb-2">
              {data?.recent_activities?.length > 0 ? (
                data.recent_activities.map((activity) => {
                  // Dynamically select icon and color based on action type
                  let Icon = Clock;
                  let colorClass = 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400';
                  
                  if (activity.action === 'paid') { 
                    Icon = CheckCircle2; 
                    colorClass = 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400'; 
                  } else if (activity.action === 'created' || activity.action === 'sent') { 
                    Icon = FileCheck2; 
                    colorClass = 'bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400'; 
                  } else if (activity.action === 'completed') { 
                    Icon = CheckSquare; 
                    colorClass = 'bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-400'; 
                  }

                  return (
                    <div key={activity.id} className="relative pl-6">
                      <div className={`absolute -left-[11px] top-0.5 w-5 h-5 rounded-full border-2 border-white dark:border-[#121214] flex items-center justify-center ${colorClass}`}>
                        <Icon size={10} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900 dark:text-white">{activity.description}</p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{activity.time_ago}</p>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="pl-4 text-sm text-slate-500 dark:text-slate-400 font-medium">
                  No recent activity yet.
                </div>
              )}
            </div>
          </div>

          {/* Quick Actions Card */}
          <div className="bg-slate-900 dark:bg-[#121214] border border-slate-800 dark:border-white/10 rounded-2xl p-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-violet-500/20 blur-[50px] rounded-full pointer-events-none" />
            <h3 className="text-base font-bold text-white mb-2 relative z-10">Need help getting started?</h3>
            <p className="text-xs text-slate-400 mb-5 relative z-10">Check out our quick guide to set up your first client portal in under 60 seconds.</p>
            <button className="w-full py-2.5 bg-white/10 hover:bg-white/20 text-white text-sm font-bold rounded-lg transition-colors relative z-10 border border-white/10">
              Read Guide
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}