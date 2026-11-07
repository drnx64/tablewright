const IDENTIFIER_QUOTE = '"';
const STRING_QUOTE = "'";
const HEX_DIGITS_PER_BYTE = 2;

export const LIKE_ESCAPE_CLAUSE = "ESCAPE '\\'";

export function quoteIdentifier(identifier) {
  const escapedIdentifier = String(identifier).replaceAll(IDENTIFIER_QUOTE, IDENTIFIER_QUOTE + IDENTIFIER_QUOTE);
  return IDENTIFIER_QUOTE + escapedIdentifier + IDENTIFIER_QUOTE;
}

export function escapeLikePattern(text) {
  return text.replace(/[\\%_]/g, '\\$&');
}

export function toContainsPattern(text) {
  return `%${escapeLikePattern(text)}%`;
}

export function bytesToHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(HEX_DIGITS_PER_BYTE, '0')).join('');
}

export function formatBytesPreview(bytes, maximumBytes) {
  const previewBytes = bytes.slice(0, maximumBytes);
  const spacedHex = Array.from(previewBytes, (byte) => byte.toString(16).padStart(HEX_DIGITS_PER_BYTE, '0')).join(' ');
  return bytes.length > maximumBytes ? `${spacedHex} …` : spacedHex;
}

export function toSqlLiteral(value) {
  if (value === null) return 'NULL';
  if (typeof value === 'number') return String(value);
  if (value instanceof Uint8Array) return `X${STRING_QUOTE}${bytesToHex(value)}${STRING_QUOTE}`;
  return STRING_QUOTE + String(value).replaceAll(STRING_QUOTE, STRING_QUOTE + STRING_QUOTE) + STRING_QUOTE;
}

export function toPlainValue(value) {
  return value instanceof Uint8Array ? bytesToHex(value) : value;
}
