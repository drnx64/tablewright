import { STORAGE_KEYS } from '../constants.js';
import { readPreference, writePreference } from '../storage/preferences.js';
import { selectElement } from '../ui/dom.js';
import { isCompactScreen } from '../ui/screen.js';
import { createIcon } from '../ui/icons.js';

const THEMES = Object.freeze({ DARK: 'dark', LIGHT: 'light' });

export function applyInitialAppearance() {
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(readPreference(STORAGE_KEYS.THEME, null) ?? (prefersDark ? THEMES.DARK : THEMES.LIGHT));
  document.body.classList.toggle('compact', readPreference(STORAGE_KEYS.COMPACT_ROWS, false));
}

export function toggleTheme() {
  const nextTheme = document.documentElement.dataset.theme === THEMES.DARK ? THEMES.LIGHT : THEMES.DARK;
  applyTheme(nextTheme);
  writePreference(STORAGE_KEYS.THEME, nextTheme);
}

export function toggleCompactRows() {
  writePreference(STORAGE_KEYS.COMPACT_ROWS, document.body.classList.toggle('compact'));
}

export function toggleSidebar() {
  selectElement('#appLayout').classList.toggle('collapsed');
}

export function setSidebarCollapsed(isCollapsed) {
  selectElement('#appLayout').classList.toggle('collapsed', isCollapsed);
}

export function collapseSidebarOnCompactScreens() {
  if (isCompactScreen()) setSidebarCollapsed(true);
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const button = selectElement('#themeButton');
  const label = theme === THEMES.DARK ? 'Switch to light theme' : 'Switch to dark theme';
  button.replaceChildren(createIcon(theme === THEMES.DARK ? 'sun' : 'moon'));
  button.setAttribute('aria-label', label);
  button.title = label;
}

export function replaceStaticIcons() {
  document.querySelectorAll('[data-icon]').forEach((placeholder) => placeholder.replaceWith(createIcon(placeholder.dataset.icon)));
}
