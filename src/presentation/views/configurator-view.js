import { render, delegate, announce } from '../lib/dom.js';
import { askAmount } from '../lib/notify.js';
import { toCents } from '../../domain/money.js';
import { removeComponent, reorderStorage } from '../../domain/build.js';
import { ROUTES, buildHref } from '../../shared/routes.js';
import { resetDraft } from '../builder-draft.js';
import { toastWarning, toastUndo } from '../components/toast.js';
import { mountBuildDropzone } from '../components/build-dropzone.js';
import { configuratorPage } from './configurator-markup.js';
import { createBuildFlows, removedMessage } from './configurator-flows.js';

const BUDGET_NOTICE = {
  warning: 'Te acercas al límite de tu presupuesto.',
  over: 'Excediste tu presupuesto.',
};

/**
 * Configurator view (RF-17..RF-23, RUI-09, RUI-11). Choosing by click, keyboard or drop runs the same use
 * case, so the same compatibility checks apply. The draft is kept outside the view so it survives navigation.
 * @param {{
 *   builder: { options: Function, select: Function, overview: Function },
 *   draft: ReturnType<typeof import('../builder-draft.js').createBuilderDraft>,
 *   saved: { list: () => Promise<any[]>, open: (id: string) => Promise<any>, save: (input: any) => Promise<any>, remove: (id: string) => any, restore: (record: any) => void },
 *   presets: { list: () => Promise<any[]>, apply: (id: string) => Promise<any> },
 *   onAction: (action: 'cart' | 'quote', build: any) => void,
 * }} deps
 * @returns {import('../router.js').View}
 */
export function createConfiguratorView({ builder, draft, saved, presets, onAction }) {
  /** @type {Array<() => void>} */
  let cleanups = [];
  let unmountDrop = () => {};
  let destroyed = false;
  let sort = 'precio-asc';
  /** @type {string | null} Name of the component the person changed last, for the banner (RF-21). */
  let changedName = null;
  let lastBudgetState = null;
  /** @type {{ rows: any[], options: any[] } | null} */
  let snapshot = null;
  /** Saved-builds panel state; it survives redraws (RF-24, RF-25). */
  let savedOpen = false;
  /** @type {Set<string>} */
  const picked = new Set();
  /** @type {import('../router.js').RouteContext['router'] | null} */
  let navigator = null;

  return {
    async render({ container: root, params, router }) {
      navigator = router;
      if (params.buildId) {
        const opened = await saved.open(params.buildId);
        if (opened) {
          if (draft.id !== opened.id) resetDraft(draft, opened);
          if (opened.removed > 0) toastWarning(removedMessage(opened.removed));
        } else {
          toastWarning('Esa configuración guardada ya no existe.');
          router.navigate(buildHref(ROUTES.configurator), { replace: true });
          return;
        }
      }

      async function draw(focusSelector) {
        const [overview, step, items, presetItems] = await Promise.all([
          builder.overview(draft.build, { budgetCents: draft.budgetCents }),
          builder.options(draft.build, draft.step, { sort }),
          saved.list(),
          presets.list(),
        ]);
        for (const id of [...picked]) if (!items.some((item) => item.id === id)) picked.delete(id);
        if (destroyed) return;
        unmountDrop();
        snapshot = { rows: overview.rows, options: step.options };
        const keepOpen = root.querySelector('.build-summary.is-open') !== null;
        render(root, configuratorPage({
          overview, step, current: draft.step, sort, budgetCents: draft.budgetCents, tags: step.tags, changedName,
          saved: { items, open: savedOpen, picked, activeId: draft.id }, draftName: draft.name, presets: presetItems,
        }));
        if (keepOpen) openSummary(true);
        unmountDrop = mountBuildDropzone({ root, dropInfo, onDrop: onDropOnSlot, onSpill: removeWithUndo, onReorder });
        announceBudget(overview.budget.state);
        if (focusSelector) /** @type {HTMLElement | null} */ (root.querySelector(focusSelector))?.focus();
      }

      /** Announces the budget only when a threshold is crossed (PROTOTIPADO §7.3). */
      function announceBudget(state) {
        if (state !== lastBudgetState && BUDGET_NOTICE[state]) announce(BUDGET_NOTICE[state]);
        lastBudgetState = state;
      }

      function openSummary(open) {
        root.querySelector('.build-summary')?.classList.toggle('is-open', open);
        root.querySelector('[data-summary-toggle]')?.setAttribute('aria-expanded', String(open));
      }

      const categoryName = (slot) => snapshot.rows.find((row) => row.category.id === slot)?.category.name ?? slot;
      const nameOf = (id) => snapshot.options.find((o) => o.item.id === id)?.item.name
        ?? snapshot.rows.flatMap((row) => row.items).find((item) => item.id === id)?.name ?? 'Componente';

      /** What a drop of this product on this slot would do (drag highlights, RUI-11). */
      function dropInfo(slot, productId) {
        const ownerRow = snapshot.rows.find((row) => row.items.some((item) => item.id === productId));
        const option = snapshot.options.find((o) => o.item.id === productId);
        const owner = ownerRow?.category.id ?? (option ? draft.step : null);
        if (owner !== slot) return { valid: false, cause: `Este componente va en «${categoryName(owner)}».` };
        if (option?.state === 'disabled') return { valid: false, cause: option.reasons[0] };
        return { valid: true, cause: '' };
      }

      async function choose(slot, productId, focusSelector) {
        const result = await builder.select(draft.build, slot, productId);
        if (!result.ok) {
          toastWarning(result.reasons.join(' '));
          await draw();
          return;
        }
        draft.build = result.build;
        changedName = categoryName(slot);
        announce(`${nameOf(productId)} elegido.`);
        await draw(focusSelector ?? `[data-choose="${productId}"]`);
      }

      /** A drop explains the cause when the slot is wrong or the option is disabled; otherwise it chooses like a click. */
      async function onDropOnSlot(slot, productId) {
        const info = dropInfo(slot, productId);
        if (!info.valid) {
          toastWarning(info.cause);
          await draw();
          return;
        }
        await choose(slot, productId);
      }

      async function removeWithUndo(slot, productId) {
        const previous = draft.build;
        draft.build = removeComponent(draft.build, slot, productId);
        changedName = null;
        toastUndo('Componente quitado', async () => {
          draft.build = previous;
          await draw();
          announce('Cambio deshecho.');
        });
        await draw();
      }

      async function onReorder(ids) {
        draft.build = reorderStorage(draft.build, ids);
        await draw();
      }

      async function go(slot, focusSelector = '#step-title') {
        draft.step = slot;
        openSummary(false);
        await draw(focusSelector);
        root.querySelector('#step-title')?.scrollIntoView?.({ block: 'start' });
      }

      const firstEmptyStep = () => snapshot.rows.find((row) => row.status === 'empty')?.category.id;
      const flows = createBuildFlows({
        root, draft, saved, presets, picked, nav: () => navigator, draw, go, firstEmptyStep,
        setChanged: (name) => { changedName = name; },
      });
      const { loadSaved, loadPreset, startNew, saveFlow, deleteSaved } = flows;

      const stepSlots = () => snapshot.rows.map((row) => row.category.id);
      await draw();

      cleanups.push(delegate(root, 'click', '[data-step]', (_, el) => go(el.getAttribute('data-step'))));
      cleanups.push(delegate(root, 'click', '[data-prev]', () => go(stepSlots()[Math.max(0, stepSlots().indexOf(draft.step) - 1)])));
      cleanups.push(delegate(root, 'click', '[data-next]', () => go(stepSlots()[Math.min(stepSlots().length - 1, stepSlots().indexOf(draft.step) + 1)])));
      cleanups.push(delegate(root, 'click', '[data-review]', () => go(snapshot.rows.find((row) => row.status === 'invalid').category.id)));
      cleanups.push(delegate(root, 'change', '[data-sort]', async (_, el) => {
        sort = /** @type {HTMLSelectElement} */ (el).value;
        await draw('[data-sort]');
      }));
      cleanups.push(delegate(root, 'click', '[data-choose]', (event, el) => {
        const id = el.getAttribute('data-choose');
        const option = snapshot.options.find((o) => o.item.id === id);
        const isCheckbox = el instanceof HTMLInputElement;
        if (option.state === 'disabled') {
          event.preventDefault();
          toastWarning(option.reasons.join(' '));
          return;
        }
        if (isCheckbox && !el.checked) {
          removeWithUndo(draft.step, id);
          return;
        }
        if (!isCheckbox && option.state === 'selected') return;
        choose(draft.step, id);
      }));
      cleanups.push(delegate(root, 'click', '[data-skip]', async () => {
        draft.build = removeComponent(draft.build, draft.step);
        changedName = null;
        await go(stepSlots()[Math.min(stepSlots().length - 1, stepSlots().indexOf(draft.step) + 1)]);
      }));
      cleanups.push(delegate(root, 'click', '[data-remove]', (_, el) => removeWithUndo(el.getAttribute('data-remove'), el.getAttribute('data-remove-id'))));
      cleanups.push(delegate(root, 'click', '[data-budget-edit]', async () => {
        const amount = await askAmount({ title: 'Presupuesto máximo', label: 'Monto en Bs', value: draft.budgetCents ? draft.budgetCents / 100 : null });
        if (amount === null) return;
        draft.budgetCents = toCents(amount);
        await draw('[data-budget-edit]');
      }));
      cleanups.push(delegate(root, 'click', '[data-budget-clear]', async () => {
        draft.budgetCents = null;
        await draw('[data-budget-edit]');
      }));
      cleanups.push(delegate(root, 'click', '[data-summary-toggle]', (_, el) => openSummary(el.getAttribute('aria-expanded') !== 'true')));
      cleanups.push(delegate(root, 'click', '[data-action]', (_, el) => {
        const action = el.getAttribute('data-action');
        if (action === 'save') saveFlow();
        else onAction(/** @type {'cart' | 'quote'} */ (action), draft.build);
      }));
      cleanups.push(delegate(root, 'click', '[data-saved-toggle]', async () => {
        savedOpen = !savedOpen;
        await draw('[data-saved-toggle]');
      }));
      cleanups.push(delegate(root, 'change', '[data-pick]', async (_, el) => {
        const id = el.getAttribute('data-pick');
        if (/** @type {HTMLInputElement} */ (el).checked) picked.add(id);
        else picked.delete(id);
        await draw(`[data-pick="${id}"]`);
      }));
      cleanups.push(delegate(root, 'click', '[data-compare]', () => navigator?.navigate(buildHref(ROUTES.compare, {}, { ids: [...picked].join(',') }))));
      cleanups.push(delegate(root, 'click', '[data-load]', (_, el) => loadSaved(el.getAttribute('data-load'))));
      cleanups.push(delegate(root, 'click', '[data-delete]', (_, el) => deleteSaved(el.getAttribute('data-delete'))));
      cleanups.push(delegate(root, 'click', '[data-new]', () => startNew()));
      cleanups.push(delegate(root, 'click', '[data-preset]', (_, el) => loadPreset(el.getAttribute('data-preset'))));
      return undefined;
    },

    destroy() {
      destroyed = true;
      unmountDrop();
      cleanups.forEach((cleanup) => cleanup());
      cleanups = [];
    },
  };
}
