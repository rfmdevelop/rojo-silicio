import { addDays, isoDay } from './dates.js';
import { emptyBuild } from './build.js';

/**
 * Quote document (RF-26, MODELADO §9.3). It is a snapshot: amounts are stored in Bs and never recomputed
 * from the catalog, so a printed quote does not change when prices do. It has no shipping or promo code.
 * @typedef {{ productId: string, name: string, category: string, categoryName: string, priceCents: number, discountPercent: number, finalPriceCents: number }} QuoteInput
 */

const bs = (cents) => cents / 100;
const cents = (amount) => Math.round(amount * 100);

/**
 * @param {{ quoteNumber: string, now: Date, validityDays: number, buildId: string | null, buildName: string, items: QuoteInput[], estimatedPowerW: number }} input
 */
export function buildQuote({ quoteNumber, now, validityDays, buildId, buildName, items, estimatedPowerW }) {
  const subtotalCents = items.reduce((sum, item) => sum + item.priceCents, 0);
  const totalCents = items.reduce((sum, item) => sum + item.finalPriceCents, 0);
  return {
    quoteNumber,
    createdAt: now.toISOString(),
    validUntil: isoDay(addDays(now, validityDays)),
    validityDays,
    buildId,
    buildName,
    items: items.map((item) => ({
      productId: item.productId,
      name: item.name,
      category: item.category,
      categoryName: item.categoryName,
      unitPrice: bs(item.priceCents),
      discount: item.discountPercent,
      finalPrice: bs(item.finalPriceCents),
    })),
    subtotal: bs(subtotalCents),
    productDiscounts: bs(subtotalCents - totalCents),
    total: bs(totalCents),
    estimatedPowerW,
  };
}

/** A quote is valid through the whole `validUntil` day. @param {{ validUntil: string }} quote @param {Date} now */
export const isExpired = (quote, now) => isoDay(now) > quote.validUntil;

/**
 * Whether today's final price of any quoted product differs from the quoted one, or the product is gone.
 * @param {{ items: { productId: string, finalPrice: number }[] }} quote
 * @param {Map<string, number>} currentFinalCents Product id → current final price in cents.
 */
export const pricesDiffer = (quote, currentFinalCents) =>
  quote.items.some((item) => currentFinalCents.get(item.productId) !== cents(item.finalPrice));

/**
 * The build a quote was made from: product ids per slot (several for `storage`), so it can go back to the cart.
 * @param {{ items: { productId: string, category: string }[] }} quote
 */
export function quoteToBuild(quote) {
  const build = emptyBuild();
  for (const item of quote.items) {
    if (Array.isArray(build[item.category])) build[item.category].push(item.productId);
    else if (item.category in build) build[item.category] = item.productId;
  }
  return build;
}
