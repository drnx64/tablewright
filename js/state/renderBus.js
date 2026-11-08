export const RENDER_SCOPES = Object.freeze({
  ALL: 'all', CHROME: 'chrome', SIDEBAR: 'sidebar', TABS: 'tabs', PANEL: 'panel',
});

const ORDERED_SCOPES = [RENDER_SCOPES.CHROME, RENDER_SCOPES.SIDEBAR, RENDER_SCOPES.TABS, RENDER_SCOPES.PANEL];
const renderersByScope = new Map();

export function registerRenderer(scope, renderer) {
  renderersByScope.set(scope, renderer);
}

export function requestRender(scope = RENDER_SCOPES.ALL) {
  const scopesToRender = scope === RENDER_SCOPES.ALL ? ORDERED_SCOPES : [scope];
  scopesToRender.forEach((scopeToRender) => renderersByScope.get(scopeToRender)?.());
}
