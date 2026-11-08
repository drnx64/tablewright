import { runEditorSql, loadQueryIntoEditor } from '../actions/sqlExecution.js';
import { searchDatabase } from '../sql/databaseSearch.js';
import { appState } from '../state/appState.js';
import { createButton } from '../ui/button.js';
import { createElement } from '../ui/dom.js';
import { formatCount } from '../ui/formatting.js';
import { showErrorToast } from '../ui/toast.js';

export function openFindDialog() {
  const dialog = createElement('dialog', { class: 'dialog-panel', 'aria-label': 'Find in database' });
  const searchInput = createElement('input', { class: 'text-input', type: 'search', placeholder: 'Text to find in every table', 'aria-label': 'Search text' });
  const resultList = createElement('div', { class: 'result-list', role: 'status' });
  const search = () => renderMatches(resultList, searchInput.value, dialog);
  searchInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    search();
  });
  dialog.append(
    createElement('h2', { class: 'dialog-title' }, 'Find in database'),
    createElement('div', { class: 'dialog-body' }, searchInput, resultList),
    createElement('div', { class: 'dialog-footer' },
      createButton({ label: 'Close', onClick: () => dialog.close() }),
      createButton({ label: 'Search', variant: 'primary', onClick: search })));
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  searchInput.focus();
}

function renderMatches(resultList, searchText, dialog) {
  resultList.replaceChildren();
  if (!searchText) return;
  try {
    const matches = searchDatabase(appState.database, appState.objects, searchText);
    const items = matches.map((match) => createMatchButton(match, dialog));
    resultList.append(...(items.length > 0 ? items : [createElement('div', { class: 'empty-state compact' }, 'No matches found in any table')]));
  } catch (error) {
    showErrorToast('Search failed', error, 'Try a shorter search');
  }
}

function createMatchButton(match, dialog) {
  return createElement('button', {
    class: 'result-item', type: 'button',
    onclick: () => {
      dialog.close();
      loadQueryIntoEditor(match.followUpQuery);
      runEditorSql();
    },
  }, `${match.objectName} · ${formatCount(match.matchCount)} matching rows`);
}
