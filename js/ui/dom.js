export function createElement(tagName, attributes = {}, ...children) {
  const element = document.createElement(tagName);
  Object.entries(attributes).forEach(([name, value]) => applyAttribute(element, name, value));
  element.append(...children.flat().filter(isRenderableChild));
  return element;
}

export function selectElement(selector) {
  return document.querySelector(selector);
}

function applyAttribute(element, name, value) {
  if (value === null || value === undefined || value === false) return;
  if (name.startsWith('on')) element.addEventListener(name.slice(2), value);
  else if (name === 'class') element.className = value;
  else element.setAttribute(name, value === true ? '' : value);
}

function isRenderableChild(child) {
  return child !== null && child !== undefined && child !== false;
}
