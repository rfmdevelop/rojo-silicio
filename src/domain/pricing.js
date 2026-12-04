import { percentOf, toCents } from './money.js';

/**
 * Price after the product's own discount, in cents (REQUERIMIENTOS §4.2.1).
 * @param {number} priceCents List price.
 * @param {number} [discountPercent] 0 to 100.
 * @returns {number}
 */
export function discountedPriceCents(priceCents, discountPercent = 0) {
  return priceCents - percentOf(priceCents, discountPercent);
}

/**
 * List and final price of a catalog product, in cents.
 * @param {{ price: number, discount?: number }} product
 * @returns {{ priceCents: number, finalPriceCents: number, hasDiscount: boolean }}
 */
export function productPrices(product) {
  const priceCents = toCents(product.price);
  const finalPriceCents = discountedPriceCents(priceCents, product.discount ?? 0);
  return { priceCents, finalPriceCents, hasDiscount: finalPriceCents < priceCents };
}

/**
 * Cart totals in the order of REQUERIMIENTOS §4.2 and §4.3 (MODELADO §10.4).
 * Shipping is free when (subtotal with product discounts − code discount) reaches `freeFromCents`; an empty cart pays none.
 * @param {{ lines: { priceCents: number, finalPriceCents: number, qty: number }[], promoDiscountCents?: number, shipping: { flatCents: number, freeFromCents: number } }} input
 */
export function cartTotals({ lines, promoDiscountCents = 0, shipping }) {
  const subtotalCents = lines.reduce((total, line) => total + line.priceCents * line.qty, 0);
  const afterProductCents = lines.reduce((total, line) => total + line.finalPriceCents * line.qty, 0);
  const productDiscountsCents = subtotalCents - afterProductCents;
  const promoCents = Math.min(promoDiscountCents, afterProductCents);
  const base = afterProductCents - promoCents;
  const hasItems = lines.length > 0;
  const freeShipping = hasItems && base >= shipping.freeFromCents;
  const shippingCents = hasItems && !freeShipping ? shipping.flatCents : 0;
  return {
    subtotalCents,
    productDiscountsCents,
    afterProductDiscountsCents: afterProductCents,
    promoDiscountCents: promoCents,
    shippingCents,
    freeShipping,
    /** What is still missing to get free shipping; 0 once reached or with an empty cart. */
    freeShippingMissingCents: hasItems ? Math.max(0, shipping.freeFromCents - base) : 0,
    totalCents: Math.max(0, base + shippingCents),
  };
}
