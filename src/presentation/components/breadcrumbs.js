import { html } from '../lib/html.js';

/**
 * Breadcrumb trail. On mobile only the "Volver" link to the parent is shown (PROTOTIPADO §4.3).
 * @param {{ label: string, href?: string }[]} trail The last item is the current page and has no href.
 */
export function breadcrumbs(trail) {
  const parent = [...trail].reverse().find((item) => item.href);
  return html`
    <nav class="breadcrumbs" aria-label="Migas de pan">
      ${parent ? html`<a class="breadcrumbs__back" href="${parent.href}"><span aria-hidden="true">‹</span> Volver</a>` : ''}
      <ol>
        ${trail.map((item, index) => html`<li>${item.href ? html`<a href="${item.href}">${item.label}</a>` : html`<span aria-current="page">${item.label}</span>`}${index < trail.length - 1 ? html`<span class="breadcrumbs__sep" aria-hidden="true">›</span>` : ''}</li>`)}
      </ol>
    </nav>
  `;
}
