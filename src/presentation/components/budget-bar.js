import { html } from '../lib/html.js';
import { icon } from '../lib/icons.js';
import { formatBs } from '../lib/format.js';

/**
 * Budget bar (RF-23, RUI-04). Four states, each with icon and text (PROTOTIPADO §7.3). Going over only warns.
 * @param {{ state: 'none' | 'ok' | 'warning' | 'over', percent: number, remainingCents: number }} budget
 * @param {number | null} budgetCents
 */
export function budgetBar(budget, budgetCents) {
  const { state, percent, remainingCents } = budget;
  const message = {
    none: html`Define un presupuesto para controlar tu gasto`,
    ok: html`Te quedan <strong>${formatBs(remainingCents)}</strong>`,
    warning: html`Te acercas al límite: quedan <strong>${formatBs(remainingCents)}</strong>`,
    over: html`Excedes tu presupuesto por <strong>${formatBs(-remainingCents)}</strong>`,
  }[state];
  const iconName = { none: 'wallet', ok: 'wallet', warning: 'alert-triangle', over: 'x-circle' }[state];
  return html`
    <div class="budget budget--${state}">
      <div class="budget__head">
        <span class="budget__title">${icon(iconName)} Presupuesto${budgetCents ? html` <span class="budget__amount">${formatBs(budgetCents)}</span>` : ''}</span>
        <span class="budget__buttons"><button type="button" class="btn btn--ghost budget__edit" data-budget-edit>${budgetCents ? 'Cambiar' : 'Definir'}</button>
          ${budgetCents ? html`<button type="button" class="btn btn--ghost budget__edit" data-budget-clear>Quitar</button>` : ''}</span>
      </div>
      ${state === 'none' ? '' : html`<progress max="100" value="${Math.min(percent, 100)}" aria-label="Presupuesto usado: ${percent} %"></progress>`}
      <p class="budget__message">${message}${state === 'none' ? '' : html` <span class="budget__percent">(${percent} %)</span>`}</p>
    </div>`;
}
