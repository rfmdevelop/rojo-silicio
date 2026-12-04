import { emptyBuild } from '../../domain/build.js';
import { fromSavedBuild } from '../../domain/saved-build.js';

/**
 * Editor state of a saved build (RF-24). Ids that no longer exist in the catalog are dropped from the
 * build, so their steps show as empty and the person has to choose again (RF-21); `removed` counts them.
 * @param {{ builds: import('../ports.js').BuildRepository, loadContext: ReturnType<typeof import('../builder/builder-context.js').makeBuilderContext> }} deps
 */
export function makeOpenBuild({ builds, loadContext }) {
  /** @param {string} id */
  return async function openBuild(id) {
    const record = builds.get(id);
    if (!record) return null;
    const { productsById } = await loadContext();
    const { build, budgetCents } = fromSavedBuild(record, emptyBuild());
    let removed = 0;
    for (const [slot, value] of Object.entries(build)) {
      if (Array.isArray(value)) {
        build[slot] = value.filter((productId) => productsById.has(productId));
        removed += value.length - build[slot].length;
      } else if (value && !productsById.has(value)) {
        build[slot] = null;
        removed += 1;
      }
    }
    return { id: record.id, name: record.name, build, budgetCents, removed };
  };
}
