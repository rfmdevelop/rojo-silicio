/**
 * Calendar day as `AAAAMMDD` in local time. Used in ids and document numbers.
 * @param {Date} date
 */
export function dateKey(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
}

/**
 * Calendar day as `AAAA-MM-DD` in local time.
 * @param {Date} date
 */
export function isoDay(date) {
  const key = dateKey(date);
  return `${key.slice(0, 4)}-${key.slice(4, 6)}-${key.slice(6)}`;
}

/**
 * Date `days` calendar days after `date` (local time, month ends handled by `Date`).
 * @param {Date} date
 * @param {number} days
 */
export function addDays(date, days) {
  const next = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  next.setDate(next.getDate() + days);
  return next;
}
