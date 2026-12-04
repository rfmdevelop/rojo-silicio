import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { makeBuilderContext } from '../../src/application/builder/builder-context.js';
import { makeGenerateQuote } from '../../src/application/quotes/generate-quote.js';
import { makeGetQuote } from '../../src/application/quotes/get-quote.js';
import { createQuoteRepository } from '../../src/infrastructure/storage/quote-repository.js';
import { createVersionedStorage } from '../../src/infrastructure/storage/versioned-storage.js';
import { createQuoteHtmlExporter } from '../../src/infrastructure/export/quote-html-exporter.js';
import { quoteDocument } from '../../src/presentation/lib/quote-document.js';
import { emptyBuild } from '../../src/domain/build.js';
import { readData, fakeStorage, fakeLogger } from '../helpers/fakes.js';

const products = readData('products');
const base = {
  getProducts: async () => structuredClone(products),
  getCategories: async () => readData('categories'),
  getSettings: async () => readData('settings'),
  getCompatibilityRules: async () => readData('compatibility'),
};
const preset = { ...emptyBuild(), ...readData('presets')[0].components };

function setup({ catalog = base, now = new Date(2026, 11, 3, 10) } = {}) {
  const quotes = createQuoteRepository(createVersionedStorage({ storage: fakeStorage(), logger: fakeLogger() }));
  const loadContext = makeBuilderContext({ catalog, soldStock: { load: () => ({}) } });
  const clock = { now: () => now };
  return { quotes, generate: makeGenerateQuote({ quotes, clock, loadContext }), get: (n, at = now) => makeGetQuote({ quotes, clock: { now: () => at }, loadContext })(n) };
}

describe('generate-quote', () => {
  it('refuses an incomplete build and stores nothing', async () => {
    const { generate, quotes } = setup();
    const result = await generate({ build: { ...emptyBuild(), cpu: preset.cpu } });
    assert.equal(result.ok, false);
    assert.match(result.message, /^Falta: /);
    assert.equal(quotes.list().length, 0);
  });

  it('creates numbered quotes with one row per unit and totals that add up', async () => {
    const { generate, quotes } = setup();
    const build = { ...preset, storage: [...preset.storage] };
    const first = await generate({ build, buildName: '  Mi PC ' });
    const second = await generate({ build });
    assert.equal(first.quoteNumber, 'COT-20261203-001');
    assert.equal(second.quoteNumber, 'COT-20261203-002');
    const quote = quotes.get(first.quoteNumber);
    assert.equal(quote.buildName, 'Mi PC');
    assert.equal(quotes.get(second.quoteNumber).buildName, 'Configuración personalizada');
    assert.equal(quote.validUntil, '2026-12-10');
    const units = Object.values(build).flat().filter(Boolean).length;
    assert.equal(quote.items.length, units);
    assert.equal(Math.round(quote.total * 100), Math.round((quote.subtotal - quote.productDiscounts) * 100));
    assert.ok(quote.estimatedPowerW > 0);
  });

  it('keeps one row per storage unit', async () => {
    const { generate, quotes } = setup();
    const extra = products.find((p) => p.category === 'storage' && !preset.storage.includes(p.id));
    const { quoteNumber } = await generate({ build: { ...preset, storage: [...preset.storage, extra.id] } });
    assert.equal(quotes.get(quoteNumber).items.filter((i) => i.category === 'storage').length, preset.storage.length + 1);
  });
});

describe('get-quote', () => {
  it('does not change a stored quote when the catalog changes, and says prices differ', async () => {
    const { generate, get, quotes } = setup();
    const { quoteNumber } = await generate({ build: preset });
    const before = structuredClone(quotes.get(quoteNumber));
    const changed = products.map((p) => (p.id === preset.cpu ? { ...p, price: p.price + 100 } : p));
    const loadContext = makeBuilderContext({ catalog: { ...base, getProducts: async () => changed }, soldStock: { load: () => ({}) } });
    const view = await makeGetQuote({ quotes, clock: { now: () => new Date(2026, 11, 3) }, loadContext })(quoteNumber);
    assert.equal(view.pricesChanged, true);
    assert.deepEqual(view.quote, before);
    assert.equal((await get(quoteNumber)).pricesChanged, false);
  });

  it('reports expiry after the validity period and null for an unknown number', async () => {
    const { generate, get } = setup();
    const { quoteNumber } = await generate({ build: preset });
    assert.equal((await get(quoteNumber, new Date(2026, 11, 10, 22))).expired, false);
    assert.equal((await get(quoteNumber, new Date(2026, 11, 11))).expired, true);
    assert.equal(await get('COT-00000000-001'), null);
  });
});

describe('quote html export', () => {
  const quote = {
    quoteNumber: 'COT-20261203-001', createdAt: '2026-12-03T14:30:00.000Z', validUntil: '2026-12-10', validityDays: 7, buildId: null,
    buildName: '<script>alert(1)</script>', items: [{ productId: 'a', name: 'A & B', category: 'cpu', categoryName: 'Procesador', unitPrice: 100, discount: 10, finalPrice: 90 }],
    subtotal: 100, productDiscounts: 10, total: 90, estimatedPowerW: 100,
  };

  it('is a standalone document with inline styles, no scripts and escaped data', () => {
    const doc = quoteDocument(quote);
    assert.match(doc, /^<!DOCTYPE html>/);
    assert.match(doc, /<style>/);
    assert.doesNotMatch(doc, /<script/i);
    assert.doesNotMatch(doc, /<link /i);
    assert.match(doc, /&lt;script&gt;/);
    assert.match(doc, /A &amp; B/);
    assert.match(doc, /COT-20261203-001/);
    assert.match(doc, /Bs 90,00/);
  });

  it('downloads as COT-….html through a temporary URL', () => {
    const calls = [];
    const link = { click: () => calls.push('click'), remove: () => calls.push('remove') };
    const doc = { createElement: () => link, body: { append: () => calls.push('append') } };
    const urlApi = { createObjectURL: () => 'blob:x', revokeObjectURL: (u) => calls.push(`revoke:${u}`) };
    const exporter = createQuoteHtmlExporter({ render: () => '<p>x</p>', doc, urlApi });
    exporter.download(quote);
    assert.equal(link.download, 'COT-20261203-001.html');
    assert.equal(link.href, 'blob:x');
    assert.deepEqual(calls.slice(0, 3), ['append', 'click', 'remove']);
  });
});
