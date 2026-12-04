import { emptyBuild, estimatePower } from '../../domain/build.js';
import { fromSavedBuild } from '../../domain/saved-build.js';
import { MIN_COMPARED, MAX_COMPARED, compareBuilds } from '../../domain/build-comparison.js';

/**
 * Comparison of 2 to 3 saved builds (RF-25). Ids that do not exist are reported in `missingIds`, never hidden.
 * @param {{ builds: import('../ports.js').BuildRepository, loadContext: ReturnType<typeof import('../builder/builder-context.js').makeBuilderContext> }} deps
 */
export function makeCompareBuilds({ builds, loadContext }) {
  /** @param {string[]} ids */
  return async function compareSavedBuilds(ids) {
    const unique = [...new Set(ids)].slice(0, MAX_COMPARED);
    const records = unique.map((id) => builds.get(id));
    const missingIds = unique.filter((_, index) => !records[index]);
    const found = records.filter(Boolean);
    if (found.length < MIN_COMPARED) return { ok: false, reason: 'few', missingIds };

    const context = await loadContext();
    const columns = found.map((record) => {
      const { build } = fromSavedBuild(record, emptyBuild());
      const resolved = context.resolve(build);
      const components = {};
      for (const [slot, value] of Object.entries(resolved)) {
        components[slot] = [value].flat().filter(Boolean).map((product) => ({
          id: product.id,
          name: product.name,
          specs: product.specs,
          finalPriceCents: context.describe(product).finalPriceCents,
        }));
      }
      const power = estimatePower(resolved, context.settings);
      return {
        id: record.id,
        name: record.name,
        unavailable: Object.values(build).flat().filter((productId) => productId && !context.productsById.has(productId)).length,
        totalCents: Object.values(components).flat().reduce((sum, product) => sum + product.finalPriceCents, 0),
        estimatedW: power.estimatedW,
        supplyW: power.supplyW,
        components,
      };
    });
    const slots = context.steps.map((category) => ({ id: category.id, name: category.name }));
    return { ok: true, columns, missingIds, ...compareBuilds(columns, slots) };
  };
}
