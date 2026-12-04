// Bundles ../data/*.json into data.js so the prototype opens from file:// without a server.
import { readFileSync, writeFileSync } from 'node:fs';
const read = (n) => JSON.parse(readFileSync(new URL(`../data/${n}.json`, import.meta.url), 'utf8'));
const DATA = {
  products: read('products'), categories: read('categories'), compat: read('compatibility'),
  promotions: read('promotions'), settings: read('settings'), presets: read('presets'),
};
writeFileSync(new URL('./data.js', import.meta.url), `window.DATA = ${JSON.stringify(DATA)};\n`);
console.log('data.js written:', DATA.products.length, 'products');
