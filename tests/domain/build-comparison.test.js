import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { compareBuilds } from '../../src/domain/build-comparison.js';
import { validateBuildName, newBuildId, toSavedBuild, fromSavedBuild } from '../../src/domain/saved-build.js';
import { dateKey } from '../../src/domain/dates.js';
import { emptyBuild } from '../../src/domain/build.js';

const product = (id, name, price, specs = {}) => ({ id, name, finalPriceCents: price, specs });
const column = (id, components, extra = {}) => ({ id, name: id, totalCents: 0, estimatedW: 100, supplyW: 500, components, ...extra });
const slots = [{ id: 'cpu', name: 'Procesador' }, { id: 'storage', name: 'Almacenamiento' }];

describe('compareBuilds', () => {
  it('marks only the rows that differ and the cheapest column', () => {
    const a = column('a', { cpu: [product('c1', 'Uno', 100, { Socket: 'AM5', TDP: '65 W' })], storage: [] }, { totalCents: 100 });
    const b = column('b', { cpu: [product('c2', 'Dos', 200, { Socket: 'AM5', TDP: '105 W' })], storage: [] }, { totalCents: 200 });
    const { summary, sections } = compareBuilds([a, b], slots);
    assert.equal(summary[0].different, true);
    assert.equal(summary[0].best, 0);
    assert.equal(summary[1].different, false);
    const rows = Object.fromEntries(sections[0].rows.map((r) => [r.label, r]));
    assert.equal(rows.Socket.different, false);
    assert.equal(rows.TDP.different, true);
    assert.equal(rows.Componente.different, true);
    assert.equal(rows.Precio.best, 0);
  });

  it('does not name a cheapest column when prices are equal', () => {
    const a = column('a', { cpu: [product('c1', 'Uno', 100)], storage: [] });
    const b = column('b', { cpu: [product('c1', 'Uno', 100)], storage: [] });
    const price = compareBuilds([a, b], slots).sections[0].rows.find((r) => r.key === 'cpu:price');
    assert.equal(price.best, undefined);
    assert.equal(price.different, false);
  });

  it('joins several storage units and keeps empty slots as null', () => {
    const a = column('a', { cpu: [], storage: [product('s1', 'NVMe', 50, { Capacidad: '1 TB' }), product('s2', 'SATA', 30, { Capacidad: '2 TB' })] });
    const b = column('b', { cpu: [], storage: [product('s1', 'NVMe', 50, { Capacidad: '1 TB' })] });
    const rows = Object.fromEntries(compareBuilds([a, b], slots).sections[1].rows.map((r) => [r.label, r]));
    assert.deepEqual(rows.Componente.values, ['NVMe + SATA', 'NVMe']);
    assert.deepEqual(rows.Precio.values, [80, 50]);
    assert.deepEqual(rows.Capacidad.values, ['1 TB + 2 TB', '1 TB']);
    assert.deepEqual(compareBuilds([a, b], slots).sections[0].rows[0].values, [null, null]);
  });
});

describe('saved build rules', () => {
  it('accepts names of 3 to 40 characters after trimming', () => {
    assert.equal(validateBuildName('  PC  oficina ').name, 'PC oficina');
    assert.equal(validateBuildName('ab').ok, false);
    assert.equal(validateBuildName('   a  ').ok, false);
    assert.equal(validateBuildName('abc').ok, true);
    assert.equal(validateBuildName('x'.repeat(40)).ok, true);
    assert.equal(validateBuildName('x'.repeat(41)).ok, false);
    assert.equal(validateBuildName(null).ok, false);
  });

  it('builds ids as bld-AAAAMMDD-xxxx and avoids taken ones', () => {
    const now = new Date(2026, 11, 3, 10);
    assert.equal(dateKey(now), '20261203');
    const values = [0, 0, 0, 0, 0.5, 0.5, 0.5, 0.5];
    let i = 0;
    const id = newBuildId(now, () => values[i++ % values.length], ['bld-20261203-aaaa']);
    assert.equal(id, 'bld-20261203-ssss');
    assert.match(newBuildId(now, Math.random, []), /^bld-20261203-[a-z0-9]{4}$/);
  });

  it('stores budget in Bs and no prices, and restores the editor state', () => {
    const build = { ...emptyBuild(), cpu: 'cpu-001', storage: ['sto-001'] };
    const record = toSavedBuild({ id: 'bld-1', name: 'Mi PC', build, budgetCents: 600000, now: new Date('2026-12-03T10:00:00Z') });
    assert.equal(record.budget, 6000);
    assert.equal(record.createdAt, record.updatedAt);
    assert.equal('totalCents' in record, false);
    const back = fromSavedBuild(record, emptyBuild());
    assert.deepEqual(back.build, build);
    assert.equal(back.budgetCents, 600000);
    assert.equal(fromSavedBuild({ ...record, budget: null }, emptyBuild()).budgetCents, null);
  });
});
