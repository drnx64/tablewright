import { DEFAULT_COLUMN_WIDTH_PX, RESULT_ROW_DISPLAY_LIMIT, SORT_DIRECTIONS } from '../constants.js';
import { toPlainValue } from '../sql/sqlText.js';
import { nextSortState, sortRowsByColumn } from '../state/sorting.js';
import { copyTextAsync } from '../ui/clipboard.js';
import { showContextMenu } from '../ui/contextMenu.js';
import { createElement } from '../ui/dom.js';
import { formatCount } from '../ui/formatting.js';
import { createIcon } from '../ui/icons.js';
import { renderCellValue } from './cellRenderer.js';

export function createResultFrame(result) {
  return new ResultGrid(result.columnNames, result.rows).frameElement;
}

class ResultGrid {
  sort = null;
  headerRow = createElement('tr', { class: 'header-row' });
  tableBody = createElement('tbody');

  constructor(columnNames, rows) {
    this.columnNames = columnNames;
    this.rows = rows;
    const tableElement = createElement('table', { class: 'data-grid', style: `width:${columnNames.length * DEFAULT_COLUMN_WIDTH_PX}px` },
      createElement('colgroup', {}, ...columnNames.map(() => createElement('col', { style: `width:${DEFAULT_COLUMN_WIDTH_PX}px` }))),
      createElement('thead', {}, this.headerRow), this.tableBody);
    const truncationNote = rows.length > RESULT_ROW_DISPLAY_LIMIT
      ? createElement('div', { class: 'muted-text note' }, `Showing the first ${RESULT_ROW_DISPLAY_LIMIT} of ${formatCount(rows.length)} rows`)
      : null;
    this.frameElement = createElement('div', { class: 'result-frame' }, tableElement, truncationNote);
    this.tableBody.addEventListener('contextmenu', (event) => this.showCellMenu(event));
    this.render();
  }

  render() {
    this.headerRow.replaceChildren(...this.columnNames.map((name, columnIndex) => this.createHeader(name, columnIndex)));
    this.tableBody.replaceChildren(...this.displayedRows().map((row) => this.createRow(row)));
  }

  displayedRows() {
    const orderedRows = this.sort ? sortRowsByColumn(this.rows, this.sort.columnIndex, this.sort.direction) : this.rows;
    return orderedRows.slice(0, RESULT_ROW_DISPLAY_LIMIT);
  }

  createHeader(columnName, columnIndex) {
    const isSorted = this.sort?.columnIndex === columnIndex;
    const sortIcon = this.sort?.direction === SORT_DIRECTIONS.ASCENDING ? 'chevronUp' : 'chevronDown';
    const button = createElement('button', {
      class: 'sort-button', type: 'button', title: `Sort by ${columnName}`, onclick: () => this.toggleSort(columnIndex),
    }, createElement('span', { class: 'column-name' }, columnName), isSorted && createIcon(sortIcon));
    return createElement('th', {}, button);
  }

  createRow(rowValues) {
    const rowElement = createElement('tr');
    rowValues.forEach((value) => {
      const cellElement = createElement('td');
      renderCellValue(cellElement, value);
      rowElement.append(cellElement);
    });
    return rowElement;
  }

  toggleSort(columnIndex) {
    this.sort = nextSortState(this.sort, columnIndex);
    this.render();
  }

  showCellMenu(event) {
    const cellElement = event.target.closest('td');
    if (!cellElement) return;
    const rowElement = cellElement.parentNode;
    const position = [...rowElement.children].indexOf(cellElement);
    const rowValues = this.displayedRows()[[...this.tableBody.children].indexOf(rowElement)];
    showContextMenu(event, [
      { label: 'Copy value', iconName: 'copy', onSelect: () => copyTextAsync(String(toPlainValue(rowValues[position]))) },
      { label: 'Copy row as JSON', iconName: 'copy', onSelect: () => copyTextAsync(this.rowToJson(rowValues)) },
    ]);
  }

  rowToJson(rowValues) {
    const entries = this.columnNames.map((name, position) => [name, toPlainValue(rowValues[position])]);
    return JSON.stringify(Object.fromEntries(entries), null, 2);
  }
}
