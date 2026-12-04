import { html } from '../lib/html.js';
import { icon } from '../lib/icons.js';

const STATUS_TEXT = { done: 'completado', invalid: 'requiere reemplazo', optional: 'opcional', empty: '' };

/**
 * Step indicator (PROTOTIPADO §7.3): every step is clickable. State is never color alone: check, warning icon or number.
 * @param {{ rows: { category: any, status: string, optional: boolean }[], current: string }} props
 */
export function configStepper({ rows, current }) {
  const index = rows.findIndex((row) => row.category.id === current);
  return html`
    <nav class="stepper" aria-label="Pasos del configurador">
      <p class="stepper__mobile" aria-hidden="true"><progress max="${rows.length}" value="${index + 1}"></progress></p>
      <ol class="stepper__list">
        ${rows.map(({ category, status, optional }, i) => {
          const active = category.id === current;
          const mark = status === 'done' ? icon('check') : status === 'invalid' ? icon('alert-triangle') : String(i + 1);
          const optionalMark = !category.required || optional;
          return html`<li class="step step--${status}${active ? ' is-active' : ''}">
            <button type="button" class="step__button" data-step="${category.id}" aria-current="${active ? 'step' : 'false'}">
              <span class="step__dot" aria-hidden="true">${mark}</span>
              <span class="step__label">${category.name}${optionalMark ? html`<span aria-hidden="true">*</span>` : ''}</span>
              <span class="sr-only">${[STATUS_TEXT[status], optionalMark && status !== 'optional' ? 'opcional' : ''].filter(Boolean).join(', ')}</span>
            </button></li>`;
        })}
      </ol>
    </nav>`;
}
