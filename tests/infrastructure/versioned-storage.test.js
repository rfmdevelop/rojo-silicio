import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createVersionedStorage, createMemoryStorage } from '../../src/infrastructure/storage/versioned-storage.js';
import { StorageError } from '../../src/domain/errors.js';
import { fakeStorage, fakeLogger } from '../helpers/fakes.js';

const setup = (options = {}) => {
  const backing = options.backing ?? fakeStorage();
  const resets = [];
  const logger = fakeLogger();
  const storage = createVersionedStorage({ storage: backing, onReset: (k) => resets.push(k), logger });
  return { backing, resets, logger, storage };
};
const read = (storage, extra = {}) => storage.read('k', { version: 1, fallback: () => 'default', ...extra });

describe('versioned storage', () => {
  it('returns the fallback when the key is empty, without reporting a reset', () => {
    const { storage, resets } = setup();
    assert.equal(read(storage), 'default');
    assert.deepEqual(resets, []);
  });

  it('round-trips data inside a { version, data } envelope', () => {
    const { storage, backing } = setup();
    storage.write('k', { a: 1 }, 1);
    assert.deepEqual(JSON.parse(backing.map.get('k')), { version: 1, data: { a: 1 } });
    assert.deepEqual(read(storage), { a: 1 });
  });

  it('resets corrupt JSON to the fallback and reports it', () => {
    const { storage, backing, resets, logger } = setup();
    backing.map.set('k', '{not json');
    assert.equal(read(storage), 'default');
    assert.deepEqual(resets, ['k']);
    assert.equal(backing.map.has('k'), false);
    assert.equal(logger.calls.warn.length, 1);
  });

  it('resets values without the envelope', () => {
    const { storage, backing, resets } = setup();
    backing.map.set('k', JSON.stringify([1, 2]));
    assert.equal(read(storage), 'default');
    assert.deepEqual(resets, ['k']);
  });

  it('resets a different schema version when there is no migration', () => {
    const { storage, backing, resets } = setup();
    backing.map.set('k', JSON.stringify({ version: 7, data: 'old' }));
    assert.equal(read(storage), 'default');
    assert.deepEqual(resets, ['k']);
  });

  it('migrates an older version when a migration is provided', () => {
    const { storage, backing, resets } = setup();
    backing.map.set('k', JSON.stringify({ version: 0, data: 'old' }));
    assert.equal(read(storage, { migrate: (from, data) => `${data}-v${from}` }), 'old-v0');
    assert.deepEqual(resets, []);
  });

  it('resets data that fails validation', () => {
    const { storage, resets } = setup();
    storage.write('k', 'text', 1);
    assert.equal(read(storage, { validate: (d) => Array.isArray(d), fallback: () => [] }).length, 0);
    assert.deepEqual(resets, ['k']);
  });

  it('turns a quota error into a StorageError with a Spanish message', () => {
    const quota = Object.assign(new Error('full'), { name: 'QuotaExceededError' });
    const { storage } = setup({ backing: fakeStorage({ failOnSet: quota }) });
    assert.throws(() => storage.write('k', 1, 1), (e) => e instanceof StorageError && e.code === 'quota' && /No hay espacio/.test(e.message));
  });

  it('turns other write failures into an "unavailable" StorageError', () => {
    const { storage } = setup({ backing: fakeStorage({ failOnSet: new Error('blocked') }) });
    assert.throws(() => storage.write('k', 1, 1), (e) => e instanceof StorageError && e.code === 'unavailable');
  });

  it('falls back when reading throws', () => {
    const backing = { getItem: () => { throw new Error('blocked'); }, setItem() {}, removeItem() {} };
    const { storage } = setup({ backing });
    assert.equal(read(storage), 'default');
  });

  it('provides an in-memory storage with the same interface', () => {
    const memory = createMemoryStorage();
    memory.setItem('a', 1);
    assert.equal(memory.getItem('a'), '1');
    memory.removeItem('a');
    assert.equal(memory.getItem('a'), null);
  });
});
