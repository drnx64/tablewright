import { STORAGE_KEYS, TOAST_KINDS } from '../constants.js';
import { appState } from '../state/appState.js';
import { requestRender, RENDER_SCOPES } from '../state/renderBus.js';
import { readPreference, writePreference } from '../storage/preferences.js';
import { createElement } from '../ui/dom.js';
import { openModalAsync } from '../ui/modal.js';
import { showToast } from '../ui/toast.js';

export function readSavedQueries() {
  return readPreference(STORAGE_KEYS.SAVED_QUERIES, []);
}

export async function saveCurrentQueryAsync() {
  const queryText = appState.sqlEditor.text.trim();
  if (!queryText) return showToast('Write a query before saving it', TOAST_KINDS.WARNING);
  const nameInput = createElement('input', { class: 'text-input', id: 'savedQueryName', 'aria-label': 'Query name' });
  const savedName = await openModalAsync({
    title: 'Save query',
    body: createElement('div', {}, createElement('label', { for: 'savedQueryName', class: 'field-label' }, 'Query name'), nameInput),
    actions: [{ label: 'Save query', run: () => storeQuery(nameInput.value.trim(), queryText) }],
  });
  if (savedName) showToast(`Saved ${savedName}`, TOAST_KINDS.SUCCESS);
}

export function deleteSavedQuery(queryName) {
  writePreference(STORAGE_KEYS.SAVED_QUERIES, readSavedQueries().filter((query) => query.name !== queryName));
  requestRender(RENDER_SCOPES.PANEL);
}

function storeQuery(queryName, queryText) {
  if (!queryName) throw new Error('Enter a name');
  const otherQueries = readSavedQueries().filter((query) => query.name !== queryName);
  writePreference(STORAGE_KEYS.SAVED_QUERIES, [{ name: queryName, text: queryText }, ...otherQueries]);
  requestRender(RENDER_SCOPES.PANEL);
  return queryName;
}
