import { useState, useEffect, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  FolderKanban,
  Calendar,
  User,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  Pencil,
  Trash2,
  Share2,
  Copy,
  Plus,
  MessageSquare,
  AlertCircle,
  FileText,
  Image as ImageIcon,
  FileArchive,
  File as FileIcon,
  Download,
  X,
  Upload,
  ListPlus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../components/ui/Modal';
import ConfirmModal from '../components/ui/ConfirmModal';
import { projectsApi } from '../api/projects';
import { getErrorMessage } from '../utils/errors';
import { tasksApi } from '../api/tasks';
import { clientsApi } from '../api/clients';
import { attachmentsApi } from '../api/attachments';

const statusIcon = { todo: Circle, doing: Clock, done: CheckCircle2 };
const statusColor = {
  todo: 'text-slate-400',
  doing: 'text-amber-500',
  done: 'text-emerald-500',
};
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

const emptyProjectForm = { name: '', client_id: '', description: '', status: 'active', progress: 0, deadline: '' };
const emptyTaskForm = { title: '', description: '', status: 'todo', due_date: '' };

export default function ProjectDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [project, setProject] = useState(null);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Edit project
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [form, setForm] = useState(emptyProjectForm);
  const [submitting, setSubmitting] = useState(false);

  // Delete project
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Share
  const [showShare, setShowShare] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);

  // Clear feedback
  const [clearFeedbackOpen, setClearFeedbackOpen] = useState(false);
  const [clearingFeedback, setClearingFeedback] = useState(false);

  // Task modal
  const [isTaskOpen, setIsTaskOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskForm, setTaskForm] = useState(emptyTaskForm);
  const [taskSubmitting, setTaskSubmitting] = useState(false);

  // Task delete
  const [taskDeleteTarget, setTaskDeleteTarget] = useState(null);
  const [taskDeleting, setTaskDeleting] = useState(false);

  // Upload
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [attachmentDeleteTarget, setAttachmentDeleteTarget] = useState(null);
  const [attachmentDeleting, setAttachmentDeleting] = useState(false);
  const [downloadingId, setDownloadingId] = useState(null);

  const fetchAll = async () => {
    setLoading(true);
    setError(null);
    try {
      const [projectData, clientsData] = await Promise.all([
        projectsApi.get(id),
        clientsApi.list().catch(() => []),
      ]);
      setProject(projectData);
      setClients(Array.isArray(clientsData) ? clientsData : []);
    } catch (err) {
      setError(err.response?.status === 404 ? 'Project not found.' : 'Failed to load project.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // ============= EDIT PROJECT =============
  const openEdit = () => {
    if (!project) return;
    setForm({
      name: project.name || '',
      client_id: project.client_id || '',
      description: project.description || '',
      status: project.status || 'active',
      progress: project.progress || 0,
      deadline: project.deadline ? project.deadline.split('T')[0] : '',
    });
    setIsEditOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        name: form.name,
        client_id: form.client_id || null,
        description: form.description || null,
        status: form.status,
        progress: parseInt(form.progress, 10) || 0,
        deadline: form.deadline || null,
      };
      const updated = await projectsApi.update(project.id, payload);
      setProject((prev) => ({ ...prev, ...updated }));
      toast.success('Project updated');
      setIsEditOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update project'));
    } finally {
      setSubmitting(false);
    }
  };

  // ============= DELETE PROJECT =============
  const handleDeleteConfirm = async () => {
    setDeleting(true);
    try {
      await projectsApi.delete(project.id);
      toast.success('Project deleted');
      navigate('/projects');
    } catch (err) {
      toast.error('Failed to delete project');
      setDeleting(false);
    }
  };

  // ============= SHARE =============
  const handleShare = async () => {
    setShareLoading(true);
    try {
      const res = await projectsApi.share(project.id);
      setProject((prev) => ({ ...prev, share_token: res.share_token, is_public: res.is_public }));
      setShowShare(true);
    } catch (err) {
      toast.error('Failed to generate share link');
    } finally {
      setShareLoading(false);
    }
  };

  const handleUnshare = async () => {
    setShareLoading(true);
    try {
      await projectsApi.unshare(project.id);
      setProject((prev) => ({ ...prev, is_public: false }));
      toast.success('Sharing disabled');
      setShowShare(false);
    } catch (err) {
      toast.error('Failed to disable sharing');
    } finally {
      setShareLoading(false);
    }
  };

  const copyShareLink = () => {
    if (!project?.share_token) return;
    const url = `${window.location.origin}/p/${project.share_token}`;
    navigator.clipboard.writeText(url).then(() => toast.success('Link copied')).catch(() => toast.error('Failed to copy'));
  };

  // ============= CLEAR FEEDBACK =============
  const handleClearFeedback = async () => {
    setClearingFeedback(true);
    try {
      await projectsApi.clearFeedback(project.id);
      setProject((prev) => ({ ...prev, client_feedback: null, client_approved: null, client_feedback_at: null }));
      toast.success('Feedback cleared');
      setClearFeedbackOpen(false);
    } catch (err) {
      toast.error('Failed to clear feedback');
    } finally {
      setClearingFeedback(false);
    }
  };

  // ============= TASK ADD/EDIT =============
  const openAddTask = () => {
    setEditingTask(null);
    setTaskForm(emptyTaskForm);
    setIsTaskOpen(true);
  };

  const openEditTask = (task) => {
    setEditingTask(task);
    setTaskForm({
      title: task.title || '',
      description: task.description || '',
      status: task.status || 'todo',
      due_date: task.due_date ? task.due_date.split('T')[0] : '',
    });
    setIsTaskOpen(true);
  };

  const handleTaskSubmit = async (e) => {
    e.preventDefault();
    setTaskSubmitting(true);
    try {
      const payload = {
        title: taskForm.title,
        description: taskForm.description || null,
        status: taskForm.status,
        due_date: taskForm.due_date || null,
      };

      if (editingTask) {
        const updated = await tasksApi.update(editingTask.id, payload);
        setProject((prev) => ({ ...prev, tasks: (prev.tasks || []).map((t) => (t.id === editingTask.id ? { ...t, ...updated } : t)) }));
        toast.success('Task updated');
      } else {
        const created = await tasksApi.create(project.id, payload);
        setProject((prev) => ({ ...prev, tasks: [...(prev.tasks || []), created] }));
        toast.success('Task added');
      }
      setIsTaskOpen(false);
      setEditingTask(null);
      setTaskForm(emptyTaskForm);
    } catch (err) {
      toast.error('Failed to save task');
    } finally {
      setTaskSubmitting(false);
    }
  };

  const handleTaskDelete = async () => {
    if (!taskDeleteTarget) return;
    setTaskDeleting(true);
    try {
      await tasksApi.delete(taskDeleteTarget.id);
      setProject((prev) => ({ ...prev, tasks: (prev.tasks || []).filter((t) => t.id !== taskDeleteTarget.id) }));
      toast.success('Task deleted');
      setTaskDeleteTarget(null);
    } catch (err) {
      toast.error('Failed to delete task');
    } finally {
      setTaskDeleting(false);
    }
  };

  // ============= FILE UPLOAD =============
  const handleFileSelect = () => fileInputRef.current?.click();

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File too large. Max 10 MB.');
      e.target.value = '';
      return;
    }
    setUploading(true);
    setUploadProgress(0);
    try {
      const uploaded = await attachmentsApi.upload(project.id, file, setUploadProgress);
      setProject((prev) => ({ ...prev, attachments: [uploaded, ...(prev.attachments || [])] }));
      toast.success('File uploaded');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to upload file'));
    } finally {
      setUploading(false);
      setUploadProgress(0);
      e.target.value = '';
    }
  };

  // ============= FILE DOWNLOAD =============
  const handleFileDownload = async (file) => {
    if (downloadingId) return;
    setDownloadingId(file.id);
    try {
      await attachmentsApi.download({ id: file.id, name: file.name || file.original_name || 'file' });
    } catch (err) {
      toast.error('Failed to download file');
    } finally {
      setDownloadingId(null);
    }
  };

  // ============= FILE DELETE =============
  const handleAttachmentDelete = async () => {
    if (!attachmentDeleteTarget) return;
    setAttachmentDeleting(true);
    try {
      await attachmentsApi.delete(attachmentDeleteTarget.id);
      setProject((prev) => ({ ...prev, attachments: (prev.attachments || []).filter((a) => a.id !== attachmentDeleteTarget.id) }));
      toast.success('File deleted');
      setAttachmentDeleteTarget(null);
    } catch (err) {
      toast.error('Failed to delete file');
    } finally {
      setAttachmentDeleting(false);
    }
  };

  // ============= LOADING / ERROR =============
  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 size={32} className="text-violet-500 animate-spin" /></div>;
  }

  if (error || !project) {
    return (
      <div className="text-center py-20">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-500/10 flex items-center justify-center mx-auto mb-4 border border-rose-100 dark:border-rose-500/20">
          <FolderKanban size={28} className="text-rose-500" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">{error || 'Project not found'}</h2>
        <Link to="/projects" className="inline-flex items-center justify-center px-5 py-2.5 mt-4 text-sm font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 dark:bg-[#121214] dark:text-slate-300 dark:border-white/10 dark:hover:bg-white/5 transition-all shadow-sm">
          Back to Projects
        </Link>
      </div>
    );
  }

  // ============= COMPUTED =============
  const tasksArray = Array.isArray(project.tasks) ? project.tasks : [];
  const attachmentsArray = Array.isArray(project.attachments) ? project.attachments : [];
  const doneCount = tasksArray.filter((t) => t.status === 'done').length;
  const progress = tasksArray.length > 0 ? Math.round((doneCount / tasksArray.length) * 100) : project.progress || 0;
  const formattedDeadline = project.deadline ? new Date(project.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
  const hasFeedback = !!project.client_feedback_at;
  const shareUrl = project.share_token ? `${window.location.origin}/p/${project.share_token}` : '';

  return (
    <div className="max-w-6xl mx-auto font-sans pb-12">
      {/* Back */}
      <Link to="/projects" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors mb-6">
        <ArrowLeft size={16} strokeWidth={2.5} /> Back to Projects
      </Link>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 flex items-center justify-center shadow-sm">
            <FolderKanban size={24} className="text-violet-600 dark:text-violet-400" />
          </div>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {project.name}
              </h1>
              <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider border ${projectStatusStyles[project.status]}`}>
                {(project.status || 'active').replace('_', ' ')}
              </span>
            </div>
            <p className="text-base font-medium text-slate-500 dark:text-slate-400">
              {project.client?.name || 'No client assigned'}
            </p>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={openEdit} className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 dark:bg-[#121214] dark:text-slate-300 dark:border-white/10 dark:hover:bg-white/5 transition-all shadow-sm">
            <Pencil size={16} className="mr-2" /> Edit
          </button>
          <button onClick={handleShare} disabled={shareLoading} className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 dark:bg-[#121214] dark:text-slate-300 dark:border-white/10 dark:hover:bg-white/5 transition-all shadow-sm">
            <Share2 size={16} className="mr-2" /> Share
          </button>
          <button onClick={() => setShowDelete(true)} className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-bold text-rose-600 bg-rose-50 rounded-xl hover:bg-rose-100 transition-all dark:text-rose-400 dark:bg-rose-500/10 dark:hover:bg-rose-500/20">
            <Trash2 size={16} className="mr-2" /> Delete
          </button>
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <User size={16} className="text-slate-400" />
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Client</p>
          </div>
          <p className="text-base font-bold text-slate-900 dark:text-white truncate">{project.client?.name || '—'}</p>
        </div>
        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Calendar size={16} className="text-slate-400" />
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Deadline</p>
          </div>
          <p className="text-base font-bold text-slate-900 dark:text-white">{formattedDeadline}</p>
        </div>
        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <CheckCircle2 size={16} className="text-slate-400" />
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Progress</p>
          </div>
          <p className="text-base font-bold text-slate-900 dark:text-white tabular-nums">{progress}% <span className="text-slate-400 font-medium text-sm">({doneCount}/{tasksArray.length} tasks)</span></p>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-6 shadow-sm mb-8">
        <div className="flex items-center justify-between mb-4">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Overall Progress</span>
          <span className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">{progress}%</span>
        </div>
        <div className="h-2 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
          <div className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all duration-1000 rounded-full" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Client Feedback Card */}
      {hasFeedback && (
        <div className="mb-8">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <MessageSquare size={18} className="text-slate-400" /> Client Feedback
          </h2>
          <div className={`border rounded-2xl p-6 shadow-sm ${project.client_approved ? 'bg-emerald-50/50 dark:bg-emerald-500/5 border-emerald-200 dark:border-emerald-500/20' : 'bg-amber-50/50 dark:bg-amber-500/5 border-amber-200 dark:border-amber-500/20'}`}>
            <div className="flex items-start gap-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 border ${project.client_approved ? 'bg-emerald-100 text-emerald-600 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/30' : 'bg-amber-100 text-amber-600 border-amber-200 dark:bg-amber-500/20 dark:text-amber-400 dark:border-amber-500/30'}`}>
                {project.client_approved ? <CheckCircle2 size={24} /> : <AlertCircle size={24} />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-4 mb-2">
                  <div>
                    <p className={`text-base font-extrabold ${project.client_approved ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                      {project.client_approved ? 'Client approved this project' : 'Client requested changes'}
                    </p>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
                      Submitted on {new Date(project.client_feedback_at).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })}
                    </p>
                  </div>
                  <button onClick={() => setClearFeedbackOpen(true)} className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors" title="Clear feedback">
                    <X size={18} />
                  </button>
                </div>
                {project.client_feedback && (
                  <div className="mt-4 p-4 rounded-xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10">
                    <p className="text-sm font-medium text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{project.client_feedback}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Description */}
      {project.description && (
        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-6 shadow-sm mb-8">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-2">
            <FileText size={14} /> Description
          </p>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
            {project.description}
          </p>
        </div>
      )}

      {/* Tasks Section */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Tasks <span className="text-slate-400 font-medium text-sm ml-1">({tasksArray.length})</span>
          </h2>
          <button onClick={openAddTask} className="inline-flex items-center justify-center px-4 py-2 text-sm font-bold text-violet-600 bg-violet-50 rounded-xl hover:bg-violet-100 dark:text-violet-400 dark:bg-violet-500/10 dark:hover:bg-violet-500/20 transition-all">
            <Plus size={16} className="mr-1.5" strokeWidth={2.5} /> Add Task
          </button>
        </div>

        {tasksArray.length === 0 ? (
          <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl py-16 text-center shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 size={28} className="text-slate-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">No tasks yet</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mb-6">Add your first task to start tracking progress.</p>
            <button onClick={openAddTask} className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200 transition-all shadow-md">
              <Plus size={16} className="mr-2" /> Add First Task
            </button>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm overflow-hidden">
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {tasksArray.map((task) => {
                const Icon = statusIcon[task.status] || Circle;
                return (
                  <div key={task.id} className="group flex items-center justify-between p-4 sm:px-6 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 ${statusColor[task.status]}`}>
                        <Icon size={16} strokeWidth={2.5} />
                      </div>
                      <div className="min-w-0">
                        <p className={`text-sm font-bold truncate ${task.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-900 dark:text-white'}`}>
                          {task.title}
                        </p>
                        {task.due_date && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium mt-1">Due {new Date(task.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`hidden sm:inline-flex px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border ${task.status === 'done' ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20' : task.status === 'doing' ? 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20' : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-white/10 dark:text-slate-300 dark:border-white/10'}`}>
                        {task.status.replace('_', ' ')}
                      </span>
                      <div className="flex items-center gap-1 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => openEditTask(task)} className="p-2 rounded-lg text-slate-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-500/10 transition-colors">
                          <Pencil size={16} strokeWidth={2} />
                        </button>
                        <button onClick={() => setTaskDeleteTarget(task)} className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors">
                          <Trash2 size={16} strokeWidth={2} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Files Section */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Files <span className="text-slate-400 font-medium text-sm ml-1">({attachmentsArray.length})</span>
          </h2>
          <button onClick={handleFileSelect} disabled={uploading} className="inline-flex items-center justify-center px-4 py-2 text-sm font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 dark:bg-[#121214] dark:text-slate-300 dark:border-white/10 dark:hover:bg-white/5 transition-all shadow-sm disabled:opacity-50">
            {uploading ? <><Loader2 size={16} className="mr-2 animate-spin" /> Uploading {uploadProgress}%</> : <><Upload size={16} className="mr-2" /> Upload File</>}
          </button>
        </div>

        <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.csv,.zip,.rar,.7z,.gz" />

        {attachmentsArray.length === 0 ? (
          <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl py-16 text-center shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 flex items-center justify-center mx-auto mb-4">
              <Upload size={28} className="text-slate-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">No files yet</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mb-6">Upload images, PDFs, or documents to share with your client.</p>
            <button onClick={handleFileSelect} className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200 transition-all shadow-md">
              <Upload size={16} className="mr-2" /> Upload First File
            </button>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm overflow-hidden">
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {attachmentsArray.map((file) => {
                const Icon = getFileIcon(file.mime_type);
                const isDownloading = downloadingId === file.id;
                return (
                  <div key={file.id} className="group flex items-center gap-4 p-4 sm:px-6 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center flex-shrink-0 group-hover:bg-violet-50 dark:group-hover:bg-violet-500/10 transition-colors">
                      <Icon size={18} className="text-slate-500 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                        {file.name || file.original_name}
                      </p>
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1">
                        {formatBytes(file.size)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => handleFileDownload(file)} disabled={isDownloading} className="p-2 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-white/10 transition-colors disabled:opacity-50">
                        {isDownloading ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} strokeWidth={2} />}
                      </button>
                      <button onClick={() => setAttachmentDeleteTarget(file)} className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-500/10 transition-colors">
                        <Trash2 size={16} strokeWidth={2} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ========== MODALS ========== */}

      {/* Edit Project Modal */}
      <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title="Edit Project" description="Change the details, status or deadline." icon={Pencil}>
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Project Name *</label>
            <input type="text" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20" required />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Client</label>
            <select value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })} className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20">
              <option value="">— No client —</option>
              {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Description</label>
            <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 min-h-[80px] resize-none" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20">
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="on_hold">On Hold</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Progress (%)</label>
              <input type="number" min="0" max="100" value={tasksArray.length ? progress : form.progress} disabled={tasksArray.length > 0} onChange={(e) => setForm({ ...form, progress: e.target.value })} className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 disabled:opacity-60" />
              {tasksArray.length > 0 && (
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">Set automatically from the tasks.</p>
              )}
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Deadline</label>
            <input type="date" value={form.deadline} onChange={(e) => setForm({ ...form, deadline: e.target.value })} className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setIsEditOpen(false)} className="flex-1 py-3 rounded-xl text-sm font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 dark:bg-transparent dark:text-slate-300 dark:border-white/10 dark:hover:bg-white/5 transition-all" disabled={submitting}>Cancel</button>
            <button type="submit" className="flex-1 py-3 rounded-xl text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200 transition-all shadow-md" disabled={submitting}>{submitting ? 'Saving...' : 'Save Changes'}</button>
          </div>
        </form>
      </Modal>

      {/* Share Modal */}
      <Modal isOpen={showShare} onClose={() => setShowShare(false)} title="Share with your client" description="Anyone with this link can see progress, tasks and files, and approve the work. No account needed." icon={Share2}>
        <div className="space-y-4">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Share this link with your client so they can view the project progress and give feedback.</p>
          <div className="flex items-center gap-2 p-2 bg-slate-50 dark:bg-white/5 rounded-xl border border-slate-200 dark:border-white/10">
            <input type="text" value={shareUrl} readOnly className="flex-1 bg-transparent px-2 text-sm font-mono font-medium text-slate-700 dark:text-slate-300 outline-none truncate" />
            <button onClick={copyShareLink} className="p-2.5 rounded-lg bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/10 transition-colors shadow-sm" title="Copy link"><Copy size={16} /></button>
          </div>
          <div className="flex gap-3 pt-2">
            <button onClick={handleUnshare} disabled={shareLoading} className="flex-1 py-3 rounded-xl text-sm font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 dark:text-rose-400 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 transition-all">Stop Sharing</button>
            <button onClick={() => setShowShare(false)} className="flex-1 py-3 rounded-xl text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200 transition-all shadow-md">Done</button>
          </div>
        </div>
      </Modal>

      {/* Task Modal */}
      <Modal isOpen={isTaskOpen} onClose={() => { setIsTaskOpen(false); setEditingTask(null); setTaskForm(emptyTaskForm); }} title={editingTask ? 'Edit Task' : 'Add Task'} description={editingTask ? 'Update the task, its status or due date.' : 'Break the project into a step you can tick off.'} icon={editingTask ? Pencil : ListPlus}>
        <form onSubmit={handleTaskSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Title *</label>
            <input type="text" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20" placeholder="Task title" required />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Description</label>
            <textarea value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 min-h-[80px] resize-none" placeholder="Optional details..." />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Status</label>
              <select value={taskForm.status} onChange={(e) => setTaskForm({ ...taskForm, status: e.target.value })} className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20">
                <option value="todo">To Do</option>
                <option value="doing">In Progress</option>
                <option value="done">Completed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Due Date</label>
              <input type="date" value={taskForm.due_date} onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })} className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20" />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => { setIsTaskOpen(false); setEditingTask(null); setTaskForm(emptyTaskForm); }} className="flex-1 py-3 rounded-xl text-sm font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 dark:bg-transparent dark:text-slate-300 dark:border-white/10 dark:hover:bg-white/5 transition-all" disabled={taskSubmitting}>Cancel</button>
            <button type="submit" className="flex-1 py-3 rounded-xl text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200 transition-all shadow-md" disabled={taskSubmitting}>{taskSubmitting ? 'Saving...' : editingTask ? 'Update Task' : 'Add Task'}</button>
          </div>
        </form>
      </Modal>

      {/* Confirm Modals */}
      <ConfirmModal isOpen={showDelete} onClose={() => setShowDelete(false)} onConfirm={handleDeleteConfirm} title="Delete Project" description={`Are you sure you want to delete "${project.name}"? All tasks and attachments will be lost. This cannot be undone.`} confirmText="Delete Project" loading={deleting} variant="danger" />
      <ConfirmModal isOpen={clearFeedbackOpen} onClose={() => setClearFeedbackOpen(false)} onConfirm={handleClearFeedback} title="Clear Feedback" description="This will remove the client's feedback. The client can submit a new response from the public share link." confirmText="Clear Feedback" loading={clearingFeedback} variant="danger" />
      <ConfirmModal isOpen={!!taskDeleteTarget} onClose={() => setTaskDeleteTarget(null)} onConfirm={handleTaskDelete} title="Delete Task" description={`Delete task "${taskDeleteTarget?.title}"?`} confirmText="Delete Task" loading={taskDeleting} variant="danger" />
      <ConfirmModal isOpen={!!attachmentDeleteTarget} onClose={() => setAttachmentDeleteTarget(null)} onConfirm={handleAttachmentDelete} title="Delete File" description={`Delete "${attachmentDeleteTarget?.name || attachmentDeleteTarget?.original_name}"? This cannot be undone.`} confirmText="Delete File" loading={attachmentDeleting} variant="danger" />
    </div>
  );
}