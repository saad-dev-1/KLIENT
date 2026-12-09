import { useState, useEffect, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  FileText,
  Download,
  Trash2,
  CheckCircle2,
  Loader2,
  Calendar,
  User,
  AlertTriangle,
  Pencil,
  Mail,
  Send,
  CircleDollarSign,
  FilePlus2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import ConfirmModal from '../components/ui/ConfirmModal';
import StatusBadge from '../components/ui/StatusBadge';
import SendInvoiceModal from '../components/invoices/SendInvoiceModal';
import { cardClass, primaryButton, secondaryButton } from '../components/ui/styles';
import { invoicesApi } from '../api/invoices';
import { useCurrency } from '../utils/currency';
import { getErrorMessage } from '../utils/errors';
import { formatDate, daysUntil } from '../utils/date';

const statusOptions = [
  { value: 'draft', label: 'Draft' },
  { value: 'sent', label: 'Sent' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'paid', label: 'Paid' },
];

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { format } = useCurrency();

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const fetchInvoice = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setInvoice(await invoicesApi.get(id));
    } catch (err) {
      setError([403, 404].includes(err.response?.status) ? 'Invoice not found.' : 'Failed to load invoice.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchInvoice();
  }, [fetchInvoice]);

  const merge = (updated) => setInvoice((prev) => ({ ...prev, ...updated, client: updated.client ? { ...prev.client, ...updated.client } : prev.client }));

  const handleMarkPaid = async () => {
    setBusy(true);
    try {
      merge(await invoicesApi.markPaid(invoice.id));
      toast.success('Marked as paid');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to mark as paid'));
    } finally {
      setBusy(false);
    }
  };

  const handleStatusChange = async (status) => {
    if (status === invoice.status) return;
    setBusy(true);
    try {
      merge(await invoicesApi.update(invoice.id, { status }));
      toast.success(`Status changed to ${status}`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to change status'));
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = async () => {
    try {
      await invoicesApi.downloadPdf(invoice.id, invoice.number);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to download PDF'));
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await invoicesApi.delete(invoice.id);
      toast.success('Invoice deleted');
      navigate('/invoices');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete invoice'));
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 size={32} className="text-violet-500 animate-spin" />
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="text-center py-20 px-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-500/10 flex items-center justify-center mx-auto mb-4 border border-rose-100 dark:border-rose-500/20">
          <AlertTriangle size={28} className="text-rose-500" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">{error || 'Invoice not found'}</h2>
        <Link to="/invoices" className={`${secondaryButton} mt-4`}>
          Back to Invoices
        </Link>
      </div>
    );
  }

  const items = Array.isArray(invoice.items) ? invoice.items : [];
  const isPaid = invoice.status === 'paid';
  const discount = parseFloat(invoice.discount || 0);
  const taxRate = parseFloat(invoice.tax_rate || 0);
  const dueIn = daysUntil(invoice.due_date);

  const timeline = [
    { icon: FilePlus2, label: 'Created', date: invoice.created_at },
    invoice.sent_at && { icon: Send, label: 'Sent to client', date: invoice.sent_at },
    invoice.paid_at && { icon: CircleDollarSign, label: 'Paid', date: invoice.paid_at },
  ].filter(Boolean);

  return (
    <div className="max-w-5xl mx-auto font-sans pb-12">
      <Link to="/invoices" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors mb-6">
        <ArrowLeft size={16} strokeWidth={2.5} /> Back to Invoices
      </Link>

      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 flex items-center justify-center shadow-sm">
            <FileText size={24} className="text-violet-600 dark:text-violet-400" />
          </div>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">{invoice.number}</h1>
              <StatusBadge status={invoice.status} />
            </div>
            <p className="text-base font-medium text-slate-500 dark:text-slate-400">
              {invoice.client ? (
                <>
                  Billed to{' '}
                  <Link to={`/clients/${invoice.client.id}`} className="font-bold text-slate-700 dark:text-slate-200 hover:text-violet-600">
                    {invoice.client.name}
                  </Link>
                </>
              ) : (
                'No client'
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isPaid && (
            <button onClick={() => setSendOpen(true)} className={secondaryButton}>
              <Mail size={16} /> {invoice.sent_at ? 'Resend' : 'Send'}
            </button>
          )}
          {!isPaid && (
            <button onClick={() => navigate('/invoices', { state: { editInvoiceId: invoice.id } })} className={secondaryButton}>
              <Pencil size={16} /> Edit
            </button>
          )}
          <button onClick={handleDownload} className={secondaryButton}>
            <Download size={16} /> PDF
          </button>
          {!isPaid && (
            <button onClick={handleMarkPaid} disabled={busy} className={`${primaryButton} !bg-emerald-600 hover:!bg-emerald-700 !text-white`}>
              <CheckCircle2 size={16} /> Mark Paid
            </button>
          )}
          <button
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-rose-600 bg-rose-50 rounded-xl hover:bg-rose-100 dark:text-rose-400 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 transition-all"
          >
            <Trash2 size={16} /> Delete
          </button>
        </div>
      </div>

      {isPaid && (
        <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300">
          <span className="font-medium">
            Paid on {formatDate(invoice.paid_at)}. Paid invoices are locked; change the status to edit it.
          </span>
          <StatusSelect value={invoice.status} onChange={handleStatusChange} disabled={busy} />
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <InfoCard icon={User} label="Client">
          <p className="text-base font-bold text-slate-900 dark:text-white truncate">{invoice.client?.name || '—'}</p>
          {invoice.client?.email && <p className="text-sm font-medium text-slate-500 dark:text-slate-400 truncate mt-1">{invoice.client.email}</p>}
        </InfoCard>
        <InfoCard icon={Calendar} label="Issue Date">
          <p className="text-base font-bold text-slate-900 dark:text-white">{formatDate(invoice.issue_date) || '—'}</p>
        </InfoCard>
        <InfoCard icon={Calendar} label="Due Date">
          <p className="text-base font-bold text-slate-900 dark:text-white">{formatDate(invoice.due_date) || '—'}</p>
          {!isPaid && dueIn !== null && (
            <p className={`text-sm font-medium mt-1 ${dueIn < 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-500 dark:text-slate-400'}`}>
              {dueIn < 0 ? `${-dueIn} day${dueIn === -1 ? '' : 's'} late` : dueIn === 0 ? 'Due today' : `Due in ${dueIn} day${dueIn === 1 ? '' : 's'}`}
            </p>
          )}
        </InfoCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className={`${cardClass} overflow-hidden`}>
            <div className="hidden sm:grid grid-cols-12 gap-4 px-6 py-4 border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/[0.02] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <div className="col-span-6">Description</div>
              <div className="col-span-2 text-right">Qty</div>
              <div className="col-span-2 text-right">Rate</div>
              <div className="col-span-2 text-right">Amount</div>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {items.length === 0 ? (
                <div className="p-8 text-center text-sm font-medium text-slate-500">No items on this invoice.</div>
              ) : (
                items.map((item) => (
                  <div key={item.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 p-4 sm:px-6 items-center">
                    <p className="sm:col-span-6 text-sm font-bold text-slate-900 dark:text-white">{item.description}</p>
                    <Cell label="Qty" className="sm:col-span-2">{parseFloat(item.quantity || 0)}</Cell>
                    <Cell label="Rate" className="sm:col-span-2">{format(item.rate)}</Cell>
                    <Cell label="Amount" className="sm:col-span-2" strong>{format(item.amount)}</Cell>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-slate-100 dark:border-white/5 p-6 bg-slate-50/50 dark:bg-white/[0.02] flex justify-end">
              <div className="w-full sm:w-72 space-y-2">
                <TotalRow label="Subtotal" value={format(invoice.subtotal ?? invoice.total)} />
                {discount > 0 && <TotalRow label="Discount" value={`− ${format(discount)}`} />}
                {taxRate > 0 && <TotalRow label={`Tax (${taxRate}%)`} value={format(invoice.tax_amount)} />}
                <div className="flex justify-between w-full pt-4 mt-2 border-t border-slate-200 dark:border-white/10 items-center">
                  <span className="text-base font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">Total</span>
                  <span className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums tracking-tight">{format(invoice.total)}</span>
                </div>
              </div>
            </div>
          </div>

          {invoice.notes && (
            <div className={`${cardClass} p-6`}>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-2">
                <FileText size={14} /> Notes
              </p>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words leading-relaxed">{invoice.notes}</p>
            </div>
          )}
        </div>

        <aside className="space-y-6">
          {!isPaid && (
            <div className={`${cardClass} p-6`}>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">Status</p>
              <StatusSelect value={invoice.status} onChange={handleStatusChange} disabled={busy} full />
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                Sent invoices become overdue automatically after the due date.
              </p>
            </div>
          )}

          <div className={`${cardClass} p-6`}>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-4">History</p>
            <ol className="space-y-4">
              {timeline.map(({ icon: Icon, label, date }) => (
                <li key={label} className="flex gap-3">
                  <span className="w-8 h-8 rounded-lg bg-violet-50 dark:bg-violet-500/10 text-violet-600 dark:text-violet-400 flex items-center justify-center flex-shrink-0">
                    <Icon size={15} />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{label}</p>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{formatDate(date)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>

      <SendInvoiceModal invoice={sendOpen ? invoice : null} onClose={() => setSendOpen(false)} onSent={merge} />

      <ConfirmModal
        isOpen={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
        title="Delete Invoice"
        description={`Delete invoice ${invoice.number}? This cannot be undone.`}
        confirmText="Delete Invoice"
        loading={deleting}
        variant="danger"
      />
    </div>
  );
}

function StatusSelect({ value, onChange, disabled, full }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      aria-label="Invoice status"
      className={`${full ? 'w-full' : ''} px-3 py-2 rounded-lg border text-sm font-bold outline-none bg-white dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:border-violet-500 disabled:opacity-60`}
    >
      {statusOptions.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function InfoCard({ icon: Icon, label, children }) {
  return (
    <div className={`${cardClass} p-5`}>
      <div className="flex items-center gap-2 mb-3">
        <Icon size={16} className="text-slate-400" />
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{label}</p>
      </div>
      {children}
    </div>
  );
}

function Cell({ label, children, className = '', strong }) {
  return (
    <div className={`${className} text-left sm:text-right flex sm:block items-center justify-between`}>
      <span className="sm:hidden text-xs font-semibold text-slate-400">{label}</span>
      <span className={`text-sm tabular-nums ${strong ? 'font-extrabold text-slate-900 dark:text-white' : 'font-medium text-slate-700 dark:text-slate-300'}`}>
        {children}
      </span>
    </div>
  );
}

function TotalRow({ label, value }) {
  return (
    <div className="flex justify-between w-full">
      <span className="text-sm font-bold text-slate-500">{label}</span>
      <span className="text-sm font-bold text-slate-700 dark:text-slate-300 tabular-nums">{value}</span>
    </div>
  );
}
