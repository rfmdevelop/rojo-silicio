import { html } from '../lib/html.js';
import { render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { formatBs } from '../lib/format.js';
import { paymentLabel } from '../lib/payment-labels.js';
import { emptyState } from '../components/empty-state.js';
import { orderItems, orderTotals } from '../components/order-items.js';
import { buildHref, ROUTES } from '../../shared/routes.js';
import { toCents } from '../../domain/money.js';

/**
 * Confirmation `#/pedido/:orderNumber` (RF-41). It reads the order from storage, so reloading keeps it.
 * @param {{ getOrder: (orderNumber: string) => any }} deps
 * @returns {import('../router.js').View}
 */
export function createOrderConfirmationView({ getOrder }) {
  return {
    render({ container: root, params, setTitle }) {
      const order = getOrder(params.orderNumber);
      if (!order) {
        setTitle('Pedido no encontrado');
        render(root, html`<h1 class="sr-only" tabindex="-1">Pedido no encontrado</h1>${emptyState({
          title: 'No encontramos ese pedido',
          message: 'Pudo borrarse al reiniciar los datos guardados.',
          iconName: 'info',
          actionLabel: 'Ver mis pedidos',
          actionHref: buildHref(ROUTES.orders),
        })}`);
        return;
      }
      const firstName = order.delivery.fullName.split(' ')[0];
      setTitle(`Pedido ${order.orderNumber}`);
      render(root, html`
        <article class="confirmation" aria-labelledby="confirmation-title">
          <span class="confirmation__check" aria-hidden="true">${icon('check', 'icon icon--lg')}</span>
          <h1 id="confirmation-title" tabindex="-1">¡Gracias por tu compra, ${firstName}!</h1>
          <p class="confirmation__number">Pedido <strong>${order.orderNumber}</strong></p>
          <p>Entrega: ${order.delivery.address}, ${order.delivery.city} · ${order.delivery.phone}</p>
          <section class="confirmation__box" aria-label="Productos del pedido">
            ${orderItems(order.items)}
            ${orderTotals(order)}
            <p class="confirmation__paid">Total pagado: <strong>${formatBs(toCents(order.totals.total))}</strong> (${paymentLabel(order.payment.method)} · simulado)</p>
          </section>
          <div class="confirmation__actions">
            <a class="btn btn--primary" href="${buildHref(ROUTES.catalog)}">Seguir comprando</a>
            <a class="btn btn--secondary" href="${buildHref(ROUTES.orders)}">Ver mis pedidos</a>
          </div>
        </article>`);
    },
  };
}
