import { html } from '../lib/html.js';
import { render, delegate } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { formatBs, formatDate } from '../lib/format.js';
import { emptyState } from '../components/empty-state.js';
import { comparisonTable } from '../components/comparison-table.js';
import { buildHref, ROUTES } from '../../shared/routes.js';
import { MIN_COMPARED, MAX_COMPARED } from '../../domain/build-comparison.js';

/** @param {string | undefined} raw */
const parseIds = (raw) => [...new Set(String(raw ?? '').split(',').map((id) => id.trim()).filter(Boolean))].slice(0, MAX_COMPARED);

/**
 * Picker: choose 2 to 3 saved builds. Native form, so it also works with the keyboard alone.
 * @param {{ items: any[], picked: Set<string> }} props
 */
function picker({ items, picked }) {
  const full = picked.size >= MAX_COMPARED;
  const ready = picked.size >= MIN_COMPARED;
  return html`
    <form class="compare__picker" data-picker>
      <fieldset>
        <legend>Elige de ${MIN_COMPARED} a ${MAX_COMPARED} configuraciones</legend>
        <ul class="compare__choices">
          ${items.map((item) => html`
            <li>
              <input type="checkbox" id="cmp-${item.id}" value="${item.id}" data-choice${picked.has(item.id) ? ' checked' : ''}${!picked.has(item.id) && full ? ' disabled' : ''}>
              <label for="cmp-${item.id}"><strong>${item.name}</strong> <span>${formatBs(item.totalCents)} · ${formatDate(item.updatedAt)}</span></label>
            </li>`)}
        </ul>
      </fieldset>
      <div class="compare__picker-actions">
        <button type="submit" class="btn btn--primary"${ready ? '' : ' disabled'}>Comparar</button>
        <p class="compare__hint" aria-live="polite">${ready ? `${picked.size} seleccionadas.` : `Marca al menos ${MIN_COMPARED}.`}</p>
      </div>
    </form>`;
}

/**
 * Comparison view `#/comparar?ids=a,b,c` (RF-25).
 * @param {{ compare: (ids: string[]) => Promise<any>, list: () => Promise<any[]> }} deps
 * @returns {import('../router.js').View}
 */
export function createCompareView({ compare, list }) {
  /** @type {Array<() => void>} */
  let cleanups = [];
  return {
    async render({ container: root, query, router }) {
      const ids = parseIds(query.ids);
      const items = await list();
      if (items.length < MIN_COMPARED) {
        render(root, html`
          <header class="view-header"><h1>Comparar configuraciones</h1></header>
          ${emptyState({
            title: items.length === 0 ? 'Aún no tienes configuraciones guardadas' : 'Necesitas al menos dos configuraciones',
            message: `Guarda ${items.length === 0 ? 'dos o más' : 'otra'} desde el configurador para compararlas lado a lado.`,
            iconName: 'wallet',
            actionLabel: 'Ir al configurador',
            actionHref: buildHref(ROUTES.configurator),
          })}`);
        return;
      }

      const result = ids.length > 0 ? await compare(ids) : null;
      const picked = new Set(result?.ok ? result.columns.map((c) => c.id) : ids.filter((id) => items.some((item) => item.id === id)));
      const missing = result?.missingIds ?? [];
      render(root, html`
        <header class="view-header"><h1>Comparar configuraciones</h1></header>
        ${missing.length > 0 ? html`<div class="banner banner--error" role="alert"><p>${icon('alert-triangle')} ${missing.length === 1 ? 'Una configuración del enlace ya no existe y se omitió.' : `${missing.length} configuraciones del enlace ya no existen y se omitieron.`}</p></div>` : ''}
        ${picker({ items, picked })}
        ${result?.ok
          ? html`
            <label class="compare__only"><input type="checkbox" data-only-diff> Mostrar solo las diferencias</label>
            ${comparisonTable(result)}`
          : html`<p class="compare__hint">${ids.length === 0 ? 'Elige las configuraciones para ver su comparación.' : 'Quedan menos de dos configuraciones válidas: elige otras.'}</p>`}
      `);

      cleanups.push(delegate(root, 'change', '[data-choice]', () => {
        const checked = [...root.querySelectorAll('[data-choice]')].filter((el) => /** @type {HTMLInputElement} */ (el).checked);
        const count = checked.length;
        root.querySelectorAll('[data-choice]').forEach((el) => {
          const input = /** @type {HTMLInputElement} */ (el);
          input.disabled = !input.checked && count >= MAX_COMPARED;
        });
        const submit = /** @type {HTMLButtonElement} */ (root.querySelector('[data-picker] [type="submit"]'));
        submit.disabled = count < MIN_COMPARED;
        const hint = root.querySelector('.compare__picker-actions .compare__hint');
        if (hint) hint.textContent = count >= MIN_COMPARED ? `${count} seleccionadas.` : `Marca al menos ${MIN_COMPARED}.`;
      }));
      cleanups.push(delegate(root, 'submit', '[data-picker]', (event) => {
        event.preventDefault();
        const chosen = [...root.querySelectorAll('[data-choice]:checked')].map((el) => /** @type {HTMLInputElement} */ (el).value);
        if (chosen.length >= MIN_COMPARED) router.navigate(buildHref(ROUTES.compare, {}, { ids: chosen.join(',') }));
      }));
      cleanups.push(delegate(root, 'change', '[data-only-diff]', (_, el) => {
        root.querySelector('.compare__table')?.classList.toggle('only-diff', /** @type {HTMLInputElement} */ (el).checked);
      }));
      return undefined;
    },
    destroy() {
      cleanups.forEach((cleanup) => cleanup());
      cleanups = [];
    },
  };
}
