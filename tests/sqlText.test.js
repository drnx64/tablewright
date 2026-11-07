import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quoteIdentifier, escapeLikePattern, toSqlLiteral, bytesToHex, formatBytesPreview } from '../js/sql/sqlText.js';

test('quoteIdentifier doubles embedded quotes', () => {
  assert.equal(quoteIdentifier('my "table"'), '"my ""table"""');
});

test('escapeLikePattern escapes wildcard characters', () => {
  assert.equal(escapeLikePattern('50%_off\\'), '50\\%\\_off\\\\');
});

test('toSqlLiteral renders each value type', () => {
  assert.equal(toSqlLiteral(null), 'NULL');
  assert.equal(toSqlLiteral(42), '42');
  assert.equal(toSqlLiteral("it's"), "'it''s'");
  assert.equal(toSqlLiteral(new Uint8Array([1, 255])), "X'01ff'");
});

test('formatBytesPreview truncates long byte arrays', () => {
  assert.equal(bytesToHex(new Uint8Array([10, 11])), '0a0b');
  assert.equal(formatBytesPreview(new Uint8Array([1, 2, 3]), 2), '01 02 …');
});
