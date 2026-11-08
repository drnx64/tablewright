import { rowToInsertStatement, rowToJson } from '../sql/rowFormats.js';
import { createButton } from '../ui/button.js';
import { copyTextAsync } from '../ui/clipboard.js';
import { createElement } from '../ui/dom.js';
import { createValueDisplay } from './cellRenderer.js';

export function createRowDetailsPanel({ onClose }) {
  const element = createElement('aside', { class: 'row-details', hidden: true, 'aria-label': 'Row details' });
  return {
    element,
    show(details) {
      element.hidden = false;
      element.replaceChildren(createHeader(details, onClose), createBody(details));
    },
    hide() {
      element.hidden = true;
      element.replaceChildren();
    },
    isVisible() {
      return !element.hidden;
    },
  };
}

function createHeader({ rowValues, isReadOnly }, onClose) {
  const title = isReadOnly ? 'Row details' : `Row ${rowValues[0]}`;
  return createElement('div', { class: 'details-header' },
    createElement('h2', { class: 'section-title' }, title),
    createButton({ iconName: 'close', title: 'Close details', onClick: onClose }));
}

function createBody({ tableName, columns, rowValues }) {
  const copyButtons = createElement('div', { class: 'button-row' },
    createButton({ label: 'Copy as JSON', iconName: 'copy', onClick: () => copyTextAsync(rowToJson(columns, rowValues)) }),
    createButton({ label: 'Copy as INSERT', iconName: 'copy', onClick: () => copyTextAsync(rowToInsertStatement(tableName, columns, rowValues)) }));
  const fields = columns.map((column, columnIndex) => createField(column, rowValues[columnIndex + 1]));
  return createElement('div', { class: 'details-body' }, copyButtons, ...fields);
}

function createField(column, value) {
  const label = createElement('div', { class: 'field-label' },
    createElement('strong', {}, column.name), column.declaredType ? ` · ${column.declaredType}` : '');
  return createElement('div', {}, label, createValueDisplay(value));
}
