/** "Mar 4, 2026" from an ISO date or datetime string. */
export function formatDate(value, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  if (!value) return '';
  // Date-only strings are parsed as UTC by JS; read them as local dates.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('en-US', options);
}

/** "2026-03-04" for an <input type="date">. */
export function toInputDate(value) {
  return value ? String(value).slice(0, 10) : '';
}

/** Whole days from today to the date; negative when it has passed. */
export function daysUntil(value) {
  if (!value) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const date = new Date(`${toInputDate(value)}T00:00:00`);
  return Math.round((date - today) / 86400000);
}
