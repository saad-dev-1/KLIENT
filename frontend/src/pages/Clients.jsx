import { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Users,
  Pencil,
  Trash2,
  Loader2,
  Mail,
  Building2,
  FileSpreadsheet,
  UserPlus,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../components/ui/Modal';
import ConfirmModal from '../components/ui/ConfirmModal';
import { clientsApi } from '../api/clients';
import { getErrorMessage, isPlanLimit } from '../utils/errors';
import { exportCsv } from '../utils/csv';
import { useCurrency } from '../utils/currency';
import { inputClass, labelClass, primaryButton, secondaryButton } from '../components/ui/styles';
import { ListSkeleton } from '../components/ui/Skeleton';

const emptyForm = { name: '', email: '', company: '', phone: '', notes: '' };

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();

  const fetchClients = useCallback(async () => {
    try {
      setLoading(true);
      const data = await clientsApi.list();
      setClients(Array.isArray(data) ? data : []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load clients'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  // /clients?new=1 (from the dashboard checklist) opens the create form.
  useEffect(() => {
    if (!searchParams.has('new')) return;
    setEditingClient(null);
    setForm(emptyForm);
    setIsModalOpen(true);
    setSearchParams({}, { replace: true });
  }, [searchParams, setSearchParams]);

  const handleExport = () =>
    exportCsv('clients.csv', filteredClients, [
      { label: 'Name', value: (c) => c.name },
      { label: 'Company', value: (c) => c.company },
      { label: 'Email', value: (c) => c.email },
      { label: 'Phone', value: (c) => c.phone },
      { label: 'Projects', value: (c) => c.projects_count ?? '' },
      { label: 'Paid to date', value: (c) => c.paid_total ?? 0 },
      { label: 'Notes', value: (c) => c.notes },
    ]);

  const clientsArray = Array.isArray(clients) ? clients : [];
  const filteredClients = clientsArray.filter(
    (c) =>
      (c.name || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.email || '').toLowerCase().includes(search.toLowerCase()) ||
      (c.company || '').toLowerCase().includes(search.toLowerCase())
  );

  const openCreateModal = () => {
    setEditingClient(null);
    setForm(emptyForm);
    setIsModalOpen(true);
  };

  const openEditModal = (client) => {
    setEditingClient(client);
    setForm({
      name: client.name || '',
      email: client.email || '',
      company: client.company || '',
      phone: client.phone || '',
      notes: client.notes || '',
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingClient) {
        const updated = await clientsApi.update(editingClient.id, form);
        setClients(clientsArray.map((c) => (c.id === editingClient.id ? { ...c, ...updated } : c)));
        toast.success('Client updated');
      } else {
        const newClient = await clientsApi.create(form);
        setClients([newClient, ...clientsArray]);
        toast.success('Client created');
      }
      setIsModalOpen(false);
      setForm(emptyForm);
      setEditingClient(null);
    } catch (err) {
      // The upgrade dialog explains the plan limit.
      if (isPlanLimit(err)) {
        setIsModalOpen(false);
        return;
      }
      const errors = err.response?.data?.errors;
      const message = errors ? Object.values(errors)[0][0] : getErrorMessage(err, 'Failed to save client');
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await clientsApi.delete(deleteTarget.id);
      setClients(clientsArray.filter((c) => c.id !== deleteTarget.id));
      toast.success('Client deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Failed to delete client');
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
            Clients
          </h2>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-medium">
            Manage your client relationships.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExport} className={secondaryButton} disabled={!filteredClients.length}>
            <FileSpreadsheet size={16} /> Export CSV
          </button>
          <button onClick={openCreateModal} className={primaryButton}>
            <Plus size={18} strokeWidth={2.5} /> New Client
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by name, email, or company..."
          className="w-full pl-10 pr-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-white dark:bg-[#121214] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 shadow-sm"
        />
      </div>

      {/* Loading */}
      {loading ? (
        <ListSkeleton rows={6} label="Loading clients" />
      ) : filteredClients.length === 0 ? (
        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl py-20 text-center shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 flex items-center justify-center mx-auto mb-4">
            <Users size={28} className="text-slate-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            {search ? 'No clients found' : 'No clients yet'}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mb-6">
            {search ? 'Try adjusting your search terms.' : 'Add your first client to get started.'}
          </p>
          {!search && (
            <button
              onClick={openCreateModal}
              className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200 transition-all shadow-md"
            >
              <Plus size={16} className="mr-2" /> Add Client
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm overflow-hidden">
          {/* Table Header */}
          <div className="hidden sm:grid grid-cols-12 gap-4 px-6 py-4 border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/[0.02] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <div className="col-span-4">Name</div>
            <div className="col-span-3">Email</div>
            <div className="col-span-2">Company</div>
            <div className="col-span-2 text-right">Paid to date</div>
            <div className="col-span-1 text-right">Actions</div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-white/5">
            {filteredClients.map((client) => (
              <ClientRow
                key={client.id}
                client={client}
                onEdit={openEditModal}
                onDelete={setDeleteTarget}
              />
            ))}
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Client"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        confirmText="Delete Client"
        loading={deleting}
        variant="danger"
      />

      {/* Create / Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingClient(null);
          setForm(emptyForm);
        }}
        title={editingClient ? 'Edit Client' : 'New Client'}
        description={editingClient ? 'Update their contact details and notes.' : 'Add someone you work with. Only the name is required.'}
        icon={editingClient ? Pencil : UserPlus}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Name *
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
              placeholder="Ali Furniture"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Email
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
              placeholder="ali@furniture.com"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Company
            </label>
            <input
              type="text"
              value={form.company}
              onChange={(e) => setForm({ ...form, company: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
              placeholder="Ali Furniture Co."
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Phone
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
              placeholder="+92 300 1234567"
            />
          </div>
          <div>
            <label htmlFor="client-notes" className={labelClass}>Notes</label>
            <textarea
              id="client-notes"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={`${inputClass} min-h-[80px] resize-none`}
              placeholder="Billing contact, preferences, how you met..."
            />
          </div>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setIsModalOpen(false);
                setEditingClient(null);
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
              {submitting ? 'Saving...' : editingClient ? 'Save Changes' : 'Create Client'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function ClientRow({ client, onEdit, onDelete }) {
  const { format } = useCurrency();
  const initials = (client.name || '?')
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="group grid grid-cols-1 sm:grid-cols-12 gap-4 items-center p-4 sm:px-6 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
      {/* Avatar + Name */}
      <div className="sm:col-span-4 flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-white text-xs font-bold shadow-md flex-shrink-0">
          {initials}
        </div>
        <div className="min-w-0">
          <Link
            to={`/clients/${client.id}`}
            className="text-sm font-bold text-slate-900 dark:text-white truncate hover:text-violet-600 dark:hover:text-violet-400 transition-colors block"
          >
            {client.name}
          </Link>
          <p className="text-xs text-slate-500 sm:hidden mt-0.5">
            {client.email || client.company || '—'}
          </p>
        </div>
      </div>

      {/* Email */}
      <div className="hidden sm:flex sm:col-span-3 items-center gap-2 min-w-0">
        {client.email ? (
          <>
            <Mail size={14} className="text-slate-400 flex-shrink-0" />
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400 truncate">
              {client.email}
            </p>
          </>
        ) : (
          <span className="text-sm text-slate-400 dark:text-slate-500 italic">No email</span>
        )}
      </div>

      {/* Company */}
      <div className="hidden sm:flex sm:col-span-2 items-center gap-2 min-w-0">
        {client.company ? (
          <>
            <Building2 size={14} className="text-slate-400 flex-shrink-0" />
            <p className="text-sm font-medium text-slate-600 dark:text-slate-400 truncate">
              {client.company}
            </p>
          </>
        ) : (
          <span className="text-sm text-slate-400 dark:text-slate-500 italic">—</span>
        )}
      </div>

      <div className="hidden sm:block sm:col-span-2 text-right">
        <p className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">{format(client.paid_total || 0)}</p>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {client.projects_count ?? 0} project{client.projects_count === 1 ? '' : 's'}
        </p>
      </div>

      {/* Actions */}
      <div className="sm:col-span-1 flex items-center justify-end gap-1 opacity-100 sm:opacity-40 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
        <button
          onClick={() => onEdit(client)}
          className="p-2 rounded-lg text-slate-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:text-violet-400 dark:hover:bg-violet-500/10 transition-colors"
          title="Edit"
        >
          <Pencil size={16} strokeWidth={2} />
        </button>
        <button
          onClick={() => onDelete(client)}
          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-500/10 transition-colors"
          title="Delete"
        >
          <Trash2 size={16} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}