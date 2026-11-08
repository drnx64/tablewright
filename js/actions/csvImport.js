import { TOAST_KINDS } from '../constants.js';
import { buildUniqueColumnNames, deriveTableNameFromFileName } from '../csv/csvHeaders.js';
import { parseCsv } from '../csv/csvParser.js';
import { createTableFromRecords } from '../sql/csvTable.js';
import { appState, isObjectNameTaken } from '../state/appState.js';
import { markDatabaseChanged } from '../state/changeTracking.js';
import { refreshDatabaseObjects } from '../state/databaseObjects.js';
import { requestRender } from '../state/renderBus.js';
import { openTableTab } from '../state/tabs.js';
import { createElement } from '../ui/dom.js';
import { formatCount } from '../ui/formatting.js';
import { openModalAsync } from '../ui/modal.js';
import { showErrorToast, showToast } from '../ui/toast.js';

export async function importCsvFileAsync(file) {
  try {
    await importParsedCsvAsync(file, parseCsv(await file.text()));
  } catch (error) {
    showErrorToast('Import failed', error, 'Check that the file is a CSV with a header row');
  }
}

async function importParsedCsvAsync(file, records) {
  if (records.length < 2) throw new Error('The CSV needs a header row and at least one data row');
  const columnNames = buildUniqueColumnNames(records[0]);
  const dataRecords = records.slice(1);
  const nameInput = createElement('input', { class: 'text-input', id: 'importTableName', 'aria-label': 'Table name' });
  nameInput.value = deriveTableNameFromFileName(file.name);
  const importedName = await openModalAsync({
    title: 'Import CSV',
    body: createImportForm(nameInput, dataRecords.length, columnNames.length),
    actions: [{ label: 'Import CSV', run: () => importIntoNewTable(nameInput.value.trim(), columnNames, dataRecords) }],
  });
  if (!importedName) return;
  openTableTab(importedName);
  requestRender();
  showToast(`Imported ${formatCount(dataRecords.length)} rows into ${importedName}`, TOAST_KINDS.SUCCESS);
}

function createImportForm(nameInput, rowCount, columnCount) {
  return createElement('div', {},
    createElement('p', { class: 'muted-text' }, `${formatCount(rowCount)} rows and ${columnCount} columns found. All columns are created as TEXT.`),
    createElement('label', { for: 'importTableName', class: 'field-label' }, 'Table name'),
    nameInput);
}

function importIntoNewTable(tableName, columnNames, dataRecords) {
  if (!tableName) throw new Error('Enter a table name');
  if (isObjectNameTaken(tableName)) throw new Error(`A table named ${tableName} already exists`);
  createTableFromRecords(appState.database, tableName, columnNames, dataRecords);
  markDatabaseChanged();
  refreshDatabaseObjects();
  return tableName;
}
