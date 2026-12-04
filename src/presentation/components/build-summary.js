import { html } from '../lib/html.js';
import { icon } from '../lib/icons.js';
import { formatBs } from '../lib/format.js';
import { budgetBar } from './budget-bar.js';
import { powerMeter } from './power-meter.js';

const STATUS_ICON = { done: 'check', invalid: 'alert-triangle', empty: null, optional: null };
const STATUS_TEXT = { done: 'completo', invalid: 'requiere reemplazo', empty: 'vacío', optional: 'opcional' };

function slotRow({ category, status, items, problems }) {
  return html`
    <li class="slot slot--${status}">
      <button type="button" class="slot__go" data-step="${category.id}">
        <span class="slot__status" aria-hidden="true">${STATUS_ICON[status] ? icon(STATUS_ICON[status]) : '·'}</span>
        <span class="slot__name">${category.name}</span>
        <span class="sr-only">(${STATUS_TEXT[status]})</span>
      </button>
      <ul class="slot__drop" data-slot="${category.id}" data-empty-label="${status === 'optional' ? '(opcional)' : 'Suelta aquí'}">
        ${items.map((item) => html`<li class="slot__item" data-product-id="${item.id}">
          <span class="slot__item-name">${item.name}</span>
          <span class="slot__item-price">${formatBs(item.finalPriceCents)}</span>
          <button type="button" class="icon-button slot__remove" data-remove="${category.id}" data-remove-id="${item.id}" aria-label="Quitar ${item.name}">${icon('x')}</button>
        </li>`)}
      </ul>
      <p class="slot__cause" aria-hidden="true"></p>
      ${problems.length > 0 ? html`<ul class="slot__problems incompatible">${problems.map((text) => html`<li>${icon('x-circle')} <span>${text}</span></li>`)}</ul>` : ''}
    </li>`;
}

/** Why the actions are disabled (RF-18, PROTOTIPADO §7.3 point 7). */
export function blockedReason(overview) {
  if (overview.complete) return '';
  if (overview.missing.length > 0) return `Falta: ${overview.missing.join(', ')}`;
  return 'Resuelve las incompatibilidades para continuar.';
}

/**
 * Live summary (RF-22): slots as drop targets, budget, power, total and the three actions.
 * @param {any} overview Result of `getBuildOverview`.
 * @param {{ budgetCents: number | null }} props
 */
export function buildSummary(overview, { budgetCents }) {
  const reason = blockedReason(overview);
  const disabled = overview.complete ? '' : ' disabled';
  return html`
    <aside class="build-summary" id="build-summary" aria-label="Resumen en vivo">
      <button type="button" class="build-summary__toggle" data-summary-toggle aria-expanded="false" aria-controls="build-summary-body">
        <span>Total <strong>${formatBs(overview.totalCents)}</strong>${overview.budget.state === 'none' ? '' : html` · ${overview.budget.percent} %`}</span>
        <span class="build-summary__chevron" aria-hidden="true">${icon('chevron-up')}</span>
      </button>
      <div class="build-summary__body" id="build-summary-body">
        <h2>Resumen</h2>
        ${budgetBar(overview.budget, budgetCents)}
        <ul class="slots">${overview.rows.map(slotRow)}</ul>
        ${powerMeter(overview.power)}
        ${overview.complete ? html`<p class="ready" role="status">¡Configuración lista!</p>` : ''}
        <p class="build-summary__total"><span>Total</span><strong>${formatBs(overview.totalCents)}</strong></p>
        <div class="build-summary__actions">
          <button type="button" class="btn btn--primary" data-action="cart"${disabled} aria-describedby="build-blocked">Agregar al carrito</button>
          <button type="button" class="btn btn--secondary" data-action="quote"${disabled}>Cotizar</button>
          <button type="button" class="btn btn--secondary" data-action="save"${disabled}>Guardar</button>
        </div>
        ${reason ? html`<p class="build-summary__blocked" id="build-blocked">${reason}</p>` : ''}
      </div>
    </aside>`;
}
