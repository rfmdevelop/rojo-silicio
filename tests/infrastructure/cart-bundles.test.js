import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { makeBuilderContext } from '../../src/application/builder/builder-context.js';
import { makeCartContext } from '../../src/application/cart/cart-context.js';
import { makeAddBuild } from '../../src/application/cart/add-build.js';
import { makeAddProduct } from '../../src/application/cart/add-product.js';
import { makeChangeQuantity } from '../../src/application/cart/change-quantity.js';
import { makeRemoveLine } from '../../src/application/cart/remove-line.js';
import { makeGetCart } from '../../src/application/cart/get-cart.js';
import { makeGetCartSummary } from '../../src/application/cart/get-cart-summary.js';
import { quoteToBuild } from '../../src/domain/quote.js';
import { emptyBuild } from '../../src/domain/build.js';
import { productPrices } from '../../src/domain/pricing.js';
import { readData } from '../helpers/fakes.js';

const products = readData('products');
const catalog = {
  getProducts: async () => structuredClone(products),
  getCategories: async () => readData('categories'),
  getSettings: async () => readData('settings'),
  getCompatibilityRules: async () => readData('compatibility'),
  getPromotions: async () => readData('promotions'),
};
const preset = { ...emptyBuild(), ...readData('presets')[0].components };
const byId = (id) => products.find((p) => p.id === id);

function setup(sold = {}) {
  let cart = { lines: [], promoCode: null };
  const cartRepo = { load: () => cart, save: (next) => { cart = next; }, clear: () => {} };
  const soldStock = { load: () => sold };
  const loadBuilderContext = makeBuilderContext({ catalog, soldStock });
  const loadContext = makeCartContext({ catalog, soldStock });
  const getCart = makeGetCart({ cartRepo, loadContext });
  return {
    cartRepo,
    addBuild: makeAddBuild({ cartRepo, clock: { now: () => new Date(2026, 11, 3) }, loadContext: loadBuilderContext }),
    addProduct: makeAddProduct({ cartRepo, loadContext }),
    change: makeChangeQuantity({ cartRepo, loadContext }),
    remove: makeRemoveLine({ cartRepo }),
    get: getCart,
    summary: makeGetCartSummary({ getCart, cartRepo, catalog, clock: { now: () => new Date(2026, 11, 3) } }),
  };
}

describe('add-build', () => {
  it('adds a bundle priced as the sum of the discounted component prices', async () => {
    const { addBuild, get, summary } = setup();
    const result = await addBuild({ build: preset, name: '  Gamer  ' });
    assert.equal(result.ok, true);
    assert.equal(result.name, 'Gamer');
    const cart = await get();
    assert.equal(cart.items.length, 1);
    const [entry] = cart.items;
    assert.equal(entry.type, 'build');
    const ids = Object.values(preset).flat().filter(Boolean);
    const expected = ids.reduce((sum, id) => sum + productPrices(byId(id)).finalPriceCents, 0);
    assert.equal(entry.unit.finalPriceCents, expected);
    assert.equal(entry.lineCents, expected);
    assert.equal(entry.components.length, ids.length);
    assert.equal((await summary()).totals.afterProductDiscountsCents, expected);
  });

  it('stores only ids and the name, never prices (RF-33)', async () => {
    const { addBuild, cartRepo } = setup();
    await addBuild({ build: preset });
    const [line] = cartRepo.load().lines;
    assert.equal(line.name, 'Configuración personalizada');
    assert.match(line.lineId, /^bld-20261203-/);
    assert.deepEqual(Object.keys(line).sort(), ['components', 'lineId', 'name', 'qty', 'type']);
  });

  it('refuses an incomplete build and one with a product that left the catalog', async () => {
    const { addBuild, cartRepo } = setup();
    const missing = await addBuild({ build: { ...emptyBuild(), cpu: preset.cpu } });
    assert.equal(missing.reason, 'blocked');
    assert.match(missing.message, /^Falta: /);
    const gone = await addBuild({ build: { ...preset, cpu: 'cpu-zzz' } });
    assert.equal(gone.reason, 'blocked');
    assert.match(gone.message, /ya no existe/);
    assert.equal(cartRepo.load().lines.length, 0);
  });

  it('is blocked by a sold-out component and names it', async () => {
    const { addBuild } = setup({ [preset.ram]: 9999 });
    const result = await addBuild({ build: preset });
    assert.equal(result.ok, false);
    assert.equal(result.reason, 'out');
    assert.equal(result.productName, byId(preset.ram).name);
  });

  it('shares stock with loose units of the same product (RF-29)', async () => {
    const stock = byId(preset.psu).stock;
    const { addBuild, addProduct, get } = setup();
    await addBuild({ build: preset });
    const loose = await addProduct(preset.psu, stock + 5);
    assert.equal(loose.added, stock - 1);
    assert.equal(loose.reason, 'limit');
    const cart = await get();
    assert.ok(cart.items.every((e) => e.status === 'ok'));
    assert.equal(cart.canCheckout, true);
    const second = await addBuild({ build: preset });
    assert.equal(second.ok, false);
    assert.equal(second.reason, 'limit');
  });

  it('keeps the bundle apart from a later change of the saved configuration', async () => {
    const { addBuild, cartRepo } = setup();
    const draft = { ...preset, storage: [...preset.storage] };
    await addBuild({ build: draft });
    draft.cpu = 'cpu-other';
    draft.storage.push('sto-other');
    const [line] = cartRepo.load().lines;
    assert.equal(line.components.cpu, preset.cpu);
    assert.deepEqual(line.components.storage, preset.storage);
  });
});

describe('cart view data with bundles', () => {
  it('changes the quantity within the shared stock and removes by line id', async () => {
    const { addBuild, change, remove, get, cartRepo } = setup();
    await addBuild({ build: preset });
    const [{ id }] = (await get()).items;
    await change(id, 2);
    assert.equal(cartRepo.load().lines[0].qty, 2);
    await change(id, 9999);
    const cart = await get();
    const limit = Math.min(...Object.values(preset).flat().filter(Boolean).map((p) => byId(p).stock));
    assert.equal(cart.items[0].qty, limit);
    assert.equal(cart.items[0].status, 'ok');
    remove(id);
    assert.equal((await get()).items.length, 0);
  });

  it('marks a bundle unavailable when a component sells out after adding it (RF-34)', async () => {
    const harness = setup();
    await harness.addBuild({ build: preset });
    const soldOut = setup({ [preset.gpu]: 9999 });
    soldOut.cartRepo.save(harness.cartRepo.load());
    const cart = await soldOut.get();
    assert.equal(cart.items[0].status, 'out');
    assert.deepEqual(cart.items[0].problems.map((p) => p.productId), [preset.gpu]);
    assert.equal(cart.canCheckout, false);
    assert.equal((await soldOut.summary()).totals.afterProductDiscountsCents, 0);
  });

  it('counts a bundle as one article per unit in the header total', async () => {
    const { addBuild, get } = setup();
    await addBuild({ build: preset });
    await addBuild({ build: preset });
    assert.equal((await get()).count, 2);
  });
});

describe('quote to cart', () => {
  it('rebuilds the build from the quote, with several storage units', () => {
    const items = [
      { productId: 'cpu-1', category: 'cpu' }, { productId: 'sto-1', category: 'storage' }, { productId: 'sto-2', category: 'storage' },
    ];
    const build = quoteToBuild({ items });
    assert.equal(build.cpu, 'cpu-1');
    assert.deepEqual(build.storage, ['sto-1', 'sto-2']);
    assert.equal(build.gpu, null);
  });
});
