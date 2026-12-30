import { SITE, MARCA, AMAZON_TAG, GOATCOUNTER, CONTADOR_MIN } from './config.js';
import { GPUS, CPUS, GAMES, WORKS, RES, PARTS, PART_INFO, COOLERS, SOCKETS, PRICE_DATE } from './data.js';
import { findPart, parsePaste, resolve, verdicts, options, fps, target, ramFor, tidyPlan, planItems, fmtGb, short, wikiTitle } from './engine.js';
import { lookup, gShop, gWeb, amazon } from './live.js';
import { createStage } from './scene.js';
import { visita, evento, total } from './metrics.js';
import { xicara } from './xicara.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const brl = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const ui = $('#ui'), body = document.body, dlg = $('#dlg'), bubble = $('#bubble');
const amz = (part, q, text = 'Ver na Amazon', cls = 'link') => AMAZON_TAG ? `<a class="${cls}" href="${esc(amazon(part, q))}" target="_blank" rel="sponsored noopener" data-amz="${part}">${text}</a>` : '';
const adNote = () => AMAZON_TAG ? `<p class="fine ad"><b>Publicidade.</b> Os links da Amazon podem render comissão para a ${MARCA}, sem custo extra para você. Os preços daqui são referências de lojas brasileiras, não da Amazon.</p>` : '';
const NAMES = { pino: 'Pino', ohm: 'Ohm', fita: 'Fita' };
const EMPTY = { cpu: '', gpu: '', ram: 0, ramType: '', ssdKind: '', ssdGb: 0, psu: '', cooler: '', res: '', hz: 0 };
const EXAMPLE = { cpu: 'Ryzen 5 3600', gpu: 'GTX 1660 Super', ram: 16, ramType: 'DDR4', ssdKind: 'sata', ssdGb: 480, psu: 500, cooler: 'box', res: '1080p', hz: 75 };
const EXGOAL = { games: ['fortnite', 'cyberpunk', 'cs2'], works: [], res: '1080p', hz: 144 };

const store = { get(k) { try { return JSON.parse(localStorage.getItem('caffelab.' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('caffelab.' + k, JSON.stringify(v)); } catch { /* modo privado */ } } };
const S = { step: 'intro', setup: { ...EMPTY }, goal: { games: [], works: [], res: '1080p', hz: 60 }, plan: {}, part: null, rival: null, rivalHash: '', visiting: false, example: false, shown: null };

// ---------- link de compartilhar: o setup vai dentro do endereço, nada é enviado a servidor ----------
const pack = () => { const s = S.setup, g = S.goal; const j = JSON.stringify([s.cpu, s.gpu, s.ram, s.ramType, s.ssdKind, s.ssdGb, s.psu, s.cooler, s.res, s.hz, g.games, g.works, g.res, g.hz]); return btoa(unescape(encodeURIComponent(j))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
function unpack(h) {
  try {
    const a = JSON.parse(decodeURIComponent(escape(atob(h.replace(/-/g, '+').replace(/_/g, '/'))))); if (!Array.isArray(a)) return null;
    const str = v => String(v ?? '').slice(0, 60), ids = (v, l) => (Array.isArray(v) ? v.filter(i => l.some(x => x.id === i)) : []), res = v => (Object.hasOwn(RES, v) ? v : '1080p');
    return { setup: { cpu: str(a[0]), gpu: str(a[1]), ram: +a[2] || 8, ramType: /^DDR[345]$/.test(a[3]) ? a[3] : 'DDR4', ssdKind: ['nvme', 'sata', 'hdd'].includes(a[4]) ? a[4] : 'sata', ssdGb: +a[5] || 480, psu: +a[6] || 0, cooler: COOLERS.some(c => c.id === a[7]) ? a[7] : 'box', res: res(a[8]), hz: +a[9] || 60 }, goal: { games: ids(a[10], GAMES), works: ids(a[11], WORKS), res: res(a[12]), hz: +a[13] || 60 } };
  } catch { return null; }
}
const shareUrl = () => location.href.split('#')[0] + '#pc=' + pack();

// ---------- intensidade: a força do PC na escala do café ----------
const CUPS = [[0, 'Café frio', 'Esquecido na mesa desde ontem.'], [3, 'Café com leite', 'Leve. Vai bem no dia a dia.'], [5, 'Coado na hora', 'Honesto. Resolve a maioria dos jogos.'], [7, 'Espresso', 'Forte. Pouca coisa assusta.'], [9, 'Espresso duplo', 'Encorpado. Sobra força.'], [11, 'Ristretto', 'Concentrado ao máximo. Quase não existe acima.']];
function power(pc) {
  if (pc.gpu.score == null || pc.cpu.score == null) return null;
  const v = 0.6 * Math.pow(pc.gpu.score / 100, 0.55) + 0.25 * Math.pow(pc.cpu.score / 100, 0.8) + 0.1 * Math.min(1, pc.ram.gb / 32) + 0.05 * ({ nvme: 1, sata: 0.7, hdd: 0.1 }[pc.ssd.kind] || 0);
  const n = Math.max(1, Math.min(13, Math.round(v * 13))), c = CUPS.filter(x => n >= x[0]).at(-1); return { n, name: c[1], line: c[2] };
}

// ---------- palco 3D ----------
let stage = null;
const fake = { faces: {}, parts: PARTS, build() {}, reset() {}, mode() {}, explode() {}, focus() {}, react() {}, at: () => [0, 0], charAt: () => [0, 0], photo: () => null, state: {} };
function boot3d() {
  try { stage = createStage($('#gl'), { onPick: id => openPart(id), onHover: hoverPart, onFrame: drawLeads, onChar: talk }); }
  catch (e) { console.warn('Sem 3D neste navegador:', e.message); stage = fake; body.classList.add('no3d'); }
}
const face = (id, cls = '') => (stage.faces[id] ? `<img class="face ${cls}" src="${stage.faces[id]}" alt="" width="96" height="96">` : '');

// ---------- telas ----------
function go(step, push = true) {
  S.step = step; body.dataset.step = step; S.part = step === 'part' ? S.part : null; hideBubble();
  stage.mode(step === 'intro' ? 'intro' : step === 'form' ? 'form' : 'lab'); if (step !== 'lab') { stage.explode(false); body.classList.remove('exploded'); }
  if (step !== 'part') stage.focus(null);
  ({ intro, form, lab, part: partView })[step](); top();
  if (push) try { history.pushState({ step, part: S.part }, '', step === 'part' ? '#/' + S.part : step === 'lab' ? '#/lab' : step === 'form' ? '#/montar' : home()); } catch { /* prévia dentro de outra página */ }
  if (push) { scrollTo(0, 0); ui.focus({ preventScroll: true }); }
}
addEventListener('popstate', e => {
  const st = e.state || { step: 'intro' }; if (dlg.open) dlg.close();
  if ((st.step === 'lab' || st.step === 'part') && !ready()) return go('intro', false);
  S.part = st.part; if (st.step === 'part') stage.focus(S.part); go(st.step, false);
});
const home = () => location.pathname + location.search + (S.rivalHash ? '#pc=' + S.rivalHash : '');
const ready = () => S.setup.cpu && S.setup.gpu && (S.goal.games.length || S.goal.works.length);
function top() {
  const inLab = S.step === 'lab' || S.step === 'part';
  $('#top').innerHTML = `<a class="brand" href="./" data-a="home"><b>${SITE}</b><span>por ${MARCA}</span></a>${inLab ? `<nav>${S.visiting ? '<button class="btn ghost" data-a="start">Montar<span class="wide">&nbsp;o meu e duelar</span></button>' : '<button class="btn ghost" data-a="edit">Editar<span class="wide">&nbsp;PC</span></button>'}<button class="btn ghost" data-a="plan"><span class="wide">Meu&nbsp;</span><span class="cap">plano</span>${Object.keys(S.plan).length ? ` <i class="count">${Object.keys(S.plan).length}</i>` : ''}</button><button class="btn" data-a="share">Compartilhar</button></nav>` : ''}`;
}

function intro() {
  if (S.rival || !S.setup.cpu) stage.reset();
  const r = S.rival, pw = r && power(resolve(r.setup)), saved = store.get('pc');
  ui.innerHTML = `<section class="intro">
    ${r ? `<p class="challenge">Você recebeu um desafio: <b>${esc(findPart(GPUS, r.setup.gpu)?.name || r.setup.gpu)}</b> com <b>${esc(findPart(CPUS, r.setup.cpu)?.name || r.setup.cpu)}</b>${pw ? `, intensidade <b>${pw.n}</b>` : ''}.</p>` : ''}
    <h1>${r ? 'O seu PC ganha desse?' : 'Qual peça está segurando o seu PC?'}</h1>
    <p class="lead">Diga o que tem dentro dele e o que você quer jogar ou fazer. Ele aparece montado aqui no laboratório, com o que vale trocar em cada peça.</p>
    <div class="row"><button class="btn big" data-a="start">Montar meu PC</button>${r ? '<button class="btn ghost big" data-a="seeRival">Ver o PC do desafio</button>' : saved ? '<button class="btn ghost big" data-a="resume">Continuar com o meu último</button>' : '<button class="btn ghost big" data-a="example">Ver um exemplo</button>'}</div>
  </section>${foot()}`;
}
const foot = () => `<footer class="foot">Criado por <b>${MARCA}</b><button class="link" data-a="about">Como calculamos</button><span class="served" id="served">${served()}</span></footer>`;
// ---------- contador da entrada: PCs analisados, só quando o número já é bonito de mostrar ----------
let servedN = 0;
const served = () => (servedN >= CONTADOR_MIN ? `${xicara(0.8)}<span><b>${servedN.toLocaleString('pt-BR')}</b> PCs já analisados</span>` : '');
if (GOATCOUNTER) total('analise').then(n => { servedN = n; const e = $('#served'); if (e) e.innerHTML = served(); }).catch(() => { /* sem número, sem problema */ });

// ---------- formulário ----------
const seg = (name, val, opts, label) => `<fieldset class="seg"><legend>${label}</legend><div>${opts.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}" ${String(val) === String(v) ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
const combo = (id, label, ph, extra = '') => `<div class="combo"><label for="f-${id}">${label}</label><div class="inp"><input id="f-${id}" data-combo="${id}" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="60" role="combobox" aria-expanded="false" aria-controls="l-${id}" aria-autocomplete="list" placeholder="${ph}" value="${esc(S.setup[id])}">${extra}</div><ul id="l-${id}" role="listbox" hidden></ul><p class="hint" id="h-${id}"></p></div>`;
let formTab = 0;
function form() {
  const s = S.setup, g = S.goal;
  ui.innerHTML = `<form class="sheet" id="form" novalidate>
   <div class="tabs" role="tablist"><button type="button" role="tab" aria-selected="${!formTab}" data-tab="0">1. O que ele tem</button><button type="button" role="tab" aria-selected="${!!formTab}" data-tab="1">2. O que você quer</button></div>
   ${!formTab ? `<div class="pane">
     <h2>O que tem no seu PC?</h2>
     ${combo('cpu', 'Processador', 'Ex.: Ryzen 5 3600 ou i5-12400F')}
     ${combo('gpu', 'Placa de vídeo', 'Ex.: GTX 1660 Super ou RX 580', '<button type="button" class="link in" data-a="detect">Detectar</button>')}
     ${seg('ram', s.ram, [[4, '4'], [8, '8'], [16, '16'], [32, '32'], [64, '64']], 'Memória RAM (GB)')}
     <details class="paste"><summary>Tenho a lista das peças em texto</summary><textarea id="paste" rows="3" maxlength="2000" aria-label="Cole aqui a lista de peças" placeholder="Cole aqui, por exemplo: Ryzen 5 5600, RTX 4060, 16GB DDR4, SSD NVMe 1TB, fonte 600W"></textarea><button type="button" class="btn ghost" data-a="paste">Preencher com a lista</button></details>
     <details class="more" ${S.more ? 'open' : ''}><summary>Completar detalhes (opcional)</summary><div class="pane">${seg('ramType', s.ramType, [['DDR3', 'DDR3'], ['DDR4', 'DDR4'], ['DDR5', 'DDR5']], 'Tipo da memória')}
     <div class="two">${seg('ssdKind', s.ssdKind, [['hdd', 'HD'], ['sata', 'SSD SATA'], ['nvme', 'SSD NVMe']], 'Armazenamento')}${seg('ssdGb', s.ssdGb, [[240, '240 GB'], [480, '480 GB'], [1000, '1 TB'], [2000, '2 TB']], 'Espaço')}</div>
     <div class="two">${seg('res', s.res, Object.entries(RES).map(([k, v]) => [k, v.name]), 'Monitor')}${seg('hz', s.hz, [[60, '60'], [75, '75'], [144, '144'], [180, '180'], [240, '240']], 'Taxa do monitor (Hz)')}</div>
     <div class="two"><div class="sel"><label for="f-psu">Fonte</label><select id="f-psu" name="psu">${[[0, 'Não sei'], ...[300, 400, 450, 500, 550, 600, 650, 700, 750, 850, 1000, 1200].map(w => [w, w + ' W'])].map(([v, t]) => `<option value="${v}" ${+s.psu === v ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
     <div class="sel"><label for="f-cooler">Cooler do processador</label><select id="f-cooler" name="cooler">${COOLERS.map(c => `<option value="${c.id}" ${s.cooler === c.id ? 'selected' : ''}>${c.name}</option>`).join('')}</select></div></div></div></details>
     <p class="help"><button type="button" class="link" data-a="how">Não sei quais são as minhas peças</button></p>
     <p class="err" id="err" role="alert"></p>
     <div class="row end"><button type="button" class="btn big" data-a="next">Escolher o objetivo</button></div></div>`
   : `<div class="pane"><h2>O que você quer fazer com ele?</h2>
     <fieldset class="chips"><legend>Jogar</legend>${GAMES.map(x => chip('games', x, g.games)).join('')}</fieldset>
     <fieldset class="chips"><legend>Trabalhar e criar</legend>${WORKS.map(x => chip('works', x, g.works)).join('')}</fieldset>
     <div class="two" id="target">${seg('gres', g.res, Object.entries(RES).map(([k, v]) => [k, v.name]), 'Resolução que você quer')}${seg('ghz', g.hz, [[60, '60'], [75, '75'], [144, '144'], [180, '180'], [240, '240']], 'Quadros por segundo (fps)')}</div>
     <p class="err" id="err" role="alert"></p>
     <div class="row end"><button type="button" class="btn ghost big" data-tab="0">Voltar</button><button type="button" class="btn big" data-a="analyze">Analisar meu PC</button></div></div>`}
  </form>`;
  $$('[data-combo]').forEach(setupCombo); hints(); preview();
}
const chip = (n, x, on) => `<label class="chip"><input type="checkbox" name="${n}" value="${x.id}" ${on.includes(x.id) ? 'checked' : ''}><span>${esc(x.name)}</span></label>`;

function setupCombo(inp) {
  const id = inp.dataset.combo, list = id === 'cpu' ? CPUS : GPUS, ul = $('#l-' + id); let act = -1, items = [];
  const close = () => { ul.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); act = -1; };
  const choose = n => { inp.value = n; S.setup[id] = n; close(); changed(); };
  const show = () => {
    const ws = inp.value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/^r([3579])\b/, 'ryzen $1').split(' ').filter(Boolean);
    const find = ws => list.filter(p => { const n = (p.brand + ' ' + p.name).toLowerCase().replace(/[^a-z0-9]+/g, ' '); return ws.every(w => n.includes(w)); });
    // Intel com F é o mesmo processador sem vídeo integrado: "12400F" sugere o 12400
    let hit = ws.length ? find(ws) : []; const noF = !hit.length && id === 'cpu'; if (noF) hit = find(ws.map(w => w.replace(/^(\d{4,5}k?)f$/, '$1'))).filter(p => p.brand === 'Intel');
    items = ws.length ? hit.sort((a, b) => a.name.length - b.name.length).slice(0, innerWidth < 900 ? 4 : 7) : [];
    if (items.length === 1 && items[0].name === inp.value) items = [];
    ul.innerHTML = items.map((p, i) => `<li role="option" id="o-${id}-${i}" data-i="${i}">${esc(p.name)}<small>${esc(id === 'cpu' ? (noF ? 'vale para a versão F' : short(p.socket)) : p.vram ? p.vram + ' GB' : '')}</small></li>`).join(''); ul.hidden = !items.length; inp.setAttribute('aria-expanded', String(!!items.length)); act = -1;
  };
  inp.addEventListener('input', () => { S.setup[id] = inp.value; S.example = false; show(); hints(); recheck(); clearTimeout(inp._t); inp._t = setTimeout(preview, 350); });
  inp.addEventListener('focus', show); inp.addEventListener('blur', () => setTimeout(close, 150));
  inp.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !ul.hidden) { e.stopPropagation(); close(); }
    if (e.key === 'Enter') { e.preventDefault(); if (items[act] || items[0]) choose((items[act] || items[0]).name); }
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && items.length) { e.preventDefault(); act = (act + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; $$('li', ul).forEach((l, i) => l.setAttribute('aria-selected', String(i === act))); inp.setAttribute('aria-activedescendant', `o-${id}-${act}`); }
  });
  ul.addEventListener('pointerdown', e => { const li = e.target.closest('li'); if (li) { e.preventDefault(); choose(items[li.dataset.i].name); } });
}
function hints() {
  for (const [id, list] of [['cpu', CPUS], ['gpu', GPUS]]) {
    const el = $('#h-' + id); if (!el) return; const v = S.setup[id], p = findPart(list, v);
    el.textContent = !v ? '' : p ? (p.name === v ? '' : `Entendemos como ${p.name}.`) : v.length > 3 ? 'Não está na nossa base. Pode seguir: vamos procurar na internet.' : '';
  }
}
/** o PC vai aparecendo no pódio enquanto a pessoa preenche */
function preview() {
  if (S.step !== 'form') return; const s = S.setup, on = [];
  const cpu = findPart(CPUS, s.cpu); if (cpu) { on.push('cpu', 'board'); if (s.cooler) on.push('cooler'); const type = ramFor(s); if (s.ramType !== type) { s.ramType = type; const r = $(`[name=ramType][value=${s.ramType}]`); if (r) r.checked = true; } }
  if (findPart(GPUS, s.gpu) && !findPart(GPUS, s.gpu).igpu) on.push('gpu'); if (s.ram) on.push('ram'); if (s.ssdKind) on.push('ssd'); if (+s.psu) on.push('psu'); if (s.hz || s.res) on.push('monitor');
  if (on.length) stage.build(resolve(s), screenText(resolve(s)), false, on); else stage.reset();
}
const changed = () => { S.example = false; hints(); recheck(); preview(); };
ui.addEventListener('change', e => {
  const t = e.target, n = t.name; if (t.dataset.q) { S.goal[t.dataset.q] = t.dataset.q === 'hz' ? +t.value : t.value; const q = t.dataset.q; hideBubble(); lab(); $(`[data-q=${q}]`).focus(); if (!S.example) store.set('pc', { setup: S.setup, goal: S.goal }); return; } if (!n || S.step !== 'form') return;
  if (n === 'games' || n === 'works') { S.goal[n] = $$(`[name=${n}]:checked`).map(i => i.value); $('#err').textContent = ''; if (n === 'games' && t.checked) stage.react(['pino', 'ohm', 'fita'][S.goal.games.length % 3]); return; }
  if (n === 'gres') S.goal.res = t.value; else if (n === 'ghz') S.goal.hz = +t.value; else { if (n !== 'ram') S.more = true; S.setup[n] = ['ram', 'ssdGb', 'psu', 'hz'].includes(n) ? +t.value : t.value; changed(); }
});
function missing() {
  const s = S.setup, miss = []; if (!s.cpu.trim()) miss.push('o processador'); if (!s.gpu.trim()) miss.push('a placa de vídeo'); if (!s.ram) miss.push('a quantidade de memória RAM');
  return miss.length ? `${miss.length > 1 ? 'Faltam' : 'Falta'} ${miss.length > 1 ? miss.slice(0, -1).join(', ') + ' e ' + miss.at(-1) : miss[0]}. O resto a gente completa com valores comuns.` : '';
}
/** o aviso acompanha o preenchimento e some quando não falta mais nada */
const recheck = () => { const e = $('#err'); if (e?.textContent) e.textContent = missing(); };
function next() {
  const s = S.setup, miss = missing();
  if (miss) { $('#err').textContent = miss; (!s.cpu.trim() ? $('#f-cpu') : !s.gpu.trim() ? $('#f-gpu') : $('[name=ram]')).focus(); return; }
  s.ramType = ramFor(s); s.ssdKind ||= 'sata'; s.ssdGb ||= 480; s.cooler ||= 'box'; s.res ||= '1080p'; s.hz ||= 60; s.psu ||= 0;
  if (!S.goal.games.length && !S.goal.works.length) { S.goal.res = s.res; S.goal.hz = s.hz; } formTab = 1; form(); scrollTo(0, 0); $('#form').scrollTop = 0;
}
function detect() {
  let r = ''; try { const gl = document.createElement('canvas').getContext('webgl'), x = gl.getExtension('WEBGL_debug_renderer_info'); r = gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER); } catch { /* bloqueado */ }
  const p = findPart(GPUS, r), laptop = /laptop|mobile/i.test(r); if (p && !laptop) { S.setup.gpu = p.name; $('#f-gpu').value = p.name; changed(); $('#h-gpu').textContent = `Encontramos ${p.name} neste aparelho.`; } else $('#h-gpu').textContent = laptop ? 'Este aparelho parece um notebook. O site foi feito para PC de mesa.' : 'O navegador não informou a placa. Digite o modelo, por favor.';
}
function paste() {
  const got = parsePaste($('#paste').value), n = Object.keys(got).length; Object.assign(S.setup, got); S.more = true; form();
  $('#err').textContent = n ? '' : 'Não reconhecemos nenhuma peça nesse texto. Tente digitar o processador e a placa de vídeo.'; if (n) say('pino', `Achei ${n === 1 ? 'uma informação' : n + ' informações'} na sua lista. Confira se está tudo certo.`, 6000);
}

// ---------- análise ----------
function calc(plan = S.plan) { const pc = resolve(S.setup, plan); return { pc, ...verdicts(pc, S.goal) }; }
function screenText(pc) { const g = S.goal.games.length && GAMES.find(x => x.id === (S.goal.games.includes(S.shown) ? S.shown : S.goal.games[0])), f = g && fps(g, pc, S.goal); return f && S.step !== 'form' ? [String(f.v), 'fps', g.name] : [String(pc.monitor.hz), 'Hz', RES[pc.monitor.res].name]; }
async function analyze() {
  if (!S.goal.games.length && !S.goal.works.length) { $('#err').textContent = 'Escolha pelo menos um jogo ou um trabalho.'; return; }
  S.plan = {}; S.visiting = false; store.set('pc', { setup: S.setup, goal: S.goal }); evento('analise', 'Analisou o próprio PC'); await scan();
}
async function scan() {
  const { pc } = calc({}); body.dataset.step = 'scan'; S.step = 'scan'; hideBubble(); stage.mode('lab'); stage.focus(null); stage.build(pc, screenText(pc), true); $('#top').innerHTML = '';
  const steps = ['Montando o seu PC', 'Buscando as peças na internet', 'Comparando com o que você quer fazer'];
  ui.innerHTML = `<section class="scan" role="status"><ol>${steps.map(t => `<li>${t}</li>`).join('')}</ol></section>`; const li = $$('.scan li'), wait = ms => new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? 80 : ms));
  li[0].className = 'on'; await wait(1000); li[0].className = 'done'; li[1].className = 'on';
  const jobs = Promise.allSettled([info('cpu', pc), info('gpu', pc)]); await Promise.race([jobs, wait(3500)]); await wait(300); li[1].className = 'done'; li[2].className = 'on'; await wait(700); li[2].className = 'done';
  go('lab');
  if (S.rival && !S.visiting) { duelDlg(); return; }
  const c = calc({}); stage.react(c.limiter ? PART_INFO[c.limiter].host : 'pino'); setTimeout(() => S.step === 'lab' && innerWidth >= 900 && talk(c.limiter ? PART_INFO[c.limiter].host : 'pino'), 700);
}
const info = (part, pc) => { const t = wikiTitle(part, pc); return lookup(t, t ? '' : `${part === 'cpu' ? pc.cpu.name + ' processor' : pc.gpu.name + ' graphics card'}`); };

const model = (id, pc) => ({ cpu: pc.cpu.name, gpu: pc.gpu.name, ram: `${pc.ram.gb} GB ${pc.ram.type}`, board: pc.board.name || (pc.cpu.socket ? `Soquete ${short(pc.cpu.socket)}` : 'Não informada'), ssd: `${{ nvme: 'SSD NVMe', sata: 'SSD SATA', hdd: 'HD' }[pc.ssd.kind]} ${pc.ssd.gb >= 1000 ? pc.ssd.gb / 1000 + ' TB' : pc.ssd.gb + ' GB'}`, psu: pc.psu.w ? `${pc.psu.w} W` : 'Potência não informada', cooler: pc.cooler.name, monitor: `${RES[pc.monitor.res].name}, ${pc.monitor.hz} Hz` }[id]);
const LABEL = { ok: 'Está bom', watch: 'Dá para melhorar', swap: 'Vale trocar', unknown: 'Sem dados' };
const badge = s => `<span class="st ${s}">${LABEL[s]}</span>`;
const headline = c => {
  const names = { cpu: 'o processador', gpu: 'a placa de vídeo', ram: 'a memória RAM', board: 'a placa-mãe', ssd: 'o armazenamento', psu: 'a fonte', cooler: 'a refrigeração', monitor: 'o monitor' };
  if (!c.limiter) return PARTS.some(p => c.v[p].s === 'unknown') ? 'Nada parece segurar este PC, mas faltam dados de alguma peça' : 'Nada segura este PC. Guarde o dinheiro';
  if (c.limiter === 'monitor') return 'O PC já entrega. Quem limita agora é <em>o monitor</em>';
  return c.v[c.limiter].s === 'swap' ? `Quem mais segura este PC é <em>${names[c.limiter]}</em>` : `${c.reach != null && c.reach < 0.95 ? 'Falta pouco para a sua meta' : 'Ele dá conta'}. O próximo passo é <em>${names[c.limiter]}</em>`;
};
function lab() {
  const c = calc(), base = calc({}), pw = power(c.pc), pw0 = power(base.pc), n = Object.keys(S.plan).length; stage.build(c.pc, screenText(c.pc), false);
  const card = id => `<button class="card ${c.limiter === id ? 'lim' : ''}" data-part="${id}"><span class="k">${PART_INFO[id].name}${S.plan[id] ? '<i class="new">no plano</i>' : ''}</span><strong>${esc(model(id, c.pc))}</strong><span class="why">${esc(c.v[id].t)}</span>${badge(c.v[id].s)}</button>`;
  const games = GAMES.filter(g => S.goal.games.includes(g.id));
  ui.innerHTML = `<section class="lab"><h1 class="verdict">${headline(c)}</h1>
   <div class="col l">${['cooler', 'cpu', 'monitor', 'psu'].map(card).join('')}</div><div class="col r">${['ram', 'board', 'gpu', 'ssd'].map(card).join('')}</div>
   <div class="dock"><button class="cup" data-a="cup" aria-label="${pw ? `Intensidade ${pw.n} de 13: ${pw.name}. Ver explicação` : 'Intensidade indisponível'}">${cupSvg(pw?.n || 0)}<span><small>Intensidade</small><b>${pw ? pw.n : '?'}<i>/13</i></b><small>${pw ? pw.name : 'Sem dados'}</small></span>${n && pw && pw0 && pw.n > pw0.n ? `<em class="up">+${pw.n - pw0.n}</em>` : ''}</button>
   ${games.length ? `<ul class="fps">${games.slice(0, 5).map(g => fpsRow(g, c.pc, n ? base.pc : null)).join('')}</ul>` : `<p class="fps none">Análise feita para: ${WORKS.filter(w => S.goal.works.includes(w.id)).map(w => w.name.toLowerCase()).join(', ')}.</p>`}
   <div class="tools"><label>Meta<select data-q="res" aria-label="Resolução da meta">${Object.entries(RES).map(([k, v]) => `<option value="${k}" ${S.goal.res === k ? 'selected' : ''}>${v.name}</option>`).join('')}</select></label><label><select data-q="hz" aria-label="Quadros por segundo da meta">${[60, 75, 144, 180, 240].map(h => `<option ${S.goal.hz === h ? 'selected' : ''} value="${h}">${h} fps</option>`).join('')}</select></label><button class="btn ghost" data-a="explode" aria-pressed="false">Desmontar</button>${S.rival && !S.visiting ? '<button class="btn ghost" data-a="duel">Ver duelo</button>' : ''}</div></div></section>`;
}
const cupSvg = n => xicara(n / 13);
function fpsRow(g, pc, before) {
  const f = fps(g, pc, S.goal), t = target(g, S.goal), b = before && fps(g, before, S.goal); if (!f) return `<li><span>${esc(g.name)}</span><b>?</b></li>`;
  const p = Math.min(1, f.v / t), diff = b && f.v !== b.v; return `<li class="${p >= 0.95 ? 'hit' : ''}"><button data-game="${g.id}" title="Mostrar no monitor. Meta: ${t} fps"><span>${esc(g.name)}</span><b>${diff ? `<s>${b.v}</s> ` : ''}${f.v}<small> fps</small></b><i class="bar"><u style="transform:scaleX(${p})"></u></i></button></li>`;
}

function drawLeads() {
  if (!stage || stage === fake) return; const svg = $('#leads'), on = S.step === 'lab' && innerWidth >= 900;
  if (!on) { if (svg.childElementCount) svg.replaceChildren(); } else {
    const cards = $$('.card'); if (svg.childElementCount !== cards.length * 2) svg.innerHTML = cards.map(() => '<polyline/><circle r="3.5"/>').join('');
    cards.forEach((c, i) => { const r = c.getBoundingClientRect(), left = r.left < innerWidth / 2, x = left ? r.right : r.left, y = r.top + 22, [px, py] = stage.at(c.dataset.part), mx = x + (left ? 26 : -26); const l = svg.children[i * 2], d = svg.children[i * 2 + 1], cls = (c.matches(':hover,:focus-visible,.hot') ? 'hot ' : '') + (c.classList.contains('lim') ? 'lim' : ''); l.setAttribute('points', `${x},${y} ${mx},${y} ${px.toFixed(1)},${py.toFixed(1)}`); l.setAttribute('class', cls); d.setAttribute('class', cls); d.setAttribute('cx', px); d.setAttribute('cy', py); });
  }
  if (!bubble.hidden && bubble.dataset.c && innerWidth >= 900 && (S.step === 'intro' || S.step === 'form')) { const [x, y] = stage.charAt(bubble.dataset.c); const w = bubble.offsetWidth, lo = 12, hi = S.step === 'form' ? $('.sheet').getBoundingClientRect().left - 10 : innerWidth - 12; bubble.style.transform = `translate(${Math.max(lo, Math.min(hi - w, x - 34))}px, ${Math.max(70, y - bubble.offsetHeight - 14)}px)`; } else bubble.style.transform = '';
}
function hoverPart(id) { $$('.card').forEach(c => c.classList.toggle('hot', c.dataset.part === id)); }

// ---------- setor da peça ----------
function openPart(id) { S.part = id; stage.focus(id); go('part'); $('#live').textContent = `Setor: ${PART_INFO[id].name}`; }
function partView() {
  const id = S.part, P = PART_INFO[id], cur = S.plan[id], rest = { ...S.plan }; delete rest[id]; const c = calc(), mine = calc(rest), opts = options(id, mine.pc, S.goal), v = c.v[id], i = PARTS.indexOf(id), prev = PARTS.at(i - 1), nxt = PARTS[(i + 1) % PARTS.length];
  stage.build(c.pc, screenText(c.pc), false);
  const okNow = mine.v[id].s === 'ok', q = { ram: `memória RAM ${c.pc.ram.type}`, ssd: model('ssd', c.pc), psu: 'fonte PC 80 plus', cooler: `cooler processador ${short(c.pc.cpu.socket)}`, monitor: 'monitor gamer', board: `placa-mãe ${short(c.pc.cpu.socket)}` }[id] || model(id, c.pc);
  ui.innerHTML = `<article class="sector"><div class="crumb"><button class="btn ghost" data-a="back">Voltar ao PC</button><div><button class="link" data-part="${prev}">${PART_INFO[prev].name}</button><button class="link" data-part="${nxt}">${PART_INFO[nxt].name}</button></div></div>
   <h1>${P.name}</h1><p class="have"><strong>${esc(model(id, c.pc))}</strong>${badge(v.s)}</p>
   <div class="host">${face(P.host)}<p><b>${NAMES[P.host]}</b>${esc(P.role)} ${esc(v.t)}</p></div>
   ${specs(id, c.pc)}
   <h2>${!opts.length ? 'O que fazer' : okNow ? 'Não precisa trocar. Se quiser ir além' : 'Opções de troca'}</h2>
   ${opts.length ? `${adNote()}<ul class="opts">${opts.map((o, k) => `<li class="${cur?.name === o.name ? 'sel' : ''} ${o.tag === 'Recomendada' && !okNow ? 'rec' : ''}"><div><small>${okNow ? 'Opcional' : o.tag}</small><strong>${esc(o.name)}</strong><p>${o.notes.filter(Boolean).map(esc).join('. ').replace(/(^|\. )([a-zà-ú])/g, (m, a, b) => a + b.toUpperCase())}.</p>${effect(o, rest, id)}</div><div class="buy"><b>${o.cost ? `<small>a partir de</small>${brl(o.cost)}` : '<small>preço na busca</small>'}</b><button class="btn ${cur?.name === o.name ? 'on' : ''}" data-opt="${k}" aria-pressed="${cur?.name === o.name}">${cur?.name === o.name ? 'No plano' : 'Testar no PC'}</button>${amz(id, o.query, o.kit || o.same === false ? 'Ver processador na Amazon' : 'Ver na Amazon', 'btn ghost amz')}<a class="link" href="${esc(gShop(o.query))}" target="_blank" rel="noopener">Preço no Google</a></div></li>`).join('')}</ul>` : `<p class="empty">${id === 'board' && c.pc.board.fresh ? `A placa-mãe nova já entra junto com o ${esc(S.plan.cpu.name)}, que está no seu plano.` : id === 'board' ? 'A placa-mãe entra junto quando você troca o processador. Veja as opções no setor do processador.' : c.v[id].s === 'ok' ? 'Você já está no topo do que a nossa base tem. Invista em outra peça.' : 'Não temos uma opção melhor na base para este caso. Use a busca do Google abaixo.'}</p>`}
   <h2>Direto da internet</h2><div class="web" id="web"><p class="load">Buscando na Wikipédia…</p></div>
   <p class="glinks"><a href="${esc(gWeb(`${q} análise e testes`))}" target="_blank" rel="noopener">Testes no Google</a>${opts.length ? '' : `<a href="${esc(gShop(q))}" target="_blank" rel="noopener">Lojas no Google</a>`}<a href="${esc(gWeb(`${q} problemas comuns`))}" target="_blank" rel="noopener">Problemas comuns</a></p>
   <h2>Antes de comprar</h2><ul class="tips">${P.tips.map(t => `<li>${t}</li>`).join('')}</ul></article>`;
  S.opts = opts; loadWeb(id, c.pc);
}
function specs(id, pc) {
  const x = id === 'gpu' && !pc.gpu.unknown ? [['Força relativa', pc.gpu.score.toLocaleString('pt-BR') + ' de 100'], ['Memória', pc.gpu.igpu ? 'usa a RAM' : pc.gpu.vram + ' GB'], ['Consumo', pc.gpu.w ? pc.gpu.w + ' W' : 'baixo']] : id === 'cpu' && !pc.cpu.unknown ? [['Em jogos', pc.cpu.score.toLocaleString('pt-BR') + ' de 100'], ['Em trabalho', pc.cpu.mt.toLocaleString('pt-BR') + ' de 100'], ['Soquete', short(pc.cpu.socket)]] : null;
  return x ? `<dl class="specs">${x.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>` : '';
}
function effect(o, rest, id) {
  if (!['gpu', 'cpu', 'ram'].includes(id)) return ''; const a = calc(rest).pc, b = calc({ ...rest, [id]: o }).pc, g = GAMES.filter(x => S.goal.games.includes(x.id)); let best = null;
  for (const x of g) { const p = fps(x, a, S.goal), q = fps(x, b, S.goal); if (p && q && q.v > p.v && (!best || q.v / p.v > best.r)) best = { r: q.v / p.v, t: `${esc(x.name)}: de ${p.v} para <b>${q.v} fps</b>` }; }
  if (!best && g.length && a.gpu.score != null && a.cpu.score != null) { const p = fps(g[0], a, S.goal); return `<p class="eff none">Sozinha, não muda o fps: quem limita é ${{ gpu: 'a placa de vídeo', cpu: 'o processador', ram: 'a memória' }[p.by]}.</p>`; }
  return best ? `<p class="eff">${best.t}</p>` : '';
}
async function loadWeb(id, pc) {
  let d = null, fail = false; try { d = await info(id, pc); } catch { fail = true; }
  const el = $('#web'); if (!el || S.part !== id) return;
  if (!d) { el.innerHTML = `<p class="load">${fail ? 'A busca não respondeu agora. Os botões do Google abaixo continuam funcionando.' : 'A Wikipédia não tem um artigo sobre esta peça. Tente os botões do Google.'}</p>`; return; }
  el.innerHTML = `${d.img ? `<img src="${esc(d.img)}" alt="Foto do artigo ${esc(d.title)}" loading="lazy">` : ''}<div><strong>${esc(d.title)}</strong><p ${d.lang === 'en' ? 'lang="en"' : ''}>${esc(d.text)}</p><small><a href="${esc(d.url)}" target="_blank" rel="noopener">Wikipédia${d.lang === 'en' ? ', em inglês' : ''}</a>, CC BY-SA${d.imgPage ? `. <a href="${esc(d.imgPage)}" target="_blank" rel="noopener">Crédito da foto</a>` : ''}</small></div>`;
  $('img', el)?.addEventListener('error', e => e.target.remove());
}
function pickOpt(k) {
  const id = S.part, o = S.opts[k], y = $('.sector').scrollTop, py = scrollY; if (S.plan[id]?.name === o.name) delete S.plan[id]; else { S.plan[id] = o; stage.react(PART_INFO[id].host); }
  tidyPlan(S.setup, S.plan); partView(); top(); $('.sector').scrollTop = y; scrollTo(0, py); $$('[data-opt]')[k]?.focus({ preventScroll: true }); $('#live').textContent = S.plan[id] ? `${o.name} entrou no plano` : `${o.name} saiu do plano`;
}

// ---------- falas ----------
/** fala com número calculado na hora, em vez de repetir o cartão */
function pitch(c, lim) {
  const o = options(lim, c.pc, S.goal).find(x => x.tag === 'Recomendada') || options(lim, c.pc, S.goal)[0]; if (!o) return 'Clique na peça marcada para ver o que dá para fazer.';
  const b = calc({ ...S.plan, [lim]: o }).pc, g = GAMES.filter(x => S.goal.games.includes(x.id)).map(x => [x, fps(x, c.pc, S.goal), fps(x, b, S.goal)]).filter(x => x[1] && x[2] && x[2].v > x[1].v * 1.05).sort((x, y) => y[2].v / y[1].v - x[2].v / x[1].v)[0];
  return g ? `Com ${o.name}, ${g[0].name} iria de ${g[1].v} para ${g[2].v} fps. Clique na peça para testar.` : `Eu começaria por ${o.name}. Clique na peça para testar.`;
}
let bt = 0; const said = {};
function say(id, text, ms = 9000) { clearTimeout(bt); bubble.dataset.c = id; bubble.innerHTML = `${innerWidth < 900 || S.step === 'lab' || stage === fake ? face(id) : ''}<p><b>${NAMES[id]}</b>${esc(text)}</p>`; bubble.hidden = false; bt = setTimeout(hideBubble, ms); }
function hideBubble() { bubble.hidden = true; clearTimeout(bt); }
function talk(id) {
  const n = (said[id] = (said[id] ?? -1) + 1); let L;
  if (S.step === 'lab') {
    const c = calc(), lim = c.limiter, g = GAMES.filter(x => S.goal.games.includes(x.id)).map(x => [x, fps(x, c.pc, S.goal)]).filter(x => x[1]);
    const mine = PARTS.filter(p => PART_INFO[p].host === id && c.v[p].s !== 'ok'), own = mine.map(p => `${PART_INFO[p].name}: ${c.v[p].t}`);
    L = lim && PART_INFO[lim].host === id ? [pitch(c, lim), ...own.filter(x => !x.startsWith(PART_INFO[lim].name))] : own.length ? own : { pino: ['Fonte, refrigeração e monitor estão em ordem. Pode tomar um café.'], ohm: ['Processador e placa de vídeo estão no ponto para o que você quer.'], fita: ['Memória, disco e placa-mãe: tudo conectado e sem gargalo.'] }[id];
    if (id === 'ohm' && g.length) { const w = g.sort((a, b) => a[1].v / target(a[0], S.goal) - b[1].v / target(b[0], S.goal))[0]; L.push(`O mais pesado da sua lista é ${w[0].name}, perto de ${w[1].v} fps em qualidade alta.`); }
    if (id === 'pino') L.push('Arraste o PC para girar, ou aperte Desmontar para ver as peças soltas.'); if (id === 'fita') L.push('Teste as trocas à vontade. Nada é comprado aqui.');
  } else L = { pino: ['Eu sou o Pino, um capacitor. Cuido da energia e do café.', 'Coloque o processador e a placa de vídeo. O resto a gente ajuda.', 'Nunca abra a fonte do PC. Sério.'], ohm: ['Sou o Ohm. Eu descubro o que derruba o seu fps.', 'Placa de vídeo forte com processador fraco é Ferrari no trânsito.', 'Mais Hz só ajuda se o PC alcançar.'], fita: ['Oi, eu sou a Fita! Conecto memória, disco e placa-mãe.', 'HD para jogo pesado? Dá tempo de passar um café.', 'Dois pentes de memória iguais trabalham melhor em dupla.'] }[id];
  stage.react(id); say(id, L[n % L.length]);
}

// ---------- janelas ----------
function open(html, cls = '') { dlg.className = cls; dlg.innerHTML = `<button class="x" data-a="close" aria-label="Fechar">×</button>${html}`; if (!dlg.open) dlg.showModal(); }
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
/** no plano, o processador que troca a placa-mãe e a memória ganha um link para cada peça */
function planLinks(o) {
  const x = S.plan[o.part], q = x?.query || o.name; if (!AMAZON_TAG) return '';
  const l = x?.same === false ? [amz('cpu', q, 'Processador na Amazon'), amz('board', `${x.board} ${calc().pc.ram.type}`, 'Placa-mãe na Amazon'), x.kit && !S.plan.ram ? amz('ram', x.kit.name, 'Memória na Amazon') : ''] : [amz(o.part, q)];
  return `<p class="buyl">${l.filter(Boolean).join('')}</p>`;
}
function planDlg() {
  const e = planItems(S.plan), sum = e.reduce((s, o) => s + (o.cost || 0), 0), miss = e.some(o => !o.cost), a = calc({}), b = calc(), g = GAMES.filter(x => S.goal.games.includes(x.id));
  open(`<h2>Meu plano de upgrade</h2>${!e.length ? '<p>Seu plano está vazio. Abra uma peça e aperte “Testar no PC”: ela entra aqui e o resultado muda na hora.</p>' : `<ul class="plan">${e.map(o => `<li><div><small>${PART_INFO[o.part].name}</small><strong>${esc(o.name)}</strong>${o.note ? `<p>${esc(o.note)}</p>` : ''}${planLinks(o)}</div><b>${o.cost ? brl(o.cost) : 'a pesquisar'}</b><button class="link" data-rm="${o.part}">Tirar</button></li>`).join('')}</ul>
   <p class="sum">Total de referência <b>${brl(sum)}</b></p>${miss ? '<p class="fine">As peças “a pesquisar” ficaram fora da soma.</p>' : ''}${g.length ? `<ul class="fps inplan">${g.map(x => fpsRow(x, b.pc, a.pc)).join('')}</ul>` : ''}${b.limiter && b.v[b.limiter].s === 'swap' ? `<p>Com essas trocas, quem passa a segurar é: <b>${PART_INFO[b.limiter].name.toLowerCase()}</b>. ${esc(b.v[b.limiter].t)}</p>` : ''}
   <p class="fine">Preços vistos em lojas brasileiras até ${PRICE_DATE}. Mudam todo dia: confirme antes de comprar.</p>${adNote()}<div class="row"><button class="btn" data-a="copyPlan">Copiar a lista</button></div>`}`);
}
function cupDlg() { const p = power(calc().pc); open(`<h2>${p ? `${p.name}, intensidade ${p.n}` : 'Intensidade'}</h2><p>${p ? p.line + ' ' : 'Falta reconhecer o processador ou a placa de vídeo. '}A intensidade vai de 1 a 13, como no café, e mede a força do PC inteiro. A placa de vídeo pesa 60%, o processador 25%, a memória 10% e o armazenamento 5%.</p><ol class="cups">${CUPS.map((c, i) => `<li class="${p?.name === c[1] ? 'on' : ''}">${cupSvg(Math.max(1, c[0] + 1))}<b>${c[1]}</b><small>${Math.max(1, c[0])} a ${(CUPS[i + 1]?.[0] ?? 14) - 1}</small></li>`).join('')}</ol>`); }
function howDlg() { open(`<h2>Como descobrir as suas peças</h2><ol class="how"><li>Aperte <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Esc</kbd>. Abre o Gerenciador de Tarefas.</li><li>Clique na aba <b>Desempenho</b>.</li><li>Em <b>CPU</b>, o nome do processador aparece no canto de cima. Em <b>GPU</b>, o da placa de vídeo. Em <b>Memória</b>, a quantidade.</li><li>A potência da fonte só aparece na etiqueta dela, dentro do gabinete. Se não achar, deixe “Não sei”.</li></ol>`); }
function aboutDlg() { open(`<h2>Como calculamos</h2><p><b>Força das peças.</b> Usamos as tabelas de comparação do Tom's Hardware de outubro de 2026. Peças antigas foram convertidas para a mesma escala ou estimadas.</p><p><b>FPS.</b> É uma estimativa em qualidade alta, sem DLSS, FSR ou geração de quadros. O valor real muda com o cenário, a versão do jogo e os ajustes. Em jogos de campanha, a meta para em 90 fps.</p><p><b>Preços.</b> São referências vistas em lojas brasileiras até ${PRICE_DATE}, guardadas no site. O preço de agora está no botão do Google.</p><p><b>Internet.</b> O texto e a foto de cada peça vêm da Wikipédia na hora em que você abre. O Google abre em outra aba, com a busca pronta.</p>${AMAZON_TAG ? `<p><b>Links da Amazon.</b> Como participante do Programa de Associados da Amazon, somos remunerados pelas compras qualificadas. A comissão não muda a ordem nem a escolha das peças.</p>` : ''}<p><b>Seus dados.</b> O setup fica guardado no seu navegador e vai no link que você decidir compartilhar. O nome da peça pode ir para a Wikipédia, que traz a foto e o texto, e para o Google ou a Amazon quando você clica nos botões deles.${GOATCOUNTER ? ' Contamos visitas e cliques com o GoatCounter, sem cookies. Ele não recebe o seu setup.' : ''}</p><p class="fine">Nomes de produtos e jogos pertencem aos seus donos. Este site não tem ligação com eles. Pino, Ohm e Fita são personagens originais da ${MARCA}.</p>`); }
function duelDlg() {
  const a = calc({}).pc, b = resolve(S.rival.setup), pa = power(a), pb = power(b), row = (t, x, y, f = v => v.toLocaleString('pt-BR')) => `<tr><td class="${x > y ? 'w' : ''}">${x == null ? '?' : f(x)}</td><th scope="row">${t}</th><td class="${y > x ? 'w' : ''}">${y == null ? '?' : f(y)}</td></tr>`;
  const t = !pa || !pb ? 'Falta uma peça na base para decidir' : pa.n === pb.n ? 'Empate. Alguém vai ter que fazer upgrade' : pa.n > pb.n ? 'O seu PC ganhou' : 'O PC do desafio ganhou';
  open(`<h2>${t}</h2><table class="duel"><thead><tr><th>Você</th><td></td><th>Desafio</th></tr></thead><tbody>${row('Intensidade', pa?.n, pb?.n)}${row('Placa de vídeo', a.gpu.score, b.gpu.score)}${row('Processador', a.cpu.score, b.cpu.score)}${row('Memória', a.ram.gb, b.ram.gb, v => v + ' GB')}${row('Monitor', a.monitor.hz, b.monitor.hz, v => v + ' Hz')}</tbody></table><div class="row"><button class="btn" data-a="share">Mandar a revanche</button></div>`);
}

// ---------- compartilhar ----------
async function card() {
  const c = calc({}), pw = power(c.pc), W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const k = cv.getContext('2d'), F = 'Archivo, Arial, sans-serif'; const wide = '"wdth" 118';
  const T = (s, x, y, size, w = 500, col = '#111317', max = 0, al = 'left') => { k.textAlign = al; k.fillStyle = col; do { k.font = `${w} ${size}px ${F}`; try { k.fontStretch = w >= 700 ? 'expanded' : 'normal'; } catch { /* ok */ } size -= 2; } while (max && k.measureText(s).width > max && size > 16); k.fillText(s, x, y); return k.measureText(s).width; };
  k.fillStyle = '#f2f4f7'; k.fillRect(0, 0, W, H); stage.build(c.pc, screenText(c.pc), false); const ph = stage.photo(W, 760); stage.build(calc().pc, screenText(calc().pc), false); if (ph) k.drawImage(ph, 0, 330);
  const g = k.createLinearGradient(0, 330, 0, 430); g.addColorStop(0, '#f2f4f7'); g.addColorStop(1, '#f2f4f700'); k.fillStyle = g; k.fillRect(0, 330, W, 100);
  T(SITE, 64, 92, 34, 800); T(`por ${MARCA}`, W - 64, 92, 28, 500, '#5b6472', 0, 'right');
  T('Meu PC é um', 64, 190, 40, 500, '#5b6472'); T(pw ? pw.name : 'mistério', 64, 290, 104, 800, '#111317', 720); if (pw) { T(String(pw.n), W - 64, 290, 170, 800, '#2459ff', 0, 'right'); T('intensidade, de 13', W - 64, 336, 26, 500, '#5b6472', 0, 'right'); }
  k.fillStyle = '#fff'; k.fillRect(0, 1080, W, 270); k.fillStyle = '#111317'; k.fillRect(64, 1080, 90, 6);
  T(c.pc.gpu.name, 64, 1146, 40, 700, '#111317', 460); T(c.pc.cpu.name, 64, 1194, 32, 500, '#5b6472', 460); const pc100 = !c.pc.gpu.unknown && Math.round(GPUS.filter(x => x.score < c.pc.gpu.score).length / GPUS.length * 100); if (pc100) T(`placa mais forte que ${pc100}% das da nossa base`, 64, 1230, 22, 500, '#5b6472', 480);
  const gm = GAMES.filter(x => S.goal.games.includes(x.id)).slice(0, 3); gm.forEach((x, i) => { const f = fps(x, c.pc, S.goal); if (f) { T(x.name, 590, 1140 + i * 46, 28, 500, '#111317', 300); T(`${f.v} fps`, W - 64, 1140 + i * 46, 30, 700, '#111317', 0, 'right'); } });
  const nm = { cpu: 'o processador', gpu: 'a placa de vídeo', ram: 'a memória', board: 'a placa-mãe', ssd: 'o disco', psu: 'a fonte', cooler: 'a refrigeração', monitor: 'o monitor' }[c.limiter];
  T(nm ? `Quem segura o meu é ${nm}. E o seu?` : 'Nada segura o meu. E o seu?', 64, 1290, 36, 700, '#2459ff', W - 128); if (location.protocol === 'https:') T(location.host + location.pathname.replace(/\/(index\.html)?$/, ''), 64, 1328, 24, 500, '#5b6472', W - 128); return cv;
}
async function shareDlg() {
  const pw = power(calc({}).pc); if (body.classList.contains('exploded')) A.explode(null, $('[data-a=explode]')); open(`<div id="cardbox"></div><div><h2>Compartilhar o meu PC</h2><p>Quem abrir o link vê o seu PC e pode desafiar com o próprio.</p><div class="row"><button class="btn" data-a="doShare">Compartilhar</button><button class="btn ghost" data-a="copyLink">Copiar o link</button><a class="btn ghost" id="dl" download="meu-pc-caffe-lab.png">Baixar a imagem</a></div><p class="fine" id="smsg" role="status"></p></div>`, 'share');
  await new Promise(r => setTimeout(r, 900)); const cv = await card(); S.blob = await new Promise(r => cv.toBlob(r, 'image/png')); if (S.cardUrl) URL.revokeObjectURL(S.cardUrl); S.cardUrl = URL.createObjectURL(S.blob); const b = $('#cardbox'); if (b) { b.innerHTML = `<img src="${S.cardUrl}" alt="Cartão com o seu PC${pw ? `, ${pw.name}, intensidade ${pw.n}` : ''}">`; $('#dl').href = S.cardUrl; }
}
const shared = () => evento('compartilhar', 'Compartilhou o PC');
async function doShare() {
  const pw = power(calc({}).pc), text = `Meu PC é um ${pw ? `${pw.name}, intensidade ${pw.n}` : 'mistério'}. E o seu?`, url = shareUrl(), file = S.blob && new File([S.blob], 'meu-pc-caffe-lab.png', { type: 'image/png' });
  try { if (file && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], text: `${text} ${url}` }); return shared(); } if (navigator.share) { await navigator.share({ title: SITE, text, url }); return shared(); } } catch (e) { if (e.name === 'AbortError') return; }
  if (await copy(`${text} ${url}`, 'Texto e link copiados. Agora é só colar na conversa.')) shared();
}
async function copy(t, ok) { const m = $('#smsg') || $('#live'); try { await navigator.clipboard.writeText(t); m.textContent = ok; return true; } catch { prompt2(t); return false; } }
function prompt2(t) { const m = $('#smsg'); if (m) m.innerHTML = `Copie daqui: <input readonly value="${esc(t)}" onfocus="this.select()">`; }

// ---------- ações ----------
const A = {
  home(e) { e.preventDefault(); go('intro'); }, start() { formTab = 0; S.visiting = false; if (S.example) { S.setup = { ...EMPTY }; S.goal = { games: [], works: [], res: '1080p', hz: 60 }; S.example = false; } go('form'); }, edit() { formTab = 0; go('form'); }, next, analyze, detect, paste, how: howDlg, about: aboutDlg, back() { go('lab'); }, close() { dlg.close(); }, plan: planDlg, cup: cupDlg, duel: duelDlg, share: shareDlg, doShare,
  example() { S.setup = { ...EXAMPLE }; S.goal = structuredClone(EXGOAL); S.plan = {}; S.example = true; S.visiting = false; scan(); },
  resume() { const p = store.get('pc'); if (!p?.setup?.cpu) return A.start(); S.setup = { ...EMPTY, ...p.setup }; S.goal = { games: [], works: [], res: '1080p', hz: 60, ...p.goal }; S.plan = {}; scan(); },
  seeRival() { S.setup = { ...S.rival.setup }; S.goal = structuredClone(S.rival.goal); if (!S.goal.games.length && !S.goal.works.length) S.goal.games = ['cs2']; S.plan = {}; S.example = true; S.visiting = true; scan(); },
  explode(e, b) { const v = !body.classList.contains('exploded'); body.classList.toggle('exploded', v); stage.explode(v); b.setAttribute('aria-pressed', String(v)); b.textContent = v ? 'Montar de volta' : 'Desmontar'; },
  async copyLink() { if (await copy(shareUrl(), 'Link copiado.')) shared(); },
  copyPlan(e, b) { const l = planItems(S.plan).map(o => `${PART_INFO[o.part].name}: ${o.name}${o.note ? ` (${o.note})` : ''}${o.cost ? ` (cerca de ${brl(o.cost)})` : ''}`).join('\n'); navigator.clipboard?.writeText(`Meu plano de upgrade\n${l}\n${shareUrl()}`).then(() => { b.textContent = 'Lista copiada'; }, () => { b.textContent = 'O navegador bloqueou a cópia'; }); },
};
document.addEventListener('click', e => {
  const gm = e.target.closest('[data-game]'); if (gm) { S.shown = gm.dataset.game; const pc = calc().pc; stage.build(pc, screenText(pc), false); $$('[data-game]').forEach(b => b.classList.toggle('on', b === gm)); return; }
  const t = e.target.closest('[data-a],[data-part],[data-opt],[data-tab],[data-rm]'); if (!t) return;
  if (t.dataset.a) A[t.dataset.a]?.(e, t); else if (t.dataset.part) openPart(t.dataset.part); else if (t.dataset.opt) pickOpt(+t.dataset.opt); else if (t.dataset.rm) { delete S.plan[t.dataset.rm]; tidyPlan(S.setup, S.plan); S.step === 'part' ? partView() : lab(); top(); planDlg(); } else if (t.dataset.tab) { if (t.dataset.tab === '1') next(); else { formTab = 0; form(); } }
});
/** clique num botão da Amazon: um evento geral e um da peça. O auxclick pega o botão do meio do mouse */
for (const t of ['click', 'auxclick']) document.addEventListener(t, e => {
  const a = e.target.closest?.('[data-amz]'); if (!a || e.button > 1) return;
  evento('amazon', 'Clicou na Amazon'); evento('amazon-' + a.dataset.amz, `Amazon: ${PART_INFO[a.dataset.amz].name}`);
});
addEventListener('keydown', e => { if (dlg.open || e.target.matches('input,textarea,select')) return; if (S.step === 'part') { const i = PARTS.indexOf(S.part); if (e.key === 'Escape') go('lab'); if (e.key === 'ArrowRight') openPart(PARTS[(i + 1) % PARTS.length]); if (e.key === 'ArrowLeft') openPart(PARTS.at(i - 1)); } });
ui.addEventListener('submit', e => e.preventDefault());
ui.addEventListener('pointerover', e => { const c = e.target.closest('.card'); if (c && stage.state) stage.state.hover = c.dataset.part; }); ui.addEventListener('pointerout', e => { if (e.target.closest('.card') && stage.state) stage.state.hover = null; });

(async () => {
  try { await Promise.race([Promise.all([document.fonts.load('800 40px Archivo'), document.fonts.load('500 40px Archivo')]), new Promise(r => setTimeout(r, 1500))]); } catch { /* segue com a fonte do sistema */ }
  boot3d(); const m = location.hash.match(/^#pc=([\w-]+)/); if (m) { S.rival = unpack(m[1]); if (S.rival) S.rivalHash = m[1]; } visita(); if (S.rival) evento('desafio', 'Abriu um desafio'); try { history.replaceState({ step: 'intro' }, '', home()); } catch { /* idem */ }
  go('intro', false); setTimeout(() => S.step === 'intro' && innerWidth >= 900 && talk('pino'), 1400);
})();
