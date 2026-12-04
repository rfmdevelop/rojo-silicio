import { emptyBuild, buildTotalCents } from '../../domain/build.js';
import { makeSelectComponent } from './select-component.js';

/**
 * Presets (RF-OP-01): ready-made builds the person can load and then edit.
 * @param {{ catalog: import('../ports.js').CatalogRepository, loadContext: ReturnType<typeof import('./builder-context.js').makeBuilderContext> }} deps
 */
export function makePresets({ catalog, loadContext }) {
  const select = makeSelectComponent({ loadContext });

  /** Presets with today's price of their components, for the picker. */
  async function list() {
    const [presets, context] = await Promise.all([catalog.getPresets(), loadContext()]);
    return presets.map((preset) => {
      const components = context.resolve({ ...emptyBuild(), ...preset.components });
      return {
        id: preset.id,
        name: preset.name,
        description: preset.description,
        totalCents: buildTotalCents(components, (product) => context.describe(product).finalPriceCents),
      };
    });
  }

  /**
   * Loads a preset through the same checks as a manual choice (RF-19..RF-21). A component that is sold out,
   * gone from the catalog or no longer compatible is left empty and reported in `skipped`, so the person
   * chooses another one in its step.
   * @param {string} id
   * @returns {Promise<{ ok: false } | { ok: true, name: string, build: import('../../domain/build.js').Build, skipped: Array<{ slot: string, name: string, reasons: string[] }> }>}
   */
  async function apply(id) {
    const [presets, context] = await Promise.all([catalog.getPresets(), loadContext()]);
    const preset = presets.find((candidate) => candidate.id === id);
    if (!preset) return { ok: false };
    let build = emptyBuild();
    const skipped = [];
    // Steps in order, so each choice is checked against the earlier ones.
    for (const { id: slot } of context.steps) {
      for (const productId of [preset.components[slot] ?? []].flat().filter(Boolean)) {
        const result = await select(build, slot, productId);
        if (result.ok) build = result.build;
        else skipped.push({ slot, name: context.productsById.get(productId)?.name ?? productId, reasons: result.reasons });
      }
    }
    return { ok: true, name: preset.name, build, skipped };
  }

  return { list, apply };
}
