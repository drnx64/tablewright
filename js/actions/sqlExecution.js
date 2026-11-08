import { SQL_HISTORY_LIMIT, SQL_TAB_ID, STORAGE_KEYS, DEFAULT_QUERY_ROW_LIMIT } from '../constants.js';
import { quoteIdentifier } from '../sql/sqlText.js';
import { appState, hasOpenDatabase } from '../state/appState.js';
import { markDatabaseChanged } from '../state/changeTracking.js';
import { refreshDatabaseObjects } from '../state/databaseObjects.js';
import { requestRender } from '../state/renderBus.js';
import { writePreference } from '../storage/preferences.js';
import { describeError } from '../ui/formatting.js';
import { selectElement } from '../ui/dom.js';

const WRITE_KEYWORD_PATTERN = /\b(insert|update|delete|replace|create|drop|alter|reindex|vacuum|attach|detach)\b/i;
const EXPLAIN_PREFIX = 'EXPLAIN QUERY PLAN ';
const TRAILING_SEMICOLONS = /;+\s*$/;

export function runEditorSql({ isExplain = false } = {}) {
  const editor = appState.sqlEditor;
  const statementText = buildExecutableText(editor.text, isExplain);
  if (!hasOpenDatabase() || statementText === '') return;
  const startTime = performance.now();
  recordExecutionOutcome(editor, statementText);
  editor.durationMs = performance.now() - startTime;
  rememberQuery(editor, statementText);
  requestRender();
  selectElement('.sql-editor')?.focus();
}

export function showTableQuery(tableName) {
  appState.sqlEditor.text = `SELECT * FROM ${quoteIdentifier(tableName)} LIMIT ${DEFAULT_QUERY_ROW_LIMIT};`;
  appState.activeTabId = SQL_TAB_ID;
  requestRender();
  selectElement('.sql-editor')?.focus();
}

export function loadQueryIntoEditor(queryText) {
  appState.sqlEditor.text = queryText;
  appState.activeTabId = SQL_TAB_ID;
  requestRender();
}

function buildExecutableText(editorText, isExplain) {
  const trimmedText = editorText.trim();
  return isExplain ? EXPLAIN_PREFIX + trimmedText.replace(TRAILING_SEMICOLONS, '') : trimmedText;
}

function recordExecutionOutcome(editor, statementText) {
  try {
    const resultSets = appState.database.exec(statementText);
    editor.errorMessage = '';
    editor.results = resultSets.map((resultSet) => ({ columnNames: resultSet.columns, rows: resultSet.values }));
    editor.statusMessage = resultSets.length ? '' : `Statement ran. ${appState.database.getRowsModified()} rows affected.`;
    if (WRITE_KEYWORD_PATTERN.test(statementText)) applySchemaChange();
  } catch (error) {
    editor.errorMessage = describeError(error);
    editor.results = [];
    editor.statusMessage = '';
  }
}

function applySchemaChange() {
  markDatabaseChanged();
  refreshDatabaseObjects();
}

function rememberQuery(editor, statementText) {
  const otherQueries = editor.history.filter((query) => query !== statementText);
  editor.history = [statementText, ...otherQueries].slice(0, SQL_HISTORY_LIMIT);
  writePreference(STORAGE_KEYS.SQL_HISTORY, editor.history);
}
