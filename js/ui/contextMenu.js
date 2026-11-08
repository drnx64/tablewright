import { createElement } from './dom.js';
import { createIcon } from './icons.js';

const VIEWPORT_MARGIN_PX = 8;
const ICON_PLACEHOLDER_STYLE = 'width:16px;flex:none';

export const MENU_SEPARATOR = Symbol('menuSeparator');

let openMenu = null;
let elementToRefocus = null;

export function showContextMenu(event, items) {
  event.preventDefault();
  closeContextMenu();
  elementToRefocus = document.activeElement;
  openMenu = createMenuElement(items);
  document.body.append(openMenu);
  positionMenu(openMenu, resolveAnchorPoint(event));
  openMenu.querySelector('button:not(:disabled)')?.focus();
}

export function closeContextMenu() {
  openMenu?.remove();
  openMenu = null;
}

export function wireContextMenuDismissal() {
  document.addEventListener('pointerdown', closeWhenPointerLeavesMenu, true);
  document.addEventListener('scroll', closeContextMenu, true);
  window.addEventListener('resize', closeContextMenu);
  window.addEventListener('blur', closeContextMenu);
}

function createMenuElement(items) {
  const menu = createElement('div', { class: 'context-menu', role: 'menu' });
  items.filter(Boolean).forEach((item) => menu.append(createMenuEntry(item)));
  menu.addEventListener('keydown', handleMenuKeydown);
  return menu;
}

function createMenuEntry(item) {
  if (item === MENU_SEPARATOR) return createElement('hr');
  const iconNode = item.iconName ? createIcon(item.iconName) : createElement('span', { style: ICON_PLACEHOLDER_STYLE });
  const handleSelect = () => {
    closeContextMenu();
    item.onSelect();
  };
  return createElement('button', {
    role: 'menuitem', type: 'button', class: item.isDestructive ? 'destructive-item' : null,
    disabled: item.isDisabled, onclick: handleSelect,
  }, iconNode, item.label);
}

function resolveAnchorPoint(event) {
  const hasPointerPosition = event.clientX !== 0 || event.clientY !== 0;
  if (hasPointerPosition) return { left: event.clientX, top: event.clientY };
  const bounds = event.target.getBoundingClientRect();
  return { left: bounds.left + VIEWPORT_MARGIN_PX, top: bounds.bottom };
}

function positionMenu(menu, anchorPoint) {
  const bounds = menu.getBoundingClientRect();
  const maximumLeft = window.innerWidth - bounds.width - VIEWPORT_MARGIN_PX;
  const maximumTop = window.innerHeight - bounds.height - VIEWPORT_MARGIN_PX;
  menu.style.left = `${Math.max(VIEWPORT_MARGIN_PX, Math.min(anchorPoint.left, maximumLeft))}px`;
  menu.style.top = `${Math.max(VIEWPORT_MARGIN_PX, Math.min(anchorPoint.top, maximumTop))}px`;
}

function handleMenuKeydown(event) {
  const enabledButtons = [...openMenu.querySelectorAll('button:not(:disabled)')];
  const focusedPosition = enabledButtons.indexOf(document.activeElement);
  if (event.key === 'ArrowDown') focusButton(event, enabledButtons, focusedPosition + 1);
  else if (event.key === 'ArrowUp') focusButton(event, enabledButtons, focusedPosition - 1);
  else if (event.key === 'Escape') closeAndRestoreFocus(event);
  else if (event.key === 'Tab') closeContextMenu();
}

function focusButton(event, buttons, position) {
  event.preventDefault();
  buttons[(position + buttons.length) % buttons.length]?.focus();
}

function closeAndRestoreFocus(event) {
  event.preventDefault();
  closeContextMenu();
  elementToRefocus?.focus();
}

function closeWhenPointerLeavesMenu(event) {
  if (openMenu && !openMenu.contains(event.target)) closeContextMenu();
}
