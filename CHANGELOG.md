# Changelog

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
