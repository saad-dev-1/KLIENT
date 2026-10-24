import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  FileText,
  Trash2,
  Loader2,
  CheckCircle2,
  Download,
  Pencil,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../components/ui/Modal';
import ConfirmModal from '../components/ui/ConfirmModal';
import { invoicesApi } from '../api/invoices';
import { clientsApi } from '../api/clients';
import { useAuth } from '../context/useAuth';

const statusStyles = {
  draft: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-white/10 dark:text-slate-300 dark:border-white/10',
  sent: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-500/10 dark:text-violet-400 dark:border-violet-500/20',
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20',
  overdue: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/10 dark:text-rose-400 dark:border-rose-500/20',
};

const CURRENCY_SYMBOLS = {
  USD: '$', PKR: 'Rs', EUR: '€', GBP: '£', AED: 'AED', INR: '₹',
};

const emptyItem = { description: '', quantity: 1, rate: 0 };

const emptyForm = {
  client_id: '',
  issue_date: new Date().toISOString().split('T')[0],
  due_date: '',
  notes: '',
  items: [{ ...emptyItem }],
};

export default function Invoices() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const currencySymbol = CURRENCY_SYMBOLS[user?.currency || 'USD'] || '$';

  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (location.state?.editInvoiceId && invoices.length > 0) {
      const target = invoices.find((inv) => inv.id === location.state.editInvoiceId);
      if (target) openEditModal(target);
      navigate(location.pathname, { replace: true, state: {} });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [invoices, location.state]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [invoicesData, clientsData] = await Promise.all([
        invoicesApi.list(),
        clientsApi.list(),
      ]);
      setInvoices(Array.isArray(invoicesData) ? invoicesData : []);
      setClients(Array.isArray(clientsData) ? clientsData : []);
    } catch (err) {
      toast.error('Failed to load invoices');
      setInvoices([]);
      setClients([]);
    } finally {
      setLoading(false);
    }
  };

  const filtered = invoices.filter((inv) => {
    const clientName = inv.client?.name || clients.find((c) => c.id === inv.client_id)?.name || '';
    return (
      (inv.number || '').toLowerCase().includes(search.toLowerCase()) ||
      clientName.toLowerCase().includes(search.toLowerCase())
    );
  });

  const openCreateModal = () => {
    setEditingInvoice(null);
    setForm(emptyForm);
    setIsModalOpen(true);
  };

  const openEditModal = (invoice) => {
    setEditingInvoice(invoice);
    setForm({
      client_id: invoice.client_id || '',
      issue_date: invoice.issue_date ? invoice.issue_date.split('T')[0] : '',
      due_date: invoice.due_date ? invoice.due_date.split('T')[0] : '',
      notes: invoice.notes || '',
      items: invoice.items && invoice.items.length > 0
          ? invoice.items.map((item) => ({
              description: item.description,
              quantity: item.quantity,
              rate: item.rate,
            }))
          : [{ ...emptyItem }],
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingInvoice(null);
    setForm(emptyForm);
  };

  const addItem = () => setForm({ ...form, items: [...form.items, { ...emptyItem }] });
  
  const removeItem = (index) => {
    if (form.items.length === 1) return;
    setForm({ ...form, items: form.items.filter((_, i) => i !== index) });
  };

  const updateItem = (index, field, value) => {
    const items = [...form.items];
    items[index][field] = value;
    setForm({ ...form, items });
  };

  const calculateTotal = () => {
    return form.items.reduce((sum, item) => {
      return sum + (parseFloat(item.quantity) || 0) * (parseFloat(item.rate) || 0);
    }, 0);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        client_id: form.client_id || null,
        issue_date: form.issue_date,
        due_date: form.due_date,
        notes: form.notes,
        items: form.items.map((item) => ({
          description: item.description,
          quantity: parseFloat(item.quantity) || 1,
          rate: parseFloat(item.rate) || 0,
        })),
      };

      if (editingInvoice) {
        const updated = await invoicesApi.update(editingInvoice.id, payload);
        setInvoices(invoices.map((i) => (i.id === editingInvoice.id ? updated : i)));
        toast.success('Invoice updated');
      } else {
        const newInvoice = await invoicesApi.create(payload);
        setInvoices([newInvoice, ...invoices]);
        toast.success('Invoice created');
      }
      closeModal();
    } catch (err) {
      const errors = err.response?.data?.errors;
      const message = errors ? Object.values(errors)[0][0] : err.response?.data?.message || `Failed to ${editingInvoice ? 'update' : 'create'} invoice`;
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteClick = (invoice, e) => {
    e.preventDefault();
    e.stopPropagation();
    setDeleteTarget(invoice);
  };

  const handleEditClick = (invoice, e) => {
    e.preventDefault();
    e.stopPropagation();
    openEditModal(invoice);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await invoicesApi.delete(deleteTarget.id);
      setInvoices(invoices.filter((i) => i.id !== deleteTarget.id));
      toast.success('Invoice deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error('Failed to delete invoice');
    } finally {
      setDeleting(false);
    }
  };

  const handleMarkPaid = async (invoice, e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      const updated = await invoicesApi.markPaid(invoice.id);
      setInvoices(invoices.map((i) => (i.id === invoice.id ? updated : i)));
      toast.success('Marked as paid');
    } catch (err) {
      toast.error('Failed to mark as paid');
    }
  };

  const handleDownload = async (invoice, e) => {
    e.preventDefault();
    e.stopPropagation();
    try {
      await invoicesApi.downloadPdf(invoice.id, invoice.number);
      toast.success('PDF downloaded');
    } catch (err) {
      toast.error('Failed to download PDF');
    }
  };

  const total = calculateTotal();

  return (
    <div className="max-w-6xl mx-auto font-sans">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-2">
            Invoices
          </h2>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-medium">
            Create, manage, and track your billing.
          </p>
        </div>
        <button
          onClick={openCreateModal}
          className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-all shadow-md hover:-translate-y-0.5 dark:bg-white dark:text-black dark:hover:bg-slate-200"
        >
          <Plus size={18} className="mr-2" strokeWidth={2.5} />
          New Invoice
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by invoice number or client..."
          className="w-full pl-10 pr-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-white dark:bg-[#121214] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 shadow-sm"
        />
      </div>

      {/* List */}
      {loading ? (
        <div className="flex justify-center py-20">
          <Loader2 size={32} className="text-violet-500 animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl py-20 text-center shadow-sm">
          <div className="w-16 h-16 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 flex items-center justify-center mx-auto mb-4">
            <FileText size={28} className="text-slate-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            {search ? 'No invoices found' : 'No invoices yet'}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mb-6">
            {search ? 'Try adjusting your search terms.' : 'Create your first invoice to get paid.'}
          </p>
          {!search && (
            <button onClick={openCreateModal} className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200 transition-all shadow-md">
              <Plus size={16} className="mr-2" /> Create Invoice
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm overflow-hidden">
          {/* Table Header - Adjusted Grid Spans */}
          <div className="hidden sm:grid grid-cols-12 gap-4 px-6 py-4 border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/[0.02] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            <div className="col-span-3">Invoice</div>
            <div className="col-span-3">Client</div>
            <div className="col-span-2">Due Date</div>
            <div className="col-span-2 text-right">Amount</div>
            <div className="col-span-2 text-right">Actions</div>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-white/5">
            {filtered.map((invoice) => (
              <InvoiceRow
                key={invoice.id}
                invoice={invoice}
                currencySymbol={currencySymbol}
                onDelete={handleDeleteClick}
                onEdit={handleEditClick}
                onMarkPaid={handleMarkPaid}
                onDownload={handleDownload}
              />
            ))}
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Invoice"
        description={`Are you sure you want to delete invoice ${deleteTarget?.number}? This action cannot be undone.`}
        confirmText="Delete Invoice"
        loading={deleting}
        variant="danger"
      />

      {/* Create/Edit Modal */}
      <Modal isOpen={isModalOpen} onClose={closeModal} title={editingInvoice ? 'Edit Invoice' : 'New Invoice'}>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Client</label>
              <select
                value={form.client_id}
                onChange={(e) => setForm({ ...form, client_id: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
              >
                <option value="">— Select a client (Optional) —</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Issue Date *</label>
              <input
                type="date"
                value={form.issue_date}
                onChange={(e) => setForm({ ...form, issue_date: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Due Date *</label>
              <input
                type="date"
                value={form.due_date}
                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20"
                required
              />
            </div>
          </div>

          <div className="pt-2">
            <div className="flex items-center justify-between mb-3">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Line Items</label>
              <button type="button" onClick={addItem} className="text-xs font-bold text-violet-600 hover:text-violet-700 dark:text-violet-400 dark:hover:text-violet-300 flex items-center gap-1 bg-violet-50 dark:bg-violet-500/10 px-3 py-1.5 rounded-lg transition-colors">
                <Plus size={14} strokeWidth={3} /> Add Item
              </button>
            </div>

            <div className="space-y-3">
              {form.items.map((item, index) => (
                <div key={index} className="flex flex-wrap items-center gap-2 p-3 bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-xl">
                  <input
                    type="text"
                    value={item.description}
                    onChange={(e) => updateItem(index, 'description', e.target.value)}
                    className="w-full sm:flex-1 px-3 py-2 rounded-lg border text-sm font-medium outline-none bg-white dark:bg-[#121214] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500"
                    placeholder="Item description"
                    required
                  />
                  <div className="flex items-center gap-2 w-full sm:w-auto">
                    <input
                      type="number"
                      min="0.01" step="0.01"
                      value={item.quantity}
                      onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                      className="w-20 px-3 py-2 rounded-lg border text-sm font-medium outline-none bg-white dark:bg-[#121214] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 text-center"
                      placeholder="Qty"
                      required
                    />
                    <input
                      type="number"
                      min="0" step="0.01"
                      value={item.rate}
                      onChange={(e) => updateItem(index, 'rate', e.target.value)}
                      className="w-24 px-3 py-2 rounded-lg border text-sm font-medium outline-none bg-white dark:bg-[#121214] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 text-right"
                      placeholder="Rate"
                      required
                    />
                    {form.items.length > 1 && (
                      <button type="button" onClick={() => removeItem(index)} className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors">
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between mt-4 p-4 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-black">
              <span className="text-sm font-bold uppercase tracking-wider opacity-80">Total Amount</span>
              <span className="text-2xl font-extrabold tabular-nums tracking-tight">
                {currencySymbol} {total.toFixed(2)}
              </span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400">Notes (Optional)</label>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 min-h-[80px] resize-none"
              placeholder="Payment terms, bank details, etc..."
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={closeModal} className="flex-1 py-3 rounded-xl text-sm font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 dark:bg-transparent dark:text-slate-300 dark:border-white/10 dark:hover:bg-white/5 transition-all" disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="flex-1 py-3 rounded-xl text-sm font-bold text-white bg-slate-900 hover:bg-slate-800 dark:bg-white dark:text-black dark:hover:bg-slate-200 transition-all shadow-md" disabled={submitting}>
              {submitting ? 'Saving...' : editingInvoice ? 'Save Changes' : 'Create Invoice'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function InvoiceRow({ invoice, currencySymbol, onDelete, onEdit, onMarkPaid, onDownload }) {
  const formattedTotal = parseFloat(invoice.total || 0).toFixed(2);
  const formattedDue = invoice.due_date
    ? new Date(invoice.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : '—';

  return (
    <div className="group grid grid-cols-1 sm:grid-cols-12 gap-4 items-center p-4 sm:px-6 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
      
      {/* Invoice Number & Status */}
      <div className="sm:col-span-3 flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center flex-shrink-0 group-hover:bg-violet-50 dark:group-hover:bg-violet-500/10 group-hover:border-violet-200 transition-colors">
          <FileText size={18} className="text-slate-500 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors" />
        </div>
        <div className="min-w-0">
          <Link to={`/invoices/${invoice.id}`} className="text-sm font-bold text-slate-900 dark:text-white truncate hover:text-violet-600 dark:hover:text-violet-400 transition-colors block">
            {invoice.number}
          </Link>
          <span className={`inline-flex items-center px-2 py-0.5 mt-1 rounded-md text-[10px] font-bold uppercase tracking-wider border ${statusStyles[invoice.status] || statusStyles.draft}`}>
            {invoice.status}
          </span>
        </div>
      </div>

      {/* Client */}
      <div className="sm:col-span-3 hidden sm:block min-w-0">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">
          {invoice.client?.name || 'No client'}
        </p>
      </div>

      {/* Due Date */}
      <div className="sm:col-span-2 hidden sm:block">
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          {formattedDue}
        </p>
      </div>

      {/* Amount */}
      <div className="sm:col-span-2 text-left sm:text-right">
        <p className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">
          {currencySymbol} {formattedTotal}
        </p>
        {/* Mobile: Client & Due date under amount */}
        <p className="text-xs text-slate-500 sm:hidden mt-1">
          {invoice.client?.name || 'No client'} • Due {formattedDue}
        </p>
      </div>

      {/* Actions - Fixed Spacing & Spans */}
      <div className="sm:col-span-2 flex items-center justify-end gap-1 opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity">
        <button onClick={(e) => onEdit(invoice, e)} className="p-2 rounded-lg text-slate-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:text-violet-400 dark:hover:bg-violet-500/10 transition-colors" title="Edit">
          <Pencil size={16} strokeWidth={2} />
        </button>
        <button onClick={(e) => onDownload(invoice, e)} className="p-2 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-white/10 transition-colors" title="PDF">
          <Download size={16} strokeWidth={2} />
        </button>
        {invoice.status !== 'paid' && (
          <button onClick={(e) => onMarkPaid(invoice, e)} className="p-2 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:text-emerald-400 dark:hover:bg-emerald-500/10 transition-colors" title="Mark Paid">
            <CheckCircle2 size={16} strokeWidth={2} />
          </button>
        )}
        <button onClick={(e) => onDelete(invoice, e)} className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-500/10 transition-colors" title="Delete">
          <Trash2 size={16} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}