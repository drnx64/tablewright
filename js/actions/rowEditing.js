import { isRowIdAlias } from '../sql/schema.js';
import { applyDatabaseChange } from '../state/changeTracking.js';
import { quoteIdentifier } from '../sql/sqlText.js';
import { pushUndoEntry } from './undo.js';

export function insertRow(tableName, columnValues) {
  const quotedTable = quoteIdentifier(tableName);
  if (columnValues.length === 0) return applyDatabaseChange(`INSERT INTO ${quotedTable} DEFAULT VALUES`);
  const columnList = columnValues.map(({ columnName }) => quoteIdentifier(columnName)).join(', ');
  const placeholders = columnValues.map(() => '?').join(', ');
  applyDatabaseChange(
    `INSERT INTO ${quotedTable} (${columnList}) VALUES (${placeholders})`,
    columnValues.map(({ value }) => value),
  );
}

export function duplicateRow(tableName, columns, rowId) {
  const quotedTable = quoteIdentifier(tableName);
  const copiedColumns = columns.filter((column) => !isRowIdAlias(column, columns)).map((column) => quoteIdentifier(column.name));
  if (copiedColumns.length === 0) return applyDatabaseChange(`INSERT INTO ${quotedTable} DEFAULT VALUES`);
  const columnList = copiedColumns.join(', ');
  applyDatabaseChange(`INSERT INTO ${quotedTable} (${columnList}) SELECT ${columnList} FROM ${quotedTable} WHERE rowid = ?`, [rowId]);
}

export function deleteRow(tableName, columns, rowValues) {
  const [rowId, ...cellValues] = rowValues;
  applyDatabaseChange(`DELETE FROM ${quoteIdentifier(tableName)} WHERE rowid = ?`, [rowId]);
  pushUndoEntry({
    description: `deletion of row ${rowId}`,
    tableName,
    revert: () => restoreDeletedRow(tableName, columns, rowId, cellValues),
  });
}

function restoreDeletedRow(tableName, columns, rowId, cellValues) {
  const columnList = ['rowid', ...columns.map((column) => quoteIdentifier(column.name))].join(', ');
  const placeholders = ['?', ...columns.map(() => '?')].join(', ');
  applyDatabaseChange(`INSERT INTO ${quoteIdentifier(tableName)} (${columnList}) VALUES (${placeholders})`, [rowId, ...cellValues]);
}
