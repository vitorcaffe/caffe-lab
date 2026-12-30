import { GPUS, CPUS, SOCKETS, RAM_KITS, STORAGE, PSUS, COOLERS, MONITORS, GAMES, WORKS, RES, SERIE_WIKI } from './data.js';

export const norm = s => (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
const cache = new Map();
const keyed = list => { if (!cache.has(list)) cache.set(list, list.map(p => [aliasKey(p.name), p]).sort((a, b) => b[0].length - a[0].length)); return cache.get(list); };
// chave curta: a parte do nome que identifica o modelo ("Ryzen 5 5600X" -> "5600x")
function aliasKey(name) {
  let n = name.replace(/\(.*\)/, '').replace(/^Ryzen \d /, '').replace(/^Core (i\d-|Ultra \d )/, '').replace(/^Xeon /, '');
  return norm(n);
}
const tokenBefore = /[a-z0-9]$/;
/** Acha o modelo mais específico citado num texto livre. */
export function findPart(list, text) {
  if (!text) return null;
  const exact = list.find(p => norm(p.name) === norm(text));
  if (exact) return exact;
  const isGpu = list === GPUS;
  const raw = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const hay = raw.replace(/[^a-z0-9]+/g, ' ');
  let best = null, bestScore = 0;
  const saysIntel = /\bi[3579]\b|\bcore\b|intel|xeon|ultra/.test(hay), saysAmd = /ryzen|\br[3579] ?\d{4}|\bamd\b|athlon/.test(hay);
  for (const [key, p] of keyed(list)) {
    if (!isGpu && ((saysIntel && !saysAmd && p.brand === 'AMD') || (saysAmd && !saysIntel && p.brand === 'Intel'))) continue;
    if (p.igpu && !/vega \d|780m|760m|uhd|intel(?: r)? hd|integrad/.test(hay)) continue;
    const rx = keyRegex(p, isGpu);
    const m = rx && hay.match(rx);
    if (m && key.length > bestScore) { best = p; bestScore = key.length; }
  }
  // "RTX 5060 Ti" sem dizer a memória: fica com a versão de menos memória, para não prometer demais
  if (!best && isGpu) for (const p of list.filter(p => / \dGB$| \d\dGB$/.test(p.name)).sort((a, b) => a.vram - b.vram)) {
    if (keyRegex({ name: p.name.replace(/ \d+GB$/, '') }, true).test(hay)) return p;
  }
  return best;
}
const rxCache = new Map();
function keyRegex(p, isGpu) {
  if (rxCache.has(p)) return rxCache.get(p);
  let rx;
  if (isGpu) {
    if (p.igpu) rx = /780M|760M|Vega/.test(p.name) ? new RegExp(p.name.match(/780M|760M|Vega \d+/)[0].toLowerCase().replace(' ', ' ?') + '\\b') : /UHD/.test(p.name) ? /uhd|intel(?: r)? hd/ : /integrad/;
    else {
      const parts = p.name.toLowerCase().split(' ');
      const mem = /gb$/.test(parts.at(-1)) ? parts.pop() : null;
      const [fam, ...rest] = parts;
      // sufixos (ti, super, xt...) não citados pela chave não podem aparecer logo depois
      const body = rest.join(' ?');
      // número de 3 dígitos sozinho pode ser a potência da fonte ("650W"): exige a família ou o começo do texto
      const pre = /^\d{4}$/.test(rest[0]) ? `\\b(?:${fam} ?)?` : /^\d{3}$/.test(rest[0]) ? `(?:\\b(?:${fam}|geforce|radeon|placa|video) ?|^ ?)` : `\\b${fam} ?`;
      rx = new RegExp(`${pre}${body}(?! ?(?:ti|super|xtx|xt|gre|s)\\b)${mem ? `(?:.*?\\b${mem.replace('gb', ' ?gb')}\\b)` : ''}(?![0-9])`);
    }
  } else {
    let n = p.name.toLowerCase();
    if (/^core ultra/.test(n)) { const [, fam, num, plus] = n.match(/ultra (\d) (\d+k?)( plus)?/); rx = new RegExp(`\\b(?:ultra ?${fam} ?)?${num}f?${plus ? '(?: plus)?' : '(?! plus)'}\\b`); if (num === '225') rx = /\bultra ?5 ?225f?\b|\b225f?\b/; }
    else if (/^core i/.test(n)) { const num = n.match(/-(\d+k?)/)[1]; rx = new RegExp(`\\b${num}(?:${num.endsWith('k') ? '[fs]' : '[fts]'})?\\b`); }
    else if (/^xeon/.test(n)) rx = new RegExp('\\b' + n.replace('xeon e5-', '').replace(' ', ' ?') + '\\b');
    else if (/^fx/.test(n)) rx = new RegExp(n.replace('-', ' ?') + '\\b');
    else rx = new RegExp('\\b' + n.split(' ').at(-1) + '\\b');
  }
  rxCache.set(p, rx);
  return rx;
}

/** Lê um texto colado (anúncio, lista de loja) e devolve o que reconheceu. */
export function parsePaste(text) {
  const t = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const out = {};
  // tira antes o que parece placa de vídeo e não é: "R7 5700X" e "i5-7600" (processador), "HD 7200rpm" (disco)
  const noCpu = text.replace(/\b(?:ryzen ?[3579]|r[3579])[ -]?\d{4}\w*|\bi[3579][ -]?\d{4,5}\w*|\b\d{4,5} ?rpm\b/gi, ' ');
  const gpu = noCpu.split(/\n|,|;|\+/).filter(l => /rtx|gtx|\brx ?\d|radeon|geforce|\barc\b|\bgt ?\d|\br[79] ?\d{3}|\bhd ?7\d{3}/i.test(l)).map(l => findPart(GPUS, l)).find(Boolean);
  if (gpu) out.gpu = gpu.name;
  const cpuLine = text.split(/\n|,|;|\+/).find(l => /ryzen|core|\bi[3579]\b|\br[3579][ -]?\d{4}|xeon|athlon|pentium|\bfx\b/i.test(l) && findPart(CPUS, l));
  const cpu = cpuLine && findPart(CPUS, cpuLine);
  if (cpu) out.cpu = cpu.name;
  const type = t.match(/ddr ?([345])/); if (type) out.ramType = 'DDR' + type[1];
  // memória: "2x8gb", "16gb ddr4", "ram 16gb"
  const kit = t.match(/(\d) ?x ?(\d{1,2}) ?gb/);
  const ram = t.match(/(\d{1,3}) ?gb(?: de)?(?: memoria)?(?: ram)? ?(?:ddr|ram|\()/) || t.match(/(?:ram|memoria)[^\n\d]{0,20}(\d{1,3}) ?gb/);
  if (kit) out.ram = kit[1] * kit[2]; else if (ram) out.ram = +ram[1];
  const st = t.split(/\n|,|;|\+/).find(l => /ssd|nvme|m\.2|\bhd\b|hdd/.test(l));
  if (st) {
    out.ssdKind = /nvme|m\.2/.test(st) ? 'nvme' : /ssd/.test(st) ? 'sata' : 'hdd';
    const g = st.match(/(\d+(?:[.,]\d+)?) ?(tb|gb)/); if (g) out.ssdGb = nearest([240, 480, 1000, 2000, 4000], parseFloat(g[1].replace(',', '.')) * (g[2] === 'tb' ? 1000 : 1));
  }
  const psu = t.match(/(?:fonte|psu)[^\n]*?(\d{3,4}) ?w\b/) || t.match(/\b([3-9]\d0|1[0-6]00) ?w\b/); if (psu) out.psu = +psu[1];
  const hz = t.match(/(\d{2,3}) ?hz/); if (hz && +hz[1] <= 540) out.hz = nearest([60, 75, 144, 180, 240, 360], +hz[1]);
  if (/2160p|\b4k\b|uhd 3840/.test(t)) out.res = '4K'; else if (/1440p|quad ?hd|qhd|2560/.test(t)) out.res = '1440p'; else if (/1080p|full ?hd|1920/.test(t)) out.res = '1080p';
  if (/water ?cooler|\baio\b/.test(t)) out.cooler = /360/.test(t) ? 'aio360' : 'aio240'; else if (/air ?cooler|torre/.test(t)) out.cooler = 'air';
  return out;
}
const nearest = (arr, v) => arr.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));

/** Tipo de memória do PC: o que a pessoa marcou, se o processador aceitar. */
export function ramFor(setup) {
  const ok = SOCKETS[findPart(CPUS, setup.cpu)?.socket]?.ram;
  return !ok ? setup.ramType || 'DDR4' : ok.includes(setup.ramType) ? setup.ramType : ok[0];
}
/** Tira do plano o que deixou de servir: placa-mãe que já vem com o processador e memória de outro tipo. */
export function tidyPlan(setup, plan) {
  if (plan.cpu && !plan.cpu.same) delete plan.board;
  const ram = resolve(setup, { cpu: plan.cpu }).ram;
  if (plan.ram && (plan.ram.type !== ram.type || plan.ram.gb <= ram.gb)) delete plan.ram;
  return plan;
}
/** Itens do plano com o preço certo: se a memória foi escolhida à parte, ela sai do pacote do processador. */
export const planItems = plan => Object.entries(plan).map(([part, o]) => {
  const dup = part === 'cpu' && o.kit && plan.ram, cost = dup ? o.cost - (o.kit.price || 0) : o.cost;
  return { part, name: o.name, cost, note: part === 'cpu' && !o.same ? `troca junto: ${o.board.toLowerCase()}${o.kit && !dup ? ` e ${o.kit.name}` : ''}` : '' };
});

/** Junta o setup digitado com os dados da base e com as peças do plano. */
export function resolve(setup, plan = {}) {
  let cpu = findPart(CPUS, setup.cpu) || { name: setup.cpu || 'Não informado', unknown: true, score: null, mt: null, socket: null, w: 100 };
  let gpu = findPart(GPUS, setup.gpu) || { name: setup.gpu || 'Não informada', unknown: true, score: null, vram: null, w: 180 };
  const sock = SOCKETS[cpu.socket];
  const pc = {
    cpu, gpu,
    ram: { gb: +setup.ram || 8, type: ramFor(setup) },
    ssd: { kind: setup.ssdKind || 'sata', gb: +setup.ssdGb || 480 },
    psu: { w: +setup.psu || 0 },
    cooler: COOLERS.find(c => c.id === setup.cooler) || COOLERS[0],
    monitor: { res: setup.res || '1080p', hz: +setup.hz || 60 },
    board: { name: setup.board || '', socket: cpu.socket },
  };
  // o processador vem primeiro: ele decide a placa-mãe e o tipo de memória das outras trocas
  for (const k of ['cpu', ...Object.keys(plan).filter(k => k !== 'cpu')]) plan[k]?.apply(pc);
  return pc;
}

export function goalNeeds(goal) {
  const games = GAMES.filter(g => goal.games.includes(g.id)), works = WORKS.filter(w => goal.works.includes(w.id));
  const f = RES[goal.res].f, n = { gpu: 0.8, cpu: 20, mt: 8, ram: 16, vram: 0, gb: 240 };
  for (const g of games) {
    const t = target(g, goal);
    n.gpu = Math.max(n.gpu, t / (g.k * f)); n.cpu = Math.max(n.cpu, (t / g.cpu) * 100);
    n.ram = Math.max(n.ram, g.ram); n.vram = Math.max(n.vram, g.vram + (goal.res === '4K' ? 4 : goal.res === '1440p' && g.vram >= 8 ? 2 : 0));
  }
  for (const w of works) { n.gpu = Math.max(n.gpu, w.gpu); n.mt = Math.max(n.mt, w.mt); n.ram = Math.max(n.ram, w.ram); n.vram = Math.max(n.vram, w.vram); }
  const total = 120 + games.reduce((s, g) => s + g.gb, 0) + (works.length ? Math.max(...works.map(w => w.gb)) : 0);
  n.gb = Math.max(n.gb, total);
  if (games.some(g => g.ram >= 16) && works.some(w => w.id !== 'office')) n.ram = Math.max(n.ram, 32);
  return n;
}
export const target = (g, goal) => Math.min(goal.hz, g.cap || 999, g.type === 'hist' ? 90 : 999);

/** fps estimado: o menor entre o teto da placa de vídeo e o do processador. */
export function fps(game, pc, goal) {
  if (pc.gpu.score == null || pc.cpu.score == null) return null;
  let g = game.k * pc.gpu.score * RES[goal.res].f, c = (game.cpu * pc.cpu.score) / 100;
  const lowV = !pc.gpu.igpu && pc.gpu.vram < game.vram; if (lowV) g *= 0.8;
  const lowR = pc.ram.gb < game.ram; if (lowR) { g *= 0.85; c *= 0.75; }
  let v = Math.min(g, c); const by = lowR ? 'ram' : c < g ? 'cpu' : 'gpu';
  if (game.cap) v = Math.min(v, game.cap);
  return { v: Math.max(1, Math.round(v < 100 ? v : v / 5) * (v < 100 ? 1 : 5)), by, lowV, lowR };
}

export const psuRaw = pc => (pc.gpu.w + pc.cpu.w + 90) * 1.35;
export const psuNeed = pc => { const w = psuRaw(pc); return PSUS.find(p => p.w >= w)?.w || 1200; };

/** Situação de cada peça: ok | watch (dá para melhorar) | swap (está limitando) | unknown */
export function verdicts(pc, goal) {
  const n = goalNeeds(goal), v = {};
  const works = WORKS.filter(w => goal.works.includes(w.id)), games = goal.games.length;
  // quanto da meta cada jogo alcança; o pior manda. A placa sem memória de vídeo suficiente perde força aqui também
  const list = GAMES.filter(g => goal.games.includes(g.id)), hits = list.map(g => { const f = fps(g, pc, goal); return f && f.v / target(g, goal); }).filter(x => x != null);
  const reach = hits.length ? Math.min(...hits) : null;
  const short4 = !pc.gpu.igpu && pc.gpu.score != null ? list.filter(g => pc.gpu.vram < g.vram).map(g => (g.k * pc.gpu.score * RES[goal.res].f * 0.8) / target(g, goal)) : [];
  const lvl = (r, a = 0.98, b = 0.72) => (r >= a ? 'ok' : r >= b ? 'watch' : 'swap');
  const rank = { ok: 0, watch: 1, swap: 2 }, worst = (...l) => l.sort((a, b) => rank[b] - rank[a])[0];
  if (pc.cpu.unknown) v.cpu = { s: 'unknown', t: 'Ainda não temos este modelo na base.' };
  else {
    const r = Math.min(pc.cpu.score / n.cpu, pc.cpu.mt / n.mt), s = lvl(r);
    v.cpu = { s, r, t: s === 'ok' ? 'Dá conta do que você quer fazer.' : pc.cpu.mt / n.mt < pc.cpu.score / n.cpu ? (works.length ? 'Falta força para o trabalho que você escolheu.' : 'Tem poucos núcleos para os jogos e programas de hoje.') : 'Segura o fps antes da placa de vídeo chegar ao limite.' };
  }
  if (pc.gpu.unknown) v.gpu = { s: 'unknown', t: 'Ainda não temos este modelo na base.' };
  else {
    const r = Math.min(pc.gpu.score / n.gpu, ...short4); let s = lvl(r); const low = n.vram > 0 && pc.gpu.vram < n.vram && !(pc.gpu.igpu && s === 'ok');
    if (low) s = worst(s, 'watch');
    v.gpu = { s, r, t: s === 'ok' ? (r >= 1.2 ? 'Alcança a sua meta com folga.' : 'Alcança a sua meta.') : r < 0.98 ? `Entrega cerca de ${Math.round(Math.min(r, 0.97) * 100)}% da força que a sua meta pede.` : `A força basta. O ideal seriam ${n.vram} GB de memória.` };
  }
  v.ram = { s: pc.ram.gb >= n.ram ? 'ok' : pc.ram.gb >= n.ram / 2 && pc.ram.gb >= 16 ? 'watch' : 'swap', t: pc.ram.gb >= n.ram ? 'Quantidade certa para a sua meta.' : `Para a sua meta, o ideal são ${n.ram} GB.` };
  const slow = pc.ssd.kind === 'hdd', small = pc.ssd.gb < n.gb * 0.9;
  v.ssd = { s: slow ? 'swap' : small ? 'watch' : 'ok', t: slow ? 'HD é a peça que mais deixa o PC lento no dia a dia.' : small ? `Tudo o que você escolheu ocupa perto de ${fmtGb(n.gb)}.` : 'Rápido e com espaço para a sua meta.' };
  const need = psuNeed(pc);
  v.psu = !pc.psu.w ? { s: 'unknown', t: `Falta a potência. Este PC pede ${need} W.` } : { s: pc.psu.w >= psuRaw(pc) ? 'ok' : pc.psu.w >= psuRaw(pc) * 0.8 ? 'watch' : 'swap', t: pc.psu.w >= psuRaw(pc) ? 'Potência com folga segura.' : `Para este PC, o recomendado são ${need} W.` };
  const heat = pc.cpu.w, cw = pc.cooler.w;
  v.cooler = pc.cpu.unknown ? { s: 'unknown', t: 'Depende do processador, que não reconhecemos.' } : { s: cw >= heat ? 'ok' : cw >= heat * 0.7 ? 'watch' : 'swap', t: cw >= heat ? 'Segura o calor do processador.' : `O processador chega a ${heat} W, e este cooler segura menos.` };
  const mr = Object.keys(RES), under = mr.indexOf(pc.monitor.res) < mr.indexOf(goal.res);
  v.monitor = { s: under || (games && pc.monitor.hz < goal.hz * 0.7) ? 'swap' : games && pc.monitor.hz < goal.hz * 0.95 ? 'watch' : 'ok', t: under ? `Sua meta é ${RES[goal.res].name}, e ele mostra menos que isso.` : games && pc.monitor.hz < goal.hz * 0.95 ? `Mostra até ${pc.monitor.hz} quadros por segundo. Sua meta é ${goal.hz}.` : 'Mostra tudo o que a sua meta pede.' };
  const dead = pc.cpu.socket && !['AM5', 'AM4', 'LGA1700', 'LGA1851'].includes(pc.cpu.socket);
  v.board = !pc.cpu.socket ? { s: 'unknown', t: 'Precisamos do processador para saber o soquete.' } : dead ? { s: v.cpu.s === 'ok' ? 'watch' : 'swap', t: 'Soquete já encerrado. Troca junto com o processador.' } : { s: 'ok', t: 'Ainda existem processadores novos à venda para ela.' };
  // peça que mais limita agora, para destacar
  const order = ['ram', 'gpu', 'cpu', 'ssd', 'psu', 'monitor', 'cooler', 'board'];
  const weak = ['ram', 'gpu', 'cpu'].some(k => v[k].s === 'swap' || v[k].s === 'watch' && v[k].r < 0.9);
  // placa-mãe antiga só entra com o processador novo, então quem aparece é o processador
  const lim = order.filter(k => v[k].s === 'swap' && k !== 'board' && !(k === 'monitor' && weak)).sort((a, b) => (v[a].r ?? 0.6) - (v[b].r ?? 0.6))[0] || order.filter(k => v[k].s === 'watch').sort((a, b) => (v[a].r ?? 0.97) - (v[b].r ?? 0.97))[0] || (v.monitor.s === 'swap' ? 'monitor' : null);
  return { v, needs: n, limiter: lim, reach };
}
export const short = s => (s || '').replace(/ \(.*/, '');
export const fmtGb = g => (g >= 1000 ? `${(g / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} TB` : `${Math.round(g / 10) * 10} GB`);

const cheap = l => l.slice().sort((a, b) => (a.cost ?? 1e9) - (b.cost ?? 1e9))[0];
const TAGS = ['Econômica', 'Recomendada', 'Com folga'];
const pickThree = (cands, eco, rec, top) => {
  const out = [], used = new Set();
  [eco, rec, top].forEach((test, i) => {
    let o = cheap(cands.filter(c => !used.has(c.name) && test(c)));
    if (o) { used.add(o.name); out.push({ ...o, tag: TAGS[i] }); }
  });
  // tira opção que custa quase o mesmo (ou mais) e rende menos que outra
  const q = o => o.score ?? o.sat ?? 0;
  return out.filter(o => !out.some(x => x !== o && q(x) > q(o) && x.cost <= o.cost * 1.08));
};

/** Opções de troca para uma peça. Cada opção sabe se aplicar no PC. */
export function options(part, pc, goal) {
  const n = goalNeeds(goal);
  if (part === 'gpu') {
    const cur = pc.gpu.score ?? 0, best = Math.max(...GPUS.filter(g => g.price).map(g => g.score));
    const need = Math.min(Math.max(n.gpu, 1), best);
    const c = GPUS.filter(g => g.price && g.score > Math.max(cur * 1.15, 6)).map(g => ({
      name: g.name, cost: g.price, score: g.score, vram: g.vram, query: g.name,
      notes: [`${g.vram} GB de memória de vídeo`, cur > 0 ? `${gain(g.score, cur)} que a sua` : null, `gasta até ${g.w} W`],
      apply: p => { p.gpu = g; } }));
    let r = pickThree(c, o => o.score >= Math.min(need * 0.78, best) && o.vram >= Math.min(n.vram, 8), o => o.score >= need && o.vram >= n.vram, o => o.score >= Math.min(need * 1.3, best) && o.vram >= Math.min(n.vram + 4, 16));
    if (!r.some(o => o.tag === TAGS[1])) { const b = c.slice().sort((a, b) => b.score - a.score)[0]; if (b && !r.some(o => o.name === b.name)) r.push({ ...b, tag: 'A mais forte à venda' }); }
    return orderTags(r);
  }
  if (part === 'cpu') {
    const cur = pc.cpu.score ?? 0, curMt = pc.cpu.mt ?? 0;
    const sat = c => Math.min(c.score / n.cpu, c.mt / n.mt), now = Math.min(cur / n.cpu, curMt / n.mt);
    const c = CPUS.filter(x => x.price && sat(x) > now * 1.1 && x.score >= cur * 0.98).map(x => {
      const same = x.socket === pc.cpu.socket, S = SOCKETS[x.socket], ramOk = S.ram.includes(pc.ram.type) && !(x.socket === 'LGA1700' && pc.ram.type === 'DDR4');
      if (!same && S.price == null) return null;
      const kit = !same && !ramOk ? RAM_KITS.find(k => k.type === S.ram[0] && k.gb >= Math.min(Math.max(pc.ram.gb, 16), 64)) : null;
      const extra = same ? 0 : S.price + (kit?.price || 0);
      return { name: x.name, cost: x.price + extra, partCost: x.price, sat: sat(x), same, kit, board: S.board, query: x.name,
        notes: [same ? 'encaixa na sua placa-mãe' : `troca junto: ${S.board.toLowerCase()}${kit ? ` e ${kit.name}` : ''}`, cur > 0 ? `${gain(x.score, cur)} em jogos` : null, curMt > 0 ? `${gain(x.mt, curMt)} em trabalho pesado` : null],
        apply: p => { p.cpu = x; if (!same) { p.board = { name: S.board, socket: x.socket, fresh: true }; if (kit) p.ram = { gb: kit.gb, type: kit.type, fresh: true }; } else p.board = { ...p.board, socket: x.socket }; } };
    }).filter(Boolean);
    const max = Math.max(0, ...c.map(o => o.sat)), need = Math.min(1, max);
    return orderTags(pickThree(c, o => o.sat >= need * 0.8, o => o.sat >= need, o => o.sat >= Math.min(1.25, max)));
  }
  if (part === 'ram') {
    const c = RAM_KITS.filter(k => k.type === pc.ram.type && k.gb > pc.ram.gb);
    return c.slice(0, 3).map(k => ({ name: k.name, cost: k.price, type: k.type, gb: k.gb, query: k.name, tag: k.gb >= n.ram && !c.some(o => o.gb >= n.ram && o.gb < k.gb) ? TAGS[1] : k.gb < n.ram ? TAGS[0] : TAGS[2],
      notes: [pc.ram.fresh ? `no lugar dos ${pc.ram.gb} GB que viriam com o processador` : `substitui os ${pc.ram.gb} GB de hoje`, 'mesmo tipo que a sua placa-mãe usa'], apply: p => { if (p.ram.type === k.type) p.ram = { gb: Math.max(k.gb, p.ram.gb), type: k.type }; } }));
  }
  if (part === 'ssd') {
    const old = !['AM5', 'AM4', 'LGA1700', 'LGA1851', 'LGA1200', 'LGA2011-3'].includes(pc.cpu.socket) && !/1151/.test(pc.cpu.socket || '1151');
    const better = s => (pc.ssd.kind === 'hdd' ? s.gb >= 480 : s.gb > pc.ssd.gb || (pc.ssd.kind === 'sata' && s.kind === 'nvme' && s.gb >= pc.ssd.gb));
    const c = STORAGE.filter(s => better(s) && !(old && s.kind === 'nvme')).map(s => ({ name: s.name, cost: s.price, gb: s.gb, fast: s.fast, query: s.name,
      notes: [s.kind === 'nvme' ? 'usa o encaixe M.2' : 'usa o encaixe SATA, comum em qualquer PC'], apply: p => { p.ssd = { kind: s.kind, gb: s.gb }; } }));
    const mx = Math.max(0, ...c.map(o => o.gb)), g = Math.min(n.gb * 0.9, mx);
    return orderTags(pickThree(c, () => true, o => o.gb >= g, o => o.gb >= g && (o.fast || o.gb > g)));
  }
  if (part === 'psu') {
    const need = psuNeed(pc), c = PSUS.filter(p => p.w > pc.psu.w && p.w >= need).slice(0, 2);
    return c.map((p, i) => ({ name: p.name, cost: p.price, query: p.name, tag: i ? TAGS[2] : TAGS[1], notes: [i ? 'deixa espaço para uma placa mais forte no futuro' : 'cobre este PC com folga de segurança'], apply: x => { x.psu = { w: p.w }; } })).slice(0, 3);
  }
  if (part === 'cooler') {
    const c = COOLERS.filter(k => k.w > pc.cooler.w && k.w >= Math.min(pc.cpu.w, 300)).slice(0, 3);
    return c.map((k, i) => ({ name: k.name, cost: null, query: `${k.name} ${short(pc.cpu.socket) || ''}`.trim(), tag: i ? TAGS[2] : TAGS[1], notes: [`segura até cerca de ${k.w} W`, pc.cpu.socket ? `confira o suporte a ${short(pc.cpu.socket)}` : null], apply: x => { x.cooler = k; } }));
  }
  if (part === 'monitor') {
    const c = MONITORS.filter(m => (m.res === goal.res && m.hz > (m.res === pc.monitor.res ? pc.monitor.hz : 0)));
    return c.map((m, i) => ({ name: m.name, cost: m.price, query: m.name, tag: m.hz >= goal.hz * 0.95 && !c.slice(0, i).some(o => o.hz >= goal.hz * 0.95) ? TAGS[1] : m.hz < goal.hz ? TAGS[0] : TAGS[2], notes: [`${RES[m.res].name}, até ${m.hz} quadros por segundo`], apply: x => { x.monitor = { res: m.res, hz: m.hz }; } }));
  }
  if (part === 'board') {
    const S = SOCKETS[pc.cpu.socket], live = ['AM4', 'AM5', 'LGA1700', 'LGA1851'].includes(pc.cpu.socket);
    // sem trocar o processador, só faz sentido uma placa do mesmo soquete
    if (!live || pc.board.fresh) return [];
    return [{ name: `${S.board} (${pc.cpu.socket}, ${pc.ram.type})`, cost: pc.cpu.socket === 'LGA1700' && pc.ram.type === 'DDR4' ? null : S.price, query: `${S.board} ${pc.ram.type}`, tag: 'Só se faltar encaixe', notes: ['aproveita o seu processador e a sua memória'], apply: p => { p.board = { name: S.board, socket: pc.cpu.socket }; } }];
  }
  return [];
}
const orderTags = l => l.sort((a, b) => (a.cost ?? 1e9) - (b.cost ?? 1e9));
const gain = (a, b) => { const r = a / b; return r >= 2 ? `${r.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}x mais forte` : r >= 1.01 ? `${Math.round((r - 1) * 100)}% mais forte` : 'mesma força'; };

export function wikiTitle(part, pc) {
  if (part === 'gpu') return SERIE_WIKI[pc.gpu.serie] || null;
  if (part === 'cpu') { const n = pc.cpu.name;
    if (pc.cpu.unknown) return null;
    if (/Ryzen/.test(n)) { const s = +n.match(/\d{4}/)[0]; return s >= 9000 ? 'Zen 5' : s >= 7000 ? 'Zen 4' : /G|5\d{3}|4\d{3}/.test(n) && s >= 5000 ? 'Zen 3' : s >= 3000 && !/3[24]00G/.test(n) ? 'Zen 2' : s >= 2000 ? 'Zen+' : 'Zen (first generation)'; }
    if (/Ultra/.test(n)) return 'Arrow Lake (microprocessor)';
    const m = n.match(/i\d-(\d+)/); if (m) { const g = m[1].length === 5 ? +m[1].slice(0, 2) : +m[1][0]; return { 14: 'Raptor Lake', 13: 'Raptor Lake', 12: 'Alder Lake', 11: 'Rocket Lake', 10: 'Comet Lake', 9: 'Coffee Lake', 8: 'Coffee Lake', 7: 'Kaby Lake', 6: 'Skylake (microarchitecture)', 4: 'Haswell (microarchitecture)', 3: 'Ivy Bridge (microarchitecture)', 2: 'Sandy Bridge' }[g]; }
    return /Pentium/.test(n) ? 'Pentium' : /Xeon/.test(n) ? 'Xeon' : /Athlon/.test(n) ? 'Athlon' : 'AMD FX'; }
  if (part === 'ram') return `${pc.ram.type} SDRAM`;
  if (part === 'ssd') return pc.ssd.kind === 'nvme' ? 'NVM Express' : pc.ssd.kind === 'hdd' ? 'Hard disk drive' : 'Solid-state drive';
  if (part === 'psu') return 'Power supply unit (computer)';
  if (part === 'cooler') return 'Computer cooling';
  if (part === 'monitor') return 'Refresh rate';
  if (part === 'board') return SOCKETS[pc.cpu.socket]?.wiki || 'Motherboard';
}
