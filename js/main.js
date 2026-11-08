import { offerSavedSessionAsync } from './actions/autosave.js';
import { loadSqlEngineAsync } from './actions/sqlEngine.js';
import { DISCORD_PROFILE_URL } from './constants.js';
import { wireDragAndDrop } from './input/dragAndDrop.js';
import { wireFileInputs, wireGlobalGuards } from './input/globalGuards.js';
import { wireKeyboardShortcuts } from './input/keyboardShortcuts.js';
import { wireLongPressContextMenu } from './input/longPressMenu.js';
import { wireResponsiveLayout } from './input/responsiveLayout.js';
import { registerRenderer, requestRender, RENDER_SCOPES } from './state/renderBus.js';
import { wireContextMenuDismissal } from './ui/contextMenu.js';
import { wirePopoverDismissal } from './ui/popover.js';
import { applyInitialAppearance, replaceStaticIcons } from './views/appearance.js';
import { renderFooterSignature } from './views/footer.js';
import { renderPanel } from './views/panel.js';
import { renderSidebar, wireSidebarControls } from './views/sidebar.js';
import { renderTabBar } from './views/tabBar.js';
import { renderTopBar, wireTopBar } from './views/topBar.js';

startApplication();

function startApplication() {
  registerRenderers();
  prepareStaticInterface();
  wireInteractions();
  requestRender();
  warmUpBackgroundServices();
}

function registerRenderers() {
  registerRenderer(RENDER_SCOPES.CHROME, renderTopBar);
  registerRenderer(RENDER_SCOPES.SIDEBAR, renderSidebar);
  registerRenderer(RENDER_SCOPES.TABS, renderTabBar);
  registerRenderer(RENDER_SCOPES.PANEL, renderPanel);
}

function prepareStaticInterface() {
  replaceStaticIcons();
  applyInitialAppearance();
  renderFooterSignature(DISCORD_PROFILE_URL);
}

function wireInteractions() {
  wireTopBar();
  wireSidebarControls();
  wireFileInputs();
  wireKeyboardShortcuts();
  wireDragAndDrop();
  wireLongPressContextMenu();
  wireResponsiveLayout();
  wireGlobalGuards();
  wireContextMenuDismissal();
  wirePopoverDismissal();
}

function warmUpBackgroundServices() {
  loadSqlEngineAsync().catch(() => {
    // The failure is reported when a file is opened.
  });
  offerSavedSessionAsync();
}
