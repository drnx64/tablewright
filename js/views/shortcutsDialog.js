import { createElement } from '../ui/dom.js';
import { openInformationDialog } from '../ui/modal.js';

const SHORTCUTS = [
  ['Open file', 'Ctrl or Cmd + O'],
  ['Download database', 'Ctrl or Cmd + S'],
  ['Run query', 'Ctrl or Cmd + Enter'],
  ['Command palette', 'Ctrl or Cmd + K'],
  ['Find in database', 'Ctrl or Cmd + Shift + F'],
  ['Undo last change', 'Ctrl or Cmd + Z'],
  ['Show shortcuts', 'Ctrl or Cmd + /'],
  ['Move between cells', 'Arrow keys'],
  ['Edit a cell', 'Enter or double-click'],
  ['Save an edit', 'Enter'],
  ['Cancel an edit', 'Esc'],
  ['Save and edit next cell', 'Tab'],
  ['Context menu', 'Right-click or Shift + F10'],
];

export function openShortcutsDialog() {
  const rows = SHORTCUTS.map(([action, keys]) => createElement('tr', {}, createElement('td', {}, action), createElement('td', { class: 'muted-text' }, keys)));
  openInformationDialog({
    title: 'Keyboard shortcuts',
    body: createElement('table', { class: 'structure-table' }, createElement('tbody', {}, ...rows)),
  });
}
