import { html, raw } from '../lib/html.js';
import { icon } from '../lib/icons.js';
import { PAYMENT_LABELS } from '../lib/payment-labels.js';

/** Illustrative QR-like pattern (not scannable): a fixed grid of squares. */
const QR_ROWS = ['111111101011001111111', '100000101100101000001', '101110100110101011101', '101110101011001011101', '101110100101101011101', '100000101010101000001', '111111101010101111111', '000000000111000000000', '110101111001101011010', '001011010110010100101', '110110101001111011000', '010011001110001101011', '101101110101110010101', '000000001010011000110', '111111100110101010011', '100000100001010110100', '101110101111001011011', '101110101000110100101', '101110100111011110000', '100000101010100011001', '111111101101101001011'];
const QR_SVG = raw(`<svg class="pay-qr" viewBox="0 0 21 21" role="img" aria-label="Código QR ilustrativo" shape-rendering="crispEdges">${QR_ROWS.map((row, y) => [...row].map((bit, x) => (bit === '1' ? `<rect x="${x}" y="${y}" width="1" height="1"/>` : '')).join('')).join('')}</svg>`);

/** A labelled input with its error slot, wired with `aria-describedby` (PROTOTIPADO §7.7). */
function field({ name, label, type = 'text', autocomplete, inputmode, placeholder = '', maxlength, wide = false }) {
  return html`
    <div class="field${wide ? ' field--wide' : ''}">
      <label for="co-${name}">${label} <span aria-hidden="true">*</span></label>
      <input id="co-${name}" name="${name}" type="${type}" autocomplete="${autocomplete}" inputmode="${inputmode ?? 'text'}"
        placeholder="${placeholder}" maxlength="${maxlength ?? 120}" required aria-required="true" aria-invalid="false" aria-describedby="err-${name}" data-field="${name}">
      <p class="field__error" id="err-${name}" hidden></p>
    </div>`;
}

/**
 * Delivery and payment form (RF-37, RF-39, RUI-03). It is rendered once; the view shows or hides the payment
 * panels and the errors without redrawing, so what the person typed is never lost.
 */
export function checkoutForm() {
  return html`
    <form id="checkout-form" class="checkout-form" novalidate data-checkout>
      <p class="checkout-form__summary banner banner--error" id="checkout-errors" role="alert" tabindex="-1" hidden></p>
      <section class="checkout-section" aria-labelledby="co-delivery">
        <h2 id="co-delivery"><span class="checkout-step">2</span> Datos de entrega</h2>
        <div class="field-grid">
          ${field({ name: 'fullName', label: 'Nombre completo', autocomplete: 'name', wide: true })}
          ${field({ name: 'phone', label: 'Teléfono', type: 'tel', autocomplete: 'tel-national', inputmode: 'numeric', placeholder: '70123456', maxlength: 8 })}
          ${field({ name: 'email', label: 'Correo electrónico', type: 'email', autocomplete: 'email', inputmode: 'email', placeholder: 'nombre@dominio.com' })}
          ${field({ name: 'city', label: 'Ciudad', autocomplete: 'address-level2' })}
          ${field({ name: 'address', label: 'Dirección', autocomplete: 'street-address' })}
        </div>
      </section>
      <section class="checkout-section" aria-labelledby="co-payment">
        <h2 id="co-payment"><span class="checkout-step">3</span> Pago (simulado)</h2>
        <fieldset class="pay-methods">
          <legend class="sr-only">Método de pago</legend>
          ${Object.entries(PAYMENT_LABELS).map(([value, label], index) => html`
            <label class="pay-method" data-method-card>
              <input type="radio" name="method" value="${value}" data-field="method"${index === 0 ? ' checked' : ''}>
              <span>${label}</span>
            </label>`)}
        </fieldset>
        <p class="field__error" id="err-method" hidden></p>
        <div class="pay-panel" data-pay-panel="card">
          ${field({ name: 'cardNumber', label: 'Número de tarjeta', autocomplete: 'cc-number', inputmode: 'numeric', placeholder: '#### #### #### ####', maxlength: 19, wide: true })}
          <div class="field-grid">
            ${field({ name: 'expiry', label: 'Expira (MM/AA)', autocomplete: 'cc-exp', inputmode: 'numeric', placeholder: 'MM/AA', maxlength: 5 })}
            <div class="field">
              <label for="co-cvv">CVV <span aria-hidden="true">*</span></label>
              <input id="co-cvv" name="cvv" type="password" autocomplete="cc-csc" inputmode="numeric" placeholder="###" maxlength="4"
                required aria-required="true" aria-invalid="false" aria-describedby="err-cvv" data-field="cvv">
              <p class="field__error" id="err-cvv" hidden></p>
            </div>
          </div>
        </div>
        <div class="pay-panel" data-pay-panel="paypal" hidden>
          <p class="pay-note">${icon('info')} Serás redirigido a PayPal (simulado). No se realiza ningún cobro.</p>
        </div>
        <div class="pay-panel" data-pay-panel="qr" hidden>
          <p class="pay-note">${icon('info')} Escanea para pagar (simulado).</p>
          ${QR_SVG}
        </div>
        <p class="pay-note pay-note--privacy">${icon('info')} No guardamos datos de tarjeta.</p>
      </section>
      <button type="submit" class="btn btn--primary checkout-form__buy" data-buy>Comprar ahora</button>
      <p class="checkout-form__simulated">Compra simulada: no se realiza ningún cobro.</p>
    </form>`;
}
