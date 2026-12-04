import { removeLine } from '../../domain/cart.js';

/**
 * Removes a product line (RF-30). Returns the previous lines so the caller can offer "Deshacer".
 * @param {{ cartRepo: import('../ports.js').CartRepository }} deps
 */
export function makeRemoveLine({ cartRepo }) {
  /** @param {string} productId */
  return function removeCartLine(productId) {
    const cart = cartRepo.load();
    cartRepo.save({ ...cart, lines: removeLine(cart.lines, productId) });
    return { previous: cart.lines };
  };
}

/**
 * Empties the cart (RF-30). Returns the previous lines for "Deshacer".
 * @param {{ cartRepo: import('../ports.js').CartRepository }} deps
 */
export function makeClearCart({ cartRepo }) {
  return function clearCart() {
    const cart = cartRepo.load();
    cartRepo.save({ ...cart, lines: [] });
    return { previous: cart.lines };
  };
}

/**
 * Puts back lines captured before a removal ("Deshacer").
 * @param {{ cartRepo: import('../ports.js').CartRepository }} deps
 */
export function makeRestoreLines({ cartRepo }) {
  /** @param {import('../../domain/cart.js').CartLine[]} lines */
  return function restoreLines(lines) {
    cartRepo.save({ ...cartRepo.load(), lines });
  };
}
