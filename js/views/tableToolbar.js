import { VIEW_MODES } from '../constants.js';
import { createButton } from '../ui/button.js';
import { createElement } from '../ui/dom.js';
import { createPopover } from '../ui/popover.js';
import { EXPORT_FORMATS } from '../actions/exporting.js';

export function createViewModeToggle(tab, onChange) {
  const buttons = [[VIEW_MODES.DATA, 'Data'], [VIEW_MODES.STRUCTURE, 'Structure']].map(([mode, label]) => createElement('button', {
    class: 'button', type: 'button', 'aria-pressed': String(tab.viewMode === mode), onclick: () => onChange(mode),
  }, label));
  return createElement('div', { class: 'segmented', role: 'group', 'aria-label': 'View' }, ...buttons);
}

export function createTableToolbar({ tab, tableObject, columns, columnLayout, actions }) {
  const duplicateButton = createButton({ label: 'Duplicate row', iconName: 'copy', isDisabled: true, onClick: actions.duplicateRow });
  const deleteButton = createButton({ label: 'Delete row', iconName: 'trash', isDisabled: true, onClick: actions.deleteRow });
  const detailsButton = createButton({ label: 'Details', iconName: 'info', isDisabled: true, onClick: actions.showDetails });
  detailsButton.classList.add('narrow-only');
  const element = createElement('div', { class: 'toolbar' },
    createViewModeToggle(tab, actions.changeViewMode),
    createButton({ label: 'Add row', iconName: 'plus', isDisabled: tableObject.isReadOnly, onClick: actions.addRow }),
    duplicateButton,
    deleteButton,
    detailsButton,
    createSearchInput(tab, actions.search),
    createColumnsPopover(columns, columnLayout),
    createExportPopover(tab, actions.exportTable),
    createButton({ label: 'Query table', iconName: 'terminal', onClick: actions.queryTable }),
    createButton({ label: 'Refresh', iconName: 'refresh', onClick: actions.refresh }),
    tableObject.isReadOnly && createElement('span', { class: 'badge', title: tableObject.readOnlyReason }, 'Read-only'),
    tableObject.isReadOnly && createElement('span', { class: 'muted-text' }, tableObject.readOnlyReason));

  return {
    element,
    setSelectionState({ hasSelection, canEditRow }) {
      detailsButton.disabled = !hasSelection;
      duplicateButton.disabled = !(hasSelection && canEditRow);
      deleteButton.disabled = !(hasSelection && canEditRow);
    },
  };
}

function createSearchInput(tab, onSearch) {
  const input = createElement('input', {
    class: 'text-input search-input', type: 'search', placeholder: 'Search all columns', 'aria-label': 'Search all columns',
  });
  input.value = tab.searchText;
  input.addEventListener('input', () => onSearch(input.value));
  return input;
}

function createColumnsPopover(columns, columnLayout) {
  const checkboxes = columns.map((column, columnIndex) => createColumnCheckbox(column, columnIndex, columnLayout));
  const syncCheckboxes = () => checkboxes.forEach(({ input }, columnIndex) => { input.checked = !columnLayout.isHidden(columnIndex); });
  columnLayout.onChange(syncCheckboxes);
  const content = createElement('div', { class: 'popover-list' },
    ...checkboxes.map(({ label }) => label),
    createButton({ label: 'Show all', onClick: () => columnLayout.showAllColumns() }),
    createButton({ label: 'Reset widths', onClick: () => columnLayout.resetAllWidths() }));
  return createPopover({ label: 'Columns', iconName: 'columns', content });
}

function createColumnCheckbox(column, columnIndex, columnLayout) {
  const input = createElement('input', { type: 'checkbox', checked: !columnLayout.isHidden(columnIndex) });
  input.addEventListener('change', () => (input.checked ? columnLayout.showColumn(columnIndex) : columnLayout.hideColumn(columnIndex)));
  return { input, label: createElement('label', { class: 'popover-item' }, input, column.name) };
}

function createExportPopover(tab, exportTable) {
  const content = createElement('div', { class: 'popover-list' },
    createElement('button', { class: 'popover-item', type: 'button', onclick: () => exportTable(EXPORT_FORMATS.CSV) }, 'Export as CSV'),
    createElement('button', { class: 'popover-item', type: 'button', onclick: () => exportTable(EXPORT_FORMATS.JSON) }, 'Export as JSON'));
  return createPopover({ label: 'Export', iconName: 'download', content });
}
