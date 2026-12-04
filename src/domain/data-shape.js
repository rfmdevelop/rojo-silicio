const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);
const isString = (v) => typeof v === 'string' && v !== '';
const isNumber = (v) => typeof v === 'number' && Number.isFinite(v);
const isIsoDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

/**
 * @param {unknown} value
 * @param {string} label
 * @param {(item: any, index: number) => string[]} itemProblems
 * @returns {string[]}
 */
function listProblems(value, label, itemProblems) {
  if (!Array.isArray(value)) return [`${label} must be an array`];
  if (value.length === 0) return [`${label} must not be empty`];
  return value.flatMap((item, index) => itemProblems(item, index).map((p) => `${label}[${index}]: ${p}`));
}

/** @param {Record<string, (v: any) => boolean>} checks */
function fieldProblems(item, checks) {
  if (!isObject(item)) return ['not an object'];
  return Object.entries(checks).filter(([field, ok]) => !ok(item[field])).map(([field]) => `invalid "${field}"`);
}

/** Shape problems (English, for the console) of each data file. Empty array means valid. */
export const shapeProblems = {
  categories: (value) =>
    listProblems(value, 'categories', (c) =>
      fieldProblems(c, {
        id: isString,
        name: isString,
        step: (v) => v === null || Number.isInteger(v),
        required: (v) => typeof v === 'boolean',
        multiple: (v) => typeof v === 'boolean',
      }),
    ),

  compatibility: (value) =>
    listProblems(value, 'compatibility', (r) =>
      fieldProblems(r, {
        id: isString,
        type: (v) => ['equals', 'lte', 'includes', 'countLte', 'power'].includes(v),
        left: isString,
        right: isString,
        message: isString,
      }),
    ),

  promotions: (value) =>
    listProblems(value, 'promotions', (p) =>
      fieldProblems(p, {
        code: isString,
        type: (v) => v === 'percent' || v === 'fixed',
        value: (v) => isNumber(v) && v >= 0,
        minSubtotal: (v) => isNumber(v) && v >= 0,
        validFrom: isIsoDate,
        validUntil: isIsoDate,
      }),
    ),

  presets: (value) =>
    listProblems(value, 'presets', (p) =>
      fieldProblems(p, { id: isString, name: isString, components: isObject }),
    ),

  settings: (value) =>
    fieldProblems(value, {
      currency: (v) => isObject(v) && isString(v.symbol) && isString(v.locale),
      shipping: (v) => isObject(v) && isNumber(v.flatCost) && isNumber(v.freeFrom),
      stock: (v) => isObject(v) && Number.isInteger(v.lowStockThreshold),
      power: (v) => isObject(v) && isNumber(v.basePowerW) && isNumber(v.marginPercent),
      budget: (v) => isObject(v) && isNumber(v.warningPercent),
      quote: (v) => isObject(v) && isString(v.prefix) && Number.isInteger(v.validityDays),
      order: (v) => isObject(v) && isString(v.prefix),
      tags: isObject,
      fallbackImage: isString,
    }),
};
