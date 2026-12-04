/**
 * @typedef {{ path: string, query: Record<string, string> }} ParsedHash
 * @typedef {{ path: string }} RouteLike
 */

/**
 * Splits a location hash such as `#/catalogo?cat=gpu` into a normalized path and a query object.
 * @param {string} hash
 * @returns {ParsedHash}
 */
export function parseHash(hash) {
  const withoutHash = hash.startsWith('#') ? hash.slice(1) : hash;
  const [rawPath, ...rest] = withoutHash.split('?');
  let path = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  if (path.length > 1 && path.endsWith('/')) path = path.slice(0, -1);
  /** @type {Record<string, string>} */
  const query = {};
  for (const [key, value] of new URLSearchParams(rest.join('?'))) query[key] = value;
  return { path, query };
}

/** @param {string} segment */
function safeDecode(segment) {
  try {
    return decodeURIComponent(segment);
  } catch {
    return null;
  }
}

/**
 * Finds the route whose pattern matches `path` and extracts its parameters.
 * @template {RouteLike} T
 * @param {T[]} routes
 * @param {string} path
 * @returns {{ route: T, params: Record<string, string> } | null}
 */
export function matchRoute(routes, path) {
  const parts = path.split('/').filter(Boolean);
  for (const route of routes) {
    const pattern = route.path.split('/').filter(Boolean);
    if (pattern.length !== parts.length) continue;
    /** @type {Record<string, string>} */
    const params = {};
    let matched = true;
    for (let i = 0; i < pattern.length; i += 1) {
      if (pattern[i].startsWith(':')) {
        const value = safeDecode(parts[i]);
        if (value === null) {
          matched = false;
          break;
        }
        params[pattern[i].slice(1)] = value;
      } else if (pattern[i] !== parts[i]) {
        matched = false;
        break;
      }
    }
    if (matched) return { route, params };
  }
  return null;
}
