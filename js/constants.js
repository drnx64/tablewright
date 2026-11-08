export const APP_VERSION = '2.1.0';
export const DISCORD_PROFILE_URL = 'https://discord.com/users/929998586375180288';

export const SQL_ENGINE_BASE_URL = 'https://cdn.jsdelivr.net/npm/sql.js@1.10.3/dist/';
export const SQL_ENGINE_SCRIPT_URL = `${SQL_ENGINE_BASE_URL}sql-asm.js`;

export const SQL_TAB_ID = 'sql';
export const ROW_ID_ALIAS = '__row_id';

export const VIEW_MODES = Object.freeze({ DATA: 'data', STRUCTURE: 'structure' });
export const FILTER_OPERATORS = Object.freeze({ CONTAINS: 'contains', EQUALS: 'equals', IS_NULL: 'isNull' });
export const SORT_DIRECTIONS = Object.freeze({ ASCENDING: 'ascending', DESCENDING: 'descending' });
export const TOAST_KINDS = Object.freeze({ INFO: 'info', SUCCESS: 'success', WARNING: 'warn', ERROR: 'error' });

export const PAGE_SIZE_OPTIONS = Object.freeze([50, 100, 250, 500]);
export const DEFAULT_PAGE_SIZE = 100;

export const DEFAULT_COLUMN_WIDTH_PX = 192;
export const MIN_COLUMN_WIDTH_PX = 64;
export const MAX_COLUMN_WIDTH_PX = 800;
export const ROW_ID_COLUMN_WIDTH_PX = 80;
export const COLUMN_RESIZE_KEY_STEP_PX = 16;

export const FILTER_DEBOUNCE_MS = 250;
export const AUTOSAVE_DELAY_MS = 1500;
export const AUTOSAVE_MAX_BYTES = 64 * 1024 * 1024;
export const TOAST_DURATION_MS = 4000;
export const ACTION_TOAST_DURATION_MS = 8000;
export const ERROR_TOAST_DURATION_MS = 7000;

export const RESULT_ROW_DISPLAY_LIMIT = 500;
export const SQL_HISTORY_LIMIT = 30;
export const UNDO_STACK_LIMIT = 100;
export const LONG_TEXT_THRESHOLD = 60;
export const HEX_PREVIEW_BYTES = 256;
export const DETAIL_HEX_PREVIEW_BYTES = 512;
export const PALETTE_RESULT_LIMIT = 12;
export const DEFAULT_QUERY_ROW_LIMIT = 100;
export const SEARCH_RESULT_ROW_LIMIT = 500;

export const NARROW_SCREEN_MAX_WIDTH_PX = 767;
export const COARSE_POINTER_QUERY = '(pointer: coarse)';
export const LONG_PRESS_DELAY_MS = 500;
export const LONG_PRESS_MOVE_TOLERANCE_PX = 10;
export const SUPPRESS_CLICK_AFTER_LONG_PRESS_MS = 400;
export const SIDEBAR_COLLAPSE_MAX_WIDTH_PX = 1000;

export const STORAGE_KEYS = Object.freeze({
  THEME: 'tw-theme',
  COMPACT_ROWS: 'tw-compact',
  AUTOSAVE: 'tw-autosave',
  SQL_HISTORY: 'tw-history',
  SAVED_QUERIES: 'tw-saved-queries',
});

export const SESSION_DATABASE_NAME = 'tablewright';
export const SESSION_DATABASE_VERSION = 1;
export const SESSION_STORE_NAME = 'kv';
export const SESSION_RECORD_KEY = 'session';

export const STARTER_SQL = [
  'CREATE TABLE notes (',
  '  id INTEGER PRIMARY KEY,',
  '  title TEXT NOT NULL,',
  '  body TEXT',
  ');',
  "INSERT INTO notes (title, body) VALUES ('First note', 'Edit me in the table view');",
].join('\n');
export const DEFAULT_SQL = 'SELECT name, type FROM sqlite_master;';
