import { COLUMN_RESIZE_KEY_STEP_PX, FILTER_OPERATORS, SORT_DIRECTIONS } from '../constants.js';
import { createElement } from '../ui/dom.js';
import { createIcon } from '../ui/icons.js';

const OPERATOR_LABELS = [
  [FILTER_OPERATORS.CONTAINS, 'contains'],
  [FILTER_OPERATORS.EQUALS, 'equals'],
  [FILTER_OPERATORS.IS_NULL, 'is null'],
];

export function paintHeaderRow(headerRow, context) {
  const rowIdHeader = context.hasRowIdColumn ? [createElement('th', {}, 'rowid')] : [];
  const columnHeaders = context.columns.map((column, columnIndex) => createColumnHeader(column, columnIndex, context));
  headerRow.replaceChildren(...rowIdHeader, ...columnHeaders);
}

export function createFilterRow(context) {
  const filterRow = createElement('tr', { class: 'filter-row' });
  if (context.hasRowIdColumn) filterRow.append(createElement('th'));
  context.columns.forEach((column, columnIndex) => filterRow.append(createFilterCell(column, columnIndex, context)));
  return filterRow;
}

function createColumnHeader(column, columnIndex, context) {
  return createElement('th', { 'data-column-index': columnIndex, 'aria-sort': describeAriaSort(context.tab.sort, columnIndex) },
    createSortButton(column, columnIndex, context),
    createResizeHandle(column.name, columnIndex, context.columnLayout));
}

function describeAriaSort(sort, columnIndex) {
  if (sort?.columnIndex !== columnIndex) return 'none';
  return sort.direction === SORT_DIRECTIONS.ASCENDING ? 'ascending' : 'descending';
}

function createSortButton(column, columnIndex, context) {
  const sort = context.tab.sort;
  const isSorted = sort?.columnIndex === columnIndex;
  const sortIcon = sort?.direction === SORT_DIRECTIONS.ASCENDING ? 'chevronUp' : 'chevronDown';
  return createElement('button', {
    class: 'sort-button', type: 'button', 'data-column-index': columnIndex, title: `Sort by ${column.name}`,
    onclick: () => context.onSortChange(columnIndex),
  },
  createElement('span', { class: 'column-name' }, column.name),
  column.declaredType && createElement('span', { class: 'column-type' }, column.declaredType),
  column.primaryKeyPosition > 0 && createElement('span', { class: 'chip key' }, 'PK'),
  isSorted && createIcon(sortIcon));
}

function createResizeHandle(columnName, columnIndex, columnLayout) {
  const handle = createElement('span', {
    class: 'resize-handle', role: 'separator', 'aria-orientation': 'vertical', tabindex: 0,
    'aria-label': `Resize ${columnName} column`, title: 'Drag to resize, double-click to reset',
  });
  handle.addEventListener('pointerdown', (event) => startResizeDrag(event, handle, columnIndex, columnLayout));
  handle.addEventListener('dblclick', () => columnLayout.resetWidth(columnIndex));
  handle.addEventListener('click', (event) => event.stopPropagation());
  handle.addEventListener('keydown', (event) => resizeWithKeyboard(event, columnIndex, columnLayout));
  return handle;
}

function startResizeDrag(event, handle, columnIndex, columnLayout) {
  event.preventDefault();
  event.stopPropagation();
  handle.setPointerCapture(event.pointerId);
  const startX = event.clientX;
  const startWidth = columnLayout.widthOf(columnIndex);
  const handleMove = (moveEvent) => columnLayout.setWidth(columnIndex, startWidth + moveEvent.clientX - startX);
  const handleRelease = () => {
    handle.removeEventListener('pointermove', handleMove);
    handle.removeEventListener('pointerup', handleRelease);
  };
  handle.addEventListener('pointermove', handleMove);
  handle.addEventListener('pointerup', handleRelease);
}

function resizeWithKeyboard(event, columnIndex, columnLayout) {
  const stepByKey = { ArrowLeft: -COLUMN_RESIZE_KEY_STEP_PX, ArrowRight: COLUMN_RESIZE_KEY_STEP_PX };
  const step = stepByKey[event.key];
  if (step === undefined) return;
  event.preventDefault();
  columnLayout.setWidth(columnIndex, columnLayout.widthOf(columnIndex) + step);
}

function createFilterCell(column, columnIndex, context) {
  const currentFilter = context.tab.columnFilters[columnIndex] ?? { operator: FILTER_OPERATORS.CONTAINS, value: '' };
  const valueInput = createElement('input', {
    class: 'text-input', type: 'search', placeholder: 'Filter', 'aria-label': `Filter ${column.name}`,
    disabled: currentFilter.operator === FILTER_OPERATORS.IS_NULL,
  });
  valueInput.value = currentFilter.value;
  const operatorSelect = createOperatorSelect(column.name, currentFilter.operator);
  const reportChange = () => {
    valueInput.disabled = operatorSelect.value === FILTER_OPERATORS.IS_NULL;
    context.onFilterChange(columnIndex, readFilter(operatorSelect.value, valueInput.value));
  };
  valueInput.addEventListener('input', reportChange);
  operatorSelect.addEventListener('change', reportChange);
  return createElement('th', { 'data-column-index': columnIndex }, createElement('div', { class: 'filter-controls' }, operatorSelect, valueInput));
}

function createOperatorSelect(columnName, selectedOperator) {
  const options = OPERATOR_LABELS.map(([operator, label]) => createElement('option', { value: operator, selected: operator === selectedOperator }, label));
  return createElement('select', { class: 'select-input', 'aria-label': `Filter mode for ${columnName}` }, ...options);
}

function readFilter(operator, value) {
  if (operator === FILTER_OPERATORS.IS_NULL) return { operator, value: '' };
  return value === '' ? null : { operator, value };
}
