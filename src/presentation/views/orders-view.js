import { html } from '../lib/html.js';
import { render, delegate } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { formatBs, formatDate } from '../lib/format.js';
import { paymentLabel } from '../lib/payment-labels.js';
import { emptyState } from '../components/empty-state.js';
import { orderItems, orderTotals } from '../components/order-items.js';
import { buildHref, ROUTES } from '../../shared/routes.js';
import { toCents } from '../../domain/money.js';
import { orderItemCount } from '../../domain/order.js';

function orderCard(order, open) {
  const count = orderItemCount(order);
  const id = `order-${order.orderNumber}`;
  return html`
    <li class="order-card${open ? ' is-open' : ''}">
      <h2 class="order-card__head">
        <button type="button" class="order-card__toggle" data-order-toggle="${order.orderNumber}" aria-expanded="${open ? 'true' : 'false'}" aria-controls="${id}">
          <span class="order-card__number">${order.orderNumber}</span>
          <span class="order-card__date">${formatDate(order.createdAt)}</span>
          <span class="order-card__count">${count} ${count === 1 ? 'artículo' : 'artículos'}</span>
          <span class="order-card__total">${formatBs(toCents(order.totals.total))}</span>
          <span class="order-card__chevron" aria-hidden="true">${icon('chevron-up')}</span>
        </button>
      </h2>
      <div class="order-card__body" id="${id}"${open ? '' : ' hidden'}>
        ${orderItems(order.items)}
        ${orderTotals(order)}
        <dl class="order-card__details">
          <div><dt>Entrega</dt><dd>${order.delivery.fullName}<br>${order.delivery.address}, ${order.delivery.city}<br>${order.delivery.phone} · ${order.delivery.email}</dd></div>
          <div><dt>Pago</dt><dd>${paymentLabel(order.payment.method)} (simulado)</dd></div>
        </dl>
        <a href="${buildHref(ROUTES.order, { orderNumber: order.orderNumber })}">Ver confirmación</a>
      </div>
    </li>`;
}

/**
 * Order history `#/pedidos` (RF-42): newest first, each order opens as an accordion.
 * @param {{ listOrders: () => any[] }} deps
 * @returns {import('../router.js').View}
 */
export function createOrdersView({ listOrders }) {
  /** @type {Array<() => void>} */
  let cleanups = [];
  return {
    render({ container: root }) {
      const orders = listOrders();
      if (orders.length === 0) {
        render(root, html`<header class="view-header"><h1>Mis pedidos</h1></header>${emptyState({
          title: 'Aún no tienes pedidos',
          message: 'Cuando compres, tus pedidos aparecerán aquí.',
          iconName: 'package',
          actionLabel: 'Ir al catálogo',
          actionHref: buildHref(ROUTES.catalog),
        })}`);
        return;
      }
      render(root, html`
        <header class="view-header"><h1>Mis pedidos (${orders.length})</h1></header>
        <ul class="orders-list">${orders.map((order, index) => orderCard(order, index === 0))}</ul>`);
      cleanups.push(delegate(root, 'click', '[data-order-toggle]', (_, el) => {
        const open = el.getAttribute('aria-expanded') !== 'true';
        el.setAttribute('aria-expanded', String(open));
        const card = /** @type {HTMLElement} */ (el.closest('.order-card'));
        card.classList.toggle('is-open', open);
        /** @type {HTMLElement} */ (card.querySelector('.order-card__body')).hidden = !open;
      }));
    },
    destroy() {
      cleanups.forEach((cleanup) => cleanup());
      cleanups = [];
    },
  };
}
