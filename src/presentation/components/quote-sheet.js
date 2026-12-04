import { html } from '../lib/html.js';
import { formatBs, formatDate } from '../lib/format.js';

const cents = (amount) => Math.round(amount * 100);

/**
 * The quote document itself (RF-26): header with number and validity, detail per component, totals.
 * It is used on screen and inside the downloadable HTML, so it only relies on classes, not on the app shell.
 * @param {any} quote Stored quote.
 * @param {{ expired?: boolean }} [options]
 */
export function quoteSheet(quote, { expired = false } = {}) {
  return html`
    <article class="quote-sheet" aria-labelledby="quote-title">
      <header class="quote-sheet__head">
        <p class="quote-sheet__brand">Rojo Silicio</p>
        <div class="quote-sheet__meta">
          <h1 id="quote-title">Cotización <span class="quote-sheet__number">${quote.quoteNumber}</span></h1>
          <p>Fecha ${formatDate(quote.createdAt)}</p>
          <p>Válida hasta ${formatDate(quote.validUntil)} (${quote.validityDays} días)${expired ? html` <strong class="quote-sheet__expired">Vencida</strong>` : ''}</p>
        </div>
      </header>
      <p class="quote-sheet__build">Configuración: <strong>${quote.buildName}</strong></p>
      <table class="quote-sheet__table">
        <caption class="sr-only">Detalle de la cotización ${quote.quoteNumber}</caption>
        <thead>
          <tr><th scope="col">Componente</th><th scope="col">Descripción</th><th scope="col" class="num">Cant.</th><th scope="col" class="num">P. unit.</th><th scope="col" class="num">Dto.</th><th scope="col" class="num">Subtotal</th></tr>
        </thead>
        <tbody>
          ${quote.items.map((item) => html`
            <tr>
              <th scope="row">${item.categoryName}</th>
              <td>${item.name}</td>
              <td class="num">1</td>
              <td class="num">${formatBs(cents(item.unitPrice))}</td>
              <td class="num">${item.discount > 0 ? `${item.discount} %` : '—'}</td>
              <td class="num">${formatBs(cents(item.finalPrice))}</td>
            </tr>`)}
        </tbody>
      </table>
      <dl class="quote-sheet__totals">
        <div><dt>Subtotal</dt><dd>${formatBs(cents(quote.subtotal))}</dd></div>
        <div><dt>Descuentos</dt><dd>${quote.productDiscounts > 0 ? '−' : ''}${formatBs(cents(quote.productDiscounts))}</dd></div>
        <div class="quote-sheet__total"><dt>Total</dt><dd>${formatBs(cents(quote.total))}</dd></div>
      </dl>
      <p class="quote-sheet__note">Consumo estimado ${quote.estimatedPowerW} W. Precios en bolivianos, sin envío ni impuestos. Sujetos a disponibilidad.</p>
    </article>`;
}
