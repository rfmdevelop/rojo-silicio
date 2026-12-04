/**
 * Drag and drop for the configurator (RUI-11), the only place that calls SortableJS.
 * Cards of the current step are dragged to their slot in the live summary; units can be dragged out to remove
 * them and, in `storage`, reordered. Every drop goes through the same use case as a click, so the same
 * validations apply. The click/keyboard controls always exist; drag is an extra way.
 * `forceFallback` uses pointer events instead of native HTML5 drag, so it also works on touch screens
 * (long press, `delay`) and in automated browsers.
 *
 * @param {{
 *   root: HTMLElement,
 *   dropInfo: (slot: string, productId: string) => { valid: boolean, cause: string },
 *   onDrop: (slot: string, productId: string) => void,
 *   onSpill: (slot: string, productId: string) => void,
 *   onReorder: (productIds: string[]) => void,
 * }} options
 * @returns {() => void} Destroys every Sortable instance.
 */
export function mountBuildDropzone({ root, dropInfo, onDrop, onSpill, onReorder }) {
  const Sortable = /** @type {any} */ (globalThis).Sortable;
  if (!Sortable) return () => {};
  const instances = [];
  const slotLists = [...root.querySelectorAll('.slot__drop')];
  const common = { group: { name: 'build' }, forceFallback: true, fallbackOnBody: true, delay: 180, delayOnTouchOnly: true, animation: 120, ghostClass: 'is-ghost', chosenClass: 'is-chosen' };

  /** Highlights each slot as a valid or invalid target while a card is dragged (PROTOTIPADO §7.3). */
  function showTargets(productId) {
    for (const list of slotLists) {
      const slot = /** @type {HTMLElement} */ (list).dataset.slot;
      const info = dropInfo(slot, productId);
      const row = list.closest('.slot');
      row?.classList.add(info.valid ? 'is-valid-target' : 'is-invalid-target');
      const cause = row?.querySelector('.slot__cause');
      if (cause) cause.textContent = info.valid ? '' : info.cause;
    }
  }
  function clearTargets() {
    root.querySelectorAll('.is-valid-target, .is-invalid-target, .is-hover-target').forEach((row) => row.classList.remove('is-valid-target', 'is-invalid-target', 'is-hover-target'));
    root.querySelectorAll('.slot__cause').forEach((cause) => { cause.textContent = ''; });
  }

  const options = root.querySelector('.options');
  if (options) {
    instances.push(Sortable.create(options, {
      ...common,
      group: { name: 'build', pull: 'clone', put: false },
      sort: false,
      draggable: '.option[data-product-id]',
      handle: '.option__handle',
      onStart: (evt) => showTargets(evt.item.dataset.productId),
      onEnd: clearTargets,
    }));
  }

  for (const list of slotLists) {
    const slot = /** @type {HTMLElement} */ (list).dataset.slot;
    instances.push(Sortable.create(list, {
      ...common,
      group: { name: 'build', pull: true, put: true },
      sort: slot === 'storage',
      draggable: '.slot__item',
      removeOnSpill: true,
      onStart: (evt) => showTargets(evt.item.dataset.productId),
      onEnd: clearTargets,
      // The cause of an invalid slot is only shown for the slot under the pointer, floating over the list so nothing shifts.
      onMove: (evt) => {
        root.querySelectorAll('.is-hover-target').forEach((row) => row.classList.remove('is-hover-target'));
        evt.to.closest('.slot')?.classList.add('is-hover-target');
        return true;
      },
      // A card dropped here: the view validates and redraws, so the dropped clone is discarded.
      onAdd: (evt) => {
        const productId = evt.item.dataset.productId;
        evt.item.remove();
        onDrop(slot, productId);
      },
      onUpdate: () => onReorder([...list.querySelectorAll('.slot__item')].map((el) => /** @type {HTMLElement} */ (el).dataset.productId)),
      // A unit dropped outside every list is removed.
      onSpill: (evt) => onSpill(slot, evt.item.dataset.productId),
    }));
  }

  return () => {
    clearTargets();
    instances.forEach((instance) => instance.destroy());
  };
}
