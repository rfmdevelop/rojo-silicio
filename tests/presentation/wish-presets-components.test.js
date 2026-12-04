import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { wishButton } from '../../src/presentation/components/wish-button.js';
import { productCard } from '../../src/presentation/components/product-card.js';
import { presetsPicker } from '../../src/presentation/components/presets-picker.js';
import { describeProduct } from '../../src/domain/catalog-query.js';
import { readData } from '../helpers/fakes.js';

const products = readData('products');
const tags = readData('settings').tags;
const card = (wished) => String(productCard(
  describeProduct(products[0], { sold: {}, lowStockThreshold: 5, categoryName: 'Procesador' }), { tags, wished }));

describe('wish button', () => {
  it('is a toggle with a fixed name and aria-pressed for the state', () => {
    const saved = String(wishButton({ id: 'cpu-001', name: 'Ryzen', saved: true }));
    const unsaved = String(wishButton({ id: 'cpu-001', name: 'Ryzen', saved: false }));
    assert.match(saved, /aria-pressed="true"/);
    assert.match(unsaved, /aria-pressed="false"/);
    assert.match(saved, /aria-label="Guardar en deseos: Ryzen"/);
    assert.match(saved, /is-saved/);
    assert.doesNotMatch(unsaved, /is-saved/);
  });

  it('escapes the product name', () => {
    assert.doesNotMatch(String(wishButton({ id: 'x', name: '"><img src=x>', saved: false })), /<img/);
  });

  it('appears on the product card in the saved state it is given', () => {
    assert.match(card(true), /data-wish="[^"]+" aria-pressed="true"/);
    assert.match(card(false), /data-wish="[^"]+" aria-pressed="false"/);
  });
});

describe('presets picker', () => {
  const items = [{ id: 'preset-gamer', name: 'Gamer', description: 'Para jugar.', totalCents: 1234500 }];

  it('renders one button per preset with its price', () => {
    const markup = String(presetsPicker({ items }));
    assert.match(markup, /data-preset="preset-gamer"/);
    assert.match(markup, /Gamer/);
    assert.match(markup, /12\.345,00/);
  });

  it('renders nothing without presets', () => {
    assert.equal(String(presetsPicker({ items: [] })), '');
  });
});
