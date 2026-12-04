import { html } from '../lib/html.js';

/**
 * Product tag: Nuevo, Oferta or Más vendido (RF-02, IDENTIDAD §5). Renders nothing without a tag.
 * @param {string | null} tag Tag key from the catalog (`new`, `sale`, `bestseller`).
 * @param {Record<string, string>} labels Visible text per key, from `settings.tags`.
 */
export function tagBadge(tag, labels) {
  if (!tag || !labels[tag]) return '';
  return html`<span class="tag tag--${tag}">${labels[tag]}</span>`;
}
