import { AUTOSAVE_DELAY_MS, AUTOSAVE_MAX_BYTES, STORAGE_KEYS, TOAST_KINDS } from '../constants.js';
import { appState, hasOpenDatabase } from '../state/appState.js';
import { requestRender, RENDER_SCOPES } from '../state/renderBus.js';
import { deleteSessionAsync, loadSessionAsync, saveSessionAsync } from '../storage/sessionStore.js';
import { writePreference } from '../storage/preferences.js';
import { showErrorToast, showToast } from '../ui/toast.js';
import { loadSqlEngineAsync } from './sqlEngine.js';
import { adoptDatabase } from './databaseFiles.js';

let pendingTimerId = null;

export function scheduleAutosave() {
  if (!appState.isAutosaveEnabled || !hasOpenDatabase()) return;
  clearTimeout(pendingTimerId);
  pendingTimerId = setTimeout(writeSnapshotAsync, AUTOSAVE_DELAY_MS);
}

export function setAutosaveEnabled(isEnabled) {
  appState.isAutosaveEnabled = isEnabled;
  writePreference(STORAGE_KEYS.AUTOSAVE, isEnabled);
  requestRender(RENDER_SCOPES.CHROME);
  showToast(isEnabled ? 'Autosave is on. Snapshots are kept in this browser only.' : 'Autosave is off', TOAST_KINDS.SUCCESS);
  if (isEnabled && appState.hasUnsavedChanges) scheduleAutosave();
}

export async function offerSavedSessionAsync() {
  try {
    const session = await loadSessionAsync();
    if (!session?.data || hasOpenDatabase()) return;
    appState.savedSession = session;
    requestRender(RENDER_SCOPES.PANEL);
  } catch {
    // Storage is unavailable, so there is nothing to offer.
  }
}

export async function restoreSavedSessionAsync() {
  const session = appState.savedSession;
  try {
    const sqlEngine = await loadSqlEngineAsync();
    adoptDatabase({ database: new sqlEngine.Database(session.data), fileName: session.name, fileSizeBytes: session.size });
    appState.hasUnsavedChanges = true;
    appState.hasBeenEdited = true;
    requestRender(RENDER_SCOPES.CHROME);
    showToast('Autosaved session restored. Download it to keep a copy.', TOAST_KINDS.SUCCESS);
  } catch (error) {
    showErrorToast('Restore failed', error, 'Discard the session and open the original file instead');
  }
}

export async function discardSavedSessionAsync() {
  try {
    await deleteSessionAsync();
  } catch {
    // Nothing to delete when storage is unavailable.
  }
  appState.savedSession = null;
  requestRender(RENDER_SCOPES.PANEL);
}

async function writeSnapshotAsync() {
  if (!hasOpenDatabase() || !appState.isAutosaveEnabled) return;
  try {
    const bytes = appState.database.export();
    if (bytes.length > AUTOSAVE_MAX_BYTES) return warnAboutLargeDatabase();
    await saveSessionAsync({ name: appState.fileName, size: bytes.length, at: Date.now(), data: bytes });
    appState.lastAutosavedAt = Date.now();
    requestRender(RENDER_SCOPES.CHROME);
  } catch (error) {
    showErrorToast('Autosave failed', error, 'Download the database to keep your changes');
  }
}

function warnAboutLargeDatabase() {
  if (appState.hasWarnedAboutAutosaveSize) return;
  appState.hasWarnedAboutAutosaveSize = true;
  showToast('Autosave skipped because the database is over 64 MB. Download it to keep your changes.', TOAST_KINDS.WARNING);
}
