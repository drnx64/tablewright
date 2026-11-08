import { TOAST_KINDS } from '../constants.js';
import { deleteRow, duplicateRow } from '../actions/rowEditing.js';
import { undoLastChange } from '../actions/undo.js';
import { refreshRowCount } from '../state/databaseObjects.js';
import { requestRender, RENDER_SCOPES } from '../state/renderBus.js';
import { confirmAsync } from '../ui/modal.js';
import { showErrorToast, showToast } from '../ui/toast.js';
import { openAddRowDialogAsync } from './addRowDialog.js';

export class RowActionsController {
  constructor(view) {
    this.view = view;
  }

  async addRowAsync() {
    const { tab, columns } = this.view;
    const wasInserted = await openAddRowDialogAsync(tab.tableName, columns);
    if (!wasInserted) return;
    tab.pageIndex = Infinity;
    this.finishRowChange('Row added');
  }

  duplicateSelectedRow() {
    const { tab, columns } = this.view;
    try {
      duplicateRow(tab.tableName, columns, this.view.selectedRow()[0]);
      tab.pageIndex = Infinity;
      this.finishRowChange('Row duplicated');
    } catch (error) {
      showErrorToast('Duplicate failed', error, 'A unique column may need a new value, so add the row manually');
    }
  }

  async deleteSelectedRowAsync() {
    const rowValues = this.view.selectedRow();
    const isConfirmed = await confirmAsync({
      title: 'Delete row',
      message: `Delete row ${rowValues[0]} from ${this.view.tab.tableName}? You can restore it right after with Undo.`,
      confirmLabel: 'Delete row',
      isDestructive: true,
    });
    if (isConfirmed) this.removeRow(rowValues);
  }

  removeRow(rowValues) {
    try {
      deleteRow(this.view.tab.tableName, this.view.columns, rowValues);
      this.finishRowChange('Row deleted', { label: 'Undo', onSelect: undoLastChange });
    } catch (error) {
      showErrorToast('Delete failed', error, 'Check for foreign key constraints and try again');
    }
  }

  finishRowChange(message, action = null) {
    this.view.refreshRows();
    refreshRowCount(this.view.tab.tableName);
    requestRender(RENDER_SCOPES.SIDEBAR);
    showToast(message, TOAST_KINDS.SUCCESS, action);
  }
}
