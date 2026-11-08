import { SQL_TAB_ID, VIEW_MODES } from '../constants.js';
import { exportTable, EXPORT_FORMATS } from '../actions/exporting.js';
import { showTableQuery } from '../actions/sqlExecution.js';
import { dropObjectAsync, duplicateTableAsNew, emptyTableAsync, renameTableAsync } from '../actions/tableObjects.js';
import { findObjectByName } from '../state/appState.js';
import { requestRender } from '../state/renderBus.js';
import { closeAllTableTabs, closeOtherTabs, closeTableTab, findTableTab, openTableTab } from '../state/tabs.js';
import { copyTextAsync } from '../ui/clipboard.js';
import { MENU_SEPARATOR, showContextMenu } from '../ui/contextMenu.js';
import { collapseSidebarOnCompactScreens } from './appearance.js';

export function showObjectMenu(event, objectName) {
  const object = findObjectByName(objectName);
  const exportSource = { tableName: objectName, columnFilters: {}, searchText: '', sort: null, columns: null };
  showContextMenu(event, [
    { label: 'Open', iconName: 'table', onSelect: () => openObject(objectName) },
    { label: 'Open structure', iconName: 'sidebar', isDisabled: object.isVirtual, onSelect: () => openObject(objectName, VIEW_MODES.STRUCTURE) },
    { label: 'Query table', iconName: 'terminal', onSelect: () => showTableQuery(objectName) },
    MENU_SEPARATOR,
    { label: 'Copy name', iconName: 'copy', onSelect: () => copyTextAsync(objectName) },
    { label: 'Copy CREATE statement', iconName: 'copy', isDisabled: !object.createSql, onSelect: () => copyTextAsync(object.createSql) },
    { label: 'Export as CSV', iconName: 'download', isDisabled: object.isVirtual, onSelect: () => exportTable(exportSource, EXPORT_FORMATS.CSV) },
    { label: 'Export as JSON', iconName: 'download', isDisabled: object.isVirtual, onSelect: () => exportTable(exportSource, EXPORT_FORMATS.JSON) },
    MENU_SEPARATOR,
    { label: 'Rename', iconName: 'edit', isDisabled: object.isView, onSelect: () => renameTableAsync(objectName) },
    { label: 'Duplicate as new table', iconName: 'copy', isDisabled: object.isVirtual, onSelect: () => duplicateTableAsNew(objectName) },
    { label: 'Empty table', iconName: 'trash', isDestructive: true, isDisabled: object.isView || object.isVirtual, onSelect: () => emptyTableAsync(objectName) },
    { label: `Drop ${object.type}`, iconName: 'trash', isDestructive: true, onSelect: () => dropObjectAsync(objectName) },
  ]);
}

export function showTabMenu(event, tabId) {
  const isTableTab = tabId !== SQL_TAB_ID;
  showContextMenu(event, [
    isTableTab && { label: 'Close tab', iconName: 'close', onSelect: () => closeTabAndRender(tabId) },
    isTableTab && { label: 'Close other tabs', onSelect: () => { closeOtherTabs(tabId); requestRender(); } },
    { label: 'Close all table tabs', onSelect: () => { closeAllTableTabs(); requestRender(); } },
  ]);
}

export function closeTabAndRender(tabId) {
  closeTableTab(tabId);
  requestRender();
}

function openObject(objectName, viewMode = VIEW_MODES.DATA) {
  openTableTab(objectName);
  findTableTab(objectName).viewMode = viewMode;
  requestRender();
  collapseSidebarOnCompactScreens();
}
