import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { makeGetProductDetail } from '../../src/application/catalog/get-product-detail.js';
import { clampQuantity } from '../../src/domain/stock.js';
import { compatFacts, compatHints } from '../../src/presentation/components/compat-facts.js';
import { quantityInput } from '../../src/presentation/components/quantity-input.js';
import { breadcrumbs } from '../../src/presentation/components/breadcrumbs.js';
import { productPage } from '../../src/presentation/views/product-markup.js';
import { readData } from '../helpers/fakes.js';

const products = readData('products');
const catalog = {
  getProducts: async () => products,
  getCategories: async () => readData('categories'),
  getSettings: async () => readData('settings'),
};
const detail = (sold = {}) => makeGetProductDetail({ catalog, soldStock: { load: () => sold } });
const byCategory = (category) => products.find((p) => p.category === category);

describe('clampQuantity', () => {
  it('keeps the quantity between 1 and the maximum', () => {
    assert.equal(clampQuantity(3, 5), 3);
    assert.equal(clampQuantity(9, 5), 5);
    assert.equal(clampQuantity(0, 5), 1);
    assert.equal(clampQuantity(-4, 5), 1);
  });

  it('falls back to 1 for invalid values and to 0 without stock', () => {
    assert.equal(clampQuantity('abc', 5), 1);
    assert.equal(clampQuantity('', 5), 1);
    assert.equal(clampQuantity(2.9, 5), 2);
    assert.equal(clampQuantity(3, 0), 0);
  });
});

describe('getProductDetail use case', () => {
  it('returns null for an unknown id', async () => {
    assert.equal(await detail()('nope'), null);
  });

  it('returns the product with price, stock and tag labels', async () => {
    const result = await detail()('cpu-001');
    assert.equal(result.item.id, 'cpu-001');
    assert.equal(result.item.categoryName, 'Procesador');
    assert.ok(result.tags.sale);
  });

  it('subtracts sold units from the effective stock', async () => {
    const base = (await detail()('cpu-001')).item.effectiveStock;
    const after = (await detail({ 'cpu-001': 2 })('cpu-001')).item.effectiveStock;
    assert.equal(after, base - 2);
  });
});

describe('compat facts', () => {
  it('lists readable facts with units for a CPU', () => {
    const facts = compatFacts(byCategory('cpu'));
    assert.ok(facts.some((f) => f.label === 'Socket' && f.kind === 'socket'));
    assert.ok(facts.some((f) => /W$/.test(String(f.value))));
  });

  it('has no facts for peripherals', () => {
    assert.deepEqual(compatFacts(byCategory('peripherals')), []);
  });

  it('links CPUs to motherboards with the same socket', () => {
    const cpu = byCategory('cpu');
    const hints = compatHints(cpu);
    assert.ok(hints.length > 0);
    assert.ok(hints[0].href.includes(`#/catalogo`));
    assert.ok(hints[0].href.includes('motherboard'));
  });
});

describe('quantity input and breadcrumbs', () => {
  it('disables the plus button and announces the limit at the maximum', () => {
    const markup = String(quantityInput({ value: 3, max: 3 }));
    assert.match(markup, /data-qty="inc"[^>]*disabled/);
    assert.match(markup, /Máximo disponible/);
  });

  it('disables the minus button at 1', () => {
    assert.match(String(quantityInput({ value: 1, max: 5 })), /data-qty="dec"[^>]*disabled/);
  });

  it('marks the last item as the current page and links back to the parent', () => {
    const markup = String(breadcrumbs([{ label: 'Inicio', href: '#/' }, { label: 'X' }]));
    assert.match(markup, /aria-current="page">X/);
    assert.match(markup, /href="#\/"/);
  });
});

describe('product page markup', () => {
  it('disables the add button when the product is out of stock', async () => {
    const { item, tags } = await detail({ 'cpu-001': 9999 })('cpu-001');
    const markup = String(productPage({ item, tags, qty: 1, tab: 'description' }));
    assert.match(markup, /data-add="cpu-001" disabled/);
    assert.doesNotMatch(markup, /data-qty-input/);
  });

  it('renders accessible tabs and a captioned specs table', async () => {
    const { item, tags } = await detail()('cpu-001');
    const markup = String(productPage({ item, tags, qty: 1, tab: 'description' }));
    assert.match(markup, /role="tablist"/);
    assert.match(markup, /<caption class="sr-only">/);
    assert.match(markup, /<th scope="row">/);
  });
});
