import { createElement } from './dom.js';
import { createIcon } from './icons.js';

export function createButton({ label = '', iconName = null, onClick, isDisabled = false, variant = '', ariaLabel = null, title = null }) {
  const isIconOnly = label === '';
  const hasIconAndLabel = iconName !== null && !isIconOnly;
  const classNames = ['button', variant, isIconOnly ? 'square' : ''].filter(Boolean).join(' ');
  return createElement('button', {
    class: classNames, type: 'button', disabled: isDisabled, onclick: onClick,
    'aria-label': ariaLabel ?? (isIconOnly || hasIconAndLabel ? title ?? label : null),
    title: title ?? (hasIconAndLabel ? label : null),
  }, iconName && createIcon(iconName), hasIconAndLabel ? createElement('span', { class: 'button-label' }, label) : label);
}
