import { selectRows } from './database.js';
import { quoteIdentifier, toSqlLiteral } from './sqlText.js';

const DUMP_HEADER = '-- Tablewright SQL dump';
const LIST_EXTRA_SCHEMA_SQL =
  "SELECT sql FROM sqlite_master WHERE type IN ('index','trigger') AND sql IS NOT NULL AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' ORDER BY type, name";

export function buildSqlDump(database, databaseObjects) {
  const tables = databaseObjects.filter((object) => !object.isView && !object.isVirtual);
  const views = databaseObjects.filter((object) => object.isView);
  const skippedVirtual = databaseObjects.filter((object) => object.isVirtual);
  const lines = [DUMP_HEADER, 'BEGIN TRANSACTION;'];
  tables.forEach((table) => lines.push(...describeTableStatements(database, table)));
  selectRows(database, LIST_EXTRA_SCHEMA_SQL).rows.forEach(([sql]) => lines.push(`${sql};`));
  views.forEach((view) => lines.push(`${view.createSql};`));
  skippedVirtual.forEach((table) => lines.push(`-- Skipped virtual table ${table.name}`));
  lines.push('COMMIT;');
  return lines.join('\n');
}

function describeTableStatements(database, table) {
  const { columnNames, rows } = selectRows(database, `SELECT * FROM ${quoteIdentifier(table.name)}`);
  const columnList = columnNames.map(quoteIdentifier).join(', ');
  const insertStatements = rows.map((row) => buildInsertStatement(table.name, columnList, row));
  return [`${table.createSql};`, ...insertStatements];
}

function buildInsertStatement(tableName, columnList, row) {
  const values = row.map(toSqlLiteral).join(', ');
  return `INSERT INTO ${quoteIdentifier(tableName)} (${columnList}) VALUES (${values});`;
}
