/** Minimum catalog size and options per configurator step (RF-01). */
export const MIN_PRODUCTS = 30;
export const MIN_PER_STEP = 3;

/** Required `compat` fields per category and their types (MODELADO_DATOS §4.4). */
export const REQUIRED_COMPAT = Object.freeze({
  cpu: { socket: 'string', tdpW: 'number', integratedGraphics: 'boolean', coolerIncluded: 'boolean' },
  motherboard: {
    socket: 'string', memoryType: 'string', ramSlots: 'int', maxRamGb: 'int',
    formFactor: 'string', m2Slots: 'int', sataPorts: 'int',
  },
  ram: { memoryType: 'string', modules: 'int', totalGb: 'int' },
  gpu: { lengthMm: 'int', tdpW: 'number' },
  storage: { interface: 'string' },
  psu: { watts: 'int', formFactor: 'string' },
  case: { supportedFormFactors: 'array', psuFormFactors: 'array', maxGpuLengthMm: 'int', maxCoolerHeightMm: 'int' },
  cooler: { sockets: 'array', maxTdpW: 'number', heightMm: 'int' },
});

const TYPE_CHECKS = {
  string: (v) => typeof v === 'string' && v !== '',
  number: (v) => typeof v === 'number' && Number.isFinite(v),
  int: (v) => Number.isInteger(v) && v >= 0,
  boolean: (v) => typeof v === 'boolean',
  array: (v) => Array.isArray(v) && v.length > 0,
};

const isObject = (v) => typeof v === 'object' && v !== null && !Array.isArray(v);

/**
 * Problems of one product, as English developer messages. Empty when the product is valid.
 * @param {any} product
 * @param {{ categoryIds: Set<string>, tagKeys: Set<string> }} context
 * @returns {string[]}
 */
export function productProblems(product, { categoryIds, tagKeys }) {
  if (!isObject(product)) return ['not an object'];
  const problems = [];
  for (const field of ['id', 'name', 'brand', 'category', 'image', 'description']) {
    if (typeof product[field] !== 'string' || product[field] === '') problems.push(`"${field}" must be a non-empty string`);
  }
  if (!categoryIds.has(product.category)) problems.push(`unknown category "${product.category}"`);
  if (!(typeof product.price === 'number' && product.price > 0)) problems.push('"price" must be greater than 0');
  if (!(typeof product.discount === 'number' && product.discount >= 0 && product.discount <= 100)) {
    problems.push('"discount" must be between 0 and 100');
  }
  if (!Number.isInteger(product.stock) || product.stock < 0) problems.push('"stock" must be an integer >= 0');
  if (product.tag !== null && !tagKeys.has(product.tag)) problems.push(`unknown tag "${product.tag}"`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(product.createdAt ?? '')) problems.push('"createdAt" must be YYYY-MM-DD');
  if (!isObject(product.specs)) problems.push('"specs" must be an object');
  if (!isObject(product.compat)) {
    problems.push('"compat" must be an object');
  } else {
    for (const [field, type] of Object.entries(REQUIRED_COMPAT[product.category] ?? {})) {
      if (!TYPE_CHECKS[type](product.compat[field])) problems.push(`"compat.${field}" must be a valid ${type}`);
    }
  }
  return problems;
}

/**
 * Keeps the valid products and checks catalog-level rules (MODELADO_DATOS §4.7).
 * `warnings` are for developers (English). `errors` are Spanish and make the whole file unusable.
 * @param {unknown} rawProducts
 * @param {{ categories: { id: string, name: string, step: number | null }[], tagKeys: Set<string> }} context
 * @returns {{ products: any[], warnings: string[], errors: string[] }}
 */
export function validateCatalog(rawProducts, { categories, tagKeys }) {
  if (!Array.isArray(rawProducts)) return { products: [], warnings: [], errors: ['El archivo de productos debe contener una lista.'] };

  const categoryIds = new Set(categories.map((c) => c.id));
  const seen = new Set();
  const products = [];
  const warnings = [];

  rawProducts.forEach((product, index) => {
    const problems = productProblems(product, { categoryIds, tagKeys });
    if (isObject(product) && seen.has(product.id)) problems.push(`duplicate id "${product.id}"`);
    if (problems.length > 0) {
      warnings.push(`Product #${index} (${product?.id ?? 'no id'}) skipped: ${problems.join('; ')}`);
      return;
    }
    seen.add(product.id);
    products.push(product);
  });

  const errors = [];
  if (products.length < MIN_PRODUCTS) {
    errors.push(`El catálogo debe tener al menos ${MIN_PRODUCTS} productos válidos (hay ${products.length}).`);
  }
  for (const category of categories.filter((c) => c.step !== null)) {
    const count = products.filter((p) => p.category === category.id).length;
    if (count < MIN_PER_STEP) {
      errors.push(`El paso «${category.name}» necesita al menos ${MIN_PER_STEP} productos (hay ${count}).`);
    }
  }
  return { products, warnings, errors };
}
