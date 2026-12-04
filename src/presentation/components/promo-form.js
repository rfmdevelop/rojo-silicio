import { html } from '../lib/html.js';
import { icon } from '../lib/icons.js';
import { formatBs, formatDate } from '../lib/format.js';

/**
 * Spanish explanation of a rejected code (RF-32).
 * @param {{ reason: string, code: string, validUntil?: string, validFrom?: string, minCents?: number, missingCents?: number }} rejection
 */
export function promoMessage(rejection) {
  switch (rejection.reason) {
    case 'empty': return 'Escribe un código promocional.';
    case 'unknown': return `El código ${rejection.code} no existe.`;
    case 'expired': return `El código ${rejection.code} venció el ${formatDate(rejection.validUntil)}.`;
    case 'not-yet': return `El código ${rejection.code} estará vigente desde el ${formatDate(rejection.validFrom)}.`;
    case 'minimum': return `Requiere una compra mínima de ${formatBs(rejection.minCents)}; te faltan ${formatBs(rejection.missingCents)}.`;
    default: return 'No pudimos aplicar el código.';
  }
}

/**
 * Promo code form with its three states: empty, applied (chip with ×) and rejected with the cause (PROTOTIPADO §7.6).
 * @param {{ promo: { code: string, applied: boolean, rejection?: any } | null, error?: string | null }} props
 * `error` is the cause of the last attempt that was not accepted.
 */
export function promoForm({ promo, error = null }) {
  const message = error ?? (promo && !promo.applied ? `El código ${promo.code} ya no aplica: ${promoMessage(promo.rejection)}` : null);
  return html`
    <form class="promo-form" data-promo-form novalidate>
      <label for="promo-code">Código promocional</label>
      ${promo ? html`
        <p class="promo-chip${promo.applied ? '' : ' is-rejected'}">
          <span class="promo-chip__code">${promo.code}</span>
          <button type="button" class="icon-button" data-promo-remove aria-label="Quitar código ${promo.code}">${icon('x')}</button>
        </p>` : ''}
      <div class="promo-form__row">
        <input id="promo-code" name="code" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false"
          aria-invalid="${message ? 'true' : 'false'}" aria-describedby="promo-message" placeholder="${promo ? 'Probar otro código' : 'Escribe tu código'}">
        <button type="submit" class="btn btn--secondary">Aplicar</button>
      </div>
      <p class="promo-form__message" id="promo-message" role="status">${message ?? ''}</p>
    </form>`;
}
