import { percentOf, toCents } from './money.js';

/**
 * Promo codes compare without case or surrounding spaces (MODELADO §6).
 * @param {string} code
 */
export const normalizeCode = (code) => String(code ?? '').trim().toUpperCase();

/**
 * Checks a promo code against the current cart (RF-32, REQUERIMIENTOS §4.2).
 * The minimum is measured on the subtotal after product discounts. On rejection `reason` says why and
 * carries the data the message needs; the wording belongs to the presentation layer.
 * @param {any[]} promotions Entries of `promotions.json`.
 * @param {string} code
 * @param {{ subtotalCents: number, today: string }} context `today` is `AAAA-MM-DD`, inclusive validity.
 * @returns {{ ok: true, promotion: any, discountCents: number } |
 *   { ok: false, reason: 'empty' | 'unknown', code: string } |
 *   { ok: false, reason: 'expired', code: string, validUntil: string } |
 *   { ok: false, reason: 'not-yet', code: string, validFrom: string } |
 *   { ok: false, reason: 'minimum', code: string, minCents: number, missingCents: number }}
 */
export function checkPromotion(promotions, code, { subtotalCents, today }) {
  const normalized = normalizeCode(code);
  if (normalized === '') return { ok: false, reason: 'empty', code: normalized };
  const promotion = promotions.find((p) => normalizeCode(p.code) === normalized);
  if (!promotion) return { ok: false, reason: 'unknown', code: normalized };
  if (today > promotion.validUntil) return { ok: false, reason: 'expired', code: promotion.code, validUntil: promotion.validUntil };
  if (today < promotion.validFrom) return { ok: false, reason: 'not-yet', code: promotion.code, validFrom: promotion.validFrom };
  const minCents = toCents(promotion.minSubtotal);
  if (subtotalCents < minCents) {
    return { ok: false, reason: 'minimum', code: promotion.code, minCents, missingCents: minCents - subtotalCents };
  }
  return { ok: true, promotion, discountCents: promotionDiscount(promotion, subtotalCents) };
}

/**
 * Discount in cents of a code over the subtotal with product discounts; never above that subtotal (MODELADO §10.4).
 * @param {{ type: 'percent' | 'fixed', value: number }} promotion
 * @param {number} subtotalCents
 */
export function promotionDiscount(promotion, subtotalCents) {
  const raw = promotion.type === 'percent' ? percentOf(subtotalCents, promotion.value) : toCents(promotion.value);
  return Math.min(raw, subtotalCents);
}
