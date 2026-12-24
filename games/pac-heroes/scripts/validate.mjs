import { build } from 'esbuild';
await build({ entryPoints:['src/grid.ts'], bundle:true, format:'esm', outfile:'scripts/.grid.mjs', platform:'node', logLevel:'silent' });
const { Grid } = await import('./.grid.mjs');
const g = new Grid();
console.log('grid', g.info());
const problems = g.validate();
console.log(problems.length ? problems.slice(0,20) : 'MAZE OK');
process.exit(problems.length ? 1 : 0);
