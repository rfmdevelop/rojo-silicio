import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { keySpecs } from '../../src/presentation/components/product-summary.js';
import { tagBadge } from '../../src/presentation/components/tag-badge.js';
import { stockBadge } from '../../src/presentation/components/stock-badge.js';
import { productCard } from '../../src/presentation/components/product-card.js';
import { debounce } from '../../src/presentation/lib/dom.js';
import { describeProduct } from '../../src/domain/catalog-query.js';
import { readData } from '../helpers/fakes.js';

const products = readData('products');
const tags = readData('settings').tags;
const describe1 = (id, sold = {}) =>
  describeProduct(products.find((p) => p.id === id), { sold, lowStockThreshold: 5, categoryName: 'Procesador' });

describe('keySpecs', () => {
  it('summarizes a CPU with cores, socket and TDP', () => {
    assert.equal(keySpecs(products.find((p) => p.id === 'cpu-001')), '6 / 12 · AM5 · 65 W');
  });

  it('skips missing labels and falls back to the first specs for unknown categories', () => {
    assert.equal(keySpecs({ category: 'cpu', specs: { Socket: 'AM5' } }), 'AM5');
    assert.equal(keySpecs({ category: 'x', specs: { A: '1', B: '2', C: '3', D: '4' } }), '1 · 2 · 3');
  });
});

describe('badges', () => {
  it('shows the visible label of the tag and nothing without one', () => {
    assert.match(String(tagBadge('sale', tags)), /Oferta/);
    assert.equal(String(tagBadge(null, tags)), '');
    assert.equal(String(tagBadge('unknown', tags)), '');
  });

  it('pairs a marker with text for every stock status', () => {
    assert.match(String(stockBadge('in', 10)), /●.*En stock/s);
    assert.match(String(stockBadge('low', 3)), /Quedan 3/);
    assert.match(String(stockBadge('out', 0)), /○.*Agotado/s);
  });
});

describe('productCard', () => {
  it('links the image and the name to the detail and shows the discount', () => {
    const markup = String(productCard(describe1('cpu-002'), { tags }));
    assert.match(markup, /href="#\/producto\/cpu-002"/);
    assert.match(markup, /Bs 2\.961,00/);
    assert.match(markup, /<s class="product-card__old">.*Bs 3\.290,00/s);
    assert.match(markup, /Más vendido/);
    assert.doesNotMatch(markup, /disabled/);
  });

  it('disables the add button and shows "Agotado" for sold-out products (RF-06)', () => {
    const markup = String(productCard(describe1('cpu-001', { 'cpu-001': 14 }), { tags }));
    assert.match(markup, /is-out/);
    assert.match(markup, /data-add="cpu-001" disabled/);
  });

  it('escapes product data', () => {
    const item = { ...describe1('cpu-001'), name: '<script>alert(1)</script>' };
    assert.doesNotMatch(String(productCard(item, { tags })), /<script>/);
  });
});

describe('debounce', () => {
  it('runs once after the quiet period with the last arguments', () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    const calls = [];
    const fn = debounce((v) => calls.push(v), 150);
    fn('a'); mock.timers.tick(100);
    fn('b'); mock.timers.tick(100);
    assert.deepEqual(calls, []);
    mock.timers.tick(50);
    assert.deepEqual(calls, ['b']);
    mock.timers.reset();
  });

  it('can be cancelled', () => {
    mock.timers.enable({ apis: ['setTimeout'] });
    const calls = [];
    const fn = debounce(() => calls.push(1), 150);
    fn(); fn.cancel(); mock.timers.tick(500);
    assert.deepEqual(calls, []);
    mock.timers.reset();
  });
});
