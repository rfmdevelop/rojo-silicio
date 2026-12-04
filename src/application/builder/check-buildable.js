import { missingSlots } from '../../domain/build.js';
import { checkBuild } from '../../domain/compatibility/engine.js';

/**
 * Why a build cannot be saved, quoted or added to the cart (RF-18), or `null` if it can.
 * @param {Awaited<ReturnType<ReturnType<typeof import('./builder-context.js').makeBuilderContext>>>} context
 * @param {import('../../domain/build.js').Build} build
 * @returns {string | null} Message in Spanish.
 */
export function buildBlocker(context, build) {
  const components = context.resolve(build);
  const missing = missingSlots(build, context.steps, components);
  if (missing.length > 0) return `Falta: ${missing.map((c) => c.name).join(', ')}.`;
  if (Object.values(build).flat().some((value) => value && !context.productsById.has(value))) {
    return 'Un componente ya no existe en el catálogo.';
  }
  if (checkBuild({ components, settings: context.settings }, context.rules).length > 0) {
    return 'Resuelve las incompatibilidades antes de continuar.';
  }
  return null;
}
