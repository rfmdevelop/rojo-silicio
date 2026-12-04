import { candidateIssues } from '../../domain/compatibility/engine.js';
import { setComponent } from '../../domain/build.js';
import { effectiveStock } from '../../domain/stock.js';

/**
 * Puts a product in its slot, by click or by drop (RUI-11): both go through the same checks (RF-19..RF-21).
 * Rejects products of another category, sold out or incompatible with the earlier steps, and says why.
 * @param {{ loadContext: ReturnType<typeof import('./builder-context.js').makeBuilderContext> }} deps
 */
export function makeSelectComponent({ loadContext }) {
  /**
   * @param {import('../../domain/build.js').Build} build
   * @param {string} slot
   * @param {string} productId
   * @returns {Promise<{ ok: true, build: import('../../domain/build.js').Build } | { ok: false, reasons: string[] }>}
   */
  return async function selectComponent(build, slot, productId) {
    const context = await loadContext();
    const product = context.productsById.get(productId);
    if (!product || product.category !== slot || !(slot in build)) return { ok: false, reasons: ['Este producto no corresponde a este paso.'] };
    if (effectiveStock(product, context.sold) <= 0) return { ok: false, reasons: ['Agotado.'] };
    const issues = candidateIssues({ components: context.resolve(build), settings: context.settings, rules: context.rules, slot, product, stepOf: context.stepOf });
    if (issues.length > 0) return { ok: false, reasons: issues.map((issue) => issue.message) };
    return { ok: true, build: setComponent(build, slot, productId) };
  };
}
