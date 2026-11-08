import { createButton } from './button.js';
import { createElement } from './dom.js';

export function createPopover({ label, iconName, content }) {
  const panel = createElement('div', { class: 'popover-panel', hidden: true }, content);
  const toggleButton = createButton({ label, iconName, onClick: () => { panel.hidden = !panel.hidden; } });
  return createElement('div', { class: 'popover' }, toggleButton, panel);
}

export function closeAllPopovers() {
  document.querySelectorAll('.popover-panel:not([hidden])').forEach((panel) => { panel.hidden = true; });
}

export function wirePopoverDismissal() {
  document.addEventListener('click', closePopoversOutsideTarget);
}

function closePopoversOutsideTarget(event) {
  document.querySelectorAll('.popover-panel:not([hidden])').forEach((panel) => {
    if (!panel.parentNode.contains(event.target)) panel.hidden = true;
  });
}
