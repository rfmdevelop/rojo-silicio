import { html } from '../lib/html.js';
import { formatBs } from '../lib/format.js';

/**
 * Free-shipping progress: a native `<progress>` (no inline styles under the CSP) and a message (PROTOTIPADO §7.6).
 * @param {{ freeShipping: boolean, freeShippingMissingCents: number }} totals
 * @param {number} freeFromCents
 * @param {number} afterPromoCents
 */
function shippingBar(totals, freeFromCents, afterPromoCents) {
  if (totals.freeShipping) return html`<p class="shipping-bar is-free">¡Envío gratis!</p>`;
  return html`
    <p class="shipping-bar">
      <label for="shipping-progress">Te faltan ${formatBs(totals.freeShippingMissingCents)} para envío gratis</label>
      <progress id="shipping-progress" max="${freeFromCents}" value="${Math.max(0, afterPromoCents)}"></progress>
    </p>`;
}

/**
 * Totals box (RF-31, RF-40): subtotal, product discounts, code, shipping and total.
 * @param {{ subtotalCents: number, productDiscountsCents: number, promoDiscountCents: number, shippingCents: number, freeShipping: boolean, freeShippingMissingCents: number, afterProductDiscountsCents: number, totalCents: number }} totals
 * @param {{ promoCode?: string | null, itemCount: number, freeFromCents: number, showShippingBar?: boolean }} options
 */
export function totalsBox(totals, { promoCode, itemCount, freeFromCents, showShippingBar = true }) {
  const afterPromo = totals.afterProductDiscountsCents - totals.promoDiscountCents;
  return html`
    <dl class="totals">
      <div><dt>Subtotal (${itemCount} ${itemCount === 1 ? 'artículo' : 'artículos'})</dt><dd>${formatBs(totals.subtotalCents)}</dd></div>
      ${totals.productDiscountsCents > 0 ? html`<div class="totals__discount"><dt>Descuentos</dt><dd>−${formatBs(totals.productDiscountsCents)}</dd></div>` : ''}
      ${totals.promoDiscountCents > 0 ? html`<div class="totals__discount"><dt>Cupón <span class="totals__code">${promoCode}</span></dt><dd>−${formatBs(totals.promoDiscountCents)}</dd></div>` : ''}
      <div><dt>Envío</dt><dd>${totals.freeShipping ? 'Gratis' : formatBs(totals.shippingCents)}</dd></div>
      <div class="totals__total"><dt>Total</dt><dd>${formatBs(totals.totalCents)}</dd></div>
    </dl>
    ${showShippingBar ? shippingBar(totals, freeFromCents, afterPromo) : ''}
  `;
}
