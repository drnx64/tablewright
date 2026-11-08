import { TOAST_KINDS } from '../constants.js';
import { updateCellValue } from '../actions/cellEditing.js';
import { showErrorToast, showToast } from '../ui/toast.js';
import { beginCellEdit } from './cellEditor.js';
import { renderCellValue } from './cellRenderer.js';

export class CellEditingController {
  constructor(view) {
    this.view = view;
  }

  beginEditing(cellElement) {
    const { tab, columns, tableObject } = this.view;
    const isEditable = !tableObject.isReadOnly && cellElement.dataset.columnIndex !== undefined;
    if (!isEditable || cellElement.classList.contains('editing')) return;
    const columnIndex = Number(cellElement.dataset.columnIndex);
    const rowIndex = Number(cellElement.parentNode.dataset.rowIndex);
    const currentValue = tab.rows[rowIndex][columnIndex + 1];
    if (currentValue instanceof Uint8Array) return showToast('BLOB values cannot be edited here. Use a SQL query instead.', TOAST_KINDS.WARNING);
    beginCellEdit({
      cellElement, column: columns[columnIndex], currentValue,
      commitValue: (newValue) => this.commitValue(rowIndex, columnIndex, newValue),
      onFinished: (navigationStep) => this.finishEdit(cellElement, rowIndex, columnIndex, navigationStep),
    });
  }

  setToNull(rowIndex, columnIndex) {
    try {
      this.commitValue(rowIndex, columnIndex, null);
      showToast('Cell set to NULL', TOAST_KINDS.SUCCESS);
    } catch (error) {
      showErrorToast('Update failed', error, 'This column may not allow NULL');
    }
  }

  commitValue(rowIndex, columnIndex, newValue) {
    const freshRow = updateCellValue(this.view.tab, rowIndex, columnIndex, newValue);
    if (freshRow) this.replaceRow(rowIndex, freshRow);
    else this.view.refreshRows();
  }

  replaceRow(rowIndex, freshRow) {
    const { tab, tableBody } = this.view;
    tab.rows[rowIndex] = freshRow;
    const rowElement = tableBody.children[rowIndex];
    const rowIdCell = rowElement.querySelector('.row-id');
    if (rowIdCell) rowIdCell.textContent = String(freshRow[0]);
    rowElement.querySelectorAll('td[data-column-index]').forEach((cell) => renderCellValue(cell, freshRow[Number(cell.dataset.columnIndex) + 1]));
    if (tab.selectedRowIndex === rowIndex) this.view.showDetails();
  }

  finishEdit(cellElement, rowIndex, columnIndex, navigationStep) {
    if (!cellElement.isConnected) return;
    renderCellValue(cellElement, this.view.tab.rows[rowIndex]?.[columnIndex + 1]);
    cellElement.focus();
    if (navigationStep !== 0) this.editAdjacentCell(cellElement, navigationStep);
  }

  editAdjacentCell(cellElement, step) {
    const visibleCells = [...this.view.tableBody.querySelectorAll('td[data-column-index]')].filter((cell) => !this.view.isCellHidden(cell));
    const adjacentCell = visibleCells[visibleCells.indexOf(cellElement) + step];
    if (!adjacentCell) return;
    this.view.focusCell(adjacentCell);
    this.beginEditing(adjacentCell);
  }
}
