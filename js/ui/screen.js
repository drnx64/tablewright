import { COARSE_POINTER_QUERY, NARROW_SCREEN_MAX_WIDTH_PX, SIDEBAR_COLLAPSE_MAX_WIDTH_PX } from '../constants.js';

export function isNarrowScreen() {
  return window.matchMedia(`(max-width:${NARROW_SCREEN_MAX_WIDTH_PX}px)`).matches;
}

export function isCompactScreen() {
  return window.matchMedia(`(max-width:${SIDEBAR_COLLAPSE_MAX_WIDTH_PX}px)`).matches;
}

export function isCoarsePointer() {
  return window.matchMedia(COARSE_POINTER_QUERY).matches;
}
