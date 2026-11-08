import { NARROW_SCREEN_MAX_WIDTH_PX, SIDEBAR_COLLAPSE_MAX_WIDTH_PX } from '../constants.js';
import { selectElement } from '../ui/dom.js';
import { isCompactScreen, isNarrowScreen } from '../ui/screen.js';
import { setSidebarCollapsed } from '../views/appearance.js';

export function wireResponsiveLayout() {
  const narrowScreen = window.matchMedia(`(max-width:${NARROW_SCREEN_MAX_WIDTH_PX}px)`);
  const compactScreen = window.matchMedia(`(max-width:${SIDEBAR_COLLAPSE_MAX_WIDTH_PX}px)`);
  let hasDismissedWarning = false;

  const showWarningWhenNarrow = () => { selectElement('#narrowWarning').hidden = !isNarrowScreen() || hasDismissedWarning; };
  const collapseSidebarWhenCompact = () => setSidebarCollapsed(isCompactScreen());

  selectElement('#sidebarBackdrop').addEventListener('click', () => setSidebarCollapsed(true));

  selectElement('#dismissWarningButton').addEventListener('click', () => {
    hasDismissedWarning = true;
    showWarningWhenNarrow();
  });
  narrowScreen.addEventListener('change', showWarningWhenNarrow);
  compactScreen.addEventListener('change', collapseSidebarWhenCompact);
  showWarningWhenNarrow();
  collapseSidebarWhenCompact();
}
