import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { makeBuilderContext } from '../../src/application/builder/builder-context.js';
import { makePresets } from '../../src/application/builder/presets.js';
import { makeWishlist } from '../../src/application/wishlist/wishlist.js';
import { createPreferencesRepository } from '../../src/infrastructure/storage/preferences-repository.js';
import { createVersionedStorage } from '../../src/infrastructure/storage/versioned-storage.js';
import { readData, fakeStorage, fakeLogger } from '../helpers/fakes.js';

const catalog = {
  getProducts: async () => readData('products'),
  getCategories: async () => readData('categories'),
  getSettings: async () => readData('settings'),
  getCompatibilityRules: async () => readData('compatibility'),
  getPresets: async () => readData('presets'),
};

function setupPresets(sold = {}) {
  const loadContext = makeBuilderContext({ catalog, soldStock: { load: () => sold } });
  return makePresets({ catalog, loadContext });
}

function setupWishlist() {
  const preferences = createPreferencesRepository(createVersionedStorage({ storage: fakeStorage(), logger: fakeLogger() }));
  return { preferences, wishlist: makeWishlist({ preferences, catalog, soldStock: { load: () => ({}) } }) };
}

describe('presets', () => {
  it('lists the three presets with the price of their components', async () => {
    const items = await setupPresets().list();
    assert.deepEqual(items.map((item) => item.name), ['Gamer', 'Oficina', 'Diseño']);
    assert.ok(items.every((item) => item.totalCents > 0));
  });

  it('fills every step of each preset through the manual checks', async () => {
    const presets = setupPresets();
    for (const preset of readData('presets')) {
      const result = await presets.apply(preset.id);
      assert.equal(result.ok, true);
      assert.deepEqual(result.skipped, [], preset.name);
      assert.equal(result.build.cpu, preset.components.cpu);
      assert.deepEqual(result.build.storage, preset.components.storage);
    }
  });

  it('leaves a sold-out component empty and says which one', async () => {
    const [gamer] = readData('presets');
    const sold = { [gamer.components.gpu]: 9999 };
    const result = await setupPresets(sold).apply(gamer.id);
    assert.equal(result.ok, true);
    assert.equal(result.build.gpu, null);
    assert.equal(result.skipped.length, 1);
    assert.equal(result.skipped[0].slot, 'gpu');
    assert.deepEqual(result.skipped[0].reasons, ['Agotado.']);
  });

  it('reports an unknown preset', async () => {
    assert.deepEqual(await setupPresets().apply('preset-nope'), { ok: false });
  });
});

describe('wishlist', () => {
  it('adds and removes a product with the same toggle', () => {
    const { wishlist } = setupWishlist();
    assert.equal(wishlist.toggle('cpu-001').saved, true);
    assert.deepEqual([...wishlist.ids()], ['cpu-001']);
    assert.equal(wishlist.toggle('cpu-001').saved, false);
    assert.equal(wishlist.ids().size, 0);
  });

  it('persists favorites in the preferences repository', () => {
    const { wishlist, preferences } = setupWishlist();
    wishlist.toggle('cpu-001');
    wishlist.toggle('gpu-002');
    assert.deepEqual(preferences.loadWishlist(), ['cpu-001', 'gpu-002']);
  });

  it('lists the newest first and drops ids that left the catalog', async () => {
    const { wishlist, preferences } = setupWishlist();
    preferences.saveWishlist(['cpu-001', 'ghost-999', 'gpu-002']);
    const { items } = await wishlist.list();
    assert.deepEqual(items.map((item) => item.id), ['gpu-002', 'cpu-001']);
    assert.deepEqual(preferences.loadWishlist(), ['cpu-001', 'gpu-002']);
  });

  it('restores a removed favorite once', () => {
    const { wishlist } = setupWishlist();
    wishlist.toggle('cpu-001');
    wishlist.toggle('cpu-001');
    wishlist.restore('cpu-001');
    wishlist.restore('cpu-001');
    assert.deepEqual([...wishlist.ids()], ['cpu-001']);
  });
});
