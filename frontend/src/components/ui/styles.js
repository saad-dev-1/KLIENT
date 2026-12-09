// Shared class names, so forms and buttons look the same on every page.

export const inputClass =
  'w-full px-4 py-3 rounded-xl border text-sm font-medium outline-none transition-all bg-slate-50 dark:bg-[#18181B] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20';

export const labelClass =
  'block text-xs font-bold mb-1.5 uppercase tracking-wider text-slate-500 dark:text-slate-400';

export const primaryButton =
  'inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-slate-900 rounded-xl hover:bg-slate-800 transition-all shadow-md disabled:opacity-60 disabled:cursor-not-allowed dark:bg-white dark:text-black dark:hover:bg-slate-200';

export const secondaryButton =
  'inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-all disabled:opacity-60 disabled:cursor-not-allowed dark:bg-[#121214] dark:text-slate-300 dark:border-white/10 dark:hover:bg-white/5';

export const cardClass =
  'bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 rounded-2xl shadow-sm';

export const iconButton =
  'p-2 rounded-lg text-slate-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/40';

export const dangerButton =
  'inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-rose-600 rounded-xl hover:bg-rose-700 transition-all shadow-md shadow-rose-600/20 disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40';

// Footer row for dialogs: stacked on phones, side by side from sm up.
export const modalActions = 'flex flex-col-reverse sm:flex-row gap-3 pt-2';

// Call to action for anything that leads to Pro.
export const upgradeButton =
  'inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-bold text-white rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-lg shadow-violet-600/25 transition-all disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500/50';
