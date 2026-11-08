import { openDatabaseFileAsync } from '../actions/databaseFiles.js';

export function wireDragAndDrop() {
  window.addEventListener('dragover', (event) => {
    event.preventDefault();
    document.body.classList.add('dragging');
  });
  window.addEventListener('dragleave', (event) => {
    if (!event.relatedTarget) document.body.classList.remove('dragging');
  });
  window.addEventListener('drop', handleDrop);
}

function handleDrop(event) {
  event.preventDefault();
  document.body.classList.remove('dragging');
  const droppedFile = event.dataTransfer?.files[0];
  if (droppedFile) openDatabaseFileAsync(droppedFile);
}
