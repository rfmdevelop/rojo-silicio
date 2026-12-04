/** Markup already escaped (or trusted); `html` never escapes it twice. */
export class SafeHtml {
  /** @param {string} value */
  constructor(value) {
    this.value = value;
  }

  toString() {
    return this.value;
  }
}

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** @param {unknown} value */
export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ESCAPES[char]);
}

/**
 * Marks a string as trusted markup. Never use it with data from JSON or from the user.
 * @param {string} value
 */
export function raw(value) {
  return new SafeHtml(String(value));
}

/** @param {unknown} value */
function toMarkup(value) {
  if (value instanceof SafeHtml) return value.value;
  if (Array.isArray(value)) return value.map(toMarkup).join('');
  if (value === null || value === undefined || value === false) return '';
  return escapeHtml(value);
}

/**
 * Tagged template that escapes every interpolated value (XSS-safe, ARQUITECTURA D-05).
 * Nested `html` results and arrays of them are inserted as-is.
 * @param {TemplateStringsArray} strings
 * @param {...unknown} values
 * @returns {SafeHtml}
 */
export function html(strings, ...values) {
  let out = strings[0];
  values.forEach((value, index) => {
    out += toMarkup(value) + strings[index + 1];
  });
  return new SafeHtml(out);
}
