import { saveBlob } from './download';

function escape(value) {
  if (value === null || value === undefined) return '';
  let text = String(value);
  // Stop spreadsheet apps from running cell content as a formula.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Save rows as a CSV file.
 * @param {string} filename
 * @param {Array<object>} rows
 * @param {Array<{label: string, value: (row: object) => unknown}>} columns
 */
export function exportCsv(filename, rows, columns) {
  const lines = [
    columns.map((c) => escape(c.label)).join(','),
    ...rows.map((row) => columns.map((c) => escape(c.value(row))).join(',')),
  ];
  // The BOM makes Excel read the file as UTF-8 (₹, €, names with accents).
  saveBlob(new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }), filename);
}
