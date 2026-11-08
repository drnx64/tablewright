import { TOAST_KINDS } from '../constants.js';
import { appState, findObjectByName, isObjectNameTaken } from '../state/appState.js';
import { applyDatabaseChange } from '../state/changeTracking.js';
import { refreshDatabaseObjects } from '../state/databaseObjects.js';
import { requestRender } from '../state/renderBus.js';
import { openTableTab, renameTableTab } from '../state/tabs.js';
import { quoteIdentifier } from '../sql/sqlText.js';
import { createElement } from '../ui/dom.js';
import { confirmAsync, openModalAsync } from '../ui/modal.js';
import { showErrorToast, showToast } from '../ui/toast.js';

export async function renameTableAsync(tableName) {
  const nameInput = createElement('input', { class: 'text-input', id: 'newTableName', 'aria-label': 'New name' });
  nameInput.value = tableName;
  const newName = await openModalAsync({
    title: 'Rename table',
    body: createElement('div', {}, createElement('label', { for: 'newTableName', class: 'field-label' }, 'New name'), nameInput),
    actions: [{ label: 'Rename', run: () => applyRename(tableName, nameInput.value.trim()) }],
  });
  if (!newName) return;
  requestRender();
  showToast(`Renamed to ${newName}`, TOAST_KINDS.SUCCESS);
}

export function duplicateTableAsNew(tableName) {
  const copyName = findUnusedCopyName(tableName);
  try {
    applyDatabaseChange(`CREATE TABLE ${quoteIdentifier(copyName)} AS SELECT * FROM ${quoteIdentifier(tableName)}`);
    refreshDatabaseObjects();
    openTableTab(copyName);
    requestRender();
    showToast(`Created ${copyName}. Constraints and indexes are not copied.`, TOAST_KINDS.SUCCESS);
  } catch (error) {
    showErrorToast('Duplicate failed', error, 'Check that the source can be read');
  }
}

export async function emptyTableAsync(tableName) {
  const isConfirmed = await confirmAsync({
    title: 'Empty table',
    message: `Delete every row in ${tableName}? You can undo this only by reopening the original file.`,
    confirmLabel: 'Empty table',
    isDestructive: true,
  });
  if (!isConfirmed) return;
  runObjectChange(`DELETE FROM ${quoteIdentifier(tableName)}`, `${tableName} is now empty`, 'Empty failed');
}

export async function dropObjectAsync(objectName) {
  const keyword = findObjectByName(objectName)?.isView ? 'VIEW' : 'TABLE';
  const isConfirmed = await confirmAsync({
    title: `Drop ${keyword.toLowerCase()}`,
    message: `Drop ${objectName}? This removes its structure and data until you reopen the original file.`,
    confirmLabel: `Drop ${keyword.toLowerCase()}`,
    isDestructive: true,
  });
  if (!isConfirmed) return;
  runObjectChange(`DROP ${keyword} ${quoteIdentifier(objectName)}`, `Dropped ${objectName}`, 'Drop failed');
}

function applyRename(tableName, newName) {
  if (!newName) throw new Error('Enter a name');
  const isSameNameDifferentCase = newName.toLowerCase() === tableName.toLowerCase();
  if (!isSameNameDifferentCase && isObjectNameTaken(newName)) throw new Error(`${newName} already exists`);
  applyDatabaseChange(`ALTER TABLE ${quoteIdentifier(tableName)} RENAME TO ${quoteIdentifier(newName)}`);
  renameTableTab(tableName, newName);
  refreshDatabaseObjects();
  return newName;
}

function runObjectChange(sqlText, successMessage, failureTitle) {
  try {
    applyDatabaseChange(sqlText);
    refreshDatabaseObjects();
    requestRender();
    showToast(successMessage, TOAST_KINDS.SUCCESS);
  } catch (error) {
    showErrorToast(failureTitle, error, 'Check for foreign key constraints and dependent views, then try again');
  }
}

function findUnusedCopyName(tableName) {
  let candidate = `${tableName}_copy`;
  let suffixNumber = 2;
  while (isObjectNameTaken(candidate)) {
    candidate = `${tableName}_copy${suffixNumber}`;
    suffixNumber += 1;
  }
  return candidate;
}
