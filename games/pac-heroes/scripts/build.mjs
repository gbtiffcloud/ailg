import { build } from 'esbuild';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const out = 'dist';
await mkdir(out, { recursive: true });

const result = await build({
  entryPoints: ['src/main.ts'],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2019'],
  platform: 'browser',
  write: false,
  legalComments: 'none',
});

const js = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const template = await readFile('src/index.html', 'utf8');

if (!template.includes('/*__BUNDLE__*/')) throw new Error('bundle placeholder missing from index.html');

const html = template.replace('/*__BUNDLE__*/', () => js);
await writeFile(`${out}/pac-heroes.html`, html);
await writeFile('index.html', html);
const kb = (Buffer.byteLength(html) / 1024).toFixed(0);
console.log(`built ${kb} KB single-file game: dist/pac-heroes.html + index.html (self-contained, runs offline)`);
