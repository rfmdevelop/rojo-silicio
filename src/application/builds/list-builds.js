import { emptyBuild } from '../../domain/build.js';
import { fromSavedBuild } from '../../domain/saved-build.js';

/**
 * Saved builds with what the "Mis configuraciones" list shows, newest first (RF-24).
 * Totals use today's prices; ids that left the catalog are counted in `unavailable`.
 * @param {{ builds: import('../ports.js').BuildRepository, loadContext: ReturnType<typeof import('../builder/builder-context.js').makeBuilderContext> }} deps
 */
export function makeListBuilds({ builds, loadContext }) {
  return async function listBuilds() {
    const context = await loadContext();
    return builds.list()
      .map((record) => {
        const { build } = fromSavedBuild(record, emptyBuild());
        const products = Object.values(context.resolve(build)).flat().filter(Boolean);
        return {
          id: record.id,
          name: record.name,
          updatedAt: record.updatedAt,
          totalCents: products.reduce((sum, product) => sum + context.describe(product).finalPriceCents, 0),
          unavailable: Object.values(build).flat().filter((productId) => productId && !context.productsById.has(productId)).length,
        };
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  };
}
