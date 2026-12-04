import { html } from '../lib/html.js';
import { icon } from '../lib/icons.js';

/**
 * Quantity selector: − [n] + (RF-15). Limited to the effective stock; at the limit the "+" button is
 * disabled and "Máximo disponible" is announced.
 * @param {{ value: number, max: number, id?: string, label?: string }} props
 */
export function quantityInput({ value, max, id = 'quantity', label = 'Cantidad' }) {
  const atMax = value >= max;
  return html`
    <div class="quantity" data-quantity>
      <div class="quantity__control" role="group" aria-label="${label}">
        <button type="button" class="icon-button" data-qty="dec" aria-label="Disminuir cantidad"${value <= 1 ? ' disabled' : ''}>${icon('minus')}</button>
        <input type="number" id="${id}" class="quantity__input" data-qty-input inputmode="numeric" min="1" max="${max}" value="${value}" aria-label="${label} (máximo ${max})">
        <button type="button" class="icon-button" data-qty="inc" aria-label="Aumentar cantidad"${atMax ? ' disabled' : ''}>${icon('plus')}</button>
      </div>
      <p class="quantity__note" aria-live="polite">${atMax ? 'Máximo disponible' : ''}</p>
    </div>
  `;
}
