import { TOAST_KINDS } from '../constants.js';
import { serializeCsv } from '../csv/csvWriter.js';
import { selectRows } from '../sql/database.js';
import { buildSqlDump } from '../sql/sqlDump.js';
import { toPlainValue } from '../sql/sqlText.js';
import { buildExportQuery } from '../sql/tableQuery.js';
import { appState } from '../state/appState.js';
import { loadTableColumns } from '../state/tableSchema.js';
import { saveBlobAsFile } from '../ui/download.js';
import { formatCount } from '../ui/formatting.js';
import { showErrorToast, showToast } from '../ui/toast.js';

export const EXPORT_FORMATS = Object.freeze({ CSV: 'csv', JSON: 'json' });

export function exportTable(tab, format) {
  try {
    const query = buildExportQuery({ ...tab, columns: loadTableColumns(tab) });
    const { columnNames, rows } = selectRows(appState.database, query.sql, query.parameters);
    saveBlobAsFile(createExportBlob(format, columnNames, rows), `${tab.tableName}.${format}`);
    showToast(`Exported ${formatCount(rows.length)} rows as ${format.toUpperCase()}`, TOAST_KINDS.SUCCESS);
  } catch (error) {
    showErrorToast('Export failed', error, 'Check the filters and try again');
  }
}

export function exportResultAsCsv(columnNames, rows, fileName) {
  saveBlobAsFile(new Blob([serializeCsv(columnNames, rows)], { type: 'text/csv' }), fileName);
}

export function exportSqlDump() {
  try {
    const dumpText = buildSqlDump(appState.database, appState.objects);
    const baseName = appState.fileName.replace(/\.[^.]+$/, '');
    saveBlobAsFile(new Blob([dumpText], { type: 'application/sql' }), `${baseName}.sql`);
    showToast('SQL dump exported', TOAST_KINDS.SUCCESS);
  } catch (error) {
    showErrorToast('SQL dump failed', error, 'Virtual tables are skipped, so check for broken views');
  }
}

function createExportBlob(format, columnNames, rows) {
  if (format === EXPORT_FORMATS.CSV) return new Blob([serializeCsv(columnNames, rows)], { type: 'text/csv' });
  const records = rows.map((row) => Object.fromEntries(columnNames.map((name, position) => [name, toPlainValue(row[position])])));
  return new Blob([JSON.stringify(records, null, 2)], { type: 'application/json' });
}
