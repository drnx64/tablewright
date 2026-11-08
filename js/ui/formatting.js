const BYTES_PER_KILOBYTE = 1024;
const BYTES_PER_MEGABYTE = BYTES_PER_KILOBYTE * 1024;
const ENGLISH_LOCALE = 'en-US';

export function formatByteSize(byteCount) {
  if (byteCount < BYTES_PER_KILOBYTE) return `${byteCount} B`;
  if (byteCount < BYTES_PER_MEGABYTE) return `${(byteCount / BYTES_PER_KILOBYTE).toFixed(1)} KB`;
  return `${(byteCount / BYTES_PER_MEGABYTE).toFixed(1)} MB`;
}

export function formatCount(count) {
  return Number(count).toLocaleString(ENGLISH_LOCALE);
}

export function formatClockTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(timestamp) {
  return new Date(timestamp).toLocaleString();
}

export function describeError(error) {
  return error?.message ?? String(error);
}
