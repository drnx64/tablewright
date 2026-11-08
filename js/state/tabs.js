import { DEFAULT_PAGE_SIZE, SQL_TAB_ID, VIEW_MODES } from '../constants.js';
import { appState, findObjectByName } from './appState.js';

export function openTableTab(tableName) {
  if (!findTableTab(tableName)) appState.tableTabs.push(createTableTab(tableName));
  appState.activeTabId = tableName;
}

export function findTableTab(tabId) {
  return appState.tableTabs.find((tab) => tab.id === tabId);
}

export function getActiveTableTab() {
  return findTableTab(appState.activeTabId);
}

export function closeTableTab(tabId) {
  const closedPosition = appState.tableTabs.findIndex((tab) => tab.id === tabId);
  appState.tableTabs.splice(closedPosition, 1);
  if (appState.activeTabId !== tabId) return;
  const neighbour = appState.tableTabs[closedPosition] ?? appState.tableTabs[closedPosition - 1];
  appState.activeTabId = neighbour?.id ?? SQL_TAB_ID;
}

export function closeOtherTabs(tabIdToKeep) {
  appState.tableTabs = appState.tableTabs.filter((tab) => tab.id === tabIdToKeep);
  appState.activeTabId = tabIdToKeep;
}

export function closeAllTableTabs() {
  appState.tableTabs = [];
  appState.activeTabId = SQL_TAB_ID;
}

export function renameTableTab(previousName, newName) {
  const tab = findTableTab(previousName);
  if (tab) Object.assign(tab, { id: newName, tableName: newName });
  if (appState.activeTabId === previousName) appState.activeTabId = newName;
}

export function syncTabsWithObjects() {
  appState.tableTabs = appState.tableTabs.filter((tab) => findObjectByName(tab.tableName));
  appState.tableTabs.forEach(forgetCachedSchema);
  const isActiveTabMissing = appState.activeTabId !== SQL_TAB_ID && !findTableTab(appState.activeTabId);
  if (isActiveTabMissing) appState.activeTabId = SQL_TAB_ID;
}

function forgetCachedSchema(tab) {
  tab.columns = null;
  tab.foreignKeys = null;
}

function createTableTab(tableName) {
  return {
    id: tableName,
    tableName,
    viewMode: VIEW_MODES.DATA,
    pageIndex: 0,
    pageSize: DEFAULT_PAGE_SIZE,
    sort: null,
    columnFilters: {},
    searchText: '',
    hiddenColumnIndexes: new Set(),
    columnWidths: {},
    selectedRowIndex: null,
    rows: [],
    totalRowCount: 0,
    columns: null,
    foreignKeys: null,
    refreshRows: null,
  };
}
