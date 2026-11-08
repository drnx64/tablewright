import { SQL_ENGINE_SCRIPT_URL } from '../constants.js';

let enginePromise = null;

export function loadSqlEngineAsync() {
  enginePromise ??= requestEngineAsync().catch(forgetFailedRequest);
  return enginePromise;
}

function requestEngineAsync() {
  if (window.initSqlJs) return window.initSqlJs();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SQL_ENGINE_SCRIPT_URL;
    script.onload = () => window.initSqlJs().then(resolve, reject);
    script.onerror = () => reject(new Error('The SQLite engine could not be downloaded'));
    document.head.append(script);
  });
}

function forgetFailedRequest(error) {
  enginePromise = null;
  throw error;
}
