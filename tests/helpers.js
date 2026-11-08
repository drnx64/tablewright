import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

async function loadSqlEngineAsync() {
  return require('sql.js/dist/sql-asm.js')();
}

export async function createTestDatabaseAsync() {
  const sqlEngine = await loadSqlEngineAsync();
  return new sqlEngine.Database();
}

export async function reopenDatabaseAsync(database) {
  const sqlEngine = await loadSqlEngineAsync();
  return new sqlEngine.Database(database.export());
}
