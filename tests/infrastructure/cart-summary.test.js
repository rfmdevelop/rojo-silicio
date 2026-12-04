import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { makeCartContext } from '../../src/application/cart/cart-context.js';
import { makeGetCart } from '../../src/application/cart/get-cart.js';
import { makeGetCartSummary } from '../../src/application/cart/get-cart-summary.js';
import { makeApplyPromoCode, makeRemovePromoCode } from '../../src/application/cart/apply-promo-code.js';
import { readData } from '../helpers/fakes.js';

const catalog = {
  getProducts: async () => readData('products'),
  getCategories: async () => readData('categories'),
  getSettings: async () => readData('settings'),
  getPromotions: async () => readData('promotions'),
};

function setup(lines, promoCode = null, now = new Date(2026, 11, 3)) {
  let cart = { lines, promoCode };
  const cartRepo = { load: () => cart, save: (next) => { cart = next; }, clear: () => {} };
  const loadContext = makeCartContext({ catalog, soldStock: { load: () => ({}) } });
  const getCart = makeGetCart({ cartRepo, loadContext });
  const deps = { getCart, cartRepo, catalog, clock: { now: () => now } };
  return { cartRepo, summary: makeGetCartSummary(deps), apply: makeApplyPromoCode(deps), remove: makeRemovePromoCode({ cartRepo }) };
}
const line = (refId, qty) => ({ type: 'product', refId, qty });

describe('cart summary and promo code', () => {
  it('adds shipping below the threshold and none above it', async () => {
    const small = await setup([line('cpu-001', 1)]).summary();
    assert.ok(small.totals.freeShipping === (small.totals.afterProductDiscountsCents >= 200000));
    const big = await setup([line('cpu-001', 3)]).summary();
    assert.equal(big.totals.freeShipping, true);
    assert.equal(big.totals.totalCents, big.totals.afterProductDiscountsCents);
  });

  it('applies a valid code and stores it', async () => {
    const { apply, summary, cartRepo } = setup([line('cpu-001', 3)]);
    const result = await apply('bienvenido10');
    assert.equal(result.ok, true);
    assert.equal(cartRepo.load().promoCode, 'BIENVENIDO10');
    const data = await summary();
    assert.equal(data.promo.applied, true);
    assert.equal(data.totals.promoDiscountCents, Math.round(data.totals.afterProductDiscountsCents / 10));
  });

  it('does not store a rejected code and says why', async () => {
    const { apply, cartRepo } = setup([line('cpu-001', 1)]);
    assert.equal((await apply('BLACKFRIDAY')).reason, 'expired');
    assert.equal((await apply('ARMATUPC')).reason, 'minimum');
    assert.equal(cartRepo.load().promoCode, null);
  });

  it('replaces the previous code and reports it', async () => {
    const { apply, cartRepo } = setup([line('cpu-001', 3)], 'BIENVENIDO10');
    const result = await apply('ARMATUPC');
    assert.equal(result.ok, false);
    assert.equal(cartRepo.load().promoCode, 'BIENVENIDO10');
    const other = await setup([line('cpu-001', 6)], 'BIENVENIDO10').apply('ARMATUPC');
    assert.equal(other.ok, true);
    assert.equal(other.replaced, 'BIENVENIDO10');
  });

  it('keeps a stored code that no longer qualifies, without discount and with its cause', async () => {
    const { summary } = setup([line('cpu-001', 1)], 'ARMATUPC');
    const data = await summary();
    assert.equal(data.promo.applied, false);
    assert.equal(data.promo.rejection.reason, 'minimum');
    assert.equal(data.totals.promoDiscountCents, 0);
  });

  it('removes the code', async () => {
    const { remove, cartRepo } = setup([line('cpu-001', 1)], 'BIENVENIDO10');
    remove();
    assert.equal(cartRepo.load().promoCode, null);
  });
});
