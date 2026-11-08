import { FILTER_DEBOUNCE_MS, ROW_ID_COLUMN_WIDTH_PX, VIEW_MODES } from '../constants.js';
import { exportTable } from '../actions/exporting.js';
import { showTableQuery } from '../actions/sqlExecution.js';
import { findObjectByName } from '../state/appState.js';
import { requestRender, RENDER_SCOPES } from '../state/renderBus.js';
import { loadRowPage } from '../state/rowLoader.js';
import { nextSortState } from '../state/sorting.js';
import { loadTableColumns } from '../state/tableSchema.js';
import { createDebouncedFunction } from '../ui/debounce.js';
import { createElement } from '../ui/dom.js';
import { isCoarsePointer, isNarrowScreen } from '../ui/screen.js';
import { CellEditingController } from './cellEditingController.js';
import { renderCellValue } from './cellRenderer.js';
import { ColumnLayout, DATA_GRID_ID } from './columnLayout.js';
import { createFilterRow, paintHeaderRow } from './gridHeader.js';
import { createPaginationBar } from './pagination.js';
import { RowActionsController } from './rowActionsController.js';
import { createRowDetailsPanel } from './rowDetails.js';
import { createStructureNodes } from './structureView.js';
import { showCellContextMenu, showHeaderContextMenu } from './tableContextMenus.js';
import { createTableToolbar } from './tableToolbar.js';
import { createUnavailableView } from './unavailableView.js';

const ARROW_MOVES = {
  ArrowUp: { rowStep: -1, columnStep: 0 },
  ArrowDown: { rowStep: 1, columnStep: 0 },
  ArrowLeft: { rowStep: 0, columnStep: -1 },
  ArrowRight: { rowStep: 0, columnStep: 1 },
};

export function createTableViewNodes(tab) {
  const tableObject = findObjectByName(tab.tableName);
  try {
    loadTableColumns(tab);
  } catch (error) {
    return [createUnavailableView(tab, error)];
  }
  if (tab.viewMode === VIEW_MODES.STRUCTURE) return createStructureNodes(tab, tableObject, changeViewMode(tab));
  return new TableView(tab, tableObject).createNodes();
}

function changeViewMode(tab) {
  return (viewMode) => {
    tab.viewMode = viewMode;
    requestRender(RENDER_SCOPES.PANEL);
  };
}

class TableView {
  headerRow = createElement('tr', { class: 'header-row' });
  tableBody = createElement('tbody');
  emptyState = createElement('div', { class: 'empty-state' });
  lastTappedCell = null;

  constructor(tab, tableObject) {
    this.tab = tab;
    this.tableObject = tableObject;
    this.columns = loadTableColumns(tab);
    this.hasRowIdColumn = !tableObject.isReadOnly;
    this.detailsPanel = createRowDetailsPanel({ onClose: () => this.clearSelection() });
    this.cellEditing = new CellEditingController(this);
    this.rowActions = new RowActionsController(this);
    this.scheduleRefresh = createDebouncedFunction(() => this.refreshRows(), FILTER_DEBOUNCE_MS);
    this.buildGrid();
    this.toolbar = createTableToolbar({
      tab, tableObject, columns: this.columns, columnLayout: this.columnLayout, actions: this.createToolbarActions(),
    });
    this.pagination = createPaginationBar({ tab, onChange: () => this.refreshRows() });
    this.wireEvents();
    tab.refreshRows = () => this.refreshRows();
    this.refreshRows();
  }

  createNodes() {
    const mainColumn = createElement('div', { class: 'panel-column' }, this.toolbar.element, this.gridElement, this.pagination.element);
    return [mainColumn, this.detailsPanel.element];
  }

  refreshRows() {
    try {
      loadRowPage(this.tab, this.columns, this.tableObject.isReadOnly);
      this.paintRows();
    } catch (error) {
      showErrorToast('Could not read rows', error, 'Clear the filters and try again');
    }
  }

  sortBy(columnIndex, direction) {
    this.tab.sort = direction ? { columnIndex, direction } : null;
    this.tab.pageIndex = 0;
    this.refreshRows();
    this.headerRow.querySelector(`.sort-button[data-column-index="${columnIndex}"]`)?.focus();
  }

  applyColumnFilter(columnIndex, filter) {
    this.tab.columnFilters[columnIndex] = filter;
    this.tab.pageIndex = 0;
    requestRender(RENDER_SCOPES.PANEL);
  }

  clearFilters() {
    this.tab.columnFilters = {};
    this.tab.searchText = '';
    this.tab.pageIndex = 0;
    requestRender(RENDER_SCOPES.PANEL);
  }

  buildGrid() {
    const columnGroup = this.createColumnGroup();
    const tableHead = createElement('thead');
    const tableElement = createElement('table', { class: 'data-grid' }, columnGroup, tableHead, this.tableBody);
    this.columnLayout = new ColumnLayout({
      tab: this.tab, columns: this.columns, hasRowIdColumn: this.hasRowIdColumn, tableElement, columnGroupElement: columnGroup,
    });
    this.headerContext = this.createHeaderContext();
    tableHead.append(this.headerRow, createFilterRow(this.headerContext));
    this.gridElement = createElement('div', { class: 'grid-scroll', id: DATA_GRID_ID }, this.columnLayout.hiddenRulesElement, tableElement, this.emptyState);
    this.columnLayout.apply();
  }

  createColumnGroup() {
    const rowIdColumn = this.hasRowIdColumn ? [createElement('col', { style: `width:${ROW_ID_COLUMN_WIDTH_PX}px` })] : [];
    const dataColumns = this.columns.map((_, columnIndex) => createElement('col', { 'data-column-index': columnIndex }));
    return createElement('colgroup', {}, ...rowIdColumn, ...dataColumns);
  }

  createHeaderContext() {
    return {
      tab: this.tab, columns: this.columns, hasRowIdColumn: this.hasRowIdColumn, columnLayout: this.columnLayout,
      onSortChange: (columnIndex) => this.sortBy(columnIndex, nextSortState(this.tab.sort, columnIndex)?.direction ?? null),
      onFilterChange: (columnIndex, filter) => this.updateFilter(columnIndex, filter),
    };
  }

  createToolbarActions() {
    return {
      changeViewMode: changeViewMode(this.tab),
      addRow: () => this.rowActions.addRowAsync(),
      duplicateRow: () => this.rowActions.duplicateSelectedRow(),
      deleteRow: () => this.rowActions.deleteSelectedRowAsync(),
      search: (searchText) => this.updateSearch(searchText),
      exportTable: (format) => exportTable(this.tab, format),
      showDetails: () => this.showDetails(),
      queryTable: () => showTableQuery(this.tab.tableName),
      refresh: () => this.refreshRows(),
    };
  }

  wireEvents() {
    this.tableBody.addEventListener('click', (event) => this.handleBodyClick(event));
    this.tableBody.addEventListener('dblclick', (event) => this.handleBodyDoubleClick(event));
    this.tableBody.addEventListener('keydown', (event) => this.handleBodyKeydown(event));
    this.tableBody.addEventListener('contextmenu', (event) => showCellContextMenu(this, event));
    this.headerRow.addEventListener('contextmenu', (event) => showHeaderContextMenu(this, event));
  }

  updateFilter(columnIndex, filter) {
    if (filter) this.tab.columnFilters[columnIndex] = filter;
    else delete this.tab.columnFilters[columnIndex];
    this.tab.pageIndex = 0;
    this.scheduleRefresh();
  }

  updateSearch(searchText) {
    this.tab.searchText = searchText;
    this.tab.pageIndex = 0;
    this.scheduleRefresh();
  }

  paintRows() {
    paintHeaderRow(this.headerRow, this.headerContext);
    this.tableBody.replaceChildren(...this.tab.rows.map((rowValues, rowIndex) => this.createRowElement(rowValues, rowIndex)));
    this.allowFirstCellFocus();
    this.paintEmptyState();
    this.pagination.update();
    this.toolbar.setSelectionState({ hasSelection: false, canEditRow: false });
    this.detailsPanel.hide();
  }

  createRowElement(rowValues, rowIndex) {
    const rowElement = createElement('tr', { 'data-row-index': rowIndex });
    if (this.hasRowIdColumn) rowElement.append(createElement('td', { class: 'numeric row-id', tabindex: -1 }, String(rowValues[0])));
    this.columns.forEach((_, columnIndex) => rowElement.append(this.createDataCell(rowValues, columnIndex)));
    return rowElement;
  }

  createDataCell(rowValues, columnIndex) {
    const cellElement = createElement('td', { tabindex: -1, 'data-column-index': columnIndex });
    renderCellValue(cellElement, rowValues[columnIndex + 1]);
    return cellElement;
  }

  allowFirstCellFocus() {
    const firstRow = this.tableBody.firstElementChild;
    const cells = firstRow ? [...firstRow.querySelectorAll('td[data-column-index]')] : [];
    const firstVisibleCell = cells.find((cell) => !this.isCellHidden(cell));
    if (firstVisibleCell) firstVisibleCell.tabIndex = 0;
  }

  paintEmptyState() {
    const hasActiveFilters = Object.keys(this.tab.columnFilters).length > 0 || this.tab.searchText !== '';
    this.emptyState.hidden = this.tab.rows.length > 0;
    this.emptyState.textContent = hasActiveFilters
      ? 'No rows match the current filters. Clear a filter or the search to see more.'
      : 'This table has no rows. Use Add row to insert one.';
  }

  isCellHidden(cellElement) {
    return this.columnLayout.isHidden(Number(cellElement.dataset.columnIndex));
  }

  selectedRow() {
    return this.tab.rows[this.tab.selectedRowIndex];
  }

  focusCell(cellElement) {
    this.tableBody.querySelectorAll('td[tabindex="0"]').forEach((cell) => { cell.tabIndex = -1; });
    cellElement.tabIndex = 0;
    cellElement.focus();
    this.selectRow(Number(cellElement.parentNode.dataset.rowIndex));
  }

  selectRow(rowIndex) {
    if (this.tab.selectedRowIndex === rowIndex) return;
    this.tableBody.querySelector('tr[aria-selected="true"]')?.removeAttribute('aria-selected');
    this.tableBody.children[rowIndex].setAttribute('aria-selected', 'true');
    this.tab.selectedRowIndex = rowIndex;
    this.toolbar.setSelectionState({ hasSelection: true, canEditRow: !this.tableObject.isReadOnly });
    if (!isNarrowScreen() || this.detailsPanel.isVisible()) this.showDetails();
  }

  clearSelection() {
    this.tableBody.querySelector('tr[aria-selected="true"]')?.removeAttribute('aria-selected');
    this.tab.selectedRowIndex = null;
    this.toolbar.setSelectionState({ hasSelection: false, canEditRow: false });
    this.detailsPanel.hide();
  }

  showDetails() {
    this.detailsPanel.show({
      tableName: this.tab.tableName, columns: this.columns, rowValues: this.selectedRow(), isReadOnly: this.tableObject.isReadOnly,
    });
  }

  handleBodyClick(event) {
    const cellElement = event.target.closest('td');
    if (!cellElement) return;
    const isSecondTapOnCell = isCoarsePointer() && cellElement === this.lastTappedCell;
    this.lastTappedCell = cellElement;
    this.focusCell(cellElement);
    if (isSecondTapOnCell) this.cellEditing.beginEditing(cellElement);
  }

  handleBodyDoubleClick(event) {
    const cellElement = event.target.closest('td');
    if (cellElement) this.cellEditing.beginEditing(cellElement);
  }

  handleBodyKeydown(event) {
    const cellElement = event.target;
    if (cellElement.tagName !== 'TD') return;
    if (event.key === 'Enter') {
      event.preventDefault();
      return this.cellEditing.beginEditing(cellElement);
    }
    const move = ARROW_MOVES[event.key];
    if (!move) return;
    event.preventDefault();
    this.moveFocus(cellElement, move);
  }

  moveFocus(cellElement, { rowStep, columnStep }) {
    const rowElement = this.siblingRow(cellElement.parentNode, rowStep);
    if (!rowElement) return;
    const cells = [...rowElement.children];
    let position = cells.indexOf(cellElement) + columnStep;
    while (cells[position] && cells[position].dataset.columnIndex !== undefined && this.isCellHidden(cells[position])) position += columnStep;
    if (cells[position]) this.focusCell(cells[position]);
  }

  siblingRow(rowElement, rowStep) {
    if (rowStep === 0) return rowElement;
    return rowStep > 0 ? rowElement.nextElementSibling : rowElement.previousElementSibling;
  }

}
