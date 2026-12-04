import { html } from '../lib/html.js';
import { icon } from '../lib/icons.js';
import { formatBs, formatDate } from '../lib/format.js';
import { MIN_COMPARED, MAX_COMPARED } from '../../domain/build-comparison.js';

/**
 * "Mis configuraciones" (RF-24, RF-25): load, delete and pick 2 to 3 builds to compare.
 * @param {{ items: Array<{ id: string, name: string, updatedAt: string, totalCents: number, unavailable: number }>, open: boolean, picked: Set<string>, activeId: string | null }} props
 */
export function savedBuilds({ items, open, picked, activeId }) {
  const canCompare = picked.size >= MIN_COMPARED && picked.size <= MAX_COMPARED;
  const full = picked.size >= MAX_COMPARED;
  return html`
    <section class="saved-builds" aria-label="Mis configuraciones">
      <button type="button" class="btn btn--secondary" data-saved-toggle aria-expanded="${open ? 'true' : 'false'}" aria-controls="saved-builds-body">
        ${icon('wallet')} Mis configuraciones (${items.length})
      </button>
      <div id="saved-builds-body" class="saved-builds__body"${open ? '' : ' hidden'}>
        ${items.length === 0
          ? html`<p class="saved-builds__empty">Aún no guardaste ninguna. Completa una configuración y pulsa «Guardar».</p>`
          : html`
            <ul class="saved-builds__list">
              ${items.map((item) => html`
                <li class="saved-builds__item${item.id === activeId ? ' is-active' : ''}">
                  <span class="saved-builds__pick">
                    <input type="checkbox" id="pick-${item.id}" data-pick="${item.id}"${picked.has(item.id) ? ' checked' : ''}${!picked.has(item.id) && full ? ' disabled' : ''}>
                    <label for="pick-${item.id}"><span class="sr-only">Comparar </span>${item.name}</label>
                  </span>
                  <span class="saved-builds__meta">${formatBs(item.totalCents)} · ${formatDate(item.updatedAt)}${item.id === activeId ? ' · editando' : ''}</span>
                  ${item.unavailable > 0 ? html`<span class="saved-builds__warn">${icon('alert-triangle')} ${item.unavailable} ${item.unavailable === 1 ? 'componente ya no existe' : 'componentes ya no existen'}</span>` : ''}
                  <span class="saved-builds__actions">
                    <button type="button" class="btn btn--secondary" data-load="${item.id}" aria-label="Cargar ${item.name}">Cargar</button>
                    <button type="button" class="btn btn--ghost" data-delete="${item.id}" aria-label="Eliminar ${item.name}">${icon('trash-2')}<span class="saved-builds__delete-text">Eliminar</span></button>
                  </span>
                </li>`)}
            </ul>
            <div class="saved-builds__footer">
              <button type="button" class="btn btn--primary" data-compare${canCompare ? '' : ' disabled'}>Comparar seleccionadas</button>
              <p class="saved-builds__hint" id="saved-builds-hint">${canCompare ? `${picked.size} seleccionadas.` : `Marca de ${MIN_COMPARED} a ${MAX_COMPARED} configuraciones para compararlas.`}</p>
            </div>`}
      </div>
    </section>`;
}
