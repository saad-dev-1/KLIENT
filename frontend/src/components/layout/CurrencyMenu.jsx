import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/useAuth';
import { settingsApi } from '../../api/settings';
import { CURRENCIES, getCurrencySymbol } from '../../utils/currency';
import { getErrorMessage } from '../../utils/errors';

/** The currency badge in the top bar: click it to switch currency. */
export default function CurrencyMenu() {
  const { user, updateUser } = useAuth();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(null);
  const ref = useRef(null);
  const code = user?.currency || 'USD';

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const choose = async (next) => {
    if (next === code) return setOpen(false);
    setSaving(next);
    try {
      const response = await settingsApi.updateCurrency(next);
      updateUser(response?.user || { currency: next });
      toast.success(`Currency changed to ${next}`);
      setOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not change the currency'));
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Currency: ${code}. Change currency`}
        title="Change currency"
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
          open
            ? 'bg-violet-50 border-violet-200 text-violet-700 dark:bg-violet-500/10 dark:border-violet-500/30 dark:text-violet-300'
            : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200/70 dark:bg-white/5 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/10'
        }`}
      >
        <span className="text-violet-600 dark:text-violet-400">{getCurrencySymbol(code)}</span>
        <span>{code}</span>
        <ChevronDown size={12} className={`text-slate-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-60 rounded-xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 shadow-2xl py-1.5 z-50 animate-scale-in origin-top-right">
          <p className="px-4 pt-1.5 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            Show amounts in
          </p>
          <ul role="listbox" aria-label="Currency">
            {CURRENCIES.map((c) => {
              const active = c.code === code;
              return (
                <li key={c.code} role="option" aria-selected={active}>
                  <button
                    type="button"
                    onClick={() => choose(c.code)}
                    disabled={!!saving}
                    className={`w-full flex items-center gap-3 px-4 py-2 text-sm transition-colors disabled:cursor-wait ${
                      active
                        ? 'bg-violet-50/70 dark:bg-violet-500/10 text-violet-700 dark:text-violet-300'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5'
                    }`}
                  >
                    <span className="w-9 text-center text-xs font-bold rounded-md py-1 bg-slate-100 dark:bg-white/10">{c.symbol}</span>
                    <span className="flex-1 text-left">
                      <span className="font-bold">{c.code}</span>
                      <span className="ml-1.5 font-medium text-slate-400 dark:text-slate-500">{c.name}</span>
                    </span>
                    {saving === c.code ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      active && <Check size={14} strokeWidth={3} />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="px-4 pt-2 mt-1 border-t border-slate-100 dark:border-white/5 text-[11px] font-medium leading-relaxed text-slate-400 dark:text-slate-500">
            Changes the symbol on invoices and PDFs. Amounts are not converted.
          </p>
        </div>
      )}
    </div>
  );
}
