import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

export async function createTestDatabaseAsync() {
  const initSqlJs = require('sql.js/dist/sql-asm.js');
  const SQL = await initSqlJs();
  return new SQL.Database();
}
