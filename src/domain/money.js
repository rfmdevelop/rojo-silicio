/** All money is handled as integer cents to avoid floating point errors (ARQUITECTURA D-03). */

/**
 * Converts an amount in Bs (as stored in the JSON files) to integer cents.
 * @param {number} bs
 * @returns {number}
 */
export function toCents(bs) {
  return Math.round(bs * 100);
}

/**
 * Percentage of an amount, rounded to the nearest cent.
 * @param {number} cents
 * @param {number} percent
 * @returns {number}
 */
export function percentOf(cents, percent) {
  return Math.round((cents * percent) / 100);
}

/**
 * Sum of amounts in cents.
 * @param {...number} amounts
 * @returns {number}
 */
export function sumCents(...amounts) {
  return amounts.reduce((total, amount) => total + amount, 0);
}

/**
 * A total can never be negative (REQUERIMIENTOS §4.2.5).
 * @param {number} cents
 * @returns {number}
 */
export function nonNegative(cents) {
  return Math.max(0, cents);
}
