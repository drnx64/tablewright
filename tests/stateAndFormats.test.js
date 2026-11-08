import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTestDatabaseAsync, reopenDatabaseAsync } from './helpers.js';
import { SORT_DIRECTIONS, FILTER_OPERATORS } from '../js/constants.js';
import { nextSortState, sortRowsByColumn } from '../js/state/sorting.js';
import { rowToInsertStatement, rowToJson } from '../js/sql/rowFormats.js';
import { searchDatabase } from '../js/sql/databaseSearch.js';
import { readDatabaseObjects, readTableColumns } from '../js/sql/schema.js';
import { buildCountQuery, buildExportQuery } from '../js/sql/tableQuery.js';

test('nextSortState cycles ascending, descending, none and resets on a new column', () => {
  const ascending = nextSortState(null, 2);
  assert.deepEqual(ascending, { columnIndex: 2, direction: SORT_DIRECTIONS.ASCENDING });
  assert.deepEqual(nextSortState(ascending, 2), { columnIndex: 2, direction: SORT_DIRECTIONS.DESCENDING });
  assert.equal(nextSortState({ columnIndex: 2, direction: SORT_DIRECTIONS.DESCENDING }, 2), null);
  assert.deepEqual(nextSortState(ascending, 5), { columnIndex: 5, direction: SORT_DIRECTIONS.ASCENDING });
});

test('sortRowsByColumn orders numbers numerically, text naturally and NULL first', () => {
  const rows = [[10, 'file10'], [2, 'file2'], [null, null]];
  assert.deepEqual(sortRowsByColumn(rows, 0, SORT_DIRECTIONS.ASCENDING).map((row) => row[0]), [null, 2, 10]);
  assert.deepEqual(sortRowsByColumn(rows, 1, SORT_DIRECTIONS.DESCENDING).map((row) => row[1]), ['file10', 'file2', null]);
  assert.deepEqual(rows[0], [10, 'file10'], 'the input array is not mutated');
});

test('row formats include the row id offset, hex blobs and escaped quotes', () => {
  const columns = [{ name: 'title' }, { name: 'data' }];
  const rowValues = [7, "it's", new Uint8Array([171])];
  assert.deepEqual(JSON.parse(rowToJson(columns, rowValues)), { title: "it's", data: 'ab' });
  assert.equal(rowToInsertStatement('my table', columns, rowValues), `INSERT INTO "my table" ("title", "data") VALUES ('it''s', X'ab');`);
});

test('searchDatabase counts matching rows per object and builds a follow-up query', async () => {
  const database = await createTestDatabaseAsync();
  database.exec(`CREATE TABLE notes (id INTEGER PRIMARY KEY, body TEXT); INSERT INTO notes (body) VALUES ('100% sure'), ('maybe'), ('100% again');`);
  const matches = searchDatabase(database, readDatabaseObjects(database), '100%');
  assert.equal(matches.length, 1);
  assert.equal(matches[0].matchCount, 2);
  assert.match(matches[0].followUpQuery, /LIKE '%100\\%%' ESCAPE/);
  assert.deepEqual(searchDatabase(database, readDatabaseObjects(database), 'absent'), []);
});

test('virtual tables are detected as read-only without needing their module', async () => {
  const database = await createTestDatabaseAsync();
  database.exec(`PRAGMA writable_schema = ON; INSERT INTO sqlite_master (type, name, tbl_name, rootpage, sql) VALUES ('table', 'docs', 'docs', 0, 'CREATE VIRTUAL TABLE docs USING fts5(body)'); PRAGMA writable_schema = OFF;`);
  const reopenedDatabase = await reopenDatabaseAsync(database);
  const [docs] = readDatabaseObjects(reopenedDatabase);
  assert.equal(docs.isVirtual, true);
  assert.equal(docs.isReadOnly, true);
  assert.equal(docs.moduleName, 'fts5');
  assert.equal(docs.rowCount, null);
  assert.throws(() => readTableColumns(reopenedDatabase, 'docs'), /no such module/);
});

test('count and export queries share the same filters and ordering rules', async () => {
  const database = await createTestDatabaseAsync();
  database.exec('CREATE TABLE items (id INTEGER PRIMARY KEY, label TEXT);');
  const columns = readTableColumns(database, 'items');
  const options = {
    tableName: 'items', columns, searchText: '', sort: null,
    columnFilters: { 1: { operator: FILTER_OPERATORS.IS_NULL, value: '' } },
  };
  assert.equal(buildCountQuery(options).sql, 'SELECT COUNT(*) FROM "items" WHERE "label" IS NULL');
  assert.equal(buildExportQuery(options).sql, 'SELECT * FROM "items" WHERE "label" IS NULL');
  assert.deepEqual(buildCountQuery(options).parameters, []);
});
