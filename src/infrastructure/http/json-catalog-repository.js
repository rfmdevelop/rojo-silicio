import { DataLoadError } from '../../domain/errors.js';
import { validateCatalog } from '../../domain/catalog-validation.js';
import { shapeProblems } from '../../domain/data-shape.js';

const FILES = ['products', 'categories', 'compatibility', 'promotions', 'settings', 'presets'];

/** Presets are an optional improvement (RF-OP-01): the shop works without them. */
const OPTIONAL = new Set(['presets']);

/**
 * Loads and validates the JSON files in `data/` (RT-02, RT-08).
 * All files are fetched in parallel once per session; a failed load is not cached, so "Reintentar" works.
 * @param {{ fetchFn?: typeof fetch, baseUrl?: string, logger?: Pick<Console, 'warn' | 'error'> }} [options]
 */
export function createJsonCatalogRepository({ fetchFn = globalThis.fetch?.bind(globalThis), baseUrl = 'data/', logger = console } = {}) {
  /** @type {Promise<any> | null} */
  let loading = null;

  /** @param {string} name */
  async function readJson(name) {
    const fileName = `${name}.json`;
    let response;
    try {
      response = await fetchFn(`${baseUrl}${fileName}`, { cache: 'no-cache' });
    } catch (cause) {
      throw new DataLoadError({
        fileName, code: 'network', cause,
        message: `No pudimos descargar ${fileName}. Revisa tu conexión e intenta de nuevo.`,
      });
    }
    if (!response.ok) {
      throw new DataLoadError({
        fileName, code: 'http',
        message: `No pudimos leer ${fileName} (error ${response.status}).`,
      });
    }
    try {
      return await response.json();
    } catch (cause) {
      throw new DataLoadError({ fileName, code: 'malformed', cause, message: `El archivo ${fileName} está mal formado.` });
    }
  }

  /** @param {string} name */
  async function readOptional(name) {
    try {
      return await readJson(name);
    } catch (error) {
      logger.warn(`Optional file ${name}.json could not be loaded; continuing without it.`, error);
      return [];
    }
  }

  function assertShape(name, value) {
    const problems = shapeProblems[name]?.(value) ?? [];
    if (problems.length === 0) return;
    logger.error(`${name}.json has an unexpected shape:`, problems);
    throw new DataLoadError({
      fileName: `${name}.json`, code: 'invalid',
      message: `El archivo ${name}.json no tiene el formato esperado.`,
    });
  }

  async function loadAll() {
    const entries = await Promise.all(
      FILES.map(async (name) => [name, OPTIONAL.has(name) ? await readOptional(name) : await readJson(name)]),
    );
    const raw = Object.fromEntries(entries);

    for (const name of FILES) {
      if (name === 'products') continue;
      if (name === 'presets' && raw.presets.length === 0) continue;
      assertShape(name, raw[name]);
    }

    const { products, warnings, errors } = validateCatalog(raw.products, {
      categories: raw.categories,
      tagKeys: new Set(Object.keys(raw.settings.tags)),
    });
    warnings.forEach((warning) => logger.warn(warning));
    if (errors.length > 0) {
      logger.error('products.json is not usable:', errors);
      throw new DataLoadError({ fileName: 'products.json', code: 'invalid', message: errors[0] });
    }

    return {
      products,
      categories: raw.categories,
      compatibilityRules: raw.compatibility,
      promotions: raw.promotions,
      settings: raw.settings,
      presets: raw.presets,
    };
  }

  function load() {
    if (!loading) {
      loading = loadAll().catch((error) => {
        loading = null;
        throw error;
      });
    }
    return loading;
  }

  return {
    getProducts: async () => (await load()).products,
    getCategories: async () => (await load()).categories,
    getCompatibilityRules: async () => (await load()).compatibilityRules,
    getPromotions: async () => (await load()).promotions,
    getSettings: async () => (await load()).settings,
    getPresets: async () => (await load()).presets,
  };
}
