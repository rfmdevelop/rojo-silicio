import { clampQuantity } from './stock.js';

/**
 * Pure cart rules (RF-28..RF-30, RF-34). A line is a loose product `{ type: 'product', refId, qty }` or a bundle
 * `{ type: 'build', lineId, name, components, qty }` whose components are a copy of the ids (RF-28).
 * `unitsInCart` is the single place that counts a product across loose lines and bundles (RF-29).
 * @typedef {{ type: 'product', refId: string, qty: number } | { type: 'build', lineId: string, name: string, components: Record<string, string | string[] | null>, qty: number }} CartLine
 */

/** Key that identifies a line: the product id or the bundle's line id. @param {CartLine} line */
export const lineKey = (line) => (line.type === 'build' ? line.lineId : line.refId);

/** Every product id of a bundle's components, one entry per unit. @param {Record<string, string | string[] | null>} components */
export const componentIds = (components) => Object.values(components).flat().filter(Boolean);

/** Units of each product that one unit of the line needs. @param {CartLine} line @returns {Map<string, number>} */
function perUnit(line) {
  const ids = line.type === 'build' ? componentIds(line.components) : [line.refId];
  const counts = new Map();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  return counts;
}

/**
 * Units of a product already in the cart, loose and inside bundles.
 * @param {CartLine[]} lines
 * @param {string} productId
 */
export function unitsInCart(lines, productId) {
  return lines.reduce((total, line) => total + line.qty * (perUnit(line).get(productId) ?? 0), 0);
}

/**
 * Largest quantity this line can have without any product exceeding its stock, counting the other lines (RF-29).
 * @param {CartLine[]} lines
 * @param {CartLine} line
 * @param {(productId: string) => number} stockOf Effective stock, 0 for unknown products.
 */
export function maxQuantity(lines, line, stockOf) {
  const others = lines.filter((other) => lineKey(other) !== lineKey(line));
  let max = Infinity;
  for (const [id, count] of perUnit(line)) max = Math.min(max, Math.floor((stockOf(id) - unitsInCart(others, id)) / count));
  return Number.isFinite(max) ? Math.max(0, max) : 0;
}

/**
 * Availability of a line (RF-34): `out` if a product has no stock or left the catalog, `short` if the cart asks
 * for more units of a product than are left. `problems` lists the products involved.
 * @param {CartLine[]} lines
 * @param {CartLine} line
 * @param {(productId: string) => number} stockOf
 * @returns {{ status: 'ok' | 'short' | 'out', available: number, problems: { productId: string, reason: 'out' | 'short', stock: number }[] }}
 */
export function lineAvailability(lines, line, stockOf) {
  const problems = [];
  for (const id of perUnit(line).keys()) {
    const stock = stockOf(id);
    if (stock <= 0) problems.push({ productId: id, reason: 'out', stock });
    else if (unitsInCart(lines, id) > stock) problems.push({ productId: id, reason: 'short', stock });
  }
  const status = problems.some((p) => p.reason === 'out') ? 'out' : problems.length > 0 ? 'short' : 'ok';
  return { status, available: maxQuantity(lines, line, stockOf), problems };
}

/**
 * Adds a bundle (a copy of the component ids). Quantities that would exceed any component's stock are cut (RF-29).
 * An identical bundle (same name and components) is merged into its line.
 * `blocking` is the product that limits it when nothing could be added.
 * @param {CartLine[]} lines
 * @param {{ lineId: string, name: string, components: Record<string, string | string[] | null> }} bundle
 * @param {number} qty
 * @param {(productId: string) => number} stockOf
 * @returns {{ lines: CartLine[], added: number, reason: 'out' | 'limit' | null, blocking: string | null }}
 */
export function addBuild(lines, bundle, qty, stockOf) {
  const requested = Math.max(1, Math.floor(Number(qty)) || 1);
  const candidate = { type: 'build', ...bundle, components: structuredClone(bundle.components), qty: 1 };
  let room = Infinity;
  let blocking = null;
  for (const [id, count] of perUnit(candidate)) {
    const left = Math.floor((stockOf(id) - unitsInCart(lines, id)) / count);
    if (left < room) {
      room = left;
      blocking = id;
    }
  }
  room = Math.max(0, room);
  const added = Math.min(requested, room);
  if (added === 0) return { lines, added: 0, reason: stockOf(blocking) <= 0 ? 'out' : 'limit', blocking };
  const signature = (c) => JSON.stringify(Object.entries(c).sort(([x], [y]) => x.localeCompare(y)));
  const same = lines.find((line) => line.type === 'build' && line.name === bundle.name && signature(line.components) === signature(candidate.components));
  const next = same
    ? lines.map((line) => (line === same ? { ...line, qty: line.qty + added } : line))
    : [...lines, { ...candidate, qty: added }];
  return { lines: next, added, reason: added < requested ? 'limit' : null, blocking: added < requested ? blocking : null };
}

/**
 * Adds units of a product without exceeding its effective stock (RF-29).
 * `reason` is `'out'` when nothing is available, `'limit'` when fewer units than requested were added.
 * @param {CartLine[]} lines
 * @param {string} productId
 * @param {number} qty Requested units.
 * @param {number} available Effective stock.
 * @returns {{ lines: CartLine[], added: number, reason: 'out' | 'limit' | null }}
 */
export function addProduct(lines, productId, qty, available) {
  const requested = Math.max(1, Math.floor(Number(qty)) || 1);
  const room = Math.max(0, available - unitsInCart(lines, productId));
  const added = Math.min(requested, room);
  if (added === 0) return { lines, added: 0, reason: available <= 0 ? 'out' : 'limit' };
  const exists = lines.some((line) => line.type === 'product' && line.refId === productId);
  const next = exists
    ? lines.map((line) => (line.type === 'product' && line.refId === productId ? { ...line, qty: line.qty + added } : line))
    : [...lines, { type: 'product', refId: productId, qty: added }];
  return { lines: next, added, reason: added < requested ? 'limit' : null };
}

/**
 * Sets the quantity of a line, kept between 1 and what it can have (`maxQuantity`).
 * Without room the line is left unchanged: it is already marked as unavailable.
 * @param {CartLine[]} lines
 * @param {string} key Line key (`lineKey`).
 * @param {unknown} qty
 * @param {number} available Largest quantity allowed for this line.
 * @returns {CartLine[]}
 */
export function setQuantity(lines, key, qty, available) {
  if (available <= 0) return lines;
  const next = clampQuantity(qty, available);
  return lines.map((line) => (lineKey(line) === key ? { ...line, qty: next } : line));
}

/**
 * @param {CartLine[]} lines
 * @param {string} key Line key (`lineKey`).
 * @returns {CartLine[]}
 */
export function removeLine(lines, key) {
  return lines.filter((line) => lineKey(line) !== key);
}

/**
 * Availability of a line (RF-34): `out` has no stock, `short` asks for more than is left.
 * Both block the payment until fixed or removed.
 * @param {number} qty
 * @param {number} available Effective stock.
 * @returns {'ok' | 'short' | 'out'}
 */
export function lineStatus(qty, available) {
  if (available <= 0) return 'out';
  return qty > available ? 'short' : 'ok';
}
