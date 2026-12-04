import { checkBuild, invalidSlots } from '../../domain/compatibility/engine.js';
import { isFilled, isOptional, missingSlots, buildTotalCents, estimatePower, budgetStatus } from '../../domain/build.js';

/**
 * Live summary of a build (RF-22, RF-23): per-slot status, total, power, budget and what blocks the actions.
 * @param {{ loadContext: ReturnType<typeof import('./builder-context.js').makeBuilderContext> }} deps
 */
export function makeGetBuildOverview({ loadContext }) {
  /**
   * @param {import('../../domain/build.js').Build} build
   * @param {{ budgetCents?: number | null }} [options]
   */
  return async function getBuildOverview(build, { budgetCents = null } = {}) {
    const context = await loadContext();
    const components = context.resolve(build);
    const issues = checkBuild({ components, settings: context.settings }, context.rules);
    const invalid = invalidSlots(issues, context.stepOf);

    const rows = context.steps.map((category) => {
      const products = [components[category.id]].flat().filter(Boolean);
      const optional = isOptional(category, components);
      let status = 'empty';
      if (invalid.has(category.id)) status = 'invalid';
      else if (isFilled(build, category.id)) status = 'done';
      else if (optional || !category.required) status = 'optional';
      return {
        category,
        status,
        optional,
        items: products.map((product) => context.describe(product)),
        problems: invalid.get(category.id) ?? [],
      };
    });

    const missing = missingSlots(build, context.steps, components);
    const totalCents = buildTotalCents(components, (product) => context.describe(product).finalPriceCents);
    return {
      rows,
      totalCents,
      missing: missing.map((c) => c.name),
      invalid: [...invalid.keys()],
      issues: issues.map((issue) => issue.message),
      power: estimatePower(components, context.settings),
      budget: budgetStatus(totalCents, budgetCents, context.settings.budget.warningPercent),
      /** Complete and with no incompatibility: the build can be saved, quoted or added to the cart (RF-18). */
      complete: missing.length === 0 && issues.length === 0,
      anyChosen: rows.some((row) => row.items.length > 0),
    };
  };
}
