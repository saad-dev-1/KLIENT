import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, Loader2, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import Modal from '../ui/Modal';
import { inputClass, labelClass, primaryButton, secondaryButton } from '../ui/styles';
import { invoicesApi } from '../../api/invoices';
import { getErrorMessage, isPlanLimit } from '../../utils/errors';
import { useCurrency } from '../../utils/currency';
import { formatDate } from '../../utils/date';

/**
 * Confirm and send an invoice by email. `invoice.client` must include the
 * email; the list and detail endpoints both return it.
 */
export default function SendInvoiceModal({ invoice, onClose, onSent }) {
  const { format } = useCurrency();
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const email = invoice?.client?.email;

  const handleSend = async () => {
    setSending(true);
    try {
      const res = await invoicesApi.send(invoice.id, message.trim() || undefined);
      toast.success(res.message || 'Invoice sent');
      onSent?.(res.invoice);
      setMessage('');
      onClose();
    } catch (err) {
      // The upgrade dialog explains that emailing is part of Pro.
      if (isPlanLimit(err)) {
        onClose();
        return;
      }
      toast.error(getErrorMessage(err, 'Failed to send invoice'));
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal
      isOpen={!!invoice}
      onClose={sending ? () => {} : onClose}
      title={`Send ${invoice?.number || 'invoice'}`}
      description="Your client gets an email with the PDF attached."
      icon={Mail}
    >
      {!invoice?.client ? (
        <Notice>Pick a client for this invoice before sending it.</Notice>
      ) : !email ? (
        <Notice>
          {invoice.client.name} has no email address.{' '}
          <Link to={`/clients/${invoice.client.id}`} className="font-bold underline">
            Add one on the client page
          </Link>
          .
        </Notice>
      ) : (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-4 text-sm">
            <div className="flex justify-between gap-4">
              <span className="text-slate-500 dark:text-slate-400 font-medium">To</span>
              <span className="font-bold text-slate-900 dark:text-white truncate">{email}</span>
            </div>
            <div className="flex justify-between gap-4 mt-2">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Amount</span>
              <span className="font-bold text-slate-900 dark:text-white tabular-nums">{format(invoice.total)}</span>
            </div>
            <div className="flex justify-between gap-4 mt-2">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Due</span>
              <span className="font-bold text-slate-900 dark:text-white">{formatDate(invoice.due_date)}</span>
            </div>
          </div>

          <div>
            <label htmlFor="send-message" className={labelClass}>Personal message (optional)</label>
            <textarea
              id="send-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={2000}
              className={`${inputClass} min-h-[100px] resize-none`}
              placeholder={`Hi ${invoice.client.name.split(' ')[0]}, here is the invoice for this month's work. Thanks!`}
            />
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              The PDF is attached. Replies go to your email address.
            </p>
          </div>

          <div className="flex gap-3">
            <button type="button" onClick={onClose} className={`${secondaryButton} flex-1`} disabled={sending}>
              Cancel
            </button>
            <button type="button" onClick={handleSend} className={`${primaryButton} flex-1`} disabled={sending}>
              {sending ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />}
              {sending ? 'Sending...' : 'Send invoice'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function Notice({ children }) {
  return (
    <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300">
      <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
      <p className="font-medium">{children}</p>
    </div>
  );
}
