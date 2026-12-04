import { setQuantity, maxQuantity, lineKey } from '../../domain/cart.js';

/**
 * Changes the quantity of a line (product or bundle), never above what the stock allows counting the other lines (RF-29).
 * @param {{ cartRepo: import('../ports.js').CartRepository, loadContext: ReturnType<typeof import('./cart-context.js').makeCartContext> }} deps
 */
export function makeChangeQuantity({ cartRepo, loadContext }) {
  /**
   * @param {string} key Line key: product id or bundle line id.
   * @param {unknown} qty
   */
  return async function changeQuantity(key, qty) {
    const context = await loadContext();
    const cart = cartRepo.load();
    const line = cart.lines.find((l) => lineKey(l) === key);
    if (!line) return;
    cartRepo.save({ ...cart, lines: setQuantity(cart.lines, key, qty, maxQuantity(cart.lines, line, context.stockOf)) });
  };
}
