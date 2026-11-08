import { quoteIdentifier, toPlainValue, toSqlLiteral } from './sqlText.js';

const JSON_INDENT_SPACES = 2;

export function rowToJson(columns, rowValues) {
  const entries = columns.map((column, columnIndex) => [column.name, toPlainValue(rowValues[columnIndex + 1])]);
  return JSON.stringify(Object.fromEntries(entries), null, JSON_INDENT_SPACES);
}

export function rowToInsertStatement(tableName, columns, rowValues) {
  const columnList = columns.map((column) => quoteIdentifier(column.name)).join(', ');
  const valueList = columns.map((_, columnIndex) => toSqlLiteral(rowValues[columnIndex + 1])).join(', ');
  return `INSERT INTO ${quoteIdentifier(tableName)} (${columnList}) VALUES (${valueList});`;
}
