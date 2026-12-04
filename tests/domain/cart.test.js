import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { addProduct, setQuantity, removeLine, lineStatus, unitsInCart } from '../../src/domain/cart.js';

const line = (refId, qty) => ({ type: 'product', refId, qty });

describe('cart domain', () => {
  it('adds a new line and merges repeated additions', () => {
    const first = addProduct([], 'a', 1, 5);
    assert.deepEqual(first.lines, [line('a', 1)]);
    const second = addProduct(first.lines, 'a', 2, 5);
    assert.deepEqual(second.lines, [line('a', 3)]);
    assert.equal(second.reason, null);
  });

  it('never exceeds the effective stock when adding', () => {
    const result = addProduct([line('a', 4)], 'a', 3, 5);
    assert.equal(result.added, 1);
    assert.equal(result.reason, 'limit');
    assert.equal(unitsInCart(result.lines, 'a'), 5);
  });

  it('adds nothing when the cart already holds all the stock or there is none', () => {
    const full = addProduct([line('a', 5)], 'a', 1, 5);
    assert.equal(full.added, 0);
    assert.equal(full.reason, 'limit');
    assert.equal(addProduct([], 'a', 1, 0).reason, 'out');
  });

  it('treats invalid requested quantities as 1', () => {
    assert.equal(addProduct([], 'a', 'x', 5).added, 1);
    assert.equal(addProduct([], 'a', 0, 5).added, 1);
  });

  it('keeps the new quantity between 1 and the stock', () => {
    assert.equal(setQuantity([line('a', 2)], 'a', 99, 5)[0].qty, 5);
    assert.equal(setQuantity([line('a', 2)], 'a', 0, 5)[0].qty, 1);
    assert.equal(setQuantity([line('a', 2)], 'a', 3, 5)[0].qty, 3);
  });

  it('leaves a line without stock unchanged so it stays unavailable', () => {
    const lines = [line('a', 2)];
    assert.equal(setQuantity(lines, 'a', 1, 0), lines);
  });

  it('removes only the requested product', () => {
    assert.deepEqual(removeLine([line('a', 1), line('b', 2)], 'a'), [line('b', 2)]);
  });

  it('marks lines as out, short or ok (RF-34)', () => {
    assert.equal(lineStatus(2, 0), 'out');
    assert.equal(lineStatus(3, 2), 'short');
    assert.equal(lineStatus(2, 2), 'ok');
  });
});
