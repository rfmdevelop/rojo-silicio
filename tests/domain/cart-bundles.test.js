import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { addProduct, addBuild, unitsInCart, maxQuantity, lineAvailability, setQuantity, removeLine, lineKey } from '../../src/domain/cart.js';

const components = { cpu: 'cpu-1', motherboard: 'mb-1', ram: 'ram-1', gpu: null, storage: ['sto-1', 'sto-2'], psu: 'psu-1', case: 'case-1', cooler: null };
const bundle = { lineId: 'bld-1', name: 'Mi PC', components };
const stock = (map) => (id) => map[id] ?? 0;
const plenty = stock({ 'cpu-1': 5, 'mb-1': 5, 'ram-1': 5, 'sto-1': 5, 'sto-2': 5, 'psu-1': 5, 'case-1': 5 });

describe('cart with bundles', () => {
  it('counts a product loose and inside bundles, once per unit', () => {
    const lines = [{ type: 'product', refId: 'cpu-1', qty: 1 }, { type: 'build', ...bundle, qty: 2 }];
    assert.equal(unitsInCart(lines, 'cpu-1'), 3);
    assert.equal(unitsInCart(lines, 'sto-2'), 2);
    assert.equal(unitsInCart(lines, 'gpu-9'), 0);
  });

  it('counts every storage unit of the bundle', () => {
    const twice = { ...components, storage: ['sto-1', 'sto-1'] };
    assert.equal(unitsInCart([{ type: 'build', lineId: 'b', name: 'x', components: twice, qty: 2 }], 'sto-1'), 4);
  });

  it('limits a loose product by what the bundles already use (RF-29)', () => {
    const lines = addBuild([], bundle, 2, plenty).lines;
    const result = addProduct(lines, 'cpu-1', 9, 5);
    assert.equal(result.added, 3);
    assert.equal(result.reason, 'limit');
  });

  it('limits a bundle by what loose lines already use, and names the blocker', () => {
    const lines = [{ type: 'product', refId: 'ram-1', qty: 5 }];
    const result = addBuild(lines, bundle, 1, plenty);
    assert.equal(result.added, 0);
    assert.equal(result.reason, 'limit');
    assert.equal(result.blocking, 'ram-1');
  });

  it('reports "out" when a component has no stock', () => {
    const result = addBuild([], bundle, 1, stock({ 'cpu-1': 1, 'mb-1': 1, 'ram-1': 0, 'sto-1': 1, 'sto-2': 1, 'psu-1': 1, 'case-1': 1 }));
    assert.equal(result.reason, 'out');
    assert.equal(result.blocking, 'ram-1');
  });

  it('cuts the quantity to the scarcest component', () => {
    const result = addBuild([], bundle, 4, stock({ 'cpu-1': 9, 'mb-1': 2, 'ram-1': 9, 'sto-1': 9, 'sto-2': 9, 'psu-1': 9, 'case-1': 9 }));
    assert.equal(result.added, 2);
    assert.equal(result.reason, 'limit');
    assert.equal(result.lines[0].qty, 2);
  });

  it('merges an identical bundle and keeps a different one apart', () => {
    const first = addBuild([], bundle, 1, plenty).lines;
    const again = addBuild(first, { ...bundle, lineId: 'bld-2' }, 1, plenty).lines;
    assert.equal(again.length, 1);
    assert.equal(again[0].qty, 2);
    const edited = addBuild(again, { lineId: 'bld-3', name: 'Mi PC', components: { ...components, gpu: 'gpu-1' } }, 1, stock({ ...Object.fromEntries(['cpu-1', 'mb-1', 'ram-1', 'sto-1', 'sto-2', 'psu-1', 'case-1', 'gpu-1'].map((id) => [id, 9])) })).lines;
    assert.equal(edited.length, 2);
  });

  it('copies the ids: changing the original object does not change the cart line', () => {
    const source = { lineId: 'bld-9', name: 'Copia', components: structuredClone(components) };
    const [line] = addBuild([], source, 1, plenty).lines;
    source.components.cpu = 'cpu-X';
    source.components.storage.push('sto-9');
    assert.equal(line.components.cpu, 'cpu-1');
    assert.deepEqual(line.components.storage, ['sto-1', 'sto-2']);
  });

  it('computes the largest quantity of each line counting the others', () => {
    const lines = [{ type: 'product', refId: 'cpu-1', qty: 2 }, { type: 'build', ...bundle, qty: 1 }];
    assert.equal(maxQuantity(lines, lines[0], plenty), 4);
    assert.equal(maxQuantity(lines, lines[1], plenty), 3);
  });

  it('flags every line that uses an unavailable product (RF-34)', () => {
    const lines = [{ type: 'product', refId: 'cpu-1', qty: 1 }, { type: 'build', ...bundle, qty: 1 }];
    const sold = stock({ 'cpu-1': 2, 'mb-1': 2, 'ram-1': 0, 'sto-1': 2, 'sto-2': 2, 'psu-1': 2, 'case-1': 2 });
    const bundleState = lineAvailability(lines, lines[1], sold);
    assert.equal(bundleState.status, 'out');
    assert.deepEqual(bundleState.problems.map((p) => p.productId), ['ram-1']);
    assert.equal(lineAvailability(lines, lines[0], sold).status, 'ok');
    const tight = lineAvailability(lines, lines[0], stock({ 'cpu-1': 1, 'mb-1': 2, 'ram-1': 2, 'sto-1': 2, 'sto-2': 2, 'psu-1': 2, 'case-1': 2 }));
    assert.equal(tight.status, 'short');
    assert.equal(lineAvailability([{ type: 'product', refId: 'zzz', qty: 1 }], { type: 'product', refId: 'zzz', qty: 1 }, plenty).status, 'out');
  });

  it('sets and removes bundle lines by their line id', () => {
    const lines = addBuild([], bundle, 1, plenty).lines;
    assert.equal(lineKey(lines[0]), 'bld-1');
    assert.equal(setQuantity(lines, 'bld-1', 3, 4)[0].qty, 3);
    assert.equal(setQuantity(lines, 'bld-1', 99, 4)[0].qty, 4);
    assert.deepEqual(removeLine(lines, 'bld-1'), []);
  });
});
