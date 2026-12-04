import { announce } from '../lib/dom.js';
import { askName } from '../lib/notify.js';
import { validateBuildName } from '../../domain/saved-build.js';
import { ROUTES, buildHref } from '../../shared/routes.js';
import { resetDraft } from '../builder-draft.js';
import { toastWarning, toastUndo, toastSuccess } from '../components/toast.js';

export const removedMessage = (count) =>
  `${count} ${count === 1 ? 'componente ya no existe' : 'componentes ya no existen'} en el catálogo: elige ${count === 1 ? 'otro' : 'otros'} en ${count === 1 ? 'su paso' : 'sus pasos'}.`;

/**
 * Flows of the configurator that replace or store the build in edition: load, new, preset, save and delete
 * (RF-24, RF-25, RF-OP-01). They share the draft with the view and ask it to redraw.
 * @param {{
 *   root: HTMLElement,
 *   draft: ReturnType<typeof import('../builder-draft.js').createBuilderDraft>,
 *   saved: any, presets: any, picked: Set<string>,
 *   nav: () => import('../router.js').RouteContext['router'] | null,
 *   draw: (focusSelector?: string) => Promise<void>,
 *   go: (slot: string) => Promise<void>,
 *   firstEmptyStep: () => string | undefined,
 *   setChanged: (name: string | null) => void,
 * }} deps
 */
export function createBuildFlows({ root, draft, saved, presets, picked, nav, draw, go, firstEmptyStep, setChanged }) {
  const hasContent = (d) => Object.values(d.build).flat().some(Boolean);

  /** Puts a saved build in the editor (RF-24). The previous draft can be brought back with "Deshacer". */
  async function loadSaved(id) {
    const opened = await saved.open(id);
    if (!opened) {
      toastWarning('Esa configuración ya no existe.');
      await draw();
      return;
    }
    const previous = { ...draft };
    resetDraft(draft, opened);
    setChanged(null);
    nav()?.setUrl(buildHref(ROUTES.configuratorBuild, { buildId: id }));
    if (hasContent(previous) && previous.id !== id) {
      toastUndo('Configuración cargada', async () => {
        Object.assign(draft, previous);
        nav()?.setUrl(buildHref(draft.id ? ROUTES.configuratorBuild : ROUTES.configurator, draft.id ? { buildId: draft.id } : {}));
        await draw();
        announce('Cambio deshecho.');
      });
    }
    await draw();
    announce(`«${opened.name}» cargada para editar.`);
    if (opened.removed > 0) {
      toastWarning(removedMessage(opened.removed));
      await go(firstEmptyStep() ?? 'cpu');
    } else {
      root.querySelector('#step-title')?.scrollIntoView?.({ block: 'start' });
    }
  }

  /** Fills the steps with a preset; the person edits it like any build. "Deshacer" brings the previous one back (RF-OP-01). */
  async function loadPreset(id) {
    const result = await presets.apply(id);
    if (!result.ok) {
      toastWarning('Esa plantilla ya no existe.');
      return;
    }
    const previous = { ...draft };
    resetDraft(draft, { build: result.build });
    setChanged(null);
    nav()?.setUrl(buildHref(ROUTES.configurator));
    if (hasContent(previous)) {
      toastUndo(`Cargaste la plantilla «${result.name}»`, async () => {
        Object.assign(draft, previous);
        nav()?.setUrl(buildHref(draft.id ? ROUTES.configuratorBuild : ROUTES.configurator, draft.id ? { buildId: draft.id } : {}));
        await draw();
        announce('Cambio deshecho.');
      });
    }
    await draw();
    announce(`Plantilla «${result.name}» cargada. Puedes cambiar cualquier paso.`);
    if (result.skipped.length > 0) {
      const names = result.skipped.map((entry) => `«${entry.name}»`).join(', ');
      toastWarning(`No pudimos poner ${names} (agotado o ya no es compatible): elige otro en su paso.`);
      await go(firstEmptyStep() ?? 'cpu');
    } else {
      root.querySelector('#step-title')?.scrollIntoView?.({ block: 'start' });
    }
  }

  async function startNew() {
    const previous = { ...draft };
    resetDraft(draft);
    setChanged(null);
    nav()?.setUrl(buildHref(ROUTES.configurator));
    if (hasContent(previous)) {
      toastUndo('Empezaste una configuración nueva', async () => {
        Object.assign(draft, previous);
        nav()?.setUrl(buildHref(draft.id ? ROUTES.configuratorBuild : ROUTES.configurator, draft.id ? { buildId: draft.id } : {}));
        await draw();
        announce('Cambio deshecho.');
      });
    }
    await draw('#step-title');
  }

  /** Asks for a name and saves; when editing a saved build it can update it or save a copy (RF-24). */
  async function saveFlow() {
    const answer = await askName({
      title: 'Guardar configuración',
      label: 'Nombre (de 3 a 40 caracteres)',
      value: draft.name,
      allowCopy: Boolean(draft.id),
      confirmText: draft.id ? 'Guardar cambios' : 'Guardar',
      validate: (value) => { const checked = validateBuildName(value); return checked.ok ? undefined : checked.message; },
    });
    if (!answer) return;
    const result = await saved.save({ name: answer.name, build: draft.build, budgetCents: draft.budgetCents, id: answer.asCopy ? null : draft.id });
    if (!result.ok) {
      toastWarning(result.message);
      return;
    }
    draft.id = result.id;
    draft.name = result.name;
    nav()?.setUrl(buildHref(ROUTES.configuratorBuild, { buildId: result.id }));
    toastSuccess(result.created ? `«${result.name}» guardada.` : `«${result.name}» actualizada.`);
    announce(`Configuración «${result.name}» guardada.`);
    await draw('[data-action="save"]');
  }

  async function deleteSaved(id) {
    const record = saved.remove(id);
    if (!record) return;
    picked.delete(id);
    const wasActive = draft.id === id;
    if (wasActive) {
      draft.id = null;
      draft.name = '';
      nav()?.setUrl(buildHref(ROUTES.configurator));
    }
    toastUndo(`Eliminaste «${record.name}»`, async () => {
      saved.restore(record);
      if (wasActive && draft.id === null) {
        draft.id = id;
        draft.name = record.name;
        nav()?.setUrl(buildHref(ROUTES.configuratorBuild, { buildId: id }));
      }
      await draw();
      announce(`«${record.name}» restaurada.`);
    });
    await draw('[data-saved-toggle]');
  }

  return { loadSaved, loadPreset, startNew, saveFlow, deleteSaved };
}
