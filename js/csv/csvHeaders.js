export function buildUniqueColumnNames(rawHeaders) {
  const usedNames = new Set();
  return rawHeaders.map((rawHeader, position) => {
    const baseName = rawHeader.trim() || `column_${position + 1}`;
    const uniqueName = findUnusedName(baseName, usedNames);
    usedNames.add(uniqueName.toLowerCase());
    return uniqueName;
  });
}

export function deriveTableNameFromFileName(fileName) {
  const withoutExtension = fileName.replace(/\.[^.]+$/, '');
  return withoutExtension.replace(/\W+/g, '_') || 'imported';
}

function findUnusedName(baseName, usedNames) {
  let candidate = baseName;
  let suffixNumber = 2;
  while (usedNames.has(candidate.toLowerCase())) {
    candidate = `${baseName}_${suffixNumber}`;
    suffixNumber += 1;
  }
  return candidate;
}
