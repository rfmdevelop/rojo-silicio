
/**
 * Order document (RF-41, RF-42, MODELADO §10): an immutable snapshot of what was bought and paid.
 * Amounts are stored in Bs. It never contains card data (RF-39): only the payment method.
 */

const bs = (cents) => cents / 100;

/**
 * Snapshot of a cart entry as produced by `getCart` (`unit` priced, product `item` or bundle `components`).
 * @param {any} entry
 */
export function snapshotLine(entry) {
  const unit = entry.unit;
  const base = {
    type: entry.type,
    refId: entry.id,
    name: entry.name,
    qty: entry.qty,
    unitPrice: bs(unit.priceCents),
    finalUnitPrice: bs(unit.finalPriceCents),
    lineTotal: bs(unit.finalPriceCents * entry.qty),
  };
  if (entry.type === 'product') return { ...base, discount: entry.item.discount ?? 0 };
  return {
    ...base,
    discount: 0,
    components: entry.components.map(({ item }) => ({
      productId: item.id,
      name: item.name,
      category: item.category,
      unitPrice: bs(item.priceCents),
      discount: item.discount ?? 0,
      finalPrice: bs(item.finalPriceCents),
    })),
  };
}

/**
 * @param {{ orderNumber: string, now: Date, entries: any[], totals: any, promo: { code: string, type: string, value: number } | null, delivery: { fullName: string, phone: string, email: string, city: string, address: string }, method: string }} input
 */
export function buildOrder({ orderNumber, now, entries, totals, promo, delivery, method }) {
  const afterProduct = totals.afterProductDiscountsCents;
  return {
    orderNumber,
    createdAt: now.toISOString(),
    status: 'confirmed',
    items: entries.map(snapshotLine),
    totals: {
      subtotal: bs(totals.subtotalCents),
      productDiscounts: bs(totals.productDiscountsCents),
      subtotalAfterProductDiscounts: bs(afterProduct),
      promoDiscount: bs(totals.promoDiscountCents),
      shipping: bs(totals.shippingCents),
      total: bs(totals.totalCents),
    },
    promo: promo ? { code: promo.code, type: promo.type, value: promo.value, discountApplied: bs(totals.promoDiscountCents) } : null,
    delivery: {
      fullName: delivery.fullName.trim(),
      phone: delivery.phone.trim(),
      email: delivery.email.trim(),
      city: delivery.city.trim(),
      address: delivery.address.trim(),
    },
    payment: { method },
  };
}

/**
 * Units sold per product, with bundles expanded: one per component and per storage unit, times the quantity (§9.4).
 * @param {any[]} entries Cart entries.
 * @returns {{ productId: string, qty: number }[]}
 */
export function soldUnits(entries) {
  const sold = new Map();
  const add = (productId, qty) => sold.set(productId, (sold.get(productId) ?? 0) + qty);
  for (const entry of entries) {
    if (entry.type === 'product') add(entry.id, entry.qty);
    else for (const { id } of entry.components) add(id, entry.qty);
  }
  return [...sold].map(([productId, qty]) => ({ productId, qty }));
}

/** Number of articles of an order: the sum of line quantities. @param {{ items: { qty: number }[] }} order */
export const orderItemCount = (order) => order.items.reduce((total, item) => total + item.qty, 0);

