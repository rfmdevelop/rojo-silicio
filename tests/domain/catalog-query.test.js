import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { describeProduct, applyFilters, sortItems, facetCounts, priceBounds, normalizeText } from '../../src/domain/catalog-query.js';
import { readData } from '../helpers/fakes.js';

const categories = readData('categories');
const names = Object.fromEntries(categories.map((c) => [c.id, c.name]));
const products = readData('products');
const describeAll = (sold = {}) =>
  products.map((p) => describeProduct(p, { sold, lowStockThreshold: 5, categoryName: names[p.category] }));
const items = describeAll();
const ids = (list) => list.map((i) => i.id);

describe('describeProduct', () => {
  it('adds prices in cents, effective stock and status', () => {
    const [cpu] = describeAll({ 'cpu-002': 4 }).filter((i) => i.id === 'cpu-002');
    assert.equal(cpu.priceCents, 329000);
    assert.equal(cpu.finalPriceCents, 296100);
    assert.equal(cpu.effectiveStock, 2);
    assert.equal(cpu.stockStatus, 'low');
  });

  it('marks a product as sold out when everything was sold', () => {
    const item = describeAll({ 'cpu-001': 14 }).find((i) => i.id === 'cpu-001');
    assert.equal(item.stockStatus, 'out');
  });
});

describe('search (RF-08)', () => {
  it('finds by name, case and accent insensitive', () => {
    assert.ok(ids(applyFilters(items, { query: 'RYZEN' })).includes('cpu-001'));
    assert.deepEqual(normalizeText('Gráfica'), 'grafica');
    assert.ok(applyFilters(items, { query: 'grafica' }).every((i) => i.searchText.includes('grafica')));
  });

  it('finds by brand and by specification', () => {
    assert.ok(applyFilters(items, { query: 'corsair' }).every((i) => i.brand === 'Corsair'));
    assert.ok(ids(applyFilters(items, { query: 'DDR5' })).length > 0);
  });

  it('requires every word to match', () => {
    const both = applyFilters(items, { query: 'amd ryzen' });
    assert.ok(both.length > 0 && both.every((i) => i.brand === 'AMD'));
    assert.equal(applyFilters(items, { query: 'amd geforce' }).length, 0);
  });

  it('returns everything for an empty or blank query', () => {
    assert.equal(applyFilters(items, { query: '   ' }).length, items.length);
  });
});

describe('filters (RF-09..RF-12)', () => {
  it('filters by category', () => {
    const cpus = applyFilters(items, { category: 'cpu' });
    assert.equal(cpus.length, 5);
    assert.ok(cpus.every((i) => i.category === 'cpu'));
  });

  it('filters by one or several brands (OR within brands)', () => {
    const some = applyFilters(items, { brands: ['AMD', 'Intel'] });
    assert.ok(some.length > 0 && some.every((i) => ['AMD', 'Intel'].includes(i.brand)));
  });

  it('filters by price range on the final price, inclusive', () => {
    const inRange = applyFilters(items, { minCents: 100000, maxCents: 200000 });
    assert.ok(inRange.length > 0);
    assert.ok(inRange.every((i) => i.finalPriceCents >= 100000 && i.finalPriceCents <= 200000));
    const exact = items.find((i) => i.finalPriceCents === 296100);
    assert.ok(ids(applyFilters(items, { minCents: 296100, maxCents: 296100 })).includes(exact.id));
  });

  it('hides sold-out products when only available is on', () => {
    const sold = { 'cpu-001': 14 };
    const list = describeAll(sold);
    assert.ok(ids(applyFilters(list, {})).includes('cpu-001'));
    assert.ok(!ids(applyFilters(list, { onlyAvailable: true })).includes('cpu-001'));
  });

  it('combines every filter with the search', () => {
    const result = applyFilters(items, { query: 'ryzen', category: 'cpu', brands: ['AMD'], maxCents: 250000, onlyAvailable: true });
    assert.ok(result.every((i) => i.category === 'cpu' && i.brand === 'AMD' && i.finalPriceCents <= 250000 && i.name.toLowerCase().includes('ryzen')));
    assert.ok(result.length > 0);
  });

  it('returns nothing when filters contradict each other', () => {
    assert.equal(applyFilters(items, { category: 'cpu', brands: ['Corsair'] }).length, 0);
  });
});

describe('sorting (RF-05)', () => {
  it('sorts by price ascending and descending', () => {
    const asc = sortItems(items, 'precio-asc').map((i) => i.finalPriceCents);
    assert.deepEqual(asc, [...asc].sort((a, b) => a - b));
    const desc = sortItems(items, 'precio-desc').map((i) => i.finalPriceCents);
    assert.deepEqual(desc, [...desc].sort((a, b) => b - a));
  });

  it('sorts by name using Spanish collation', () => {
    const sorted = sortItems(items, 'nombre').map((i) => i.name);
    assert.deepEqual(sorted, [...sorted].sort((a, b) => a.localeCompare(b, 'es')));
  });

  it('sorts newest first by default and for unknown keys', () => {
    const dates = sortItems(items, 'recientes').map((i) => i.createdAt);
    assert.deepEqual(dates, [...dates].sort().reverse());
    assert.deepEqual(ids(sortItems(items, 'zzz')), ids(sortItems(items, 'recientes')));
  });

  it('does not mutate its input', () => {
    const before = ids(items);
    sortItems(items, 'nombre');
    assert.deepEqual(ids(items), before);
  });
});

describe('facets (RF-09, RF-11)', () => {
  it('counts products per category over the whole catalog', () => {
    const { categories: counts } = facetCounts(items, {});
    assert.equal(counts.cpu, 5);
    assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), items.length);
  });

  it('category counts ignore the category filter but respect the others', () => {
    const { categories: counts } = facetCounts(items, { category: 'cpu', brands: ['AMD'] });
    assert.equal(counts.cpu, items.filter((i) => i.brand === 'AMD' && i.category === 'cpu').length);
    const amdTotal = items.filter((i) => i.brand === 'AMD').length;
    assert.equal(Object.values(counts).reduce((a, b) => a + b, 0), amdTotal);
  });

  it('brand counts ignore the brand filter but respect the category', () => {
    const { brands } = facetCounts(items, { category: 'cpu', brands: ['AMD'] });
    assert.equal(Object.values(brands).reduce((a, b) => a + b, 0), 5);
  });
});

describe('priceBounds', () => {
  it('returns whole-Bs bounds for the slider', () => {
    assert.deepEqual(priceBounds([{ finalPriceCents: 28000 }, { finalPriceCents: 1399050 }]), { minBs: 280, maxBs: 13991 });
    assert.deepEqual(priceBounds([]), { minBs: 0, maxBs: 0 });
  });
});
