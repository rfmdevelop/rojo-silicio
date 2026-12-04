import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createVersionedStorage } from '../../src/infrastructure/storage/versioned-storage.js';
import { createCartRepository } from '../../src/infrastructure/storage/cart-repository.js';
import { createBuildRepository } from '../../src/infrastructure/storage/build-repository.js';
import { createQuoteRepository } from '../../src/infrastructure/storage/quote-repository.js';
import { createOrderRepository } from '../../src/infrastructure/storage/order-repository.js';
import { createSoldStockRepository } from '../../src/infrastructure/storage/sold-stock-repository.js';
import { createPreferencesRepository } from '../../src/infrastructure/storage/preferences-repository.js';
import { makeGetCartCount } from '../../src/application/cart/get-cart-count.js';
import { fakeStorage, fakeLogger } from '../helpers/fakes.js';

const setup = () => {
  const backing = fakeStorage();
  const resets = [];
  return { backing, resets, storage: createVersionedStorage({ storage: backing, onReset: (k) => resets.push(k), logger: fakeLogger() }) };
};

describe('cart repository', () => {
  it('starts empty and persists ids and quantities', () => {
    const { storage } = setup();
    const repo = createCartRepository(storage);
    assert.deepEqual(repo.load(), { lines: [], promoCode: null });
    const cart = { lines: [{ type: 'product', refId: 'cpu-001', qty: 2 }], promoCode: 'GAMER15' };
    repo.save(cart);
    assert.deepEqual(repo.load(), cart);
    repo.clear();
    assert.deepEqual(repo.load().lines, []);
  });

  it('resets a cart with an invalid line (zero quantity)', () => {
    const { storage, resets } = setup();
    const repo = createCartRepository(storage);
    repo.save({ lines: [{ type: 'product', refId: 'cpu-001', qty: 0 }], promoCode: null });
    assert.deepEqual(repo.load(), { lines: [], promoCode: null });
    assert.deepEqual(resets, ['cart']);
  });

  it('accepts a bundle line with a copy of component ids', () => {
    const { storage } = setup();
    const repo = createCartRepository(storage);
    const line = { type: 'build', lineId: 'bld-1', name: 'PC', components: { cpu: 'cpu-001', storage: ['sto-001'] }, qty: 1 };
    repo.save({ lines: [line], promoCode: null });
    assert.deepEqual(repo.load().lines, [line]);
  });

  it('counts articles as the sum of quantities', () => {
    const { storage } = setup();
    const cartRepo = createCartRepository(storage);
    cartRepo.save({ lines: [{ type: 'product', refId: 'a', qty: 2 }, { type: 'product', refId: 'b', qty: 3 }], promoCode: null });
    assert.equal(makeGetCartCount({ cartRepo })(), 5);
  });
});

describe('build repository', () => {
  const build = (id, name = 'PC') => ({ id, name, components: {}, budget: null });

  it('inserts, replaces by id, gets and removes', () => {
    const repo = createBuildRepository(setup().storage);
    repo.save(build('a'));
    repo.save(build('b'));
    repo.save(build('a', 'Renamed'));
    assert.deepEqual(repo.list().map((b) => b.name), ['Renamed', 'PC']);
    assert.equal(repo.get('b').id, 'b');
    assert.equal(repo.get('zzz'), null);
    repo.remove('a');
    assert.deepEqual(repo.list().map((b) => b.id), ['b']);
  });
});

describe('quote and order repositories', () => {
  it('computes the last daily sequence from stored numbers', () => {
    const { storage } = setup();
    const quotes = createQuoteRepository(storage);
    quotes.save({ quoteNumber: 'COT-20261203-001', items: [] });
    quotes.save({ quoteNumber: 'COT-20261203-002', items: [] });
    quotes.save({ quoteNumber: 'COT-20261202-009', items: [] });
    assert.equal(quotes.lastSequence('20261203'), 2);
    assert.equal(quotes.lastSequence('20261204'), 0);
    assert.equal(quotes.get('COT-20261203-002').quoteNumber, 'COT-20261203-002');
  });

  it('never stores card data in an order (RF-39)', () => {
    const { storage, backing } = setup();
    const orders = createOrderRepository(storage);
    orders.save({
      orderNumber: 'ORD-20261203-001',
      items: [],
      delivery: { fullName: 'Ana', phone: '70123456', email: 'a@b.co', city: 'La Paz', address: 'Calle 1', cardNumber: '4111111111111111' },
      payment: { method: 'visa', cardNumber: '4111111111111111', cvv: '123', expiry: '12/30', cardLast4: '1111' },
    });
    const raw = backing.map.get('orders');
    for (const secret of ['4111', '1111', 'cvv', '12/30', 'cardNumber', 'cardLast4']) assert.ok(!raw.includes(secret), secret);
    assert.deepEqual(orders.get('ORD-20261203-001').payment, { method: 'visa' });
    assert.equal(orders.lastSequence('20261203'), 1);
  });
});

describe('sold stock and preferences', () => {
  it('accumulates sold units per product', () => {
    const repo = createSoldStockRepository(setup().storage);
    assert.deepEqual(repo.load(), {});
    repo.add([{ productId: 'cpu-001', qty: 1 }, { productId: 'sto-001', qty: 2 }]);
    repo.add([{ productId: 'cpu-001', qty: 2 }]);
    assert.deepEqual(repo.load(), { 'cpu-001': 3, 'sto-001': 2 });
  });

  it('stores the wishlist and theme; no theme means follow the system', () => {
    const prefs = createPreferencesRepository(setup().storage);
    assert.deepEqual(prefs.loadWishlist(), []);
    assert.equal(prefs.loadTheme(), null);
    prefs.saveWishlist(['cpu-001']);
    prefs.saveTheme('dark');
    assert.deepEqual(prefs.loadWishlist(), ['cpu-001']);
    assert.equal(prefs.loadTheme(), 'dark');
  });

  it('resets an invalid theme', () => {
    const { storage, resets } = setup();
    storage.write('theme', 'purple', 1);
    assert.equal(createPreferencesRepository(storage).loadTheme(), null);
    assert.deepEqual(resets, ['theme']);
  });
});

describe('restore saved state', () => {
  it('reads every key at start-up and reports each corrupt one', async () => {
    const { makeRestoreSavedState } = await import('../../src/application/restore-saved-state.js');
    const { storage, backing, resets } = setup();
    backing.map.set('stock', '{broken');
    backing.map.set('orders', JSON.stringify({ version: 9, data: [] }));
    backing.map.set('theme', JSON.stringify({ version: 1, data: 'purple' }));
    const repos = {
      cart: createCartRepository(storage), builds: createBuildRepository(storage), quotes: createQuoteRepository(storage),
      orders: createOrderRepository(storage), soldStock: createSoldStockRepository(storage), preferences: createPreferencesRepository(storage),
    };
    makeRestoreSavedState({ repos })();
    assert.deepEqual(resets.sort(), ['orders', 'stock', 'theme']);
  });

  it('does not report anything when storage is empty or valid', async () => {
    const { makeRestoreSavedState } = await import('../../src/application/restore-saved-state.js');
    const { storage, resets } = setup();
    const repos = {
      cart: createCartRepository(storage), builds: createBuildRepository(storage), quotes: createQuoteRepository(storage),
      orders: createOrderRepository(storage), soldStock: createSoldStockRepository(storage), preferences: createPreferencesRepository(storage),
    };
    makeRestoreSavedState({ repos })();
    assert.deepEqual(resets, []);
  });
});
