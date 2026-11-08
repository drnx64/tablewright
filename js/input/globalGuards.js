import { appState } from '../state/appState.js';
import { openCsvFilePicker } from '../actions/filePicker.js';
import { openDatabaseFileAsync } from '../actions/databaseFiles.js';
import { importCsvFileAsync } from '../actions/csvImport.js';
import { selectElement } from '../ui/dom.js';
import { showErrorToast } from '../ui/toast.js';

export function wireFileInputs() {
  selectElement('#databaseFileInput').addEventListener('change', (event) => handleChosenFile(event, openDatabaseFileAsync));
  selectElement('#csvFileInput').addEventListener('change', (event) => handleChosenFile(event, importCsvFileAsync));
}

export function wireGlobalGuards() {
  window.addEventListener('beforeunload', warnAboutUnsavedChanges);
  window.addEventListener('unhandledrejection', (event) => {
    event.preventDefault();
    showErrorToast('Something went wrong', event.reason, 'Reload the page if this keeps happening');
  });
  window.addEventListener('error', (event) => showErrorToast('Something went wrong', event.error ?? event.message, 'Reload the page if this keeps happening'));
}

function handleChosenFile(event, handleFile) {
  const chosenFile = event.target.files[0];
  event.target.value = '';
  if (chosenFile) handleFile(chosenFile);
}

function warnAboutUnsavedChanges(event) {
  if (!appState.hasUnsavedChanges) return;
  event.preventDefault();
  event.returnValue = '';
}
