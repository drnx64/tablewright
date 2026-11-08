import { exportSqlDump } from '../actions/exporting.js';
import { readDatabaseInfo, runIntegrityCheck } from '../sql/databaseInfo.js';
import { appState } from '../state/appState.js';
import { createButton } from '../ui/button.js';
import { createElement } from '../ui/dom.js';
import { formatByteSize, formatCount } from '../ui/formatting.js';
import { openInformationDialog } from '../ui/modal.js';
import { showErrorToast } from '../ui/toast.js';

export function openDatabaseInfoDialog() {
  try {
    openInformationDialog({ title: 'Database information', body: createInfoBody(readDatabaseInfo(appState.database)) });
  } catch (error) {
    showErrorToast('Could not read database information', error, 'Try again after reopening the file');
  }
}

function createInfoBody(info) {
  const resultArea = createElement('div', { class: 'integrity-result', role: 'status' });
  const rows = [
    ['File', appState.fileName],
    ['Tables and views', formatCount(appState.objects.length)],
    ['SQLite version', info.sqliteVersion],
    ['Page size', formatByteSize(info.pageSize)],
    ['Page count', formatCount(info.pageCount)],
    ['Text encoding', info.textEncoding],
    ['User version', String(info.userVersion)],
  ].map(([label, value]) => createElement('tr', {}, createElement('th', {}, label), createElement('td', {}, value)));
  return createElement('div', {},
    createElement('table', { class: 'structure-table' }, createElement('tbody', {}, ...rows)),
    createElement('div', { class: 'button-row spaced' },
      createButton({ label: 'Run integrity check', iconName: 'info', onClick: () => showIntegrityResult(resultArea) }),
      createButton({ label: 'Export SQL dump', iconName: 'download', onClick: exportSqlDump })),
    resultArea);
}

function showIntegrityResult(resultArea) {
  try {
    const { isHealthy, messages } = runIntegrityCheck(appState.database);
    resultArea.className = isHealthy ? 'integrity-result notice' : 'integrity-result error-block';
    resultArea.textContent = isHealthy ? 'Integrity check passed: no problems found' : messages.join('\n');
  } catch (error) {
    showErrorToast('Integrity check failed', error, 'Try again after reopening the file');
  }
}
