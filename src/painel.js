// Painel do dono: lê os totais do GoatCounter e mostra no visual do laboratório.
import { GOATCOUNTER } from './config.js';
import { PARTS, PART_INFO } from './data.js';
import { PAGINA, total, souEu, marcarSouEu } from './metrics.js';
import { xicara } from './xicara.js';

const $ = s => document.querySelector(s), el = $('#painel'), nf = n => n.toLocaleString('pt-BR');
const PERIODOS = [['week', '7 dias', 'Nos últimos 7 dias'], ['month', '30 dias', 'Nos últimos 30 dias'], ['', 'Tudo', 'Desde o começo']];
const exemplo = new URLSearchParams(location.search).has('exemplo');
const CEDO = 30; // com menos visitas que isso, porcentagem engana
const ETAPAS = [
  ['visitas', 'Visitas', 'Pessoas que abriram o site. Quem volta em até 8 horas conta uma vez só.', 'Para crescer aqui, poste o vídeo do PC se montando e deixe o link na bio.'],
  ['analise', 'Analisaram o PC', 'Preencheram as próprias peças até o fim. O PC de exemplo não entra.', 'Se for bem menor que as visitas, o formulário está cansando.'],
  ['amazon', 'Foram à Amazon', 'Clicaram em pelo menos um botão da Amazon. Compra e comissão só aparecem no painel de Associados.', 'Compare com as peças mais clicadas para saber sobre o que falar no próximo vídeo.'],
  ['compartilhar', 'Compartilharam', 'Enviaram ou copiaram o link do próprio PC. Baixar só a imagem não entra.', 'Um desafio no fim do vídeo, “meu PC é espresso, e o seu?”, puxa este número.'],
];
// números inventados, só para mostrar como o painel fica
const EX = { visitas: 1840, analise: 1012, amazon: 221, compartilhar: 138, desafio: 197, 'amazon-gpu': 118, 'amazon-cpu': 71, 'amazon-ssd': 44, 'amazon-ram': 39, 'amazon-monitor': 21, 'amazon-psu': 17, 'amazon-cooler': 12, 'amazon-board': 9 };
const FATOR = { week: 0.31, month: 1, '': 2.4 };
let periodo = 'month', etapa = 'amazon', D = null, vez = 0; const memo = {};

async function busca(p) {
  if (exemplo) return Object.fromEntries(Object.entries(EX).map(([k, v]) => [k, Math.round(v * FATOR[p])]));
  const nomes = ['visitas', 'analise', 'amazon', 'compartilhar', 'desafio', ...PARTS.map(x => 'amazon-' + x)];
  return Object.fromEntries(await Promise.all(nomes.map(async n => [n, await total(n === 'visitas' ? PAGINA : n, p)])));
}
async function carrega() {
  const eu = ++vez, p = periodo; D = memo[p] || null; if (D) return tela(); tela('Passando o café…');
  try { const d = await busca(p); memo[p] = d; if (eu === vez) { D = d; tela(); } }
  catch { if (eu === vez) tela('Os números não chegaram. Nas configurações do GoatCounter, confira se “Allow adding visitor counts on your website” está marcado. Bloqueador de anúncios também pode barrar.'); }
}
function manchete() {
  const v = D.visitas; if (!v) return 'Nenhuma visita ainda. A primeira xícara está esperando';
  if (v < CEDO) return `${nf(v)} ${v === 1 ? 'visita' : 'visitas'} até aqui. Ainda é cedo para tirar conclusões`;
  const c = Math.round(D.amazon / v * 100); return c ? `De cada 100 visitas, <em>${c}</em> ${c === 1 ? 'vai' : 'vão'} à Amazon` : D.amazon ? 'Menos de 1 em cada 100 visitas vai à Amazon' : 'Ninguém foi à Amazon neste período';
}
const pct = n => D.visitas >= CEDO ? `${(Math.min(1, n / D.visitas) * 100).toLocaleString('pt-BR', { maximumFractionDigits: n / D.visitas < 0.1 ? 1 : 0 })}% das visitas` : '';
function tela(msg = '') {
  const e = ETAPAS.find(x => x[0] === etapa);
  const filtro = `<fieldset class="seg"><legend class="sr">Período</legend><div>${PERIODOS.map(([v, t]) => `<label><input type="radio" name="p" value="${v}" ${v === periodo ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
  const topo = `${exemplo ? '<p class="aviso"><b>Dados de exemplo.</b> Estes números são inventados. <a href="painel.html">Ver os reais</a></p>' : ''}<div class="cab"><div><p class="quando">${PERIODOS.find(x => x[0] === periodo)[2]}</p><h1>${D ? manchete() : 'Painel de números'}</h1></div>${filtro}</div>`;
  if (!D) { el.innerHTML = `${topo}<p class="msg" role="status">${msg}</p>`; return; }
  const pecas = PARTS.map(id => [id, D['amazon-' + id]]).sort((a, b) => b[1] - a[1]), max = Math.max(1, pecas[0][1]);
  const volta = D.compartilhar >= 10 ? `Cada 10 compartilhamentos trouxeram ${nf(Math.round(D.desafio / D.compartilhar * 10))} visitas de volta.` : 'Com 10 compartilhamentos ou mais, o painel calcula quantas visitas cada um traz.';
  el.innerHTML = `${topo}
  <section aria-labelledby="t1"><h2 id="t1">Da visita ao clique</h2>
   <div class="etapas">${ETAPAS.map(([id, t]) => `<button class="etapa" data-etapa="${id}" aria-pressed="${id === etapa}">${xicara(D.visitas ? Math.min(1, D[id] / D.visitas) : 0)}<span>${t}</span><b>${nf(D[id])}</b><small>${id === 'visitas' ? '' : pct(D[id])}</small></button>`).join('')}</div>
   <div class="host"><img class="face" src="assets/pino.png" alt="" width="96" height="96"><p role="status"><b>Pino</b>${e[2]} ${e[3]}</p></div></section>
  <div class="duas"><section aria-labelledby="t2"><h2 id="t2">Visitas que clicaram, por peça</h2>
   <ul class="barras">${pecas.map(([id, n]) => `<li title="${PART_INFO[id].name}: ${nf(n)}"><span>${PART_INFO[id].name}</span><i><u style="width:${n / max * 100}%"></u></i><b>${nf(n)}</b></li>`).join('')}</ul><p class="fine">A mesma visita pode clicar em mais de uma peça.</p></section>
  <section aria-labelledby="t3"><h2 id="t3">Desafios entre amigos</h2><p class="grande"><b>${nf(D.desafio)}</b> ${D.desafio === 1 ? 'visita chegou' : 'visitas chegaram'} por um link de desafio</p><p>${volta}</p>
   <h2>Suas visitas</h2><label class="eu"><input type="checkbox" id="eu" ${souEu() ? 'checked' : ''}><span>Não contar as minhas visitas neste navegador</span></label><p class="fine">Marque também no celular.</p></section></div>
  <p class="fine rodape">Os números podem levar até 4 horas para mudar.${GOATCOUNTER ? ` <a href="https://${GOATCOUNTER}.goatcounter.com" target="_blank" rel="noopener">Países, aparelhos e origem das visitas no GoatCounter</a>` : ''}</p>`;
}
el.addEventListener('change', e => { if (e.target.name === 'p') { periodo = e.target.value; carrega(); $('[name=p]:checked').focus(); } if (e.target.id === 'eu') marcarSouEu(e.target.checked); });
el.addEventListener('click', e => { const b = e.target.closest('[data-etapa]'); if (b) { etapa = b.dataset.etapa; tela(); $(`[data-etapa=${etapa}]`).focus(); } });
if (GOATCOUNTER || exemplo) carrega();
else el.innerHTML = '<div class="cab"><h1>A máquina ainda está desligada</h1></div><p class="msg">Falta colocar o nome da conta do GoatCounter em src/config.js.</p><p><a class="btn" href="?exemplo">Ver com dados de exemplo</a></p>';
