import { appState } from '../state/appState.js';
import { applyDatabaseChange } from '../state/changeTracking.js';
import { selectRows } from '../sql/database.js';
import { quoteIdentifier } from '../sql/sqlText.js';
import { buildRowByIdQuery } from '../sql/tableQuery.js';
import { pushUndoEntry } from './undo.js';

export function updateCellValue(tab, rowIndex, columnIndex, newValue) {
  const rowId = tab.rows[rowIndex][0];
  const previousValue = tab.rows[rowIndex][columnIndex + 1];
  const columnName = tab.columns[columnIndex].name;
  writeCellValue(tab.tableName, columnName, rowId, newValue);
  pushUndoEntry({
    description: `edit of ${columnName}`,
    tableName: tab.tableName,
    revert: () => writeCellValue(tab.tableName, columnName, rowId, previousValue),
  });
  return readRowById(tab.tableName, rowId);
}

export function readRowById(tableName, rowId) {
  return selectRows(appState.database, buildRowByIdQuery(tableName), [rowId]).rows[0] ?? null;
}

function writeCellValue(tableName, columnName, rowId, value) {
  applyDatabaseChange(`UPDATE ${quoteIdentifier(tableName)} SET ${quoteIdentifier(columnName)} = ? WHERE rowid = ?`, [value, rowId]);
}
