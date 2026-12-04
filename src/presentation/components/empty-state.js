import { html } from '../lib/html.js';
import { icon } from '../lib/icons.js';

/**
 * State panel for empty results and placeholders: message, cause and one action (RUI-05).
 * @param {{ title: string, message?: string, iconName?: Parameters<typeof icon>[0], actionLabel?: string, actionHref?: string }} props
 */
export function emptyState({ title, message, iconName = 'info', actionLabel, actionHref }) {
  return html`
    <section class="state-panel">
      <span class="state-panel__icon">${icon(iconName, 'icon icon--lg')}</span>
      <h2>${title}</h2>
      ${message ? html`<p>${message}</p>` : ''}
      ${actionLabel && actionHref ? html`<a class="btn btn--secondary" href="${actionHref}">${actionLabel}</a>` : ''}
    </section>
  `;
}
