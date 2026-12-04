/**
 * Side-by-side comparison of 2 to 3 builds (RF-25).
 *
 * @typedef {{ id: string, name: string, specs: Record<string, string>, finalPriceCents: number }} ComparedProduct
 * @typedef {{ id: string, name: string, totalCents: number, estimatedW: number, supplyW: number | null, components: Record<string, ComparedProduct[]> }} ComparedBuild
 * @typedef {{ key: string, label: string, kind: 'money' | 'watts' | 'text', values: Array<string | number | null>, different: boolean, best?: number }} ComparisonRow
 */

export const MIN_COMPARED = 2;
export const MAX_COMPARED = 3;

const same = (values) => values.every((value) => value === values[0]);

/** @param {ComparedProduct[]} products @param {(p: ComparedProduct) => string | null} pick */
function joined(products, pick) {
  const parts = products.map(pick).filter((part) => part !== null && part !== undefined);
  return parts.length === 0 ? null : parts.join(' + ');
}

/**
 * Index of the smallest number when the values differ, so "más barata" is only shown if it means something.
 * @param {Array<number | null>} values
 */
function lowestIndex(values) {
  const numbers = values.filter((v) => typeof v === 'number');
  if (numbers.length < 2 || same(values)) return undefined;
  return values.indexOf(Math.min(...numbers));
}

/**
 * @param {ComparedBuild[]} builds
 * @param {Array<{ id: string, name: string }>} slots Wizard steps in order.
 * @returns {{ summary: ComparisonRow[], sections: Array<{ slot: string, name: string, rows: ComparisonRow[] }> }}
 */
export function compareBuilds(builds, slots) {
  const totals = builds.map((b) => b.totalCents);
  const summary = [
    { key: 'total', label: 'Precio total', kind: 'money', values: totals, different: !same(totals), best: lowestIndex(totals) },
    ...(() => {
      const draw = builds.map((b) => b.estimatedW);
      const supply = builds.map((b) => b.supplyW);
      return [
        { key: 'draw', label: 'Consumo estimado', kind: 'watts', values: draw, different: !same(draw), best: lowestIndex(draw) },
        { key: 'supply', label: 'Potencia de la fuente', kind: 'watts', values: supply, different: !same(supply) },
      ];
    })(),
  ];

  const sections = slots.map(({ id, name }) => {
    const lists = builds.map((b) => b.components[id] ?? []);
    const names = lists.map((products) => joined(products, (p) => p.name));
    const prices = lists.map((products) => (products.length === 0 ? null : products.reduce((sum, p) => sum + p.finalPriceCents, 0)));
    const rows = [
      { key: `${id}:name`, label: 'Componente', kind: 'text', values: names, different: !same(names) },
      { key: `${id}:price`, label: 'Precio', kind: 'money', values: prices, different: !same(prices), best: lowestIndex(prices) },
    ];
    // Spec rows: every key that appears in any build, in first-seen order.
    const keys = [...new Set(lists.flatMap((products) => products.flatMap((p) => Object.keys(p.specs))))];
    for (const key of keys) {
      const values = lists.map((products) => joined(products, (p) => p.specs[key] ?? null));
      rows.push({ key: `${id}:${key}`, label: key, kind: 'text', values, different: !same(values) });
    }
    return { slot: id, name, rows: /** @type {ComparisonRow[]} */ (rows) };
  });

  return { summary: /** @type {ComparisonRow[]} */ (summary), sections };
}
