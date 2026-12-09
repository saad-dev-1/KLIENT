import { X } from 'lucide-react';
import { useEffect, useId } from 'react';

const sizes = {
  md: 'max-w-md',
  lg: 'max-w-2xl',
};

export default function Modal({ isOpen, onClose, title, children, size = 'md' }) {
  const titleId = useId();

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleEsc = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleEsc);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" onClick={onClose}>
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm animate-fade-in" />

      <div className="flex min-h-full items-start sm:items-center justify-center p-4 py-6">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className={`relative w-full ${sizes[size] || sizes.md} bg-bg-card border border-border rounded-xl shadow-xl my-auto animate-scale-in`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between gap-3 p-4 sm:p-5 border-b border-border sticky top-0 bg-bg-card rounded-t-xl z-10">
            <h2 id={titleId} className="text-base font-semibold text-text-primary truncate">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-bg-hover transition-colors flex-shrink-0"
            >
              <X size={18} strokeWidth={1.75} />
            </button>
          </div>

          <div className="p-4 sm:p-5">{children}</div>
        </div>
      </div>
    </div>
  );
}
