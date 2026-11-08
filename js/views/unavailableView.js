import { appState } from '../state/appState.js';
import { closeTableTab, openTableTab } from '../state/tabs.js';
import { requestRender } from '../state/renderBus.js';
import { createButton } from '../ui/button.js';
import { createElement } from '../ui/dom.js';
import { describeError } from '../ui/formatting.js';

export function createUnavailableView(tab, error) {
  const tableObject = appState.objects.find((object) => object.name === tab.tableName);
  const shadowTables = appState.objects.filter((object) => object.name !== tab.tableName && object.name.startsWith(`${tab.tableName}_`));
  return createElement('div', { class: 'panel-column' }, createElement('div', { class: 'structure-view' },
    createElement('div', { class: 'error-block', role: 'alert' }, describeError(error)),
    createElement('p', {}, describeProblem(tab, tableObject)),
    shadowTables.length > 0 && createElement('div', { class: 'button-row' }, ...shadowTables.map(createShadowTableButton)),
    tableObject?.createSql && createElement('pre', { class: 'code-block' }, tableObject.createSql),
    createElement('div', { class: 'button-row' }, createButton({
      label: 'Close tab', iconName: 'close', onClick: () => { closeTableTab(tab.id); requestRender(); },
    }))));
}

function describeProblem(tab, tableObject) {
  if (!tableObject?.isVirtual) return 'This object cannot be read by this SQLite build.';
  const moduleName = tableObject.moduleName || 'required';
  return `${tab.tableName} is a virtual table that needs the ${moduleName} module, which this SQLite build does not include, so its rows cannot be read directly. Its data is stored in regular shadow tables that you can open below.`;
}

function createShadowTableButton(shadowTable) {
  return createButton({ label: shadowTable.name, iconName: 'table', onClick: () => { openTableTab(shadowTable.name); requestRender(); } });
}
