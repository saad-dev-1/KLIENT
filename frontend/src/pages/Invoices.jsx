import { useState, useEffect, useCallback } from 'react';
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
  Mail,
  FileSpreadsheet,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../components/ui/Modal';
import ConfirmModal from '../components/ui/ConfirmModal';
import StatusBadge from '../components/ui/StatusBadge';
import SendInvoiceModal from '../components/invoices/SendInvoiceModal';
import { inputClass, labelClass, primaryButton, secondaryButton, cardClass, iconButton } from '../components/ui/styles';
import { invoicesApi } from '../api/invoices';
import { clientsApi } from '../api/clients';
import { useCurrency } from '../utils/currency';
import { getErrorMessage } from '../utils/errors';
import { formatDate, toInputDate } from '../utils/date';
import { exportCsv } from '../utils/csv';
import { ListSkeleton } from '../components/ui/Skeleton';

const emptyItem = { description: '', quantity: 1, rate: '' };

const todayPlus = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString('en-CA'); // YYYY-MM-DD in local time
};

const newForm = () => ({
  client_id: '',
  issue_date: todayPlus(0),
  due_date: todayPlus(14),
  notes: '',
  discount: '',
  tax_rate: '',
  items: [{ ...emptyItem }],
});

const filters = [
  { key: 'all', label: 'All' },
  { key: 'draft', label: 'Draft' },
  { key: 'sent', label: 'Sent' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'paid', label: 'Paid' },
];

/** Same rules as the API: tax applies after the discount. */
function calculateTotals(items, discount, taxRate) {
  const subtotal = items.reduce(
    (sum, item) => sum + Math.round((parseFloat(item.quantity) || 0) * (parseFloat(item.rate) || 0) * 100) / 100,
    0
  );
  const disc = Math.min(Math.max(parseFloat(discount) || 0, 0), subtotal);
  const tax = Math.round((subtotal - disc) * (parseFloat(taxRate) || 0)) / 100;
  return { subtotal, discount: disc, tax, total: subtotal - disc + tax };
}

export default function Invoices() {
  const location = useLocation();
  const navigate = useNavigate();
  const { format } = useCurrency();

  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingInvoice, setEditingInvoice] = useState(null);
  const [loadingEditId, setLoadingEditId] = useState(null);
  const [form, setForm] = useState(newForm);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [sendTarget, setSendTarget] = useState(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [invoicesData, clientsData] = await Promise.all([invoicesApi.list(), clientsApi.list()]);
      setInvoices(Array.isArray(invoicesData) ? invoicesData : []);
      setClients(Array.isArray(clientsData) ? clientsData : []);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load invoices'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const openCreateModal = useCallback((clientId = '') => {
    setEditingInvoice(null);
    setForm({ ...newForm(), client_id: clientId ? String(clientId) : '' });
    setIsModalOpen(true);
  }, []);

  // The list has no line items, so load the full invoice before editing.
  const openEditModal = useCallback(async (invoiceId) => {
    setLoadingEditId(invoiceId);
    try {
      const invoice = await invoicesApi.get(invoiceId);
      if (invoice.status === 'paid') {
        toast.error('Paid invoices are locked. Change the status on the invoice page to edit it.');
        return;
      }
      setEditingInvoice(invoice);
      setForm({
        client_id: invoice.client_id ? String(invoice.client_id) : '',
        issue_date: toInputDate(invoice.issue_date),
        due_date: toInputDate(invoice.due_date),
        notes: invoice.notes || '',
        discount: parseFloat(invoice.discount) ? invoice.discount : '',
        tax_rate: parseFloat(invoice.tax_rate) ? invoice.tax_rate : '',
        items: invoice.items?.length
          ? invoice.items.map((item) => ({ description: item.description, quantity: item.quantity, rate: item.rate }))
          : [{ ...emptyItem }],
      });
      setIsModalOpen(true);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to load invoice'));
    } finally {
      setLoadingEditId(null);
    }
  }, []);

  // Other pages link here with ?new=1, ?client=ID or an invoice to edit.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (location.state?.editInvoiceId) {
      openEditModal(location.state.editInvoiceId);
      navigate(location.pathname, { replace: true, state: {} });
    } else if (params.has('new') || params.has('client')) {
      openCreateModal(params.get('client'));
      navigate(location.pathname, { replace: true });
    }
  }, [location, navigate, openCreateModal, openEditModal]);

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingInvoice(null);
  };

  const replaceInvoice = (updated) =>
    setInvoices((list) => list.map((i) => (i.id === updated.id ? { ...i, ...updated } : i)));

  const addItem = () => setForm((f) => ({ ...f, items: [...f.items, { ...emptyItem }] }));
  const removeItem = (index) =>
    setForm((f) => (f.items.length === 1 ? f : { ...f, items: f.items.filter((_, i) => i !== index) }));
  const updateItem = (index, field, value) =>
    setForm((f) => ({ ...f, items: f.items.map((item, i) => (i === index ? { ...item, [field]: value } : item)) }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = {
        client_id: form.client_id || null,
        issue_date: form.issue_date,
        due_date: form.due_date,
        notes: form.notes || null,
        discount: parseFloat(form.discount) || 0,
        tax_rate: parseFloat(form.tax_rate) || 0,
        items: form.items.map((item) => ({
          description: item.description.trim(),
          quantity: parseFloat(item.quantity) || 1,
          rate: parseFloat(item.rate) || 0,
        })),
      };

      if (editingInvoice) {
        replaceInvoice(await invoicesApi.update(editingInvoice.id, payload));
        toast.success('Invoice updated');
      } else {
        const created = await invoicesApi.create(payload);
        setInvoices((list) => [created, ...list]);
        toast.success(`Invoice ${created.number} created`);
      }
      closeModal();
    } catch (err) {
      toast.error(getErrorMessage(err, `Failed to ${editingInvoice ? 'update' : 'create'} invoice`));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await invoicesApi.delete(deleteTarget.id);
      setInvoices((list) => list.filter((i) => i.id !== deleteTarget.id));
      toast.success('Invoice deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete invoice'));
    } finally {
      setDeleting(false);
    }
  };

  const handleMarkPaid = async (invoice) => {
    try {
      replaceInvoice(await invoicesApi.markPaid(invoice.id));
      toast.success(`${invoice.number} marked as paid`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to mark as paid'));
    }
  };

  const handleDownload = async (invoice) => {
    try {
      await invoicesApi.downloadPdf(invoice.id, invoice.number);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to download PDF'));
    }
  };

  const term = search.trim().toLowerCase();
  const filtered = invoices.filter((inv) => {
    const matchesFilter = filter === 'all' || inv.status === filter;
    const matchesSearch =
      !term ||
      (inv.number || '').toLowerCase().includes(term) ||
      (inv.client?.name || '').toLowerCase().includes(term);
    return matchesFilter && matchesSearch;
  });

  const sumBy = (status) =>
    invoices.filter((i) => status.includes(i.status)).reduce((s, i) => s + parseFloat(i.total || 0), 0);
  const counts = Object.fromEntries(
    filters.map((f) => [f.key, f.key === 'all' ? invoices.length : invoices.filter((i) => i.status === f.key).length])
  );

  const handleExport = () => {
    exportCsv(`invoices-${todayPlus(0)}.csv`, filtered, [
      { label: 'Number', value: (i) => i.number },
      { label: 'Client', value: (i) => i.client?.name || '' },
      { label: 'Status', value: (i) => i.status },
      { label: 'Issue date', value: (i) => toInputDate(i.issue_date) },
      { label: 'Due date', value: (i) => toInputDate(i.due_date) },
      { label: 'Subtotal', value: (i) => i.subtotal ?? i.total },
      { label: 'Discount', value: (i) => i.discount ?? 0 },
      { label: 'Tax', value: (i) => i.tax_amount ?? 0 },
      { label: 'Total', value: (i) => i.total },
      { label: 'Paid on', value: (i) => toInputDate(i.paid_at) },
    ]);
  };

  const totals = calculateTotals(form.items, form.discount, form.tax_rate);

  return (
    <div className="max-w-6xl mx-auto font-sans">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-2">Invoices</h2>
          <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400 font-medium">
            Create, send and track what you're owed.
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleExport} className={secondaryButton} disabled={!filtered.length} title="Export the invoices shown below">
            <FileSpreadsheet size={16} /> Export CSV
          </button>
          <button onClick={() => openCreateModal()} className={primaryButton}>
            <Plus size={18} strokeWidth={2.5} /> New Invoice
          </button>
        </div>
      </div>

      {!loading && invoices.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <SummaryCard label="Paid" value={format(sumBy(['paid']))} tone="emerald" />
          <SummaryCard label="Outstanding" value={format(sumBy(['sent', 'overdue']))} tone="violet" />
          <SummaryCard label="Overdue" value={format(sumBy(['overdue']))} tone="rose" />
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by invoice number or client..."
            aria-label="Search invoices"
            className="w-full pl-10 pr-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-white dark:bg-[#121214] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20 shadow-sm"
          />
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0" role="tablist" aria-label="Filter by status">
          {filters.map((f) => (
            <button
              key={f.key}
              role="tab"
              aria-selected={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={`px-4 py-2.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap border ${
                filter === f.key
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-white dark:text-black dark:border-white'
                  : 'bg-white dark:bg-[#121214] text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5'
              }`}
            >
              {f.label}
              <span className="ml-2 tabular-nums opacity-60">{counts[f.key]}</span>
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <ListSkeleton rows={6} label="Loading invoices" />
      ) : filtered.length === 0 ? (
        <div className={`${cardClass} py-20 text-center`}>
          <div className="w-16 h-16 rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/10 flex items-center justify-center mx-auto mb-4">
            <FileText size={28} className="text-slate-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2">
            {invoices.length ? 'No invoices match' : 'No invoices yet'}
          </h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 font-medium mb-6">
            {invoices.length ? 'Try another search or filter.' : 'Create your first invoice to get paid.'}
          </p>
          {!invoices.length && (
            <button onClick={() => openCreateModal()} className={primaryButton}>
              <Plus size={16} /> Create Invoice
            </button>
          )}
        </div>
      ) : (
        <div className={`${cardClass} overflow-hidden`}>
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
                format={format}
                editing={loadingEditId === invoice.id}
                onEdit={() => openEditModal(invoice.id)}
                onDelete={() => setDeleteTarget(invoice)}
                onMarkPaid={() => handleMarkPaid(invoice)}
                onDownload={() => handleDownload(invoice)}
                onSend={() => setSendTarget(invoice)}
              />
            ))}
          </div>
        </div>
      )}

      <ConfirmModal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Invoice"
        description={`Delete invoice ${deleteTarget?.number}? This cannot be undone.`}
        confirmText="Delete Invoice"
        loading={deleting}
        variant="danger"
      />

      <SendInvoiceModal invoice={sendTarget} onClose={() => setSendTarget(null)} onSent={replaceInvoice} />

      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingInvoice ? `Edit ${editingInvoice.number}` : 'New Invoice'}
        description={editingInvoice ? 'Change the line items, dates or notes.' : 'Add line items; totals, discount and tax update as you type.'}
        icon={FileText}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="inv-client" className={labelClass}>Client</label>
              <select
                id="inv-client"
                value={form.client_id}
                onChange={(e) => setForm({ ...form, client_id: e.target.value })}
                className={inputClass}
              >
                <option value="">— No client —</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.company ? ` (${c.company})` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="inv-issue" className={labelClass}>Issue Date *</label>
              <input id="inv-issue" type="date" value={form.issue_date} onChange={(e) => setForm({ ...form, issue_date: e.target.value })} className={inputClass} required />
            </div>
            <div>
              <label htmlFor="inv-due" className={labelClass}>Due Date *</label>
              <input id="inv-due" type="date" min={form.issue_date} value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className={inputClass} required />
            </div>
          </div>

          <div className="pt-2">
            <div className="flex items-center justify-between mb-3">
              <span className={`${labelClass} mb-0`}>Line Items</span>
              <button type="button" onClick={addItem} className="text-xs font-bold text-violet-600 hover:text-violet-700 dark:text-violet-400 dark:hover:text-violet-300 flex items-center gap-1 bg-violet-50 dark:bg-violet-500/10 px-3 py-1.5 rounded-lg transition-colors">
                <Plus size={14} strokeWidth={3} /> Add Item
              </button>
            </div>

            <div className="hidden sm:grid grid-cols-[1fr_5rem_7rem_6.5rem_2.25rem] gap-2 px-3 mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span>Description</span>
              <span className="text-center">Qty</span>
              <span className="text-right">Rate</span>
              <span className="text-right">Amount</span>
              <span />
            </div>

            <div className="space-y-2">
              {form.items.map((item, index) => {
                const amount = (parseFloat(item.quantity) || 0) * (parseFloat(item.rate) || 0);
                return (
                  <div key={index} className="grid grid-cols-[1fr_5rem_7rem_2.25rem] sm:grid-cols-[1fr_5rem_7rem_6.5rem_2.25rem] items-center gap-2 p-2 sm:p-3 bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 rounded-xl">
                    <input
                      type="text"
                      value={item.description}
                      onChange={(e) => updateItem(index, 'description', e.target.value)}
                      className="col-span-4 sm:col-span-1 px-3 py-2 rounded-lg border text-sm font-medium outline-none bg-white dark:bg-[#121214] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500"
                      placeholder="e.g. Homepage design"
                      aria-label={`Item ${index + 1} description`}
                      maxLength={255}
                      required
                    />
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={item.quantity}
                      onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                      className="px-2 py-2 rounded-lg border text-sm font-medium outline-none bg-white dark:bg-[#121214] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 text-center"
                      aria-label={`Item ${index + 1} quantity`}
                      required
                    />
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.rate}
                      onChange={(e) => updateItem(index, 'rate', e.target.value)}
                      className="px-3 py-2 rounded-lg border text-sm font-medium outline-none bg-white dark:bg-[#121214] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 text-right"
                      placeholder="Rate"
                      aria-label={`Item ${index + 1} rate`}
                      required
                    />
                    <span className="hidden sm:block text-right text-sm font-bold tabular-nums text-slate-700 dark:text-slate-300 truncate">
                      {format(amount)}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeItem(index)}
                      disabled={form.items.length === 1}
                      aria-label={`Remove item ${index + 1}`}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors disabled:opacity-30 disabled:pointer-events-none"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="inv-discount" className={labelClass}>Discount</label>
                  <input id="inv-discount" type="number" min="0" step="0.01" value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} className={inputClass} placeholder="0.00" />
                </div>
                <div>
                  <label htmlFor="inv-tax" className={labelClass}>Tax %</label>
                  <input id="inv-tax" type="number" min="0" max="100" step="0.01" value={form.tax_rate} onChange={(e) => setForm({ ...form, tax_rate: e.target.value })} className={inputClass} placeholder="0" />
                </div>
              </div>

              <div className="rounded-xl bg-slate-900 dark:bg-white text-white dark:text-black p-4 text-sm">
                <Row label="Subtotal" value={format(totals.subtotal)} />
                {totals.discount > 0 && <Row label="Discount" value={`− ${format(totals.discount)}`} />}
                {totals.tax > 0 && <Row label={`Tax (${parseFloat(form.tax_rate)}%)`} value={format(totals.tax)} />}
                <div className="flex items-center justify-between pt-2 mt-2 border-t border-white/15 dark:border-black/10">
                  <span className="font-bold uppercase tracking-wider opacity-80">Total</span>
                  <span className="text-xl font-extrabold tabular-nums tracking-tight">{format(totals.total)}</span>
                </div>
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="inv-notes" className={labelClass}>Notes</label>
            <textarea
              id="inv-notes"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={`${inputClass} min-h-[80px] resize-none`}
              placeholder="Payment terms, bank details, thank-you note..."
            />
          </div>

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={closeModal} className={`${secondaryButton} flex-1`} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className={`${primaryButton} flex-1`} disabled={submitting}>
              {submitting && <Loader2 size={16} className="animate-spin" />}
              {submitting ? 'Saving...' : editingInvoice ? 'Save Changes' : 'Create Invoice'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between py-0.5 opacity-90">
      <span className="font-medium">{label}</span>
      <span className="font-bold tabular-nums">{value}</span>
    </div>
  );
}

const tones = {
  emerald: 'text-emerald-600 dark:text-emerald-400',
  violet: 'text-violet-600 dark:text-violet-400',
  rose: 'text-rose-600 dark:text-rose-400',
};

function SummaryCard({ label, value, tone }) {
  return (
    <div className={`${cardClass} p-5`}>
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">{label}</p>
      <p className={`text-2xl font-extrabold tabular-nums tracking-tight ${tones[tone]}`}>{value}</p>
    </div>
  );
}

function InvoiceRow({ invoice, format, editing, onDelete, onEdit, onMarkPaid, onDownload, onSend }) {
  const isPaid = invoice.status === 'paid';

  return (
    <div className="group grid grid-cols-1 sm:grid-cols-12 gap-4 items-center p-4 sm:px-6 hover:bg-slate-50 dark:hover:bg-white/[0.02] transition-colors">
      <div className="sm:col-span-3 flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 flex items-center justify-center flex-shrink-0 group-hover:bg-violet-50 dark:group-hover:bg-violet-500/10 group-hover:border-violet-200 transition-colors">
          <FileText size={18} className="text-slate-500 group-hover:text-violet-600 dark:group-hover:text-violet-400 transition-colors" />
        </div>
        <div className="min-w-0">
          <Link to={`/invoices/${invoice.id}`} className="text-sm font-bold text-slate-900 dark:text-white truncate hover:text-violet-600 dark:hover:text-violet-400 transition-colors block">
            {invoice.number}
          </Link>
          <StatusBadge status={invoice.status} className="mt-1" />
        </div>
      </div>

      <div className="sm:col-span-3 hidden sm:block min-w-0">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300 truncate">{invoice.client?.name || 'No client'}</p>
      </div>

      <div className="sm:col-span-2 hidden sm:block">
        <p className={`text-sm font-medium ${invoice.status === 'overdue' ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}`}>
          {formatDate(invoice.due_date) || '—'}
        </p>
      </div>

      <div className="sm:col-span-2 text-left sm:text-right">
        <p className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">{format(invoice.total)}</p>
        <p className="text-xs text-slate-500 sm:hidden mt-1">
          {invoice.client?.name || 'No client'} • Due {formatDate(invoice.due_date)}
        </p>
      </div>

      <div className="sm:col-span-2 flex items-center justify-start sm:justify-end gap-1 opacity-100 sm:opacity-40 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
        {!isPaid && (
          <button onClick={onSend} className={`${iconButton} hover:text-violet-600 hover:bg-violet-50 dark:hover:text-violet-400 dark:hover:bg-violet-500/10`} title="Send to client" aria-label={`Send ${invoice.number}`}>
            <Mail size={16} />
          </button>
        )}
        {!isPaid && (
          <button onClick={onEdit} disabled={editing} className={`${iconButton} hover:text-violet-600 hover:bg-violet-50 dark:hover:text-violet-400 dark:hover:bg-violet-500/10`} title="Edit" aria-label={`Edit ${invoice.number}`}>
            {editing ? <Loader2 size={16} className="animate-spin" /> : <Pencil size={16} />}
          </button>
        )}
        <button onClick={onDownload} className={`${iconButton} hover:text-slate-900 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-white/10`} title="Download PDF" aria-label={`Download ${invoice.number} as PDF`}>
          <Download size={16} />
        </button>
        {!isPaid && (
          <button onClick={onMarkPaid} className={`${iconButton} hover:text-emerald-600 hover:bg-emerald-50 dark:hover:text-emerald-400 dark:hover:bg-emerald-500/10`} title="Mark as paid" aria-label={`Mark ${invoice.number} as paid`}>
            <CheckCircle2 size={16} />
          </button>
        )}
        <button onClick={onDelete} className={`${iconButton} hover:text-rose-600 hover:bg-rose-50 dark:hover:text-rose-400 dark:hover:bg-rose-500/10`} title="Delete" aria-label={`Delete ${invoice.number}`}>
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
}
