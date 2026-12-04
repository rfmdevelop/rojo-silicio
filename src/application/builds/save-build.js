import { buildBlocker } from '../builder/check-buildable.js';
import { validateBuildName, newBuildId, toSavedBuild } from '../../domain/saved-build.js';

/**
 * Saves a complete, compatible build (RF-18, RF-24). With `id` it updates that record and keeps its
 * creation date; without it, it creates a new one.
 * @param {{ builds: import('../ports.js').BuildRepository, clock: import('../ports.js').Clock, loadContext: ReturnType<typeof import('../builder/builder-context.js').makeBuilderContext>, random?: () => number }} deps
 */
export function makeSaveBuild({ builds, clock, loadContext, random = Math.random }) {
  /** @param {{ name: string, build: import('../../domain/build.js').Build, budgetCents: number | null, id?: string | null }} input */
  return async function saveBuild({ name, build, budgetCents, id = null }) {
    const checked = validateBuildName(name);
    if (!checked.ok) return { ok: false, reason: 'name', message: checked.message };
    const context = await loadContext();
    const blocker = buildBlocker(context, build);
    if (blocker) return { ok: false, reason: 'incomplete', message: blocker };
    const now = clock.now();
    const existing = id ? builds.get(id) : null;
    const record = toSavedBuild({
      id: existing ? existing.id : newBuildId(now, random, builds.list().map((b) => b.id)),
      name: checked.name,
      build,
      budgetCents,
      now,
      createdAt: existing?.createdAt,
    });
    builds.save(record);
    return { ok: true, id: record.id, name: record.name, created: !existing };
  };
}
