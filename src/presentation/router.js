import { parseHash, matchRoute } from './route-matcher.js';
import { focusHeading } from './lib/dom.js';

/**
 * @typedef {{ render(ctx: RouteContext): void | Promise<void>, destroy?(): void }} View
 * @typedef {{ path: string, name: string, nav?: string, title?: string, redirect?: string, load?: () => View }} Route
 * @typedef {{ container: HTMLElement, params: Record<string, string>, query: Record<string, string>, path: string, setTitle(title: string): void, router: { setUrl(target: string, options?: { replace?: boolean }): void, navigate(target: string, options?: { replace?: boolean }): void } }} RouteContext
 */

const FORWARD_WINDOW_MS = 300;

/**
 * Hash router (RT-07): resolves `#/...` routes, destroys the previous view, renders the next one,
 * moves focus to the view heading and restores scroll on "Atrás".
 * @param {{ routes: Route[], notFound: Route, container: HTMLElement, onNavigate?: (route: Route, ctx: RouteContext) => void, onError?: (error: unknown, ctx: RouteContext) => void, siteName?: string }} options
 */
export function createRouter({ routes, notFound, container, onNavigate, onError, siteName = 'Rojo Silicio' }) {
  /** @type {View | null} */
  let currentView = null;
  let currentHash = '';
  let renderToken = 0;
  let firstRender = true;
  /** @type {Route | null} */
  let currentRoute = null;
  let forwardUntil = 0;
  /** @type {Map<string, number>} */
  const scrollPositions = new Map();

  function markForward() {
    forwardUntil = performance.now() + FORWARD_WINDOW_MS;
  }

  /** In-app links are forward navigations; any other hash change is "Atrás" or "Adelante". */
  function onLinkClick(event) {
    const link = event.target instanceof Element ? event.target.closest('a[href^="#/"]') : null;
    if (link) markForward();
  }

  function teardown() {
    if (!currentView) return;
    try {
      currentView.destroy?.();
    } catch (error) {
      console.error('View destroy failed', error);
    }
    currentView = null;
  }

  async function resolve() {
    const hash = window.location.hash || '#/';
    const { path, query } = parseHash(hash);
    const match = matchRoute(routes, path);

    if (match?.route.redirect) {
      // The resulting hashchange event renders the target route.
      window.location.replace(`#${match.route.redirect}`);
      return;
    }

    const isForward = performance.now() < forwardUntil;
    if (currentHash) scrollPositions.set(currentHash, window.scrollY);

    const route = match?.route ?? notFound;
    const params = match?.params ?? {};
    /** A view may replace the static route title, for example with the product name. */
    let titleOverride = null;
    /** @type {RouteContext} */
    const ctx = { container, params, query, path, router: api, setTitle: (title) => { titleOverride = title; } };
    const token = (renderToken += 1);

    teardown();
    container.replaceChildren();
    container.removeAttribute('aria-busy');
    // Each render gets its own root. A view whose `await` finishes after the person left writes into a root
    // that is no longer in the page, and its listeners go away with it, so it cannot touch the next view.
    const viewRoot = document.createElement('div');
    viewRoot.className = 'view-root';
    container.append(viewRoot);
    ctx.container = viewRoot;

    try {
      const view = /** @type {() => View} */ (route.load)();
      currentView = view;
      await view.render(ctx);
    } catch (error) {
      console.error('Route render failed', error);
      if (token === renderToken) onError?.(error, ctx);
      return;
    }
    if (token !== renderToken) return;

    currentHash = hash;
    currentRoute = route;
    const title = titleOverride ?? route.title;
    document.title = title ? `${title} · ${siteName}` : siteName;
    onNavigate?.(route, ctx);

    if (!firstRender) focusHeading(container);
    firstRender = false;
    window.scrollTo(0, isForward ? 0 : (scrollPositions.get(hash) ?? 0));
  }

  /**
   * Navigates programmatically to a path (without `#`) or an href starting with `#`.
   * @param {string} target
   * @param {{ replace?: boolean }} [options]
   */
  function navigate(target, { replace = false } = {}) {
    const hash = target.startsWith('#') ? target : `#${target}`;
    markForward();
    if (window.location.hash === hash) {
      resolve();
    } else if (replace) {
      window.location.replace(hash);
    } else {
      window.location.hash = hash;
    }
  }

  /**
   * Updates the URL without re-rendering the view, for filters that change in place.
   * "Atrás" still works: going back changes the hash and the router renders that URL.
   * @param {string} target
   * @param {{ replace?: boolean }} [options]
   */
  function setUrl(target, { replace = false } = {}) {
    const hash = target.startsWith('#') ? target : `#${target}`;
    if (hash === window.location.hash) return;
    const url = `${window.location.pathname}${window.location.search}${hash}`;
    window.history[replace ? 'replaceState' : 'pushState'](null, '', url);
    currentHash = hash;
  }

  const api = {
    navigate,
    setUrl,
    /** Name of the route currently shown. */
    getCurrentRoute: () => currentRoute?.name ?? null,
    /** Renders the current route again, for example after a failed load. */
    reload: () => resolve(),
    start() {
      document.addEventListener('click', onLinkClick);
      window.addEventListener('hashchange', resolve);
      return resolve();
    },
    stop() {
      document.removeEventListener('click', onLinkClick);
      window.removeEventListener('hashchange', resolve);
      teardown();
    },
  };

  return api;
}
