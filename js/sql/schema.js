import { selectRows, selectScalar } from './database.js';
import { quoteIdentifier } from './sqlText.js';

const VIRTUAL_TABLE_PATTERN = /^\s*create\s+virtual\s+table/i;
const WITHOUT_ROWID_PATTERN = /without\s+rowid/i;
const MODULE_NAME_PATTERN = /using\s+(\w+)/i;
const LIST_OBJECTS_SQL =
  "SELECT name, type, sql FROM sqlite_master WHERE type IN ('table','view') AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY type, name";

export function readDatabaseObjects(database) {
  const { rows } = selectRows(database, LIST_OBJECTS_SQL);
  return rows.map(([name, type, createSql]) => describeObject(database, name, type, createSql));
}

export function readTableColumns(database, tableName) {
  const { rows } = selectRows(database, `PRAGMA table_info(${quoteIdentifier(tableName)})`);
  return rows.map(toColumnDescription);
}

export function readForeignKeys(database, tableName) {
  const { rows } = selectRows(database, `PRAGMA foreign_key_list(${quoteIdentifier(tableName)})`);
  return rows.map(([, , referencedTable, fromColumn, toColumn, onUpdate, onDelete]) => ({
    referencedTable, fromColumn, toColumn, onUpdate, onDelete,
  }));
}

export function readIndexes(database, tableName) {
  const { rows } = selectRows(database, `PRAGMA index_list(${quoteIdentifier(tableName)})`);
  return rows.map(([, name, uniqueFlag, origin]) => ({
    name, origin, isUnique: uniqueFlag === 1, columnNames: readIndexColumnNames(database, name),
  }));
}

export function countRowsOrNull(database, objectName) {
  try {
    return selectScalar(database, `SELECT COUNT(*) FROM ${quoteIdentifier(objectName)}`);
  } catch {
    // Broken views and tables whose module is missing cannot be counted.
    return null;
  }
}

export function isRowIdAlias(column, columns) {
  const primaryKeyColumns = columns.filter((candidate) => candidate.primaryKeyPosition > 0);
  const isOnlyPrimaryKey = primaryKeyColumns.length === 1 && column.primaryKeyPosition === 1;
  return isOnlyPrimaryKey && /^integer$/i.test(column.declaredType);
}

export function isNumericDeclaredType(declaredType) {
  return /INT|REAL|FLOA|DOUB|NUM|DEC/i.test(declaredType);
}

function describeObject(database, name, type, createSql) {
  const sqlText = createSql ?? '';
  const isView = type === 'view';
  const isVirtual = VIRTUAL_TABLE_PATTERN.test(sqlText);
  const isReadOnly = isView || isVirtual || WITHOUT_ROWID_PATTERN.test(sqlText);
  return {
    name, type, createSql, isView, isVirtual, isReadOnly,
    moduleName: (sqlText.match(MODULE_NAME_PATTERN) ?? [])[1] ?? '',
    rowCount: countRowsOrNull(database, name),
    readOnlyReason: describeReadOnlyReason({ isView, isVirtual }),
  };
}

function describeReadOnlyReason({ isView, isVirtual }) {
  if (isView) return 'Views have no rowid, so rows cannot be edited';
  if (isVirtual) return 'Virtual tables cannot be edited here';
  return 'WITHOUT ROWID tables have no rowid, so rows cannot be edited here';
}

function toColumnDescription([, name, declaredType, notNullFlag, defaultValue, primaryKeyPosition]) {
  return { name, declaredType: declaredType || '', isNotNull: notNullFlag === 1, defaultValue, primaryKeyPosition };
}

function readIndexColumnNames(database, indexName) {
  const { rows } = selectRows(database, `PRAGMA index_info(${quoteIdentifier(indexName)})`);
  return rows.map(([, , columnName]) => columnName);
}
