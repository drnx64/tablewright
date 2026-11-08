import { DETAIL_HEX_PREVIEW_BYTES, HEX_PREVIEW_BYTES, LONG_TEXT_THRESHOLD } from '../constants.js';
import { formatBytesPreview } from '../sql/sqlText.js';
import { createElement } from '../ui/dom.js';
import { formatByteSize } from '../ui/formatting.js';
import { createIcon } from '../ui/icons.js';

export function renderCellValue(cellElement, value) {
  cellElement.replaceChildren();
  cellElement.classList.remove('open', 'expandable');
  cellElement.classList.toggle('numeric', typeof value === 'number');
  cellElement.append(...createCellNodes(cellElement, value));
}

export function createValueDisplay(value) {
  if (value === null) return createNullChip();
  if (value === '') return createEmptyChip();
  if (value instanceof Uint8Array) return createBlobDetail(value);
  return createElement('div', { class: 'value-text' }, formatTextValue(String(value)));
}

function createCellNodes(cellElement, value) {
  if (value === null) return [createNullChip()];
  if (value === '') return [createEmptyChip()];
  if (value instanceof Uint8Array) return createBlobNodes(cellElement, value);
  return createTextNodes(cellElement, String(value));
}

function createNullChip() {
  return createElement('span', { class: 'chip' }, 'NULL');
}

function createEmptyChip() {
  return createElement('span', { class: 'chip empty' }, 'empty');
}

function createBlobNodes(cellElement, bytes) {
  const preview = createElement('div', { class: 'hex-preview', hidden: true }, formatBytesPreview(bytes, HEX_PREVIEW_BYTES));
  const toggleButton = createElement('button', { class: 'chip blob', type: 'button', 'aria-expanded': 'false' }, `<blob · ${formatByteSize(bytes.length)}>`);
  toggleButton.addEventListener('click', (event) => {
    event.stopPropagation();
    const isOpen = cellElement.classList.toggle('open');
    toggleButton.setAttribute('aria-expanded', String(isOpen));
    preview.hidden = !isOpen;
  });
  return [toggleButton, preview];
}

function createTextNodes(cellElement, text) {
  if (text.length <= LONG_TEXT_THRESHOLD) return [text];
  cellElement.classList.add('expandable');
  return [text, createExpandButton(cellElement)];
}

function createExpandButton(cellElement) {
  const button = createElement('button', { class: 'expand-button', type: 'button', 'aria-label': 'Expand value', 'aria-expanded': 'false' }, createIcon('chevronDown'));
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    button.setAttribute('aria-expanded', String(cellElement.classList.toggle('open')));
  });
  return button;
}

function createBlobDetail(bytes) {
  return createElement('div', {},
    createElement('div', { class: 'value-text' }, `<blob · ${formatByteSize(bytes.length)}>`),
    createElement('div', { class: 'hex-preview' }, formatBytesPreview(bytes, DETAIL_HEX_PREVIEW_BYTES)));
}

function formatTextValue(text) {
  if (!/^\s*[{[]/.test(text)) return text;
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}
