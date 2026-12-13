const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;' };

export function markdownText(value) {
  return value.replace(/[&<>]/g, (character) => ENTITIES[character]).replace(/[\\\x60*_[\]#!|~]/g, '\\$&');
}

export function markdownLine(value) {
  return markdownText(value).replace(/\r?\n/g, ' ');
}

export function markdownQuote(value) {
  return value.split(/\r?\n/).map((line) => '> ' + markdownText(line));
}
