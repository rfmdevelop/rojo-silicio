import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createJsonCatalogRepository } from '../../src/infrastructure/http/json-catalog-repository.js';
import { DataLoadError } from '../../src/domain/errors.js';
import { fakeFetch, fakeLogger, readData } from '../helpers/fakes.js';

const make = (overrides, logger = fakeLogger()) => {
  const fetchFn = fakeFetch(overrides);
  return { fetchFn, logger, repo: createJsonCatalogRepository({ fetchFn, logger }) };
};

async function failure(promise) {
  try {
    await promise;
  } catch (error) {
    return error;
  }
  assert.fail('expected a rejection');
}

describe('json catalog repository', () => {
  it('loads all six files in parallel, once per session', async () => {
    const { repo, fetchFn } = make();
    const [products, categories, rules, promotions, settings, presets] = await Promise.all([
      repo.getProducts(), repo.getCategories(), repo.getCompatibilityRules(),
      repo.getPromotions(), repo.getSettings(), repo.getPresets(),
    ]);
    await repo.getProducts();
    assert.equal(fetchFn.calls.length, 6);
    assert.equal(products.length, 40);
    assert.equal(categories.length, 9);
    assert.equal(rules.length, 13);
    assert.equal(promotions.length, 5);
    assert.equal(settings.shipping.flatCost, 35);
    assert.equal(presets.length, 3);
  });

  it('names the failing file when a request gets an HTTP error', async () => {
    const { repo } = make({ products: 404 });
    const error = await failure(repo.getProducts());
    assert.ok(error instanceof DataLoadError);
    assert.equal(error.fileName, 'products.json');
    assert.equal(error.code, 'http');
    assert.match(error.message, /products\.json/);
  });

  it('reports malformed JSON', async () => {
    const { repo } = make({ settings: 'malformed' });
    const error = await failure(repo.getSettings());
    assert.equal(error.fileName, 'settings.json');
    assert.equal(error.code, 'malformed');
    assert.match(error.message, /mal formado/);
  });

  it('reports network failures', async () => {
    const { repo } = make({ categories: 'network' });
    const error = await failure(repo.getCategories());
    assert.equal(error.code, 'network');
    assert.equal(error.fileName, 'categories.json');
  });

  it('rejects a file with an unexpected shape and logs the details in English', async () => {
    const { repo, logger } = make({ promotions: [{ code: 'X' }] });
    const error = await failure(repo.getPromotions());
    assert.equal(error.code, 'invalid');
    assert.equal(error.fileName, 'promotions.json');
    assert.match(logger.calls.error[0][0], /unexpected shape/);
  });

  it('rejects a catalog that is too small, with the Spanish reason', async () => {
    const { repo } = make({ products: readData('products').slice(0, 5) });
    const error = await failure(repo.getProducts());
    assert.equal(error.fileName, 'products.json');
    assert.match(error.message, /al menos 30 productos/);
  });

  it('skips invalid products with a warning but keeps loading', async () => {
    const products = readData('products');
    const { repo, logger } = make({ products: [...products, { ...products[0], id: 'broken', price: -5 }] });
    assert.equal((await repo.getProducts()).length, 40);
    assert.match(logger.calls.warn[0][0], /broken/);
  });

  it('does not cache a failure, so retrying works', async () => {
    let broken = true;
    const real = fakeFetch();
    const fetchFn = async (url) => (broken && String(url).endsWith('products.json') ? { ok: false, status: 500 } : real(url));
    const repo = createJsonCatalogRepository({ fetchFn, logger: fakeLogger() });
    await failure(repo.getProducts());
    broken = false;
    assert.equal((await repo.getProducts()).length, 40);
  });

  it('keeps working when the optional presets file is missing', async () => {
    const { repo, logger } = make({ presets: 404 });
    assert.deepEqual(await repo.getPresets(), []);
    assert.equal((await repo.getProducts()).length, 40);
    assert.match(logger.calls.warn[0][0], /Optional file presets/);
  });
});
