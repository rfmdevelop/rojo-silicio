import { html } from '../lib/html.js';
import { formatBs } from '../lib/format.js';
import { buildHref, ROUTES } from '../../shared/routes.js';
import { tagBadge } from './tag-badge.js';
import { stockBadge } from './stock-badge.js';
import { keySpecs } from './product-summary.js';
import { wishButton } from './wish-button.js';

/**
 * Product card for the catalog grid or list (RF-04, RUI-01). The image and the name link to the detail;
 * the "Agregar" button is an independent control.
 * @param {any} item Product described by `describeProduct`.
 * @param {{ tags: Record<string, string>, view?: 'grid' | 'list', wished?: boolean }} options
 */
export function productCard(item, { tags, view = 'grid', wished = false }) {
  const href = buildHref(ROUTES.product, { id: item.id });
  const out = item.stockStatus === 'out';
  return html`
    <article class="product-card product-card--${view}${out ? ' is-out' : ''}" data-product-id="${item.id}">
      <a class="product-card__media" href="${href}" tabindex="-1" aria-hidden="true">
        <img src="${item.image}" alt="" width="400" height="300" loading="lazy" referrerpolicy="no-referrer">
      </a>
      <div class="product-card__tag">${tagBadge(item.tag, tags)}</div>
      ${wishButton({ id: item.id, name: item.name, saved: wished })}
      <div class="product-card__body">
        <p class="product-card__label">${item.categoryName} · ${item.brand}</p>
        <h3 class="product-card__title"><a href="${href}">${item.name}</a></h3>
        <p class="product-card__specs">${keySpecs(item)}</p>
        <p class="product-card__price${item.hasDiscount ? ' is-sale' : ''}">
          <span class="product-card__current">${formatBs(item.finalPriceCents)}</span>
          ${item.hasDiscount ? html`<s class="product-card__old"><span class="sr-only">Precio anterior </span>${formatBs(item.priceCents)}</s>` : ''}
        </p>
        <p class="product-card__stock">${stockBadge(item.stockStatus, item.effectiveStock)}</p>
        <button type="button" class="btn btn--primary product-card__add" data-add="${item.id}"${out ? ' disabled' : ''}
          aria-label="${out ? 'Agotado' : 'Agregar'}: ${item.name}">${out ? 'Agotado' : 'Agregar'}</button>
      </div>
    </article>
  `;
}
