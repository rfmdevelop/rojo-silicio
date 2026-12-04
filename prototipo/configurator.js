'use strict';
/* Rojo Silicio prototype — configurator, compare and quote views. Loaded after app.js (shares its globals). */

const SLOTS = CATS.filter((c) => c.step).sort((a, b) => a.step - b.step);
const STEP = Object.fromEntries(SLOTS.map((c) => [c.id, c.step]));
const OPTIONAL = { gpu: (c) => c.cpu?.compat.integratedGraphics, cooler: (c) => c.cpu?.compat.coolerIncluded };
const MULTI = 'storage';

/* ---------- Compatibility engine (mirrors data/compatibility.json) ---------- */
const needW = (c) => Math.ceil(((c.cpu?.compat.tdpW || 0) + (c.gpu?.compat.tdpW || 0) + S.power.basePowerW) * (1 + S.power.marginPercent / 100));
const nStore = (c, i) => (c.storage || []).filter((s) => s.compat.interface === i).length;
const RULES = [
  ['cpu-socket', ['cpu', 'motherboard'], (c) => c.cpu && c.motherboard && c.cpu.compat.socket !== c.motherboard.compat.socket && [c.cpu.compat.socket, c.motherboard.compat.socket]],
  ['ram-type', ['ram', 'motherboard'], (c) => c.ram && c.motherboard && c.ram.compat.memoryType !== c.motherboard.compat.memoryType && [c.ram.compat.memoryType, c.motherboard.compat.memoryType]],
  ['ram-capacity', ['ram', 'motherboard'], (c) => c.ram && c.motherboard && c.ram.compat.totalGb > c.motherboard.compat.maxRamGb && [c.ram.compat.totalGb, c.motherboard.compat.maxRamGb]],
  ['ram-slots', ['ram', 'motherboard'], (c) => c.ram && c.motherboard && c.ram.compat.modules > c.motherboard.compat.ramSlots && [c.ram.compat.modules, c.motherboard.compat.ramSlots]],
  ['motherboard-case', ['motherboard', 'case'], (c) => c.motherboard && c.case && !c.case.compat.supportedFormFactors.includes(c.motherboard.compat.formFactor) && [0, c.motherboard.compat.formFactor]],
  ['gpu-length', ['gpu', 'case'], (c) => c.gpu && c.case && c.gpu.compat.lengthMm > c.case.compat.maxGpuLengthMm && [c.gpu.compat.lengthMm, c.case.compat.maxGpuLengthMm]],
  ['psu-power', ['psu', 'cpu', 'gpu'], (c) => c.psu && c.cpu && needW(c) > c.psu.compat.watts && [needW(c), c.psu.compat.watts]],
  ['psu-case', ['psu', 'case'], (c) => c.psu && c.case && !c.case.compat.psuFormFactors.includes(c.psu.compat.formFactor) && [0, c.psu.compat.formFactor]],
  ['storage-m2', ['storage', 'motherboard'], (c) => c.motherboard && nStore(c, 'NVMe') > c.motherboard.compat.m2Slots && [nStore(c, 'NVMe'), c.motherboard.compat.m2Slots]],
  ['storage-sata', ['storage', 'motherboard'], (c) => c.motherboard && nStore(c, 'SATA') > c.motherboard.compat.sataPorts && [nStore(c, 'SATA'), c.motherboard.compat.sataPorts]],
  ['cooler-socket', ['cooler', 'cpu'], (c) => c.cooler && c.cpu && !c.cooler.compat.sockets.includes(c.cpu.compat.socket) && [0, c.cpu.compat.socket]],
  ['cooler-tdp', ['cooler', 'cpu'], (c) => c.cooler && c.cpu && c.cpu.compat.tdpW > c.cooler.compat.maxTdpW && [c.cpu.compat.tdpW, c.cooler.compat.maxTdpW]],
  ['cooler-height', ['cooler', 'case'], (c) => c.cooler && c.case && c.cooler.compat.heightMm > c.case.compat.maxCoolerHeightMm && [c.cooler.compat.heightMm, c.case.compat.maxCoolerHeightMm]],
];
const MSG = Object.fromEntries(D.compat.map((r) => [r.id, r.message]));
function issues(c) {
  return RULES.flatMap(([id, slots, test]) => {
    const r = test(c); if (!r) return [];
    return [{ id, slots, msg: (MSG[id] || id).replace('{left}', r[0]).replace('{right}', r[1]) }];
  });
}
const draft = () => (ST.draft ||= { name: '', budget: null, sel: {}, step: 1 });
const persist = () => save('draft');
function comps(sel, override) {
  const c = {};
  SLOTS.forEach((s) => {
    const v = sel[s.id];
    c[s.id] = s.id === MULTI ? (v || []).map((id) => PBY[id]) : v && v !== 'none' ? PBY[v] : null;
  });
  return override ? { ...c, ...override } : c;
}
/** Errors per slot: later slot of each broken rule is the one that must be replaced (RF-21). */
function invalidMap(c, sel) {
  const m = {};
  const add = (slot, msg) => (m[slot] = [...(m[slot] || []), msg]);
  issues(c).forEach((i) => {
    const present = i.slots.filter((s) => (s === MULTI ? c.storage.length : c[s]));
    add(present.sort((a, b) => STEP[b] - STEP[a])[0], i.msg);
  });
  if (sel.gpu === 'none' && c.cpu && !c.cpu.compat.integratedGraphics) add('gpu', 'Tu procesador no tiene gráficos integrados: elige una tarjeta gráfica.');
  if (sel.cooler === 'none' && c.cpu && !c.cpu.compat.coolerIncluded) add('cooler', 'Tu procesador no incluye cooler: elige una refrigeración.');
  return m;
}
function optionReasons(slot, cand, sel) {
  const r = [];
  if (eff(cand) === 0) r.push({ t: 'out', msg: 'Agotado.' });
  const base = comps(sel);
  const test = slot === MULTI ? { ...base, storage: [...base.storage.filter((s) => s.id !== cand.id), cand] } : { ...base, [slot]: cand };
  issues(test).filter((i) => i.slots.includes(slot) && i.slots.every((s) => s === slot || STEP[s] < STEP[slot])).forEach((i) => r.push({ t: 'bad', msg: i.msg }));
  return r;
}
function status(sel) {
  const c = comps(sel), inv = invalidMap(c, sel), st = {};
  SLOTS.forEach((s) => {
    const v = sel[s.id], has = s.id === MULTI ? v?.length : !!v;
    const optional = OPTIONAL[s.id]?.(c);
    st[s.id] = inv[s.id] ? 'invalid' : has ? 'done' : optional ? 'optional' : 'pending';
  });
  const missing = SLOTS.filter((s) => st[s.id] === 'pending').map((s) => s.name);
  const bad = SLOTS.filter((s) => st[s.id] === 'invalid');
  const all = SLOTS.flatMap((s) => (s.id === MULTI ? c.storage : [c[s.id]])).filter(Boolean);
  const total = all.reduce((n, p) => n + unit(p), 0);
  return { c, inv, st, missing, bad, total, complete: !missing.length && !bad.length, need: needW(c), all };
}
const emptySel = (sel) => !Object.values(sel).some((v) => v && (!Array.isArray(v) || v.length));

/* ---------- UI pieces ---------- */
const slotName = (id) => CBY[id].name;
function lead(slot, c) {
  const L = {
    cpu: 'Elige el procesador: define el socket de toda la configuración.',
    motherboard: c.cpu && `Compatible con: socket ${c.cpu.compat.socket}`,
    ram: c.motherboard && `Compatible con: ${c.motherboard.compat.memoryType} · hasta ${c.motherboard.compat.maxRamGb} GB · ${c.motherboard.compat.ramSlots} ranuras`,
    gpu: c.cpu && (c.cpu.compat.integratedGraphics ? 'Tu procesador tiene gráficos integrados: este paso es opcional.' : 'Tu procesador no tiene gráficos: es obligatoria.'),
    storage: c.motherboard && `Tu placa admite ${c.motherboard.compat.m2Slots} unidades M.2 y ${c.motherboard.compat.sataPorts} SATA. Puedes elegir varias.`,
    psu: `Consumo estimado con margen: ${needW(c)} W`,
    case: c.motherboard && `Placa ${c.motherboard.compat.formFactor}${c.gpu ? ` · GPU de ${c.gpu.compat.lengthMm} mm` : ''}`,
    cooler: c.cpu && (c.cpu.compat.coolerIncluded ? 'Tu procesador incluye cooler: este paso es opcional.' : `Socket ${c.cpu.compat.socket} · ${c.cpu.compat.tdpW} W de TDP`),
  };
  return L[slot] || 'Elige un componente.';
}
function budgetBlock(total) {
  const b = draft().budget;
  if (!b) return h`<div><div class="bar dotted" aria-hidden="true"></div><div class="bmsg">${ic('wallet')} <span>Define un presupuesto para controlar tu gasto.</span></div><button class="btn btn-secondary btn-sm" data-act="cfgbudget" style="margin-top:8px">Definir presupuesto</button></div>`;
  const cap = b * 100, pct = (total / cap) * 100, left = cap - total;
  const lvl = pct > 100 ? 'over' : pct >= S.budget.warningPercent ? 'warn' : '';
  const m = lvl === 'over' ? ['xc', `Excedes tu presupuesto por <b>${bs(-left)}</b>`] : lvl === 'warn' ? ['alert', `Te acercas al límite: quedan <b>${bs(left)}</b>`] : ['wallet', `Te quedan <b>${bs(left)}</b>`];
  return h`<div><div class="toolbar" style="margin:0"><span class="tech grow">Presupuesto ${bs(cap)}</span><button class="btn btn-ghost" data-act="cfgbudget" aria-label="Editar presupuesto">${ic('pencil')}</button></div>
    <div class="bar ${lvl}" role="progressbar" aria-valuenow="${Math.min(100, Math.round(pct))}" aria-valuemin="0" aria-valuemax="100" aria-label="Uso del presupuesto"><i style="width:${Math.min(100, pct)}%"></i></div>
    <div class="bmsg ${lvl === 'over' ? 'st-bad' : ''}">${ic(m[0])}<span>${raw(m[1])}</span></div></div>`;
}
function powerBlock(s) {
  if (!s.c.cpu) return '';
  const w = s.c.psu?.compat.watts, ratio = w ? s.need / w : 0, lvl = !w ? '' : ratio > 1 ? 'over' : ratio > 0.85 ? 'warn' : '';
  return h`<div><div class="toolbar" style="margin:0"><span class="tech grow">Consumo estimado</span><span class="mono" style="font-size:13px">${s.need} W${w ? ` / ${w} W` : ''}</span></div>
    ${w ? h`<div class="bar ${lvl}" aria-hidden="true"><i style="width:${Math.min(100, ratio * 100)}%"></i></div>
      <div class="bmsg ${lvl === 'over' ? 'st-bad' : ''}">${ic(lvl === 'over' ? 'xc' : lvl === 'warn' ? 'alert' : 'check')}<span>${lvl === 'over' ? 'La fuente no cubre el consumo.' : lvl === 'warn' ? 'Margen justo.' : 'Potencia suficiente.'}</span></div>` : h`<p class="why-block">Incluye margen de ${S.power.marginPercent} %. Elige la fuente en el paso 6.</p>`}</div>`;
}
function summaryHtml(s, d) {
  const pct = d.budget ? Math.round((s.total / (d.budget * 100)) * 100) : null;
  const icon = { done: ['check', 'st-ok'], invalid: ['alert', 'st-bad'], optional: ['minus', 'st-pend'], pending: ['minus', 'st-pend'] };
  const rows = SLOTS.map((sl) => {
    const prods = sl.id === MULTI ? s.c.storage : [s.c[sl.id]].filter(Boolean), [ico, cls] = icon[s.st[sl.id]];
    const sub = prods.length ? prods.map((p) => p.name).join(' + ') : d.sel[sl.id] === 'none' ? 'Omitido' : s.st[sl.id] === 'optional' ? 'Opcional' : '—';
    return h`<button class="srow" data-act="cfgstep" data-n="${sl.step}"><span class="${cls}">${ic(ico)}</span><span class="lbl">${sl.name}<small>${sub}</small></span><span class="pr">${prods.length ? bs(prods.reduce((n, p) => n + unit(p), 0)) : ''}</span></button>`;
  });
  const why = s.complete ? '' : s.bad.length ? `Reemplaza: ${s.bad.map((b) => b.name).join(', ')}.` : `Falta: ${s.missing.join(', ')}.`;
  return h`<button class="sumtoggle" data-act="sumtoggle" aria-expanded="false"><span>${bs(s.total)} ${pct !== null ? h`· <span class="mono">${pct} %</span>` : ''}</span>${ic('chevU')}</button>
    <div class="toolbar" style="margin:0"><h2 style="font-size:18px" class="grow">Resumen</h2>${s.complete ? '' : ''}</div>
    ${s.complete ? h`<div class="ribbon">✦ ¡Configuración lista!</div>` : ''}
    ${budgetBlock(s.total)}<div class="rows">${rows}</div>${powerBlock(s)}
    <div class="total"><span>Total</span><b>${bs(s.total)}</b></div>
    <button class="btn btn-primary btn-cta btn-block" data-act="cfgcart" ${s.complete ? '' : 'disabled'}>${ic('cart')} Agregar al carrito</button>
    ${why ? h`<p class="why-block" role="status">${why}</p>` : ''}
    ${pct !== null && pct > 100 && s.complete ? msgBox('warn', 'alert', 'Superas tu presupuesto, pero puedes continuar.') : ''}`;
}
function optionHtml(slot, p, sel) {
  const reasons = optionReasons(slot, p, sel), blocked = reasons.length > 0;
  const chosen = slot === MULTI ? (sel.storage || []).includes(p.id) : sel[slot] === p.id;
  return h`<button class="option ${chosen ? 'sel' : ''}" data-act="${blocked && !chosen ? 'noop' : 'cfgpick'}" data-slot="${slot}" data-id="${p.id}" aria-pressed="${chosen}" ${blocked && !chosen ? raw('aria-disabled="true"') : ''}>
    ${imgTag(p)}<span><span class="nm">${p.name}</span><br><span class="sp">${specLine(p)}</span><br>${chosen ? h`<span class="opt-flag">${ic('check')} Seleccionado</span>` : blocked ? '' : h`<span class="opt-flag">${ic('check')} Compatible</span>`}</span>
    <span class="pr ${p.discount ? 'st-bad' : ''}">${bs(unit(p))}${p.discount ? h`<br><span class="old">${bs(listC(p))}</span>` : ''}</span>
    ${blocked && !chosen ? h`<span class="why">${reasons.map((r) => msgBox(r.t === 'out' ? 'info' : 'bad', r.t === 'out' ? 'info' : 'xc', r.msg))}</span>` : ''}</button>`;
}
function stepHtml(n, s, d) {
  const slot = SLOTS[n - 1], sel = d.sel;
  const canSkip = OPTIONAL[slot.id]?.(s.c);
  const opts = P.filter((p) => p.category === slot.id).sort((a, b) => unit(a) - unit(b));
  const bad = s.inv[slot.id];
  return h`<section class="stepcard" aria-labelledby="stt"><p class="tech">Paso ${n} de ${SLOTS.length}${canSkip ? ' · opcional' : ''}</p><h2 id="stt">${slot.name}</h2><p class="lead">${lead(slot.id, s.c)}</p>
    ${emptySel(sel) && n === 1 ? h`<div class="presets" role="group" aria-label="Plantillas">${D.presets.map((pr) => h`<button class="preset" data-act="cfgpreset" data-id="${pr.id}"><b>${pr.name}</b><span>${pr.description}</span></button>`)}</div>` : ''}
    ${bad ? h`<div style="margin-bottom:12px">${bad.map((m) => msgBox('bad', 'xc', h`<b>Reemplázalo:</b> ${m}`))}</div>` : ''}
    <div class="opts">${canSkip ? h`<button class="option ${sel[slot.id] === 'none' ? 'sel' : ''}" data-act="cfgskip" data-slot="${slot.id}" aria-pressed="${sel[slot.id] === 'none'}"><span style="font-size:32px;text-align:center">${slot.id === 'gpu' ? '🖥️' : '❄️'}</span><span><span class="nm">Omitir este paso</span><br><span class="sp">${slot.id === 'gpu' ? 'Usar los gráficos integrados del procesador' : 'Usar el cooler que incluye el procesador'}</span></span><span class="pr">${bs(0)}</span></button>` : ''}
      ${opts.map((p) => optionHtml(slot.id, p, sel))}</div>
    <div class="stepnav"><button class="btn btn-secondary" data-act="cfgstep" data-n="${n - 1}" ${n === 1 ? 'disabled' : ''}>${ic('chevL')} Anterior</button>
      ${n < SLOTS.length ? h`<button class="btn btn-primary" data-act="cfgstep" data-n="${n + 1}">Siguiente ${ic('chevR')}</button>` : h`<span class="muted" style="align-self:center">Último paso</span>`}</div></section>`;
}
let lastBudget = '';
function cfgHtml() {
  const d = draft(), s = status(d.sel), step = d.step || 1;
  const first = s.bad[0];
  return h`<div class="cfg"><div class="cfg-head"><h1>Armar mi PC${d.name ? h` · <span class="mono" style="font-size:20px">${d.name}</span>` : ''}</h1>
      <button class="btn btn-secondary btn-sm" data-act="cfgload">Cargar</button>
      <button class="btn btn-secondary btn-sm" data-act="cfgnew">Nueva</button>
      <button class="btn btn-secondary btn-sm" data-act="cfgsave" ${s.complete ? '' : 'disabled'}>${ic('save')} Guardar</button>
      <button class="btn btn-primary btn-sm" data-act="cfgquote" ${s.complete ? '' : 'disabled'}>${ic('file')} Cotizar</button></div>
    <ol class="steps" aria-label="Pasos del configurador">${SLOTS.map((sl) => {
      const st = s.st[sl.id], cls = [st === 'done' ? 'done' : '', st === 'invalid' ? 'invalid' : '', sl.step === step ? 'active' : '', OPTIONAL[sl.id]?.(s.c) ? 'opt-step' : ''].join(' ');
      return h`<li class="${cls}"><button data-act="cfgstep" data-n="${sl.step}" ${sl.step === step ? raw('aria-current="step"') : ''}><span class="dot">${st === 'done' ? ic('check') : st === 'invalid' ? ic('alert') : sl.step}</span><span class="nm">${sl.name}${OPTIONAL[sl.id]?.(s.c) ? '*' : ''}<span class="sr-only"> ${st === 'done' ? 'completado' : st === 'invalid' ? 'requiere reemplazo' : ''}</span></span></button></li>`;
    })}</ol></div>
    ${first ? h`<div style="margin-bottom:16px">${msgBox('bad', 'alert', h`<b>${s.bad.length} ${s.bad.length === 1 ? 'componente ya no es compatible' : 'componentes ya no son compatibles'}:</b> ${s.bad.map((b) => b.name).join(', ')}. <button class="btn btn-ghost" data-act="cfgstep" data-n="${first.step}">Revisar</button>`)}</div>` : ''}
    <div class="cfg-body"><div id="stepbox">${stepHtml(step, s, d)}</div><aside class="summary" id="summary" aria-label="Resumen en vivo">${summaryHtml(s, d)}</aside></div>`;
}
function renderCfg(focusSel) {
  const root = $('#cfg-root'); if (!root) return;
  const open = $('#summary')?.classList.contains('open'), y = window.scrollY;
  root.innerHTML = cfgHtml().s;
  if (open) $('#summary').classList.add('open');
  window.scrollTo(0, y);
  if (focusSel) $(focusSel)?.focus();
  const d = draft(), s = status(d.sel);
  const state = !d.budget ? '' : s.total > d.budget * 100 ? 'over' : s.total / (d.budget * 100) * 100 >= S.budget.warningPercent ? 'warn' : 'ok';
  if (state !== lastBudget && lastBudget !== null) { if (state === 'over') announce('Excedes tu presupuesto.'); if (state === 'warn') announce('Te acercas al límite de tu presupuesto.'); }
  lastBudget = state;
}
VIEWS.configurador = (id) => {
  const d = draft();
  if (id) { const b = ST.builds.find((x) => x.id === id); if (b) { ST.draft = { id: b.id, name: b.name, budget: b.budget, sel: JSON.parse(JSON.stringify(b.sel)), step: 1 }; persist(); } }
  lastBudget = null;
  return { title: 'Configurador', html: h`<div id="cfg-root">${cfgHtml()}</div>`, keepScroll: false };
};

/* ---------- Configurator actions ---------- */
Object.assign(ACTS, {
  noop: () => {},
  cfgstep: (el) => { const n = Math.min(SLOTS.length, Math.max(1, +el.dataset.n)); draft().step = n; persist(); renderCfg(); $('#stt')?.scrollIntoView({ block: 'nearest' }); },
  cfgpick: (el) => {
    const d = draft(), { slot, id } = el.dataset;
    if (slot === MULTI) { const cur = d.sel.storage || []; d.sel.storage = cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]; }
    else d.sel[slot] = d.sel[slot] === id ? undefined : id;
    persist(); renderCfg(`[data-id="${id}"]`);
    const s = status(d.sel); if (s.bad.length && ['cpu', 'motherboard', 'ram', 'gpu'].includes(slot)) announce(`${s.bad.length} componentes requieren reemplazo.`);
  },
  cfgskip: (el) => { const d = draft(); d.sel[el.dataset.slot] = d.sel[el.dataset.slot] === 'none' ? undefined : 'none'; persist(); renderCfg(); },
  cfgpreset: (el) => { const pr = D.presets.find((x) => x.id === el.dataset.id), c = pr.components;
    ST.draft = { name: '', budget: draft().budget, step: 1, sel: { ...c, gpu: c.gpu || 'none', cooler: c.cooler || 'none', storage: [...c.storage] } }; persist(); renderCfg(); toast(`Plantilla «${pr.name}» cargada. Puedes editarla.`); },
  sumtoggle: (el) => { const s = $('#summary'); s.classList.toggle('open'); el.setAttribute('aria-expanded', s.classList.contains('open')); },
  cfgnew: () => { const old = ST.draft; ST.draft = null; persist(); renderCfg(); toast('Configuración nueva', { type: 'warn', undo: () => { ST.draft = old; persist(); renderCfg(); } }); },
  cfgbudget: () => openDlg(h`<form data-form="budget"><h2 id="dlg-t">Presupuesto máximo</h2><label for="bval" class="tech">Monto en Bs</label>
    <input id="bval" class="field" type="number" min="1" step="50" value="${draft().budget || ''}" placeholder="Ej. 8000"><p class="muted" style="font-size:13px;margin-top:8px">Te avisaremos al llegar al ${S.budget.warningPercent} % y si lo excedes.</p>
    <div class="dlg-actions">${draft().budget ? h`<button type="button" class="btn btn-ghost" data-act="cfgbudgetclear">Quitar</button>` : ''}<button type="button" class="btn btn-secondary" data-act="close">Cancelar</button><button class="btn btn-primary">Guardar</button></div></form>`),
  cfgbudgetclear: () => { draft().budget = null; persist(); closeDlg(); renderCfg(); },
  cfgsave: () => openDlg(h`<form data-form="savebuild"><h2 id="dlg-t">Guardar configuración</h2><label for="bname" class="tech">Nombre de la configuración *</label>
    <input id="bname" class="field" maxlength="40" value="${draft().name}" aria-describedby="bnerr" placeholder="Ej. PC Gamer Aurora"><div class="fl"><div class="err" id="bnerr"></div></div>
    <div class="dlg-actions"><button type="button" class="btn btn-secondary" data-act="close">Cancelar</button><button class="btn btn-primary">Guardar</button></div></form>`),
  cfgload: () => openDlg(h`<h2 id="dlg-t">Mis configuraciones</h2>
    ${ST.builds.length ? h`<div class="picklist">${ST.builds.map((b) => { const t = status(b.sel).total; return h`<div class="order" style="margin:0"><div class="toolbar" style="padding:10px 14px;margin:0"><div class="grow"><b>${b.name}</b><br><span class="mono muted" style="font-size:13px">${bs(t)}</span></div>
      <button class="btn btn-secondary btn-sm" data-act="cfgloadid" data-id="${b.id}">Editar</button><button class="btn btn-ghost" data-act="cfgdel" data-id="${b.id}" aria-label="Eliminar ${b.name}">${ic('trash')}</button></div></div>`; })}</div>`
      : h`<p class="muted" style="margin:12px 0">Aún no guardaste configuraciones.</p><button class="btn btn-secondary btn-sm" data-act="seed">Cargar datos de ejemplo</button>`}
    ${ST.quotes.length ? h`<h3 style="font-size:16px;margin-top:16px">Cotizaciones</h3><div class="picklist">${ST.quotes.map((q) => h`<a class="order" style="padding:10px 14px;text-decoration:none;display:flex;justify-content:space-between" href="#/cotizacion/${q.folio}"><span class="mono">${q.folio}</span><span class="mono">${bs(q.total)}</span></a>`)}</div>` : ''}
    <div class="dlg-actions"><button class="btn btn-secondary" data-act="close">Cerrar</button></div>`),
  cfgloadid: (el) => { closeDlg(); go('#/configurador/' + el.dataset.id); route(); },
  cfgdel: (el) => { const i = ST.builds.findIndex((b) => b.id === el.dataset.id), [rm] = ST.builds.splice(i, 1); save('builds'); closeDlg();
    toast(`«${rm.name}» eliminada`, { type: 'warn', undo: () => { ST.builds.splice(i, 0, rm); save('builds'); } }); },
  cfgcart: () => { const d = draft(), s = status(d.sel); if (s.complete) addBuild(d.sel, d.name || 'PC personalizada'); },
  cfgquote: () => {
    const d = draft(), s = status(d.sel); if (!s.complete) return;
    const now = new Date(), until = new Date(now.getTime() + S.quote.validityDays * 864e5);
    const q = { folio: folio(S.quote.prefix, ST.quotes), date: now.toISOString(), validUntil: until.toISOString(), buildName: d.name || 'PC personalizada', comps: s.all.map((p) => p.id),
      lines: SLOTS.flatMap((sl) => (sl.id === MULTI ? s.c.storage : [s.c[sl.id]]).filter(Boolean).map((p) => ({ slot: sl.name, name: p.name, unit: unit(p), list: listC(p), qty: 1 }))) };
    q.list = q.lines.reduce((n, l) => n + l.list, 0); q.total = q.lines.reduce((n, l) => n + l.unit, 0); q.discount = q.list - q.total;
    ST.quotes.unshift(q); save('quotes'); go('#/cotizacion/' + q.folio);
  },
  qprint: () => window.print(),
  qdl: () => { const q = ST.quotes.find((x) => x.folio === current.param); const el = $('.quote'); const blob = new Blob([`<!DOCTYPE html><html lang="es"><meta charset="utf-8"><title>${q.folio}</title><style>body{font:15px/1.5 system-ui,sans-serif;background:#faf8f6;margin:0;padding:24px}${[...document.styleSheets[1].cssRules].filter((r) => r.cssText.startsWith('.quote')).map((r) => r.cssText).join('')}.mono{font-family:monospace}</style><body>${el.outerHTML}</body></html>`], { type: 'text/html' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `${q.folio}.html` }); a.click(); URL.revokeObjectURL(a.href); toast('Cotización descargada.'); },
  qcart: () => { const q = ST.quotes.find((x) => x.folio === current.param); const sel = {}; q.comps.forEach((id) => { const c = PBY[id].category; if (c === MULTI) (sel.storage ||= []).push(id); else sel[c] = id; }); addBuild(sel, q.buildName); },
  cmppick: () => openDlg(h`<form data-form="cmppick"><h2 id="dlg-t">Elegir configuraciones</h2><p class="muted">Selecciona de 2 a 3 para comparar.</p>
    <div class="picklist" id="cmplist">${ST.builds.map((b) => h`<label><input type="checkbox" value="${b.id}" ${(current.q.ids || '').split(',').includes(b.id) ? 'checked' : ''}> <span class="grow"><b>${b.name}</b></span><span class="mono">${bs(status(b.sel).total)}</span></label>`)}</div>
    <div id="cmperr"></div><div class="dlg-actions"><button type="button" class="btn btn-secondary" data-act="close">Cancelar</button><button class="btn btn-primary">Comparar</button></div></form>`),
  cmprm: (el) => { const ids = (current.q.ids || '').split(',').filter((x) => x && x !== el.dataset.id); go('#/comparar?ids=' + ids.join(',')); },
});
Object.assign(ACTS_FORM, {
  budget: () => { const v = +$('#bval').value; if (!(v > 0)) return; draft().budget = v; persist(); closeDlg(); renderCfg(); toast(`Presupuesto: ${bs(v * 100)}`); },
  savebuild: () => {
    const name = $('#bname').value.trim();
    if (name.length < 3) { $('#bnerr').innerHTML = ic('xc').s + 'El nombre debe tener entre 3 y 40 caracteres.'; $('#bname').setAttribute('aria-invalid', 'true'); return; }
    const d = draft(), rec = { id: d.id || uid(), name, budget: d.budget, updatedAt: Date.now(), sel: JSON.parse(JSON.stringify(d.sel)) };
    const i = ST.builds.findIndex((b) => b.id === rec.id); if (i >= 0) ST.builds[i] = rec; else ST.builds.push(rec);
    d.id = rec.id; d.name = name; save('builds'); persist(); closeDlg(); renderCfg(); toast(`Configuración «${name}» guardada.`);
  },
  cmppick: () => { const ids = $$('#cmplist input:checked').map((i) => i.value); if (ids.length < 2 || ids.length > 3) { $('#cmperr').innerHTML = msgBox('error', 'xc', 'Elige entre 2 y 3 configuraciones.').s; return; } closeDlg(); go('#/comparar?ids=' + ids.join(',')); },
});
document.addEventListener('change', (e) => { if (e.target.closest('#cmplist')) { const boxes = $$('#cmplist input'), n = boxes.filter((b) => b.checked).length; boxes.forEach((b) => { b.disabled = n >= 3 && !b.checked; b.closest('label').classList.toggle('dis', b.disabled); }); } });

/* ---------- Compare ---------- */
let onlyDiff = false;
INS.diffonly = (t) => { onlyDiff = t.checked; route(); };
VIEWS.comparar = (_, q) => {
  const ids = (q.ids || '').split(',').filter(Boolean), bl = ids.map((id) => ST.builds.find((b) => b.id === id)).filter(Boolean);
  if (ST.builds.length < 2) return { title: 'Comparar', html: h`<h1 style="margin-bottom:24px">Comparar configuraciones</h1>${emptyState('columns', 'Guarda al menos dos configuraciones', 'Así podrás compararlas lado a lado.', h`<a class="btn btn-primary" href="#/configurador">Ir al configurador</a> <button class="btn btn-secondary" data-act="seed">Cargar datos de ejemplo</button>`)}` };
  if (bl.length < 2) return { title: 'Comparar', html: h`<h1 style="margin-bottom:24px">Comparar configuraciones</h1>${emptyState('columns', 'Elige qué comparar', 'Selecciona de 2 a 3 configuraciones guardadas.', h`<button class="btn btn-primary" data-act="cmppick">Elegir configuraciones</button>`)}` };
  const data = bl.map((b) => ({ b, s: status(b.sel) }));
  const cell = (fn) => data.map(({ s }) => fn(s));
  const names = (ps) => ps.filter(Boolean).map((p) => p.name).join(' + ') || '—';
  const rows = [
    ...SLOTS.map((sl) => [sl.name, cell((s) => names(sl.id === MULTI ? s.c.storage : [s.c[sl.id]]))]),
    ['Núcleos / hilos', cell((s) => s.c.cpu?.specs['Núcleos / hilos'] || '—')],
    ['Memoria total', cell((s) => (s.c.ram ? `${s.c.ram.compat.totalGb} GB ${s.c.ram.compat.memoryType}` : '—')), 'max', (s) => s.c.ram?.compat.totalGb || 0],
    ['Consumo estimado', cell((s) => `${s.need} W`), 'min', (s) => s.need],
    ['Potencia de la fuente', cell((s) => (s.c.psu ? `${s.c.psu.compat.watts} W` : '—'))],
  ];
  const tot = data.map(({ s }) => s.total), minT = Math.min(...tot);
  const body = rows.map(([label, cells, mode, val]) => {
    const diff = new Set(cells).size > 1; if (onlyDiff && !diff) return '';
    let best = null; if (mode) { const v = data.map(({ s }) => val(s)); best = mode === 'max' ? Math.max(...v) : Math.min(...v); }
    return h`<tr><th scope="row">${label}</th>${cells.map((c, i) => h`<td class="${diff ? 'diff' : ''} ${best !== null && diff && val(data[i].s) === best ? 'best' : ''}">${diff ? '≠ ' : ''}${c}${best !== null && diff && val(data[i].s) === best ? (mode === 'max' ? ' ▲' : ' ▼') : ''}</td>`)}</tr>`;
  });
  return { title: 'Comparar', html: h`<div class="page-head"><h1>Comparar configuraciones</h1><div class="toolbar"><label class="opt"><input type="checkbox" data-in="diffonly" ${onlyDiff ? 'checked' : ''}> Solo diferencias</label><button class="btn btn-secondary btn-sm" data-act="cmppick">${ic('plus')} Cambiar selección (${bl.length} de 3)</button></div></div>
    <div class="compare"><table><caption>Comparación lado a lado</caption>
      <thead><tr><th scope="col"><span class="sr-only">Característica</span></th>${data.map(({ b }) => h`<th scope="col">${b.name} <button class="btn btn-ghost" style="color:var(--rojo-300)" data-act="cmprm" data-id="${b.id}" aria-label="Quitar ${b.name}">${ic('x')}</button></th>`)}</tr></thead>
      <tbody>${body}<tr class="tot"><th scope="row">Total</th>${tot.map((t, i) => h`<td class="${t === minT && new Set(tot).size > 1 ? 'best' : ''}">${bs(t)}${t === minT && new Set(tot).size > 1 ? ' ▼' : ''}</td>`)}</tr>
      <tr><th scope="row">Estado</th>${data.map(({ s }) => h`<td>${s.complete ? 'Completa' : s.bad.length ? '⚠ Con incompatibilidades' : 'Incompleta'}</td>`)}</tr></tbody></table></div>
    <p class="muted" style="margin-top:12px;font-size:14px">▲ mayor valor · ▼ menor valor · ≠ difiere entre configuraciones.</p>
    <div class="actions">${data.map(({ b, s }) => h`<a class="btn btn-secondary btn-sm" href="#/configurador/${b.id}">Editar ${b.name}</a>`)}</div>` };
};

/* ---------- Quote ---------- */
VIEWS.cotizacion = (f) => {
  const q = ST.quotes.find((x) => x.folio === f); if (!q) return notFound();
  const expired = new Date(q.validUntil) < new Date(), nowTotal = q.comps.reduce((n, id) => n + unit(PBY[id]), 0);
  return { title: q.folio, html: h`<nav class="crumbs"><a href="#/configurador">Configurador</a> › <span>Cotización ${q.folio}</span></nav>
    <article class="quote"><header><div><b>Rojo Silicio</b><small>Tienda de computadoras personalizadas</small></div>
      <div><div class="folio"><h1 style="font:inherit;color:inherit">COTIZACIÓN ${q.folio}</h1></div><small style="text-align:right">Fecha ${dmy(q.date)}</small><small style="text-align:right">Válida hasta ${dmy(q.validUntil)} (${S.quote.validityDays} días) ${expired ? '· VENCIDA' : ''}</small></div></header>
      <div class="qbody"><p><b>Configuración:</b> ${q.buildName}</p>
        <table><caption class="sr-only">Detalle por componente</caption><thead><tr><th scope="col">Componente</th><th scope="col">Descripción</th><th scope="col" class="n">Cant.</th><th scope="col" class="n">P. lista</th><th scope="col" class="n">Subtotal</th></tr></thead>
        <tbody>${q.lines.map((l) => h`<tr><td>${l.slot}</td><td>${l.name}</td><td class="n">${l.qty}</td><td class="n">${bs(l.list)}</td><td class="n">${bs(l.unit * l.qty)}</td></tr>`)}</tbody></table>
        <div class="sum"><div><span>Subtotal</span><span>${bs(q.list)}</span></div><div><span>Descuentos</span><span>−${bs(q.discount).replace('−', '')}</span></div><div class="t"><span>TOTAL</span><span>${bs(q.total)}</span></div></div>
        <p class="note">Precios en bolivianos, sin impuestos. Sujetos a disponibilidad.</p></div></article>
    <div class="actions">${expired ? msgBox('warn', 'alert', 'Esta cotización venció. Al agregarla al carrito se usarán los precios vigentes.') : ''}${nowTotal !== q.total ? msgBox('info', 'info', `Los precios actuales difieren de la cotización (${bs(nowTotal)}).`) : ''}</div>
    <div class="actions"><button class="btn btn-secondary" data-act="qprint">${ic('printer')} Imprimir</button><button class="btn btn-secondary" data-act="qdl">${ic('download')} Descargar HTML</button><button class="btn btn-primary" data-act="qcart">${ic('cart')} Agregar al carrito</button></div>` };
};
