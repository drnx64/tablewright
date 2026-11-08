import { SEARCH_RESULT_ROW_LIMIT } from '../constants.js';
import { selectRows, selectScalar } from './database.js';
import { LIKE_ESCAPE_CLAUSE, quoteIdentifier, toContainsPattern, toSqlLiteral } from './sqlText.js';

export function searchDatabase(database, databaseObjects, searchText) {
  const pattern = toContainsPattern(searchText);
  return databaseObjects
    .filter((object) => !object.isVirtual)
    .map((object) => describeMatches(database, object.name, pattern))
    .filter(Boolean);
}

function describeMatches(database, objectName, pattern) {
  const columnNames = readColumnNamesOrEmpty(database, objectName);
  if (columnNames.length === 0) return null;
  const matchCount = countMatchesOrZero(database, objectName, columnNames, pattern);
  if (matchCount === 0) return null;
  return { objectName, matchCount, followUpQuery: buildFollowUpQuery(objectName, columnNames, pattern) };
}

function readColumnNamesOrEmpty(database, objectName) {
  try {
    return selectRows(database, `PRAGMA table_info(${quoteIdentifier(objectName)})`).rows.map((row) => row[1]);
  } catch {
    // An unreadable object has nothing to search.
    return [];
  }
}

function countMatchesOrZero(database, objectName, columnNames, pattern) {
  const condition = columnNames.map((name) => `CAST(${quoteIdentifier(name)} AS TEXT) LIKE ? ${LIKE_ESCAPE_CLAUSE}`).join(' OR ');
  try {
    return selectScalar(database, `SELECT COUNT(*) FROM ${quoteIdentifier(objectName)} WHERE ${condition}`, columnNames.map(() => pattern));
  } catch {
    // Broken views cannot be counted, so they report no matches.
    return 0;
  }
}

function buildFollowUpQuery(objectName, columnNames, pattern) {
  const condition = columnNames.map((name) => `CAST(${quoteIdentifier(name)} AS TEXT) LIKE ${toSqlLiteral(pattern)} ${LIKE_ESCAPE_CLAUSE}`).join(' OR ');
  return `SELECT * FROM ${quoteIdentifier(objectName)} WHERE ${condition} LIMIT ${SEARCH_RESULT_ROW_LIMIT};`;
}
