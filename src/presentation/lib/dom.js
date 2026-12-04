/**
 * @param {string} selector
 * @param {ParentNode} [root]
 */
export function qs(selector, root = document) {
  return root.querySelector(selector);
}

/**
 * @param {string} selector
 * @param {ParentNode} [root]
 */
export function qsa(selector, root = document) {
  return Array.from(root.querySelectorAll(selector));
}

/**
 * Replaces the content of `container` with a template result (see `html`).
 * @param {Element} container
 * @param {{ toString(): string }} template
 */
export function render(container, template) {
  container.innerHTML = String(template);
}

/**
 * Event delegation: calls `handler` when the event target is inside an element matching `selector`.
 * @param {Element | Document} root
 * @param {string} type
 * @param {string} selector
 * @param {(event: Event, match: Element) => void} handler
 * @returns {() => void} Function that removes the listener.
 */
export function delegate(root, type, selector, handler) {
  const listener = (event) => {
    const target = event.target instanceof Element ? event.target.closest(selector) : null;
    if (target && root.contains(target)) handler(event, target);
  };
  root.addEventListener(type, listener);
  return () => root.removeEventListener(type, listener);
}

/**
 * Moves focus to the first `<h1>` of the container without scrolling (accessibility on route change).
 * @param {Element} container
 */
export function focusHeading(container) {
  const heading = container.querySelector('h1');
  if (!heading) return;
  if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
  heading.focus({ preventScroll: true });
}

/**
 * Announces a message to screen readers through the polite live region (RNF-03).
 * @param {string} message
 */
export function announce(message) {
  const region = document.getElementById('live-region');
  if (!region) return;
  region.textContent = '';
  // A short delay makes screen readers announce repeated messages.
  setTimeout(() => {
    region.textContent = message;
  }, 50);
}

/**
 * Replaces any image that fails to load with the fallback image (RF-07).
 * Uses a capturing listener because `error` events do not bubble, and avoids inline handlers (CSP).
 * @param {string} fallbackSrc
 * @returns {() => void} Function that removes the listener.
 */
export function installImageFallback(fallbackSrc) {
  const listener = (event) => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || image.dataset.fallbackApplied) return;
    image.dataset.fallbackApplied = 'true';
    image.src = fallbackSrc;
  };
  document.addEventListener('error', listener, true);
  return () => document.removeEventListener('error', listener, true);
}

/**
 * Delays `fn` until `ms` milliseconds have passed without another call (for search-as-you-type).
 * @template {(...args: any[]) => void} F
 * @param {F} fn
 * @param {number} ms
 * @returns {F & { cancel(): void }}
 */
export function debounce(fn, ms) {
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  const debounced = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
  debounced.cancel = () => clearTimeout(timer);
  return /** @type {any} */ (debounced);
}
