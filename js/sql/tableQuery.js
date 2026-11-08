import { FILTER_OPERATORS, ROW_ID_ALIAS, SORT_DIRECTIONS } from '../constants.js';
import { LIKE_ESCAPE_CLAUSE, quoteIdentifier, toContainsPattern } from './sqlText.js';

const FILTER_CONDITION_BUILDERS = {
  [FILTER_OPERATORS.IS_NULL]: (quotedColumn) => ({ sql: `${quotedColumn} IS NULL`, parameters: [] }),
  [FILTER_OPERATORS.EQUALS]: (quotedColumn, value) => ({ sql: `CAST(${quotedColumn} AS TEXT) = ?`, parameters: [value] }),
  [FILTER_OPERATORS.CONTAINS]: (quotedColumn, value) => ({
    sql: `CAST(${quotedColumn} AS TEXT) LIKE ? ${LIKE_ESCAPE_CLAUSE}`,
    parameters: [toContainsPattern(value)],
  }),
};

export function buildWhereClause({ columns, columnFilters, searchText }) {
  const conditions = [...buildColumnFilterConditions(columns, columnFilters), ...buildSearchConditions(columns, searchText)];
  if (conditions.length === 0) return { sql: '', parameters: [] };
  return {
    sql: ` WHERE ${conditions.map((condition) => condition.sql).join(' AND ')}`,
    parameters: conditions.flatMap((condition) => condition.parameters),
  };
}

export function buildOrderClause(columns, sort) {
  if (!sort) return '';
  const direction = sort.direction === SORT_DIRECTIONS.DESCENDING ? 'DESC' : 'ASC';
  return ` ORDER BY ${quoteIdentifier(columns[sort.columnIndex].name)} ${direction}`;
}

export function buildCountQuery(options) {
  const where = buildWhereClause(options);
  return { sql: `SELECT COUNT(*) FROM ${quoteIdentifier(options.tableName)}${where.sql}`, parameters: where.parameters };
}

export function buildPageQuery(options) {
  const where = buildWhereClause(options);
  const rowIdSelection = `${options.isReadOnly ? 'NULL' : 'rowid'} AS ${ROW_ID_ALIAS}`;
  const orderClause = buildOrderClause(options.columns, options.sort);
  return {
    sql: `SELECT ${rowIdSelection}, * FROM ${quoteIdentifier(options.tableName)}${where.sql}${orderClause} LIMIT ? OFFSET ?`,
    parameters: [...where.parameters, options.pageSize, options.pageIndex * options.pageSize],
  };
}

export function buildExportQuery(options) {
  const where = buildWhereClause(options);
  const orderClause = buildOrderClause(options.columns, options.sort);
  return { sql: `SELECT * FROM ${quoteIdentifier(options.tableName)}${where.sql}${orderClause}`, parameters: where.parameters };
}

export function clampPageIndex(pageIndex, totalRowCount, pageSize) {
  const lastPageIndex = Math.max(0, Math.ceil(totalRowCount / pageSize) - 1);
  return Math.max(0, Math.min(pageIndex, lastPageIndex));
}

function buildColumnFilterConditions(columns, columnFilters) {
  return Object.entries(columnFilters).map(([columnIndex, filter]) => {
    const quotedColumn = quoteIdentifier(columns[columnIndex].name);
    return FILTER_CONDITION_BUILDERS[filter.operator](quotedColumn, filter.value);
  });
}

function buildSearchConditions(columns, searchText) {
  if (!searchText) return [];
  const searchPattern = toContainsPattern(searchText);
  const columnMatches = columns.map((column) => `CAST(${quoteIdentifier(column.name)} AS TEXT) LIKE ? ${LIKE_ESCAPE_CLAUSE}`);
  return [{ sql: `(${columnMatches.join(' OR ')})`, parameters: columns.map(() => searchPattern) }];
}

export function buildRowByIdQuery(tableName) {
  return `SELECT rowid AS ${ROW_ID_ALIAS}, * FROM ${quoteIdentifier(tableName)} WHERE rowid = ?`;
}
