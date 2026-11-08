import { createElement } from './dom.js';
import { createIcon } from './icons.js';

export function createButton({ label = '', iconName = null, onClick, isDisabled = false, variant = '', ariaLabel = null, title = null }) {
  const isIconOnly = label === '';
  const classNames = ['button', variant, isIconOnly ? 'square' : ''].filter(Boolean).join(' ');
  return createElement('button', {
    class: classNames, type: 'button', disabled: isDisabled, onclick: onClick,
    'aria-label': ariaLabel ?? (isIconOnly ? title : null), title,
  }, iconName && createIcon(iconName), label);
}
