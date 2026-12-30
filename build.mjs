import { build } from 'esbuild'; import { cpSync, mkdirSync } from 'node:fs';
mkdirSync('assets', { recursive: true });
await build({ entryPoints: { app: 'src/main.js', painel: 'src/painel.js' }, bundle: true, minify: true, target: 'es2022', outdir: 'assets', legalComments: 'linked' });
for (const f of ['style.css', 'painel.css']) cpSync('src/' + f, 'assets/' + f);
cpSync('node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2', 'assets/archivo.woff2');
