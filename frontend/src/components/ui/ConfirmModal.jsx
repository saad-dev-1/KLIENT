import { AlertTriangle, Loader2 } from 'lucide-react';
import Modal from './Modal';
import { dangerButton, modalActions, primaryButton, secondaryButton } from './styles';

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  description = 'This action cannot be undone.',
  confirmText = 'Delete',
  cancelText = 'Cancel',
  loading = false,
  variant = 'danger',
}) {
  const danger = variant === 'danger';

  return (
    <Modal
      isOpen={isOpen}
      onClose={loading ? () => {} : onClose}
      title={title}
      description={description}
      icon={AlertTriangle}
      tone={danger ? 'danger' : 'violet'}
      size="sm"
    >
      <div className={modalActions}>
        <button type="button" onClick={onClose} disabled={loading} autoFocus className={`${secondaryButton} flex-1`}>
          {cancelText}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className={`${danger ? dangerButton : primaryButton} flex-1`}
        >
          {loading && <Loader2 size={16} className="animate-spin" />}
          {confirmText}
        </button>
      </div>
    </Modal>
  );
}
