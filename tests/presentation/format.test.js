import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { formatBs, formatDate, formatWatts, formatMm } from '../../src/presentation/lib/format.js';

describe('formatBs', () => {
  it('formats cents with dot thousands and comma decimals', () => {
    assert.equal(formatBs(123450), 'Bs 1.234,50');
  });

  it('keeps the thousands separator for four-digit amounts', () => {
    assert.equal(formatBs(159000), 'Bs 1.590,00');
  });

  it('formats small and zero amounts with two decimals', () => {
    assert.equal(formatBs(5), 'Bs 0,05');
    assert.equal(formatBs(0), 'Bs 0,00');
  });

  it('formats large amounts', () => {
    assert.equal(formatBs(123456789), 'Bs 1.234.567,89');
  });

  it('prefixes negative amounts with a minus sign', () => {
    assert.equal(formatBs(-9400), '−Bs 94,00');
  });
});

describe('formatDate', () => {
  it('formats ISO calendar dates as dd/mm/yyyy without time zone shifts', () => {
    assert.equal(formatDate('2026-12-03'), '03/12/2026');
    assert.equal(formatDate('2026-01-01T00:00:00-04:00'), '01/01/2026');
  });

  it('formats Date objects using local fields', () => {
    assert.equal(formatDate(new Date(2026, 11, 3, 15, 30)), '03/12/2026');
  });
});

describe('units', () => {
  it('formats watts and millimeters', () => {
    assert.equal(formatWatts(285), '285 W');
    assert.equal(formatMm(336), '336 mm');
  });
});
