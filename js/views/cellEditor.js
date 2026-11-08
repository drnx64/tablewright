import { isNumericDeclaredType } from '../sql/schema.js';
import { createElement } from '../ui/dom.js';
import { showErrorToast } from '../ui/toast.js';

export function beginCellEdit({ cellElement, column, currentValue, commitValue, onFinished }) {
  const canUseNumberInput = isNumericDeclaredType(column.declaredType) && (currentValue === null || typeof currentValue === 'number');
  const input = createElement('input', {
    class: 'text-input', type: canUseNumberInput ? 'number' : 'text', step: 'any', 'aria-label': `Edit ${column.name}`,
  });
  input.value = currentValue === null ? '' : String(currentValue);
  let isFinished = false;

  const finish = (readNewValue, navigationStep) => {
    if (isFinished) return;
    isFinished = true;
    commitIfRequested(readNewValue, commitValue);
    cellElement.classList.remove('editing');
    onFinished(navigationStep);
  };
  const readInputValue = () => parseInputValue(input.value, canUseNumberInput);
  const setNullButton = createElement('button', {
    class: 'button', type: 'button', onmousedown: (event) => event.preventDefault(), onclick: () => finish(() => null, 0),
  }, 'Set NULL');

  input.addEventListener('keydown', (event) => handleEditorKey(event, finish, readInputValue));
  input.addEventListener('blur', () => finish(readInputValue, 0));
  cellElement.classList.add('editing');
  cellElement.replaceChildren(createElement('div', { class: 'cell-editor' }, input, setNullButton));
  input.focus();
  input.select();
}

function handleEditorKey(event, finish, readInputValue) {
  if (event.key === 'Enter') return finishWithKey(event, () => finish(readInputValue, 0));
  if (event.key === 'Escape') return finishWithKey(event, () => finish(null, 0));
  if (event.key === 'Tab') return finishWithKey(event, () => finish(readInputValue, event.shiftKey ? -1 : 1));
}

function finishWithKey(event, finishAction) {
  event.preventDefault();
  event.stopPropagation();
  finishAction();
}

function commitIfRequested(readNewValue, commitValue) {
  if (!readNewValue) return;
  try {
    commitValue(readNewValue());
  } catch (error) {
    showErrorToast('Update failed', error, 'Check the value and try again');
  }
}

function parseInputValue(text, isNumberInput) {
  if (!isNumberInput) return text;
  if (text.trim() === '') return null;
  const number = Number(text);
  if (!Number.isFinite(number)) throw new Error('Enter a valid number');
  return number;
}
