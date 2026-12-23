import { build } from 'esbuild';
const entries = [
  ['src/grid.ts', 'scripts/.grid.mjs'],
  ['src/level.ts', 'scripts/.level.mjs'],
  ['src/palette.ts', 'scripts/.palette.mjs'],
  ['src/entities.ts', 'scripts/.entities.mjs'],
  ['src/render.ts', 'scripts/.render.mjs'],
  ['src/characters.ts', 'scripts/.characters.mjs'],
  ['src/anim.ts', 'scripts/.anim.mjs'],
  ['src/vfx.ts', 'scripts/.vfx.mjs'],
];
for (const [entryPoints, outfile] of entries) {
  await build({ entryPoints: [entryPoints], bundle: true, format: 'esm', platform: 'node', outfile, logLevel: 'silent' });
}
