import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ROUTES, buildHref } from '../../src/shared/routes.js';

describe('buildHref', () => {
  it('builds a static route', () => {
    assert.equal(buildHref(ROUTES.cart), '#/carrito');
  });

  it('encodes parameters', () => {
    assert.equal(buildHref(ROUTES.product, { id: 'cpu 001' }), '#/producto/cpu%20001');
  });

  it('appends only non-empty query values', () => {
    assert.equal(buildHref(ROUTES.catalog, {}, { cat: 'gpu', q: '', min: undefined, max: 500 }), '#/catalogo?cat=gpu&max=500');
  });

  it('throws when a parameter is missing', () => {
    assert.throws(() => buildHref(ROUTES.order, {}), /orderNumber/);
  });
});
