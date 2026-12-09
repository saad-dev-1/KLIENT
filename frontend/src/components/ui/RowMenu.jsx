import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MoreHorizontal } from 'lucide-react';

const tones = {
  default: 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5',
  success: 'text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-500/10',
  danger: 'text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10',
};

/**
 * A "⋯" button that opens a small menu of labelled actions.
 * Rendered in a portal so tables with overflow-hidden never clip it.
 *
 * items: [{ label, icon, onClick, tone, disabled, hidden, divider }]
 */
export default function RowMenu({ items, label = 'More actions', className = '' }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  const visible = items.filter((item) => !item.hidden);

  useLayoutEffect(() => {
    if (!open || !buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const width = 208;
    const height = menuRef.current?.offsetHeight || visible.length * 40 + 12;
    const below = rect.bottom + 6 + height < window.innerHeight;
    setPos({
      top: below ? rect.bottom + 6 : rect.top - height - 6,
      left: Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8)),
      width,
    });
  }, [open, visible.length]);

  useEffect(() => {
    if (!open) return undefined;
    const close = () => setOpen(false);
    const onPointer = (e) => {
      if (!menuRef.current?.contains(e.target) && !buttonRef.current?.contains(e.target)) close();
    };
    const onKey = (e) => {
      if (e.key === 'Escape') {
        close();
        buttonRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointer);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    menuRef.current?.querySelector('button:not([disabled])')?.focus();
    return () => {
      document.removeEventListener('mousedown', onPointer);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open, pos]);

  // Arrow keys move between the menu's items.
  const onMenuKey = (e) => {
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const buttons = [...menuRef.current.querySelectorAll('button:not([disabled])')];
    const i = buttons.indexOf(document.activeElement);
    const next = e.key === 'ArrowDown' ? (i + 1) % buttons.length : (i - 1 + buttons.length) % buttons.length;
    buttons[next]?.focus();
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((o) => !o);
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        title={label}
        className={`inline-flex items-center justify-center w-9 h-9 rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40 ${
          open
            ? 'bg-slate-100 border-slate-200 text-slate-900 dark:bg-white/10 dark:border-white/10 dark:text-white'
            : 'border-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-100 hover:border-slate-200 dark:text-slate-400 dark:hover:text-white dark:hover:bg-white/10 dark:hover:border-white/10'
        } ${className}`}
      >
        <MoreHorizontal size={18} />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            aria-label={label}
            onKeyDown={onMenuKey}
            style={pos ? { top: pos.top, left: pos.left, width: pos.width } : { visibility: 'hidden' }}
            className="fixed z-[90] py-1.5 rounded-xl bg-white dark:bg-[#18181B] border border-slate-200 dark:border-white/10 shadow-[0_16px_40px_-12px_rgba(15,23,42,0.25)] animate-scale-in"
          >
            {visible.map((item) =>
              item.divider ? (
                <div key={item.label} role="separator" className="my-1.5 border-t border-slate-100 dark:border-white/5" />
              ) : (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  disabled={item.disabled}
                  onClick={(e) => {
                    e.stopPropagation();
                    setOpen(false);
                    item.onClick?.();
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2 text-sm font-semibold text-left transition-colors focus:outline-none focus-visible:bg-slate-50 dark:focus-visible:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed ${tones[item.tone || 'default']}`}
                >
                  {item.icon && <item.icon size={16} className="flex-shrink-0 opacity-80" aria-hidden="true" />}
                  {item.label}
                </button>
              )
            )}
          </div>,
          document.body
        )}
    </>
  );
}
