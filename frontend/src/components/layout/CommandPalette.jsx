import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  LayoutDashboard,
  Users,
  FolderKanban,
  CheckSquare,
  FileText,
  Settings,
  Plus,
  CornerDownLeft,
  Loader2,
} from 'lucide-react';
import { clientsApi } from '../../api/clients';
import { projectsApi } from '../../api/projects';
import { invoicesApi } from '../../api/invoices';

const actions = [
  { id: 'a-new-invoice', label: 'New invoice', to: '/invoices?new=1', icon: Plus, group: 'Actions' },
  { id: 'a-new-project', label: 'New project', to: '/projects?new=1', icon: Plus, group: 'Actions' },
  { id: 'a-new-client', label: 'New client', to: '/clients?new=1', icon: Plus, group: 'Actions' },
  { id: 'p-dashboard', label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, group: 'Pages' },
  { id: 'p-clients', label: 'Clients', to: '/clients', icon: Users, group: 'Pages' },
  { id: 'p-projects', label: 'Projects', to: '/projects', icon: FolderKanban, group: 'Pages' },
  { id: 'p-tasks', label: 'Tasks', to: '/tasks', icon: CheckSquare, group: 'Pages' },
  { id: 'p-invoices', label: 'Invoices', to: '/invoices', icon: FileText, group: 'Pages' },
  { id: 'p-settings', label: 'Settings', to: '/settings', icon: Settings, group: 'Pages' },
];

/** Ctrl/Cmd + K: jump to any page, client, project or invoice. */
export default function CommandPalette({ open, onClose }) {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [records, setRecords] = useState(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActive(0);
    setTimeout(() => inputRef.current?.focus(), 0);

    let cancelled = false;
    Promise.allSettled([clientsApi.list(), projectsApi.list(), invoicesApi.list()]).then(([c, p, i]) => {
      if (cancelled) return;
      const list = (r) => (r.status === 'fulfilled' && Array.isArray(r.value) ? r.value : []);
      setRecords([
        ...list(c).map((x) => ({ id: `c-${x.id}`, label: x.name, hint: x.company || x.email, to: `/clients/${x.id}`, icon: Users, group: 'Clients' })),
        ...list(p).map((x) => ({ id: `p-${x.id}`, label: x.name, hint: x.client?.name, to: `/projects/${x.id}`, icon: FolderKanban, group: 'Projects' })),
        ...list(i).map((x) => ({ id: `i-${x.id}`, label: x.number, hint: x.client?.name, to: `/invoices/${x.id}`, icon: FileText, group: 'Invoices' })),
      ]);
    });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    const match = (item) => item.label?.toLowerCase().includes(q) || item.hint?.toLowerCase().includes(q);
    return [...actions.filter(match), ...(records || []).filter(match)].slice(0, 30);
  }, [query, records]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  if (!open) return null;

  const go = (item) => {
    onClose();
    navigate(item.to);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && results[active]) {
      e.preventDefault();
      go(results[active]);
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  // Rendered into <body>: the top bar's backdrop blur would trap a fixed overlay.
  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-start justify-center p-4 pt-[12vh]" onClick={onClose}>
      <div className="fixed inset-0 bg-black/50 backdrop-blur-sm animate-fade-in" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-xl rounded-2xl bg-white dark:bg-[#121214] border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden animate-scale-in"
      >
        <div className="flex items-center gap-3 px-4 border-b border-slate-100 dark:border-white/10">
          <Search size={18} className="text-slate-400 flex-shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search clients, projects, invoices..."
            className="flex-1 py-4 bg-transparent outline-none text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400"
            role="combobox"
            aria-expanded="true"
            aria-controls="command-results"
            aria-activedescendant={results[active] ? `cmd-${results[active].id}` : undefined}
          />
          {query && records === null && <Loader2 size={16} className="text-slate-400 animate-spin" />}
          <kbd className="hidden sm:block text-[10px] font-bold text-slate-400 border border-slate-200 dark:border-white/10 rounded px-1.5 py-0.5">ESC</kbd>
        </div>

        <ul id="command-results" ref={listRef} role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
          {results.length === 0 && (
            <li className="px-3 py-10 text-center text-sm text-slate-500">
              {records === null ? 'Searching your clients, projects and invoices…' : <>No results for “{query}”</>}
            </li>
          )}
          {results.map((item, index) => {
            const header = index === 0 || results[index - 1].group !== item.group ? item.group : null;
            const Icon = item.icon;
            return (
              <li key={item.id} role="presentation">
                {header && <p className="px-3 pt-3 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">{header}</p>}
                <button
                  id={`cmd-${item.id}`}
                  role="option"
                  aria-selected={index === active}
                  data-index={index}
                  onMouseMove={() => setActive(index)}
                  onClick={() => go(item)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left transition-colors ${
                    index === active ? 'bg-violet-50 dark:bg-violet-500/10' : ''
                  }`}
                >
                  <Icon size={16} className={index === active ? 'text-violet-600 dark:text-violet-400' : 'text-slate-400'} />
                  <span className="text-sm font-bold text-slate-900 dark:text-white truncate">{item.label}</span>
                  {item.hint && <span className="text-xs text-slate-500 dark:text-slate-400 truncate">{item.hint}</span>}
                  {index === active && <CornerDownLeft size={14} className="ml-auto text-slate-400 flex-shrink-0" />}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>,
    document.body
  );
}
