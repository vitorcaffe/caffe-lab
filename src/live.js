// Busca ao vivo, feita pelo navegador de quem visita. Usa a Wikipédia porque é aberta e não pede chave secreta.
import { AMAZON_TAG } from './config.js';
const mem = new Map();
const api = (lang, q) => {
  const c = new AbortController(), t = setTimeout(() => c.abort(), 9000);
  return fetch(`https://${lang}.wikipedia.org/w/api.php?${new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', origin: '*', redirects: '1', prop: 'extracts|pageimages|info|langlinks', exintro: '1', explaintext: '1', piprop: 'thumbnail|name', pithumbsize: '640', inprop: 'url', lllang: 'pt', ...q })}`, { signal: c.signal })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).finally(() => clearTimeout(t));
};
const clean = p => p && !p.missing && (p.extract || '').trim().length > 60 ? p : null;
const cut = t => { t = t.replace(/\s+/g, ' ').replace(/\s*\((?:[^()]*?(?:ouvir|listen|pronounced)[^()]*)\)/gi, '').trim(); if (t.length <= 420) return t; const i = t.lastIndexOf('. ', 420); return i > 120 ? t.slice(0, i + 1) : t.slice(0, 400).replace(/\s\S*$/, '') + '…'; };
/** title: artigo certo quando a peça é conhecida. query: texto livre quando não é. */
export function lookup(title, query) {
  const key = title || '?' + query; if (mem.has(key)) return mem.get(key);
  const job = (async () => {
    let en = null;
    if (title) en = clean((await api('en', { titles: title })).query?.pages?.[0]);
    else { const r = await api('en', { generator: 'search', gsrsearch: query, gsrlimit: '1', exlimit: '1' }); en = clean(r.query?.pages?.[0]); }
    if (!en) return null;
    const ptTitle = en.langlinks?.[0]?.title; let pt = null;
    if (ptTitle) pt = await api('pt', { titles: ptTitle }).then(r => clean(r.query?.pages?.[0])).catch(() => null);
    const p = pt || en, img = en.thumbnail ? en : pt?.thumbnail ? pt : null, lang = img === en ? 'en' : 'pt';
    return { title: p.title, text: cut(p.extract), lang: pt ? 'pt' : 'en', url: p.fullurl, img: img?.thumbnail?.source, imgPage: img?.pageimage ? `https://${lang}.wikipedia.org/wiki/File:${encodeURIComponent(img.pageimage)}` : null };
  })();
  mem.set(key, job); job.catch(() => mem.delete(key)); return job;
}
export const gShop = q => `https://www.google.com/search?${new URLSearchParams({ tbm: 'shop', hl: 'pt-BR', gl: 'br', q })}`;
export const gWeb = q => `https://www.google.com/search?${new URLSearchParams({ hl: 'pt-BR', gl: 'br', q })}`;
const AMZ = { gpu: 'placa de vídeo ', cpu: 'processador ', ram: 'memória ' };
/** Busca da peça na Amazon com o código de associado. Sem código, devolve '' e o botão não aparece. */
export const amazon = (part, q, tag = AMAZON_TAG) => tag ? `https://www.amazon.com.br/s?${new URLSearchParams({ k: (AMZ[part] || '') + q.replace(/\s*\([^)]*\)/g, ''), tag })}` : '';
