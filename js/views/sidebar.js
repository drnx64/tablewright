import { openCsvFilePicker } from '../actions/filePicker.js';
import { appState, hasOpenDatabase } from '../state/appState.js';
import { requestRender, RENDER_SCOPES } from '../state/renderBus.js';
import { openTableTab } from '../state/tabs.js';
import { createElement, selectElement } from '../ui/dom.js';
import { formatCount } from '../ui/formatting.js';
import { createIcon } from '../ui/icons.js';
import { collapseSidebarOnCompactScreens } from './appearance.js';
import { openDatabaseInfoDialog } from './databaseInfoDialog.js';
import { showObjectMenu } from './objectContextMenus.js';

const OBJECT_GROUPS = [['table', 'Tables'], ['view', 'Views']];

export function wireSidebarControls() {
  selectElement('#sidebarFilter').addEventListener('input', (event) => {
    appState.sidebarFilterText = event.target.value;
    requestRender(RENDER_SCOPES.SIDEBAR);
  });
  selectElement('#importCsvButton').addEventListener('click', openCsvFilePicker);
  selectElement('#databaseInfoButton').addEventListener('click', openDatabaseInfoDialog);
}

export function renderSidebar() {
  const list = selectElement('#sidebarList');
  const hasDatabase = hasOpenDatabase();
  selectElement('#importCsvButton').disabled = !hasDatabase;
  selectElement('#databaseInfoButton').disabled = !hasDatabase;
  selectElement('#sidebarFilter').disabled = !hasDatabase;
  list.replaceChildren(...createListNodes());
}

function createListNodes() {
  if (!hasOpenDatabase()) return [createEmptyNote('Open a database to see its tables')];
  const filterText = appState.sidebarFilterText.toLowerCase();
  const visibleObjects = appState.objects.filter((object) => object.name.toLowerCase().includes(filterText));
  if (visibleObjects.length === 0) return [createEmptyNote(appState.objects.length ? 'No tables match this filter' : 'This database has no tables')];
  return OBJECT_GROUPS.flatMap(([type, heading]) => createGroupNodes(visibleObjects.filter((object) => object.type === type), type, heading));
}

function createGroupNodes(objects, type, heading) {
  if (objects.length === 0) return [];
  return [createElement('div', { class: 'group-label' }, heading), ...objects.map((object) => createObjectButton(object, type))];
}

function createObjectButton(object, type) {
  const countText = object.rowCount === null ? '–' : formatCount(object.rowCount);
  return createElement('button', {
    class: 'sidebar-item', type: 'button', 'aria-current': String(appState.activeTabId === object.name),
    oncontextmenu: (event) => showObjectMenu(event, object.name),
    onclick: () => { openTableTab(object.name); requestRender(); collapseSidebarOnCompactScreens(); },
  },
  createIcon(type === 'table' ? 'table' : 'eye'),
  createElement('span', { class: 'item-name', title: object.name }, object.name),
  object.isVirtual && createElement('span', { class: 'chip key', title: `Virtual table (${object.moduleName})` }, 'virtual'),
  createElement('span', { class: 'item-count' }, countText));
}

function createEmptyNote(message) {
  return createElement('div', { class: 'empty-state compact' }, message);
}
