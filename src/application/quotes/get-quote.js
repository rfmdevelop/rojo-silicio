import { isExpired, pricesDiffer } from '../../domain/quote.js';

/**
 * A stored quote with its state today: expired (after `validUntil`) and whether catalog prices changed since (RF-26).
 * The quote itself is never modified.
 * @param {{ quotes: import('../ports.js').QuoteRepository, clock: import('../ports.js').Clock, loadContext: ReturnType<typeof import('../builder/builder-context.js').makeBuilderContext> }} deps
 */
export function makeGetQuote({ quotes, clock, loadContext }) {
  /** @param {string} quoteNumber */
  return async function getQuote(quoteNumber) {
    const quote = quotes.get(quoteNumber);
    if (!quote) return null;
    const context = await loadContext();
    const current = new Map([...context.productsById].map(([id, product]) => [id, context.describe(product).finalPriceCents]));
    return { quote, expired: isExpired(quote, clock.now()), pricesChanged: pricesDiffer(quote, current) };
  };
}
