import { useState } from 'react';
import { Crown, Loader2, Lock, Palette, Save } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/useAuth';
import { settingsApi } from '../../api/settings';
import { getErrorMessage, isPlanLimit, requestUpgrade } from '../../utils/errors';
import { inputClass, labelClass, primaryButton, upgradeButton } from '../ui/styles';

const SWATCHES = ['#6D28D9', '#4F46E5', '#0EA5E9', '#059669', '#D97706', '#E11D48', '#0F172A'];

/**
 * Business plan: the name, colour and payment details clients see on
 * invoices and share pages. Other plans see a preview and an upgrade button.
 */
export default function BrandingSection({ user }) {
  const { updateUser } = useAuth();
  const unlocked = user?.plan === 'business' || !!user?.on_trial;
  const [form, setForm] = useState({
    business_name: user?.business_name || '',
    brand_color: user?.brand_color || '#6D28D9',
    payment_details: user?.payment_details || '',
  });
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!unlocked) return requestUpgrade({ plan: 'business' });
    setSaving(true);
    try {
      const res = await settingsApi.updateBranding({
        business_name: form.business_name || null,
        brand_color: form.brand_color,
        payment_details: form.payment_details || null,
      });
      updateUser(res.user);
      toast.success('Branding saved. New invoices use it straight away.');
    } catch (err) {
      if (!isPlanLimit(err)) toast.error(getErrorMessage(err, 'Could not save your branding'));
    } finally {
      setSaving(false);
    }
  };

  const previewName = form.business_name || user?.name || 'Your business';

  return (
    <div className="bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl p-6 sm:p-8 shadow-sm">
      <div className="flex items-start gap-4 mb-6 pb-6 border-b border-slate-100 dark:border-white/5">
        <div className="w-12 h-12 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-100 dark:border-amber-500/20 flex items-center justify-center flex-shrink-0">
          <Palette size={20} className="text-amber-600 dark:text-amber-400" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            Your brand
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-gradient-to-r from-amber-500 to-orange-600 text-white text-[10px] font-bold">
              <Crown size={10} aria-hidden="true" /> Business
            </span>
          </h3>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400 mt-1">
            Your name, colour and payment details on every invoice and client page.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-[1fr_240px]">
        <fieldset disabled={!unlocked || saving} className="space-y-5 disabled:opacity-60 min-w-0">
          <div>
            <label htmlFor="business_name" className={labelClass}>Business name</label>
            <input id="business_name" value={form.business_name} onChange={set('business_name')} maxLength={120} className={inputClass} placeholder="e.g. Saad Studio" />
          </div>
          <div>
            <span className={labelClass}>Brand colour</span>
            <div className="flex flex-wrap items-center gap-2">
              {SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, brand_color: c }))}
                  aria-label={`Use colour ${c}`}
                  aria-pressed={form.brand_color.toLowerCase() === c.toLowerCase()}
                  className={`w-8 h-8 rounded-lg border-2 transition-transform hover:scale-110 ${form.brand_color.toLowerCase() === c.toLowerCase() ? 'border-slate-900 dark:border-white scale-110' : 'border-transparent'}`}
                  style={{ background: c }}
                />
              ))}
              <input type="color" value={form.brand_color} onChange={set('brand_color')} aria-label="Custom colour" className="w-8 h-8 rounded-lg cursor-pointer bg-transparent" />
            </div>
          </div>
          <div>
            <label htmlFor="payment_details" className={labelClass}>Payment details on invoices</label>
            <textarea
              id="payment_details"
              rows={3}
              value={form.payment_details}
              onChange={set('payment_details')}
              maxLength={1000}
              className={`${inputClass} resize-none`}
              placeholder={'e.g. Meezan Bank · IBAN PK00 MEZN 0000 0000 0000\nJazzCash 0300 0000000'}
            />
          </div>
        </fieldset>

        {/* Live preview of the invoice header */}
        <div className="rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden self-start" aria-hidden="true">
          <div className="h-1.5" style={{ background: form.brand_color }} />
          <div className="p-4">
            <div className="flex items-center gap-2.5 mb-3">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold" style={{ background: form.brand_color }}>
                {previewName.charAt(0).toUpperCase()}
              </div>
              <span className="text-sm font-bold text-slate-900 dark:text-white truncate">{previewName}</span>
            </div>
            <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: form.brand_color }}>Invoice</p>
            <p className="text-lg font-extrabold text-slate-900 dark:text-white">INV-0042</p>
            {form.payment_details && (
              <p className="mt-3 pl-2 border-l-2 text-[11px] text-slate-500 dark:text-slate-400 whitespace-pre-line line-clamp-3" style={{ borderColor: form.brand_color }}>
                {form.payment_details}
              </p>
            )}
          </div>
        </div>

        <div className="lg:col-span-2">
          {unlocked ? (
            <button type="submit" disabled={saving} className={primaryButton}>
              {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
              {saving ? 'Saving…' : 'Save branding'}
            </button>
          ) : (
            <button type="button" onClick={() => requestUpgrade({ plan: 'business' })} className={upgradeButton}>
              <Lock size={16} /> Unlock with Business
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
