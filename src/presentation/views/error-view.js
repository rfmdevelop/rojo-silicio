import { html } from '../lib/html.js';
import { render, delegate, focusHeading } from '../lib/dom.js';
import { icon } from '../lib/icons.js';

/**
 * Shows a load or render failure with a retry button instead of a blank screen (RT-08).
 * @param {HTMLElement} container
 * @param {{ title?: string, message?: string, fileName?: string, onRetry: () => void }} options
 */
export function renderErrorView(container, { title = 'No pudimos cargar la tienda', message, fileName, onRetry }) {
  container.removeAttribute('aria-busy');
  render(
    container,
    html`
      <section class="state-panel state-panel--error" role="alert">
        <span class="state-panel__icon">${icon('alert-triangle', 'icon icon--lg')}</span>
        <h1>${title}</h1>
        <p>${message ?? 'Algo salió mal. Revisa tu conexión e intenta de nuevo.'}</p>
        ${fileName ? html`<p class="state-panel__detail">Archivo: ${fileName}</p>` : ''}
        <button type="button" class="btn btn--primary" data-action="retry">Reintentar</button>
      </section>
    `,
  );
  // Listen on the panel, which is recreated on every render, so retries never stack listeners.
  const panel = /** @type {HTMLElement} */ (container.querySelector('.state-panel'));
  delegate(panel, 'click', '[data-action="retry"]', onRetry);
  focusHeading(container);
}
