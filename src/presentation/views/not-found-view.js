import { html } from '../lib/html.js';
import { render } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { buildHref, ROUTES } from '../../shared/routes.js';

/** @returns {import('../router.js').View} */
export function createNotFoundView() {
  return {
    render({ container }) {
      render(
        container,
        html`
          <section class="state-panel">
            <span class="state-panel__icon">${icon('search-x', 'icon icon--lg')}</span>
            <h1>No encontramos esta página</h1>
            <p>La dirección no existe o el elemento que buscas ya no está disponible.</p>
            <a class="btn btn--primary" href="${buildHref(ROUTES.catalog)}">Ir al catálogo</a>
          </section>
        `,
      );
    },
  };
}
