import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { evaluateRule, ruleSlots } from '../../src/domain/compatibility/rules.js';
import { checkBuild, candidateIssues, invalidSlots } from '../../src/domain/compatibility/engine.js';
import { readData } from '../helpers/fakes.js';

const rules = readData('compatibility');
const settings = readData('settings');
const rule = (id) => rules.find((r) => r.id === id);
const p = (compat) => ({ id: 'x', compat });
const run = (id, components) => evaluateRule(rule(id), { components, settings });

describe('compatibility rules', () => {
  it('cpu-socket: equal sockets pass, different fail with both values in the message', () => {
    assert.equal(run('cpu-socket', { cpu: p({ socket: 'AM5' }), motherboard: p({ socket: 'AM5' }) }).ok, true);
    const bad = run('cpu-socket', { cpu: p({ socket: 'AM5' }), motherboard: p({ socket: 'LGA1700' }) });
    assert.equal(bad.ok, false);
    assert.match(bad.message, /AM5.*LGA1700/);
  });

  it('ram-type: DDR4 does not fit a DDR5 board', () => {
    assert.equal(run('ram-type', { ram: p({ memoryType: 'DDR5' }), motherboard: p({ memoryType: 'DDR5' }) }).ok, true);
    assert.equal(run('ram-type', { ram: p({ memoryType: 'DDR4' }), motherboard: p({ memoryType: 'DDR5' }) }).ok, false);
  });

  it('ram-capacity and ram-slots use lte', () => {
    assert.equal(run('ram-capacity', { ram: p({ totalGb: 64 }), motherboard: p({ maxRamGb: 128 }) }).ok, true);
    assert.equal(run('ram-capacity', { ram: p({ totalGb: 192 }), motherboard: p({ maxRamGb: 128 }) }).ok, false);
    assert.equal(run('ram-slots', { ram: p({ modules: 2 }), motherboard: p({ ramSlots: 2 }) }).ok, true);
    assert.equal(run('ram-slots', { ram: p({ modules: 4 }), motherboard: p({ ramSlots: 2 }) }).ok, false);
  });

  it('motherboard-case: the case must list the board form factor', () => {
    assert.equal(run('motherboard-case', { case: p({ supportedFormFactors: ['ATX', 'mATX'] }), motherboard: p({ formFactor: 'mATX' }) }).ok, true);
    assert.equal(run('motherboard-case', { case: p({ supportedFormFactors: ['ITX'] }), motherboard: p({ formFactor: 'ATX' }) }).ok, false);
  });

  it('gpu-length and cooler-height compare millimetres', () => {
    assert.equal(run('gpu-length', { gpu: p({ lengthMm: 300 }), case: p({ maxGpuLengthMm: 320 }) }).ok, true);
    assert.equal(run('gpu-length', { gpu: p({ lengthMm: 340 }), case: p({ maxGpuLengthMm: 320 }) }).ok, false);
    assert.equal(run('cooler-height', { cooler: p({ heightMm: 160 }), case: p({ maxCoolerHeightMm: 165 }) }).ok, true);
    assert.equal(run('cooler-height', { cooler: p({ heightMm: 170 }), case: p({ maxCoolerHeightMm: 165 }) }).ok, false);
  });

  it('psu-power adds the base power and a 20 % margin', () => {
    // (65 + 200 + 75) * 1.2 = 408 W
    const make = (watts) => run('psu-power', { cpu: p({ tdpW: 65 }), gpu: p({ tdpW: 200 }), psu: p({ watts }) });
    assert.equal(make(408).ok, true);
    assert.equal(make(408).left, 408);
    assert.equal(make(400).ok, false);
    assert.match(make(400).message, /408 W.*400 W/);
  });

  it('psu-power treats a missing GPU as 0 W', () => {
    assert.equal(run('psu-power', { cpu: p({ tdpW: 65 }), gpu: null, psu: p({ watts: 168 }) }).ok, true); // (65+75)*1.2
    assert.equal(run('psu-power', { cpu: p({ tdpW: 65 }), gpu: null, psu: p({ watts: 167 }) }).ok, false);
  });

  it('psu-case checks the supply form factor', () => {
    assert.equal(run('psu-case', { case: p({ psuFormFactors: ['ATX'] }), psu: p({ formFactor: 'ATX' }) }).ok, true);
    assert.equal(run('psu-case', { case: p({ psuFormFactors: ['ATX'] }), psu: p({ formFactor: 'SFX' }) }).ok, false);
  });

  it('storage-m2 and storage-sata count the units per interface against the board', () => {
    const nvme = p({ interface: 'NVMe' });
    const sata = p({ interface: 'SATA' });
    const board = p({ m2Slots: 1, sataPorts: 2 });
    assert.equal(run('storage-m2', { storage: [nvme, sata], motherboard: board }).ok, true);
    const bad = run('storage-m2', { storage: [nvme, nvme], motherboard: board });
    assert.equal(bad.ok, false);
    assert.match(bad.message, /2 unidades M\.2.*1 ranuras/);
    assert.equal(run('storage-sata', { storage: [sata, sata, sata], motherboard: board }).ok, false);
  });

  it('cooler-socket and cooler-tdp', () => {
    assert.equal(run('cooler-socket', { cooler: p({ sockets: ['AM4', 'AM5'] }), cpu: p({ socket: 'AM5' }) }).ok, true);
    assert.equal(run('cooler-socket', { cooler: p({ sockets: ['AM4'] }), cpu: p({ socket: 'AM5' }) }).ok, false);
    assert.equal(run('cooler-tdp', { cooler: p({ maxTdpW: 150 }), cpu: p({ tdpW: 105 }) }).ok, true);
    assert.equal(run('cooler-tdp', { cooler: p({ maxTdpW: 95 }), cpu: p({ tdpW: 105 }) }).ok, false);
  });

  it('returns null while a slot of the rule is not chosen yet', () => {
    assert.equal(run('cpu-socket', { cpu: p({ socket: 'AM5' }), motherboard: null }), null);
    assert.equal(run('storage-m2', { storage: [], motherboard: null }), null);
    assert.equal(run('psu-power', { cpu: null, gpu: null, psu: p({ watts: 500 }) }), null);
  });

  it('lists the slots a rule talks about, without settings', () => {
    assert.deepEqual(ruleSlots(rule('psu-power')).sort(), ['cpu', 'gpu', 'psu']);
    assert.deepEqual(ruleSlots(rule('storage-m2')).sort(), ['motherboard', 'storage']);
  });

  it('every rule in the data file has an evaluator', () => {
    for (const r of rules) assert.doesNotThrow(() => evaluateRule(r, { components: {}, settings }));
  });
});

describe('compatibility engine', () => {
  const products = readData('products');
  const byId = (id) => products.find((x) => x.id === id);
  const stepOf = { cpu: 1, motherboard: 2, ram: 3, gpu: 4, storage: 5, psu: 6, case: 7, cooler: 8 };

  it('only checks the previous steps when offering a candidate (RF-19, RF-21)', () => {
    const am5 = products.find((x) => x.category === 'cpu' && x.compat.socket === 'AM5');
    const intel = products.find((x) => x.category === 'motherboard' && x.compat.socket === 'LGA1700');
    const components = { cpu: null, motherboard: intel };
    // The CPU step ignores the later motherboard, so it stays selectable.
    assert.deepEqual(candidateIssues({ components, settings, rules, slot: 'cpu', product: am5, stepOf }), []);
    // The motherboard step checks the CPU chosen before.
    const issues = candidateIssues({ components: { cpu: am5, motherboard: null }, settings, rules, slot: 'motherboard', product: intel, stepOf });
    assert.equal(issues.length, 1);
    assert.equal(issues[0].ruleId, 'cpu-socket');
  });

  it('blames the dependant: the slot of the latest step', () => {
    const am5 = products.find((x) => x.category === 'cpu' && x.compat.socket === 'AM5');
    const intel = products.find((x) => x.category === 'motherboard' && x.compat.socket === 'LGA1700');
    const issues = checkBuild({ components: { cpu: am5, motherboard: intel }, settings }, rules);
    assert.deepEqual([...invalidSlots(issues, stepOf).keys()], ['motherboard']);
  });

  it('counts the storage units already chosen for the next candidate', () => {
    const board = products.find((x) => x.category === 'motherboard' && x.compat.m2Slots === 1) ?? { ...products.find((x) => x.category === 'motherboard'), compat: { ...products.find((x) => x.category === 'motherboard').compat, m2Slots: 1 } };
    const nvmes = products.filter((x) => x.category === 'storage' && x.compat.interface === 'NVMe');
    const issues = candidateIssues({ components: { motherboard: board, storage: [nvmes[0]] }, settings, rules, slot: 'storage', product: nvmes[1], stepOf });
    assert.equal(issues[0]?.ruleId, 'storage-m2');
    assert.ok(byId(nvmes[0].id));
  });
});
