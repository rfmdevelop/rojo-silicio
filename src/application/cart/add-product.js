import { addProduct } from '../../domain/cart.js';

/**
 * Adds units of a product to the cart, limited by the effective stock (RF-28, RF-29).
 * @param {{ cartRepo: import('../ports.js').CartRepository, loadContext: ReturnType<typeof import('./cart-context.js').makeCartContext> }} deps
 */
export function makeAddProduct({ cartRepo, loadContext }) {
  /**
   * @param {string} productId
   * @param {number} [qty]
   * @returns {Promise<{ ok: boolean, added: number, reason: 'unknown' | 'out' | 'limit' | null, name: string, inCart: number, count: number }>}
   */
  return async function addProductToCart(productId, qty = 1) {
    const context = await loadContext();
    const product = context.product(productId);
    const cart = cartRepo.load();
    const count = () => cartRepo.load().lines.reduce((total, line) => total + line.qty, 0);
    if (!product) return { ok: false, added: 0, reason: 'unknown', name: '', inCart: 0, count: count() };

    const result = addProduct(cart.lines, productId, qty, context.stockOf(productId));
    if (result.added > 0) cartRepo.save({ ...cart, lines: result.lines });
    const inCart = result.lines.filter((l) => l.type === 'product' && l.refId === productId).reduce((t, l) => t + l.qty, 0);
    return { ok: result.added > 0, added: result.added, reason: result.reason, name: product.name, inCart, count: count() };
  };
}
