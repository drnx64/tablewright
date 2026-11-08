import { selectElement } from '../ui/dom.js';

export function openDatabaseFilePicker() {
  selectElement('#databaseFileInput').click();
}

export function openCsvFilePicker() {
  selectElement('#csvFileInput').click();
}
