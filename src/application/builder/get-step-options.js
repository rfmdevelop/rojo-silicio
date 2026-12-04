import { candidateIssues } from '../../domain/compatibility/engine.js';
import { stepConstraints, isOptional } from '../../domain/build.js';

const SORTS = {
  'precio-asc': (a, b) => a.item.finalPriceCents - b.item.finalPriceCents,
  'precio-desc': (a, b) => b.item.finalPriceCents - a.item.finalPriceCents,
  nombre: (a, b) => a.item.name.localeCompare(b.item.name, 'es'),
};

/**
 * Options of one wizard step (RF-19, RUI-09). Incompatible or sold-out products are never hidden: they come
 * back as `disabled` with the reasons, so the interface can explain them.
 * @param {{ loadContext: ReturnType<typeof import('./builder-context.js').makeBuilderContext> }} deps
 */
export function makeGetStepOptions({ loadContext }) {
  /**
   * @param {import('../../domain/build.js').Build} build
   * @param {string} slot
   * @param {{ sort?: keyof typeof SORTS }} [options]
   * @returns {Promise<{ category: any, constraints: string[], optional: boolean, options: { item: any, state: 'selectable' | 'selected' | 'disabled', reasons: string[] }[] }>}
   */
  return async function getStepOptions(build, slot, { sort = 'precio-asc' } = {}) {
    const context = await loadContext();
    const category = context.steps.find((c) => c.id === slot);
    const components = context.resolve(build);
    const chosen = Array.isArray(build[slot]) ? build[slot] : [build[slot]];

    const options = context.products
      .filter((product) => product.category === slot)
      .map((product) => {
        const item = context.describe(product);
        if (chosen.includes(product.id)) return { item, state: 'selected', reasons: [] };
        const reasons = candidateIssues({ components, settings: context.settings, rules: context.rules, slot, product, stepOf: context.stepOf }).map((issue) => issue.message);
        if (item.stockStatus === 'out') reasons.unshift('Agotado.');
        return { item, state: reasons.length > 0 ? 'disabled' : 'selectable', reasons };
      })
      .sort(SORTS[sort] ?? SORTS['precio-asc']);

    return { category, tags: context.settings.tags, constraints: stepConstraints(slot, components, context.settings), optional: isOptional(category, components), options };
  };
}
