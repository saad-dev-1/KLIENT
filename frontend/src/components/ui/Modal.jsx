import { X } from 'lucide-react';
import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

const sizes = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-2xl',
};

// Colour of the icon tile and the soft glow behind the header.
const tones = {
  violet: {
    tile: 'from-violet-500 to-indigo-600 shadow-violet-500/30',
    glow: 'from-violet-500/[0.09] dark:from-violet-500/[0.14]',
  },
  danger: {
    tile: 'from-rose-500 to-red-600 shadow-rose-500/30',
    glow: 'from-rose-500/[0.08] dark:from-rose-500/[0.14]',
  },
  success: {
    tile: 'from-emerald-500 to-teal-600 shadow-emerald-500/30',
    glow: 'from-emerald-500/[0.08] dark:from-emerald-500/[0.14]',
  },
};

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Dialog rendered at the top of the page.
 * Centred card on larger screens, bottom sheet on phones.
 */
export default function Modal({ isOpen, onClose, title, description, icon: Icon, tone = 'violet', size = 'md', children }) {
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const previouslyFocused = document.activeElement;
    const panel = panelRef.current;

    // Focus the first field (or the first button) once the dialog is on screen.
    const focusTimer = setTimeout(() => {
      const target = panel?.querySelector('[autofocus], input:not([type=hidden]):not([disabled]), textarea, select') || panel?.querySelector(FOCUSABLE);
      target?.focus();
    }, 30);

    const handleKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current?.();
        return;
      }
      // Keep Tab inside the dialog.
      if (e.key === 'Tab' && panel) {
        const items = [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
        if (items.length === 0) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKey);
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';

    return () => {
      clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = overflow;
      if (previouslyFocused instanceof HTMLElement) previouslyFocused.focus();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const t = tones[tone] || tones.violet;

  return createPortal(
    <div className="fixed inset-0 z-[100]">
      <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[6px] animate-fade-in" onClick={onClose} aria-hidden="true" />

      <div className="absolute inset-0 flex items-end sm:items-center justify-center sm:p-6 pointer-events-none">
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={description ? descriptionId : undefined}
          className={`pointer-events-auto relative flex flex-col w-full ${sizes[size] || sizes.md} max-h-[92dvh] sm:max-h-[88vh]
            bg-white dark:bg-[#111113] border border-slate-200/80 dark:border-white/10
            rounded-t-3xl sm:rounded-2xl shadow-2xl shadow-slate-900/20 dark:shadow-black/60 overflow-hidden
            animate-sheet-up sm:animate-scale-in motion-reduce:animate-none`}
        >
          <div className={`pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b ${t.glow} to-transparent`} />

          {/* Grab handle on phones */}
          <div className="sm:hidden flex justify-center pt-3">
            <span className="h-1.5 w-10 rounded-full bg-slate-200 dark:bg-white/15" />
          </div>

          <div className="relative flex items-start gap-4 px-5 sm:px-6 pt-4 sm:pt-6 pb-4">
            {Icon && (
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${t.tile} text-white flex items-center justify-center flex-shrink-0 shadow-lg`}>
                <Icon size={20} strokeWidth={2.25} />
              </div>
            )}
            <div className="min-w-0 flex-1 pr-8">
              <h2 id={titleId} className="text-lg font-bold tracking-tight text-slate-900 dark:text-white leading-snug">
                {title}
              </h2>
              {description && (
                <p id={descriptionId} className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  {description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute top-3 right-3 sm:top-4 sm:right-4 p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:text-white dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40"
            >
              <X size={18} strokeWidth={2} />
            </button>
          </div>

          <div className="relative overflow-y-auto overscroll-contain px-5 sm:px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6">
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
