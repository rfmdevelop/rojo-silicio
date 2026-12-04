import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { documentNumber, nextDocumentNumber } from '../../src/domain/document-number.js';
import { buildQuote, isExpired, pricesDiffer } from '../../src/domain/quote.js';
import { addDays, isoDay } from '../../src/domain/dates.js';

const day = new Date(2026, 11, 3, 14, 30);

describe('document-number', () => {
  it('pads the daily sequence to three digits and keeps growing after 999', () => {
    assert.equal(documentNumber('COT', day, 1), 'COT-20261203-001');
    assert.equal(documentNumber('ORD', day, 42), 'ORD-20261203-042');
    assert.equal(documentNumber('COT', day, 1000), 'COT-20261203-1000');
  });

  it('continues from the last sequence of the day', () => {
    assert.equal(nextDocumentNumber('COT', day, 0), 'COT-20261203-001');
    assert.equal(nextDocumentNumber('COT', day, 7), 'COT-20261203-008');
  });
});

describe('dates', () => {
  it('adds calendar days across month and year ends', () => {
    assert.equal(isoDay(addDays(new Date(2026, 11, 28), 7)), '2027-01-04');
    assert.equal(isoDay(addDays(new Date(2026, 11, 3, 23, 59), 7)), '2026-12-10');
  });
});

const items = [
  { productId: 'a', name: 'A', category: 'cpu', categoryName: 'Procesador', priceCents: 125000, discountPercent: 10, finalPriceCents: 112500 },
  { productId: 'b', name: 'B', category: 'ram', categoryName: 'Memoria RAM', priceCents: 50000, discountPercent: 0, finalPriceCents: 50000 },
];
const make = () => buildQuote({ quoteNumber: 'COT-20261203-001', now: day, validityDays: 7, buildId: null, buildName: 'Mi PC', items, estimatedPowerW: 165 });

describe('quote', () => {
  it('sums subtotal, product discounts and total in Bs, without shipping or codes', () => {
    const quote = make();
    assert.equal(quote.subtotal, 1750);
    assert.equal(quote.productDiscounts, 125);
    assert.equal(quote.total, 1625);
    assert.equal(quote.items[0].unitPrice, 1250);
    assert.equal(quote.items[0].finalPrice, 1125);
    assert.equal(quote.validUntil, '2026-12-10');
    assert.equal(quote.estimatedPowerW, 165);
    assert.equal('shipping' in quote, false);
  });

  it('is valid through the whole last day and expired the day after (7 days)', () => {
    const quote = make();
    assert.equal(isExpired(quote, new Date(2026, 11, 10, 23, 59)), false);
    assert.equal(isExpired(quote, new Date(2026, 11, 11, 0, 0)), true);
  });

  it('detects when today\'s prices differ or a product is gone, and keeps the quoted amounts', () => {
    const quote = make();
    const same = new Map([['a', 112500], ['b', 50000]]);
    assert.equal(pricesDiffer(quote, same), false);
    assert.equal(pricesDiffer(quote, new Map([['a', 100000], ['b', 50000]])), true);
    assert.equal(pricesDiffer(quote, new Map([['a', 112500]])), true);
    assert.equal(quote.total, 1625);
  });
});
