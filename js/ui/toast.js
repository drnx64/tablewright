import { ACTION_TOAST_DURATION_MS, ERROR_TOAST_DURATION_MS, TOAST_DURATION_MS, TOAST_KINDS } from '../constants.js';
import { createElement, selectElement } from './dom.js';
import { describeError } from './formatting.js';

export function showToast(message, kind = TOAST_KINDS.INFO, action = null) {
  const toastElement = createElement(
    'div',
    { class: `toast ${kind}`, role: kind === TOAST_KINDS.ERROR ? 'alert' : 'status' },
    createElement('span', { class: 'toast-message' }, message),
  );
  if (action) toastElement.append(createActionButton(action, toastElement));
  selectElement('#toasts').append(toastElement);
  setTimeout(() => toastElement.remove(), chooseDuration(kind, action));
}

export function showErrorToast(failedAction, error, nextStep) {
  showToast(`${failedAction}: ${describeError(error)}. ${nextStep}`, TOAST_KINDS.ERROR);
}

function createActionButton(action, toastElement) {
  const handleClick = () => {
    toastElement.remove();
    action.onSelect();
  };
  return createElement('button', { class: 'button', type: 'button', onclick: handleClick }, action.label);
}

function chooseDuration(kind, action) {
  if (action) return ACTION_TOAST_DURATION_MS;
  return kind === TOAST_KINDS.ERROR ? ERROR_TOAST_DURATION_MS : TOAST_DURATION_MS;
}
