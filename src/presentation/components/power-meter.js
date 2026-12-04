import { html } from '../lib/html.js';

const TEXT = {
  none: 'Elige procesador y fuente para estimar',
  ok: 'La fuente alcanza con margen',
  tight: 'Margen justo',
  insufficient: 'La fuente no alcanza',
};

/**
 * Power meter (RF-22): estimated draw against the power supply; text always accompanies the color.
 * @param {{ estimatedW: number, requiredW: number, supplyW: number | null, state: 'none' | 'ok' | 'tight' | 'insufficient' }} power
 */
export function powerMeter({ estimatedW, requiredW, supplyW, state }) {
  return html`
    <div class="power power--${state}">
      <p class="power__line"><span>Consumo estimado <strong>${estimatedW} W</strong></span>
        <span>Fuente <strong>${supplyW === null ? '—' : `${supplyW} W`}</strong></span></p>
      ${supplyW === null ? '' : html`<progress max="${Math.max(requiredW, supplyW)}" value="${requiredW}" aria-label="Consumo con margen: ${requiredW} W de ${supplyW} W"></progress>`}
      <p class="power__message">${TEXT[state]}${state === 'none' ? '' : html` · se recomiendan ${requiredW} W`}</p>
    </div>`;
}
