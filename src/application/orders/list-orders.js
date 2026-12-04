/**
 * Order history, newest first (RF-42).
 * @param {{ orders: import('../ports.js').OrderRepository }} deps
 */
export function makeListOrders({ orders }) {
  return function listOrders() {
    return [...orders.list()].sort((a, b) => b.orderNumber.localeCompare(a.orderNumber) || b.createdAt.localeCompare(a.createdAt));
  };
}

/**
 * One order by number, or `null`.
 * @param {{ orders: import('../ports.js').OrderRepository }} deps
 */
export function makeGetOrder({ orders }) {
  /** @param {string} orderNumber */
  return function getOrder(orderNumber) {
    return orders.get(orderNumber);
  };
}
