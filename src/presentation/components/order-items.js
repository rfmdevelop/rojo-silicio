import { html } from '../lib/html.js';
import { formatBs } from '../lib/format.js';
import { toCents } from '../../domain/money.js';

/**
 * Lines of an order snapshot (RF-40, RF-42); a bundle expands to show its components.
 * @param {any[]} items `order.items`
 */
export function orderItems(items) {
  return html`
    <ul class="order-items">
      ${items.map((item) => html`
        <li class="order-items__line">
          <div class="order-items__main">
            <span class="order-items__name">${item.name}</span>
            <span class="order-items__qty">× ${item.qty}</span>
            <span class="order-items__total">${formatBs(toCents(item.lineTotal))}</span>
          </div>
          ${item.type === 'build' ? html`
            <details class="order-items__parts">
              <summary>Ver componentes (${item.components.length})</summary>
              <ul>${item.components.map((part) => html`<li><span>${part.name}</span><span>${formatBs(toCents(part.finalPrice))}</span></li>`)}</ul>
            </details>` : ''}
        </li>`)}
    </ul>`;
}

/**
 * Totals of an order snapshot, same rows as the cart summary (RF-40).
 * @param {any} order
 */
export function orderTotals(order) {
  const { totals, promo } = order;
  return html`
    <dl class="totals">
      <div><dt>Subtotal</dt><dd>${formatBs(toCents(totals.subtotal))}</dd></div>
      ${totals.productDiscounts > 0 ? html`<div class="totals__discount"><dt>Descuentos</dt><dd>−${formatBs(toCents(totals.productDiscounts))}</dd></div>` : ''}
      ${totals.promoDiscount > 0 ? html`<div class="totals__discount"><dt>Cupón <span class="totals__code">${promo?.code}</span></dt><dd>−${formatBs(toCents(totals.promoDiscount))}</dd></div>` : ''}
      <div><dt>Envío</dt><dd>${totals.shipping === 0 ? 'Gratis' : formatBs(toCents(totals.shipping))}</dd></div>
      <div class="totals__total"><dt>Total</dt><dd>${formatBs(toCents(totals.total))}</dd></div>
    </dl>`;
}
