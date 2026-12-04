import { html } from '../lib/html.js';
import { icon } from '../lib/icons.js';
import { formatBs } from '../lib/format.js';
import { buildHref, ROUTES } from '../../shared/routes.js';
import { quantityInput } from './quantity-input.js';

/**
 * Warning shown under an unavailable line (RF-34).
 * @param {{ status: 'ok' | 'short' | 'out', available: number }} entry
 */
function problem({ status, available }) {
  if (status === 'out') return 'Producto agotado: quítalo para continuar.';
  if (status === 'short') return `Solo quedan ${available} ${available === 1 ? 'unidad' : 'unidades'}: ajusta la cantidad.`;
  return '';
}

/** Warning under an unavailable bundle: names the components involved (RF-34). */
function bundleProblem({ status, available, problems = [] }) {
  const names = problems.map((p) => `«${p.name}»`).join(', ');
  if (status === 'out') return `${names} ya no está disponible: quita el paquete para continuar.`;
  if (status === 'short') {
    const hint = available >= 1 ? `ajusta la cantidad (máximo ${available})` : 'reduce otras líneas con esos productos';
    return `No hay unidades suficientes de ${names}: ${hint} o quita el paquete.`;
  }
  return '';
}

/**
 * A bundle: the saved or quoted configuration as one line with an expandable list of components (RF-28).
 * @param {any} entry
 */
function bundleLine(entry) {
  const { id, name, qty, available, status, components, unit } = entry;
  const message = bundleProblem(entry);
  return html`
    <li class="cart-line cart-line--bundle${status === 'ok' ? '' : ' is-unavailable'}" data-line="${id}">
      <span class="cart-line__media cart-line__media--bundle" aria-hidden="true">${icon('package', 'icon icon--lg')}</span>
      <div class="cart-line__info">
        <h3 class="cart-line__name">${name}</h3>
        <p class="cart-line__meta">Paquete · ${components.length} componentes</p>
        ${unit ? html`<p class="cart-line__price"><span>${formatBs(unit.finalPriceCents)}</span>
          ${unit.finalPriceCents < unit.priceCents ? html`<s><span class="sr-only">Precio anterior </span>${formatBs(unit.priceCents)}</s>` : ''}</p>` : ''}
        ${message ? html`<p class="cart-line__problem" role="alert">${icon('alert-triangle')} ${message}</p>` : ''}
        <details class="cart-line__parts">
          <summary>Ver componentes</summary>
          <ul>
            ${components.map((part) => html`<li>${part.item
              ? html`<span class="cart-line__part-cat">${part.item.categoryName}</span> <a href="${buildHref(ROUTES.product, { id: part.id })}">${part.item.name}</a> <span class="cart-line__part-price">${formatBs(part.item.finalPriceCents)}</span>`
              : html`<span class="cart-line__part-cat">No disponible</span> ${part.id}`}</li>`)}
          </ul>
        </details>
      </div>
      <div class="cart-line__qty">
        ${status === 'out' ? '' : quantityInput({ value: Math.max(1, Math.min(qty, available)), max: Math.max(1, available), id: `quantity-${id}`, label: `Cantidad de ${name}` })}
      </div>
      <p class="cart-line__total">${status === 'out' || !unit ? '' : formatBs(entry.lineCents)}</p>
      <button type="button" class="btn btn--ghost cart-line__remove" data-remove="${id}" aria-label="Quitar ${name}">
        ${icon('trash-2')}<span class="cart-line__remove-text">Quitar</span>
      </button>
    </li>`;
}

/**
 * One line of the cart: a loose product or a bundle (RF-28..RF-30, RF-34).
 * @param {{ id: string, type?: 'product' | 'build', item: any, qty: number, available: number, status: 'ok' | 'short' | 'out', lineCents: number }} entry
 */
export function cartLine(entry) {
  if (entry.type === 'build') return bundleLine(entry);
  const { id, item, qty, available, status } = entry;
  const name = item?.name ?? 'Producto no disponible';
  const message = problem(entry);
  return html`
    <li class="cart-line${status === 'ok' ? '' : ' is-unavailable'}" data-line="${id}">
      <a class="cart-line__media" href="${buildHref(ROUTES.product, { id })}" tabindex="-1" aria-hidden="true">
        ${item ? html`<img src="${item.image}" alt="" width="96" height="72" loading="lazy" referrerpolicy="no-referrer">` : ''}
      </a>
      <div class="cart-line__info">
        <h3 class="cart-line__name">${item ? html`<a href="${buildHref(ROUTES.product, { id })}">${name}</a>` : name}</h3>
        ${item ? html`<p class="cart-line__meta">${item.categoryName} · ${item.brand}</p>
          <p class="cart-line__price"><span>${formatBs(item.finalPriceCents)}</span>
            ${item.hasDiscount ? html`<s><span class="sr-only">Precio anterior </span>${formatBs(item.priceCents)}</s>` : ''}</p>` : ''}
        ${message ? html`<p class="cart-line__problem" role="alert">${icon('alert-triangle')} ${message}</p>` : ''}
      </div>
      <div class="cart-line__qty">
        ${status === 'out' ? '' : quantityInput({ value: Math.max(1, Math.min(qty, available)), max: Math.max(1, available), id: `quantity-${id}`, label: `Cantidad de ${name}` })}
      </div>
      <p class="cart-line__total">${status === 'out' ? '' : formatBs(entry.lineCents)}</p>
      <button type="button" class="btn btn--ghost cart-line__remove" data-remove="${id}" aria-label="Quitar ${name}">
        ${icon('trash-2')}<span class="cart-line__remove-text">Quitar</span>
      </button>
    </li>
  `;
}
