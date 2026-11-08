import { LONG_PRESS_DELAY_MS, LONG_PRESS_MOVE_TOLERANCE_PX, SUPPRESS_CLICK_AFTER_LONG_PRESS_MS } from '../constants.js';

const NATIVE_TEXT_FIELDS = 'input, textarea, select';

export function wireLongPressContextMenu() {
  const pressState = { timerId: null, startPoint: null, targetElement: null, hasSeenNativeMenu: false, suppressClicksUntil: 0 };
  document.addEventListener('touchstart', (event) => startPress(pressState, event), { passive: true });
  document.addEventListener('touchmove', (event) => cancelPressWhenFingerMoves(pressState, event), { passive: true });
  document.addEventListener('touchend', () => cancelPress(pressState));
  document.addEventListener('touchcancel', () => cancelPress(pressState));
  document.addEventListener('contextmenu', () => { pressState.hasSeenNativeMenu = true; }, true);
  document.addEventListener('click', (event) => swallowClickAfterLongPress(pressState, event), true);
}

function startPress(pressState, event) {
  cancelPress(pressState);
  const isSingleTouch = event.touches.length === 1;
  if (!isSingleTouch || event.target.closest(NATIVE_TEXT_FIELDS)) return;
  const touch = event.touches[0];
  pressState.startPoint = { x: touch.clientX, y: touch.clientY };
  pressState.targetElement = event.target;
  pressState.hasSeenNativeMenu = false;
  pressState.timerId = setTimeout(() => openMenuAtPress(pressState), LONG_PRESS_DELAY_MS);
}

function cancelPressWhenFingerMoves(pressState, event) {
  if (!pressState.startPoint) return;
  const touch = event.touches[0];
  const distance = Math.hypot(touch.clientX - pressState.startPoint.x, touch.clientY - pressState.startPoint.y);
  if (distance > LONG_PRESS_MOVE_TOLERANCE_PX) cancelPress(pressState);
}

function cancelPress(pressState) {
  clearTimeout(pressState.timerId);
  pressState.timerId = null;
}

function openMenuAtPress(pressState) {
  pressState.timerId = null;
  if (pressState.hasSeenNativeMenu || !pressState.targetElement.isConnected) return;
  pressState.suppressClicksUntil = Date.now() + SUPPRESS_CLICK_AFTER_LONG_PRESS_MS;
  pressState.targetElement.dispatchEvent(new MouseEvent('contextmenu', {
    bubbles: true, cancelable: true, clientX: pressState.startPoint.x, clientY: pressState.startPoint.y,
  }));
}

function swallowClickAfterLongPress(pressState, event) {
  if (Date.now() >= pressState.suppressClicksUntil) return;
  event.stopPropagation();
  event.preventDefault();
}
