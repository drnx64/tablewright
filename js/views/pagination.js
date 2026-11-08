import { PAGE_SIZE_OPTIONS } from '../constants.js';
import { createButton } from '../ui/button.js';
import { createElement } from '../ui/dom.js';
import { formatCount } from '../ui/formatting.js';

export function createPaginationBar({ tab, onChange }) {
  const rangeText = createElement('span', { class: 'range-text' });
  const pageInput = createElement('input', { class: 'text-input page-input', type: 'number', min: 1, 'aria-label': 'Go to page' });
  const pageCountText = createElement('span', { class: 'muted-text' });
  const previousButton = createButton({ iconName: 'chevronLeft', title: 'Previous page', onClick: () => changePage(tab, tab.pageIndex - 1, onChange) });
  const nextButton = createButton({ iconName: 'chevronRight', title: 'Next page', onClick: () => changePage(tab, tab.pageIndex + 1, onChange) });
  pageInput.addEventListener('change', () => changePage(tab, Number(pageInput.value) - 1, onChange));
  const element = createElement('div', { class: 'toolbar footer' },
    createElement('span', { class: 'muted-text' }, 'Rows per page'),
    createPageSizeSelect(tab, onChange),
    createElement('span', { class: 'spacer' }),
    createElement('span', { class: 'muted-text' }, 'Page'), pageInput, pageCountText,
    rangeText, previousButton, nextButton);

  return {
    element,
    update() {
      const pageCount = Math.max(1, Math.ceil(tab.totalRowCount / tab.pageSize));
      const firstRowNumber = tab.totalRowCount ? tab.pageIndex * tab.pageSize + 1 : 0;
      const lastRowNumber = Math.min((tab.pageIndex + 1) * tab.pageSize, tab.totalRowCount);
      rangeText.textContent = `${formatCount(firstRowNumber)}–${formatCount(lastRowNumber)} of ${formatCount(tab.totalRowCount)}`;
      pageInput.value = String(tab.pageIndex + 1);
      pageInput.max = String(pageCount);
      pageCountText.textContent = `of ${formatCount(pageCount)}`;
      previousButton.disabled = tab.pageIndex === 0;
      nextButton.disabled = lastRowNumber >= tab.totalRowCount;
    },
  };
}

function createPageSizeSelect(tab, onChange) {
  const options = PAGE_SIZE_OPTIONS.map((size) => createElement('option', { value: size, selected: size === tab.pageSize }, size));
  const select = createElement('select', { class: 'select-input page-size-select', 'aria-label': 'Rows per page' }, ...options);
  select.addEventListener('change', () => {
    tab.pageSize = Number(select.value);
    tab.pageIndex = 0;
    onChange();
  });
  return select;
}

function changePage(tab, requestedPageIndex, onChange) {
  tab.pageIndex = Math.max(0, requestedPageIndex);
  onChange();
}
