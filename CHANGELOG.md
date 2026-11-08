# Changelog

## 2.1.0

### Added
- Responsive layout for phones, tablets and desktops (`css/responsive.css`)
- Drawer sidebar with backdrop on screens under 1000 px
- Bottom-sheet row details and popovers on phones, with a Details toolbar button
- Long-press context menus and tap-again-to-edit for touch screens
- Larger touch targets, 16 px inputs, dynamic viewport height and safe-area padding
- Icon-only top bar and toolbars that collapse in two steps as the screen narrows
- Wider sidebar and details panel on large desktops

### Changed
- Buttons that have an icon and a label now carry the label as a tooltip and accessible name
- The narrow-screen banner now suggests landscape or a larger screen
- Selecting a row on a phone no longer covers the grid with the details panel

## 2.0.0

### Changed
- Rewrote the app as small ES modules (no build step) with a DOM-free SQL and CSV core
- Replaced the single 1,500-line script with `sql`, `csv`, `state`, `storage`, `actions`, `ui`, `views` and `input` layers
- Class names, identifiers and constants renamed to say what they mean

### Added
- Sortable result grids, saved queries and an Explain button in the SQL tab
- Column statistics, database information with integrity check, and Find in database
- All-columns row search and jump-to-page
- Undo for row deletions, with an Undo button on the toast
- SQL dump export
- Command palette and keyboard shortcut list
- Unit tests (24) and a jsdom smoke test that drives the whole app
- `npm run build:single` to produce one self-contained HTML file

### Fixed
- Opening an FTS5 table no longer dead-ends: the error is explained and shadow tables are offered

## 1.x

- Single-file release: viewer, editor, SQL tab, autosave, context menus, CSV import, resizable columns
