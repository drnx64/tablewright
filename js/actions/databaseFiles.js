import { STARTER_SQL, TOAST_KINDS } from '../constants.js';
import { appState, hasOpenDatabase, replaceDatabase } from '../state/appState.js';
import { refreshDatabaseObjects } from '../state/databaseObjects.js';
import { requestRender, RENDER_SCOPES } from '../state/renderBus.js';
import { openTableTab } from '../state/tabs.js';
import { confirmAsync } from '../ui/modal.js';
import { saveBlobAsFile } from '../ui/download.js';
import { describeError } from '../ui/formatting.js';
import { showErrorToast, showToast } from '../ui/toast.js';
import { loadSqlEngineAsync } from './sqlEngine.js';

const UNTITLED_DATABASE_NAME = 'untitled.db';
const EDITED_FILE_PREFIX = 'edited-';
const SQLITE_MIME_TYPE = 'application/vnd.sqlite3';

export async function openDatabaseFileAsync(file) {
  try {
    await loadAndAdoptFileAsync(file);
  } catch (error) {
    reportOpenFailure(file, error);
  } finally {
    appState.isOpeningFile = false;
    requestRender(RENDER_SCOPES.PANEL);
  }
}

export async function createEmptyDatabaseAsync() {
  try {
    if (!(await confirmDiscardChangesAsync('Discard and create'))) return;
    const sqlEngine = await loadSqlEngineAsync();
    appState.sqlEditor.text = STARTER_SQL;
    adoptDatabase({ database: new sqlEngine.Database(), fileName: UNTITLED_DATABASE_NAME, fileSizeBytes: 0 });
    showToast('New empty database created. Run the starter query to add a table.', TOAST_KINDS.SUCCESS);
  } catch (error) {
    showErrorToast('Could not create a database', error, 'Check your connection and try again');
  }
}

export function adoptDatabase(details) {
  replaceDatabase(details);
  refreshDatabaseObjects();
  const firstTable = appState.objects[0];
  if (firstTable) openTableTab(firstTable.name);
  requestRender();
}

export function downloadDatabase() {
  if (!hasOpenDatabase()) return;
  try {
    saveDatabaseSnapshot();
  } catch (error) {
    showErrorToast('Download failed', error, 'Try again after closing large tabs');
  }
}

export async function confirmDiscardChangesAsync(confirmLabel) {
  if (!appState.hasUnsavedChanges) return true;
  return confirmAsync({
    title: 'Discard unsaved changes',
    message: 'This replaces the open database and discards your edits. Download the database first to keep them.',
    confirmLabel,
    isDestructive: true,
  });
}

async function loadAndAdoptFileAsync(file) {
  if (!(await confirmDiscardChangesAsync('Discard and open'))) return;
  appState.isOpeningFile = true;
  requestRender(RENDER_SCOPES.PANEL);
  const sqlEngine = await loadSqlEngineAsync();
  const database = new sqlEngine.Database(new Uint8Array(await file.arrayBuffer()));
  assertValidDatabase(database);
  adoptDatabase({ database, fileName: file.name, fileSizeBytes: file.size });
}

function assertValidDatabase(database) {
  try {
    database.exec('SELECT count(*) FROM sqlite_master');
  } catch {
    database.close();
    throw new Error('The file is not a valid SQLite database');
  }
}

function reportOpenFailure(file, error) {
  const message = `Could not open ${file.name}: ${describeError(error)}. Choose a valid .db or .sqlite file.`;
  if (hasOpenDatabase()) {
    showToast(message, TOAST_KINDS.ERROR);
    return;
  }
  appState.loadErrorMessage = message;
}

function saveDatabaseSnapshot() {
  const bytes = appState.database.export();
  saveBlobAsFile(new Blob([bytes], { type: SQLITE_MIME_TYPE }), chooseDownloadFileName());
  appState.hasUnsavedChanges = false;
  appState.fileSizeBytes = bytes.length;
  requestRender(RENDER_SCOPES.CHROME);
  showToast('Database downloaded', TOAST_KINDS.SUCCESS);
}

function chooseDownloadFileName() {
  const isAlreadyPrefixed = appState.fileName.startsWith(EDITED_FILE_PREFIX);
  return appState.hasBeenEdited && !isAlreadyPrefixed ? `${EDITED_FILE_PREFIX}${appState.fileName}` : appState.fileName;
}
