import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { checkPromotion, promotionDiscount } from '../../src/domain/promotion.js';
import { cartTotals } from '../../src/domain/pricing.js';
import { readData } from '../helpers/fakes.js';

const promotions = readData('promotions');
const TODAY = '2026-12-03';
const check = (code, subtotalCents, today = TODAY) => checkPromotion(promotions, code, { subtotalCents, today });
const shipping = { flatCents: 3500, freeFromCents: 200000 };

describe('checkPromotion', () => {
  it('accepts a valid percent code', () => {
    const result = check('BIENVENIDO10', 100000);
    assert.equal(result.ok, true);
    assert.equal(result.discountCents, 10000);
  });

  it('ignores case and surrounding spaces', () => {
    assert.equal(check('  bienvenido10 ', 100000).ok, true);
  });

  it('accepts a fixed code that reaches its minimum', () => {
    const result = check('ARMATUPC', 800000);
    assert.equal(result.ok, true);
    assert.equal(result.discountCents, 30000);
  });

  it('rejects a code below its minimum with the missing amount', () => {
    const result = check('ARMATUPC', 700000);
    assert.equal(result.reason, 'minimum');
    assert.equal(result.minCents, 800000);
    assert.equal(result.missingCents, 100000);
  });

  it('rejects an expired code with its end date (BLACKFRIDAY)', () => {
    const result = check('BLACKFRIDAY', 100000);
    assert.equal(result.reason, 'expired');
    assert.equal(result.validUntil, '2025-11-30');
  });

  it('rejects a code that is not valid yet (NAVIDAD2027)', () => {
    const result = check('NAVIDAD2027', 100000);
    assert.equal(result.reason, 'not-yet');
    assert.equal(result.validFrom, '2027-12-01');
  });

  it('treats the first and last day as valid', () => {
    assert.equal(check('GAMER15', 1500000, '2026-12-31').ok, true);
    assert.equal(check('GAMER15', 1500000, '2027-01-01').reason, 'expired');
    assert.equal(check('GAMER15', 1500000, '2026-11-01').ok, true);
  });

  it('rejects empty and unknown codes', () => {
    assert.equal(check('', 100000).reason, 'empty');
    assert.equal(check('NOPE', 100000).reason, 'unknown');
  });

  it('never discounts more than the subtotal', () => {
    assert.equal(promotionDiscount({ type: 'fixed', value: 300 }, 10000), 10000);
  });
});

describe('cartTotals', () => {
  const lines = [
    { priceCents: 100000, finalPriceCents: 90000, qty: 2 },
    { priceCents: 50000, finalPriceCents: 50000, qty: 1 },
  ];

  it('computes subtotal, product discounts and total with shipping', () => {
    const totals = cartTotals({ lines: [{ priceCents: 10000, finalPriceCents: 9000, qty: 1 }], shipping });
    assert.equal(totals.subtotalCents, 10000);
    assert.equal(totals.productDiscountsCents, 1000);
    assert.equal(totals.shippingCents, 3500);
    assert.equal(totals.totalCents, 12500);
    assert.equal(totals.freeShippingMissingCents, 191000);
  });

  it('gives free shipping once the discounted subtotal reaches the threshold', () => {
    const totals = cartTotals({ lines, shipping });
    assert.equal(totals.afterProductDiscountsCents, 230000);
    assert.equal(totals.freeShipping, true);
    assert.equal(totals.shippingCents, 0);
    assert.equal(totals.totalCents, 230000);
  });

  it('measures the free-shipping threshold after the promo code', () => {
    const before = cartTotals({ lines, shipping });
    const after = cartTotals({ lines, promoDiscountCents: 40000, shipping });
    assert.equal(before.freeShipping, true);
    assert.equal(after.freeShipping, false);
    assert.equal(after.shippingCents, 3500);
    assert.equal(after.totalCents, 230000 - 40000 + 3500);
  });

  it('never returns a negative total or a discount above the subtotal', () => {
    const totals = cartTotals({ lines: [{ priceCents: 1000, finalPriceCents: 1000, qty: 1 }], promoDiscountCents: 999999, shipping });
    assert.equal(totals.promoDiscountCents, 1000);
    assert.equal(totals.totalCents, 3500);
  });

  it('charges no shipping for an empty cart', () => {
    const totals = cartTotals({ lines: [], shipping });
    assert.equal(totals.totalCents, 0);
    assert.equal(totals.shippingCents, 0);
  });
});
