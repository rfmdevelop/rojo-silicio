import { html } from '../lib/html.js';
import { formatBs } from '../lib/format.js';

/**
 * Ready-made builds to start from (RF-OP-01). Loading one fills the steps and the person keeps editing.
 * @param {{ items: Array<{ id: string, name: string, description: string, totalCents: number }>, activeId?: string | null }} props
 */
export function presetsPicker({ items }) {
  if (items.length === 0) return '';
  return html`
    <section class="presets" aria-labelledby="presets-title">
      <h2 id="presets-title" class="presets__title">Empieza desde una plantilla</h2>
      <ul class="presets__list">
        ${items.map((item) => html`
          <li>
            <button type="button" class="presets__item" data-preset="${item.id}">
              <span class="presets__name">${item.name}</span>
              <span class="presets__description">${item.description}</span>
              <span class="presets__price">${formatBs(item.totalCents)}</span>
              <span class="sr-only">Cargar plantilla ${item.name}</span>
            </button>
          </li>`)}
      </ul>
    </section>`;
}
