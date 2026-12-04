import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { toCents, percentOf, sumCents, nonNegative } from '../../src/domain/money.js';
import { discountedPriceCents, productPrices } from '../../src/domain/pricing.js';
import { effectiveStock, stockStatus } from '../../src/domain/stock.js';

describe('money', () => {
  it('converts Bs to cents without floating point drift', () => {
    assert.equal(toCents(0.1 + 0.2), 30);
    assert.equal(toCents(1234.5), 123450);
    assert.equal(toCents(19.99), 1999);
  });

  it('computes percentages rounded to the nearest cent', () => {
    assert.equal(percentOf(12345, 10), 1235);
    assert.equal(percentOf(999, 15), 150);
    assert.equal(percentOf(1000, 0), 0);
  });

  it('sums cents and never returns a negative total', () => {
    assert.equal(sumCents(100, 250, 5), 355);
    assert.equal(nonNegative(-50), 0);
    assert.equal(nonNegative(50), 50);
  });
});

describe('pricing', () => {
  it('applies the product discount to the list price', () => {
    assert.equal(discountedPriceCents(329000, 10), 296100);
    assert.equal(discountedPriceCents(159000, 0), 159000);
    assert.equal(discountedPriceCents(159000), 159000);
    assert.equal(discountedPriceCents(10000, 100), 0);
  });

  it('rounds the discount to the nearest cent', () => {
    assert.equal(discountedPriceCents(1999, 15), 1699);
  });

  it('describes list and final prices', () => {
    assert.deepEqual(productPrices({ price: 3290, discount: 10 }), { priceCents: 329000, finalPriceCents: 296100, hasDiscount: true });
    assert.deepEqual(productPrices({ price: 280, discount: 0 }), { priceCents: 28000, finalPriceCents: 28000, hasDiscount: false });
    assert.equal(productPrices({ price: 100 }).hasDiscount, false);
  });
});

describe('stock', () => {
  it('subtracts sold units from the catalog stock', () => {
    assert.equal(effectiveStock({ id: 'a', stock: 10 }, { a: 3 }), 7);
    assert.equal(effectiveStock({ id: 'a', stock: 10 }, {}), 10);
  });

  it('never goes below zero', () => {
    assert.equal(effectiveStock({ id: 'a', stock: 2 }, { a: 5 }), 0);
  });

  it('classifies the status with the low-stock threshold (RF-06)', () => {
    assert.equal(stockStatus(0, 5), 'out');
    assert.equal(stockStatus(1, 5), 'low');
    assert.equal(stockStatus(5, 5), 'low');
    assert.equal(stockStatus(6, 5), 'in');
  });
});
