import { FILTER_OPERATORS, SORT_DIRECTIONS } from '../constants.js';
import { rowToInsertStatement, rowToJson } from '../sql/rowFormats.js';
import { toPlainValue } from '../sql/sqlText.js';
import { navigateToReferencedRow } from '../actions/foreignKeys.js';
import { loadTableForeignKeys } from '../state/tableSchema.js';
import { copyTextAsync } from '../ui/clipboard.js';
import { MENU_SEPARATOR, showContextMenu } from '../ui/contextMenu.js';
import { openColumnStatisticsDialog } from './statisticsDialog.js';

function buildCellMenuItems({ view, rowIndex, columnIndex, cellElement }) {
  const { tab, columns, tableObject } = view;
  const rowValues = tab.rows[rowIndex];
  const column = columnIndex === null ? null : columns[columnIndex];
  const value = column ? rowValues[columnIndex + 1] : null;
  const foreignKey = column && loadTableForeignKeys(tab).find((key) => key.fromColumn === column.name);
  const isReadOnly = tableObject.isReadOnly;
  const hasFilters = Object.keys(tab.columnFilters).length > 0;
  return [
    column && { label: 'Edit cell', iconName: 'edit', isDisabled: isReadOnly, onSelect: () => view.cellEditing.beginEditing(cellElement) },
    column && { label: 'Set to NULL', iconName: 'close', isDisabled: isReadOnly || value === null, onSelect: () => view.cellEditing.setToNull(rowIndex, columnIndex) },
    column && { label: 'Copy value', iconName: 'copy', onSelect: () => copyTextAsync(value === null ? 'NULL' : String(toPlainValue(value))) },
    { label: 'Copy row as JSON', iconName: 'copy', onSelect: () => copyTextAsync(rowToJson(columns, rowValues)) },
    { label: 'Copy row as INSERT', iconName: 'copy', onSelect: () => copyTextAsync(rowToInsertStatement(tab.tableName, columns, rowValues)) },
    { label: 'Show row details', iconName: 'info', onSelect: () => view.showDetails() },
    MENU_SEPARATOR,
    column && { label: 'Filter by this value', iconName: 'filter', isDisabled: value === null || value instanceof Uint8Array, onSelect: () => view.applyColumnFilter(columnIndex, { operator: FILTER_OPERATORS.EQUALS, value: String(value) }) },
    column && { label: 'Filter to NULL values', iconName: 'filter', onSelect: () => view.applyColumnFilter(columnIndex, { operator: FILTER_OPERATORS.IS_NULL, value: '' }) },
    hasFilters && { label: 'Clear all filters', iconName: 'close', onSelect: () => view.clearFilters() },
    column && { label: 'Sort ascending', iconName: 'chevronUp', onSelect: () => view.sortBy(columnIndex, SORT_DIRECTIONS.ASCENDING) },
    column && { label: 'Sort descending', iconName: 'chevronDown', onSelect: () => view.sortBy(columnIndex, SORT_DIRECTIONS.DESCENDING) },
    foreignKey && { label: `Go to ${foreignKey.referencedTable} row`, iconName: 'external', isDisabled: value === null, onSelect: () => navigateToReferencedRow(foreignKey, value) },
    MENU_SEPARATOR,
    column && { label: 'Column statistics', iconName: 'chart', onSelect: () => openColumnStatisticsDialog(tab.tableName, column.name) },
    column && { label: 'Hide column', iconName: 'eye', onSelect: () => view.columnLayout.hideColumn(columnIndex) },
    { label: 'Duplicate row', iconName: 'copy', isDisabled: isReadOnly, onSelect: () => view.rowActions.duplicateSelectedRow() },
    { label: 'Delete row', iconName: 'trash', isDestructive: true, isDisabled: isReadOnly, onSelect: () => view.rowActions.deleteSelectedRowAsync() },
  ];
}

function buildHeaderMenuItems({ view, columnIndex }) {
  const { tab, columns } = view;
  const column = columns[columnIndex];
  return [
    { label: 'Sort ascending', iconName: 'chevronUp', onSelect: () => view.sortBy(columnIndex, SORT_DIRECTIONS.ASCENDING) },
    { label: 'Sort descending', iconName: 'chevronDown', onSelect: () => view.sortBy(columnIndex, SORT_DIRECTIONS.DESCENDING) },
    tab.sort?.columnIndex === columnIndex && { label: 'Clear sort', iconName: 'close', onSelect: () => view.sortBy(columnIndex, null) },
    MENU_SEPARATOR,
    { label: 'Filter to NULL values', iconName: 'filter', onSelect: () => view.applyColumnFilter(columnIndex, { operator: FILTER_OPERATORS.IS_NULL, value: '' }) },
    { label: 'Column statistics', iconName: 'chart', onSelect: () => openColumnStatisticsDialog(tab.tableName, column.name) },
    { label: 'Copy column name', iconName: 'copy', onSelect: () => copyTextAsync(column.name) },
    { label: 'Reset width', iconName: 'rows', onSelect: () => view.columnLayout.resetWidth(columnIndex) },
    { label: 'Hide column', iconName: 'eye', onSelect: () => view.columnLayout.hideColumn(columnIndex) },
  ];
}

export function showCellContextMenu(view, event) {
  const cellElement = event.target.closest('td');
  if (!cellElement) return;
  view.focusCell(cellElement);
  const rowIndex = Number(cellElement.parentNode.dataset.rowIndex);
  const columnIndex = cellElement.dataset.columnIndex === undefined ? null : Number(cellElement.dataset.columnIndex);
  showContextMenu(event, buildCellMenuItems({ view, rowIndex, columnIndex, cellElement }));
}

export function showHeaderContextMenu(view, event) {
  const headerElement = event.target.closest('th');
  if (!headerElement || headerElement.dataset.columnIndex === undefined) return;
  showContextMenu(event, buildHeaderMenuItems({ view, columnIndex: Number(headerElement.dataset.columnIndex) }));
}
