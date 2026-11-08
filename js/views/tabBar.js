import { SQL_TAB_ID } from '../constants.js';
import { appState, hasOpenDatabase } from '../state/appState.js';
import { requestRender } from '../state/renderBus.js';
import { createElement, selectElement } from '../ui/dom.js';
import { createIcon } from '../ui/icons.js';
import { closeTabAndRender, showTabMenu } from './objectContextMenus.js';

export function renderTabBar() {
  const tabBar = selectElement('#tabBar');
  tabBar.replaceChildren();
  if (!hasOpenDatabase()) return;
  tabBar.append(createTab(SQL_TAB_ID, 'SQL', 'terminal', false), ...appState.tableTabs.map((tab) => createTab(tab.id, tab.tableName, 'table', true)));
  tabBar.querySelector('.tab.active')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function createTab(tabId, label, iconName, isClosable) {
  const isActive = appState.activeTabId === tabId;
  const selectButton = createElement('button', {
    class: 'tab-button', type: 'button', role: 'tab', 'aria-selected': String(isActive),
    onclick: () => { appState.activeTabId = tabId; requestRender(); },
  }, createIcon(iconName), label);
  const closeButton = isClosable && createElement('button', {
    class: 'tab-close', type: 'button', 'aria-label': `Close ${label}`, onclick: () => closeTabAndRender(tabId),
  }, createIcon('close'));
  return createElement('div', { class: isActive ? 'tab active' : 'tab', oncontextmenu: (event) => showTabMenu(event, tabId) }, selectButton, closeButton);
}
