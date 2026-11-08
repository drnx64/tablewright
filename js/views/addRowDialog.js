import { insertRow } from '../actions/rowEditing.js';
import { isNumericDeclaredType } from '../sql/schema.js';
import { createElement } from '../ui/dom.js';
import { openModalAsync } from '../ui/modal.js';

export function openAddRowDialogAsync(tableName, columns) {
  const fields = columns.map(createField);
  return openModalAsync({
    title: `Add row to ${tableName}`,
    body: createElement('div', {}, ...fields.map((field) => field.element)),
    actions: [{ label: 'Add row', run: () => addRowFromFields(tableName, fields) }],
  });
}

function addRowFromFields(tableName, fields) {
  insertRow(tableName, fields.map(readFieldValue).filter(Boolean));
  return true;
}

function createField(column, columnIndex) {
  const isNumeric = isNumericDeclaredType(column.declaredType);
  const input = createElement('input', {
    class: 'text-input', id: `newRowField${columnIndex}`, type: isNumeric ? 'number' : 'text', step: 'any',
    placeholder: column.defaultValue === null ? 'Default' : `Default: ${column.defaultValue}`,
  });
  const nullCheckbox = createElement('input', { type: 'checkbox', id: `newRowNull${columnIndex}` });
  nullCheckbox.addEventListener('change', () => { input.disabled = nullCheckbox.checked; });
  const keyNote = column.primaryKeyPosition > 0 ? ' · primary key' : '';
  const label = createElement('label', { class: 'field-label spanning', for: input.id },
    createElement('strong', {}, column.name), column.declaredType ? ` · ${column.declaredType}` : '', keyNote);
  const nullLabel = createElement('label', { class: 'checkbox-label' }, nullCheckbox, 'Set NULL');
  return { column, isNumeric, input, nullCheckbox, element: createElement('div', { class: 'form-field' }, label, input, nullLabel) };
}

function readFieldValue({ column, isNumeric, input, nullCheckbox }) {
  if (nullCheckbox.checked) return { columnName: column.name, value: null };
  if (input.value === '') return null;
  if (!isNumeric) return { columnName: column.name, value: input.value };
  const number = Number(input.value);
  if (!Number.isFinite(number)) throw new Error(`Enter a valid number for ${column.name}`);
  return { columnName: column.name, value: number };
}
