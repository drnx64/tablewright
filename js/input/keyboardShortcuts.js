import { runEditorSql } from '../actions/sqlExecution.js';
import { downloadDatabase } from '../actions/databaseFiles.js';
import { openDatabaseFilePicker } from '../actions/filePicker.js';
import { undoLastChange } from '../actions/undo.js';
import { SQL_TAB_ID } from '../constants.js';
import { appState, hasOpenDatabase } from '../state/appState.js';
import { closeAllPopovers } from '../ui/popover.js';
import { openCommandPalette } from '../views/commandPalette.js';
import { openFindDialog } from '../views/findDialog.js';
import { openShortcutsDialog } from '../views/shortcutsDialog.js';

const TEXT_FIELD_TAGS = /INPUT|TEXTAREA|SELECT/;

export function wireKeyboardShortcuts() {
  window.addEventListener('keydown', handleKeydown);
}

function handleKeydown(event) {
  if (event.key === 'Escape') return closeAllPopovers();
  if (!(event.ctrlKey || event.metaKey)) return;
  const shortcutAction = findShortcutAction(event);
  if (!shortcutAction) return;
  event.preventDefault();
  if (!isDialogOpen()) shortcutAction();
}

function findShortcutAction(event) {
  const key = event.key.toLowerCase();
  if (key === 'o') return openDatabaseFilePicker;
  if (key === 's') return downloadDatabase;
  if (key === 'k') return openCommandPalette;
  if (key === '/') return openShortcutsDialog;
  if (key === 'f' && event.shiftKey) return () => hasOpenDatabase() && openFindDialog();
  if (key === 'z' && !isTypingInField()) return undoLastChange;
  if (event.key === 'Enter' && appState.activeTabId === SQL_TAB_ID) return runEditorSql;
  return null;
}

function isDialogOpen() {
  return document.querySelector('dialog[open]') !== null;
}

function isTypingInField() {
  return TEXT_FIELD_TAGS.test(document.activeElement?.tagName ?? '');
}
