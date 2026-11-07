import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTestDatabaseAsync } from './helpers.js';
import { selectRows, executeStatement } from '../js/sql/database.js';
import { readDatabaseObjects, readTableColumns, readForeignKeys, readIndexes, isRowIdAlias } from '../js/sql/schema.js';
import { buildPageQuery, buildCountQuery, clampPageIndex } from '../js/sql/tableQuery.js';
import { buildSqlDump } from '../js/sql/sqlDump.js';
import { readColumnStatistics } from '../js/sql/columnStatistics.js';
import { readDatabaseInfo, runIntegrityCheck } from '../js/sql/databaseInfo.js';
import { createTableFromRecords } from '../js/sql/csvTable.js';
import { FILTER_OPERATORS, SORT_DIRECTIONS } from '../js/constants.js';

async function createSampleDatabaseAsync() {
  const database = await createTestDatabaseAsync();
  database.exec(`
    CREATE TABLE authors (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
    CREATE TABLE books (id INTEGER PRIMARY KEY, title TEXT, author_id INTEGER REFERENCES authors(id), price REAL);
    CREATE INDEX books_title ON books(title);
    CREATE VIEW book_titles AS SELECT title FROM books;
    INSERT INTO authors (name) VALUES ('Ada'), ('50%_off');
    INSERT INTO books (title, author_id, price) VALUES ('Notes', 1, 9.5), ('Sale', 2, NULL), ('Quote "x"', 1, 3);
  `);
  return database;
}

test('readDatabaseObjects classifies tables and views', async () => {
  const database = await createSampleDatabaseAsync();
  const objects = readDatabaseObjects(database);
  assert.deepEqual(objects.map((object) => object.name), ['authors', 'books', 'book_titles']);
  assert.equal(objects.find((object) => object.name === 'book_titles').isReadOnly, true);
  assert.equal(objects.find((object) => object.name === 'books').rowCount, 3);
});

test('schema readers describe columns, keys and indexes', async () => {
  const database = await createSampleDatabaseAsync();
  const columns = readTableColumns(database, 'books');
  assert.equal(isRowIdAlias(columns[0], columns), true);
  assert.equal(readForeignKeys(database, 'books')[0].referencedTable, 'authors');
  assert.deepEqual(readIndexes(database, 'books')[0].columnNames, ['title']);
});

test('page query filters, searches, sorts and paginates with bound parameters', async () => {
  const database = await createSampleDatabaseAsync();
  const columns = readTableColumns(database, 'authors');
  const options = {
    tableName: 'authors', isReadOnly: false, columns, pageIndex: 0, pageSize: 10,
    columnFilters: { 1: { operator: FILTER_OPERATORS.CONTAINS, value: '50%_' } },
    searchText: '', sort: { columnIndex: 1, direction: SORT_DIRECTIONS.DESCENDING },
  };
  const { rows } = selectRows(database, buildPageQuery(options).sql, buildPageQuery(options).parameters);
  assert.deepEqual(rows.map((row) => row[2]), ['50%_off']);
  assert.equal(selectRows(database, buildCountQuery(options).sql, buildCountQuery(options).parameters).rows[0][0], 1);
});

test('search text matches across every column', async () => {
  const database = await createSampleDatabaseAsync();
  const columns = readTableColumns(database, 'books');
  const options = { tableName: 'books', isReadOnly: false, columns, columnFilters: {}, searchText: 'quote', sort: null, pageIndex: 0, pageSize: 10 };
  const query = buildPageQuery(options);
  assert.equal(selectRows(database, query.sql, query.parameters).rows.length, 1);
});

test('clampPageIndex keeps the page inside the result range', () => {
  assert.equal(clampPageIndex(Infinity, 250, 100), 2);
  assert.equal(clampPageIndex(5, 0, 100), 0);
  assert.equal(clampPageIndex(-1, 50, 100), 0);
});

test('sql dump recreates the database', async () => {
  const database = await createSampleDatabaseAsync();
  const dump = buildSqlDump(database, readDatabaseObjects(database));
  const restored = await createTestDatabaseAsync();
  restored.exec(dump);
  assert.equal(selectRows(restored, 'SELECT COUNT(*) FROM books').rows[0][0], 3);
  assert.equal(selectRows(restored, "SELECT title FROM books WHERE id = 3").rows[0][0], 'Quote "x"');
  assert.equal(selectRows(restored, "SELECT COUNT(*) FROM sqlite_master WHERE name = 'books_title'").rows[0][0], 1);
});

test('column statistics count nulls, distinct values and numeric average', async () => {
  const database = await createSampleDatabaseAsync();
  const statistics = readColumnStatistics(database, 'books', 'price');
  assert.deepEqual(
    { totalRows: statistics.totalRows, nullCount: statistics.nullCount, distinctCount: statistics.distinctCount, minimum: statistics.minimum, maximum: statistics.maximum },
    { totalRows: 3, nullCount: 1, distinctCount: 2, minimum: 3, maximum: 9.5 },
  );
  assert.equal(statistics.average, 6.25);
});

test('database info and integrity check report on a healthy database', async () => {
  const database = await createSampleDatabaseAsync();
  assert.equal(typeof readDatabaseInfo(database).sqliteVersion, 'string');
  assert.equal(runIntegrityCheck(database).isHealthy, true);
});

test('createTableFromRecords imports ragged rows and rolls back on failure', async () => {
  const database = await createTestDatabaseAsync();
  createTableFromRecords(database, 'imported', ['a', 'b'], [['1', '2'], ['3']]);
  assert.deepEqual(selectRows(database, 'SELECT a, b FROM imported ORDER BY a').rows, [['1', '2'], ['3', null]]);
  assert.throws(() => createTableFromRecords(database, 'imported', ['a'], [['1']]));
  executeStatement(database, 'INSERT INTO imported (a) VALUES (?)', ['4']);
  assert.equal(selectRows(database, 'SELECT COUNT(*) FROM imported').rows[0][0], 3);
});
