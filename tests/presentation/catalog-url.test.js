import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseCatalogQuery, toCatalogHref, hasActiveFilters, PAGE_SIZE } from '../../src/presentation/catalog-url.js';
import { parseHash } from '../../src/presentation/route-matcher.js';

describe('catalog URL state', () => {
  it('uses defaults for an empty query', () => {
    assert.deepEqual(parseCatalogQuery({}), {
      q: '', cat: null, brands: [], minBs: null, maxBs: null, onlyAvailable: false, sort: 'recientes', view: 'grid', limit: PAGE_SIZE,
    });
  });

  it('reads every parameter', () => {
    const state = parseCatalogQuery({ q: ' rtx ', cat: 'gpu', marca: 'AMD,Intel', min: '500', max: '2000', disp: '1', orden: 'precio-asc', vista: 'lista', n: '24' });
    assert.deepEqual(state, {
      q: 'rtx', cat: 'gpu', brands: ['AMD', 'Intel'], minBs: 500, maxBs: 2000, onlyAvailable: true, sort: 'precio-asc', view: 'list', limit: 24,
    });
  });

  it('ignores invalid values', () => {
    const state = parseCatalogQuery({ min: '-5', max: 'abc', orden: 'hack', vista: 'x', n: '3', disp: '0' });
    assert.equal(state.minBs, null);
    assert.equal(state.maxBs, null);
    assert.equal(state.sort, 'recientes');
    assert.equal(state.view, 'grid');
    assert.equal(state.limit, PAGE_SIZE);
    assert.equal(state.onlyAvailable, false);
  });

  it('builds a short href that leaves out defaults', () => {
    assert.equal(toCatalogHref({}), '#/catalogo');
    assert.equal(toCatalogHref({ cat: 'gpu', q: 'rtx 4060' }), '#/catalogo?cat=gpu&q=rtx%204060');
    assert.equal(toCatalogHref({ sort: 'recientes', view: 'grid', limit: PAGE_SIZE }), '#/catalogo');
  });

  it('round-trips the state through the URL', () => {
    const state = { q: 'ddr5', cat: 'ram', brands: ['Corsair', 'G.Skill'], minBs: 300, maxBs: 900, onlyAvailable: true, sort: 'nombre', view: 'list', limit: 36 };
    const { query } = parseHash(toCatalogHref(state));
    assert.deepEqual(parseCatalogQuery(query), state);
  });

  it('detects active filters but not sorting or view', () => {
    assert.equal(hasActiveFilters(parseCatalogQuery({ orden: 'nombre', vista: 'lista' })), false);
    assert.equal(hasActiveFilters(parseCatalogQuery({ q: 'a' })), true);
    assert.equal(hasActiveFilters(parseCatalogQuery({ min: '0' })), true);
  });
});
