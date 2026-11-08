import { readIndexes } from '../sql/schema.js';
import { appState } from '../state/appState.js';
import { loadTableColumns, loadTableForeignKeys } from '../state/tableSchema.js';
import { showTableQuery } from '../actions/sqlExecution.js';
import { createButton } from '../ui/button.js';
import { createElement } from '../ui/dom.js';
import { createViewModeToggle } from './tableToolbar.js';

export function createStructureNodes(tab, tableObject, onViewModeChange) {
  const toolbar = createElement('div', { class: 'toolbar' },
    createViewModeToggle(tab, onViewModeChange),
    createButton({ label: 'Query table', iconName: 'terminal', onClick: () => showTableQuery(tab.tableName) }));
  const content = createElement('div', { class: 'structure-view' },
    createSection('Create statement', createElement('pre', { class: 'code-block' }, tableObject.createSql || 'No statement is stored for this object')),
    createSection('Columns', createColumnsTable(tab)),
    createSection('Indexes', createIndexesTable(tab)),
    createSection('Foreign keys', createForeignKeysTable(tab)));
  return [createElement('div', { class: 'panel-column' }, toolbar, content)];
}

function createSection(title, content) {
  return createElement('section', {}, createElement('h3', { class: 'section-title spaced' }, title), content);
}

function createTable(headers, rows) {
  const headerCells = headers.map((header) => createElement('th', {}, header));
  const bodyRows = rows.map((row) => createElement('tr', {}, ...row.map((value) => createElement('td', {}, value ?? ''))));
  return createElement('table', { class: 'structure-table' }, createElement('thead', {}, createElement('tr', {}, ...headerCells)), createElement('tbody', {}, ...bodyRows));
}

function createColumnsTable(tab) {
  const rows = loadTableColumns(tab).map((column) => [
    column.name, column.declaredType, column.isNotNull ? 'Yes' : 'No', column.defaultValue,
    column.primaryKeyPosition > 0 ? `Yes (${column.primaryKeyPosition})` : 'No',
  ]);
  return createTable(['Name', 'Type', 'Not null', 'Default', 'Primary key'], rows);
}

function createIndexesTable(tab) {
  const indexes = readIndexesSafely(tab.tableName);
  if (indexes.length === 0) return createElement('p', { class: 'muted-text' }, 'This object has no indexes');
  const rows = indexes.map((index) => [index.name, index.isUnique ? 'Yes' : 'No', index.origin, index.columnNames.join(', ')]);
  return createTable(['Name', 'Unique', 'Origin', 'Columns'], rows);
}

function createForeignKeysTable(tab) {
  const foreignKeys = loadTableForeignKeys(tab);
  if (foreignKeys.length === 0) return createElement('p', { class: 'muted-text' }, 'This object has no foreign keys');
  const rows = foreignKeys.map((key) => [key.fromColumn, `${key.referencedTable}(${key.toColumn ?? ''})`, key.onUpdate, key.onDelete]);
  return createTable(['Column', 'References', 'On update', 'On delete'], rows);
}

function readIndexesSafely(tableName) {
  try {
    return readIndexes(appState.database, tableName);
  } catch {
    // Views have no index metadata.
    return [];
  }
}
