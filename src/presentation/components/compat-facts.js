import { toCatalogHref } from '../catalog-url.js';

/**
 * Compatibility data shown on the detail page (RF-16), per category: label, field, unit and icon kind.
 * `kind` picks the icon: socket, memory, power, size or other.
 */
const FACTS = {
  cpu: [
    ['Socket', 'socket', null, 'socket'],
    ['Consumo (TDP)', 'tdpW', 'W', 'power'],
    ['Gráficos integrados', 'integratedGraphics', null, 'other'],
    ['Cooler incluido', 'coolerIncluded', null, 'other'],
  ],
  motherboard: [
    ['Socket', 'socket', null, 'socket'],
    ['Tipo de memoria', 'memoryType', null, 'memory'],
    ['Ranuras de RAM', 'ramSlots', null, 'memory'],
    ['Memoria máxima', 'maxRamGb', 'GB', 'memory'],
    ['Formato', 'formFactor', null, 'size'],
    ['Ranuras M.2', 'm2Slots', null, 'other'],
    ['Puertos SATA', 'sataPorts', null, 'other'],
  ],
  ram: [
    ['Tipo de memoria', 'memoryType', null, 'memory'],
    ['Capacidad total', 'totalGb', 'GB', 'memory'],
    ['Módulos', 'modules', null, 'memory'],
    ['Velocidad', 'speedMhz', 'MHz', 'other'],
  ],
  gpu: [
    ['Longitud', 'lengthMm', 'mm', 'size'],
    ['Consumo (TDP)', 'tdpW', 'W', 'power'],
  ],
  storage: [
    ['Interfaz', 'interface', null, 'other'],
    ['Formato', 'formFactor', null, 'size'],
  ],
  psu: [
    ['Potencia', 'watts', 'W', 'power'],
    ['Formato', 'formFactor', null, 'size'],
  ],
  case: [
    ['Formatos de placa', 'supportedFormFactors', null, 'size'],
    ['Formatos de fuente', 'psuFormFactors', null, 'size'],
    ['Longitud máxima de GPU', 'maxGpuLengthMm', 'mm', 'size'],
    ['Altura máxima de cooler', 'maxCoolerHeightMm', 'mm', 'size'],
  ],
  cooler: [
    ['Sockets', 'sockets', null, 'socket'],
    ['TDP máximo', 'maxTdpW', 'W', 'power'],
    ['Altura', 'heightMm', 'mm', 'size'],
  ],
};

/** @param {unknown} value @param {string | null} unit */
function formatFact(value, unit) {
  if (typeof value === 'boolean') return value ? 'Sí' : 'No';
  if (Array.isArray(value)) return value.join(', ');
  return unit ? `${value} ${unit}` : String(value);
}

/**
 * Readable compatibility facts of a product, in display order. Empty for peripherals.
 * Fields the product does not have are skipped.
 * @param {{ category: string, compat: Record<string, unknown> }} product
 * @returns {{ label: string, value: string, kind: 'socket' | 'memory' | 'power' | 'size' | 'other' }[]}
 */
export function compatFacts(product) {
  return (FACTS[product.category] ?? [])
    .filter(([, field]) => product.compat[field] !== undefined)
    .map(([label, field, unit, kind]) => ({ label, value: formatFact(product.compat[field], unit), kind }));
}

/**
 * "Compatible con" links that open the catalog filtered by what this product needs next (PROTOTIPADO §7.2).
 * @param {{ category: string, compat: Record<string, any> }} product
 * @returns {{ text: string, href: string }[]}
 */
export function compatHints(product) {
  const { compat } = product;
  const link = (text, cat, q) => ({ text, href: toCatalogHref({ cat, q }) });
  if (product.category === 'cpu') return [link(`placas ${compat.socket}`, 'motherboard', compat.socket)];
  if (product.category === 'motherboard') {
    return [link(`procesadores ${compat.socket}`, 'cpu', compat.socket), link(`memoria ${compat.memoryType}`, 'ram', compat.memoryType)];
  }
  if (product.category === 'ram') return [link(`placas ${compat.memoryType}`, 'motherboard', compat.memoryType)];
  return [];
}
