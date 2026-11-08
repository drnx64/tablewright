export function createDebouncedFunction(functionToDelay, delayMs) {
  let pendingTimerId = null;
  return (...callArguments) => {
    clearTimeout(pendingTimerId);
    pendingTimerId = setTimeout(() => functionToDelay(...callArguments), delayMs);
  };
}
