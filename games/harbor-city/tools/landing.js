#!/usr/bin/env node
/*
 * Measures the square a turn actually ends on, in this game, and sets it beside the published distribution
 * every Monopoly probability table descends from: Truman Collins, "Probabilities in the Game of Monopoly"
 * (tkcs-collins.com), as tabulated at pleacher.com/mp/mlessons/stat/monopoly.pdf.
 *
 *   node tools/landing.js --games 24             # 6 seats, 45 rounds, one game per process
 *   node tools/landing.js --games 24 --seats 4
 *
 * Why it exists: `traffic(i)` is the input to every valuation in the game -- setPayoff, buildScore, propValue,
 * blockValue, the auction ceiling, both sides of every trade. It reads from the constant LANDING table. A wrong
 * LANDING is not a cosmetic error, it is a systematically wrong opinion about which colour is worth owning, held
 * identically by all six personas. This is the only way to know which table is right: the one in the file, or
 * the one in the literature.
 *
 * What it counts: `land(p)` is the single funnel every arrival passes through, so it wraps it. A turn is flushed
 * at `nextTurn()`, which means a Chance card that moves you records the square you end on and not the card,
 * matching Collins' "ending up on" definition. A player who ends a turn in jail without landing is not counted.
 *
 * Figures are pp against the published table with the In Jail state folded into square 10, because this board
 * has one jail square where Collins reports a visit square and a held state separately.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const HARNESS = path.join(__dirname, 'harness.js');
const GAME = path.join(__dirname, '..', 'index.html');
const SHIPPED = (() => {
  const src = fs.readFileSync(GAME, 'utf8');
  const m = src.match(/const LANDING = \[([^\]]*)\]/);
  if (!m) throw new Error('index.html no longer declares LANDING; the table this tool holds to account is gone');
  const w = m[1].split(',').map(Number);
  const sum = w.reduce((a, b) => a + b, 0);
  return w.map(v => v / sum * 100);
})();

const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = argv.indexOf('--' + name);
  return i < 0 ? fallback : argv[i + 1];
};
const GAMES = Number(arg('games', 24));
const SEATS = Number(arg('seats', 6));
const SEED = Number(arg('seed', 0));

const CANON = [3.0961, 2.1314, 1.8849, 2.1624, 2.3285, 2.9631, 2.2621, 0.8650, 2.3210, 2.3003, 2.2695,
  2.7017, 2.6040, 2.3721, 2.4649, 2.9200, 2.7924, 2.5945, 2.9356, 3.0852, 2.8836, 2.8358, 1.0480,
  2.7357, 3.1858, 3.0659, 2.7072, 2.6789, 2.8074, 2.5861, 0.0000, 2.6774, 2.6252, 2.3661, 2.5006,
  2.4326, 0.8669, 2.1864, 2.1799, 2.6260];
const IN_JAIL = 3.9499;

const NAMES = ['GO', 'Mediterranean', 'Chest', 'Baltic', 'Income Tax', 'Reading RR', 'Oriental', 'Chance',
  'Vermont', 'Connecticut', 'Jail', 'St. Charles', 'Electric', 'States', 'Virginia', 'Pennsylvania RR',
  'St. James', 'Chest', 'Tennessee', 'New York', 'Free Parking', 'Kentucky', 'Chance', 'Indiana',
  'Illinois', 'B&O RR', 'Atlantic', 'Ventnor', 'Water Works', 'Marvin Gardens', 'Go To Jail', 'Pacific',
  'North Carolina', 'Chest', 'Pennsylvania', 'Short Line', 'Chance', 'Park Place', 'Luxury Tax', 'Boardwalk'];

const INSTRUMENT = [
';globalThis.__landHist = new Array(40).fill(0);',
';globalThis.__landTurns = 0;',
';globalThis.__landRounds = 0;',
';(function(){',
'  const realLand = globalThis.land;',
'  const realNext = globalThis.nextTurn;',
'  if (typeof realLand !== "function") throw new Error("landing: land() is no longer a global; the tool cannot measure");',
'  if (typeof realNext !== "function") throw new Error("landing: nextTurn() is no longer a global; the tool cannot bound turns");',
'  let pending = null, mover = null;',
'  globalThis.land = function(p){ pending = p.pos; mover = p; return realLand.apply(null, arguments); };',
'  globalThis.nextTurn = function(){',
'    let at = pending;',
'    if (mover && mover.inJail) at = 10;',
'    if (at !== null){ globalThis.__landHist[at]++; globalThis.__landTurns++; }',
'    pending = null; mover = null;',
'    return realNext.apply(null, arguments);',
'  };',
'})();'
].join('\n');

const LANDING_TEST = [
'async function landingTest(seats, games) {',
'  const keys = h.PERSONA_ORDER.slice(0, seats);',
'  const realRandom = Math.random;',
'  try {',
'    const from = Number(process.env.PROBE_FROM || 0);',
'    for (let k = 0; k < games; k++) {',
'      const g = from + k;',
'      let x = ((g + 11 + Number(process.env.SEED || 0) * 7919) * 2654435761) >>> 0;',
'      Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296;',
'      h.startGame(keys.map(() => ({ name: "", human: false })));',
'      if (globalThis.__moneyFlows) globalThis.__moneyFlows.length = 0;',
'      await new Promise(r => realSetTimeout(r, 25));',
'      const st = h.getState();',
'      st.roundLimit = 45;',
'      const s = await pump("landing" + seats + "#" + g, 300000);',
'      if (!s) return null;',
'      globalThis.__landRounds += s.round;',
'    }',
'  } finally { Math.random = realRandom; }',
'  console.log("LAND_RAW " + JSON.stringify({',
'    seats: seats, games: games, hist: globalThis.__landHist, turns: globalThis.__landTurns,',
'    rounds: globalThis.__landRounds',
'  }));',
'  return null;',
'}'
].join('\n');

let src = fs.readFileSync(HARNESS, 'utf8');

const gameLine = "const GAME = path.join(__dirname, '..', 'index.html');";
if (src.indexOf(gameLine) < 0) throw new Error('harness.js no longer locates the game the expected way');
src = src.split(gameLine).join('const GAME = ' + JSON.stringify(path.join(__dirname, '..', 'index.html')) + ';');

const anchor = "  if (mode === 'all' || mode === 'ui') {";
if (src.indexOf(anchor) < 0) throw new Error('harness.js no longer has the ui suite anchor');
src = src.split(anchor).join(
  "  if (mode === 'landing') { await landingTest(Number(process.env.SEATS || 6), Number(process.env.GAMES || 24)); }\n" + anchor);

const runLine = "vm.runInThisContext(script + epilogue, { filename: 'harbor-city-game.js' });";
if (src.indexOf(runLine) < 0) throw new Error('harness.js no longer builds the game the expected way');
src = src.split(runLine).join(
  "vm.runInThisContext(script + epilogue + '\\n' + globalThis.__INSTRUMENT, { filename: 'harbor-city-game.js' });");
src = 'globalThis.__INSTRUMENT = ' + JSON.stringify(INSTRUMENT) + ';\n' + src + '\n' + LANDING_TEST + '\n';

const tmp = path.join(os.tmpdir(), 'hc-landing-' + process.pid + '.js');
fs.writeFileSync(tmp, src);

function batch(from) {
  const env = Object.assign({}, process.env, {
    SEATS: String(SEATS), GAMES: '1', SEED: String(SEED), PROBE_FROM: String(from)
  });
  const out = execFileSync(process.execPath, ['--max-old-space-size=2048', tmp, 'landing'],
    { env: env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 });
  const raw = out.split('\n').filter(l => /^LAND_RAW /.test(l));
  if (!raw.length) throw new Error('a batch produced no LAND_RAW line:\n' + out.slice(-2000));
  return JSON.parse(raw[0].slice('LAND_RAW '.length));
}

const total = { hist: new Array(40).fill(0), turns: 0, rounds: 0 };
try {
  for (let from = 0; from < GAMES; from++) {
    const t = batch(from);
    for (let i = 0; i < 40; i++) total.hist[i] += t.hist[i];
    total.turns += t.turns;
    total.rounds += t.rounds;
  }
  const n = total.turns;
  const canon = CANON.slice();
  canon[10] += IN_JAIL;
  const rows = total.hist.map((v, i) => ({ i, n: NAMES[i], p: v / n * 100, c: canon[i], s: SHIPPED[i] }));
  const mean = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
  const fit = (a, b) => {
    const ma = mean(a), mb = mean(b);
    const cov = a.reduce((t, v, k) => t + (v - ma) * (b[k] - mb), 0);
    const sa = Math.sqrt(a.reduce((t, v) => t + (v - ma) ** 2, 0));
    const sb = Math.sqrt(b.reduce((t, v) => t + (v - mb) ** 2, 0));
    const mae = a.reduce((t, v, k) => t + Math.abs(v - b[k]), 0) / a.length;
    return 'mae=' + mae.toFixed(3) + 'pp corr=' + (cov / (sa * sb)).toFixed(4);
  };
  const emp = rows.map(r => r.p), can = rows.map(r => r.c), shp = rows.map(r => r.s);
  rows.forEach(r => { r.d = r.p - r.c; });
  const byDiff = rows.slice().sort((a, b) => b.d - a.d);
  const show = r => r.n + ' ' + r.p.toFixed(2) + '/' + r.c.toFixed(2);
  process.stdout.write('LANDING seats=' + SEATS + ' rounds=' + total.rounds + ' turns=' + n + ' seed=' + SEED + '\n');
  process.stdout.write('  played   vs published : ' + fit(emp, can) + '\n');
  process.stdout.write('  shipped  vs published : ' + fit(shp, can) + '\n');
  process.stdout.write('  shipped  vs played    : ' + fit(shp, emp) + '\n');
  process.stdout.write('played/published, worst deviations: ' + byDiff.slice(0, 5).map(show).join('  ') + '\n');
  process.stdout.write('                                  ' + byDiff.slice(-5).map(show).join('  ') + '\n');
  process.stdout.write('HIST ' + JSON.stringify(total.hist.map(v => Math.round(v / n * 10000))) + '\n');
} finally {
  if (!process.env.HC_KEEP) try { fs.unlinkSync(tmp); } catch (e) {}
}
