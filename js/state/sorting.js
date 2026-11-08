import { SORT_DIRECTIONS } from '../constants.js';

export function nextSortState(currentSort, columnIndex) {
  const isDifferentColumn = !currentSort || currentSort.columnIndex !== columnIndex;
  if (isDifferentColumn) return { columnIndex, direction: SORT_DIRECTIONS.ASCENDING };
  if (currentSort.direction === SORT_DIRECTIONS.ASCENDING) return { columnIndex, direction: SORT_DIRECTIONS.DESCENDING };
  return null;
}

export function sortRowsByColumn(rows, columnIndex, direction) {
  const directionFactor = direction === SORT_DIRECTIONS.DESCENDING ? -1 : 1;
  return [...rows].sort((leftRow, rightRow) => directionFactor * compareValues(leftRow[columnIndex], rightRow[columnIndex]));
}

function compareValues(leftValue, rightValue) {
  if (leftValue === rightValue) return 0;
  if (leftValue === null) return -1;
  if (rightValue === null) return 1;
  if (typeof leftValue === 'number' && typeof rightValue === 'number') return leftValue - rightValue;
  return String(leftValue).localeCompare(String(rightValue), undefined, { numeric: true });
}
