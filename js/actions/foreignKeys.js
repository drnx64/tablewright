import { FILTER_OPERATORS, TOAST_KINDS } from '../constants.js';
import { findObjectByName } from '../state/appState.js';
import { requestRender } from '../state/renderBus.js';
import { findTableTab, openTableTab } from '../state/tabs.js';
import { loadTableColumns } from '../state/tableSchema.js';
import { showErrorToast, showToast } from '../ui/toast.js';

export function navigateToReferencedRow(foreignKey, value) {
  if (!findObjectByName(foreignKey.referencedTable)) {
    return showToast(`The referenced table ${foreignKey.referencedTable} was not found`, TOAST_KINDS.WARNING);
  }
  openTableTab(foreignKey.referencedTable);
  try {
    filterToReferencedValue(findTableTab(foreignKey.referencedTable), foreignKey, value);
  } catch (error) {
    showErrorToast('Could not follow the reference', error, 'Open the table manually');
  }
  requestRender();
}

function filterToReferencedValue(tab, foreignKey, value) {
  const columns = loadTableColumns(tab);
  const targetIndex = findReferencedColumnIndex(columns, foreignKey);
  if (targetIndex < 0) throw new Error('No matching column');
  tab.columnFilters = { [targetIndex]: { operator: FILTER_OPERATORS.EQUALS, value: String(value) } };
  tab.pageIndex = 0;
}

function findReferencedColumnIndex(columns, foreignKey) {
  const namedIndex = columns.findIndex((column) => column.name === foreignKey.toColumn);
  return namedIndex >= 0 ? namedIndex : columns.findIndex((column) => column.primaryKeyPosition === 1);
}
