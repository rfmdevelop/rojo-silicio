import { estimatePower } from '../../domain/build.js';
import { dateKey } from '../../domain/dates.js';
import { nextDocumentNumber } from '../../domain/document-number.js';
import { buildQuote } from '../../domain/quote.js';
import { buildBlocker } from '../builder/check-buildable.js';

const DEFAULT_NAME = 'Configuración personalizada';

/**
 * Generates and stores a quote from a complete, compatible build (RF-26). The build does not need to be saved.
 * @param {{ quotes: import('../ports.js').QuoteRepository, clock: import('../ports.js').Clock, loadContext: ReturnType<typeof import('../builder/builder-context.js').makeBuilderContext> }} deps
 */
export function makeGenerateQuote({ quotes, clock, loadContext }) {
  /** @param {{ build: import('../../domain/build.js').Build, buildId?: string | null, buildName?: string }} input */
  return async function generateQuote({ build, buildId = null, buildName = '' }) {
    const context = await loadContext();
    const blocker = buildBlocker(context, build);
    if (blocker) return { ok: false, message: blocker };

    const components = context.resolve(build);
    const now = clock.now();
    const items = context.steps.flatMap((category) =>
      [components[category.id]].flat().filter(Boolean).map((product) => {
        const described = context.describe(product);
        return {
          productId: product.id,
          name: product.name,
          category: product.category,
          categoryName: category.name,
          priceCents: described.priceCents,
          discountPercent: product.discount ?? 0,
          finalPriceCents: described.finalPriceCents,
        };
      }));
    const quote = buildQuote({
      quoteNumber: nextDocumentNumber(context.settings.quote.prefix, now, quotes.lastSequence(dateKey(now))),
      now,
      validityDays: context.settings.quote.validityDays,
      buildId,
      buildName: buildName.trim() || DEFAULT_NAME,
      items,
      estimatedPowerW: estimatePower(components, context.settings).estimatedW,
    });
    quotes.save(quote);
    return { ok: true, quoteNumber: quote.quoteNumber };
  };
}
