import { html } from '../lib/html.js';
import { render, delegate, announce } from '../lib/dom.js';
import { formatBs } from '../lib/format.js';
import { buildHref, ROUTES } from '../../shared/routes.js';
import { cartLine } from '../components/cart-line.js';
import { emptyState } from '../components/empty-state.js';
import { toastUndo, toastInfo } from '../components/toast.js';
import { totalsBox } from '../components/totals-box.js';
import { promoForm, promoMessage } from '../components/promo-form.js';

function summary(cart, promoError) {
  const proceed = cart.canCheckout
    ? html`<a class="btn btn--primary cart-summary__pay" href="${buildHref(ROUTES.checkout)}">Continuar al pago</a>`
    : html`<button type="button" class="btn btn--primary cart-summary__pay" disabled aria-describedby="cart-blocked">Continuar al pago</button>`;
  return html`
    <aside class="cart-summary" aria-label="Resumen del pedido">
      <h2>Resumen</h2>
      ${totalsBox(cart.totals, { promoCode: cart.promo?.code, itemCount: cart.count, freeFromCents: cart.freeFromCents })}
      ${promoForm({ promo: cart.promo, error: promoError })}
      ${cart.blockedReason ? html`<p class="cart-summary__blocked" id="cart-blocked">${cart.blockedReason}</p>` : ''}
      ${proceed}
    </aside>`;
}

function page(cart, promoError) {
  if (cart.items.length === 0) {
    return html`<h1 class="sr-only" tabindex="-1">Tu carrito</h1>${emptyState({
      title: 'Tu carrito está vacío',
      message: 'Agrega productos del catálogo para armar tu pedido.',
      iconName: 'shopping-cart',
      actionLabel: 'Ver el catálogo',
      actionHref: buildHref(ROUTES.catalog),
    })}`;
  }
  return html`
    <div class="cart-layout">
      <section class="cart-lines" aria-labelledby="cart-title">
        <header class="cart-lines__header">
          <h1 id="cart-title">Tu carrito (${cart.count})</h1>
          <button type="button" class="btn btn--ghost" data-clear>Vaciar</button>
        </header>
        <ul class="cart-lines__list">${cart.items.map(cartLine)}</ul>
        <a class="cart-continue" href="${buildHref(ROUTES.catalog)}">‹ Continuar comprando</a>
      </section>
      ${summary(cart, promoError)}
    </div>
    <div class="pay-bar">
      <span class="pay-bar__total">${formatBs(cart.totals.totalCents)}</span>
      ${cart.canCheckout
        ? html`<a class="btn btn--primary" href="${buildHref(ROUTES.checkout)}">Continuar al pago</a>`
        : html`<button type="button" class="btn btn--primary" disabled>Continuar al pago</button>`}
    </div>`;
}

/**
 * Cart view (RF-28..RF-30, RF-34..RF-36). Removing or emptying offers "Deshacer" instead of a dialog.
 * @param {{ cart: { summary: () => Promise<any>, applyPromo: (code: string) => Promise<any>, removePromo: () => void, changeQuantity: (id: string, qty: unknown) => Promise<void>, remove: (id: string) => { previous: any[] }, clear: () => { previous: any[] }, restore: (lines: any[]) => void } }} deps
 * @returns {import('../router.js').View}
 */
export function createCartView({ cart }) {
  /** @type {Array<() => void>} */
  let cleanups = [];
  let destroyed = false;
  /** Cause of the last code that was not accepted; cleared by the next successful action. */
  let promoError = null;
  /** Quantity clicks run one after another, so a fast double click reads the quantity the first one saved. */
  let queue = Promise.resolve();
  const enqueue = (task) => { queue = queue.then(task, task); return queue; };

  return {
    async render({ container: root }) {
      async function draw(focusSelector) {
        const data = await cart.summary();
        if (destroyed) return;
        render(root, page(data, promoError));
        if (focusSelector) /** @type {HTMLElement | null} */ (root.querySelector(focusSelector))?.focus();
      }
      await draw();

      const lineId = (el) => el.closest('[data-line]').getAttribute('data-line');
      const undoable = (message, { previous }) => {
        toastUndo(message, async () => {
          cart.restore(previous);
          await draw();
          announce('Cambio deshecho.');
        });
      };

      cleanups.push(delegate(root, 'click', '[data-qty]', (_, el) => {
        const id = lineId(el);
        const dir = el.getAttribute('data-qty') === 'inc' ? 1 : -1;
        return enqueue(async () => {
          const input = /** @type {HTMLInputElement | null} */ (root.querySelector(`[data-line="${id}"] [data-qty-input]`));
          if (!input) return;
          await cart.changeQuantity(id, Number(input.value) + dir);
          await draw(`[data-line="${id}"] [data-qty="${dir === 1 ? 'inc' : 'dec'}"]:not([disabled]), [data-line="${id}"] [data-qty-input]`);
        });
      }));
      cleanups.push(delegate(root, 'change', '[data-qty-input]', async (_, el) => {
        const id = lineId(el);
        await cart.changeQuantity(id, /** @type {HTMLInputElement} */ (el).value);
        await draw(`[data-line="${id}"] [data-qty-input]`);
      }));
      cleanups.push(delegate(root, 'submit', '[data-promo-form]', async (event, form) => {
        event.preventDefault();
        const result = await cart.applyPromo(new FormData(form).get('code'));
        promoError = result.ok ? null : promoMessage(result);
        if (result.ok) {
          const note = result.replaced ? `Código ${result.replaced} reemplazado por ${result.promotion.code}.` : `Código ${result.promotion.code} aplicado.`;
          toastInfo(note);
          announce(note);
        }
        await draw('#promo-code');
      }));
      cleanups.push(delegate(root, 'click', '[data-promo-remove]', async () => {
        cart.removePromo();
        promoError = null;
        await draw('#promo-code');
      }));
      cleanups.push(delegate(root, 'click', '[data-remove]', async (_, el) => {
        undoable('Quitado del carrito', cart.remove(el.getAttribute('data-remove')));
        await draw('h1');
      }));
      cleanups.push(delegate(root, 'click', '[data-clear]', async () => {
        undoable('Carrito vaciado', cart.clear());
        await draw('h1');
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
