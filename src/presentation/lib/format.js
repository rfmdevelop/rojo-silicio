const BS_NUMBER = new Intl.NumberFormat('es-BO', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
  // Spanish locales skip the thousands separator below 10 000 by default.
  useGrouping: 'always',
});

/**
 * Formats an amount in cents as `Bs 1.234,50` (REQUERIMIENTOS §4.1).
 * @param {number} cents
 * @returns {string}
 */
export function formatBs(cents) {
  const sign = cents < 0 ? '−' : '';
  return `${sign}Bs ${BS_NUMBER.format(Math.abs(cents) / 100)}`;
}

/**
 * Formats a date as `dd/mm/aaaa`. ISO date strings are read as calendar dates, without time zone shifts.
 * @param {Date | string} value
 * @returns {string}
 */
export function formatDate(value) {
  let year;
  let month;
  let day;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value)) {
    [year, month, day] = value.slice(0, 10).split('-');
  } else {
    const date = value instanceof Date ? value : new Date(value);
    year = String(date.getFullYear());
    month = String(date.getMonth() + 1).padStart(2, '0');
    day = String(date.getDate()).padStart(2, '0');
  }
  return `${day}/${month}/${year}`;
}

/** @param {number} watts */
export function formatWatts(watts) {
  return `${watts} W`;
}

/** @param {number} mm */
export function formatMm(mm) {
  return `${mm} mm`;
}
