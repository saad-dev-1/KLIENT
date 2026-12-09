import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  Calendar,
  User,
  FolderKanban,
  FileText,
  Image as ImageIcon,
  FileArchive,
  File as FileIcon,
  Download,
  AlertCircle,
  MessageSquare,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { publicProjectsApi } from '../api/publicApi';

const statusIcon = { todo: Circle, doing: Clock, done: CheckCircle2 };
const statusColor = { todo: 'text-slate-400', doing: 'text-amber-500', done: 'text-emerald-500' };

const projectStatusStyles = {
  active: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/10 dark:text-violet-400 dark:border-violet-500/20',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20',
  on_hold: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20',
};

function formatBytes(bytes) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function getFileIcon(mimeType) {
  if (!mimeType) return FileIcon;
  if (mimeType.startsWith('image/')) return ImageIcon;
  if (mimeType.includes('zip') || mimeType.includes('rar') || mimeType.includes('tar')) return FileArchive;
  if (mimeType.includes('pdf') || mimeType.includes('document') || mimeType.includes('text')) return FileText;
  return FileIcon;
}

export default function PublicProject() {
  const { token } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [feedback, setFeedback] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [feedbackApproved, setFeedbackApproved] = useState(null);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [submitting, setSubmitting] = useState(false);


  const fetchProject = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await publicProjectsApi.get(token);
      setData(response);
      setFeedback(response.feedback || null);
    } catch (err) {
      setError(err.response?.status === 404 ? 'This project link is invalid or has been disabled.' : 'Failed to load project.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProject();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleChooseApprove = () => { setFeedbackApproved(true); setShowForm(true); setFeedbackComment(''); };
  const handleChooseChanges = () => { setFeedbackApproved(false); setShowForm(true); setFeedbackComment(''); };
  const handleCancelForm = () => { setShowForm(false); setFeedbackApproved(null); setFeedbackComment(''); };

  const handleSubmitFeedback = async (e) => {
    e.preventDefault();
    if (!feedbackApproved) {
      toast.error('Please choose Approve or Request Changes');
      return;
    }
    if (!feedbackApproved && !feedbackComment.trim()) {
      toast.error('Please describe the changes you would like');
      return;
    }

    setSubmitting(true);
    try {
      const response = await publicProjectsApi.submitFeedback(token, {
        approved: feedbackApproved,
        feedback: feedbackComment.trim() || null,
      });
      setFeedback(response.feedback);
      setShowForm(false);
      setFeedbackApproved(null);
      setFeedbackComment('');
      toast.success('Thank you for your feedback!');
    } catch (err) {
      const errors = err.response?.data?.errors;
      toast.error(errors ? Object.values(errors)[0][0] : 'Failed to submit feedback');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#09090B] flex items-center justify-center">
        <Loader2 size={32} className="text-violet-500 animate-spin" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#09090B] flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-500/20 flex items-center justify-center mx-auto mb-6">
            <FolderKanban size={28} className="text-rose-500" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900 dark:text-white mb-2 tracking-tight">
            Link not available
          </h1>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mb-8">
            {error || 'This project link is invalid or has been disabled.'}
          </p>
          <Link to="/" className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200 transition-all shadow-md">
            Go to Klient
          </Link>
        </div>
      </div>
    );
  }

  const { project, tasks, files, owner } = data;
  // Pro accounts show their own name here instead of Klient's.
  const branded = data.show_branding !== false;
  const tasksArray = Array.isArray(tasks) ? tasks : [];
  const filesArray = Array.isArray(files) ? files : [];
  const doneCount = tasksArray.filter((t) => t.status === 'done').length;
  const progress = tasksArray.length > 0 ? Math.round((doneCount / tasksArray.length) * 100) : project.progress || 0;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#09090B] text-slate-900 dark:text-white font-sans">
      {/* Top Bar */}
      <header className="border-b border-slate-200 dark:border-white/10 bg-white/80 dark:bg-[#09090B]/80 backdrop-blur-xl sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {branded ? (
            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="relative">
                <div className="absolute inset-0 bg-violet-600 blur-md opacity-30 group-hover:opacity-50 transition-opacity" />
                <img src="/logo.svg" alt="Klient" className="w-8 h-8 rounded-lg relative z-10 border border-slate-200 dark:border-white/10" />
              </div>
              <span className="text-base font-bold tracking-tight">Klient</span>
            </Link>
          ) : (
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white text-sm font-bold shadow-md">
                {owner?.name?.charAt(0).toUpperCase() || 'K'}
              </div>
              <span className="text-base font-bold tracking-tight">{owner?.name || 'Project portal'}</span>
            </div>
          )}

          {branded && <Link to="/register" className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors bg-slate-100 dark:bg-white/5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10">
            Powered by Klient <ArrowRight size={12} />
          </Link>}
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        
        {/* Project Header */}
        <div className="mb-10">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-4">
            <div className="flex-1 min-w-0">
              <div className="inline-flex items-center gap-2 mb-3">
                <div className="w-2 h-2 rounded-full bg-violet-500 animate-pulse" />
                <span className="text-[11px] font-bold uppercase tracking-wider text-violet-600 dark:text-violet-400">
                  Shared Project
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-3 break-words">
                {project.name}
              </h1>
              {project.description && (
                <p className="text-base text-slate-500 dark:text-slate-400 font-medium max-w-2xl leading-relaxed">
                  {project.description}
                </p>
              )}
            </div>
            <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider border flex-shrink-0 self-start ${projectStatusStyles[project.status] || projectStatusStyles.active}`}>
              {(project.status || 'active').replace('_', ' ')}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 mt-6 text-sm font-medium text-slate-500 dark:text-slate-400">
            {owner?.name && (
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center">
                  <User size={14} className="text-slate-500 dark:text-slate-400" />
                </div>
                <span>Managed by <span className="font-bold text-slate-900 dark:text-white">{owner.name}</span></span>
              </div>
            )}
            {project.deadline && (
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center">
                  <Calendar size={14} className="text-slate-500 dark:text-slate-400" />
                </div>
                <span>Due <span className="font-bold text-slate-900 dark:text-white">{new Date(project.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span></span>
              </div>
            )}
          </div>
        </div>

        {/* Progress Card */}
        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-6 sm:p-8 shadow-sm mb-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-violet-500/5 blur-[80px] rounded-full pointer-events-none" />
          
          <div className="relative z-10">
            <div className="flex items-start justify-between mb-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Overall Progress
                </p>
                <p className="text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">
                  {progress}%
                </p>
              </div>
              <div className="text-right">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                  Tasks Completed
                </p>
                <p className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums">
                  {doneCount} <span className="text-slate-400 text-lg">/ {tasksArray.length}</span>
                </p>
              </div>
            </div>
            <div className="h-3 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all duration-1000 rounded-full"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* Two Column Layout: Tasks + Files */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          
          {/* Tasks Column */}
          <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 dark:border-white/5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                Tasks
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {tasksArray.length} task{tasksArray.length !== 1 ? 's' : ''} in this project
              </p>
            </div>

            {tasksArray.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-12 h-12 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 size={20} className="text-slate-400" />
                </div>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  No tasks added yet.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-white/5">
                {tasksArray.map((task) => {
                  const Icon = statusIcon[task.status] || Circle;
                  return (
                    <div key={task.id} className="flex items-start gap-3 p-4 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 ${statusColor[task.status]}`}>
                        <Icon size={14} strokeWidth={2.5} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className={`text-sm font-bold ${task.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-900 dark:text-white'}`}>
                          {task.title}
                        </p>
                        {task.due_date && (
                          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
                            Due {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Files Column */}
          <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 dark:border-white/5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
                Files
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                {filesArray.length} file{filesArray.length !== 1 ? 's' : ''} available
              </p>
            </div>

            {filesArray.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-12 h-12 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 flex items-center justify-center mx-auto mb-3">
                  <FileIcon size={20} className="text-slate-400" />
                </div>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  No files uploaded yet.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-white/5">
                {filesArray.map((file) => {
                  const Icon = getFileIcon(file.mime_type);
                  return (
                    <a
                      key={file.id}
                      href={file.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-3 p-4 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors group"
                    >
                      <div className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center flex-shrink-0 group-hover:bg-violet-50 dark:group-hover:bg-violet-500/10 group-hover:border-violet-200 transition-colors">
                        <Icon size={16} className="text-slate-500 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {file.name}
                        </p>
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                          {formatBytes(file.size)}
                        </p>
                      </div>
                      <div className="p-2 rounded-lg text-slate-400 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                        <Download size={16} strokeWidth={2} />
                      </div>
                    </a>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Feedback Section */}
        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm overflow-hidden mb-8">
          <div className="p-6 border-b border-slate-100 dark:border-white/5 flex items-center gap-2">
            <MessageSquare size={18} className="text-slate-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight">
              Your Feedback
            </h2>
          </div>

          {feedback?.submitted_at ? (
            /* Already submitted */
            <div className="p-6">
              <div className={`flex items-start gap-4 p-5 rounded-xl border ${feedback.approved ? 'bg-emerald-50/50 dark:bg-emerald-500/5 border-emerald-200 dark:border-emerald-500/20' : 'bg-amber-50/50 dark:bg-amber-500/5 border-amber-200 dark:border-amber-500/20'}`}>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 border ${feedback.approved ? 'bg-emerald-100 text-emerald-600 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/30' : 'bg-amber-100 text-amber-600 border-amber-200 dark:bg-amber-500/20 dark:text-amber-400 dark:border-amber-500/30'}`}>
                  {feedback.approved ? <CheckCircle2 size={24} /> : <AlertCircle size={24} />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-base font-extrabold mb-1 ${feedback.approved ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                    {feedback.approved ? 'You approved this project' : 'You requested changes'}
                  </p>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Submitted on {new Date(feedback.submitted_at).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })}
                  </p>
                  {feedback.comment && (
                    <div className="mt-4 p-4 rounded-xl bg-white dark:bg-[#0F0F11] border border-slate-200 dark:border-white/10">
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words leading-relaxed">
                        {feedback.comment}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            /* Not submitted yet */
            <div className="p-6">
              {!showForm ? (
                <>
                  <div className="mb-6">
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2 tracking-tight">
                      Are you happy with this project?
                    </h3>
                    <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                      Let us know by approving the project or requesting changes.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button
                      type="button"
                      onClick={handleChooseApprove}
                      className="flex flex-col items-start gap-3 p-5 rounded-xl border-2 border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-500/5 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 hover:border-emerald-400 dark:hover:border-emerald-500/50 transition-all group text-left"
                    >
                      <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <CheckCircle2 size={20} strokeWidth={2.5} />
                      </div>
                      <div>
                        <p className="text-base font-bold text-emerald-700 dark:text-emerald-400">Approve Project</p>
                        <p className="text-xs font-medium text-emerald-600/70 dark:text-emerald-400/70 mt-1">Everything looks good</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={handleChooseChanges}
                      className="flex flex-col items-start gap-3 p-5 rounded-xl border-2 border-amber-200 dark:border-amber-500/30 bg-amber-50/50 dark:bg-amber-500/5 hover:bg-amber-50 dark:hover:bg-amber-500/10 hover:border-amber-400 dark:hover:border-amber-500/50 transition-all group text-left"
                    >
                      <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <AlertCircle size={20} strokeWidth={2.5} />
                      </div>
                      <div>
                        <p className="text-base font-bold text-amber-700 dark:text-amber-400">Request Changes</p>
                        <p className="text-xs font-medium text-amber-600/70 dark:text-amber-400/70 mt-1">Something needs fixing</p>
                      </div>
                    </button>
                  </div>
                </>
              ) : (
                <form onSubmit={handleSubmitFeedback}>
                  <div className={`flex items-center gap-3 mb-5 p-4 rounded-xl border ${feedbackApproved ? 'bg-emerald-50/50 dark:bg-emerald-500/5 border-emerald-200 dark:border-emerald-500/20' : 'bg-amber-50/50 dark:bg-amber-500/5 border-amber-200 dark:border-amber-500/20'}`}>
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${feedbackApproved ? 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400' : 'bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400'}`}>
                      {feedbackApproved ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
                    </div>
                    <p className={`flex-1 text-sm font-bold ${feedbackApproved ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                      {feedbackApproved ? 'Approving this project' : 'Requesting changes'}
                    </p>
                    <button type="button" onClick={handleCancelForm} className="text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white underline transition-colors">
                      Change
                    </button>
                  </div>

                  <div className="mb-5">
                    <label className="block text-xs font-bold mb-2 uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {feedbackApproved ? 'Add a comment (optional)' : 'What needs to change?'}
                    </label>
                    <textarea
                      value={feedbackComment}
                      onChange={(e) => setFeedbackComment(e.target.value)}
                      className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 min-h-[120px] resize-none"
                      placeholder={feedbackApproved ? 'Any final thoughts...' : 'Please describe the changes you would like...'}
                      required={!feedbackApproved}
                    />
                  </div>

                  <div className="flex gap-3">
                    <button type="button" onClick={handleCancelForm} disabled={submitting} className="flex-1 py-3 rounded-xl text-sm font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 dark:bg-transparent dark:text-slate-300 dark:border-white/10 dark:hover:bg-white/5 transition-all">
                      Cancel
                    </button>
                    <button type="submit" disabled={submitting} className="flex-1 py-3 rounded-xl text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200 transition-all shadow-md flex items-center justify-center gap-2">
                      {submitting ? <><Loader2 size={16} className="animate-spin" /> Submitting...</> : 'Submit Feedback'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>

        {/* Footer CTA (Free plan only) */}
        {branded && <div className="text-center py-12 border-t border-slate-200 dark:border-white/10">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 shadow-sm mb-4">
            <Sparkles size={14} className="text-violet-500" />
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Made with Klient</span>
          </div>
          <p className="text-base font-medium text-slate-500 dark:text-slate-400 mb-4">
            Want a portal like this for your clients?
          </p>
          <Link
            to="/register"
            className="inline-flex items-center justify-center px-6 py-3 text-sm font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200 transition-all shadow-md hover:-translate-y-0.5 group"
          >
            Get started with Klient
            <ArrowRight size={16} className="ml-2 group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>}
      </main>
    </div>
  );
}