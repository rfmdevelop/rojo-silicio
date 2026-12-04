'use strict';
/* Rojo Silicio — clickable prototype (stage 4). Core: helpers, router, catalog, product, cart, checkout, orders.
   The configurator, compare and quote views live in configurator.js. Not production code. */

const D = window.DATA, S = D.settings, P = D.products;
const PBY = Object.fromEntries(P.map((p) => [p.id, p]));
const CATS = D.categories;
const CBY = Object.fromEntries(CATS.map((c) => [c.id, c]));
const FALLBACK = 'data:image/svg+xml,' + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#F3F0EC"/><g fill="none" stroke="#A8A097" stroke-width="6" stroke-linecap="round"><rect x="150" y="100" width="100" height="100" rx="14"/><rect x="175" y="125" width="50" height="50" rx="8"/><path d="M175 85v15M200 85v15M225 85v15M175 200v15M200 200v15M225 200v15M135 125h15M135 150h15M135 175h15M250 125h15M250 150h15M250 175h15"/></g><text x="200" y="255" text-anchor="middle" font-family="monospace" font-size="16" fill="#7D756C">SIN IMAGEN</text></svg>');

/* ---------- Templating (auto-escaping) ---------- */
class Raw { constructor(s) { this.s = s; } }
const raw = (s) => new Raw(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const part = (v) => (v == null || v === false ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(part).join('') : esc(v));
const h = (strs, ...vals) => new Raw(strs.reduce((o, s, i) => o + s + (i < vals.length ? part(vals[i]) : ''), ''));

/* ---------- Icons (Lucide paths) ---------- */
const ICONS = {
  cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  store: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/>',
  cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/>',
  columns: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v18M15 3v18"/>',
  package: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  xc: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54Z"/>',
  chevR: '<path d="m9 18 6-6-6-6"/>', chevL: '<path d="m15 18-6-6 6-6"/>', chevU: '<path d="m18 15-6-6-6 6"/>', chevD: '<path d="m6 9 6 6 6-6"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  printer: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  plus: '<path d="M5 12h14M12 5v14"/>', minus: '<path d="M5 12h14"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  wifi: '<path d="M12 20h.01M8.5 16.4a5 5 0 0 1 7 0M2 8.8a15 15 0 0 1 4.2-2.6M5 12.9a10 10 0 0 1 5.2-2.7M22 8.8a15 15 0 0 0-6-3.1M19 12.9a10 10 0 0 0-1.7-1.5M2 2l20 20"/>',
  pencil: '<path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2Z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M16 13H8M16 17H8"/>',
  sparkle: '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
};
const ic = (n, extra = '') => raw(`<svg class="i ${extra}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`);

/* ---------- Money, dates, stock ---------- */
const bs = (c) => {
  const neg = c < 0; c = Math.abs(c);
  return (neg ? '−' : '') + 'Bs ' + String(Math.floor(c / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + String(c % 100).padStart(2, '0');
};
const unit = (p) => Math.round((p.price * 100 * (100 - p.discount)) / 100);
const listC = (p) => p.price * 100;
const iso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dmy = (s) => { const [y, m, d] = s.slice(0, 10).split('-'); return `${d}/${m}/${y}`; };
const norm = (s) => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const eff = (p) => Math.max(0, p.stock - (ST.sold[p.id] || 0));
const stockState = (p) => { const e = eff(p); return e === 0 ? 'out' : e <= S.stock.lowStockThreshold ? 'low' : 'ok'; };

/* ---------- Storage (prototype keys, no schema versioning) ---------- */
const LS = {
  get(k, d) { try { const v = JSON.parse(localStorage.getItem('proto_' + k)); return v ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('proto_' + k, JSON.stringify(v)); } catch { toast('No hay espacio para guardar. Elimina configuraciones antiguas.', { type: 'error' }); } },
};
const ST = {
  cart: LS.get('cart', { lines: [], promo: null }), builds: LS.get('builds', []), quotes: LS.get('quotes', []),
  orders: LS.get('orders', []), sold: LS.get('sold', {}), wishlist: LS.get('wishlist', []), theme: LS.get('theme', null),
  draft: LS.get('draft', null),
};
const save = (k) => LS.set(k, ST[k]);
const uid = () => Math.random().toString(36).slice(2, 9);
const folio = (prefix, list) => {
  const d = iso().replaceAll('-', ''); const n = list.filter((x) => x.folio.startsWith(`${prefix}-${d}`)).length + 1;
  return `${prefix}-${d}-${String(n).padStart(3, '0')}`;
};

/* ---------- DOM helpers ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const app = $('#app');
const announce = (m) => { $('#live').textContent = ''; setTimeout(() => ($('#live').textContent = m), 50); };
function toast(msg, { type = 'success', undo = null } = {}) {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.innerHTML = `${ICONS ? `<svg class="i" viewBox="0 0 24 24">${ICONS[type === 'error' ? 'xc' : type === 'warn' ? 'alert' : 'check']}</svg>` : ''}<span>${esc(msg)}</span>`;
  if (undo) { const b = document.createElement('button'); b.textContent = 'Deshacer'; b.onclick = () => { undo(); el.remove(); }; el.appendChild(b); }
  const box = $('#toasts'); box.appendChild(el); while (box.children.length > 3) box.firstChild.remove();
  announce(msg); setTimeout(() => el.remove(), undo ? 6000 : 5000);
}
const dlg = $('#dlg');
const openDlg = (content) => { dlg.innerHTML = content.s; if (!dlg.open) dlg.showModal(); const f = $('input,button.btn-primary', dlg); if (f) f.focus(); };
const closeDlg = () => dlg.open && dlg.close();
const go = (hash) => { location.hash = hash; };
const msgBox = (kind, icon, text) => h`<div class="msg ${kind}" ${kind === 'bad' || kind === 'error' ? raw('role="alert"') : ''}>${ic(icon)}<span>${text}</span></div>`;

/* ---------- Pricing, cart ---------- */
function unitsInCart(pid, skipId) {
  return ST.cart.lines.reduce((n, l) => (l.id === skipId ? n : n + (l.type === 'product' ? (l.pid === pid ? l.qty : 0) : l.comps.includes(pid) ? l.qty : 0)), 0);
}
function lineInfo(l) {
  if (l.type === 'product') {
    const p = PBY[l.pid];
    return { name: p.name, img: p, unit: unit(p), list: listC(p), comps: null, ok: unitsInCart(p.id) <= eff(p), bad: unitsInCart(p.id) > eff(p) ? [p.name] : [], href: `#/producto/${p.id}` };
  }
  const ps = l.comps.map((id) => PBY[id]);
  const bad = ps.filter((p) => unitsInCart(p.id) > eff(p)).map((p) => p.name);
  return { name: l.name, img: ps.find((p) => p.category === 'case') || ps[0], unit: ps.reduce((s, p) => s + unit(p), 0), list: ps.reduce((s, p) => s + listC(p), 0), comps: ps, ok: !bad.length, bad };
}
function validatePromo(code, sub) {
  const pr = D.promotions.find((x) => x.code === code.trim().toUpperCase());
  if (!pr) return { ok: false, msg: `El código ${code.toUpperCase()} no existe.` };
  const today = iso();
  if (today < pr.validFrom) return { ok: false, msg: `El código ${pr.code} aún no está vigente: empieza el ${dmy(pr.validFrom)}.` };
  if (today > pr.validUntil) return { ok: false, msg: `El código ${pr.code} venció el ${dmy(pr.validUntil)}.` };
  if (sub < pr.minSubtotal * 100) return { ok: false, msg: `El código ${pr.code} requiere una compra mínima de ${bs(pr.minSubtotal * 100)}; te faltan ${bs(pr.minSubtotal * 100 - sub)}.` };
  const discount = pr.type === 'percent' ? Math.round((sub * pr.value) / 100) : Math.min(sub, pr.value * 100);
  return { ok: true, promo: pr, discount };
}
function cartSummary() {
  const infos = ST.cart.lines.map((l) => ({ l, i: lineInfo(l) }));
  const list = infos.reduce((s, { l, i }) => s + i.list * l.qty, 0);
  const sub = infos.reduce((s, { l, i }) => s + i.unit * l.qty, 0);
  let promo = null, promoMsg = null;
  if (ST.cart.promo) { const r = validatePromo(ST.cart.promo, sub); if (r.ok) promo = r; else promoMsg = r.msg; }
  const pd = promo ? promo.discount : 0;
  const after = sub - pd;
  const ship = !infos.length ? 0 : sub >= S.shipping.freeFrom * 100 ? 0 : S.shipping.flatCost * 100;
  return { infos, list, sub, productDisc: list - sub, promo, promoDisc: pd, promoMsg, ship, total: Math.max(0, after + ship), blocked: infos.some(({ i }) => !i.ok), count: infos.reduce((n, { l }) => n + l.qty, 0) };
}
function addProduct(pid, q = 1) {
  const p = PBY[pid], room = eff(p) - unitsInCart(pid);
  if (eff(p) === 0) return toast('Este producto está agotado.', { type: 'error' });
  if (room <= 0) return toast(`Ya tienes las ${eff(p)} unidades disponibles en tu carrito.`, { type: 'error' });
  const n = Math.min(q, room);
  const ex = ST.cart.lines.find((l) => l.type === 'product' && l.pid === pid);
  if (ex) ex.qty += n; else ST.cart.lines.push({ id: uid(), type: 'product', pid, qty: n });
  save('cart'); chrome(true);
  if (n < q) toast(`Solo quedan ${eff(p)} unidades: agregamos ${n}.`, { type: 'warn' });
  else toast(`Agregado: ${p.name}`);
  announce(`${p.name} agregado al carrito. ${cartSummary().count} artículos.`);
}
function addBuild(sel, name) {
  const comps = Object.entries(sel).flatMap(([k, v]) => (k === 'budget' || !v || v === 'none' ? [] : Array.isArray(v) ? v : [v]));
  const short = comps.find((id) => eff(PBY[id]) - unitsInCart(id) < 1);
  if (short) return toast(`${PBY[short].name} ya no tiene unidades disponibles.`, { type: 'error' });
  ST.cart.lines.push({ id: uid(), type: 'build', name, comps, qty: 1 }); save('cart'); chrome(true);
  toast(`Configuración «${name}» agregada al carrito.`); announce('Configuración agregada al carrito.');
}

/* ---------- Components ---------- */
const imgTag = (p, cls = '') => h`<img class="${cls}" src="${p.image}" alt="${p.brand} ${p.name}" width="400" height="300" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src=FALLBACK">`;
const tagBadge = (p) => p.tag && h`<span class="tag ${p.tag}">${S.tags[p.tag]}</span>`;
const stockBadge = (p) => {
  const st = stockState(p), e = eff(p);
  return h`<span class="stock ${st}">${st === 'out' ? '○' : '●'} ${st === 'out' ? 'Agotado' : st === 'low' ? `Pocas unidades (quedan ${e})` : 'En stock'}</span>`;
};
const priceBlock = (p) => h`<span class="price ${p.discount ? 'sale' : ''}">${bs(unit(p))}</span>${p.discount ? h`<span class="old">${bs(listC(p))}</span>` : ''}`;
const specLine = (p) => Object.values(p.specs).slice(0, 3).join(' · ');
function productCard(p) {
  const out = eff(p) === 0, wished = ST.wishlist.includes(p.id);
  return h`<article class="pcard ${out ? 'out' : ''}">
    <a class="pimg" href="#/producto/${p.id}" tabindex="-1" aria-hidden="true">${imgTag(p)}</a>
    <span class="tagpos">${tagBadge(p)}</span>
    <button class="iconbtn wish" data-act="wish" data-wish="${p.id}" data-id="${p.id}" aria-pressed="${wished}" aria-label="Guardar ${p.name} en deseos">${ic('heart')}</button>
    <div class="pbody">
      <div>
        <div class="tech">${CBY[p.category].name} · ${p.brand}</div>
        <a class="pname" href="#/producto/${p.id}">${p.name}</a>
        <div class="spec">${specLine(p)}</div>
      </div>
      <div class="pricebox">${priceBlock(p)}</div>
      ${stockBadge(p)}
      <button class="btn btn-primary btn-sm" data-act="add" data-id="${p.id}" ${out ? 'disabled' : ''}>${out ? 'Agotado' : h`${ic('cart')} Agregar`}</button>
    </div>
  </article>`;
}
const emptyState = (icon, title, text, action) => h`<div class="empty">${ic(icon)}<h2>${title}</h2><p>${text}</p>${action}</div>`;
const qtyCtl = (id, q, max, act) => h`<div class="qty" role="group" aria-label="Cantidad">
  <button data-act="${act}" data-id="${id}" data-d="-1" aria-label="Disminuir" ${q <= 1 ? 'disabled' : ''}>${ic('minus')}</button>
  <output aria-live="polite">${q}</output>
  <button data-act="${act}" data-id="${id}" data-d="1" aria-label="Aumentar" ${q >= max ? 'disabled' : ''}>${ic('plus')}</button></div>`;

/* ---------- Router ---------- */
const VIEWS = {};
const NAV = [['catalogo', 'Catálogo', 'Tienda', 'store'], ['configurador', 'Configurador', 'Armar', 'cpu'], ['comparar', 'Comparar', 'Comparar', 'columns'], ['pedidos', 'Pedidos', 'Pedidos', 'package']];
const NAV_OF = { catalogo: 'catalogo', producto: 'catalogo', deseos: 'catalogo', configurador: 'configurador', cotizacion: 'configurador', comparar: 'comparar', pedidos: 'pedidos', pedido: 'pedidos' };
let current = { name: '', param: '', q: {} };

function route() {
  closeDlg(); $('#search').classList.remove('open');
  const [path, qs] = (location.hash.slice(1) || '/').split('?');
  const segs = path.split('/').filter(Boolean);
  if (!segs.length) return void history.replaceState(null, '', '#/catalogo') || route();
  const name = segs[0], param = segs[1] ? decodeURIComponent(segs[1]) : '', q = Object.fromEntries(new URLSearchParams(qs || ''));
  current = { name, param, q };
  let out;
  if (window.__fail) out = errorView();
  else if (VIEWS[name]) { try { out = VIEWS[name](param, q); } catch (e) { console.error('View failed', e); out = errorView(); } }
  else out = notFound();
  app.innerHTML = `<div class="wrap">${out.html ? out.html.s : out.s}</div>`;
  chrome();
  if (out.mount) out.mount();
  document.title = `${out.title || $('h1', app)?.textContent || 'Rojo Silicio'} · Rojo Silicio`;
  if (!out.keepScroll) window.scrollTo(0, 0);
  const h1 = $('h1', app); if (h1) { h1.tabIndex = -1; h1.focus({ preventScroll: true }); }
}
const errorView = () => ({ title: 'Error', html: h`<div class="empty" style="margin-top:48px">${ic('wifi')}<h1>No pudimos cargar el catálogo</h1><p>No se pudo leer <code>products.json</code>. Revisa tu conexión o que el servidor local esté activo.</p><button class="btn btn-primary" data-act="retry">Reintentar</button></div>` });
const notFound = () => ({ title: 'No encontrada', html: emptyState('search', 'No encontramos esa página', 'La dirección no existe o fue movida.', h`<a class="btn btn-primary" href="#/catalogo">Ir al catálogo</a> <a class="btn btn-secondary" href="#/configurador">Armar mi PC</a>`) });

function chrome(pop) {
  const active = NAV_OF[current.name];
  $('#topnav').innerHTML = NAV.map(([r, l]) => `<a href="#/${r}" ${active === r ? 'aria-current="page"' : ''}>${l}</a>`).join('');
  $('#bottomnav').innerHTML = NAV.map(([r, , s, i]) => `<a href="#/${r}" ${active === r ? 'aria-current="page"' : ''}><svg class="i" viewBox="0 0 24 24">${ICONS[i]}</svg>${s}</a>`).join('');
  const n = cartSummary().count, dark = document.documentElement.dataset.theme === 'dark';
  $('#hactions').innerHTML = `
    <button class="iconbtn only-small" data-act="searchtoggle" aria-label="Buscar"><svg class="i" viewBox="0 0 24 24">${ICONS.search}</svg></button>
    <a class="iconbtn" href="#/deseos" aria-label="Lista de deseos (${ST.wishlist.length})"><svg class="i" viewBox="0 0 24 24">${ICONS.heart}</svg>${ST.wishlist.length ? `<span class="count">${ST.wishlist.length}</span>` : ''}</a>
    <button class="iconbtn" data-act="theme" aria-label="Cambiar a tema ${dark ? 'claro' : 'oscuro'}"><svg class="i" viewBox="0 0 24 24">${ICONS[dark ? 'sun' : 'moon']}</svg></button>
    <a class="iconbtn" href="#/carrito" aria-label="Carrito, ${n} artículos"><svg class="i" viewBox="0 0 24 24">${ICONS.cart}</svg><span class="count ${pop ? 'pop' : ''}" id="cartcount">${n}</span></a>`;
}
function applyTheme() {
  const t = ST.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.dataset.theme = t;
}

/* ---------- Catalog ---------- */
const CF0 = { q: '', cat: '', min: '', max: '', brands: [], avail: false, sort: 'new', vista: 'grid', n: 12, bq: '' };
let cf = { ...CF0 }, lastCat = '#/catalogo';
const MAXP = Math.ceil(Math.max(...P.map((p) => unit(p) / 100)) / 100) * 100;
function cfRead(q) {
  cf = { ...CF0, q: q.q || '', cat: q.cat || '', min: q.min || '', max: q.max || '', brands: q.marcas ? q.marcas.split(',') : [], avail: q.stock === '1', sort: q.orden || 'new', vista: q.vista || 'grid' };
  $('#q').value = cf.q;
}
function cfUrl() {
  const u = new URLSearchParams();
  if (cf.q) u.set('q', cf.q); if (cf.cat) u.set('cat', cf.cat); if (cf.min) u.set('min', cf.min); if (cf.max) u.set('max', cf.max);
  if (cf.brands.length) u.set('marcas', cf.brands.join(',')); if (cf.avail) u.set('stock', '1');
  if (cf.sort !== 'new') u.set('orden', cf.sort); if (cf.vista !== 'grid') u.set('vista', cf.vista);
  lastCat = '#/catalogo' + (u.toString() ? '?' + u : '');
  if (current.name === 'catalogo') history.replaceState(null, '', lastCat);
}
function matches(p, skip) {
  if (skip !== 'cat' && cf.cat && p.category !== cf.cat) return false;
  if (cf.q && !norm(`${p.name} ${p.brand} ${Object.values(p.specs).join(' ')} ${CBY[p.category].name}`).includes(norm(cf.q))) return false;
  const pr = unit(p) / 100;
  if (cf.min !== '' && pr < +cf.min) return false;
  if (cf.max !== '' && pr > +cf.max) return false;
  if (skip !== 'brand' && cf.brands.length && !cf.brands.includes(p.brand)) return false;
  if (cf.avail && eff(p) === 0) return false;
  return true;
}
const SORTS = { new: 'Más recientes', 'p-asc': 'Precio: menor a mayor', 'p-desc': 'Precio: mayor a menor', name: 'Nombre' };
function cfList() {
  const r = P.filter((p) => matches(p));
  const f = { new: (a, b) => b.createdAt.localeCompare(a.createdAt), 'p-asc': (a, b) => unit(a) - unit(b), 'p-desc': (a, b) => unit(b) - unit(a), name: (a, b) => a.name.localeCompare(b.name) };
  return r.sort(f[cf.sort]);
}
const cfActive = () => (cf.cat ? 1 : 0) + (cf.min !== '' || cf.max !== '' ? 1 : 0) + cf.brands.length + (cf.avail ? 1 : 0) + (cf.q ? 1 : 0);
function brandList() {
  const counts = {}; P.filter((p) => matches(p, 'brand')).forEach((p) => (counts[p.brand] = (counts[p.brand] || 0) + 1));
  const all = [...new Set(P.map((p) => p.brand))].sort().filter((b) => norm(b).includes(norm(cf.bq)));
  return all.length ? all.map((b) => h`<label class="opt"><input type="checkbox" data-in="brand" value="${b}" ${cf.brands.includes(b) ? 'checked' : ''}> ${b}<span class="n">${counts[b] || 0}</span></label>`) : h`<p class="muted" style="font-size:14px">Sin marcas para esa búsqueda.</p>`;
}
function sideDyn() {
  const base = P.filter((p) => matches(p, 'cat'));
  const cnt = (id) => base.filter((p) => p.category === id).length;
  return h`<div class="fgroup"><span class="tech">Categoría</span>
      <label class="opt"><input type="radio" name="cat" data-in="cat" value="" ${!cf.cat ? 'checked' : ''}> Todas<span class="n">${base.length}</span></label>
      ${CATS.map((c) => h`<label class="opt"><input type="radio" name="cat" data-in="cat" value="${c.id}" ${cf.cat === c.id ? 'checked' : ''}> ${c.name}<span class="n">${cnt(c.id)}</span></label>`)}</div>
    <div class="fgroup"><span class="tech">Disponibilidad</span>
      <label class="opt"><input type="checkbox" data-in="avail" ${cf.avail ? 'checked' : ''}> Solo en stock</label></div>
    <div class="fgroup"><span class="tech">Precio (Bs)</span>
      <input type="range" min="0" max="${MAXP}" step="50" value="${cf.max === '' ? MAXP : cf.max}" data-in="pmax" aria-label="Precio máximo">
      <div class="row2"><input type="number" min="0" placeholder="Mín" value="${cf.min}" data-in="pmin" aria-label="Precio mínimo"><input type="number" min="0" placeholder="Máx" value="${cf.max}" data-in="pmaxn" aria-label="Precio máximo"></div></div>
    <div class="fgroup"><span class="tech">Marca</span><div id="brandlist">${brandList()}</div></div>`;
}
function results() {
  const list = cfList(), shown = list.slice(0, cf.n);
  const chips = [];
  if (cf.q) chips.push(['q', `Búsqueda: ${cf.q}`]);
  if (cf.cat) chips.push(['cat', CBY[cf.cat].name]);
  if (cf.min !== '' || cf.max !== '') chips.push(['price', `Bs ${cf.min || 0} – ${cf.max || '∞'}`]);
  cf.brands.forEach((b) => chips.push(['brand:' + b, b]));
  if (cf.avail) chips.push(['avail', 'En stock']);
  return h`<div class="chips" ${chips.length ? '' : raw('hidden')}>${chips.map(([k, l]) => h`<span class="chip">${l}<button data-act="unchip" data-k="${k}" aria-label="Quitar filtro ${l}">${ic('x')}</button></span>`)}<button class="btn btn-ghost" data-act="clearf">Limpiar filtros</button></div>
    <p class="muted" style="margin-bottom:16px" role="status">Mostrando <b class="mono">${shown.length}</b> de <b class="mono">${list.length}</b> productos</p>
    ${list.length ? h`<div class="grid ${cf.vista === 'list' ? 'list' : ''}">${shown.map(productCard)}</div>
      ${list.length > shown.length ? h`<div style="text-align:center;margin-top:32px"><button class="btn btn-secondary" data-act="more">Cargar más (${list.length - shown.length})</button></div>` : ''}`
      : emptyState('search', 'No encontramos componentes con esos filtros', 'Prueba con otra búsqueda o quita algunos filtros.', h`<button class="btn btn-primary" data-act="clearf">Limpiar filtros</button>`)}`;
}
function refreshCatalog() {
  if (current.name !== 'catalogo') return;
  cfUrl(); $('#cat-results').innerHTML = results().s; $('#side-dyn').innerHTML = sideDyn().s;
  const b = $('#fcount'); if (b) b.textContent = cfActive() ? `(${cfActive()})` : '';
  const ok = $('#filters-apply'); if (ok) ok.textContent = `Ver ${cfList().length} resultados`;
}
VIEWS.catalogo = (_, q) => {
  cfRead(q); cfUrl();
  return {
    title: 'Catálogo',
    html: h`<section class="hero snow" aria-label="Promoción de temporada"><div><span class="tech" style="color:var(--oro-300)">Edición navideña</span>
        <h1>Arma tu PC para <em>estas fiestas</em></h1><p>Elige componentes compatibles paso a paso. Usa el código <span class="code">BIENVENIDO10</span> y llévate 10 % menos.</p>
        <a class="btn" href="#/configurador">${ic('cpu')} Ir al configurador</a></div>
      <svg class="star" viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" d="M50 8 L61 38 L93 40 L68 60 L77 92 L50 74 L23 92 L32 60 L7 40 L39 38 Z"/></svg></section>
    <div class="cat-layout">
      <aside class="filters" id="filters" aria-label="Filtros"><div class="toolbar"><h3 class="grow">Filtros</h3><button class="btn btn-ghost only-small" data-act="closefilters" aria-label="Cerrar filtros">${ic('x')}</button></div>
        <div class="fgroup"><label class="tech" for="bq">Buscar marca</label><input id="bq" type="text" placeholder="Ej. AMD" value="" data-in="bq" autocomplete="off"></div>
        <div id="side-dyn">${sideDyn()}</div>
        <button class="btn btn-secondary btn-block" data-act="clearf">Limpiar filtros</button>
        <button class="btn btn-primary btn-block only-small" id="filters-apply" data-act="closefilters" style="margin-top:12px">Ver resultados</button></aside>
      <section aria-labelledby="cat-title"><div class="toolbar"><h1 id="cat-title" class="grow" style="font-size:30px">Componentes</h1>
        <button class="btn btn-secondary btn-sm only-small" data-act="openfilters">${ic('filter')} Filtros <span id="fcount">${cfActive() ? `(${cfActive()})` : ''}</span></button>
        <div class="seg" role="group" aria-label="Vista"><button data-act="vista" data-v="grid" aria-pressed="${cf.vista === 'grid'}" aria-label="Cuadrícula">${ic('grid')}</button><button data-act="vista" data-v="list" aria-pressed="${cf.vista === 'list'}" aria-label="Lista">${ic('list')}</button></div>
        <label class="sr-only" for="sort">Ordenar por</label>
        <select id="sort" class="field" data-in="sort">${Object.entries(SORTS).map(([k, l]) => h`<option value="${k}" ${cf.sort === k ? 'selected' : ''}>${l}</option>`)}</select></div>
        <div id="cat-results">${results()}</div></section></div>`,
    mount() { $('#filters-apply').textContent = 'Ver resultados'; },
  };
};

/* ---------- Product detail ---------- */
const COMPAT_LABELS = { socket: 'Socket', memoryType: 'Tipo de memoria', tdpW: 'Consumo (TDP)', integratedGraphics: 'Gráficos integrados', coolerIncluded: 'Cooler incluido', formFactor: 'Factor de forma', ramSlots: 'Ranuras de RAM', maxRamGb: 'RAM máxima', m2Slots: 'Ranuras M.2', sataPorts: 'Puertos SATA', modules: 'Módulos', totalGb: 'Capacidad total', speedMhz: 'Velocidad', lengthMm: 'Longitud', interface: 'Interfaz', watts: 'Potencia', supportedFormFactors: 'Placas admitidas', maxGpuLengthMm: 'GPU máxima', maxCoolerHeightMm: 'Altura máx. de cooler', psuFormFactors: 'Fuentes admitidas', sockets: 'Sockets', heightMm: 'Altura', maxTdpW: 'TDP máximo' };
const compatVal = (k, v) => (typeof v === 'boolean' ? (v ? 'Sí' : 'No') : Array.isArray(v) ? v.join(', ') : /Mm$/.test(k) ? `${v} mm` : /W$/.test(k) && k !== 'maxRamGb' ? `${v} W` : /Gb$/.test(k) ? `${v} GB` : k === 'speedMhz' ? `${v} MHz` : v);
let detailQty = 1, detailTab = 'desc';
const detailTabHtml = (p) => {
  const dl = (obj, f = (k, v) => v) => h`<dl>${Object.entries(obj).map(([k, v]) => h`<div class="r"><dt>${COMPAT_LABELS[k] || k}</dt><dd>${f(k, v)}</dd></div>`)}</dl>`;
  if (detailTab === 'desc') return h`<div class="specs plain"><p style="max-width:70ch">${p.description}</p></div>`;
  if (detailTab === 'spec') return h`<div class="specs">${dl(p.specs)}</div>`;
  return h`<div class="specs">${Object.keys(p.compat).length ? dl(p.compat, compatVal) : h`<p>Este producto no tiene requisitos de compatibilidad.</p>`}</div>`;
};
VIEWS.producto = (id) => {
  const p = PBY[id]; if (!p) return notFound();
  detailQty = 1; detailTab = 'desc';
  const max = Math.max(1, eff(p) - unitsInCart(p.id)), out = eff(p) === 0, cfgable = !!CBY[p.category]?.step;
  return {
    title: p.name,
    html: h`<nav class="crumbs" aria-label="Migas"><a href="#/catalogo">Inicio</a> › <a href="${lastCat}">Catálogo</a> › <a href="#/catalogo?cat=${p.category}">${CBY[p.category].name}</a> › <span>${p.name}</span></nav>
    <div class="detail"><div class="bigimg">${imgTag(p)}</div>
      <div class="buy"><div class="toolbar">${tagBadge(p)}<span class="tech">${p.brand} · ${p.id.toUpperCase()}</span></div>
        <h1>${p.name}</h1>${stockBadge(p)}
        <div class="pricebox" style="padding:0">${priceBlock(p)}${p.discount ? h`<span class="tag sale">−${p.discount} %</span>` : ''}</div>
        <div class="toolbar"><div id="dqty">${qtyCtl(p.id, 1, max, 'dqty')}</div>
          <button class="btn btn-primary btn-cta grow" data-act="addqty" data-id="${p.id}" ${out ? 'disabled' : ''}>${ic('cart')} ${out ? 'Agotado' : 'Agregar al carrito'}</button></div>
        <div class="toolbar"><button class="btn btn-secondary btn-sm" data-act="wish" data-wish="${p.id}" data-id="${p.id}" aria-pressed="${ST.wishlist.includes(p.id)}">${ic('heart')} Guardar en deseos</button>
          ${cfgable ? h`<button class="btn btn-secondary btn-sm" data-act="usecfg" data-id="${p.id}">${ic('cpu')} Usar en el configurador</button>` : ''}</div>
        ${!out && max === 1 && eff(p) > 1 ? msgBox('info', 'info', 'Máximo disponible en tu carrito.') : ''}</div></div>
    <div class="tabs" role="tablist">${[['desc', 'Descripción'], ['spec', 'Especificaciones'], ['compat', 'Compatibilidad']].map(([k, l]) => h`<button role="tab" data-act="tab" data-t="${k}" aria-selected="${k === 'desc'}">${l}</button>`)}</div>
    <div id="tabpanel" role="tabpanel">${detailTabHtml(p)}</div>`,
  };
};

/* ---------- Wishlist ---------- */
VIEWS.deseos = () => {
  const list = ST.wishlist.map((id) => PBY[id]).filter(Boolean);
  return { title: 'Mis deseos', html: h`<div class="page-head"><h1>Mis deseos</h1><span class="muted">${list.length} productos</span></div>
    ${list.length ? h`<div class="grid">${list.map(productCard)}</div>` : emptyState('heart', 'Aún no tienes favoritos', 'Marca el corazón de los productos que te interesen.', h`<a class="btn btn-primary" href="${lastCat}">Ver catálogo</a>`)}` };
};

/* ---------- Cart ---------- */
function lineHtml(l, i, readonly) {
  const max = l.type === 'product' ? eff(PBY[l.pid]) - unitsInCart(l.pid, l.id) : 99;
  const bundle = i.comps && h`<details class="bundle"><summary>${i.comps.length} componentes · ver detalle</summary><ul class="bundle-list">${i.comps.map((c) => h`<li><span>${CBY[c.category].name}: ${c.name}</span><span class="mono">${bs(unit(c))}</span></li>`)}</ul></details>`;
  return h`<article class="line ${i.ok ? '' : 'unavail'}">
    ${imgTag(i.img)}
    <div><span class="tech">${l.type === 'build' ? '🧩 Paquete · ' : ''}${l.type === 'product' ? CBY[PBY[l.pid].category].name : 'Configuración'}</span>
      ${i.href ? h`<a class="nm" href="${i.href}">${i.name}</a>` : h`<div class="nm">${i.name}</div>`}${bundle}</div>
    ${readonly ? h`<span class="mono">× ${l.qty}</span>` : l.type === 'product' ? qtyCtl(l.id, l.qty, Math.max(1, max), 'lqty') : h`<span class="mono">× ${l.qty}</span>`}
    <div class="price ${i.list > i.unit ? 'sale' : ''}">${bs(i.unit * l.qty)}${i.list > i.unit ? h`<br><span class="old">${bs(i.list * l.qty)}</span>` : ''}</div>
    ${!i.ok ? h`<div class="sub">${msgBox('error', 'xc', h`<b>${i.bad.join(', ')}</b> ya no está disponible. Quita la línea${l.type === 'build' ? ' o reemplaza el componente en el configurador' : ''}.`)}</div>` : ''}
    ${readonly ? '' : h`<div class="sub toolbar"><button class="btn btn-ghost" data-act="rmline" data-id="${l.id}">${ic('trash')} Quitar</button>${l.type === 'build' ? h`<span class="muted" style="font-size:13px">Editar: vuelve al configurador y guarda otra versión.</span>` : ''}</div>`}</article>`;
}
function totalsBox(c, { withPromo, cta }) {
  const need = Math.max(0, S.shipping.freeFrom * 100 - c.sub), pct = Math.min(100, (c.sub / (S.shipping.freeFrom * 100)) * 100);
  return h`<aside class="totals" aria-label="Resumen"><h2 style="font-size:20px">Resumen</h2>
    <div class="tr"><span>Subtotal</span><span class="mono">${bs(c.list)}</span></div>
    <div class="tr disc"><span>Descuentos de producto</span><span class="mono">−${bs(c.productDisc).replace('−', '')}</span></div>
    <div class="tr disc"><span>${c.promo ? `Cupón ${c.promo.promo.code}` : 'Código promocional'}</span><span class="mono">${c.promo ? '−' + bs(c.promoDisc) : '—'}</span></div>
    <div class="tr"><span>Envío</span><span class="mono">${c.ship ? bs(c.ship) : c.infos.length ? 'Gratis' : '—'}</span></div>
    <div class="tr t"><span>Total</span><span class="mono">${bs(c.total)}</span></div>
    ${c.infos.length ? h`<div><div class="bar free ${need ? '' : ''}" aria-hidden="true"><i style="width:${pct}%"></i></div><p class="muted" style="font-size:13px;margin-top:6px">${need ? `Te faltan ${bs(need)} para envío gratis.` : '¡Envío gratis!'}</p></div>` : ''}
    ${withPromo ? h`<form class="promo" data-form="promo"><label class="sr-only" for="pcode">Código promocional</label><input id="pcode" class="field" placeholder="Código promocional" autocomplete="off"><button class="btn btn-secondary">Aplicar</button></form>
      ${c.promo ? h`<div><span class="chip ok">${c.promo.promo.code}<button data-act="rmpromo" aria-label="Quitar cupón">${ic('x')}</button></span> <span class="muted" style="font-size:13px">${c.promo.promo.description}</span></div>` : ''}
      ${c.promoMsg ? msgBox('error', 'xc', c.promoMsg) : ''}<div id="promoerr"></div>` : ''}
    ${cta}</aside>`;
}
VIEWS.carrito = () => {
  const c = cartSummary();
  if (!c.infos.length) return { title: 'Carrito', html: h`<h1 style="margin-bottom:24px">Tu carrito</h1>${emptyState('cart', 'Tu carrito está vacío', 'Agrega componentes sueltos o arma una computadora completa.', h`<a class="btn btn-primary" href="${lastCat}">Ir al catálogo</a> <a class="btn btn-secondary" href="#/configurador">Armar mi PC</a>`)}` };
  return { title: 'Carrito', html: h`<div class="page-head"><h1>Tu carrito <span class="muted mono" style="font-size:20px">(${c.count})</span></h1><button class="btn btn-ghost" data-act="clearcart">${ic('trash')} Vaciar carrito</button></div>
    <div class="two"><div><div class="lines">${c.infos.map(({ l, i }) => lineHtml(l, i))}</div><p style="margin-top:20px"><a class="btn btn-ghost" href="${lastCat}">${ic('chevL')} Continuar comprando</a></p></div>
    ${totalsBox(c, { withPromo: true, cta: h`<a class="btn btn-primary btn-cta btn-block" href="#/checkout" ${c.blocked ? raw('aria-disabled="true" tabindex="-1" onclick="return false"') : ''}>Continuar al pago</a>${c.blocked ? msgBox('error', 'xc', 'Quita las líneas no disponibles para continuar.') : ''}`})}</div>` };
};

/* ---------- Checkout ---------- */
let co = { name: '', phone: '', email: '', city: '', address: '', method: 'Visa', card: '', exp: '', cvv: '' }, coErr = {};
const needCard = () => co.method === 'Visa' || co.method === 'Mastercard';
const VALID = {
  name: (v) => (v.trim().length < 3 ? 'Ingresa tu nombre completo.' : ''),
  phone: (v) => (/^\d{8}$/.test(v.replace(/\s/g, '')) ? '' : 'El teléfono debe tener 8 dígitos.'),
  email: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Ingresa un correo válido, por ejemplo nombre@dominio.com.'),
  city: (v) => (v.trim() ? '' : 'Este campo es obligatorio.'),
  address: (v) => (v.trim() ? '' : 'Este campo es obligatorio.'),
  card: (v) => (!needCard() || /^\d{16}$/.test(v.replace(/\s/g, '')) ? '' : 'La tarjeta debe tener 16 dígitos.'),
  exp: (v) => {
    if (!needCard()) return '';
    const m = /^(\d{2})\/(\d{2})$/.exec(v); if (!m || +m[1] < 1 || +m[1] > 12) return 'Usa el formato MM/AA.';
    return new Date(2000 + +m[2], +m[1], 1) > new Date() ? '' : 'La fecha de expiración debe ser futura.';
  },
  cvv: (v) => (!needCard() || /^\d{3,4}$/.test(v) ? '' : 'El CVV debe tener 3 o 4 dígitos.'),
};
const fld = (id, label, extra = '') => h`<div class="fl ${extra}"><label for="f-${id}">${label} *</label>
  <input class="field" id="f-${id}" data-f="${id}" value="${co[id]}" ${coErr[id] ? raw('aria-invalid="true"') : ''} aria-describedby="e-${id}" ${raw(id === 'email' ? 'type="email" autocomplete="email"' : id === 'phone' ? 'inputmode="numeric" autocomplete="tel"' : id === 'card' ? 'inputmode="numeric" autocomplete="cc-number" placeholder="0000 0000 0000 0000"' : id === 'exp' ? 'placeholder="MM/AA" autocomplete="cc-exp"' : id === 'cvv' ? 'type="password" inputmode="numeric" autocomplete="cc-csc" maxlength="4"' : '')}>
  <div class="err" id="e-${id}">${coErr[id] ? h`${ic('xc')}${coErr[id]}` : ''}</div></div>`;
const payFields = () => needCard() ? h`${fld('card', 'Número de tarjeta', 'full')}${fld('exp', 'Expira (MM/AA)')}${fld('cvv', 'CVV')}`
  : co.method === 'PayPal' ? h`<div class="full">${msgBox('info', 'info', 'Serás redirigido a PayPal para autorizar el pago (simulado).')}</div>`
  : h`<div class="full" style="text-align:center"><div class="qr" role="img" aria-label="Código QR ilustrativo"></div><p class="muted">Escanea para pagar (simulado).</p></div>`;
VIEWS.checkout = () => {
  const c = cartSummary();
  if (!c.infos.length) { history.replaceState(null, '', '#/carrito'); return VIEWS.carrito(); }
  coErr = {};
  return { title: 'Checkout', html: h`<nav class="crumbs"><a href="#/carrito">Carrito</a> › <span>Checkout</span></nav><h1 style="margin-bottom:24px">Finalizar compra</h1>
    ${c.blocked ? msgBox('error', 'xc', h`Hay productos no disponibles. <a href="#/carrito">Vuelve al carrito</a> para quitarlos.`) : ''}
    <form class="two" id="coform" novalidate><div><div id="coerrs"></div>
      <section class="card" style="margin-bottom:24px"><h2 class="section-t"><b>1</b> Resumen de tu pedido</h2><div class="lines">${c.infos.map(({ l, i }) => lineHtml(l, i, true))}</div><p style="margin-top:12px"><a href="#/carrito">‹ Volver al carrito</a></p></section>
      <section class="card"><h2 class="section-t"><b>2</b> Datos de entrega</h2><div class="fgrid">${fld('name', 'Nombre completo', 'full')}${fld('phone', 'Teléfono')}${fld('email', 'Correo electrónico')}${fld('city', 'Ciudad')}${fld('address', 'Dirección')}</div></section></div>
    <div style="display:flex;flex-direction:column;gap:24px"><section class="card"><h2 class="section-t"><b>3</b> Pago (simulado)</h2>
      <div class="pay" role="radiogroup" aria-label="Método de pago">${['Visa', 'Mastercard', 'PayPal', 'QR'].map((m) => h`<label><input type="radio" name="method" value="${m}" data-in="method" ${co.method === m ? 'checked' : ''}>${m}</label>`)}</div>
      <div class="fgrid" id="payfields" style="margin-top:16px">${payFields()}</div>
      <div style="margin-top:12px">${msgBox('info', 'info', 'No guardamos datos de tarjeta. Compra simulada: no se realiza ningún cobro.')}</div></section>
      ${totalsBox(c, { withPromo: false, cta: h`<button class="btn btn-primary btn-cta btn-block" id="buy" ${c.blocked ? 'disabled' : ''}>Comprar ahora</button>` })}</div></form>` };
};
function showFieldErr(f) {
  const msg = VALID[f](co[f]); coErr[f] = msg;
  const el = $('#f-' + f), box = $('#e-' + f); if (!el) return msg;
  msg ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid');
  box.innerHTML = msg ? ic('xc').s + esc(msg) : ''; return msg;
}
function placeOrder() {
  const fields = ['name', 'phone', 'email', 'city', 'address', ...(needCard() ? ['card', 'exp', 'cvv'] : [])];
  const bad = fields.filter((f) => showFieldErr(f));
  if (bad.length) {
    $('#coerrs').innerHTML = msgBox('error', 'xc', `Corrige ${bad.length} ${bad.length === 1 ? 'campo' : 'campos'} para continuar.`).s + '<br>';
    $('#f-' + bad[0]).focus(); return;
  }
  $('#coerrs').innerHTML = '';
  const btn = $('#buy'); btn.disabled = true; btn.textContent = 'Procesando…';
  setTimeout(() => {
    const c = cartSummary();
    if (c.blocked) { toast('Algún producto se agotó. Revisa tu carrito.', { type: 'error' }); return go('#/carrito'); }
    const order = {
      folio: folio('ORD', ST.orders), date: new Date().toISOString(), method: co.method,
      delivery: { name: co.name, phone: co.phone, email: co.email, city: co.city, address: co.address },
      lines: c.infos.map(({ l, i }) => ({ name: i.name, qty: l.qty, unit: i.unit, comps: i.comps ? i.comps.map((p) => p.name) : null })),
      totals: { list: c.list, productDisc: c.productDisc, promo: c.promo ? c.promo.promo.code : null, promoDisc: c.promoDisc, ship: c.ship, total: c.total },
    };
    c.infos.forEach(({ l, i }) => (i.comps ? i.comps.forEach((p) => (ST.sold[p.id] = (ST.sold[p.id] || 0) + l.qty)) : (ST.sold[l.pid] = (ST.sold[l.pid] || 0) + l.qty)));
    ST.orders.unshift(order); ST.cart = { lines: [], promo: null }; ['orders', 'sold', 'cart'].forEach(save);
    co = { ...co, card: '', exp: '', cvv: '' }; go('#/pedido/' + order.folio);
  }, 1200);
}

/* ---------- Confirmation & orders ---------- */
VIEWS.pedido = (f) => {
  const o = ST.orders.find((x) => x.folio === f); if (!o) return notFound();
  return { title: 'Pedido confirmado', html: h`<section class="confirm" id="confirm"><div class="okc">${ic('check')}</div><h1>¡Gracias por tu compra, ${o.delivery.name.split(' ')[0]}!</h1>
    <div class="folio">${o.folio}</div>
    <div class="box"><b>Entrega</b><br>${o.delivery.address}, ${o.delivery.city} · ${o.delivery.phone}<br><br><b>Productos</b><br>${o.lines.map((l) => h`${l.qty} × ${l.name}<br>`)}<br><b>Total pagado:</b> <span class="mono">${bs(o.totals.total)}</span> (${o.method} · simulado)</div>
    <div class="actions"><a class="btn btn-primary" style="background:var(--oro-300);color:var(--nieve-950)" href="${lastCat}">Seguir comprando</a><a class="btn btn-secondary" href="#/pedidos">Ver mis pedidos</a></div></section>`,
    mount() { const box = $('#confirm'); if (!box || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      for (let i = 0; i < 18; i++) { const f = document.createElement('span'); f.className = 'flake'; f.textContent = '✦'; f.style.cssText = `left:${Math.random() * 100}%;animation-duration:${2 + Math.random() * 2.5}s;animation-delay:${Math.random() * 1.5}s`; box.appendChild(f); } } };
};
VIEWS.pedidos = () => ({ title: 'Mis pedidos', html: h`<div class="page-head"><h1>Mis pedidos</h1><span class="muted">${ST.orders.length} pedidos</span></div>
  ${ST.orders.length ? ST.orders.map((o) => h`<details class="order"><summary><span class="mono" style="font-weight:700">${o.folio}</span><span>${dmy(o.date)}</span><span class="muted">${o.lines.reduce((n, l) => n + l.qty, 0)} artículos</span><span class="mono" style="font-weight:700">${bs(o.totals.total)}</span></summary>
    <div class="inner"><div><b>Productos</b><ul class="bundle-list">${o.lines.map((l) => h`<li><span>${l.qty} × ${l.name}</span><span class="mono">${bs(l.unit * l.qty)}</span></li>`)}</ul></div>
    <div><b>Entrega</b><br>${o.delivery.name}<br>${o.delivery.address}, ${o.delivery.city}<br>${o.delivery.phone} · ${o.delivery.email}<br><br><b>Pago:</b> ${o.method} (simulado)${o.totals.promo ? h`<br><b>Cupón:</b> <span class="mono">${o.totals.promo}</span>` : ''}</div></div></details>`)
  : emptyState('package', 'Aún no tienes pedidos', 'Cuando compres, tus pedidos aparecerán aquí.', h`<a class="btn btn-primary" href="${lastCat}">Ir al catálogo</a>`)}` });

/* ---------- Events ---------- */
const ACTS = {
  add: (el) => addProduct(el.dataset.id),
  addqty: (el) => addProduct(el.dataset.id, detailQty),
  wish: (el) => {
    const id = el.dataset.id, on = !ST.wishlist.includes(id);
    ST.wishlist = on ? [...ST.wishlist, id] : ST.wishlist.filter((x) => x !== id); save('wishlist');
    $$(`[data-wish="${id}"]`).forEach((b) => b.setAttribute('aria-pressed', on)); chrome();
    if (current.name === 'deseos') route(); else toast(on ? 'Guardado en deseos' : 'Quitado de deseos');
  },
  dqty: (el) => { const p = PBY[el.dataset.id], max = Math.max(1, eff(p) - unitsInCart(p.id)); detailQty = Math.min(max, Math.max(1, detailQty + +el.dataset.d)); $('#dqty').innerHTML = qtyCtl(p.id, detailQty, max, 'dqty').s; $('#dqty button:not([disabled])')?.focus(); },
  tab: (el) => { detailTab = el.dataset.t; $$('.tabs button').forEach((b) => b.setAttribute('aria-selected', b === el)); $('#tabpanel').innerHTML = detailTabHtml(PBY[current.param]).s; },
  usecfg: (el) => { const p = PBY[el.dataset.id]; const d = (ST.draft = ST.draft || { name: '', budget: null, sel: {}, step: 1 }); if (p.category === 'storage') d.sel.storage = [...new Set([...(d.sel.storage || []), p.id])]; else d.sel[p.category] = p.id; d.step = CBY[p.category].step; save('draft'); go('#/configurador'); },
  more: () => { cf.n += 12; refreshCatalog(); },
  clearf: () => { const { sort, vista } = cf; cf = { ...CF0, sort, vista }; $('#q').value = ''; $('#bq') && ($('#bq').value = ''); refreshCatalog(); },
  unchip: (el) => { const k = el.dataset.k; if (k === 'q') { cf.q = ''; $('#q').value = ''; } else if (k === 'cat') cf.cat = ''; else if (k === 'price') cf.min = cf.max = ''; else if (k === 'avail') cf.avail = false; else cf.brands = cf.brands.filter((b) => b !== k.slice(6)); refreshCatalog(); },
  vista: (el) => { cf.vista = el.dataset.v; $$('.seg button').forEach((b) => b.setAttribute('aria-pressed', b === el)); refreshCatalog(); },
  openfilters: () => { $('#filters').classList.add('open'); $('#bq').focus(); },
  closefilters: () => $('#filters').classList.remove('open'),
  searchtoggle: () => { $('#search').classList.toggle('open'); $('#q').focus(); },
  theme: () => { ST.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'; save('theme'); applyTheme(); chrome(); },
  lqty: (el) => { const l = ST.cart.lines.find((x) => x.id === el.dataset.id), p = PBY[l.pid], room = eff(p) - unitsInCart(p.id, l.id), d = +el.dataset.d;
    if (d > 0 && l.qty + 1 > room) return toast(`Solo quedan ${eff(p)} unidades${unitsInCart(p.id, l.id) ? ` (${unitsInCart(p.id, l.id)} están en un paquete)` : ''}.`, { type: 'error' });
    l.qty = Math.max(1, l.qty + d); save('cart'); route(); chrome(); },
  rmline: (el) => { const i = ST.cart.lines.findIndex((x) => x.id === el.dataset.id), [rm] = ST.cart.lines.splice(i, 1); save('cart');
    toast('Producto quitado', { type: 'warn', undo: () => { ST.cart.lines.splice(i, 0, rm); save('cart'); if (current.name === 'carrito') route(); chrome(); } }); route(); chrome(); },
  clearcart: () => { const old = ST.cart; ST.cart = { lines: [], promo: null }; save('cart'); toast('Carrito vaciado', { type: 'warn', undo: () => { ST.cart = old; save('cart'); route(); chrome(); } }); route(); chrome(); },
  rmpromo: () => { ST.cart.promo = null; save('cart'); route(); },
  retry: () => { window.__fail = false; route(); },
  close: closeDlg,
  seed: () => {
    if (ST.builds.length < 2) { D.presets.forEach((pr) => { const c = pr.components; ST.builds.push({ id: uid(), name: `${pr.name} (ejemplo)`, budget: null, updatedAt: Date.now(), sel: { ...c, gpu: c.gpu || 'none', cooler: c.cooler || 'none' } }); }); save('builds'); }
    toast('Datos de ejemplo cargados: 3 configuraciones guardadas.'); if (['comparar', 'configurador'].includes(current.name)) route();
  },
  reset: () => { Object.keys(localStorage).filter((k) => k.startsWith('proto_')).forEach((k) => localStorage.removeItem(k)); location.hash = '#/catalogo'; location.reload(); },
  fail: () => { window.__fail = true; route(); },
};
document.addEventListener('click', (e) => { const el = e.target.closest('[data-act]'); if (el && ACTS[el.dataset.act]) { if (el.tagName === 'A') e.preventDefault(); ACTS[el.dataset.act](el, e); } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (e.target.id === 'q' && e.target.value) { e.target.value = ''; e.target.dispatchEvent(new Event('input', { bubbles: true })); } $('#filters')?.classList.remove('open'); } });

let qTimer;
document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'q') { clearTimeout(qTimer); qTimer = setTimeout(() => { cf.q = t.value; cf.n = 12; if (current.name === 'catalogo') refreshCatalog(); else { cfUrl(); go(lastCat); } }, 150); return; }
  if (t.dataset.f) { // checkout field
    const f = t.dataset.f; if (f === 'card') t.value = t.value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
    if (f === 'exp') { let v = t.value.replace(/\D/g, '').slice(0, 4); t.value = v.length > 2 ? v.slice(0, 2) + '/' + v.slice(2) : v; }
    if (f === 'cvv' || f === 'phone') t.value = t.value.replace(/\D/g, '').slice(0, f === 'cvv' ? 4 : 8);
    co[f] = t.value; if (coErr[f]) showFieldErr(f); return;
  }
  const k = t.dataset.in;
  if (k === 'bq') { cf.bq = t.value; $('#brandlist').innerHTML = brandList().s; }
  else if (k === 'pmax') { cf.max = +t.value >= MAXP ? '' : t.value; refreshCatalog(); }
  else if (k === 'brand' || k === 'cat' || k === 'avail' || k === 'method' || k === 'sort' || k === 'pmin' || k === 'pmaxn') return;
  else INS[k]?.(t);
});
const INS = {};
document.addEventListener('change', (e) => {
  const t = e.target, k = t.dataset.in; if (!k) return;
  if (k === 'cat') cf.cat = t.value; else if (k === 'avail') cf.avail = t.checked; else if (k === 'sort') cf.sort = t.value;
  else if (k === 'pmin') cf.min = t.value; else if (k === 'pmaxn') cf.max = t.value;
  else if (k === 'brand') cf.brands = t.checked ? [...cf.brands, t.value] : cf.brands.filter((b) => b !== t.value);
  else if (k === 'method') { co.method = t.value; $('#payfields').innerHTML = payFields().s; return; }
  else return INS[k]?.(t);
  cf.n = 12; refreshCatalog();
});
document.addEventListener('focusout', (e) => { const f = e.target.dataset?.f; if (f && VALID[f]) showFieldErr(f); });
document.addEventListener('submit', (e) => {
  e.preventDefault(); const f = e.target;
  if (f.dataset.form === 'promo') {
    const code = $('#pcode').value.trim(); if (!code) return;
    const r = validatePromo(code, cartSummary().sub);
    if (!r.ok) { $('#promoerr').innerHTML = msgBox('error', 'xc', r.msg).s; return; }
    ST.cart.promo = r.promo.code; save('cart'); toast(`Cupón ${r.promo.code} aplicado`); route();
  } else if (f.id === 'coform') placeOrder();
  else if (f.dataset.form) ACTS_FORM[f.dataset.form]?.(f);
});
const ACTS_FORM = {};
window.addEventListener('hashchange', route);

/* ---------- Boot ---------- */
function boot() { applyTheme(); matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => !ST.theme && applyTheme()); route(); }
document.addEventListener('DOMContentLoaded', boot);
