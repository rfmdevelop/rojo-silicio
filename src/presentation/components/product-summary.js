/** Spec labels shown on a card, per category, in order. Missing ones are skipped. */
const KEY_SPECS = {
  cpu: ['Núcleos / hilos', 'Socket', 'TDP'],
  motherboard: ['Socket', 'Chipset', 'Formato'],
  ram: ['Tipo', 'Capacidad', 'Velocidad'],
  gpu: ['Memoria', 'Longitud', 'Consumo'],
  storage: ['Capacidad', 'Interfaz'],
  psu: ['Potencia', 'Certificación', 'Formato'],
  case: ['Formato', 'GPU máxima', 'Fuente'],
  cooler: ['Tipo', 'Altura', 'TDP soportado'],
  peripherals: ['Tipo'],
};

/**
 * One-line technical summary for a product card, for example `6 / 12 · AM5 · 65 W`.
 * Falls back to the first specs when the category has no preset.
 * @param {{ category: string, specs: Record<string, string> }} product
 * @returns {string}
 */
export function keySpecs(product) {
  const preferred = (KEY_SPECS[product.category] ?? []).map((label) => product.specs[label]).filter(Boolean);
  const values = preferred.length > 0 ? preferred : Object.values(product.specs).slice(0, 3);
  return values.join(' · ');
}
