import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  FolderKanban,
  Pencil,
  Trash2,
  Loader2,
  Users,
  Calendar,
  ArrowRight,
  FolderPlus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../components/ui/Modal';
import ConfirmModal from '../components/ui/ConfirmModal';
import { projectsApi } from '../api/projects';
import { clientsApi } from '../api/clients';
import { getErrorMessage, isPlanLimit } from '../utils/errors';
import { ListSkeleton } from '../components/ui/Skeleton';

const statusStyles = {
  active: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/10 dark:text-violet-400 dark:border-violet-500/20',
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20',
  on_hold: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20',
};

const emptyForm = {
  name: '',
  client_id: '',
  deadline: '',
  description: '',
  status: 'active',
  progress: 0,
};

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [projectsData, clientsData] = await Promise.all([
        projectsApi.list(),
        clientsApi.list(),
      ]);
      setProjects(Array.isArray(projectsData) ? projectsData : []);
      setClients(Array.isArray(clientsData) ? clientsData : []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load projects'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Links such as /projects?new=1&client=5 open the create form.
  useEffect(() => {
    if (!searchParams.has('new')) return;
    setEditingProject(null);
    setForm({ ...emptyForm, client_id: searchParams.get('client') || '' });
    setIsModalOpen(true);
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  const projectsArray = Array.isArray(projects) ? projects : [];
  const clientsArray = Array.isArray(clients) ? clients : [];

  const filtered = projectsArray.filter(
    (p) =>
      (p.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (p.client?.name || '').toLowerCase().includes(search.toLowerCase())
  );

  const openCreateModal = () => {
    setEditingProject(null);
    setForm(emptyForm);
    setIsModalOpen(true);
  };

  const openEditModal = (project) => {
    setEditingProject(project);
    setForm({
      name: project.name || '',
      client_id: project.client_id || '',
      deadline: project.deadline ? new Date(project.deadline).toISOString().split('T')[0] : '',
      description: project.description || '',
      status: project.status || 'active',
      progress: project.progress || 0,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        client_id: form.client_id || null,
        deadline: form.deadline || null,
      };

      if (editingProject) {
        const updated = await projectsApi.update(editingProject.id, payload);
        setProjects(projectsArray.map((p) => (p.id === editingProject.id ? { ...p, ...updated } : p)));
        toast.success('Project updated');
      } else {
        const newProject = await projectsApi.create(payload);
        setProjects([newProject, ...projectsArray]);
        toast.success('Project created');
      }
      setIsModalOpen(false);
      setEditingProject(null);
      setForm(emptyForm);
    } catch (err) {
      // The upgrade dialog explains the plan limit.
      if (isPlanLimit(err)) {
        setIsModalOpen(false);
        return;
      }
      toast.error(getErrorMessage(err, 'Failed to save project'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await projectsApi.delete(deleteTarget.id);
      setProjects(projectsArray.filter((p) => p.id !== deleteTarget.id));
      toast.success('Project deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Failed to delete project');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-2">
            Projects
          </h2>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-medium">
            Track all your ongoing work in one place.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-all shadow-md hover:-translate-y-0.5 dark:bg-white dark:text-black dark:hover:bg-slate-200"
        >
          <Plus size={18} className="mr-2" strokeWidth={2.5} />
          New Project
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by project name or client..."
          className="w-full pl-10 pr-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-white dark:bg-[#121214] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 shadow-sm"
        />
      </div>

      {/* Projects Grid */}
      {loading ? (
        <ListSkeleton rows={6} label="Loading projects" />
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl py-20 text-center shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 flex items-center justify-center mx-auto mb-4">
            <FolderKanban size={28} className="text-slate-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            {search ? 'No projects found' : 'No projects yet'}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mb-6">
            {search ? 'Try adjusting your search terms.' : 'Create your first project to get started.'}
          </p>
          {!search && (
            <button
              onClick={openCreateModal}
              className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200 transition-all shadow-md"
            >
              <Plus size={16} className="mr-2" /> Create Project
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filtered.map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              onEdit={openEditModal}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      {/* Delete Confirm */}
      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Project"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmText="Delete Project"
        loading={deleting}
        variant="danger"
      />

      {/* Create/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingProject(null);
          setForm(emptyForm);
        }}
        title={editingProject ? 'Edit Project' : 'New Project'}
        description={editingProject ? 'Change the details, status or deadline.' : 'Set up the work, link a client and pick a deadline.'}
        icon={editingProject ? Pencil : FolderPlus}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Project Name *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
              placeholder="Nexus Store Redesign"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Client
            </label>
            <select
              value={form.client_id}
              onChange={(e) => setForm({ ...form, client_id: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
            >
              <option value="">— No client —</option>
              {clientsArray.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
              >
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="on_hold">On Hold</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Progress (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={form.progress}
                onChange={(e) => setForm({ ...form, progress: parseInt(e.target.value) || 0 })}
                className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                placeholder="0"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Deadline
            </label>
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Description
            </label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 min-h-[80px] resize-none"
              placeholder="Short description..."
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setIsModalOpen(false);
                setEditingProject(null);
                setForm(emptyForm);
              }}
              className="flex-1 py-3 rounded-xl text-sm font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 dark:bg-transparent dark:text-slate-300 dark:border-white/10 dark:hover:bg-white/5 transition-all"
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-3 rounded-xl text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200 transition-all shadow-md"
              disabled={submitting}
            >
              {submitting ? 'Saving...' : editingProject ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function ProjectCard({ project, onEdit, onDelete }) {
  return (
    <div className="group relative bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all hover:-translate-y-0.5">
      <Link to={`/projects/${project.id}`} className="block cursor-pointer">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center flex-shrink-0 group-hover:bg-violet-50 dark:group-hover:bg-violet-500/10 group-hover:border-violet-200 transition-colors">
              <FolderKanban size={18} className="text-slate-500 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-slate-900 dark:text-white truncate group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                {project.name}
              </h3>
              <span className={`inline-flex items-center px-2 py-0.5 mt-1 rounded text-[10px] font-bold uppercase tracking-wider border ${statusStyles[project.status] || statusStyles.active}`}>
                {(project.status || 'active').replace('_', ' ')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 opacity-100 sm:opacity-40 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex-shrink-0">
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onEdit(project);
              }}
              className="p-2 rounded-lg text-slate-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:text-violet-400 dark:hover:bg-violet-500/10 transition-colors"
              title="Edit"
            >
              <Pencil size={16} strokeWidth={2} />
            </button>
            <button
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onDelete(project);
              }}
              className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-500/10 transition-colors"
              title="Delete"
            >
              <Trash2 size={16} strokeWidth={2} />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-slate-500 dark:text-slate-400 mb-5 flex-wrap">
          <div className="flex items-center gap-1.5">
            <Users size={12} />
            <span className="truncate">{project.client?.name || 'No client'}</span>
          </div>
          {project.deadline && (
            <div className="flex items-center gap-1.5">
              <Calendar size={12} />
              <span>Due {new Date(project.deadline).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between text-[11px] font-bold mb-2">
            <span className="text-slate-500 dark:text-slate-400">Progress</span>
            <span className="text-slate-900 dark:text-white">{project.progress || 0}%</span>
          </div>
          <div className="h-2 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all duration-1000 rounded-full"
              style={{ width: `${project.progress || 0}%` }}
            />
          </div>
        </div>
      </Link>
    </div>
  );
}