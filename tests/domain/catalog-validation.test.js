import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateCatalog, productProblems, MIN_PRODUCTS } from '../../src/domain/catalog-validation.js';
import { readData } from '../helpers/fakes.js';

const categories = readData('categories');
const tagKeys = new Set(Object.keys(readData('settings').tags));
const realProducts = readData('products');
const context = { categories, tagKeys };
const productContext = { categoryIds: new Set(categories.map((c) => c.id)), tagKeys };

describe('validateCatalog', () => {
  it('accepts the real catalog without warnings', () => {
    const result = validateCatalog(realProducts, context);
    assert.equal(result.products.length, realProducts.length);
    assert.deepEqual(result.warnings, []);
    assert.deepEqual(result.errors, []);
  });

  it('skips a product with a duplicate id and reports it', () => {
    const result = validateCatalog([...realProducts, { ...realProducts[0] }], context);
    assert.equal(result.products.length, realProducts.length);
    assert.match(result.warnings[0], /duplicate id/);
  });

  it('skips a product whose category does not exist', () => {
    const bad = { ...realProducts[0], id: 'x-1', category: 'nope' };
    const result = validateCatalog([...realProducts, bad], context);
    assert.match(result.warnings[0], /unknown category "nope"/);
  });

  it('skips products with invalid price, discount, stock or tag', () => {
    const base = realProducts[0];
    for (const [patch, text] of [
      [{ price: 0 }, /price/], [{ discount: 101 }, /discount/], [{ stock: -1 }, /stock/],
      [{ stock: 1.5 }, /stock/], [{ tag: 'hot' }, /unknown tag/],
    ]) {
      assert.match(productProblems({ ...base, ...patch }, productContext).join(';'), text);
    }
  });

  it('skips a product that lacks a required compat field for its category', () => {
    const cpu = realProducts.find((p) => p.category === 'cpu');
    const { socket, ...compat } = cpu.compat;
    assert.match(productProblems({ ...cpu, compat }, productContext).join(';'), /compat\.socket/);
  });

  it('fails with a Spanish error when there are fewer than the minimum products', () => {
    const result = validateCatalog(realProducts.slice(0, 10), context);
    assert.ok(result.errors[0].includes(`al menos ${MIN_PRODUCTS} productos`));
  });

  it('fails when a configurator step has fewer than 3 products', () => {
    const withoutCoolers = realProducts.filter((p) => p.category !== 'cooler');
    const padding = realProducts.filter((p) => p.category === 'cpu').map((p, i) => ({ ...p, id: `cpu-pad-${i}` }));
    const result = validateCatalog([...withoutCoolers, ...padding, ...padding.map((p) => ({ ...p, id: `${p.id}b` }))], context);
    assert.ok(result.errors.some((e) => e.includes('Refrigeración')));
  });

  it('rejects a file that is not a list', () => {
    assert.equal(validateCatalog({ products: [] }, context).errors.length, 1);
  });
});
