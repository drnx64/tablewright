import { scheduleAutosave } from '../actions/autosave.js';
import { executeStatement } from '../sql/database.js';
import { appState } from './appState.js';
import { requestRender, RENDER_SCOPES } from './renderBus.js';

export function markDatabaseChanged() {
  appState.hasUnsavedChanges = true;
  appState.hasBeenEdited = true;
  requestRender(RENDER_SCOPES.CHROME);
  scheduleAutosave();
}

export function applyDatabaseChange(sqlText, parameters = []) {
  executeStatement(appState.database, sqlText, parameters);
  markDatabaseChanged();
}
