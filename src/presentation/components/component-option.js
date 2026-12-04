import { html } from '../lib/html.js';
import { icon } from '../lib/icons.js';
import { formatBs } from '../lib/format.js';
import { buildHref, ROUTES } from '../../shared/routes.js';
import { tagBadge } from './tag-badge.js';
import { stockBadge } from './stock-badge.js';
import { keySpecs } from './product-summary.js';

/**
 * One selectable component of a wizard step (RF-19, RUI-09, PROTOTIPADO §7.3). A disabled one stays visible
 * with its cause; it uses `aria-disabled` (not `disabled`) so the cause can be read and focused.
 * The grip handle starts a drag to the summary slot (RUI-11); the button or checkbox is the keyboard alternative.
 * @param {{ item: any, state: 'selectable' | 'selected' | 'disabled', reasons: string[] }} option
 * @param {{ tags: Record<string, string>, multiple: boolean }} options
 */
export function componentOption({ item, state, reasons }, { tags, multiple }) {
  const disabled = state === 'disabled';
  const selected = state === 'selected';
  const reasonId = `reason-${item.id}`;
  const label = multiple ? 'Elegir' : selected ? 'Elegido' : 'Elegir';
  const control = multiple
    ? html`<label class="option__check"><input type="checkbox" data-choose="${item.id}"${selected ? ' checked' : ''}
        aria-disabled="${disabled}" aria-describedby="${reasonId}"> <span>${label}</span></label>`
    : html`<button type="button" class="btn ${selected ? 'btn--secondary' : 'btn--primary'} option__choose" data-choose="${item.id}"
        aria-pressed="${selected}" aria-disabled="${disabled}" aria-describedby="${reasonId}">
        ${selected ? icon('check') : ''}${label}<span class="sr-only">: ${item.name}</span></button>`;
  return html`
    <li class="option option--${state}" data-product-id="${item.id}">
      ${disabled ? '' : html`<span class="option__handle" title="Arrastra hasta el resumen" aria-hidden="true">${icon('grip-vertical')}</span>`}
      <img class="option__image" src="${item.image}" alt="" width="96" height="72" loading="lazy" referrerpolicy="no-referrer">
      <div class="option__body">
        <h3 class="option__name">${item.name}</h3>
        <p class="option__meta">${item.brand} · ${keySpecs(item)}</p>
        <p class="option__price"><span>${formatBs(item.finalPriceCents)}</span>
          ${item.hasDiscount ? html`<s><span class="sr-only">Precio anterior </span>${formatBs(item.priceCents)}</s>` : ''}
          ${tagBadge(item.tag, tags)} ${stockBadge(item.stockStatus, item.effectiveStock)}
          <a class="option__detail" href="${buildHref(ROUTES.product, { id: item.id })}">Ver detalle</a></p>
        ${disabled ? html`<ul class="option__reasons incompatible" id="${reasonId}">
          ${reasons.map((reason) => html`<li>${icon('x-circle')} <span>${reason}</span></li>`)}</ul>` : ''}
      </div>
      <div class="option__control">${control}</div>
    </li>`;
}

/**
 * First card of an optional step: skip it because the CPU already covers it (RF-18).
 * @param {{ label: string, selected: boolean }} props
 */
export function skipOption({ label, selected }) {
  return html`
    <li class="option option--special${selected ? ' option--selected' : ''}">
      <div class="option__body"><h3 class="option__name">${label}</h3>
        <p class="option__meta">Este procesador lo incluye: no necesitas elegir otro componente.</p></div>
      <div class="option__control"><button type="button" class="btn ${selected ? 'btn--secondary' : 'btn--primary'}" data-skip aria-pressed="${selected}">
        ${selected ? icon('check') : ''}${selected ? 'Elegido' : 'Elegir'}<span class="sr-only">: ${label}</span></button></div>
    </li>`;
}
