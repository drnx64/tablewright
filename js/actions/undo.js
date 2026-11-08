import { TOAST_KINDS, UNDO_STACK_LIMIT } from '../constants.js';
import { appState } from '../state/appState.js';
import { refreshRowCount } from '../state/databaseObjects.js';
import { requestRender, RENDER_SCOPES } from '../state/renderBus.js';
import { findTableTab } from '../state/tabs.js';
import { showErrorToast, showToast } from '../ui/toast.js';

export function pushUndoEntry(entry) {
  appState.undoStack.push(entry);
  if (appState.undoStack.length > UNDO_STACK_LIMIT) appState.undoStack.shift();
}

export function undoLastChange() {
  const entry = appState.undoStack.pop();
  if (!entry) return showToast('Nothing to undo', TOAST_KINDS.WARNING);
  try {
    entry.revert();
  } catch (error) {
    return showErrorToast('Undo failed', error, 'The row or table may have changed since the edit');
  }
  refreshAfterUndo(entry);
  showToast(`Undid: ${entry.description}`, TOAST_KINDS.SUCCESS);
}

function refreshAfterUndo(entry) {
  refreshRowCount(entry.tableName);
  findTableTab(entry.tableName)?.refreshRows?.();
  requestRender(RENDER_SCOPES.SIDEBAR);
}
