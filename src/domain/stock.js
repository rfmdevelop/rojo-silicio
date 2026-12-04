/**
 * Effective stock = catalog stock − units sold (REQUERIMIENTOS §4.4). Never below zero.
 * @param {{ id: string, stock: number }} product
 * @param {Record<string, number>} sold Units sold per product id.
 * @returns {number}
 */
export function effectiveStock(product, sold) {
  return Math.max(0, product.stock - (sold[product.id] ?? 0));
}

/**
 * Keeps a requested quantity between 1 and the available stock (RF-15).
 * Returns 0 when nothing is available. Invalid input counts as 1.
 * @param {unknown} value
 * @param {number} max Effective stock.
 * @returns {number}
 */
export function clampQuantity(value, max) {
  if (max <= 0) return 0;
  const number = Math.floor(Number(value));
  if (!Number.isFinite(number)) return 1;
  return Math.min(Math.max(number, 1), max);
}

/**
 * @param {number} effective Effective stock.
 * @param {number} lowStockThreshold From `settings.stock.lowStockThreshold`.
 * @returns {'out' | 'low' | 'in'} Agotado, pocas unidades or en stock (RF-06).
 */
export function stockStatus(effective, lowStockThreshold) {
  if (effective <= 0) return 'out';
  return effective <= lowStockThreshold ? 'low' : 'in';
}
