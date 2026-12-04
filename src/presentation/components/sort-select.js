import { html } from '../lib/html.js';

const OPTIONS = [
  ['recientes', 'Más recientes'],
  ['precio-asc', 'Precio: menor a mayor'],
  ['precio-desc', 'Precio: mayor a menor'],
  ['nombre', 'Nombre (A–Z)'],
];

/**
 * Sort selector (RF-05), a native `<select>`.
 * @param {string} current
 */
export function sortSelect(current) {
  return html`
    <label class="sort-select">
      <span class="sort-select__label">Ordenar por</span>
      <select id="catalog-sort" data-sort>
        ${OPTIONS.map(([value, label]) => html`<option value="${value}"${value === current ? ' selected' : ''}>${label}</option>`)}
      </select>
    </label>
  `;
}
