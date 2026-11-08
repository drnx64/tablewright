import { SQL_TAB_ID } from '../constants.js';
import { appState, hasOpenDatabase } from '../state/appState.js';
import { getActiveTableTab } from '../state/tabs.js';
import { selectElement } from '../ui/dom.js';
import { createDropZone } from './dropZone.js';
import { createSqlView } from './sqlView.js';
import { createTableViewNodes } from './tableView.js';

export function renderPanel() {
  appState.tableTabs.forEach((tab) => { tab.refreshRows = null; });
  selectElement('#panel').replaceChildren(...createPanelNodes());
}

function createPanelNodes() {
  if (!hasOpenDatabase()) return [createDropZone()];
  const activeTab = getActiveTableTab();
  if (appState.activeTabId === SQL_TAB_ID || !activeTab) return [createSqlView()];
  return createTableViewNodes(activeTab);
}
