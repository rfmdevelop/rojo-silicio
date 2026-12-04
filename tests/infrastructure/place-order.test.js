import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { makeBuilderContext } from '../../src/application/builder/builder-context.js';
import { makeCartContext } from '../../src/application/cart/cart-context.js';
import { makeAddBuild } from '../../src/application/cart/add-build.js';
import { makeAddProduct } from '../../src/application/cart/add-product.js';
import { makeGetCart } from '../../src/application/cart/get-cart.js';
import { makeGetCartSummary } from '../../src/application/cart/get-cart-summary.js';
import { makeApplyPromoCode } from '../../src/application/cart/apply-promo-code.js';
import { makePlaceOrder } from '../../src/application/orders/place-order.js';
import { makeListOrders, makeGetOrder } from '../../src/application/orders/list-orders.js';
import { createVersionedStorage } from '../../src/infrastructure/storage/versioned-storage.js';
import { createCartRepository } from '../../src/infrastructure/storage/cart-repository.js';
import { createOrderRepository } from '../../src/infrastructure/storage/order-repository.js';
import { createSoldStockRepository } from '../../src/infrastructure/storage/sold-stock-repository.js';
import { emptyBuild } from '../../src/domain/build.js';
import { soldUnits } from '../../src/domain/order.js';
import { productPrices } from '../../src/domain/pricing.js';
import { readData, fakeStorage, fakeLogger } from '../helpers/fakes.js';

const products = readData('products');
const catalog = {
  getProducts: async () => structuredClone(products),
  getCategories: async () => readData('categories'),
  getSettings: async () => readData('settings'),
  getCompatibilityRules: async () => readData('compatibility'),
  getPromotions: async () => readData('promotions'),
};
const preset = { ...emptyBuild(), ...readData('presets')[0].components };
const form = { fullName: 'Ana Pérez', phone: '70123456', email: 'ana@ejemplo.com', city: 'La Paz', address: 'Av. Arce 1', method: 'visa', cardNumber: '4111 1111 1111 1111', expiry: '12/27', cvv: '123' };

function setup({ now = new Date(2026, 11, 3, 10), backing = fakeStorage() } = {}) {
  const storage = createVersionedStorage({ storage: backing, logger: fakeLogger() });
  const cartRepo = createCartRepository(storage);
  const orders = createOrderRepository(storage);
  const soldStock = createSoldStockRepository(storage);
  const clock = { now: () => now };
  const loadContext = makeCartContext({ catalog, soldStock });
  const getCart = makeGetCart({ cartRepo, loadContext });
  const deps = { getCart, cartRepo, catalog, clock };
  const getCartSummary = makeGetCartSummary(deps);
  return {
    backing, cartRepo, orders, soldStock,
    addProduct: makeAddProduct({ cartRepo, loadContext }),
    addBuild: makeAddBuild({ cartRepo, clock, loadContext: makeBuilderContext({ catalog, soldStock }) }),
    applyPromo: makeApplyPromoCode(deps),
    getCartSummary,
    place: makePlaceOrder({ getCartSummary, cartRepo, orders, soldStock, catalog, clock }),
  };
}

describe('place-order', () => {
  it('refuses an empty cart and an invalid form without writing anything', async () => {
    const s = setup();
    assert.equal((await s.place(form)).reason, 'empty');
    await s.addProduct('cpu-001', 1);
    const bad = await s.place({ ...form, phone: '1', email: 'x' });
    assert.equal(bad.reason, 'invalid');
    assert.deepEqual(Object.keys(bad.errors), ['phone', 'email']);
    assert.equal(s.orders.list().length, 0);
    assert.deepEqual(s.soldStock.load(), {});
    assert.equal(s.cartRepo.load().lines.length, 1);
  });

  it('stores the order, adds the sold stock and empties the cart (RF-41)', async () => {
    const s = setup();
    await s.addProduct('cpu-001', 2);
    await s.applyPromo('BIENVENIDO10');
    const summary = await s.getCartSummary();
    const result = await s.place(form);
    assert.deepEqual(result, { ok: true, orderNumber: 'ORD-20261203-001' });
    const order = s.orders.get('ORD-20261203-001');
    assert.equal(order.status, 'confirmed');
    assert.equal(order.items[0].qty, 2);
    assert.equal(Math.round(order.totals.total * 100), summary.totals.totalCents);
    assert.equal(order.promo.code, 'BIENVENIDO10');
    assert.equal(order.promo.type, 'percent');
    assert.deepEqual(order.payment, { method: 'visa' });
    assert.equal(s.soldStock.load()['cpu-001'], 2);
    assert.deepEqual(s.cartRepo.load(), { lines: [], promoCode: null });
  });

  it('numbers orders by day, continuing the sequence', async () => {
    const s = setup();
    await s.addProduct('cpu-001', 1);
    await s.place(form);
    await s.addProduct('cpu-001', 1);
    assert.equal((await s.place(form)).orderNumber, 'ORD-20261203-002');
  });

  it('never stores card data, not even in part (RF-39)', async () => {
    const s = setup();
    await s.addProduct('cpu-001', 1);
    await s.place(form);
    const everything = [...s.backing.map.values()].join('|');
    assert.doesNotMatch(everything, /4111/);
    assert.doesNotMatch(everything, /cardNumber|cvv|expiry/);
    assert.doesNotMatch(everything, /"123"/);
  });

  it('accepts PayPal and QR without card fields', async () => {
    const s = setup();
    await s.addProduct('cpu-001', 1);
    const { cardNumber, expiry, cvv, ...noCard } = form;
    assert.equal((await s.place({ ...noCard, method: 'qr' })).ok, true);
    assert.equal(s.orders.list()[0].payment.method, 'qr');
  });

  it('expands bundles into one sold unit per component and storage unit', async () => {
    const s = setup();
    await s.addBuild({ build: preset, name: 'Gamer' });
    await s.addBuild({ build: preset, name: 'Gamer' });
    const summary = await s.getCartSummary();
    const expected = Object.values(preset).flat().filter(Boolean);
    assert.equal(soldUnits(summary.items).reduce((t, u) => t + u.qty, 0), expected.length * 2);
    await s.place(form);
    const sold = s.soldStock.load();
    for (const id of expected) assert.equal(sold[id], 2, id);
    const order = s.orders.list()[0];
    assert.equal(order.items[0].type, 'build');
    assert.equal(order.items[0].components.length, expected.length);
    const finalSum = expected.reduce((sum, id) => sum + productPrices(products.find((p) => p.id === id)).finalPriceCents, 0);
    assert.equal(Math.round(order.items[0].finalUnitPrice * 100), finalSum);
  });

  it('blocks the purchase when the stock changed and the cart is no longer valid (RF-34)', async () => {
    const s = setup();
    await s.addProduct('cpu-001', 1);
    s.soldStock.add([{ productId: 'cpu-001', qty: 9999 }]);
    const result = await s.place(form);
    assert.equal(result.reason, 'cart');
    assert.equal(s.orders.list().length, 0);
    assert.equal(s.cartRepo.load().lines.length, 1);
  });

  it('keeps the order unchanged when the catalog changes later (snapshot)', async () => {
    const s = setup();
    await s.addProduct('cpu-001', 1);
    await s.place(form);
    const before = structuredClone(s.orders.list());
    products.find((p) => p.id === 'cpu-001').price += 500;
    try {
      assert.deepEqual(s.orders.list(), before);
    } finally {
      products.find((p) => p.id === 'cpu-001').price -= 500;
    }
  });

  it('undoes everything when a write fails midway', async () => {
    const s = setup();
    await s.addProduct('cpu-001', 1);
    const failing = { ...s.soldStock, add: () => { throw new Error('quota'); } };
    const place = makePlaceOrder({
      getCartSummary: s.getCartSummary, cartRepo: s.cartRepo, orders: s.orders, soldStock: failing, catalog, clock: { now: () => new Date(2026, 11, 3) },
    });
    const originalError = console.error;
    console.error = () => {};
    const result = await place(form).finally(() => { console.error = originalError; });
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'storage');
    assert.equal(s.orders.list().length, 0);
    assert.equal(s.cartRepo.load().lines.length, 1);
  });
});

describe('list and get orders', () => {
  it('lists newest first and finds one by number', async () => {
    const s = setup();
    await s.addProduct('cpu-001', 1);
    await s.place(form);
    await s.addProduct('cpu-001', 1);
    await s.place(form);
    const list = makeListOrders({ orders: s.orders })();
    assert.deepEqual(list.map((o) => o.orderNumber), ['ORD-20261203-002', 'ORD-20261203-001']);
    assert.equal(makeGetOrder({ orders: s.orders })('ORD-20261203-001').items.length, 1);
    assert.equal(makeGetOrder({ orders: s.orders })('nope'), null);
  });
});
