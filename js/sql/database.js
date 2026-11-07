export function selectRows(database, sqlText, parameters = []) {
  const statement = database.prepare(sqlText);
  try {
    return readAllRows(statement, parameters);
  } finally {
    statement.free();
  }
}

export function selectScalar(database, sqlText, parameters = []) {
  return selectRows(database, sqlText, parameters).rows[0][0];
}

export function executeStatement(database, sqlText, parameters = []) {
  const statement = database.prepare(sqlText);
  try {
    statement.bind(parameters);
    statement.step();
  } finally {
    statement.free();
  }
}

export function runInTransaction(database, work) {
  database.exec('BEGIN');
  try {
    work();
    database.exec('COMMIT');
  } catch (error) {
    rollbackQuietly(database);
    throw error;
  }
}

function readAllRows(statement, parameters) {
  statement.bind(parameters);
  const rows = [];
  while (statement.step()) rows.push(statement.get());
  return { columnNames: statement.getColumnNames(), rows };
}

function rollbackQuietly(database) {
  try {
    database.exec('ROLLBACK');
  } catch {
    // The original error is more useful than a failed rollback of an already ended transaction.
  }
}
