import { html } from '../lib/html.js';
import { formatBs } from '../lib/format.js';

/**
 * Double slider plus two number fields (RF-10). `minBs` and `maxBs` are the applied values,
 * or null when that side is not limited. The track highlight is set by `syncPriceRange` because the
 * content security policy forbids inline styles.
 * @param {{ boundsMinBs: number, boundsMaxBs: number, minBs: number | null, maxBs: number | null }} props
 */
export function priceRange({ boundsMinBs, boundsMaxBs, minBs, maxBs }) {
  const low = minBs ?? boundsMinBs;
  const high = maxBs ?? boundsMaxBs;
  const invalid = low > high;
  return html`
    <fieldset class="filter-group price-range" data-price-range data-bounds-min="${boundsMinBs}" data-bounds-max="${boundsMaxBs}">
      <legend>Precio</legend>
      <div class="price-range__sliders">
        <div class="price-range__track" data-track></div>
        <input type="range" id="price-min-slider" data-price="min" min="${boundsMinBs}" max="${boundsMaxBs}" step="10" value="${Math.min(low, high)}" aria-label="Precio mínimo">
        <input type="range" id="price-max-slider" data-price="max" min="${boundsMinBs}" max="${boundsMaxBs}" step="10" value="${Math.max(low, high)}" aria-label="Precio máximo">
      </div>
      <p class="price-range__summary">${formatBs(boundsMinBs * 100)} – ${formatBs(boundsMaxBs * 100)}</p>
      <div class="price-range__fields">
        <label>Mínimo (Bs)
          <input type="number" id="price-min-number" data-price-field="min" inputmode="numeric" min="0" placeholder="${boundsMinBs}" value="${minBs ?? ''}" aria-describedby="price-error">
        </label>
        <label>Máximo (Bs)
          <input type="number" id="price-max-number" data-price-field="max" inputmode="numeric" min="0" placeholder="${boundsMaxBs}" value="${maxBs ?? ''}" aria-describedby="price-error">
        </label>
      </div>
      <p class="field-error" id="price-error" role="alert"${invalid ? '' : ' hidden'}>El precio mínimo no puede ser mayor que el máximo.</p>
    </fieldset>
  `;
}

/**
 * Positions the highlighted part of the slider track from the two slider values.
 * @param {ParentNode} root
 */
export function syncPriceRange(root) {
  const group = root.querySelector('[data-price-range]');
  if (!group) return;
  const min = Number(group.getAttribute('data-bounds-min'));
  const max = Number(group.getAttribute('data-bounds-max'));
  const [lowInput, highInput] = ['min', 'max'].map((side) => /** @type {HTMLInputElement} */ (group.querySelector(`[data-price="${side}"]`)));
  const span = Math.max(1, max - min);
  const from = ((Math.min(+lowInput.value, +highInput.value) - min) / span) * 100;
  const to = ((Math.max(+lowInput.value, +highInput.value) - min) / span) * 100;
  const track = /** @type {HTMLElement} */ (group.querySelector('[data-track]'));
  track.style.setProperty('--from', `${from}%`);
  track.style.setProperty('--to', `${to}%`);
}
