import { html } from '../lib/html.js';
import { render, delegate, announce } from '../lib/dom.js';
import { icon } from '../lib/icons.js';
import { quoteSheet } from '../components/quote-sheet.js';
import { breadcrumbs } from '../components/breadcrumbs.js';
import { emptyState } from '../components/empty-state.js';
import { toastWarning, toastSuccess } from '../components/toast.js';
import { buildHref, ROUTES } from '../../shared/routes.js';

/**
 * Quote view `#/cotizacion/:quoteNumber` (RF-26, PROTOTIPADO §7.5). Printing uses the browser; the print styles
 * hide everything but the sheet and always use the light theme (RUI-08).
 * @param {{ getQuote: (quoteNumber: string) => Promise<any>, exporter: { download: (quote: any) => void }, print?: () => void, onAddToCart: (quote: any, state: { expired: boolean }) => void }} deps
 * @returns {import('../router.js').View}
 */
export function createQuoteView({ getQuote, exporter, print = () => window.print(), onAddToCart }) {
  /** @type {Array<() => void>} */
  let cleanups = [];
  return {
    async render({ container: root, params, setTitle }) {
      const found = await getQuote(params.quoteNumber);
      if (!found) {
        setTitle('Cotización no encontrada');
        render(root, html`
          <header class="view-header"><h1>Cotización no encontrada</h1></header>
          ${emptyState({
            title: 'No encontramos esa cotización',
            message: 'Pudo borrarse al reiniciar los datos guardados. Genera una nueva desde el configurador.',
            iconName: 'info',
            actionLabel: 'Ir al configurador',
            actionHref: buildHref(ROUTES.configurator),
          })}`);
        return;
      }
      const { quote, expired, pricesChanged } = found;
      setTitle(`Cotización ${quote.quoteNumber}`);
      render(root, html`
        <div class="quote-page">
          ${breadcrumbs([{ label: 'Armar mi PC', href: buildHref(ROUTES.configurator) }, { label: `Cotización ${quote.quoteNumber}` }])}
          ${expired ? html`<div class="banner banner--warning" role="status"><p>${icon('alert-triangle')} Esta cotización venció el ${quote.validUntil.split('-').reverse().join('/')}. Los precios pueden haber cambiado.</p></div>` : ''}
          ${pricesChanged ? html`<div class="banner banner--info" role="status"><p>${icon('info')} Los precios actuales difieren de los de esta cotización. Se conservan los precios cotizados.</p></div>` : ''}
          ${quoteSheet(quote, { expired })}
          <div class="quote-actions">
            <button type="button" class="btn btn--secondary" data-print>${icon('printer')} Imprimir</button>
            <button type="button" class="btn btn--secondary" data-download>${icon('download')} Descargar HTML</button>
            <button type="button" class="btn btn--primary" data-add>${icon('shopping-cart')} Agregar al carrito</button>
          </div>
        </div>`);
      cleanups.push(delegate(root, 'click', '[data-print]', () => print()));
      cleanups.push(delegate(root, 'click', '[data-download]', () => {
        try {
          exporter.download(quote);
          toastSuccess(`Descargaste ${quote.quoteNumber}.html`);
          announce('Cotización descargada.');
        } catch (error) {
          console.error('Quote download failed', error);
          toastWarning('No pudimos descargar el archivo. Intenta imprimirla.');
        }
      }));
      cleanups.push(delegate(root, 'click', '[data-add]', () => onAddToCart(quote, { expired })));
      return undefined;
    },
    destroy() {
      cleanups.forEach((cleanup) => cleanup());
      cleanups = [];
    },
  };
}
