import { DEFAULT_COLUMN_WIDTH_PX, MAX_COLUMN_WIDTH_PX, MIN_COLUMN_WIDTH_PX, ROW_ID_COLUMN_WIDTH_PX } from '../constants.js';
import { createElement } from '../ui/dom.js';

export const DATA_GRID_ID = 'dataGrid';

export class ColumnLayout {
  changeListeners = [];

  constructor({ tab, columns, hasRowIdColumn, tableElement, columnGroupElement }) {
    this.tab = tab;
    this.columns = columns;
    this.hasRowIdColumn = hasRowIdColumn;
    this.tableElement = tableElement;
    this.columnGroupElement = columnGroupElement;
    this.hiddenRulesElement = createElement('style');
  }

  onChange(listener) {
    this.changeListeners.push(listener);
  }

  widthOf(columnIndex) {
    return this.tab.columnWidths[columnIndex] ?? DEFAULT_COLUMN_WIDTH_PX;
  }

  isHidden(columnIndex) {
    return this.tab.hiddenColumnIndexes.has(columnIndex);
  }

  setWidth(columnIndex, widthPx) {
    this.tab.columnWidths[columnIndex] = Math.max(MIN_COLUMN_WIDTH_PX, Math.min(MAX_COLUMN_WIDTH_PX, Math.round(widthPx)));
    this.apply();
  }

  resetWidth(columnIndex) {
    delete this.tab.columnWidths[columnIndex];
    this.apply();
  }

  resetAllWidths() {
    this.tab.columnWidths = {};
    this.apply();
  }

  hideColumn(columnIndex) {
    this.tab.hiddenColumnIndexes.add(columnIndex);
    this.apply();
  }

  showColumn(columnIndex) {
    this.tab.hiddenColumnIndexes.delete(columnIndex);
    this.apply();
  }

  showAllColumns() {
    this.tab.hiddenColumnIndexes.clear();
    this.apply();
  }

  apply() {
    this.hiddenRulesElement.textContent = [...this.tab.hiddenColumnIndexes].map(buildHiddenColumnRule).join('');
    this.columnGroupElement.querySelectorAll('col[data-column-index]').forEach((columnElement) => {
      columnElement.style.width = `${this.widthOf(Number(columnElement.dataset.columnIndex))}px`;
    });
    this.tableElement.style.width = `${this.calculateTotalWidth()}px`;
    this.changeListeners.forEach((listener) => listener());
  }

  calculateTotalWidth() {
    const rowIdWidth = this.hasRowIdColumn ? ROW_ID_COLUMN_WIDTH_PX : 0;
    const visibleIndexes = this.columns.map((_, columnIndex) => columnIndex).filter((columnIndex) => !this.isHidden(columnIndex));
    return visibleIndexes.reduce((total, columnIndex) => total + this.widthOf(columnIndex), rowIdWidth);
  }
}

function buildHiddenColumnRule(columnIndex) {
  return `#${DATA_GRID_ID} [data-column-index="${columnIndex}"]{display:none}`;
}
