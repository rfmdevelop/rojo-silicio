import { html } from '../lib/html.js';

/**
 * Availability indicator (RF-06). Always a marker plus text, never color alone (IDENTIDAD §5).
 * @param {'in' | 'low' | 'out'} status
 * @param {number} effectiveStock
 */
export function stockBadge(status, effectiveStock) {
  const text = {
    in: 'En stock',
    low: `Quedan ${effectiveStock}`,
    out: 'Agotado',
  }[status];
  const marker = status === 'out' ? '○' : '●';
  return html`<span class="stock stock--${status}"><span aria-hidden="true">${marker}</span> ${text}</span>`;
}
