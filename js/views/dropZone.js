import { discardSavedSessionAsync, restoreSavedSessionAsync } from '../actions/autosave.js';
import { openDatabaseFilePicker } from '../actions/filePicker.js';
import { appState } from '../state/appState.js';
import { createButton } from '../ui/button.js';
import { createElement } from '../ui/dom.js';
import { formatByteSize, formatDateTime } from '../ui/formatting.js';

export function createDropZone() {
  return createElement('div', { class: 'drop-zone' },
    appState.loadErrorMessage && createElement('div', { class: 'error-block', role: 'alert' }, appState.loadErrorMessage),
    createPrompt(),
    createElement('p', { class: 'muted-text' }, 'Files are opened in your browser and never uploaded'),
    appState.savedSession && createRestoreCard(appState.savedSession));
}

function createPrompt() {
  if (appState.isOpeningFile) return createElement('p', { class: 'drop-title', role: 'status' }, 'Opening database…');
  return createElement('p', { class: 'drop-title' }, 'Drop a .db / .sqlite file here, or ',
    createButton({ label: 'Choose file', onClick: openDatabaseFilePicker }));
}

function createRestoreCard(session) {
  const details = `${session.name} · ${formatByteSize(session.size)} · saved ${formatDateTime(session.at)}`;
  return createElement('div', { class: 'notice restore-card' },
    createElement('strong', {}, 'Autosaved session found'),
    createElement('div', { class: 'muted-text' }, details),
    createElement('div', { class: 'button-row' },
      createButton({ label: 'Restore session', iconName: 'refresh', onClick: restoreSavedSessionAsync }),
      createButton({ label: 'Discard', iconName: 'trash', onClick: discardSavedSessionAsync })));
}
