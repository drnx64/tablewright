import { readColumnStatistics } from '../sql/columnStatistics.js';
import { appState } from '../state/appState.js';
import { createElement } from '../ui/dom.js';
import { formatCount } from '../ui/formatting.js';
import { openInformationDialog } from '../ui/modal.js';
import { showErrorToast } from '../ui/toast.js';

const AVERAGE_FRACTION_DIGITS = 4;

export function openColumnStatisticsDialog(tableName, columnName) {
  try {
    const statistics = readColumnStatistics(appState.database, tableName, columnName);
    openInformationDialog({ title: `Statistics for ${columnName}`, body: createStatisticsTable(statistics) });
  } catch (error) {
    showErrorToast('Could not read statistics', error, 'Check that the column can be queried');
  }
}

function createStatisticsTable(statistics) {
  const rows = [
    ['Rows', formatCount(statistics.totalRows)],
    ['NULL values', formatCount(statistics.nullCount)],
    ['Distinct values', formatCount(statistics.distinctCount)],
    ['Minimum', formatValue(statistics.minimum)],
    ['Maximum', formatValue(statistics.maximum)],
    ['Average of numbers', formatAverage(statistics.average)],
  ];
  const bodyRows = rows.map(([label, value]) => createElement('tr', {}, createElement('th', {}, label), createElement('td', {}, value)));
  return createElement('table', { class: 'structure-table' }, createElement('tbody', {}, ...bodyRows));
}

function formatValue(value) {
  if (value === null) return 'none';
  return value instanceof Uint8Array ? `blob · ${value.length} B` : String(value);
}

function formatAverage(average) {
  return average === null ? 'none' : Number(average.toFixed(AVERAGE_FRACTION_DIGITS)).toString();
}
