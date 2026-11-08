import { createElement, selectElement } from '../ui/dom.js';

export function renderFooterSignature(profileUrl) {
  const link = createElement('a', {
    href: profileUrl, target: '_blank', rel: 'noopener noreferrer', title: 'Message @drnx64 on Discord',
  }, '@drnx64');
  selectElement('#signature').replaceChildren('Best, ', link);
}
