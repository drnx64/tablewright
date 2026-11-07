import { selectRows, selectScalar } from './database.js';

const INTEGRITY_OK_MESSAGE = 'ok';

export function readDatabaseInfo(database) {
  return {
    sqliteVersion: selectScalar(database, 'SELECT sqlite_version()'),
    pageSize: selectScalar(database, 'PRAGMA page_size'),
    pageCount: selectScalar(database, 'PRAGMA page_count'),
    textEncoding: selectScalar(database, 'PRAGMA encoding'),
    userVersion: selectScalar(database, 'PRAGMA user_version'),
  };
}

export function runIntegrityCheck(database) {
  const messages = selectRows(database, 'PRAGMA integrity_check').rows.map(([message]) => message);
  return { isHealthy: messages.length === 1 && messages[0] === INTEGRITY_OK_MESSAGE, messages };
}
