import { html } from '../lib/html.js';
import { icon } from '../lib/icons.js';
import { configStepper } from '../components/config-stepper.js';
import { componentOption, skipOption } from '../components/component-option.js';
import { buildSummary } from '../components/build-summary.js';
import { savedBuilds } from '../components/saved-builds.js';
import { presetsPicker } from '../components/presets-picker.js';

const SORT_LABELS = [['precio-asc', 'Precio: menor a mayor'], ['precio-desc', 'Precio: mayor a menor'], ['nombre', 'Nombre']];
const SKIP_LABELS = { gpu: 'Usar gráficos integrados', cooler: 'Usar el cooler incluido' };

/** Banner after changing an earlier component (RF-21). */
function invalidBanner(overview, changedName) {
  if (overview.invalid.length === 0) return '';
  const names = overview.rows.filter((row) => overview.invalid.includes(row.category.id)).map((row) => row.category.name);
  return html`
    <div class="banner banner--error" role="alert">
      <p>${changedName ? html`Cambiaste «${changedName}». ` : ''}<strong>${names.length} ${names.length === 1 ? 'componente ya no es compatible' : 'componentes ya no son compatibles'}</strong>: ${names.join(', ')}.</p>
      <button type="button" class="btn btn--secondary" data-review>Revisar</button>
    </div>`;
}

/**
 * Configurator page (RF-17..RF-23, RUI-09, RUI-11).
 * @param {{ overview: any, step: any, current: string, sort: string, budgetCents: number | null, tags: Record<string, string>, changedName: string | null, saved: Parameters<typeof savedBuilds>[0], draftName: string, presets?: Parameters<typeof presetsPicker>[0]['items'] }} props
 */
export function configuratorPage({ overview, step, current, sort, budgetCents, tags, changedName, saved, draftName, presets = [] }) {
  const { category, constraints, optional, options } = step;
  const index = overview.rows.findIndex((row) => row.category.id === current);
  const row = overview.rows[index];
  const multiple = category.multiple;
  const skipLabel = SKIP_LABELS[current];
  const hasSkip = Boolean(skipLabel) && optional;
  return html`
    <header class="view-header">
      <h1>Armar mi PC</h1>
      ${draftName ? html`<p class="view-header__sub">Editando «${draftName}»</p>` : ''}
      <div class="view-header__actions">
        ${savedBuilds(saved)}
        <button type="button" class="btn btn--ghost" data-new${overview.anyChosen || draftName ? '' : ' disabled'}>Nueva configuración</button>
      </div>
    </header>
    ${presetsPicker({ items: presets })}
    ${invalidBanner(overview, changedName)}
    ${configStepper({ rows: overview.rows, current })}
    <div class="configurator">
      <section class="step-panel" aria-labelledby="step-title">
        <h2 id="step-title" tabindex="-1">Paso ${index + 1} de ${overview.rows.length} · ${category.name}</h2>
        ${constraints.length > 0 ? html`<p class="step-panel__constraints">Compatible con: ${constraints.join(' · ')}</p>` : ''}
        ${multiple ? html`<p class="step-panel__note">Puedes elegir varias unidades; con una basta para completar el paso.</p>` : ''}
        ${row.problems.length > 0 ? html`<ul class="incompatible step-panel__problems">${row.problems.map((text) => html`<li>${icon('x-circle')} <span>${text} Elige otra opción.</span></li>`)}</ul>` : ''}
        <div class="step-panel__toolbar">
          <label for="step-sort">Ordenar</label>
          <select id="step-sort" data-sort>${SORT_LABELS.map(([value, label]) => html`<option value="${value}"${value === sort ? ' selected' : ''}>${label}</option>`)}</select>
        </div>
        <ul class="options">
          ${hasSkip ? skipOption({ label: skipLabel, selected: row.items.length === 0 }) : ''}
          ${options.map((option) => componentOption(option, { tags, multiple }))}
        </ul>
        <nav class="step-panel__nav" aria-label="Cambiar de paso">
          <button type="button" class="btn btn--secondary" data-prev${index === 0 ? ' disabled' : ''}>‹ Anterior</button>
          ${optional && row.items.length === 0 && index < overview.rows.length - 1 ? html`<button type="button" class="btn btn--ghost" data-next>Omitir</button>` : ''}
          <button type="button" class="btn btn--primary" data-next${index === overview.rows.length - 1 ? ' hidden' : ''}>Siguiente ›</button>
        </nav>
      </section>
      ${buildSummary(overview, { budgetCents })}
    </div>`;
}
