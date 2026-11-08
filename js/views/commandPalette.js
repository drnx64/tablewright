import { PALETTE_RESULT_LIMIT, SQL_TAB_ID, TOAST_KINDS } from '../constants.js';
import { setAutosaveEnabled } from '../actions/autosave.js';
import { createEmptyDatabaseAsync, downloadDatabase } from '../actions/databaseFiles.js';
import { exportSqlDump } from '../actions/exporting.js';
import { openCsvFilePicker, openDatabaseFilePicker } from '../actions/filePicker.js';
import { undoLastChange } from '../actions/undo.js';
import { appState, hasOpenDatabase } from '../state/appState.js';
import { requestRender } from '../state/renderBus.js';
import { openTableTab } from '../state/tabs.js';
import { createElement } from '../ui/dom.js';
import { showToast } from '../ui/toast.js';
import { toggleCompactRows, toggleSidebar, toggleTheme } from './appearance.js';
import { openDatabaseInfoDialog } from './databaseInfoDialog.js';
import { openFindDialog } from './findDialog.js';
import { openShortcutsDialog } from './shortcutsDialog.js';

export function openCommandPalette() {
  const commands = buildCommands();
  const dialog = createElement('dialog', { class: 'dialog-panel', 'aria-label': 'Command palette' });
  const input = createElement('input', { class: 'text-input', placeholder: 'Type a command or table name', 'aria-label': 'Command' });
  const list = createElement('div', { class: 'result-list', role: 'listbox' });
  let matches = [];
  let selectedPosition = 0;

  const runCommand = (command) => {
    dialog.close();
    command.run();
  };
  const paint = () => {
    matches = commands.filter((command) => command.label.toLowerCase().includes(input.value.toLowerCase())).slice(0, PALETTE_RESULT_LIMIT);
    selectedPosition = Math.min(selectedPosition, Math.max(0, matches.length - 1));
    list.replaceChildren(...createResultItems(matches, selectedPosition, runCommand));
  };
  input.addEventListener('input', () => { selectedPosition = 0; paint(); });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown') selectedPosition = Math.min(selectedPosition + 1, matches.length - 1);
    else if (event.key === 'ArrowUp') selectedPosition = Math.max(selectedPosition - 1, 0);
    else if (event.key === 'Enter' && matches[selectedPosition]) return runCommand(matches[selectedPosition]);
    else return;
    event.preventDefault();
    paint();
  });
  dialog.append(createElement('div', { class: 'dialog-body' }, input, list));
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
  paint();
}

function createResultItems(matches, selectedPosition, runCommand) {
  if (matches.length === 0) return [createElement('div', { class: 'empty-state compact' }, 'No matching commands')];
  return matches.map((command, position) => createElement('button', {
    class: 'result-item', type: 'button', role: 'option', 'aria-selected': String(position === selectedPosition), onclick: () => runCommand(command),
  }, command.label));
}

function buildCommands() {
  const requireDatabase = (action) => () => (hasOpenDatabase() ? action() : showToast('Open a database first', TOAST_KINDS.WARNING));
  const objectCommands = appState.objects.map((object) => ({ label: `Open ${object.type} ${object.name}`, run: () => { openTableTab(object.name); requestRender(); } }));
  return [
    { label: 'Open file', run: openDatabaseFilePicker },
    { label: 'New database', run: createEmptyDatabaseAsync },
    { label: 'Download database', run: downloadDatabase },
    { label: 'Export SQL dump', run: requireDatabase(exportSqlDump) },
    { label: 'Import CSV', run: requireDatabase(openCsvFilePicker) },
    { label: 'Find in database', run: requireDatabase(openFindDialog) },
    { label: 'Database information', run: requireDatabase(openDatabaseInfoDialog) },
    { label: 'Go to SQL tab', run: () => { appState.activeTabId = SQL_TAB_ID; requestRender(); } },
    { label: 'Undo last change', run: undoLastChange },
    { label: 'Toggle theme', run: toggleTheme },
    { label: 'Toggle compact rows', run: toggleCompactRows },
    { label: 'Toggle sidebar', run: toggleSidebar },
    { label: 'Toggle autosave', run: () => setAutosaveEnabled(!appState.isAutosaveEnabled) },
    { label: 'Show shortcuts', run: openShortcutsDialog },
    ...objectCommands,
  ];
}
