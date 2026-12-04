import { html } from '../lib/html.js';
import { icon } from '../lib/icons.js';
import { formatBs } from '../lib/format.js';
import { buildHref, ROUTES } from '../../shared/routes.js';
import { toCatalogHref } from '../catalog-url.js';
import { breadcrumbs } from '../components/breadcrumbs.js';
import { tagBadge } from '../components/tag-badge.js';
import { stockBadge } from '../components/stock-badge.js';
import { quantityInput } from '../components/quantity-input.js';
import { compatFacts, compatHints } from '../components/compat-facts.js';
import { wishButton } from '../components/wish-button.js';

export const TABS = [
  ['description', 'Descripción'],
  ['specs', 'Especificaciones'],
  ['compat', 'Compatibilidad'],
];

function availability(item) {
  if (item.stockStatus === 'in') return html`${stockBadge('in', item.effectiveStock)} · ${item.effectiveStock} disponibles`;
  return stockBadge(item.stockStatus, item.effectiveStock);
}

function pricing(item) {
  const percent = Math.round(((item.priceCents - item.finalPriceCents) / item.priceCents) * 100);
  return html`
    <p class="product-price${item.hasDiscount ? ' is-sale' : ''}">
      <span class="product-price__current">${formatBs(item.finalPriceCents)}</span>
      ${item.hasDiscount ? html`<s class="product-price__old"><span class="sr-only">Precio anterior </span>${formatBs(item.priceCents)}</s>
        <span class="product-price__discount">−${percent} %</span>` : ''}
    </p>`;
}

function specsTable(item) {
  return html`
    <table class="spec-table">
      <caption class="sr-only">Especificaciones técnicas de ${item.name}</caption>
      <tbody>${Object.entries(item.specs).map(([label, value]) => html`<tr><th scope="row">${label}</th><td>${value}</td></tr>`)}</tbody>
    </table>`;
}

function compatibilityPanel(item) {
  const facts = compatFacts(item);
  if (facts.length === 0) return html`<p>Este producto no requiere comprobación de compatibilidad con otros componentes.</p>`;
  return html`
    <ul class="compat-list">
      ${facts.map((fact) => html`
        <li><span class="compat-list__icon">${icon({ socket: 'cpu', memory: 'memory-stick', power: 'zap', size: 'ruler', other: 'info' }[fact.kind])}</span>
          <span class="compat-list__label">${fact.label}</span><span class="compat-list__value">${fact.value}</span></li>`)}
    </ul>`;
}

/** Tabs (RF-14, RF-16) following the ARIA tabs pattern. */
function tabs(item, active) {
  const panels = { description: html`<p>${item.description}</p>`, specs: specsTable(item), compat: compatibilityPanel(item) };
  return html`
    <section class="product-tabs">
      <div class="tabs" role="tablist" aria-label="Información del producto">
        ${TABS.map(([id, label]) => html`<button type="button" role="tab" id="tab-${id}" class="tabs__tab" data-tab="${id}" aria-controls="panel-${id}"
          aria-selected="${id === active}" tabindex="${id === active ? 0 : -1}">${label}</button>`)}
      </div>
      ${TABS.map(([id]) => html`<div role="tabpanel" id="panel-${id}" class="tabs__panel tabs__panel--${id}" aria-labelledby="tab-${id}" tabindex="0"${id === active ? '' : ' hidden'}>${panels[id]}</div>`)}
    </section>`;
}

function hints(item) {
  const list = compatHints(item);
  if (list.length === 0) return '';
  return html`<p class="product-hints">Compatible con: ${list.map((hint, i) => html`${i > 0 ? ' · ' : ''}<a href="${hint.href}">${hint.text}</a>`)}</p>`;
}

/** Full detail page. `qty` is the selected quantity, `tab` the visible tab. */
export function productPage({ item, tags, qty, tab, wished = false }) {
  const out = item.stockStatus === 'out';
  const addLabel = out ? 'Agotado' : 'Agregar al carrito';
  return html`
    ${breadcrumbs([
      { label: 'Inicio', href: buildHref(ROUTES.home) },
      { label: 'Catálogo', href: buildHref(ROUTES.catalog) },
      { label: item.categoryName, href: toCatalogHref({ cat: item.category }) },
      { label: item.name },
    ])}
    <article class="product-page">
      <div class="product-page__media${out ? ' is-out' : ''}">
        <img src="${item.image}" alt="${item.name}, ${item.brand}" width="800" height="600" fetchpriority="high" referrerpolicy="no-referrer">
      </div>
      <div class="product-page__info">
        <p class="product-page__meta">${tagBadge(item.tag, tags)} <span class="product-page__label">${item.brand} · Ref. ${item.id.toUpperCase()}</span></p>
        <h1>${item.name}</h1>
        <p class="product-page__stock">${availability(item)}</p>
        ${pricing(item)}
        <div class="product-buy">
          ${out ? '' : quantityInput({ value: qty, max: item.effectiveStock })}
          <button type="button" class="btn btn--primary product-buy__add" data-add="${item.id}"${out ? ' disabled' : ''}>${addLabel}</button>
          ${wishButton({ id: item.id, name: item.name, saved: wished })}
        </div>
      </div>
      ${tabs(item, tab)}
      ${hints(item)}
    </article>
    <div class="buy-bar">
      <span class="buy-bar__price">${formatBs(item.finalPriceCents)}</span>
      <button type="button" class="btn btn--primary" data-add="${item.id}"${out ? ' disabled' : ''}>${addLabel}</button>
    </div>
  `;
}
