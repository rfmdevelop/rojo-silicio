import { html } from '../lib/html.js';
import { icon } from '../lib/icons.js';
import { formatBs } from '../lib/format.js';
import { buildHref, ROUTES } from '../../shared/routes.js';

const EMPTY = '—';

/** @param {{ kind: string }} row @param {string | number | null} value */
function formatValue(row, value) {
  if (value === null || value === undefined) return EMPTY;
  if (row.kind === 'money') return formatBs(/** @type {number} */ (value));
  if (row.kind === 'watts') return `${value} W`;
  return String(value);
}

function comparisonRow(row) {
  return html`
    <tr class="${row.different ? 'is-different' : 'is-same'}">
      <th scope="row">${row.label}${row.different ? html` <span class="compare__flag">Difiere</span>` : ''}</th>
      ${row.values.map((value, index) => html`
        <td${row.best === index ? ' class="is-best"' : ''}>${formatValue(row, value)}${row.best === index ? html` <span class="compare__best">${icon('check')} Menor</span>` : ''}</td>`)}
    </tr>`;
}

/**
 * Side-by-side table (RF-25). Rows that differ carry text, not only color, and every section is a `tbody`.
 * @param {{ columns: Array<{ id: string, name: string, unavailable: number }>, summary: any[], sections: any[] }} comparison
 */
export function comparisonTable({ columns, summary, sections }) {
  return html`
    <div class="compare__scroll" tabindex="0" role="region" aria-label="Tabla de comparación">
      <table class="compare__table">
        <caption class="sr-only">Comparación de ${columns.map((c) => c.name).join(', ')}. Las filas marcadas como «Difiere» no son iguales entre configuraciones.</caption>
        <thead>
          <tr>
            <td></td>
            ${columns.map((column) => html`
              <th scope="col">
                <span class="compare__name">${column.name}</span>
                ${column.unavailable > 0 ? html`<span class="compare__warn">${icon('alert-triangle')} ${column.unavailable} ${column.unavailable === 1 ? 'componente ya no existe' : 'componentes ya no existen'}</span>` : ''}
                <a class="compare__edit" href="${buildHref(ROUTES.configuratorBuild, { buildId: column.id })}">Editar</a>
              </th>`)}
          </tr>
        </thead>
        <tbody>
          <tr class="compare__section"><th colspan="${columns.length + 1}" scope="colgroup">Resumen</th></tr>
          ${summary.map((row) => comparisonRow(row))}
        </tbody>
        ${sections.map((section) => html`
          <tbody>
            <tr class="compare__section"><th colspan="${columns.length + 1}" scope="colgroup">${section.name}</th></tr>
            ${section.rows.map((row) => comparisonRow(row))}
          </tbody>`)}
      </table>
    </div>`;
}
