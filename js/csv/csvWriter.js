import { toPlainValue } from '../sql/sqlText.js';

const NEEDS_QUOTING_PATTERN = /[",\r\n]/;
const RECORD_SEPARATOR = '\r\n';

export function escapeCsvField(value) {
  if (value === null || value === undefined) return '';
  const text = String(toPlainValue(value));
  return NEEDS_QUOTING_PATTERN.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function serializeCsv(columnNames, rows) {
  return [columnNames, ...rows].map((record) => record.map(escapeCsvField).join(',')).join(RECORD_SEPARATOR);
}
