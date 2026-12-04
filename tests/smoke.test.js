import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);

test('vendor libraries and fallback image exist', () => {
  for (const file of [
    'vendor/sweetalert2/sweetalert2.min.js',
    'vendor/sweetalert2/sweetalert2.min.css',
    'vendor/sortablejs/Sortable.min.js',
    'assets/img/fallback-product.svg',
  ]) {
    assert.ok(existsSync(new URL(file, root)), `${file} is missing`);
  }
});

test('data files are valid JSON and the fallback image points to a local file', () => {
  for (const name of ['products', 'categories', 'compatibility', 'promotions', 'settings', 'presets']) {
    assert.doesNotThrow(() => JSON.parse(readFileSync(new URL(`data/${name}.json`, root), 'utf8')), name);
  }
  const settings = JSON.parse(readFileSync(new URL('data/settings.json', root), 'utf8'));
  assert.ok(existsSync(new URL(settings.fallbackImage, root)));
});
