import { cartTotals } from '../../domain/pricing.js';
import { checkPromotion } from '../../domain/promotion.js';
import { toCents } from '../../domain/money.js';

/** Local calendar day as `AAAA-MM-DD`. */
export function todayKey(date) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Sum of list and final prices of the lines that can be bought, before any code (RF-31).
 * @param {{ items: any[] }} cart
 */
export function payableLines(cart) {
  return cart.items
    .filter((entry) => entry.status !== 'out' && entry.unit)
    .map((entry) => ({ priceCents: entry.unit.priceCents, finalPriceCents: entry.unit.finalPriceCents, qty: entry.qty }));
}

/**
 * The cart plus totals: product discounts, promo code, shipping and total (RF-31, RF-32).
 * A stored code that no longer qualifies (for example, a line was removed) is reported with its cause and
 * gives no discount, but it is not deleted silently.
 * @param {{ getCart: () => Promise<any>, cartRepo: import('../ports.js').CartRepository, catalog: import('../ports.js').CatalogRepository, clock: import('../ports.js').Clock }} deps
 */
export function makeGetCartSummary({ getCart, cartRepo, catalog, clock }) {
  return async function getCartSummary() {
    const [cart, promotions, settings] = await Promise.all([getCart(), catalog.getPromotions(), catalog.getSettings()]);
    const lines = payableLines(cart);
    const shipping = { flatCents: toCents(settings.shipping.flatCost), freeFromCents: toCents(settings.shipping.freeFrom) };
    const afterProduct = cartTotals({ lines, shipping }).afterProductDiscountsCents;

    const code = cartRepo.load().promoCode;
    let promo = null;
    let promoDiscountCents = 0;
    if (code) {
      const check = checkPromotion(promotions, code, { subtotalCents: afterProduct, today: todayKey(clock.now()) });
      promo = check.ok ? { code: check.promotion.code, applied: true, description: check.promotion.description } : { code, applied: false, rejection: check };
      if (check.ok) promoDiscountCents = check.discountCents;
    }
    return { ...cart, promo, totals: cartTotals({ lines, promoDiscountCents, shipping }), freeFromCents: shipping.freeFromCents };
  };
}
