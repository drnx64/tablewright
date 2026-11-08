import { countRowsOrNull, readDatabaseObjects } from '../sql/schema.js';
import { appState, findObjectByName } from './appState.js';
import { syncTabsWithObjects } from './tabs.js';

export function refreshDatabaseObjects() {
  appState.objects = readDatabaseObjects(appState.database);
  syncTabsWithObjects();
}

export function refreshRowCount(objectName) {
  const object = findObjectByName(objectName);
  if (object) object.rowCount = countRowsOrNull(appState.database, objectName);
}
