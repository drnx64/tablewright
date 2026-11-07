import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv } from '../js/csv/csvParser.js';
import { serializeCsv } from '../js/csv/csvWriter.js';
import { buildUniqueColumnNames, deriveTableNameFromFileName } from '../js/csv/csvHeaders.js';

test('parseCsv handles quotes, commas, CRLF and a missing final newline', () => {
  const records = parseCsv('name,note\r\n"Ada, L.","said ""hi"""\r\nBob,plain');
  assert.deepEqual(records, [['name', 'note'], ['Ada, L.', 'said "hi"'], ['Bob', 'plain']]);
});

test('parseCsv removes the byte order mark and blank lines', () => {
  assert.deepEqual(parseCsv('\uFEFFa,b\n\n1,2\n'), [['a', 'b'], ['1', '2']]);
});

test('serializeCsv quotes fields that need it and round-trips', () => {
  const text = serializeCsv(['a', 'b'], [['x,y', 'say "hi"'], [null, 'line\nbreak']]);
  assert.deepEqual(parseCsv(text), [['a', 'b'], ['x,y', 'say "hi"'], ['', 'line\nbreak']]);
});

test('buildUniqueColumnNames fills blanks and removes duplicates', () => {
  assert.deepEqual(buildUniqueColumnNames(['id', '', 'ID', 'id']), ['id', 'column_2', 'ID_2', 'id_3']);
});

test('deriveTableNameFromFileName produces a safe name', () => {
  assert.equal(deriveTableNameFromFileName('my data (v2).csv'), 'my_data_v2_');
});
