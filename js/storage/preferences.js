export function readPreference(storageKey, fallbackValue) {
  try {
    const storedText = localStorage.getItem(storageKey);
    return storedText === null ? fallbackValue : JSON.parse(storedText);
  } catch {
    // Blocked storage or corrupt JSON: the default keeps the app usable.
    return fallbackValue;
  }
}

export function writePreference(storageKey, value) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(value));
  } catch {
    // Blocked storage: the preference only lasts until the page closes.
  }
}
