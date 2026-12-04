import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { shapeProblems } from '../../src/domain/data-shape.js';
import { readData } from '../helpers/fakes.js';

describe('data files', () => {
  for (const name of ['categories', 'compatibility', 'promotions', 'presets', 'settings']) {
    it(`${name}.json has the expected shape`, () => {
      assert.deepEqual(shapeProblems[name](readData(name)), []);
    });
  }

  it('shape validators report invalid data', () => {
    assert.ok(shapeProblems.categories({}).length > 0);
    assert.ok(shapeProblems.promotions([{ code: 'X', type: 'weird' }]).length > 0);
    assert.ok(shapeProblems.settings({}).length > 0);
    assert.ok(shapeProblems.compatibility([]).length > 0);
  });

  it('presets only reference existing products', () => {
    const ids = new Set(readData('products').map((p) => p.id));
    for (const preset of readData('presets')) {
      for (const value of Object.values(preset.components).flat()) {
        if (value !== null) assert.ok(ids.has(value), `${preset.id} references missing ${value}`);
      }
    }
  });

  it('every compatibility rule references known categories', () => {
    const ids = new Set(readData('categories').map((c) => c.id));
    for (const rule of readData('compatibility')) {
      for (const side of [rule.left, rule.right]) {
        // Paths under `settings.` are configuration values, not categories.
        const withoutSettings = side.replace(/settings\.[A-Za-z.]+/g, '');
        for (const ref of withoutSettings.match(/\b[a-z]+(?=\.)/g) ?? []) {
          assert.ok(ids.has(ref), `${rule.id} uses unknown "${ref}"`);
        }
      }
    }
  });
});
