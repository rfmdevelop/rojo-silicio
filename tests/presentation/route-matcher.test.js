import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseHash, matchRoute } from '../../src/presentation/route-matcher.js';

const routes = [
  { path: '/catalogo', name: 'catalog' },
  { path: '/producto/:id', name: 'product' },
  { path: '/configurador', name: 'configurator' },
  { path: '/configurador/:buildId', name: 'configurator-build' },
  { path: '/', name: 'home' },
];

describe('parseHash', () => {
  it('splits path and query', () => {
    assert.deepEqual(parseHash('#/catalogo?cat=gpu&q=rtx%204060'), {
      path: '/catalogo',
      query: { cat: 'gpu', q: 'rtx 4060' },
    });
  });

  it('treats an empty hash as the root and ignores trailing slashes', () => {
    assert.equal(parseHash('').path, '/');
    assert.equal(parseHash('#/').path, '/');
    assert.equal(parseHash('#/catalogo/').path, '/catalogo');
  });

  it('keeps question marks that belong to the query value', () => {
    assert.equal(parseHash('#/catalogo?q=a?b').query.q, 'a?b');
  });
});

describe('matchRoute', () => {
  it('extracts and decodes parameters', () => {
    const match = matchRoute(routes, '/producto/cpu%20001');
    assert.equal(match.route.name, 'product');
    assert.deepEqual(match.params, { id: 'cpu 001' });
  });

  it('distinguishes routes by segment count', () => {
    assert.equal(matchRoute(routes, '/configurador').route.name, 'configurator');
    assert.equal(matchRoute(routes, '/configurador/bld-1').route.name, 'configurator-build');
  });

  it('matches the root route', () => {
    assert.equal(matchRoute(routes, '/').route.name, 'home');
  });

  it('returns null for unknown paths and malformed encodings', () => {
    assert.equal(matchRoute(routes, '/nada'), null);
    assert.equal(matchRoute(routes, '/producto/%E0%A4%A'), null);
    assert.equal(matchRoute(routes, '/producto/a/b'), null);
  });
});
