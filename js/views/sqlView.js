import { runEditorSql, loadQueryIntoEditor } from '../actions/sqlExecution.js';
import { exportResultAsCsv } from '../actions/exporting.js';
import { deleteSavedQuery, readSavedQueries, saveCurrentQueryAsync } from '../actions/savedQueries.js';
import { appState } from '../state/appState.js';
import { createButton } from '../ui/button.js';
import { createElement } from '../ui/dom.js';
import { formatCount } from '../ui/formatting.js';
import { createPopover } from '../ui/popover.js';
import { createResultFrame } from './resultGrid.js';

export function createSqlView() {
  const editor = appState.sqlEditor;
  const textArea = createElement('textarea', { class: 'sql-editor', 'aria-label': 'SQL editor', spellcheck: 'false' });
  textArea.value = editor.text;
  textArea.addEventListener('input', () => { editor.text = textArea.value; });
  textArea.addEventListener('keydown', runOnModifierEnter);
  return createElement('div', { class: 'sql-view' }, textArea, createSqlToolbar(editor), createResultsArea(editor), createHistoryList(editor));
}

function runOnModifierEnter(event) {
  if (!(event.ctrlKey || event.metaKey) || event.key !== 'Enter') return;
  event.preventDefault();
  runEditorSql();
}

function createSqlToolbar(editor) {
  const durationText = editor.durationMs === null ? null : createElement('span', { class: 'duration-text' }, `${editor.durationMs.toFixed(1)} ms`);
  return createElement('div', { class: 'toolbar flush' },
    createButton({ label: 'Run query', iconName: 'play', variant: 'primary', onClick: () => runEditorSql() }),
    createButton({ label: 'Explain', iconName: 'search', onClick: () => runEditorSql({ isExplain: true }) }),
    createSavedQueriesPopover(),
    createButton({ label: 'Save query', iconName: 'save', onClick: saveCurrentQueryAsync }),
    createElement('span', { class: 'muted-text' }, 'Ctrl+Enter or Cmd+Enter'),
    createElement('span', { class: 'spacer' }),
    durationText);
}

function createSavedQueriesPopover() {
  const savedQueries = readSavedQueries();
  const items = savedQueries.length > 0
    ? savedQueries.map(createSavedQueryItem)
    : [createElement('div', { class: 'muted-text popover-note' }, 'No saved queries yet. Use Save query to keep one.')];
  return createPopover({ label: 'Saved queries', iconName: 'bookmark', content: createElement('div', { class: 'popover-list' }, ...items) });
}

function createSavedQueryItem(savedQuery) {
  return createElement('div', { class: 'saved-query' },
    createElement('button', { class: 'popover-item', type: 'button', title: savedQuery.text, onclick: () => loadQueryIntoEditor(savedQuery.text) }, savedQuery.name),
    createButton({ iconName: 'trash', title: `Delete ${savedQuery.name}`, onClick: () => deleteSavedQuery(savedQuery.name) }));
}

function createResultsArea(editor) {
  const results = createElement('div', { class: 'sql-results' });
  if (editor.errorMessage) results.append(createElement('div', { class: 'error-block', role: 'alert' }, editor.errorMessage));
  if (editor.statusMessage) results.append(createElement('div', { class: 'notice' }, editor.statusMessage));
  editor.results.forEach((result, resultIndex) => results.append(createResultSection(result, resultIndex)));
  const isEmpty = !editor.errorMessage && !editor.statusMessage && editor.results.length === 0;
  if (isEmpty) results.append(createElement('div', { class: 'empty-state' }, 'Write a query above and choose Run query to see results here.'));
  return results;
}

function createResultSection(result, resultIndex) {
  const exportButton = result.rows.length > 0
    ? createButton({ label: 'Export CSV', iconName: 'download', onClick: () => exportResultAsCsv(result.columnNames, result.rows, `result-${resultIndex + 1}.csv`) })
    : null;
  const label = createElement('div', { class: 'result-label' }, createElement('span', {}, `Result ${resultIndex + 1} · ${formatCount(result.rows.length)} rows`), exportButton);
  const body = result.rows.length > 0 ? createResultFrame(result) : createElement('div', { class: 'muted-text' }, 'This query returned no rows.');
  return createElement('div', {}, label, body);
}

function createHistoryList(editor) {
  if (editor.history.length === 0) return null;
  const items = editor.history.map((query) => createElement('button', {
    class: 'history-item', type: 'button', title: query, onclick: () => loadQueryIntoEditor(query),
  }, query.replace(/\s+/g, ' ')));
  return createElement('div', { class: 'history-list', role: 'list', 'aria-label': 'Query history' }, ...items);
}
