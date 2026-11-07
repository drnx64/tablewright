import { executeStatement, runInTransaction } from './database.js';
import { quoteIdentifier } from './sqlText.js';

export function createTableFromRecords(database, tableName, columnNames, dataRecords) {
  const columnDefinitions = columnNames.map((name) => `${quoteIdentifier(name)} TEXT`).join(', ');
  const placeholders = columnNames.map(() => '?').join(', ');
  runInTransaction(database, () => {
    database.exec(`CREATE TABLE ${quoteIdentifier(tableName)} (${columnDefinitions})`);
    dataRecords.forEach((record) => insertRecord(database, tableName, placeholders, columnNames, record));
  });
}

function insertRecord(database, tableName, placeholders, columnNames, record) {
  const values = columnNames.map((_, position) => record[position] ?? null);
  executeStatement(database, `INSERT INTO ${quoteIdentifier(tableName)} VALUES (${placeholders})`, values);
}
