import { useState, useEffect } from 'react';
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
} from 'lucide-react';
import toast from 'react-hot-toast';
import { invoicesApi } from '../api/invoices';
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

export default function InvoiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const currencySymbol = CURRENCY_SYMBOLS[user?.currency || 'USD'] || '$';

  const [invoice, setInvoice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchInvoice();
  }, [id]);

  const fetchInvoice = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await invoicesApi.get(id);
      setInvoice(data);
    } catch (err) {
      setError(err.response?.status === 404 ? 'Invoice not found.' : 'Failed to load invoice.');
    } finally {
      setLoading(false);
    }
  };

  const handleMarkPaid = async () => {
    try {
      const updated = await invoicesApi.markPaid(invoice.id);
      setInvoice({ ...invoice, ...updated });
      toast.success('Marked as paid');
    } catch (err) {
      toast.error('Failed to mark as paid');
    }
  };

  const handleDownload = async () => {
    try {
      await invoicesApi.downloadPdf(invoice.id, invoice.number);
      toast.success('PDF downloaded');
    } catch (err) {
      toast.error('Failed to download PDF');
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Delete invoice ${invoice.number}? This cannot be undone.`)) return;
    setDeleting(true);
    try {
      await invoicesApi.delete(invoice.id);
      toast.success('Invoice deleted');
      navigate('/invoices');
    } catch (err) {
      toast.error('Failed to delete invoice');
      setDeleting(false);
    }
  };

  const handleEdit = () => {
    navigate('/invoices', { state: { editInvoiceId: invoice.id } });
  };

  if (loading) {
    return <div className="flex justify-center py-20"><Loader2 size={32} className="text-violet-500 animate-spin" /></div>;
  }

  if (error || !invoice) {
    return (
      <div className="text-center py-20 px-4">
        <div className="w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-500/10 flex items-center justify-center mx-auto mb-4 border border-rose-100 dark:border-rose-500/20">
          <AlertTriangle size={28} className="text-rose-500" />
        </div>
        <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">{error || 'Invoice not found'}</h2>
        <Link to="/invoices" className="inline-flex items-center justify-center px-5 py-2.5 mt-4 text-sm font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 dark:bg-[#121214] dark:text-slate-300 dark:border-white/10 dark:hover:bg-white/5 transition-all shadow-sm">
          Back to Invoices
        </Link>
      </div>
    );
  }

  const items = Array.isArray(invoice.items) ? invoice.items : [];
  const subtotal = items.reduce((sum, item) => sum + parseFloat(item.amount || 0), 0);
  const total = parseFloat(invoice.total || subtotal || 0);

  const formattedIssue = invoice.issue_date ? new Date(invoice.issue_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';
  const formattedDue = invoice.due_date ? new Date(invoice.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '—';

  return (
    <div className="max-w-5xl mx-auto font-sans pb-12">
      
      {/* Back Button */}
      <Link to="/invoices" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors mb-6">
        <ArrowLeft size={16} strokeWidth={2.5} /> Back to Invoices
      </Link>

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 mb-8">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 flex items-center justify-center shadow-sm">
            <FileText size={24} className="text-violet-600 dark:text-violet-400" />
          </div>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                {invoice.number}
              </h1>
              <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-bold uppercase tracking-wider border ${statusStyles[invoice.status]}`}>
                {invoice.status}
              </span>
            </div>
            <p className="text-base font-medium text-slate-500 dark:text-slate-400">
              Billed to {invoice.client?.name || 'No client'}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={handleEdit} className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 dark:bg-[#121214] dark:text-slate-300 dark:border-white/10 dark:hover:bg-white/5 transition-all shadow-sm">
            <Pencil size={16} className="mr-2" /> Edit
          </button>
          <button onClick={handleDownload} className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 dark:bg-[#121214] dark:text-slate-300 dark:border-white/10 dark:hover:bg-white/5 transition-all shadow-sm">
            <Download size={16} className="mr-2" /> PDF
          </button>
          {invoice.status !== 'paid' && (
            <button onClick={handleMarkPaid} className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-bold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 transition-all shadow-md hover:-translate-y-0.5">
              <CheckCircle2 size={16} className="mr-2" /> Mark Paid
            </button>
          )}
          <button onClick={handleDelete} disabled={deleting} className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-bold text-rose-600 bg-rose-50 rounded-xl hover:bg-rose-100 dark:text-rose-400 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 transition-all">
            <Trash2 size={16} className="mr-2" /> Delete
          </button>
        </div>
      </div>

      {/* Info Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <User size={16} className="text-slate-400" />
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Client</p>
          </div>
          <p className="text-base font-bold text-slate-900 dark:text-white truncate">{invoice.client?.name || '—'}</p>
          {invoice.client?.email && <p className="text-sm font-medium text-slate-500 dark:text-slate-400 truncate mt-1">{invoice.client.email}</p>}
        </div>

        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Calendar size={16} className="text-slate-400" />
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Issue Date</p>
          </div>
          <p className="text-base font-bold text-slate-900 dark:text-white">{formattedIssue}</p>
        </div>

        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Calendar size={16} className="text-slate-400" />
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Due Date</p>
          </div>
          <p className="text-base font-bold text-slate-900 dark:text-white">{formattedDue}</p>
        </div>
      </div>

      {/* Line Items Table */}
      <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm overflow-hidden mb-8">
        {/* Desktop Headers */}
        <div className="hidden sm:grid grid-cols-12 gap-4 px-6 py-4 border-b border-slate-100 dark:border-white/5 bg-slate-50/50 dark:bg-white/[0.02] text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <div className="col-span-6">Description</div>
          <div className="col-span-2 text-right">Qty</div>
          <div className="col-span-2 text-right">Rate</div>
          <div className="col-span-2 text-right">Amount</div>
        </div>

        {/* Items List */}
        <div className="divide-y divide-slate-100 dark:divide-white/5">
          {items.length === 0 ? (
            <div className="p-8 text-center text-sm font-medium text-slate-500">No items added to this invoice.</div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 p-4 sm:px-6 items-center">
                <div className="sm:col-span-6">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{item.description}</p>
                </div>
                <div className="sm:col-span-2 text-left sm:text-right flex sm:block items-center justify-between">
                  <span className="sm:hidden text-xs font-semibold text-slate-400">Qty</span>
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300 tabular-nums">{parseFloat(item.quantity || 0)}</span>
                </div>
                <div className="sm:col-span-2 text-left sm:text-right flex sm:block items-center justify-between">
                  <span className="sm:hidden text-xs font-semibold text-slate-400">Rate</span>
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300 tabular-nums">{currencySymbol} {parseFloat(item.rate || 0).toFixed(2)}</span>
                </div>
                <div className="sm:col-span-2 text-left sm:text-right flex sm:block items-center justify-between mt-1 sm:mt-0 pt-1 sm:pt-0 border-t sm:border-0 border-slate-100 dark:border-white/5">
                  <span className="sm:hidden text-xs font-bold text-slate-500">Amount</span>
                  <span className="text-sm font-extrabold text-slate-900 dark:text-white tabular-nums">{currencySymbol} {parseFloat(item.amount || 0).toFixed(2)}</span>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Total Footer */}
        <div className="border-t border-slate-100 dark:border-white/5 p-6 bg-slate-50/50 dark:bg-white/[0.02] flex justify-end">
          <div className="flex flex-col items-end w-full sm:w-64">
            <div className="flex justify-between w-full mb-2">
              <span className="text-sm font-bold text-slate-500">Subtotal</span>
              <span className="text-sm font-bold text-slate-700 dark:text-slate-300 tabular-nums">{currencySymbol} {subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between w-full mb-4">
              <span className="text-sm font-bold text-slate-500">Tax</span>
              <span className="text-sm font-bold text-slate-700 dark:text-slate-300 tabular-nums">{currencySymbol} 0.00</span>
            </div>
            <div className="flex justify-between w-full pt-4 border-t border-slate-200 dark:border-white/10 items-center">
              <span className="text-base font-extrabold text-slate-900 dark:text-white uppercase tracking-wider">Total</span>
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums tracking-tight">{currencySymbol} {total.toFixed(2)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Notes */}
      {invoice.notes && (
        <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-6 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-2">
            <FileText size={14} /> Notes
          </p>
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300 whitespace-pre-wrap break-words leading-relaxed">
            {invoice.notes}
          </p>
        </div>
      )}
    </div>
  );
}