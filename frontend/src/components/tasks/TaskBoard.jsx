import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, FolderKanban, GripVertical, Pencil } from 'lucide-react';
import { formatDate, daysUntil } from '../../utils/date';

export const COLUMNS = [
  { key: 'todo', label: 'To Do', dot: 'bg-slate-400' },
  { key: 'doing', label: 'In Progress', dot: 'bg-amber-500' },
  { key: 'done', label: 'Done', dot: 'bg-emerald-500' },
];

/**
 * Kanban board. Drag a card to another column (or another place in the same
 * column) and `onMove` receives the new order of every task that changed.
 * Keyboard users can move a focused card with the left and right arrow keys.
 */
export default function TaskBoard({ tasks, onMove, onEdit, showProject = true }) {
  const [dragId, setDragId] = useState(null);
  const [dropTarget, setDropTarget] = useState(null); // { status, index }

  const byColumn = Object.fromEntries(
    COLUMNS.map((c) => [
      c.key,
      tasks.filter((t) => t.status === c.key).sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id - b.id),
    ])
  );

  const move = (taskId, status, index) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    // Within one column, the drop index counts the dragged card itself.
    const from = byColumn[status].findIndex((t) => t.id === taskId);
    const at = from !== -1 && from < index ? index - 1 : index;

    const target = byColumn[status].filter((t) => t.id !== taskId);
    target.splice(Math.min(at, target.length), 0, { ...task, status });

    const changes = target
      .map((t, i) => ({ id: t.id, status, order: i }))
      .filter((c) => {
        const original = tasks.find((t) => t.id === c.id);
        return original.status !== c.status || (original.order ?? 0) !== c.order;
      });

    if (changes.length) onMove(changes);
  };

  const handleDrop = (e, status) => {
    e.preventDefault();
    const id = Number(e.dataTransfer.getData('text/plain')) || dragId;
    const index = dropTarget?.status === status ? dropTarget.index : byColumn[status].length;
    setDragId(null);
    setDropTarget(null);
    if (id) move(id, status, index);
  };

  const handleKeyDown = (e, task) => {
    const i = COLUMNS.findIndex((c) => c.key === task.status);
    const next = e.key === 'ArrowRight' ? COLUMNS[i + 1] : e.key === 'ArrowLeft' ? COLUMNS[i - 1] : null;
    if (next) {
      e.preventDefault();
      move(task.id, next.key, byColumn[next.key].length);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {COLUMNS.map((column) => {
        const items = byColumn[column.key];
        const isOver = dropTarget?.status === column.key;
        return (
          <section
            key={column.key}
            aria-label={column.label}
            onDragOver={(e) => {
              e.preventDefault();
              if (!isOver) setDropTarget({ status: column.key, index: items.length });
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setDropTarget(null);
            }}
            onDrop={(e) => handleDrop(e, column.key)}
            className={`rounded-2xl border p-3 min-h-[200px] transition-colors ${
              isOver
                ? 'border-violet-400 bg-violet-50/60 dark:bg-violet-500/5'
                : 'border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-white/[0.02]'
            }`}
          >
            <header className="flex items-center justify-between px-2 pb-3">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-700 dark:text-slate-200">
                <span className={`w-2 h-2 rounded-full ${column.dot}`} />
                {column.label}
              </h3>
              <span className="text-xs font-bold text-slate-400 tabular-nums">{items.length}</span>
            </header>

            <ul className="space-y-2">
              {items.map((task, index) => {
                const days = task.status === 'done' ? null : daysUntil(task.due_date);
                return (
                  <li
                    key={task.id}
                    draggable
                    tabIndex={0}
                    aria-label={`${task.title}. Use left and right arrow keys to move between columns.`}
                    onKeyDown={(e) => handleKeyDown(e, task)}
                    onDragStart={(e) => {
                      e.dataTransfer.setData('text/plain', String(task.id));
                      e.dataTransfer.effectAllowed = 'move';
                      setDragId(task.id);
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setDropTarget(null);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      const rect = e.currentTarget.getBoundingClientRect();
                      const after = e.clientY > rect.top + rect.height / 2;
                      const i = index + (after ? 1 : 0);
                      if (dropTarget?.status !== column.key || dropTarget.index !== i) {
                        setDropTarget({ status: column.key, index: i });
                      }
                    }}
                    className={`group relative bg-white dark:bg-[#121214] border rounded-xl p-3 shadow-sm cursor-grab active:cursor-grabbing outline-none focus-visible:ring-2 focus-visible:ring-violet-500/50 transition-all ${
                      dragId === task.id ? 'opacity-40' : 'border-slate-200 dark:border-white/10 hover:border-violet-300 dark:hover:border-violet-500/30'
                    }`}
                  >
                    {isOver && dropTarget.index === index && dragId !== task.id && (
                      <span className="absolute -top-1.5 left-2 right-2 h-0.5 rounded bg-violet-500" />
                    )}
                    <div className="flex items-start gap-2">
                      <GripVertical size={14} className="text-slate-300 dark:text-slate-600 mt-0.5 flex-shrink-0" />
                      <p className={`flex-1 text-sm font-bold leading-snug ${task.status === 'done' ? 'text-slate-400 line-through' : 'text-slate-900 dark:text-white'}`}>
                        {task.title}
                      </p>
                      {onEdit && (
                        <button
                          type="button"
                          onClick={() => onEdit(task)}
                          className="p-1 -m-1 rounded text-slate-400 hover:text-violet-600 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                          aria-label={`Edit ${task.title}`}
                        >
                          <Pencil size={13} />
                        </button>
                      )}
                    </div>
                    {(showProject && task.project) || task.due_date ? (
                      <div className="flex items-center gap-3 mt-2 pl-6 flex-wrap">
                        {showProject && task.project && (
                          <Link
                            to={`/projects/${task.project.id}`}
                            className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-violet-600 flex items-center gap-1 min-w-0"
                          >
                            <FolderKanban size={11} />
                            <span className="truncate max-w-[140px]">{task.project.name}</span>
                          </Link>
                        )}
                        {task.due_date && (
                          <span
                            className={`text-xs font-medium flex items-center gap-1 ${
                              days !== null && days < 0
                                ? 'text-rose-600 dark:text-rose-400'
                                : days !== null && days <= 2
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            <Calendar size={11} />
                            {formatDate(task.due_date, { month: 'short', day: 'numeric' })}
                          </span>
                        )}
                      </div>
                    ) : null}
                  </li>
                );
              })}
              {isOver && dropTarget.index >= items.length && items.length > 0 && <li aria-hidden className="h-0.5 mx-2 rounded bg-violet-500" />}
            </ul>

            {items.length === 0 && (
              <p className="text-xs text-center text-slate-400 py-8 font-medium">Drop tasks here</p>
            )}
          </section>
        );
      })}
    </div>
  );
}
