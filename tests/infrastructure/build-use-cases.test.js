import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { makeBuilderContext } from '../../src/application/builder/builder-context.js';
import { makeSaveBuild } from '../../src/application/builds/save-build.js';
import { makeListBuilds } from '../../src/application/builds/list-builds.js';
import { makeOpenBuild } from '../../src/application/builds/open-build.js';
import { makeDeleteBuild, makeRestoreBuild } from '../../src/application/builds/delete-build.js';
import { makeCompareBuilds } from '../../src/application/builds/compare-builds.js';
import { createBuildRepository } from '../../src/infrastructure/storage/build-repository.js';
import { createVersionedStorage } from '../../src/infrastructure/storage/versioned-storage.js';
import { emptyBuild } from '../../src/domain/build.js';
import { readData, fakeStorage, fakeLogger } from '../helpers/fakes.js';

const catalog = {
  getProducts: async () => readData('products'),
  getCategories: async () => readData('categories'),
  getSettings: async () => readData('settings'),
  getCompatibilityRules: async () => readData('compatibility'),
};
const presets = readData('presets');
const toBuild = (preset) => ({ ...emptyBuild(), ...preset.components });

function setup() {
  const builds = createBuildRepository(createVersionedStorage({ storage: fakeStorage(), logger: fakeLogger() }));
  const loadContext = makeBuilderContext({ catalog, soldStock: { load: () => ({}) } });
  let now = new Date('2026-12-03T10:00:00Z');
  const clock = { now: () => now };
  return {
    builds,
    setNow: (date) => { now = date; },
    save: makeSaveBuild({ builds, clock, loadContext }),
    list: makeListBuilds({ builds, loadContext }),
    open: makeOpenBuild({ builds, loadContext }),
    remove: makeDeleteBuild({ builds }),
    restore: makeRestoreBuild({ builds }),
    compare: makeCompareBuilds({ builds, loadContext }),
  };
}

describe('save-build', () => {
  it('requires the mandatory components (RF-18) and a valid name', async () => {
    const { save, builds } = setup();
    const partial = { ...emptyBuild(), cpu: toBuild(presets[0]).cpu };
    const incomplete = await save({ name: 'Mi PC', build: partial, budgetCents: null });
    assert.equal(incomplete.ok, false);
    assert.equal(incomplete.reason, 'incomplete');
    assert.match(incomplete.message, /^Falta: /);
    const badName = await save({ name: 'ab', build: toBuild(presets[0]), budgetCents: null });
    assert.equal(badName.reason, 'name');
    assert.equal(builds.list().length, 0);
  });

  it('refuses a build with an incompatibility', async () => {
    const { save } = setup();
    const products = readData('products');
    const build = toBuild(presets[0]);
    const cpu = products.find((p) => p.category === 'cpu' && p.compat.socket !== products.find((x) => x.id === build.cpu).compat.socket);
    const result = await save({ name: 'Incompatible', build: { ...build, cpu: cpu.id }, budgetCents: null });
    assert.equal(result.ok, false);
    assert.match(result.message, /incompatibilidades/);
  });

  it('creates a record without prices, then updates the same one keeping createdAt', async () => {
    const { save, builds, setNow } = setup();
    const first = await save({ name: '  PC oficina ', build: toBuild(presets[0]), budgetCents: 600000 });
    assert.equal(first.ok, true);
    assert.equal(first.created, true);
    const stored = builds.get(first.id);
    assert.equal(stored.name, 'PC oficina');
    assert.equal(stored.budget, 6000);
    assert.match(stored.id, /^bld-\d{8}-[a-z0-9]{4}$/);
    setNow(new Date('2026-12-04T10:00:00Z'));
    const second = await save({ name: 'PC renombrada', build: toBuild(presets[0]), budgetCents: null, id: first.id });
    assert.equal(second.created, false);
    assert.equal(builds.list().length, 1);
    const updated = builds.get(first.id);
    assert.equal(updated.createdAt, stored.createdAt);
    assert.notEqual(updated.updatedAt, stored.updatedAt);
    assert.equal(updated.budget, null);
    const copy = await save({ name: 'Copia', build: toBuild(presets[0]), budgetCents: null });
    assert.notEqual(copy.id, first.id);
    assert.equal(builds.list().length, 2);
  });
});

describe('list, open, delete and restore', () => {
  it('lists newest first with the total at today prices', async () => {
    const { save, list, setNow } = setup();
    await save({ name: 'Primera', build: toBuild(presets[0]), budgetCents: null });
    setNow(new Date('2026-12-05T10:00:00Z'));
    await save({ name: 'Segunda', build: toBuild(presets[1]), budgetCents: null });
    const items = await list();
    assert.deepEqual(items.map((i) => i.name), ['Segunda', 'Primera']);
    assert.ok(items.every((i) => i.totalCents > 0 && i.unavailable === 0));
  });

  it('drops ids that left the catalog when opening and reports how many', async () => {
    const { builds, open, list } = setup();
    const build = toBuild(presets[0]);
    builds.save({ id: 'bld-x', name: 'Vieja', createdAt: 'a', updatedAt: 'a', budget: null, components: { ...build, cpu: 'cpu-zzz', storage: [...build.storage, 'sto-zzz'] } });
    const opened = await open('bld-x');
    assert.equal(opened.removed, 2);
    assert.equal(opened.build.cpu, null);
    assert.deepEqual(opened.build.storage, build.storage);
    assert.equal((await list())[0].unavailable, 2);
    assert.equal(await open('nope'), null);
  });

  it('deletes and restores the exact record', async () => {
    const { save, builds, remove, restore } = setup();
    const { id } = await save({ name: 'Borrar', build: toBuild(presets[0]), budgetCents: null });
    const before = structuredClone(builds.get(id));
    const record = remove(id);
    assert.equal(builds.get(id), null);
    restore(record);
    assert.deepEqual(builds.get(id), before);
    assert.equal(remove('nope'), null);
  });
});

describe('compare-builds', () => {
  it('compares 2 builds, flags differences and needs at least 2 existing ones', async () => {
    const { save, compare } = setup();
    const a = await save({ name: 'Uno', build: toBuild(presets[0]), budgetCents: null });
    const b = await save({ name: 'Dos', build: toBuild(presets[1]), budgetCents: null });
    const few = await compare([a.id, 'gone']);
    assert.equal(few.ok, false);
    assert.deepEqual(few.missingIds, ['gone']);
    const result = await compare([a.id, b.id, a.id]);
    assert.equal(result.ok, true);
    assert.equal(result.columns.length, 2);
    assert.equal(result.sections.length, 8);
    assert.equal(result.summary[0].values[0], result.columns[0].totalCents);
    assert.ok(result.sections.some((s) => s.rows.some((r) => r.different)));
  });

  it('limits the comparison to 3 builds', async () => {
    const { save, compare } = setup();
    const ids = [];
    for (const name of ['Uno', 'Dos', 'Tres', 'Cuatro']) ids.push((await save({ name, build: toBuild(presets[0]), budgetCents: null })).id);
    assert.equal((await compare(ids)).columns.length, 3);
  });
});
