import { createElement } from './dom.js';
import { describeError } from './formatting.js';

export function openModalAsync({ title, body, actions = [], closeLabel = 'Cancel' }) {
  return new Promise((resolve) => {
    const errorElement = createElement('div', { class: 'error-block', role: 'alert', hidden: true });
    const dialog = createElement('dialog', { class: 'dialog-panel', 'aria-label': title });
    const finishWith = (result) => {
      resolve(result);
      dialog.close();
    };
    const closeButton = createElement('button', { class: 'button', type: 'button', onclick: () => finishWith(false) }, closeLabel);
    const actionButtons = actions.map((action) => createActionButton(action, errorElement, finishWith));
    dialog.append(
      createElement('h2', { class: 'dialog-title' }, title),
      createElement('div', { class: 'dialog-body' }, body, errorElement),
      createElement('div', { class: 'dialog-footer' }, closeButton, ...actionButtons),
    );
    dialog.addEventListener('close', () => {
      resolve(false);
      dialog.remove();
    });
    dialog.addEventListener('keydown', (event) => submitOnEnter(event, dialog));
    document.body.append(dialog);
    dialog.showModal();
  });
}

export function confirmAsync({ title, message, confirmLabel, isDestructive = false }) {
  return openModalAsync({
    title,
    body: createElement('p', {}, message),
    actions: [{ label: confirmLabel, variant: isDestructive ? 'destructive' : 'primary', run: () => true }],
  });
}

export function openInformationDialog({ title, body, closeLabel = 'Close' }) {
  return openModalAsync({ title, body, closeLabel });
}

function createActionButton(action, errorElement, finishWith) {
  const button = createElement('button', { class: `button ${action.variant ?? 'primary'}`, type: 'button' }, action.label);
  button.addEventListener('click', () => runActionAsync(button, action, errorElement, finishWith));
  return button;
}

async function runActionAsync(button, action, errorElement, finishWith) {
  button.disabled = true;
  try {
    finishWith(await action.run());
  } catch (error) {
    showActionError(errorElement, error);
    button.disabled = false;
  }
}

function showActionError(errorElement, error) {
  errorElement.textContent = `${describeError(error)}. Fix the value or cancel.`;
  errorElement.hidden = false;
}

function submitOnEnter(event, dialog) {
  const isTextInput = event.target.tagName === 'INPUT' && event.target.type !== 'checkbox';
  if (event.key === 'Enter' && isTextInput) dialog.querySelector('.primary')?.click();
}
