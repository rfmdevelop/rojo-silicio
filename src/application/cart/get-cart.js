import { describeProduct } from '../../domain/catalog-query.js';
import { lineAvailability, lineKey, componentIds } from '../../domain/cart.js';

/**
 * Builds the cart as the view shows it: current prices and stock from the catalog, never from storage (RF-33).
 * Each entry has `unit` (list and final price of one unit, `null` if it cannot be priced), its availability
 * counting every line that uses the same products (RF-29, RF-34), and for bundles the described components.
 * @param {{ cartRepo: import('../ports.js').CartRepository, loadContext: ReturnType<typeof import('./cart-context.js').makeCartContext> }} deps
 */
export function makeGetCart({ cartRepo, loadContext }) {
  return async function getCart() {
    const context = await loadContext();
    const { lines } = cartRepo.load();
    const describe = (id) => {
      const product = context.product(id);
      return product
        ? describeProduct(product, {
            sold: context.sold,
            lowStockThreshold: context.settings.stock.lowStockThreshold,
            categoryName: context.categories.find((c) => c.id === product.category)?.name ?? '',
          })
        : null;
    };

    const items = lines.map((line) => {
      const availability = lineAvailability(lines, line, context.stockOf);
      const base = { id: lineKey(line), qty: line.qty, available: availability.available, status: availability.status };
      if (line.type === 'product') {
        const item = describe(line.refId);
        return {
          ...base,
          type: 'product',
          name: item?.name ?? 'Producto no disponible',
          item,
          unit: item ? { priceCents: item.priceCents, finalPriceCents: item.finalPriceCents } : null,
          lineCents: item ? item.finalPriceCents * line.qty : 0,
        };
      }
      const components = componentIds(line.components).map((id) => ({ id, item: describe(id) }));
      const priced = components.every((c) => c.item);
      const unit = priced
        ? { priceCents: components.reduce((sum, c) => sum + c.item.priceCents, 0), finalPriceCents: components.reduce((sum, c) => sum + c.item.finalPriceCents, 0) }
        : null;
      return {
        ...base,
        type: 'build',
        name: line.name,
        item: null,
        components,
        unit,
        problems: availability.problems.map((p) => ({ ...p, name: describe(p.productId)?.name ?? 'Un componente' })),
        lineCents: unit ? unit.finalPriceCents * line.qty : 0,
      };
    });
    const unavailable = items.filter((entry) => entry.status !== 'ok');
    return {
      items,
      count: items.reduce((total, entry) => total + entry.qty, 0),
      subtotalCents: items.reduce((total, entry) => (entry.status === 'out' ? total : total + entry.lineCents), 0),
      tags: context.settings.tags,
      canCheckout: items.length > 0 && unavailable.length === 0,
      blockedReason: unavailable.length > 0 ? 'Quita o ajusta los productos no disponibles para continuar.' : null,
    };
  };
}
