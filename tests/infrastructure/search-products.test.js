import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { makeSearchProducts } from '../../src/application/catalog/search-products.js';
import { readData } from '../helpers/fakes.js';

const catalog = {
  getProducts: async () => readData('products'),
  getCategories: async () => readData('categories'),
  getSettings: async () => readData('settings'),
};
const make = (sold = {}) => makeSearchProducts({ catalog, soldStock: { load: () => sold } });

describe('searchProducts use case', () => {
  it('returns the whole catalog sorted by newest with facets and price bounds', async () => {
    const result = await make()();
    assert.equal(result.matched, 40);
    assert.equal(result.total, 40);
    assert.equal(result.categories[0].id, 'cpu');
    assert.equal(result.categories.at(-1).id, 'peripherals');
    assert.equal(result.categories.find((c) => c.id === 'cpu').count, 5);
    assert.equal(result.categories.find((c) => c.id === 'cpu').total, 5);
    assert.equal(result.bounds.minBs, 280);
    assert.ok(result.brands.length > 10);
    assert.equal(result.tags.sale, 'Oferta');
  });

  it('applies filters, converts Bs to cents and sorts', async () => {
    const result = await make()({ category: 'gpu', minBs: 1000, maxBs: 5000, sort: 'precio-asc' });
    assert.ok(result.matched > 0);
    assert.ok(result.items.every((i) => i.category === 'gpu' && i.finalPriceCents >= 100000 && i.finalPriceCents <= 500000));
    const prices = result.items.map((i) => i.finalPriceCents);
    assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  });

  it('uses effective stock from sold units', async () => {
    const result = await make({ 'cpu-001': 14 })({ category: 'cpu', onlyAvailable: true });
    assert.equal(result.matched, 4);
    const all = await make({ 'cpu-001': 14 })({ category: 'cpu' });
    assert.equal(all.items.find((i) => i.id === 'cpu-001').stockStatus, 'out');
  });

  it('ignores an unknown category instead of returning an empty catalog', async () => {
    const result = await make()({ category: 'nope' });
    assert.equal(result.category, null);
    assert.equal(result.matched, 40);
  });

  it('reports zero matches for a search with no results', async () => {
    const result = await make()({ query: 'zzzz' });
    assert.equal(result.matched, 0);
    assert.equal(result.total, 40);
    // Category totals ignore the search, so suggestions still work.
    assert.equal(result.categories.find((c) => c.id === 'gpu').count, 0);
    assert.equal(result.categories.find((c) => c.id === 'gpu').total, 5);
  });
});
