import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  Phone,
  Building2,
  FolderKanban,
  Loader2,
  Calendar,
  Pencil,
  Trash2,
  AlertTriangle,
  FileText,
  Plus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../components/ui/Modal';
import ConfirmModal from '../components/ui/ConfirmModal';
import { clientsApi } from '../api/clients';
import StatusBadge from '../components/ui/StatusBadge';
import { cardClass, inputClass, labelClass, secondaryButton } from '../components/ui/styles';
import { useCurrency } from '../utils/currency';
import { getErrorMessage } from '../utils/errors';
import { formatDate } from '../utils/date';

export default function ClientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { format } = useCurrency();
  const [client, setClient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', company: '', phone: '', notes: '' });

  const fetchClient = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await clientsApi.get(id);
      setClient(data);
    } catch (err) {
      setError([403, 404].includes(err.response?.status) ? 'Client not found.' : 'Failed to load client.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchClient();
  }, [fetchClient]);

  const openEditModal = () => {
    setForm({
      name: client.name || '',
      email: client.email || '',
      company: client.company || '',
      phone: client.phone || '',
      notes: client.notes || '',
    });
    setIsEditModalOpen(true);
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const updated = await clientsApi.update(client.id, form);
      setClient({ ...client, ...updated });
      setIsEditModalOpen(false);
      toast.success('Client updated');
    } catch (err) {
      const errors = err.response?.data?.errors;
      const message = errors ? Object.values(errors)[0][0] : getErrorMessage(err, 'Failed to update client');
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    setDeleting(true);
    try {
      await clientsApi.delete(client.id);
      toast.success('Client deleted');
      navigate('/clients');
    } catch (err) {
      toast.error('Failed to delete client');
      setDeleting(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 size={32} className="text-violet-500 animate-spin" /></div>;
  }

  if (error || !client) {
    return (
      <div className="text-center py-20">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-500/10 flex items-center justify-center mx-auto mb-4 border border-rose-100 dark:border-rose-500/20">
          <AlertTriangle size={28} className="text-rose-500" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">{error || 'Client not found'}</h2>
        <Link to="/clients" className="inline-flex items-center justify-center px-5 py-2.5 mt-4 text-sm font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 dark:bg-[#121214] dark:text-slate-300 dark:border-white/10 dark:hover:bg-white/5 transition-all shadow-sm">
          Back to Clients
        </Link>
      </div>
    );
  }

  const initials = (client.name || '?')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const projects = Array.isArray(client.projects) ? client.projects : [];
  const invoices = Array.isArray(client.invoices) ? client.invoices : [];
  const stats = client.stats || { billed: 0, paid: 0, outstanding: 0 };

  return (
    <div className="max-w-5xl mx-auto font-sans pb-12">
      {/* Back */}
      <Link to="/clients" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors mb-6">
        <ArrowLeft size={16} strokeWidth={2.5} /> Back to Clients
      </Link>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-8">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white text-xl font-extrabold shadow-lg">
            {initials}
          </div>
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {client.name}
            </h1>
            {client.company && (
              <p className="text-base font-medium text-slate-500 dark:text-slate-400 flex items-center gap-2 mt-1">
                <Building2 size={14} /> {client.company}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link to={`/invoices?client=${client.id}`} className={secondaryButton}>
            <FileText size={16} /> New Invoice
          </Link>
          <Link to={`/projects?new=1&client=${client.id}`} className={secondaryButton}>
            <Plus size={16} /> New Project
          </Link>
          <button
            onClick={openEditModal}
            className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 dark:bg-[#121214] dark:text-slate-300 dark:border-white/10 dark:hover:bg-white/5 transition-all shadow-sm"
          >
            <Pencil size={16} className="mr-2" /> Edit
          </button>
          <button
            onClick={() => setShowDelete(true)}
            className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-bold text-rose-600 bg-rose-50 rounded-xl hover:bg-rose-100 transition-all dark:text-rose-400 dark:bg-rose-500/10 dark:hover:bg-rose-500/20"
          >
            <Trash2 size={16} className="mr-2" /> Delete
          </button>
        </div>
      </div>

      {/* Billing */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
        {[
          ['Billed', stats.billed, 'text-slate-900 dark:text-white'],
          ['Paid', stats.paid, 'text-emerald-600 dark:text-emerald-400'],
          ['Outstanding', stats.outstanding, 'text-violet-600 dark:text-violet-400'],
        ].map(([label, value, tone]) => (
          <div key={label} className={`${cardClass} p-5`}>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">{label}</p>
            <p className={`text-2xl font-extrabold tabular-nums tracking-tight ${tone}`}>{format(value)}</p>
          </div>
        ))}
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Mail size={16} className="text-slate-400" />
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Email</p>
          </div>
          {client.email ? (
            <a href={`mailto:${client.email}`} className="text-base font-bold text-slate-900 dark:text-white truncate block hover:text-violet-600">{client.email}</a>
          ) : (
            <p className="text-base font-bold text-slate-900 dark:text-white">—</p>
          )}
        </div>
        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Phone size={16} className="text-slate-400" />
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Phone</p>
          </div>
          <p className="text-base font-bold text-slate-900 dark:text-white truncate">{client.phone || '—'}</p>
        </div>
      </div>

      {/* Notes */}
      {client.notes && (
        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-6 shadow-sm mb-8">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
            Notes
          </p>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
            {client.notes}
          </p>
        </div>
      )}

      {/* Invoices */}
      {invoices.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
            Invoices <span className="text-slate-400 font-medium text-sm ml-1">({invoices.length})</span>
          </h2>
          <div className={`${cardClass} overflow-hidden divide-y divide-slate-100 dark:divide-white/5`}>
            {invoices.map((invoice) => (
              <Link key={invoice.id} to={`/invoices/${invoice.id}`} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
                <div className="flex items-center gap-3 min-w-0">
                  <FileText size={18} className="text-slate-400 flex-shrink-0" />
                  <span className="text-sm font-bold text-slate-900 dark:text-white">{invoice.number}</span>
                  <StatusBadge status={invoice.status} />
                </div>
                <div className="flex items-center gap-6">
                  <span className="hidden sm:block text-xs font-medium text-slate-500 dark:text-slate-400">Due {formatDate(invoice.due_date)}</span>
                  <span className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">{format(invoice.total)}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Projects */}
      <div>
        <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-4">
          Projects <span className="text-slate-400 font-medium text-sm ml-1">({projects.length})</span>
        </h2>

        {projects.length === 0 ? (
          <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl py-16 text-center shadow-sm">
            <div className="w-16 h-16 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 flex items-center justify-center mx-auto mb-4">
              <FolderKanban size={28} className="text-slate-400" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">No projects yet</h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
              This client doesn't have any projects assigned.
            </p>
          </div>
        ) : (
          <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm overflow-hidden">
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {projects.map((project) => (
                <Link
                  key={project.id}
                  to={`/projects/${project.id}`}
                  className="group flex flex-col sm:flex-row sm:items-center justify-between p-5 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center flex-shrink-0 group-hover:bg-violet-50 dark:group-hover:bg-violet-500/10 group-hover:border-violet-200 transition-colors">
                      <FolderKanban size={18} className="text-slate-500 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5 mb-1">
                        <span className="text-base font-bold text-slate-900 dark:text-white truncate group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors">
                          {project.name}
                        </span>
                        <StatusBadge status={project.status} />
                      </div>
                      {project.deadline && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-medium flex items-center gap-1.5">
                          <Calendar size={12} />
                          Due {formatDate(project.deadline)}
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
                          className="h-full bg-gradient-to-r from-violet-500 to-indigo-500 transition-all duration-1000 rounded-full"
                          style={{ width: `${project.progress || 0}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Edit Client" description="Update their contact details and notes." icon={Pencil}>
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Email</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Company</label>
            <input
              type="text"
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Phone</label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
            />
          </div>
          <div>
            <label htmlFor="client-notes" className={labelClass}>Notes</label>
            <textarea
              id="client-notes"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={`${inputClass} min-h-[80px] resize-none`}
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => setIsEditModalOpen(false)}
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
              {submitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <ConfirmModal
        isOpen={showDelete}
        onClose={() => setShowDelete(false)}
        onConfirm={handleDeleteConfirm}
        title="Delete Client"
        description={`Are you sure you want to delete "${client.name}"? This action cannot be undone.`}
        confirmText="Delete Client"
        loading={deleting}
        variant="danger"
      />
    </div>
  );
}