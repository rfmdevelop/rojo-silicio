/**
 * Downloads a quote as a standalone HTML file (RF-26), through a temporary object URL.
 * @param {{ render: (quote: any) => string, doc?: Document, urlApi?: Pick<typeof URL, 'createObjectURL' | 'revokeObjectURL'> }} deps
 * @returns {import('../../application/ports.js').QuoteExporter & { fileName: (quote: any) => string }}
 */
export function createQuoteHtmlExporter({ render, doc = globalThis.document, urlApi = globalThis.URL }) {
  const fileName = (quote) => `${quote.quoteNumber}.html`;
  return {
    fileName,
    download(quote) {
      const blob = new Blob([render(quote)], { type: 'text/html;charset=utf-8' });
      const url = urlApi.createObjectURL(blob);
      const link = doc.createElement('a');
      link.href = url;
      link.download = fileName(quote);
      doc.body.append(link);
      link.click();
      link.remove();
      // Some browsers read the URL asynchronously after the click.
      setTimeout(() => urlApi.revokeObjectURL(url), 1000);
    },
  };
}
