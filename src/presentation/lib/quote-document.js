import { escapeHtml } from './html.js';
import { quoteSheet } from '../components/quote-sheet.js';

/** Styles of the downloadable file: it carries its own, always light, so it looks the same anywhere (RUI-08). */
const STYLES = `
*{box-sizing:border-box}
body{margin:0;padding:24px;background:#fff;color:#111;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.quote-sheet{max-width:820px;margin:0 auto}
.quote-sheet__head{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:16px 20px;background:#3D0410;color:#FAF8F6}
.quote-sheet__brand{margin:0;font-size:1.25rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase}
.quote-sheet__meta{text-align:right}.quote-sheet__meta p{margin:0}
.quote-sheet__meta h1{margin:0 0 4px;font-size:1.25rem}
.quote-sheet__expired{margin-left:6px;padding:1px 8px;border-radius:999px;background:#F6CB52;color:#3A2308;font-size:.8rem}
.quote-sheet__build{margin:20px 0 12px}
.quote-sheet__table{width:100%;border-collapse:collapse}
.quote-sheet__table th,.quote-sheet__table td{padding:8px 10px;border-bottom:1px solid #ddd;text-align:left;vertical-align:top}
.quote-sheet__table thead th{background:#f3f0ec;font-size:.85rem}
.quote-sheet__table .num{text-align:right;white-space:nowrap}
.quote-sheet__table tr{break-inside:avoid}
.quote-sheet__totals{margin:16px 0 0 auto;max-width:320px}
.quote-sheet__totals div{display:flex;justify-content:space-between;padding:4px 0}
.quote-sheet__totals dt,.quote-sheet__totals dd{margin:0}
.quote-sheet__total{border-top:2px solid #111;font-weight:700;font-size:1.15rem}
.quote-sheet__note{margin-top:20px;color:#444;font-size:.875rem}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
@page{size:A4;margin:15mm}
@media print{body{padding:0}.quote-sheet__head{background:#fff;color:#000;border-bottom:2px solid #000}}
`;

/**
 * Standalone HTML file of a quote (RF-26): all markup and styles inline, no scripts, no external resources.
 * @param {any} quote
 * @param {{ expired?: boolean }} [options]
 * @returns {string}
 */
export function quoteDocument(quote, options = {}) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cotización ${escapeHtml(quote.quoteNumber)} · Rojo Silicio</title>
<style>${STYLES}</style>
</head>
<body>
${quoteSheet(quote, options)}
</body>
</html>
`;
}
