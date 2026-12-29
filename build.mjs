import { build } from 'esbuild'; import { cpSync, mkdirSync } from 'node:fs';
mkdirSync('assets', { recursive: true });
await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, target: 'es2022', outfile: 'assets/app.js', legalComments: 'linked' });
cpSync('src/style.css', 'assets/style.css'); cpSync('node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2', 'assets/archivo.woff2');
