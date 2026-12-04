import { html } from '../lib/html.js';
import { render, delegate } from '../lib/dom.js';
import { formatBs } from '../lib/format.js';
import { emptyState } from '../components/empty-state.js';
import { totalsBox } from '../components/totals-box.js';
import { checkoutForm } from '../components/checkout-form.js';
import { toastWarning } from '../components/toast.js';
import { errorDialog } from '../lib/notify.js';
import { buildHref, ROUTES } from '../../shared/routes.js';
import { CHECKOUT_FIELDS, needsCard, validateCheckout, validateField } from '../../domain/checkout-validation.js';

const SIMULATION_MS = 1200;
const CARD_FIELDS = ['cardNumber', 'expiry', 'cvv'];

/** Read-only cart lines with the totals box (RF-40). */
function orderSummary(cart) {
  return html`
    <section class="checkout-section checkout-summary" aria-labelledby="co-summary">
      <h2 id="co-summary"><span class="checkout-step">1</span> Resumen de tu pedido</h2>
      <ul class="order-items">
        ${cart.items.map((entry) => html`
          <li class="order-items__line">
            <div class="order-items__main">
              <span class="order-items__name">${entry.name}</span>
              <span class="order-items__qty">× ${entry.qty}</span>
              <span class="order-items__total">${formatBs(entry.lineCents)}</span>
            </div>
            ${entry.type === 'build' ? html`
              <details class="order-items__parts">
                <summary>Ver componentes (${entry.components.length})</summary>
                <ul>${entry.components.map((part) => html`<li><span>${part.item?.name ?? part.id}</span><span>${part.item ? formatBs(part.item.finalPriceCents) : ''}</span></li>`)}</ul>
              </details>` : ''}
          </li>`)}
      </ul>
      ${totalsBox(cart.totals, { promoCode: cart.promo?.applied ? cart.promo.code : null, itemCount: cart.count, freeFromCents: cart.freeFromCents, showShippingBar: false })}
      <a class="checkout-back" href="${buildHref(ROUTES.cart)}">‹ Volver al carrito</a>
    </section>`;
}

/**
 * Checkout view (RF-37..RF-41, RUI-03). Validates on blur and on submit; "Comprar ahora" is disabled while the
 * purchase is simulated, so it cannot be sent twice. Card data stays in the form: it is never stored.
 * @param {{ getSummary: () => Promise<any>, placeOrder: (form: any) => Promise<any>, wait?: (ms: number) => Promise<void>, now?: () => Date }} deps
 * @returns {import('../router.js').View}
 */
export function createCheckoutView({ getSummary, placeOrder, wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), now = () => new Date() }) {
  /** @type {Array<() => void>} */
  let cleanups = [];
  let destroyed = false;
  return {
    async render({ container: root, router }) {
      const cart = await getSummary();
      if (cart.items.length === 0) {
        render(root, html`<h1 class="sr-only" tabindex="-1">Finalizar compra</h1>${emptyState({
          title: 'Tu carrito está vacío',
          message: 'Agrega productos para poder pagar.',
          iconName: 'shopping-cart',
          actionLabel: 'Ver el catálogo',
          actionHref: buildHref(ROUTES.catalog),
        })}`);
        return;
      }
      if (!cart.canCheckout) {
        render(root, html`<h1 class="sr-only" tabindex="-1">Finalizar compra</h1>${emptyState({
          title: 'Revisa tu carrito',
          message: cart.blockedReason ?? 'Hay productos que ya no están disponibles.',
          iconName: 'alert-triangle',
          actionLabel: 'Volver al carrito',
          actionHref: buildHref(ROUTES.cart),
        })}`);
        return;
      }

      render(root, html`
        <header class="view-header"><h1>Finalizar compra</h1></header>
        <div class="checkout-layout">
          ${orderSummary(cart)}
          ${checkoutForm()}
        </div>
        <div class="pay-bar">
          <span class="pay-bar__total">${formatBs(cart.totals.totalCents)}</span>
          <button type="submit" form="checkout-form" class="btn btn--primary" data-buy>Comprar ahora</button>
        </div>`);

      const form = /** @type {HTMLFormElement} */ (root.querySelector('#checkout-form'));
      const summaryBox = /** @type {HTMLElement} */ (root.querySelector('#checkout-errors'));
      let busy = false;

      const values = () => {
        const data = new FormData(form);
        return Object.fromEntries(CHECKOUT_FIELDS.map((name) => [name, String(data.get(name) ?? '')]));
      };
      const inputOf = (name) => /** @type {HTMLInputElement | null} */ (form.querySelector(`[name="${name}"]`));
      const errorSlot = (name) => /** @type {HTMLElement} */ (root.querySelector(`#err-${name}`));

      function showError(name, message) {
        const slot = errorSlot(name);
        slot.textContent = message ?? '';
        slot.hidden = !message;
        inputOf(name)?.setAttribute('aria-invalid', message ? 'true' : 'false');
        if (name === 'method') form.querySelectorAll('[name="method"]').forEach((el) => el.setAttribute('aria-invalid', message ? 'true' : 'false'));
      }
      const clearErrors = () => {
        CHECKOUT_FIELDS.forEach((name) => showError(name, null));
        summaryBox.hidden = true;
      };
      function applyErrors(errors) {
        CHECKOUT_FIELDS.forEach((name) => showError(name, errors[name] ?? null));
        const names = Object.keys(errors);
        if (names.length === 0) return;
        summaryBox.textContent = `Corrige ${names.length} ${names.length === 1 ? 'campo' : 'campos'} para continuar.`;
        summaryBox.hidden = false;
        const first = names[0] === 'method' ? form.querySelector('[name="method"]') : inputOf(names[0]);
        /** @type {HTMLElement | null} */ (first)?.focus();
      }

      function setBusy(value) {
        busy = value;
        root.querySelectorAll('[data-buy]').forEach((el) => {
          /** @type {HTMLButtonElement} */ (el).disabled = value;
          el.textContent = value ? 'Procesando…' : 'Comprar ahora';
        });
        form.setAttribute('aria-busy', String(value));
      }

      function showMethod(method) {
        root.querySelectorAll('[data-pay-panel]').forEach((panel) => {
          const wanted = needsCard(method) ? 'card' : method;
          /** @type {HTMLElement} */ (panel).hidden = panel.getAttribute('data-pay-panel') !== wanted;
        });
        if (!needsCard(method)) CARD_FIELDS.forEach((name) => showError(name, null));
      }

      cleanups.push(delegate(root, 'change', '[name="method"]', (_, el) => showMethod(/** @type {HTMLInputElement} */ (el).value)));
      cleanups.push(delegate(root, 'input', '[name="cardNumber"]', (_, el) => {
        const input = /** @type {HTMLInputElement} */ (el);
        input.value = input.value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})(?=.)/g, '$1 ');
      }));
      cleanups.push(delegate(root, 'input', '[name="expiry"]', (event, el) => {
        const input = /** @type {HTMLInputElement} */ (el);
        const typed = input.value.replace(/\D/g, '').slice(0, 4);
        const deleting = /** @type {InputEvent} */ (event).inputType === 'deleteContentBackward';
        input.value = typed.length > 2 || (typed.length === 2 && !deleting) ? `${typed.slice(0, 2)}/${typed.slice(2)}` : typed;
      }));
      cleanups.push(delegate(root, 'input', '[name="phone"]', (_, el) => {
        const input = /** @type {HTMLInputElement} */ (el);
        input.value = input.value.replace(/\D/g, '').slice(0, 8);
      }));
      cleanups.push(delegate(root, 'input', '[name="cvv"]', (_, el) => {
        const input = /** @type {HTMLInputElement} */ (el);
        input.value = input.value.replace(/\D/g, '').slice(0, 4);
      }));
      cleanups.push(delegate(root, 'focusout', '[data-field]:not([name="method"])', (_, el) => {
        const name = el.getAttribute('name');
        showError(name, validateField(/** @type {any} */ (name), values(), now()));
      }));

      cleanups.push(delegate(root, 'submit', '#checkout-form', async (event) => {
        event.preventDefault();
        if (busy) return;
        const form_ = values();
        const checked = validateCheckout(form_, now());
        if (!checked.ok) {
          applyErrors(checked.errors);
          return;
        }
        clearErrors();
        setBusy(true);
        await wait(SIMULATION_MS);
        // The person left during the simulated wait: nothing is bought without them there.
        if (destroyed) return;
        let result;
        try {
          result = await placeOrder(form_);
        } finally {
          // Card data is dropped as soon as the purchase has been attempted.
          CARD_FIELDS.forEach((name) => { const input = inputOf(name); if (input) input.value = ''; });
        }
        if (result.ok) {
          router.navigate(buildHref(ROUTES.order, { orderNumber: result.orderNumber }));
          return;
        }
        setBusy(false);
        if (result.reason === 'invalid') applyErrors(result.errors);
        else if (result.reason === 'storage') errorDialog({ title: 'No pudimos guardar tu pedido', text: result.message });
        else {
          toastWarning(result.message);
          router.navigate(buildHref(ROUTES.cart));
        }
      }));
      return undefined;
    },
    destroy() {
      destroyed = true;
      cleanups.forEach((cleanup) => cleanup());
      cleanups = [];
    },
  };
}
