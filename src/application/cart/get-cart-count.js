/**
 * Number of articles shown next to the cart icon (RF-35): the sum of line quantities.
 * @param {{ cartRepo: import('../ports.js').CartRepository }} deps
 */
export function makeGetCartCount({ cartRepo }) {
  return function getCartCount() {
    return cartRepo.load().lines.reduce((total, line) => total + line.qty, 0);
  };
}
