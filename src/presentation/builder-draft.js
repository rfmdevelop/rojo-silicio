import { emptyBuild } from '../domain/build.js';

/**
 * The build being edited. It lives in memory so leaving the configurator and coming back keeps it
 * (saving it is a separate action, RF-24). `id` and `name` are set when it comes from a saved build.
 * @returns {{ build: any, budgetCents: number | null, step: string, id: string | null, name: string }}
 */
export function createBuilderDraft() {
  return { build: emptyBuild(), budgetCents: null, step: 'cpu', id: null, name: '' };
}

/**
 * Replaces the whole state of the draft (new build, or a saved one) and goes back to the first step.
 * @param {ReturnType<typeof createBuilderDraft>} draft
 * @param {{ build?: any, budgetCents?: number | null, id?: string | null, name?: string }} [next]
 */
export function resetDraft(draft, { build = emptyBuild(), budgetCents = null, id = null, name = '' } = {}) {
  Object.assign(draft, { build, budgetCents, id, name, step: 'cpu' });
}
