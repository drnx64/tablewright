import {
  SESSION_DATABASE_NAME, SESSION_DATABASE_VERSION, SESSION_RECORD_KEY, SESSION_STORE_NAME,
} from '../constants.js';

export function saveSessionAsync(session) {
  return runStoreRequestAsync('readwrite', (store) => store.put(session, SESSION_RECORD_KEY));
}

export function loadSessionAsync() {
  return runStoreRequestAsync('readonly', (store) => store.get(SESSION_RECORD_KEY));
}

export function deleteSessionAsync() {
  return runStoreRequestAsync('readwrite', (store) => store.delete(SESSION_RECORD_KEY));
}

function openSessionDatabaseAsync() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(SESSION_DATABASE_NAME, SESSION_DATABASE_VERSION);
    request.onupgradeneeded = () => request.result.createObjectStore(SESSION_STORE_NAME);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function runStoreRequestAsync(transactionMode, createRequest) {
  const sessionDatabase = await openSessionDatabaseAsync();
  return new Promise((resolve, reject) => {
    const transaction = sessionDatabase.transaction(SESSION_STORE_NAME, transactionMode);
    const request = createRequest(transaction.objectStore(SESSION_STORE_NAME));
    transaction.oncomplete = () => finishTransaction(sessionDatabase, () => resolve(request.result));
    transaction.onerror = () => finishTransaction(sessionDatabase, () => reject(transaction.error));
    transaction.onabort = transaction.onerror;
  });
}

function finishTransaction(sessionDatabase, settlePromise) {
  sessionDatabase.close();
  settlePromise();
}
