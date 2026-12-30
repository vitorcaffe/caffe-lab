// Contagem de visitas e cliques com o GoatCounter: sem cookies e sem script de fora.
// Vão para o GoatCounter: nome do evento, título da página, largura da tela, página de origem e o que vier depois do ? no endereço.
// O setup (depois do #) nunca é enviado.
import { GOATCOUNTER } from './config.js';
export const PAGINA = '/caffe-lab';
const base = GOATCOUNTER && `https://${GOATCOUNTER}.goatcounter.com/count`;
const ls = f => { try { return f(localStorage); } catch { return null; } };
/** o dono do site pode tirar as próprias visitas da conta, no painel (mesma chave que o GoatCounter usa) */
export const souEu = () => ls(l => l.getItem('skipgc')) === 't';
export const marcarSouEu = v => ls(l => v ? l.setItem('skipgc', 't') : l.removeItem('skipgc'));
const local = /^(localhost|127\.|10\.|192\.168\.|0\.0\.0\.0|\[::1\])/;

function envia(d) {
  if (!base || souEu() || self !== window.top || location.protocol !== 'https:' || local.test(location.hostname)) return;
  const u = `${base}?${new URLSearchParams({ ...d, ...(navigator.webdriver ? { b: 153 } : {}), rnd: Math.random().toString(36).slice(2, 7) })}`;
  try { if (navigator.sendBeacon?.(u)) return; } catch { /* tenta pela imagem */ }
  new Image().src = u;
}
export function visita() {
  let r = ''; try { const o = new URL(document.referrer); if (o.host !== location.host) r = o.origin + o.pathname; } catch { /* sem origem */ }
  envia({ p: PAGINA, t: document.title, s: screen.width, ...(r && { r }), ...(location.search && { q: location.search }) });
}
export const evento = (nome, titulo) => envia({ p: nome, t: titulo, e: 'true' });

/** Total já contado. inicio: 'week', 'month' ou vazio (desde o começo). O GoatCounter atualiza a cada 4 horas. */
export async function total(caminho, inicio = '') {
  const r = await fetch(`${base}er/${encodeURIComponent(caminho)}.json${inicio ? '?start=' + inicio : ''}`, { signal: AbortSignal.timeout(12000) });
  if (r.status === 404) return 0; if (!r.ok) throw new Error(r.status);
  return +String((await r.json()).count).replace(/\D/g, '') || 0;
}
