import { html } from '../lib/html.js';
import { icon } from '../lib/icons.js';
import { formatBs } from '../lib/format.js';
import { buildHref, ROUTES } from '../../shared/routes.js';
import { productCard } from '../components/product-card.js';
import { sortSelect } from '../components/sort-select.js';

/** Static page structure; the dynamic parts are filled in by the view. */
export function catalogShell({ state, filterCount }) {
  return html`
    <section class="hero">
      <div class="hero__content">
        <h1>Arma tu PC para estas fiestas</h1>
        <p>Componentes con compatibilidad verificada para armar la computadora que necesitas.</p>
        <a class="btn btn--on-dark" href="${buildHref(ROUTES.configurator)}">Ir al configurador</a>
      </div>
    </section>

    <div class="catalog-layout">
      <dialog class="filter-panel" id="filter-panel" aria-label="Filtros de productos"></dialog>

      <section class="catalog-main" aria-labelledby="catalog-heading">
        <div class="catalog-toolbar">
          <h2 id="catalog-heading">Componentes</h2>
          <button type="button" class="btn btn--secondary catalog-toolbar__filters" data-action="open-filters">
            ${icon('sliders-horizontal')} Filtros${filterCount > 0 ? html` (${filterCount})` : ''}
          </button>
          <div class="view-toggle" role="group" aria-label="Tipo de vista">
            <button type="button" class="icon-button" data-view="grid" aria-pressed="${state.view === 'grid'}" aria-label="Vista de cuadrícula">${icon('layout-grid')}</button>
            <button type="button" class="icon-button" data-view="list" aria-pressed="${state.view === 'list'}" aria-label="Vista de lista">${icon('list')}</button>
          </div>
          <div data-sort-slot>${sortSelect(state.sort)}</div>
        </div>
        <p class="catalog-count" data-count></p>
        <div class="active-filters" data-chips></div>
        <div data-results aria-live="off">${skeletonGrid()}</div>
      </section>
    </div>
  `;
}

/** Loading placeholders with the same footprint as the product cards (RUI-05). */
export function skeletonGrid() {
  return html`<div class="product-grid" aria-busy="true">${Array.from({ length: 8 }, () => html`<div class="skeleton skeleton--card"></div>`)}</div>`;
}

/** Text of the result counter (RF-05). */
export function countText(shown, matched) {
  return `Mostrando ${shown} de ${matched} ${matched === 1 ? 'producto' : 'productos'}`;
}

/** Removable chips for every active filter, plus "Limpiar filtros" (RF-12). */
export function activeChips(state, categories) {
  const chips = [];
  if (state.q) chips.push(['q', `Búsqueda: ${state.q}`]);
  if (state.cat) chips.push(['cat', categories.find((c) => c.id === state.cat)?.name ?? state.cat]);
  for (const brand of state.brands) chips.push([`brand:${brand}`, brand]);
  if (state.minBs != null || state.maxBs != null) {
    const low = state.minBs != null ? formatBs(state.minBs * 100) : null;
    const high = state.maxBs != null ? formatBs(state.maxBs * 100) : null;
    chips.push(['price', low && high ? `${low} – ${high}` : low ? `Desde ${low}` : `Hasta ${high}`]);
  }
  if (state.onlyAvailable) chips.push(['disp', 'Solo en stock']);
  if (chips.length === 0) return '';
  return html`
    <span class="active-filters__label">Filtros activos:</span>
    ${chips.map(([key, label]) => html`<button type="button" class="chip" data-remove="${key}" aria-label="Quitar filtro: ${label}">${label} <span aria-hidden="true">×</span></button>`)}
    <button type="button" class="btn btn--ghost active-filters__clear" data-action="clear">Limpiar filtros</button>
  `;
}

/** Product grid or list with the "Cargar más" button (PROTOTIPADO §7.1). */
export function resultsList({ items, shown, tags, view, wished = new Set() }) {
  const visible = items.slice(0, shown);
  return html`
    <div class="product-grid product-grid--${view}">${visible.map((item) => productCard(item, { tags, view, wished: wished.has(item.id) }))}</div>
    ${items.length > shown ? html`<div class="load-more"><button type="button" class="btn btn--secondary" data-more>Cargar más productos</button></div>` : ''}
  `;
}

/** Empty state with a way out: clear filters and the most popular categories (RF-13). */
export function noResults(categories) {
  const suggestions = [...categories].sort((a, b) => b.total - a.total).slice(0, 3);
  return html`
    <section class="state-panel">
      <span class="state-panel__icon">${icon('search-x', 'icon icon--lg')}</span>
      <h2>No encontramos componentes con esos filtros</h2>
      <p>Prueba con otras palabras o quita algún filtro.</p>
      <button type="button" class="btn btn--primary" data-action="clear">Limpiar filtros</button>
      ${suggestions.length > 0 ? html`
        <p class="state-panel__hint">Categorías populares:</p>
        <div class="suggestions">${suggestions.map((c) => html`<button type="button" class="chip" data-set-cat="${c.id}">${c.name} (${c.total})</button>`)}</div>` : ''}
    </section>
  `;
}
