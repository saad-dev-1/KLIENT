import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Search,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  FolderKanban,
  Pencil,
  Trash2,
  Calendar,
  List,
  Columns3,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../components/ui/Modal';
import ConfirmModal from '../components/ui/ConfirmModal';
import { tasksApi } from '../api/tasks';
import TaskBoard from '../components/tasks/TaskBoard';
import { getErrorMessage } from '../utils/errors';
import { formatDate } from '../utils/date';
import { ListSkeleton } from '../components/ui/Skeleton';

const statusIcon = { todo: Circle, doing: Clock, done: CheckCircle2 };
const statusColor = { todo: 'text-slate-400', doing: 'text-amber-500', done: 'text-emerald-500' };
const statusBadge = {
  todo: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-white/10 dark:text-slate-300 dark:border-white/10',
  doing: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20',
  done: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20',
};

const filters = [
  { key: 'all', label: 'All' },
  { key: 'todo', label: 'To Do' },
  { key: 'doing', label: 'In Progress' },
  { key: 'done', label: 'Completed' },
];

const emptyForm = { title: '', description: '', status: 'todo', due_date: '' };

export default function Tasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [view, setView] = useState(() => localStorage.getItem('tasks-view') || 'list');

  const changeView = (next) => {
    setView(next);
    localStorage.setItem('tasks-view', next);
  };

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      const data = await tasksApi.listAll();
      setTasks(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load tasks'));
      setTasks([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Optimistic: move the cards at once, roll back if saving fails.
  const handleMove = async (changes) => {
    const previous = tasks;
    const byId = Object.fromEntries(changes.map((c) => [c.id, c]));
    setTasks((list) => list.map((t) => (byId[t.id] ? { ...t, ...byId[t.id] } : t)));
    try {
      await tasksApi.reorder(changes);
    } catch (err) {
      setTasks(previous);
      toast.error(getErrorMessage(err, 'Could not move the task'));
    }
  };

  const toggleStatus = async (task) => {
    const nextStatus = { todo: 'doing', doing: 'done', done: 'todo' }[task.status];
    try {
      const updated = await tasksApi.update(task.id, { status: nextStatus });
      setTasks((list) => list.map((t) => (t.id === task.id ? { ...t, ...updated } : t)));
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update task'));
    }
  };

  const openEditModal = (task, e) => {
    if (e) { e.preventDefault(); e.stopPropagation(); }
    setEditingTask(task);
    setForm({
      title: task.title || '',
      description: task.description || '',
      status: task.status || 'todo',
      due_date: task.due_date ? task.due_date.split('T')[0] : '',
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingTask(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!editingTask) return;
    setSubmitting(true);
    try {
      const payload = {
        title: form.title,
        description: form.description || null,
        status: form.status,
        due_date: form.due_date || null,
      };
      const updated = await tasksApi.update(editingTask.id, payload);
      setTasks((list) => list.map((t) => (t.id === editingTask.id ? { ...t, ...updated } : t)));
      toast.success('Task updated');
      closeModal();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to update task'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClick = (task, e) => {
    e.preventDefault();
    e.stopPropagation();
    setDeleteTarget(task);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await tasksApi.delete(deleteTarget.id);
      setTasks(tasks.filter((t) => t.id !== deleteTarget.id));
      toast.success('Task deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete task'));
    } finally {
      setDeleting(false);
    }
  };

  const filtered = tasks.filter((t) => {
    const matchesSearch =
      (t.title || '').toLowerCase().includes(search.toLowerCase()) ||
      (t.project?.name || '').toLowerCase().includes(search.toLowerCase());
    const matchesFilter = filter === 'all' || t.status === filter;
    return matchesSearch && matchesFilter;
  });

  const counts = {
    all: tasks.length,
    todo: tasks.filter((t) => t.status === 'todo').length,
    doing: tasks.filter((t) => t.status === 'doing').length,
    done: tasks.filter((t) => t.status === 'done').length,
  };

  return (
    <div className="max-w-6xl mx-auto font-sans">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-2">
            Tasks
          </h2>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-medium">
            All tasks across your projects.
          </p>
        </div>
        <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 self-start" role="tablist" aria-label="Task view">
          {[
            { key: 'list', label: 'List', icon: List },
            { key: 'board', label: 'Board', icon: Columns3 },
          ].map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              role="tab"
              aria-selected={view === key}
              onClick={() => changeView(key)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                view === key
                  ? 'bg-white dark:bg-[#18181B] text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>
      </div>

      <div className="relative mb-6">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search tasks or projects..."
          className="w-full pl-10 pr-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-white dark:bg-[#121214] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 shadow-sm"
        />
      </div>

      {view === 'list' && (
      <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-1 -mx-1 px-1">
        {filters.map((f) => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-4 py-2 text-xs font-bold rounded-lg transition-all whitespace-nowrap flex-shrink-0 border ${
              filter === f.key
                ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-black dark:border-white shadow-sm'
                : 'bg-white dark:bg-[#121214] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5'
            }`}
          >
            {f.label}
            <span className={`ml-2 tabular-nums ${filter === f.key ? 'opacity-70' : 'opacity-60'}`}>
              {counts[f.key]}
            </span>
          </button>
        ))}
      </div>
      )}

      {loading ? (
        <ListSkeleton rows={6} label="Loading tasks" />
      ) : view === 'board' && tasks.length > 0 ? (
        <TaskBoard
          tasks={tasks.filter((t) =>
            !search ||
            (t.title || '').toLowerCase().includes(search.toLowerCase()) ||
            (t.project?.name || '').toLowerCase().includes(search.toLowerCase())
          )}
          onMove={handleMove}
          onEdit={(task) => openEditModal(task)}
        />
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl py-20 text-center shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 size={28} className="text-slate-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            {search || filter !== 'all' ? 'No tasks found' : 'No tasks yet'}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
            {search || filter !== 'all'
              ? 'Try adjusting your search or filter.'
              : 'Add tasks to your projects to see them here.'}
          </p>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm overflow-hidden">
          <div className="divide-y divide-slate-100 dark:divide-white/5">
            {filtered.map((task) => {
              const Icon = statusIcon[task.status] || Circle;
              return (
                <div
                  key={task.id}
                  className="group flex items-start gap-4 p-4 sm:px-6 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors"
                >
                  <button
                    onClick={() => toggleStatus(task)}
                    className={`flex-shrink-0 mt-0.5 w-8 h-8 rounded-lg flex items-center justify-center bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 ${statusColor[task.status]} hover:scale-110 transition-transform`}
                    title="Click to change status"
                  >
                    <Icon size={16} strokeWidth={2.5} />
                  </button>

                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-bold ${task.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-900 dark:text-white'}`}>
                      {task.title}
                    </p>

                    {task.description && (
                      <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                        {task.description}
                      </p>
                    )}

                    <div className="flex items-center gap-4 mt-2 flex-wrap">
                      {task.project && (
                        <Link
                          to={`/projects/${task.project.id}`}
                          className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-violet-600 dark:hover:text-violet-400 transition-colors flex items-center gap-1.5"
                        >
                          <FolderKanban size={12} />
                          <span className="truncate max-w-[150px]">{task.project.name}</span>
                        </Link>
                      )}
                      {task.due_date && (
                        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                          <Calendar size={12} />
                          {formatDate(task.due_date, { month: 'short', day: 'numeric' })}
                        </span>
                      )}
                    </div>
                  </div>

                  <span className={`hidden sm:inline-flex px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border flex-shrink-0 ${statusBadge[task.status]}`}>
                    {{ todo: 'To do', doing: 'In progress', done: 'Done' }[task.status] || task.status}
                  </span>

                  <div className="flex items-center gap-1 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                    <button
                      onClick={(e) => openEditModal(task, e)}
                      className="p-2 rounded-lg text-slate-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:text-violet-400 dark:hover:bg-violet-500/10 transition-colors"
                      title="Edit"
                    >
                      <Pencil size={16} strokeWidth={2} />
                    </button>
                    <button
                      onClick={(e) => handleDeleteClick(task, e)}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-500/10 transition-colors"
                      title="Delete"
                    >
                      <Trash2 size={16} strokeWidth={2} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Modal isOpen={isModalOpen} onClose={closeModal} title="Edit Task" description="Update the task, its status or due date." icon={Pencil}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Title *</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
              placeholder="Task title"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Description</label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 min-h-[80px] resize-none"
              placeholder="Optional details..."
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
              >
                <option value="todo">To Do</option>
                <option value="doing">In Progress</option>
                <option value="done">Completed</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Due Date</label>
              <input
                type="date"
                value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
              />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={closeModal} className="flex-1 py-3 rounded-xl text-sm font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 dark:bg-transparent dark:text-slate-300 dark:border-white/10 dark:hover:bg-white/5 transition-all" disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="flex-1 py-3 rounded-xl text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200 transition-all shadow-md" disabled={submitting}>
              {submitting ? 'Updating...' : 'Update Task'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Task"
        description={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmText="Delete Task"
        loading={deleting}
        variant="danger"
      />
    </div>
  );
}