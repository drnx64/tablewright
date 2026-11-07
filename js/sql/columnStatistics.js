import { selectRows } from './database.js';
import { quoteIdentifier } from './sqlText.js';

export function readColumnStatistics(database, tableName, columnName) {
  const column = quoteIdentifier(columnName);
  const numericAverage = `AVG(CASE WHEN typeof(${column}) IN ('integer','real') THEN ${column} END)`;
  const { rows } = selectRows(
    database,
    `SELECT COUNT(*), COUNT(${column}), COUNT(DISTINCT ${column}), MIN(${column}), MAX(${column}), ${numericAverage} FROM ${quoteIdentifier(tableName)}`,
  );
  const [totalRows, nonNullCount, distinctCount, minimum, maximum, average] = rows[0];
  return { totalRows, nullCount: totalRows - nonNullCount, distinctCount, minimum, maximum, average };
}
