import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { JSDOM, VirtualConsole } from 'jsdom';
import 'fake-indexeddb/auto';

const require = createRequire(import.meta.url);
const initSqlJs = require('sql.js/dist/sql-asm.js');
const problems = [];

await runSmokeTest();

async function runSmokeTest() {
  const sampleBytes = await createSampleDatabaseBytesAsync();
  await checkTouchLayoutAsync(sampleBytes);
  const window = await createAppWindowAsync();
  await openSampleFileAsync(window, sampleBytes);
  await checkTableBrowsingAsync(window);
  await checkEditingAsync(window);
  await checkContextMenuAsync(window);
  await checkSqlTabAsync(window);
  await checkDialogsAsync(window);
  await checkVirtualTableAsync(window);
  await checkRowActionsAsync(window);
  await checkObjectActionsAsync(window);
  assert.deepEqual(problems, [], `Browser problems: ${problems.join(' | ')}`);
  console.log('Smoke test passed');
}

async function createSampleDatabaseBytesAsync() {
  const SQL = await initSqlJs();
  const database = new SQL.Database();
  database.exec(`
    CREATE TABLE authors (id INTEGER PRIMARY KEY, name TEXT NOT NULL);
    CREATE TABLE books (id INTEGER PRIMARY KEY, title TEXT, author_id INTEGER REFERENCES authors(id), price REAL, note TEXT);
    CREATE VIEW book_titles AS SELECT title FROM books;
    INSERT INTO authors (name) VALUES ('Ada'), ('Grace');
    INSERT INTO books (title, author_id, price, note) VALUES ('Notes', 1, 9.5, NULL), ('Compilers', 2, 30, ''), ('Zed', 1, 3, 'x');
    CREATE TABLE docs_content (id INTEGER PRIMARY KEY, c0);
    PRAGMA writable_schema = ON;
    INSERT INTO sqlite_master (type, name, tbl_name, rootpage, sql) VALUES ('table', 'docs', 'docs', 0, 'CREATE VIRTUAL TABLE docs USING fts5(body)');
    PRAGMA writable_schema = OFF;
  `);
  const bytes = database.export();
  database.close();
  return bytes;
}

async function createAppWindowAsync(activeQueries = []) {
  const virtualConsole = new VirtualConsole();
  virtualConsole.on('jsdomError', (error) => problems.push(`jsdomError: ${error.message}`));
  virtualConsole.on('error', (message) => problems.push(`console.error: ${message}`));
  const rawHtml = await readFile('index.html', 'utf8');
  const html = rawHtml.replace(/<link[^>]*>/g, '').replace(/<script[^>]*><\/script>/g, '');
  const dom = new JSDOM(html, { runScripts: 'outside-only', pretendToBeVisual: true, url: 'http://localhost/', virtualConsole });
  installBrowserStubs(dom.window, activeQueries);
  const bundle = await build({ entryPoints: ['js/main.js'], bundle: true, format: 'iife', write: false });
  dom.window.eval(bundle.outputFiles[0].text);
  await settleAsync();
  return dom.window;
}

function installBrowserStubs(window, activeQueries) {
  window.initSqlJs = initSqlJs;
  window.indexedDB = globalThis.indexedDB;
  const matches = (query) => activeQueries.some((activeQuery) => query.includes(activeQuery));
  window.matchMedia = (query) => ({ matches: matches(query), media: query, addEventListener() {}, removeEventListener() {} });
  window.HTMLDialogElement.prototype.showModal = function showModal() { this.setAttribute('open', ''); };
  window.HTMLDialogElement.prototype.close = function close() { this.removeAttribute('open'); this.dispatchEvent(new window.Event('close')); };
  window.URL.createObjectURL = () => 'blob:stub';
  window.URL.revokeObjectURL = () => {};
  window.HTMLElement.prototype.scrollIntoView = () => {};
  Object.defineProperty(window.navigator, 'clipboard', { value: { writeText: async () => {} } });
}

async function openSampleFileAsync(window, bytes) {
  const input = window.document.querySelector('#databaseFileInput');
  const file = { name: 'sample.db', size: bytes.length, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) };
  Object.defineProperty(input, 'files', { value: [file] });
  input.dispatchEvent(new window.Event('change'));
  await settleAsync();
}

async function checkTableBrowsingAsync(window) {
  const doc = window.document;
  const itemNames = [...doc.querySelectorAll('.sidebar-item .item-name')].map((element) => element.textContent);
  assert.deepEqual(itemNames, ['authors', 'books', 'docs', 'docs_content', 'book_titles']);
  assert.equal(doc.querySelectorAll('.tab').length, 2, 'SQL tab plus first table tab');
  assert.equal(doc.querySelectorAll('.data-grid tbody tr').length, 2, 'authors rows');
  doc.querySelectorAll('.sidebar-item')[1].click();
  await settleAsync();
  assert.equal(doc.querySelectorAll('.data-grid tbody tr').length, 3, 'books rows');
  assert.equal(doc.querySelector('.data-grid tbody .chip').textContent, 'NULL', 'NULL chip is rendered');
  assert.equal(doc.querySelectorAll('.data-grid tbody .chip.empty').length, 1, 'empty string chip is rendered');
  doc.querySelector('.sort-button[data-column-index="1"]').click();
  await settleAsync();
  const sortedTitles = [...doc.querySelectorAll('.data-grid tbody tr td:nth-child(3)')].map((cell) => cell.textContent);
  assert.deepEqual(sortedTitles, ['Compilers', 'Notes', 'Zed']);
  typeInto(window, doc.querySelector('.search-input'), 'zed');
  await settleAsync(400);
  assert.equal(doc.querySelectorAll('.data-grid tbody tr').length, 1, 'search narrows the rows');
  typeInto(window, doc.querySelector('.search-input'), '');
  await settleAsync(400);
  const handle = doc.querySelector('.resize-handle');
  handle.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  assert.equal(doc.querySelector('col[data-column-index="0"]').style.width, '208px', 'keyboard resize grows the column');
}

async function checkEditingAsync(window) {
  const doc = window.document;
  const priceCell = [...doc.querySelectorAll('.data-grid tbody tr')][0].querySelector('td[data-column-index="3"]');
  priceCell.dispatchEvent(new window.MouseEvent('dblclick', { bubbles: true }));
  const input = priceCell.querySelector('input');
  assert.ok(input, 'cell editor opens');
  input.value = '12.5';
  input.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  await settleAsync();
  assert.equal(doc.querySelectorAll('.data-grid tbody tr')[0].querySelector('td[data-column-index="3"]').textContent.trim(), '12.5');
  assert.equal(doc.querySelector('#unsavedIndicator').hidden, false, 'unsaved indicator shows after an edit');
  await settleAsync(1800);
  assert.ok(doc.querySelector('#statusText').textContent.includes('autosaved'), 'autosave ran');
}

async function checkContextMenuAsync(window) {
  const doc = window.document;
  const cell = doc.querySelector('.data-grid tbody tr td[data-column-index="2"]');
  cell.dispatchEvent(new window.MouseEvent('contextmenu', { bubbles: true, clientX: 40, clientY: 40 }));
  const labels = [...doc.querySelectorAll('.context-menu button')].map((button) => button.textContent.trim());
  assert.ok(labels.includes('Go to authors row'), `foreign key navigation offered: ${labels}`);
  doc.querySelector('.context-menu button:not(:disabled)').focus();
  [...doc.querySelectorAll('.context-menu button')].find((button) => button.textContent.includes('Column statistics')).click();
  assert.ok(doc.querySelector('dialog[open] .structure-table'), 'statistics dialog opens');
  doc.querySelector('dialog[open] .button').click();
}

async function checkSqlTabAsync(window) {
  const doc = window.document;
  doc.querySelector('.tab-button').click();
  await settleAsync();
  typeInto(window, doc.querySelector('.sql-editor'), 'SELECT title, price FROM books ORDER BY price');
  [...doc.querySelectorAll('.sql-view .button')].find((button) => button.textContent.includes('Run query')).click();
  await settleAsync();
  assert.equal(doc.querySelectorAll('.sql-results .data-grid tbody tr').length, 3, 'query results render');
  typeInto(window, doc.querySelector('.sql-editor'), 'SELEC nonsense');
  [...doc.querySelectorAll('.sql-view .button')].find((button) => button.textContent.includes('Run query')).click();
  await settleAsync();
  assert.ok(doc.querySelector('.sql-results .error-block'), 'broken query shows an error block');
  assert.ok(doc.querySelectorAll('.history-item').length >= 2, 'history records queries');
}

async function checkDialogsAsync(window) {
  const doc = window.document;
  doc.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
  window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
  assert.ok(doc.querySelector('dialog[open] .result-item'), 'command palette opens');
  doc.querySelector('dialog[open]').close();
  doc.querySelector('#databaseInfoButton').click();
  assert.ok(doc.querySelector('dialog[open] .structure-table'), 'database info opens');
  doc.querySelector('dialog[open]').close();
  window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'f', ctrlKey: true, shiftKey: true }));
  const searchInput = doc.querySelector('dialog[open] input');
  searchInput.value = 'Compilers';
  searchInput.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  assert.ok(doc.querySelector('dialog[open] .result-item'), 'find in database lists matches');
  doc.querySelector('dialog[open]').close();
}

async function checkVirtualTableAsync(window) {
  const doc = window.document;
  const virtualItem = [...doc.querySelectorAll('.sidebar-item')].find((item) => item.textContent.includes('docs') && item.textContent.includes('virtual'));
  virtualItem.click();
  await settleAsync();
  assert.ok(doc.querySelector('.error-block').textContent.includes('no such module'), 'fts5 error is shown');
  assert.ok(doc.querySelector('.structure-view .button-row .button'), 'shadow table shortcuts are offered');
}

function typeInto(window, element, text) {
  element.value = text;
  element.dispatchEvent(new window.Event('input', { bubbles: true }));
}

function settleAsync(delayMs = 50) {
  return new Promise((resolve) => setTimeout(resolve, delayMs));
}

function clickButtonByText(window, scope, text) {
  const button = [...scope.querySelectorAll('button')].find((candidate) => candidate.textContent.trim() === text && !candidate.disabled);
  assert.ok(button, `button "${text}" exists`);
  button.click();
}

async function openTableAsync(window, tableName) {
  const item = [...window.document.querySelectorAll('.sidebar-item')].find((candidate) => candidate.querySelector('.item-name').textContent === tableName);
  item.click();
  await settleAsync();
}

async function checkRowActionsAsync(window) {
  const doc = window.document;
  await openTableAsync(window, 'books');
  const rowCount = () => doc.querySelectorAll('.data-grid tbody tr').length;
  assert.equal(rowCount(), 3);
  doc.querySelector('.data-grid tbody tr td[data-column-index="1"]').click();
  clickButtonByText(window, doc.querySelector('.toolbar'), 'Delete row');
  clickButtonByText(window, doc.querySelector('dialog[open]'), 'Delete row');
  await settleAsync();
  assert.equal(rowCount(), 2, 'row deleted');
  clickButtonByText(window, doc.querySelector('#toasts'), 'Undo');
  await settleAsync();
  assert.equal(rowCount(), 3, 'undo restores the deleted row');
  clickButtonByText(window, doc.querySelector('.toolbar'), 'Add row');
  doc.querySelector('dialog[open] #newRowField1').value = 'Fresh';
  clickButtonByText(window, doc.querySelector('dialog[open]'), 'Add row');
  await settleAsync();
  assert.equal(rowCount(), 4, 'row added');
  doc.querySelector('.data-grid tbody tr:last-child td[data-column-index="1"]').click();
  clickButtonByText(window, doc.querySelector('.toolbar'), 'Duplicate row');
  await settleAsync();
  assert.equal(rowCount(), 5, 'row duplicated');
  const hideCheckbox = doc.querySelector('.popover-panel input[type="checkbox"]');
  hideCheckbox.checked = false;
  hideCheckbox.dispatchEvent(new window.Event('change', { bubbles: true }));
  assert.ok(doc.querySelector('#dataGrid style').textContent.includes('display:none'), 'hidden column rule is written');
  doc.querySelector('.page-input').value = '1';
  doc.querySelector('.page-input').dispatchEvent(new window.Event('change', { bubbles: true }));
  await settleAsync();
  assert.equal(rowCount(), 5, 'page jump keeps the single page');
}

async function checkObjectActionsAsync(window) {
  const doc = window.document;
  const csvInput = doc.querySelector('#csvFileInput');
  const csvFile = { name: 'people list.csv', text: async () => 'name,age\r\n"Lovelace, Ada",36\r\nGrace,45\r\n' };
  Object.defineProperty(csvInput, 'files', { value: [csvFile] });
  csvInput.dispatchEvent(new window.Event('change'));
  await settleAsync();
  clickButtonByText(window, doc.querySelector('dialog[open]'), 'Import CSV');
  await settleAsync();
  assert.equal(doc.querySelectorAll('.data-grid tbody tr').length, 2, 'CSV rows imported');

  const sidebarItem = () => [...doc.querySelectorAll('.sidebar-item')].find((item) => item.querySelector('.item-name').textContent === 'people_list');
  sidebarItem().dispatchEvent(new window.MouseEvent('contextmenu', { bubbles: true, clientX: 10, clientY: 10 }));
  clickButtonByText(window, doc.querySelector('.context-menu'), 'Rename');
  doc.querySelector('dialog[open] input').value = 'people';
  clickButtonByText(window, doc.querySelector('dialog[open]'), 'Rename');
  await settleAsync();
  assert.ok([...doc.querySelectorAll('.sidebar-item .item-name')].some((name) => name.textContent === 'people'), 'table renamed');

  const renamedItem = [...doc.querySelectorAll('.sidebar-item')].find((item) => item.querySelector('.item-name').textContent === 'people');
  renamedItem.dispatchEvent(new window.MouseEvent('contextmenu', { bubbles: true, clientX: 10, clientY: 10 }));
  clickButtonByText(window, doc.querySelector('.context-menu'), 'Drop table');
  clickButtonByText(window, doc.querySelector('dialog[open]'), 'Drop table');
  await settleAsync();
  assert.ok(![...doc.querySelectorAll('.sidebar-item .item-name')].some((name) => name.textContent === 'people'), 'table dropped');

  doc.querySelector('#themeButton').click();
  assert.ok(['dark', 'light'].includes(doc.documentElement.dataset.theme), 'theme toggles');
  assert.equal(doc.querySelector('#signature a').href, 'https://discord.com/users/929998586375180288', 'footer links to Discord');
}

async function checkTouchLayoutAsync(sampleBytes) {
  const window = await createAppWindowAsync(['max-width:1000px', 'max-width:767px', 'pointer: coarse']);
  const doc = window.document;
  assert.equal(doc.querySelector('#narrowWarning').hidden, false, 'narrow warning shows on a phone');
  assert.ok(doc.querySelector('#appLayout').classList.contains('collapsed'), 'sidebar starts as a closed drawer');
  await openSampleFileAsync(window, sampleBytes);
  assert.ok(doc.querySelector('#appLayout').classList.contains('collapsed'), 'drawer stays closed after opening a file');

  doc.querySelector('#sidebarToggle').click();
  assert.ok(!doc.querySelector('#appLayout').classList.contains('collapsed'), 'toggle opens the drawer');
  doc.querySelector('#sidebarBackdrop').click();
  assert.ok(doc.querySelector('#appLayout').classList.contains('collapsed'), 'backdrop closes the drawer');
  doc.querySelector('#sidebarToggle').click();
  doc.querySelectorAll('.sidebar-item')[1].click();
  await settleAsync();
  assert.ok(doc.querySelector('#appLayout').classList.contains('collapsed'), 'choosing a table closes the drawer');

  const detailsButton = [...doc.querySelectorAll('.panel-column > .toolbar button')].find((button) => button.title === 'Details');
  assert.ok(detailsButton && detailsButton.disabled, 'Details button waits for a selection');
  const priceCell = doc.querySelector('.data-grid tbody tr td[data-column-index="3"]');
  priceCell.click();
  assert.ok(doc.querySelector('.row-details').hidden, 'a first tap selects without covering the grid');
  assert.equal(detailsButton.disabled, false, 'selection enables Details');
  detailsButton.click();
  assert.equal(doc.querySelector('.row-details').hidden, false, 'Details opens the sheet');
  assert.ok(doc.querySelector('.panel-column > .toolbar .button-label'), 'toolbar labels exist so CSS can hide them');
  priceCell.click();
  assert.ok(priceCell.querySelector('input'), 'a second tap on the same cell starts editing');
  priceCell.querySelector('input').dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

  await checkLongPressAsync(window, doc.querySelector('.data-grid tbody tr td[data-column-index="1"]'));
}

async function checkLongPressAsync(window, cell) {
  const doc = window.document;
  let menuRequests = 0;
  cell.addEventListener('contextmenu', () => { menuRequests += 1; });
  const touchStart = new window.Event('touchstart', { bubbles: true });
  Object.defineProperty(touchStart, 'touches', { value: [{ clientX: 30, clientY: 30 }] });
  cell.dispatchEvent(touchStart);
  await settleAsync(650);
  assert.equal(menuRequests, 1, 'a long press opens one context menu');
  assert.ok(doc.querySelector('.context-menu'), 'the menu is visible after a long press');
  window.document.body.dispatchEvent(new window.Event('pointerdown', { bubbles: true }));
  assert.equal(doc.querySelector('.context-menu'), null, 'tapping elsewhere closes the menu');

  menuRequests = 0;
  const nativeStart = new window.Event('touchstart', { bubbles: true });
  Object.defineProperty(nativeStart, 'touches', { value: [{ clientX: 30, clientY: 30 }] });
  cell.dispatchEvent(nativeStart);
  cell.dispatchEvent(new window.MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 30, clientY: 30 }));
  await settleAsync(650);
  assert.equal(menuRequests, 1, 'browsers that send their own contextmenu do not get a second one');
  window.document.body.dispatchEvent(new window.Event('pointerdown', { bubbles: true }));
}
