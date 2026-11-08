import { DEFAULT_SQL, SQL_TAB_ID, STORAGE_KEYS } from '../constants.js';
import { readPreference } from '../storage/preferences.js';

export const appState = {
  database: null,
  fileName: '',
  fileSizeBytes: 0,
  hasUnsavedChanges: false,
  hasBeenEdited: false,
  isOpeningFile: false,
  objects: [],
  tableTabs: [],
  activeTabId: SQL_TAB_ID,
  sidebarFilterText: '',
  loadErrorMessage: '',
  undoStack: [],
  isAutosaveEnabled: readPreference(STORAGE_KEYS.AUTOSAVE, true),
  lastAutosavedAt: null,
  hasWarnedAboutAutosaveSize: false,
  savedSession: null,
  sqlEditor: {
    text: DEFAULT_SQL,
    results: [],
    errorMessage: '',
    statusMessage: '',
    durationMs: null,
    history: readPreference(STORAGE_KEYS.SQL_HISTORY, []),
  },
};

export function hasOpenDatabase() {
  return appState.database !== null;
}

export function findObjectByName(objectName) {
  return appState.objects.find((object) => object.name === objectName);
}

export function isObjectNameTaken(objectName) {
  const lowerCaseName = objectName.toLowerCase();
  return appState.objects.some((object) => object.name.toLowerCase() === lowerCaseName);
}

export function replaceDatabase({ database, fileName, fileSizeBytes }) {
  appState.database?.close();
  Object.assign(appState, {
    database, fileName, fileSizeBytes,
    hasUnsavedChanges: false, hasBeenEdited: false, loadErrorMessage: '',
    tableTabs: [], activeTabId: SQL_TAB_ID, undoStack: [],
    lastAutosavedAt: null, savedSession: null, hasWarnedAboutAutosaveSize: false,
  });
  Object.assign(appState.sqlEditor, { results: [], errorMessage: '', statusMessage: '', durationMs: null });
}
