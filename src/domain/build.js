import { percentOf } from './money.js';

/**
 * Build model (RF-17..RF-23). A build keeps product ids per slot; `storage` is the only multiple slot.
 * The same shape is saved in `builds` and used by `presets.json`.
 * @typedef {{ cpu: string | null, motherboard: string | null, ram: string | null, gpu: string | null, storage: string[], psu: string | null, case: string | null, cooler: string | null }} Build
 */

/** Share above the required power under which a supply is reported as "margen justo". */
const TIGHT_HEADROOM_PERCENT = 10;

/** @returns {Build} */
export const emptyBuild = () => ({ cpu: null, motherboard: null, ram: null, gpu: null, storage: [], psu: null, case: null, cooler: null });

/**
 * Wizard steps in order (RF-17): the categories that have a step.
 * @param {any[]} categories
 */
export const stepCategories = (categories) => categories.filter((c) => c.step !== null).sort((a, b) => a.step - b.step);

/** @param {any[]} categories @returns {Record<string, number>} Slot → step number. */
export function stepOfSlots(categories) {
  return Object.fromEntries(stepCategories(categories).map((c) => [c.id, c.step]));
}

/**
 * Products of a build: one per slot, an array for `storage`, `null` for empty slots and unknown ids.
 * @param {Build} build
 * @param {Map<string, any>} productsById
 */
export function resolveComponents(build, productsById) {
  const components = {};
  for (const [slot, value] of Object.entries(build)) {
    components[slot] = Array.isArray(value)
      ? value.map((id) => productsById.get(id)).filter(Boolean)
      : (productsById.get(value) ?? null);
  }
  return components;
}

/** @param {Build} build @param {string} slot */
export const isFilled = (build, slot) => (Array.isArray(build[slot]) ? build[slot].length > 0 : build[slot] !== null);

/**
 * A slot is optional when its `optionalWhen` condition holds, for example `cpu.integratedGraphics` (RF-18).
 * @param {{ optionalWhen?: string }} category
 * @param {Record<string, any>} components
 */
export function isOptional(category, components) {
  if (!category.optionalWhen) return false;
  const [slot, field] = category.optionalWhen.split('.');
  return Boolean(components[slot]?.compat?.[field]);
}

/**
 * Required steps that are still empty.
 * @param {Build} build
 * @param {any[]} categories
 * @param {Record<string, any>} components
 */
export function missingSlots(build, categories, components) {
  return stepCategories(categories).filter((c) => c.required && !isFilled(build, c.id) && !isOptional(c, components));
}

/** @param {Build} build @param {string} slot @param {string} productId @returns {Build} */
export function setComponent(build, slot, productId) {
  if (Array.isArray(build[slot])) return { ...build, [slot]: build[slot].includes(productId) ? build[slot] : [...build[slot], productId] };
  return { ...build, [slot]: productId };
}

/** @param {Build} build @param {string} slot @param {string} [productId] Needed for `storage`. @returns {Build} */
export function removeComponent(build, slot, productId) {
  if (Array.isArray(build[slot])) return { ...build, [slot]: build[slot].filter((id) => id !== productId) };
  return { ...build, [slot]: null };
}

/** New order of the storage units (RUI-11). Ids that are not in the build are ignored. @param {Build} build @param {string[]} ids @returns {Build} */
export function reorderStorage(build, ids) {
  const kept = ids.filter((id) => build.storage.includes(id));
  return { ...build, storage: [...kept, ...build.storage.filter((id) => !kept.includes(id))] };
}

/**
 * Sum of the final prices of the chosen components, in cents.
 * @param {Record<string, any>} components
 * @param {(product: any) => number} priceOf
 */
export function buildTotalCents(components, priceOf) {
  return Object.values(components).flat().filter(Boolean).reduce((total, product) => total + priceOf(product), 0);
}

/**
 * Power meter (RF-22): estimated draw, the required power with margin and the supply, in watts.
 * `state`: `none` (no CPU or no supply yet), `insufficient`, `tight` (within 10 % of the requirement) or `ok`.
 * @param {Record<string, any>} components
 * @param {{ power: { basePowerW: number, marginPercent: number } }} settings
 */
export function estimatePower(components, settings) {
  const cpu = components.cpu;
  const estimatedW = (cpu?.compat.tdpW ?? 0) + (components.gpu?.compat.tdpW ?? 0) + settings.power.basePowerW;
  const requiredW = Math.ceil(estimatedW * (1 + settings.power.marginPercent / 100));
  const supplyW = components.psu?.compat.watts ?? null;
  let state = 'none';
  if (cpu && supplyW !== null) {
    if (supplyW < requiredW) state = 'insufficient';
    else state = supplyW < Math.ceil(requiredW * (1 + TIGHT_HEADROOM_PERCENT / 100)) ? 'tight' : 'ok';
  }
  return { estimatedW, requiredW, supplyW, state };
}

/**
 * Budget state (RF-23, RUI-04): no budget, under the warning share, close to the limit or over it.
 * Going over never blocks anything; it is only a warning.
 * @param {number} totalCents
 * @param {number | null} budgetCents
 * @param {number} warningPercent From `settings.budget.warningPercent`.
 * @returns {{ state: 'none' | 'ok' | 'warning' | 'over', percent: number, remainingCents: number }}
 */
export function budgetStatus(totalCents, budgetCents, warningPercent) {
  if (!budgetCents || budgetCents <= 0) return { state: 'none', percent: 0, remainingCents: 0 };
  const percent = Math.round((totalCents / budgetCents) * 100);
  const remainingCents = budgetCents - totalCents;
  if (totalCents > budgetCents) return { state: 'over', percent, remainingCents };
  return { state: totalCents >= percentOf(budgetCents, warningPercent) ? 'warning' : 'ok', percent, remainingCents };
}

/**
 * Restrictions inherited from the earlier steps, shown under the step title (PROTOTIPADO §7.3, RF-19).
 * @param {string} slot
 * @param {Record<string, any>} components
 * @param {{ power: { basePowerW: number, marginPercent: number } }} settings
 * @returns {string[]}
 */
export function stepConstraints(slot, components, settings) {
  const { cpu, motherboard: mb, gpu, psu } = components;
  const out = [];
  if (slot === 'motherboard' && cpu) out.push(`Socket ${cpu.compat.socket}`);
  if (slot === 'ram' && mb) out.push(mb.compat.memoryType, `hasta ${mb.compat.ramSlots} módulos`, `máx. ${mb.compat.maxRamGb} GB`);
  if (slot === 'storage' && mb) out.push(`${mb.compat.m2Slots} ranuras M.2`, `${mb.compat.sataPorts} puertos SATA`);
  if (slot === 'psu' && cpu) out.push(`al menos ${estimatePower({ cpu, gpu }, settings).requiredW} W`);
  if (slot === 'case') {
    if (mb) out.push(`placa ${mb.compat.formFactor}`);
    if (gpu) out.push(`GPU de ${gpu.compat.lengthMm} mm`);
    if (psu) out.push(`fuente ${psu.compat.formFactor}`);
  }
  if (slot === 'cooler' && cpu) out.push(`socket ${cpu.compat.socket}`, `${cpu.compat.tdpW} W`);
  if (slot === 'cooler' && components.case) out.push(`hasta ${components.case.compat.maxCoolerHeightMm} mm de alto`);
  return out;
}
