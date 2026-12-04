import { checkPromotion, normalizeCode } from '../../domain/promotion.js';
import { cartTotals } from '../../domain/pricing.js';
import { todayKey, payableLines } from './get-cart-summary.js';
import { toCents } from '../../domain/money.js';

/**
 * Validates and stores a promo code. Only one code per order: a valid one replaces the previous (REQUERIMIENTOS §4.2.3).
 * A rejected code is not stored and the result explains why (RF-32).
 * @param {{ getCart: () => Promise<any>, cartRepo: import('../ports.js').CartRepository, catalog: import('../ports.js').CatalogRepository, clock: import('../ports.js').Clock }} deps
 */
export function makeApplyPromoCode({ getCart, cartRepo, catalog, clock }) {
  /**
   * @param {string} code
   * @returns {Promise<ReturnType<typeof checkPromotion> & { replaced?: string | null }>}
   */
  return async function applyPromoCode(code) {
    const [cart, promotions, settings] = await Promise.all([getCart(), catalog.getPromotions(), catalog.getSettings()]);
    const shipping = { flatCents: toCents(settings.shipping.flatCost), freeFromCents: toCents(settings.shipping.freeFrom) };
    const { afterProductDiscountsCents } = cartTotals({ lines: payableLines(cart), shipping });
    const check = checkPromotion(promotions, code, { subtotalCents: afterProductDiscountsCents, today: todayKey(clock.now()) });
    if (!check.ok) return check;
    const stored = cartRepo.load();
    const replaced = stored.promoCode && normalizeCode(stored.promoCode) !== normalizeCode(check.promotion.code) ? stored.promoCode : null;
    cartRepo.save({ ...stored, promoCode: check.promotion.code });
    return { ...check, replaced };
  };
}

/**
 * Removes the promo code from the cart.
 * @param {{ cartRepo: import('../ports.js').CartRepository }} deps
 */
export function makeRemovePromoCode({ cartRepo }) {
  return function removePromoCode() {
    cartRepo.save({ ...cartRepo.load(), promoCode: null });
  };
}
