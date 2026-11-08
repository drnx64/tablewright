import { setAutosaveEnabled } from '../actions/autosave.js';
import { createEmptyDatabaseAsync, downloadDatabase } from '../actions/databaseFiles.js';
import { openDatabaseFilePicker } from '../actions/filePicker.js';
import { appState, hasOpenDatabase } from '../state/appState.js';
import { selectElement } from '../ui/dom.js';
import { formatByteSize, formatClockTime } from '../ui/formatting.js';
import { toggleCompactRows, toggleSidebar, toggleTheme } from './appearance.js';
import { openShortcutsDialog } from './shortcutsDialog.js';

export function wireTopBar() {
  selectElement('#sidebarToggle').addEventListener('click', toggleSidebar);
  selectElement('#openFileButton').addEventListener('click', openDatabaseFilePicker);
  selectElement('#newDatabaseButton').addEventListener('click', createEmptyDatabaseAsync);
  selectElement('#downloadButton').addEventListener('click', downloadDatabase);
  selectElement('#autosaveButton').addEventListener('click', () => setAutosaveEnabled(!appState.isAutosaveEnabled));
  selectElement('#densityButton').addEventListener('click', toggleCompactRows);
  selectElement('#helpButton').addEventListener('click', openShortcutsDialog);
  selectElement('#themeButton').addEventListener('click', toggleTheme);
}

export function renderTopBar() {
  selectElement('#downloadButton').disabled = !hasOpenDatabase();
  selectElement('#unsavedIndicator').hidden = !appState.hasUnsavedChanges;
  selectElement('#statusText').textContent = describeStatus();
  selectElement('#autosaveButton').setAttribute('aria-pressed', String(appState.isAutosaveEnabled));
  document.title = hasOpenDatabase() ? `${appState.fileName} · Tablewright` : 'Tablewright';
}

function describeStatus() {
  if (!hasOpenDatabase()) return '';
  const base = `${appState.fileName} · ${formatByteSize(appState.fileSizeBytes)}`;
  return appState.lastAutosavedAt ? `${base} · autosaved ${formatClockTime(appState.lastAutosavedAt)}` : base;
}
