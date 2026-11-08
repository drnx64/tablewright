# Tablewright

A client-side SQLite database viewer and editor. Open a `.db` or `.sqlite` file, browse and edit rows, run SQL, search every table, and download the result. Everything runs in your browser, with no backend and no uploads.

## Features

**Open and save**
- Open with the file picker, `Ctrl/Cmd+O`, or by dropping a file anywhere in the window
- Create a new empty database
- Download the edited database with `Ctrl/Cmd+S`, or export a full SQL dump
- Autosave snapshots into your browser's IndexedDB and offers to restore them next time
- Unsaved-changes indicator and a leave-page guard

**Browse**
- Sidebar with tables and views, row counts and a live filter
- Multiple table tabs that each remember page, sort, filters, search, hidden columns and column widths
- Click a header to sort, with per-column filters (contains, equals, is null) and an all-columns search box
- Drag column borders to resize, double-click to reset, or use the arrow keys on a focused handle
- Show or hide columns, compact row density, jump to any page
- Distinct rendering for NULL, empty strings, numbers, long text, JSON and BLOBs

**Edit**
- Inline cell editing with Enter, Esc and Tab, plus Set NULL
- Add, duplicate and delete rows
- Undo for cell edits and row deletions with `Ctrl/Cmd+Z`, and an Undo button on the delete toast
- Row details panel with Copy as JSON and Copy as INSERT
- Views, virtual tables and WITHOUT ROWID tables open read-only, with a visible badge

**Right-click menus**
- Cells, column headers, sidebar tables and tabs each have a context menu (also `Shift+F10`)
- Foreign key cells offer Go to referenced row
- Sidebar menu: open, structure, query, copy, export, rename, duplicate, empty, drop

**Query and analyse**
- SQL tab with `Ctrl/Cmd+Enter`, multiple statements, timing, verbatim errors, history, saved queries and an Explain button
- Sortable result grids and CSV export of any result set
- Column statistics: rows, NULLs, distinct values, minimum, maximum and average
- Database information with an integrity check
- Find in database (`Ctrl/Cmd+Shift+F`) counts matching rows in every table
- Structure view with the `CREATE` statement, columns, indexes and foreign keys

**Import and export**
- Import a CSV as a new table, export a table as CSV or JSON, export everything as SQL

**Phones, tablets and desktops**
- Touch screens get 40 px controls and 44 px rows, 16 px inputs so iOS does not zoom, and no sticky hover states
- Under 1000 px the sidebar is a drawer with a backdrop that closes when you pick a table
- Under 768 px toolbars scroll sideways with icon-only buttons, panels and menus become bottom sheets, and row details open from a Details button
- Long-press opens the same context menus as right-click, and tapping a selected cell a second time edits it
- Dynamic viewport height, notch and keyboard-aware layout, a short-screen layout for landscape phones
- Wide desktops get a wider sidebar and details panel

**Interface**
- Command palette (`Ctrl/Cmd+K`), keyboard shortcut list (`Ctrl/Cmd+/`)
- Light and dark themes following the system, Inter typeface in four weights
- Banner on screens narrower than 768 px suggesting landscape or a larger screen

## Run it

The source is plain ES modules, so there is no build step. Serve the folder over HTTP:

```bash
git clone https://github.com/drnx64/tablewright.git
cd tablewright
python3 -m http.server 8000
```

Then open `http://localhost:8000` and drop in a database file.

### Single-file build

```bash
npm install
npm run build:single
```

This writes `dist/tablewright.html`, one self-contained page with the CSS and JavaScript inlined. It is the file to host anywhere that serves one HTML document.

### GitHub Pages

Push to `main`, then choose Settings, Pages, Deploy from a branch, `main` and `/ (root)`. The site appears at `https://<your-username>.github.io/tablewright/`.

## Develop

```bash
npm install
npm test            # unit tests for the SQL and CSV layers (real sql.js)
npm run test:smoke  # drives the whole app in jsdom: open, edit, menus, dialogs, SQL
```

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the module layout and conventions.

## Limitations

- Edits live in memory until you download the database. Autosave keeps a snapshot in your browser, skipped above 64 MB, but only a download gives you a file.
- FTS5 and other virtual tables cannot be read, because the bundled sql.js build has no fts5 module. Tablewright shows the error and links to the table's regular shadow tables.
- Add row cannot insert an empty string. Leave a field empty to use the column default, then edit the cell.
- Undo covers cell edits and row deletions only.
- Large files are limited by browser memory, and the asm.js engine is slower than WebAssembly.

## Contributing

Issues and pull requests are welcome. Run `npm test` and `npm run test:smoke` before opening one, and keep changes small and named clearly. See the architecture notes for the conventions.

## License

MIT. See [LICENSE](LICENSE).

## Contact

Best, [@drnx64](https://discord.com/users/929998586375180288) on Discord.
