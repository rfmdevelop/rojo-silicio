import { dateKey } from './dates.js';

/**
 * Document number `PREFIJO-AAAAMMDD-NNN` (COT for quotes, ORD for orders). `NNN` is the day's sequence, from 001.
 * @param {string} prefix
 * @param {Date} date
 * @param {number} sequence
 */
export function documentNumber(prefix, date, sequence) {
  return `${prefix}-${dateKey(date)}-${String(sequence).padStart(3, '0')}`;
}

/**
 * Next number of the day, given the highest sequence already used that day (0 if none).
 * @param {string} prefix
 * @param {Date} date
 * @param {number} lastSequence
 */
export const nextDocumentNumber = (prefix, date, lastSequence) => documentNumber(prefix, date, lastSequence + 1);
