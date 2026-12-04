import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { makeCartContext } from '../../src/application/cart/cart-context.js';
import { makeAddProduct } from '../../src/application/cart/add-product.js';
import { makeChangeQuantity } from '../../src/application/cart/change-quantity.js';
import { makeRemoveLine, makeClearCart, makeRestoreLines } from '../../src/application/cart/remove-line.js';
import { makeGetCart } from '../../src/application/cart/get-cart.js';
import { readData } from '../helpers/fakes.js';

const catalog = {
  getProducts: async () => readData('products'),
  getCategories: async () => readData('categories'),
  getSettings: async () => readData('settings'),
};
const products = readData('products');

function setup(sold = {}) {
  let cart = { lines: [], promoCode: 'X' };
  const cartRepo = { load: () => cart, save: (next) => { cart = next; }, clear: () => { cart = { lines: [], promoCode: null }; } };
  const loadContext = makeCartContext({ catalog, soldStock: { load: () => sold } });
  return {
    cartRepo,
    add: makeAddProduct({ cartRepo, loadContext }),
    change: makeChangeQuantity({ cartRepo, loadContext }),
    remove: makeRemoveLine({ cartRepo }),
    clear: makeClearCart({ cartRepo }),
    restore: makeRestoreLines({ cartRepo }),
    get: makeGetCart({ cartRepo, loadContext }),
  };
}

describe('cart use cases', () => {
  it('adds a product and keeps only id and quantity (RF-33)', async () => {
    const { add, cartRepo } = setup();
    const result = await add('cpu-001', 2);
    assert.equal(result.ok, true);
    assert.equal(result.count, 2);
    assert.deepEqual(cartRepo.load().lines, [{ type: 'product', refId: 'cpu-001', qty: 2 }]);
    assert.equal(cartRepo.load().promoCode, 'X');
  });

  it('rejects unknown products and caps at the effective stock', async () => {
    const { add } = setup({ 'cpu-001': products.find((p) => p.id === 'cpu-001').stock - 1 });
    assert.equal((await add('nope')).reason, 'unknown');
    const capped = await add('cpu-001', 5);
    assert.equal(capped.added, 1);
    assert.equal(capped.reason, 'limit');
    assert.equal((await add('cpu-001')).added, 0);
  });

  it('refuses to add a product that is out of stock', async () => {
    const { add } = setup({ 'cpu-001': 9999 });
    assert.equal((await add('cpu-001')).reason, 'out');
  });

  it('changes quantity within the stock', async () => {
    const { add, change, cartRepo } = setup();
    await add('cpu-001', 1);
    await change('cpu-001', 99999);
    assert.equal(cartRepo.load().lines[0].qty, products.find((p) => p.id === 'cpu-001').stock);
  });

  it('removes and clears with undo through the returned lines', async () => {
    const { add, remove, clear, restore, cartRepo } = setup();
    await add('cpu-001', 1);
    await add('cpu-002', 1);
    const { previous } = remove('cpu-001');
    assert.equal(cartRepo.load().lines.length, 1);
    restore(previous);
    assert.equal(cartRepo.load().lines.length, 2);
    const cleared = clear();
    assert.equal(cartRepo.load().lines.length, 0);
    restore(cleared.previous);
    assert.equal(cartRepo.load().lines.length, 2);
  });

  it('prices lines with the current catalog and sums the subtotal', async () => {
    const { add, get } = setup();
    await add('cpu-001', 2);
    const cart = await get();
    const unit = cart.items[0].item.finalPriceCents;
    assert.equal(cart.items[0].lineCents, unit * 2);
    assert.equal(cart.subtotalCents, unit * 2);
    assert.equal(cart.count, 2);
    assert.equal(cart.canCheckout, true);
  });

  it('blocks the checkout when a line sold out after being added (RF-34)', async () => {
    const { cartRepo, get } = setup({ 'cpu-001': 9999 });
    cartRepo.save({ lines: [{ type: 'product', refId: 'cpu-001', qty: 1 }], promoCode: null });
    const cart = await get();
    assert.equal(cart.items[0].status, 'out');
    assert.equal(cart.canCheckout, false);
    assert.equal(cart.subtotalCents, 0);
    assert.ok(cart.blockedReason);
  });

  it('flags a line that asks for more than is left and an empty cart cannot check out', async () => {
    const stock = products.find((p) => p.id === 'cpu-001').stock;
    const { cartRepo, get } = setup({ 'cpu-001': stock - 1 });
    cartRepo.save({ lines: [{ type: 'product', refId: 'cpu-001', qty: 3 }], promoCode: null });
    assert.equal((await get()).items[0].status, 'short');
    cartRepo.save({ lines: [], promoCode: null });
    assert.equal((await get()).canCheckout, false);
  });
});
