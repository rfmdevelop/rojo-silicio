import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { makeBuilderContext } from '../../src/application/builder/builder-context.js';
import { makeGetStepOptions } from '../../src/application/builder/get-step-options.js';
import { makeSelectComponent } from '../../src/application/builder/select-component.js';
import { makeGetBuildOverview } from '../../src/application/builder/get-build-overview.js';
import { emptyBuild } from '../../src/domain/build.js';
import { readData } from '../helpers/fakes.js';

const catalog = {
  getProducts: async () => readData('products'),
  getCategories: async () => readData('categories'),
  getSettings: async () => readData('settings'),
  getCompatibilityRules: async () => readData('compatibility'),
};
const products = readData('products');
const presets = readData('presets');

function setup(sold = {}) {
  const loadContext = makeBuilderContext({ catalog, soldStock: { load: () => sold } });
  return { options: makeGetStepOptions({ loadContext }), select: makeSelectComponent({ loadContext }), overview: makeGetBuildOverview({ loadContext }) };
}

describe('configurator use cases', () => {
  it('offers every product of the step and never hides the incompatible ones (RUI-09)', async () => {
    const { options } = setup();
    const cpu = products.find((x) => x.category === 'cpu');
    const result = await options({ ...emptyBuild(), cpu: cpu.id }, 'motherboard');
    assert.equal(result.options.length, products.filter((x) => x.category === 'motherboard').length);
    const disabled = result.options.filter((o) => o.state === 'disabled');
    assert.ok(disabled.length > 0);
    assert.ok(disabled.every((o) => o.reasons.length > 0));
    assert.ok(result.options.filter((o) => o.state === 'selectable').every((o) => o.item.compat.socket === cpu.compat.socket));
    assert.deepEqual(result.constraints, [`Socket ${cpu.compat.socket}`]);
  });

  it('disables a sold-out product with the reason', async () => {
    const { options } = setup({ 'cpu-001': 9999 });
    const first = (await options(emptyBuild(), 'cpu')).options.find((o) => o.item.id === 'cpu-001');
    assert.equal(first.state, 'disabled');
    assert.equal(first.reasons[0], 'Agotado.');
  });

  it('marks the chosen unit as selected and sorts by price', async () => {
    const { options } = setup();
    const result = await options({ ...emptyBuild(), cpu: 'cpu-001' }, 'cpu', { sort: 'precio-desc' });
    assert.equal(result.options.find((o) => o.item.id === 'cpu-001').state, 'selected');
    const prices = result.options.map((o) => o.item.finalPriceCents);
    assert.deepEqual(prices, [...prices].sort((a, b) => b - a));
  });

  it('selects a compatible component and rejects an incompatible or sold-out one with causes', async () => {
    const { select } = setup({ 'cpu-001': 9999 });
    const cpu = products.find((x) => x.category === 'cpu' && x.id !== 'cpu-001');
    const build = { ...emptyBuild(), cpu: cpu.id };
    const wrong = products.find((x) => x.category === 'motherboard' && x.compat.socket !== cpu.compat.socket);
    const bad = await select(build, 'motherboard', wrong.id);
    assert.equal(bad.ok, false);
    assert.match(bad.reasons[0], /socket/i);
    const right = products.find((x) => x.category === 'motherboard' && x.compat.socket === cpu.compat.socket);
    assert.equal((await select(build, 'motherboard', right.id)).ok, true);
    assert.deepEqual((await select(emptyBuild(), 'cpu', 'cpu-001')).reasons, ['Agotado.']);
    assert.equal((await select(build, 'ram', right.id)).ok, false);
  });

  it('reports invalid slots after an earlier component changes (RF-21)', async () => {
    const { overview } = setup();
    const am5 = products.find((x) => x.category === 'cpu' && x.compat.socket === 'AM5');
    const intelBoard = products.find((x) => x.category === 'motherboard' && x.compat.socket === 'LGA1700');
    const result = await overview({ ...emptyBuild(), cpu: am5.id, motherboard: intelBoard.id });
    assert.deepEqual(result.invalid, ['motherboard']);
    assert.equal(result.rows.find((r) => r.category.id === 'motherboard').status, 'invalid');
    assert.equal(result.complete, false);
  });

  it('lists what is missing and reports an empty build', async () => {
    const { overview } = setup();
    const result = await overview(emptyBuild());
    assert.equal(result.complete, false);
    assert.equal(result.anyChosen, false);
    assert.ok(result.missing.includes('Procesador'));
    assert.equal(result.budget.state, 'none');
  });

  for (const preset of presets) {
    it(`builds the "${preset.name}" preset with no incompatibility and a complete build`, async () => {
      const { overview, select } = setup();
      let build = emptyBuild();
      // Walk the wizard in order, as a person would, so each pick is validated against the earlier ones.
      for (const slot of ['cpu', 'motherboard', 'ram', 'gpu', 'storage', 'psu', 'case', 'cooler']) {
        const ids = [preset.components[slot]].flat().filter(Boolean);
        for (const id of ids) {
          const result = await select(build, slot, id);
          assert.equal(result.ok, true, `${preset.name}/${slot}/${id}: ${result.reasons?.join(' ')}`);
          build = result.build;
        }
      }
      const result = await overview(build, { budgetCents: 100000000 });
      assert.deepEqual(result.issues, []);
      assert.equal(result.complete, true, `missing: ${result.missing}`);
      assert.ok(result.totalCents > 0);
    });
  }
});
