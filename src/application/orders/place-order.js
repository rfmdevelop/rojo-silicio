import { dateKey } from '../../domain/dates.js';
import { nextDocumentNumber } from '../../domain/document-number.js';
import { validateCheckout } from '../../domain/checkout-validation.js';
import { buildOrder, soldUnits } from '../../domain/order.js';
import { normalizeCode } from '../../domain/promotion.js';

/**
 * Confirms the simulated purchase (RF-41, MODELADO §10.7). Steps: recheck the cart against the current stock,
 * validate the form, build the order snapshot, number it, store it, add the sold stock (bundles expanded) and
 * empty the cart. If a write fails, the ones already done are undone, so nothing half-saved remains.
 * Card data is validated and then dropped: only the payment method reaches the order (RF-39).
 * @param {{ getCartSummary: () => Promise<any>, cartRepo: import('../ports.js').CartRepository, orders: import('../ports.js').OrderRepository & { remove: (orderNumber: string) => void }, soldStock: import('../ports.js').SoldStockRepository, catalog: import('../ports.js').CatalogRepository, clock: import('../ports.js').Clock }} deps
 */
export function makePlaceOrder({ getCartSummary, cartRepo, orders, soldStock, catalog, clock }) {
  /**
   * @param {import('../../domain/checkout-validation.js').CheckoutForm} form
   * @returns {Promise<{ ok: true, orderNumber: string } | { ok: false, reason: 'empty' | 'cart' | 'invalid' | 'storage', message?: string, errors?: Record<string, string> }>}
   */
  return async function placeOrder(form) {
    const cart = await getCartSummary();
    if (cart.items.length === 0) return { ok: false, reason: 'empty', message: 'Tu carrito está vacío.' };
    if (!cart.canCheckout) return { ok: false, reason: 'cart', message: cart.blockedReason ?? 'Revisa tu carrito antes de pagar.' };

    const now = clock.now();
    const checked = validateCheckout(form, now);
    if (!checked.ok) return { ok: false, reason: 'invalid', errors: checked.errors };

    const payable = cart.items.filter((entry) => entry.status === 'ok' && entry.unit);
    const promotions = await catalog.getPromotions();
    const settings = await catalog.getSettings();
    const applied = cart.promo?.applied ? promotions.find((p) => normalizeCode(p.code) === normalizeCode(cart.promo.code)) : null;
    const order = buildOrder({
      orderNumber: nextDocumentNumber(settings.order.prefix, now, orders.lastSequence(dateKey(now))),
      now,
      entries: payable,
      totals: cart.totals,
      promo: applied ? { code: applied.code, type: applied.type, value: applied.value } : null,
      delivery: /** @type {any} */ (form),
      method: /** @type {string} */ (form.method),
    });
    const units = soldUnits(payable);
    const previousCart = cartRepo.load();

    const done = [];
    try {
      orders.save(order);
      done.push('order');
      soldStock.add(units);
      done.push('stock');
      cartRepo.save({ lines: [], promoCode: null });
    } catch (error) {
      console.error('Placing the order failed, undoing partial writes', error);
      try {
        if (done.includes('stock')) soldStock.add(units.map(({ productId, qty }) => ({ productId, qty: -qty })));
        if (done.includes('order')) orders.remove(order.orderNumber);
        cartRepo.save(previousCart);
      } catch (undoError) {
        console.error('Undo after a failed order also failed', undoError);
      }
      return { ok: false, reason: 'storage', message: error?.name === 'StorageError' ? error.message : 'No pudimos guardar tu pedido. Intenta de nuevo.' };
    }
    return { ok: true, orderNumber: order.orderNumber };
  };
}
