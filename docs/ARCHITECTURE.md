# Architecture

Tablewright is plain ES modules loaded straight from `index.html`. Nothing is compiled.

## Layers

| Folder | Responsibility | Touches the DOM |
| --- | --- | --- |
| `js/sql` | Query builders, schema readers, dump, search, statistics | No |
| `js/csv` | CSV parsing, writing and header naming | No |
| `js/state` | The single `appState` object, tabs, render bus, change tracking | No |
| `js/storage` | `localStorage` preferences and the IndexedDB session store | No |
| `js/actions` | Things a user can do: open, edit, import, export, undo | Dialogs and toasts only |
| `js/ui` | Reusable building blocks: elements, icons, modal, menus, toasts | Yes |
| `js/views` | Screens and panels built from the blocks above | Yes |
| `js/input` | Keyboard, drag and drop, responsive behaviour, global guards | Yes |

Dependencies point down the table: `views` use `actions`, `actions` use `state` and `sql`, and `sql` uses nothing else. The `sql` and `csv` layers take the database as an argument, so they are tested in Node against the real sql.js build.

## Rendering

Views never call each other to redraw. They call `requestRender(scope)` on the render bus, and `main.js` registers one renderer per scope (`chrome`, `sidebar`, `tabs`, `panel`). Table edits patch the affected row in place, so focus and scroll position survive a commit.

## Safety rules

- User values always travel as bound parameters. Identifiers go through `quoteIdentifier`.
- Every failure becomes a readable toast or error block that says what failed and what to do next.
- Only the current page of rows is ever in the DOM.

## Conventions

- Names say what things are: no abbreviations, booleans start with `is`, `has` or `can`, async functions end in `Async`.
- Functions are small, return early, and keep nesting shallow.
- Constants live in `js/constants.js`. Comments explain why, never what.
- Files stay near 300 lines or fewer.
