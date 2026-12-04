import { addBuild } from '../../domain/cart.js';
import { effectiveStock } from '../../domain/stock.js';
import { newBuildId } from '../../domain/saved-build.js';
import { buildBlocker } from '../builder/check-buildable.js';

const DEFAULT_NAME = 'Configuración personalizada';

/**
 * Adds a complete, compatible build to the cart as a bundle: one line with a copy of the component ids (RF-27, RF-28).
 * The units of every component are checked against its effective stock together with the rest of the cart (RF-29).
 * @param {{ cartRepo: import('../ports.js').CartRepository, clock: import('../ports.js').Clock, loadContext: ReturnType<typeof import('../builder/builder-context.js').makeBuilderContext>, random?: () => number }} deps
 */
export function makeAddBuild({ cartRepo, clock, loadContext, random = Math.random }) {
  /**
   * @param {{ build: import('../../domain/build.js').Build, name?: string, qty?: number }} input
   * @returns {Promise<{ ok: boolean, reason: 'blocked' | 'out' | 'limit' | null, message?: string, productName?: string, added: number, name: string, count: number }>}
   */
  return async function addBuildToCart({ build, name = '', qty = 1 }) {
    const context = await loadContext();
    const cart = cartRepo.load();
    const count = () => cartRepo.load().lines.reduce((total, line) => total + line.qty, 0);
    const bundleName = name.trim() || DEFAULT_NAME;
    const blocker = buildBlocker(context, build);
    if (blocker) return { ok: false, reason: 'blocked', message: blocker, added: 0, name: bundleName, count: count() };

    const stockOf = (id) => {
      const product = context.productsById.get(id);
      return product ? effectiveStock(product, context.sold) : 0;
    };
    const taken = cart.lines.filter((line) => line.type === 'build').map((line) => line.lineId);
    const bundle = { lineId: newBuildId(clock.now(), random, taken), name: bundleName, components: { ...build, storage: [...build.storage] } };
    const result = addBuild(cart.lines, bundle, qty, stockOf);
    if (result.added > 0) cartRepo.save({ ...cart, lines: result.lines });
    return {
      ok: result.added > 0,
      reason: result.reason,
      productName: result.blocking ? context.productsById.get(result.blocking)?.name : undefined,
      added: result.added,
      name: bundleName,
      count: count(),
    };
  };
}
