import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { componentOption, skipOption } from '../../src/presentation/components/component-option.js';
import { budgetBar } from '../../src/presentation/components/budget-bar.js';
import { powerMeter } from '../../src/presentation/components/power-meter.js';
import { configStepper } from '../../src/presentation/components/config-stepper.js';
import { buildSummary, blockedReason } from '../../src/presentation/components/build-summary.js';
import { describeProduct } from '../../src/domain/catalog-query.js';
import { readData } from '../helpers/fakes.js';

const tags = readData('settings').tags;
const item = describeProduct(readData('products').find((p) => p.id === 'cpu-001'), { sold: {}, lowStockThreshold: 5, categoryName: 'Procesador' });

describe('componentOption', () => {
  it('shows the cause of a disabled option, keeps it focusable and offers no drag handle', () => {
    const markup = String(componentOption({ item, state: 'disabled', reasons: ['El procesador usa socket AM4.'] }, { tags, multiple: false }));
    assert.match(markup, /aria-disabled="true"/);
    assert.match(markup, /aria-describedby="reason-cpu-001"/);
    assert.match(markup, /id="reason-cpu-001"/);
    assert.match(markup, /socket AM4/);
    assert.doesNotMatch(markup, /option__handle/);
    assert.doesNotMatch(markup, / disabled[ >]/);
  });

  it('marks the selected option as pressed and draggable', () => {
    const markup = String(componentOption({ item, state: 'selected', reasons: [] }, { tags, multiple: false }));
    assert.match(markup, /aria-pressed="true"/);
    assert.match(markup, /option__handle/);
  });

  it('uses a checkbox for the multiple storage step', () => {
    const markup = String(componentOption({ item, state: 'selected', reasons: [] }, { tags, multiple: true }));
    assert.match(markup, /type="checkbox"/);
    assert.match(markup, / checked/);
  });

  it('offers a skip card for steps the CPU already covers', () => {
    assert.match(String(skipOption({ label: 'Usar gráficos integrados', selected: false })), /data-skip/);
  });
});

describe('budgetBar and powerMeter', () => {
  it('writes a message for each budget state (RF-23)', () => {
    assert.match(String(budgetBar({ state: 'none', percent: 0, remainingCents: 0 }, null)), /Define un presupuesto/);
    assert.match(String(budgetBar({ state: 'ok', percent: 60, remainingCents: 125000 }, 300000)), /Te quedan/);
    assert.match(String(budgetBar({ state: 'warning', percent: 95, remainingCents: 18000 }, 300000)), /Te acercas al límite/);
    assert.match(String(budgetBar({ state: 'over', percent: 110, remainingCents: -32000 }, 300000)), /Excedes tu presupuesto por <strong>Bs 320,00/);
  });

  it('states the power outcome in text', () => {
    assert.match(String(powerMeter({ estimatedW: 300, requiredW: 360, supplyW: 300, state: 'insufficient' })), /no alcanza/);
    assert.match(String(powerMeter({ estimatedW: 300, requiredW: 360, supplyW: 650, state: 'ok' })), /con margen/);
    assert.match(String(powerMeter({ estimatedW: 75, requiredW: 90, supplyW: null, state: 'none' })), /Elige procesador y fuente/);
  });
});

describe('stepper and summary', () => {
  const rows = [
    { category: { id: 'cpu', name: 'Procesador', required: true }, status: 'done', optional: false, items: [], problems: [] },
    { category: { id: 'gpu', name: 'Tarjeta gráfica', required: true }, status: 'optional', optional: true, items: [], problems: [] },
  ];

  it('flags the current step and an invalid one without relying on color', () => {
    const markup = String(configStepper({ rows: [{ ...rows[0], status: 'invalid' }, rows[1]], current: 'gpu' }));
    assert.match(markup, /aria-current="step"/);
    assert.match(markup, /requiere reemplazo/);
    assert.match(markup, /opcional/);
  });

  it('disables the actions and says what is missing while the build is incomplete', () => {
    const overview = { rows: rows.map((r) => ({ ...r, items: [], problems: [] })), complete: false, missing: ['Fuente de poder', 'Gabinete'], issues: [], totalCents: 0, power: { estimatedW: 75, requiredW: 90, supplyW: null, state: 'none' }, budget: { state: 'none', percent: 0, remainingCents: 0 } };
    assert.equal(blockedReason(overview), 'Falta: Fuente de poder, Gabinete');
    const markup = String(buildSummary(overview, { budgetCents: null }));
    assert.match(markup, /data-action="cart" disabled/);
    assert.match(markup, /Falta: Fuente de poder, Gabinete/);
    assert.match(markup, /data-slot="cpu"/);
  });

  it('shows the ready ribbon and enables the actions when the build is complete (RF-18)', () => {
    const overview = { rows: rows.map((r) => ({ ...r, items: [], problems: [] })), complete: true, missing: [], issues: [], totalCents: 1000, power: { estimatedW: 75, requiredW: 90, supplyW: 500, state: 'ok' }, budget: { state: 'none', percent: 0, remainingCents: 0 } };
    const markup = String(buildSummary(overview, { budgetCents: null }));
    assert.match(markup, /¡Configuración lista!/);
    assert.doesNotMatch(markup, /data-action="cart" disabled/);
  });
});
