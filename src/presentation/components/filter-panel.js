import { html } from '../lib/html.js';
import { priceRange } from './price-range.js';

/**
 * Content of the filter panel: category with counts (RF-09), availability and brand with its own
 * search (RF-11), and price (RF-10). Rendered inside a `<dialog>` that is a side panel on desktop
 * and a full-screen modal on mobile.
 * @param {{ state: import('../catalog-url.js').CatalogState, result: any, hasFilters: boolean }} props
 */
export function filterPanel({ state, result, hasFilters }) {
  const allCount = result.categories.reduce((sum, category) => sum + category.count, 0);
  return html`
    <div class="filter-panel__header">
      <h2>Filtros</h2>
      <button type="button" class="icon-button filter-panel__close" data-action="close-filters" aria-label="Cerrar filtros">✕</button>
    </div>

    <div class="filter-panel__body">
      <fieldset class="filter-group">
        <legend>Categoría</legend>
        <label class="filter-option"><input type="radio" name="cat" value="" data-filter="cat"${state.cat ? '' : ' checked'}>
          <span>Todas</span><span class="filter-option__count">${allCount}</span></label>
        ${result.categories.map((category) => html`
          <label class="filter-option${category.count === 0 ? ' is-empty' : ''}"><input type="radio" name="cat" value="${category.id}" data-filter="cat"${state.cat === category.id ? ' checked' : ''}>
            <span>${category.name}</span><span class="filter-option__count">${category.count}</span></label>`)}
      </fieldset>

      <fieldset class="filter-group">
        <legend>Disponibilidad</legend>
        <label class="filter-option"><input type="checkbox" data-filter="disp"${state.onlyAvailable ? ' checked' : ''}>
          <span>Solo productos en stock</span></label>
      </fieldset>

      ${priceRange({ boundsMinBs: result.bounds.minBs, boundsMaxBs: result.bounds.maxBs, minBs: state.minBs, maxBs: state.maxBs })}

      <fieldset class="filter-group">
        <legend>Marca</legend>
        <label class="sr-only" for="brand-search">Buscar marca</label>
        <input type="search" id="brand-search" class="filter-search" data-brand-search placeholder="Buscar marca…" autocomplete="off">
        <div class="filter-brands" data-brand-list>
          ${result.brands.map((brand) => html`
            <label class="filter-option${brand.count === 0 && !state.brands.includes(brand.name) ? ' is-empty' : ''}" data-brand-name="${brand.name.toLowerCase()}">
              <input type="checkbox" value="${brand.name}" data-filter="brand"${state.brands.includes(brand.name) ? ' checked' : ''}>
              <span>${brand.name}</span><span class="filter-option__count">${brand.count}</span></label>`)}
        </div>
        <p class="filter-empty" data-brand-empty hidden>No hay marcas con ese nombre.</p>
      </fieldset>
    </div>

    <div class="filter-panel__footer">
      <button type="button" class="btn btn--secondary" data-action="clear"${hasFilters ? '' : ' disabled'}>Limpiar filtros</button>
      <button type="button" class="btn btn--primary filter-panel__apply" data-action="close-filters">Ver ${result.matched} ${result.matched === 1 ? 'resultado' : 'resultados'}</button>
    </div>
  `;
}
