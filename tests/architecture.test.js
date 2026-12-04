import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';

const SRC = new URL('../src/', import.meta.url).pathname;

function files(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? files(join(dir, entry.name)) : entry.name.endsWith('.js') ? [join(dir, entry.name)] : []);
}

/** Layer of a file under src/, or null for the composition root and loose files. */
const layerOf = (file) => relative(SRC, file).split('/')[0].replace(/\.js$/, '');

/** Layers each layer may import from (ARQUITECTURA §6). */
const ALLOWED = {
  domain: ['domain', 'shared'],
  application: ['application', 'domain', 'shared'],
  infrastructure: ['infrastructure', 'application', 'domain', 'shared'],
  presentation: ['presentation', 'application', 'domain', 'shared'],
  shared: ['shared'],
};

function importsOf(file) {
  const source = readFileSync(file, 'utf8');
  return [...source.matchAll(/^\s*(?:import|export)\s[^'"]*?from\s+['"]([^'"]+)['"]/gm)].map((m) => m[1])
    .filter((spec) => spec.startsWith('.'))
    .map((spec) => resolve(dirname(file), spec));
}

describe('dependency rule', () => {
  for (const file of files(SRC)) {
    const layer = layerOf(file);
    if (!ALLOWED[layer]) continue;
    it(`${relative(SRC, file)} only imports from ${ALLOWED[layer].join(', ')}`, () => {
      for (const target of importsOf(file)) {
        assert.ok(ALLOWED[layer].includes(layerOf(target)), `${layer} must not import ${relative(SRC, target)}`);
      }
    });
  }

  it('the domain layer touches no browser API', () => {
    for (const file of files(join(SRC, 'domain'))) {
      assert.doesNotMatch(readFileSync(file, 'utf8'), /\b(document|window|localStorage|fetch)\b\./, relative(SRC, file));
    }
  });
});

describe('page safety', () => {
  it('writes HTML only through the escaping template helper', () => {
    const allowed = new Set(['presentation/lib/dom.js', 'presentation/app.js', 'presentation/theme.js', 'presentation/views/product-view.js']);
    for (const file of files(SRC)) {
      const name = relative(SRC, file);
      if (/\.(inner|outer)HTML\s*=|insertAdjacentHTML|document\.write|\beval\(/.test(readFileSync(file, 'utf8'))) {
        assert.ok(allowed.has(name), `${name} writes HTML outside the reviewed places`);
      }
    }
  });

  it('uses no inline event handlers in markup', () => {
    for (const file of files(SRC)) {
      assert.doesNotMatch(readFileSync(file, 'utf8'), /\son(click|change|input|submit|error|load)=/, relative(SRC, file));
    }
  });
});
