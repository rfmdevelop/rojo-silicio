import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  emptyBuild, stepCategories, missingSlots, isOptional, setComponent, removeComponent, reorderStorage,
  estimatePower, budgetStatus, resolveComponents, stepConstraints,
} from '../../src/domain/build.js';
import { readData } from '../helpers/fakes.js';

const categories = readData('categories');
const settings = readData('settings');
const products = readData('products');
const byId = new Map(products.map((x) => [x.id, x]));
const names = (missing) => missing.map((c) => c.id);

describe('build', () => {
  it('has eight ordered steps and leaves peripherals out', () => {
    assert.deepEqual(stepCategories(categories).map((c) => c.id), ['cpu', 'motherboard', 'ram', 'gpu', 'storage', 'psu', 'case', 'cooler']);
  });

  it('requires the GPU when the CPU has no integrated graphics, and the cooler when it has none included', () => {
    const noGpu = products.find((x) => x.category === 'cpu' && !x.compat.integratedGraphics);
    const noCooler = products.find((x) => x.category === 'cpu' && !x.compat.coolerIncluded);
    const missingFor = (cpu) => {
      const build = { ...emptyBuild(), cpu: cpu.id };
      return names(missingSlots(build, categories, resolveComponents(build, byId)));
    };
    assert.ok(missingFor(noGpu).includes('gpu'));
    assert.ok(missingFor(noCooler).includes('cooler'));
    assert.deepEqual(missingFor(noCooler).filter((id) => id === 'gpu').length, noCooler.compat.integratedGraphics ? 0 : 1);
  });

  it('makes GPU and cooler optional for a CPU with integrated graphics and a stock cooler (RF-18)', () => {
    const cpu = products.find((x) => x.category === 'cpu' && x.compat.integratedGraphics && x.compat.coolerIncluded);
    const build = { ...emptyBuild(), cpu: cpu.id };
    const components = resolveComponents(build, byId);
    assert.equal(isOptional(categories.find((c) => c.id === 'gpu'), components), true);
    assert.equal(isOptional(categories.find((c) => c.id === 'cooler'), components), true);
    assert.deepEqual(names(missingSlots(build, categories, components)), ['motherboard', 'ram', 'storage', 'psu', 'case']);
  });

  it('keeps optional slots required while no CPU is chosen', () => {
    assert.equal(isOptional(categories.find((c) => c.id === 'gpu'), {}), false);
  });

  it('accepts several storage units but a single component elsewhere', () => {
    let build = setComponent(emptyBuild(), 'storage', 'a');
    build = setComponent(build, 'storage', 'b');
    build = setComponent(build, 'storage', 'a');
    assert.deepEqual(build.storage, ['a', 'b']);
    assert.equal(setComponent(setComponent(emptyBuild(), 'cpu', 'a'), 'cpu', 'b').cpu, 'b');
    assert.deepEqual(removeComponent(build, 'storage', 'a').storage, ['b']);
    assert.equal(removeComponent(setComponent(emptyBuild(), 'cpu', 'a'), 'cpu').cpu, null);
  });

  it('reorders storage units and ignores unknown ids', () => {
    const build = { ...emptyBuild(), storage: ['a', 'b', 'c'] };
    assert.deepEqual(reorderStorage(build, ['c', 'a', 'zzz', 'b']).storage, ['c', 'a', 'b']);
    assert.deepEqual(reorderStorage(build, ['b']).storage, ['b', 'a', 'c']);
  });

  it('estimates power with base and margin and classifies the supply', () => {
    const comp = (watts) => ({ cpu: { compat: { tdpW: 65 } }, gpu: { compat: { tdpW: 200 } }, psu: { compat: { watts } } });
    assert.equal(estimatePower(comp(400), settings).estimatedW, 340);
    assert.equal(estimatePower(comp(400), settings).requiredW, 408);
    assert.equal(estimatePower(comp(400), settings).state, 'insufficient');
    assert.equal(estimatePower(comp(420), settings).state, 'tight');
    assert.equal(estimatePower(comp(650), settings).state, 'ok');
    assert.equal(estimatePower({ cpu: null, psu: null }, settings).state, 'none');
  });

  it('classifies the budget: none, ok, warning from 90 %, over (RF-23)', () => {
    assert.equal(budgetStatus(5000, null, 90).state, 'none');
    assert.equal(budgetStatus(8900, 10000, 90).state, 'ok');
    assert.equal(budgetStatus(9000, 10000, 90).state, 'warning');
    assert.equal(budgetStatus(10000, 10000, 90).state, 'warning');
    const over = budgetStatus(10320, 10000, 90);
    assert.equal(over.state, 'over');
    assert.equal(over.remainingCents, -320);
    assert.equal(budgetStatus(6200, 10000, 90).percent, 62);
  });

  it('describes the constraints inherited from earlier steps', () => {
    const cpu = products.find((x) => x.category === 'cpu');
    assert.deepEqual(stepConstraints('motherboard', { cpu }, settings), [`Socket ${cpu.compat.socket}`]);
    assert.deepEqual(stepConstraints('cpu', {}, settings), []);
  });
});
