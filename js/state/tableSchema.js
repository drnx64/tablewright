import { readForeignKeys, readTableColumns } from '../sql/schema.js';
import { appState } from './appState.js';

export function loadTableColumns(tab) {
  tab.columns ??= readTableColumns(appState.database, tab.tableName);
  return tab.columns;
}

export function loadTableForeignKeys(tab) {
  tab.foreignKeys ??= readSafely(() => readForeignKeys(appState.database, tab.tableName));
  return tab.foreignKeys;
}

function readSafely(readFunction) {
  try {
    return readFunction();
  } catch {
    // Objects without foreign key metadata simply have none to show.
    return [];
  }
}
