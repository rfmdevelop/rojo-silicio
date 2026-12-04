import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { cartLine } from '../../src/presentation/components/cart-line.js';
import { describeProduct } from '../../src/domain/catalog-query.js';
import { readData } from '../helpers/fakes.js';

const product = readData('products').find((p) => p.id === 'cpu-001');
const item = describeProduct(product, { sold: {}, lowStockThreshold: 5, categoryName: 'Procesador' });

describe('cartLine', () => {
  it('shows name, quantity control and a remove button for an available line', () => {
    const markup = String(cartLine({ id: 'cpu-001', item, qty: 2, available: 10, status: 'ok', lineCents: 1 }));
    assert.match(markup, /data-line="cpu-001"/);
    assert.match(markup, /data-qty-input/);
    assert.match(markup, /data-remove="cpu-001"/);
    assert.doesNotMatch(markup, /is-unavailable/);
  });

  it('never shows a quantity below 1 for a line that is short of stock', () => {
    const markup = String(cartLine({ id: 'cpu-001', item, qty: 5, available: 0, status: 'short', lineCents: 1 }));
    assert.doesNotMatch(markup, /value="0"/);
    assert.match(markup, /value="1"/);
  });

  it('marks a sold-out line, explains why and hides the quantity control', () => {
    const markup = String(cartLine({ id: 'cpu-001', item, qty: 1, available: 0, status: 'out', lineCents: 0 }));
    assert.match(markup, /is-unavailable/);
    assert.match(markup, /agotado/);
    assert.doesNotMatch(markup, /data-qty-input/);
  });

  it('asks to adjust the quantity when fewer units are left', () => {
    const markup = String(cartLine({ id: 'cpu-001', item, qty: 5, available: 2, status: 'short', lineCents: 1 }));
    assert.match(markup, /Solo quedan 2 unidades/);
  });
});

describe('cartLine bundle', () => {
  const part = (id) => ({ id, item: describeProduct(readData('products').find((p) => p.id === id), { sold: {}, lowStockThreshold: 5, categoryName: 'Cat' }) });
  const bundle = { id: 'bld-1', type: 'build', name: 'Mi PC', qty: 1, available: 3, status: 'ok', components: [part('cpu-001'), part('ram-001')], unit: { priceCents: 300000, finalPriceCents: 250000 }, lineCents: 250000, problems: [] };

  it('shows the name, the total and an expandable list of components', () => {
    const markup = String(cartLine(bundle));
    assert.match(markup, /data-line="bld-1"/);
    assert.match(markup, /Paquete · 2 componentes/);
    assert.match(markup, /<details class="cart-line__parts">/);
    assert.match(markup, /Bs 2\.500,00/);
    assert.match(markup, /data-remove="bld-1"/);
  });

  it('names the sold-out component and hides the quantity control', () => {
    const markup = String(cartLine({ ...bundle, status: 'out', available: 0, problems: [{ name: 'AMD X', reason: 'out' }] }));
    assert.match(markup, /«AMD X» ya no está disponible/);
    assert.doesNotMatch(markup, /data-qty-input/);
    assert.match(markup, /is-unavailable/);
  });

  it('suggests a maximum when units are short', () => {
    const markup = String(cartLine({ ...bundle, status: 'short', available: 2, qty: 3, problems: [{ name: 'AMD X', reason: 'short' }] }));
    assert.match(markup, /máximo 2/);
  });
});
