#!/usr/bin/env node
/*
 * A/B bench for Harbor City's AI. Freezes one brain from git, seats it against the working tree's brain,
 * alternates seats, and reports net worth plus mean finishing rank with a matched mirror control.
 *
 * STATUS: NOT VALIDATED. As committed, the per-seat dispatch does not take effect: a --control run (every seat
 * on the frozen brain) and a mixed run print identical figures, so it is seating one brain everywhere and only
 * splitting the accounting. Until that is fixed, no ratio from this tool is evidence. The all-old and all-new
 * runs it produces are still readable as table statistics (trades, sets, bankruptcies, rounds).
 *
 *   node tools/probe.js --ref HEAD~1 --games 24          # old brain = the commit before this work
 *   node tools/probe.js --ref 0817422 --games 24 --control   # all-old seats: the seat-bias baseline
 *
 * Why the mirror matters: seats carry different personas, so a raw "new vs old" split measures the persona
 * pair as much as the brain. Run --control with the same --games/--ref, then read the ratio as
 * (new/old) / (control new/old). A sound instrument reads ~1.00 on the control.
 *
 * Only the valuation and trading decisions are swapped per seat: propValue, aiTradeIdeas, aiFindTrade,
 * aiTryTrade. Everything else (buying, building, auctions, jail) stays the working tree's code for both
 * sides, so this bench answers "is the trade brain better", not "is the whole file better".
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync, execSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const GAME = path.join(ROOT, 'index.html');
const HARNESS = path.join(__dirname, 'harness.js');

const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = argv.indexOf('--' + name);
  return i < 0 ? fallback : argv[i + 1];
};
const REF = arg('ref', 'HEAD');
const GAMES = Number(arg('games', 24));
const SEATS = Number(arg('seats', 4));
const CONTROL = argv.includes('--control');
const SEED = Number(arg('seed', 0));

const FUNCS = {
  propValue: 'OLD_propValue',
  bundleValue: 'OLD_bundleValue',
  spareDeeds: 'OLD_spareDeeds',
  aiTradeIdeas: 'OLD_aiTradeIdeas',
  aiFindTrade: 'OLD_aiFindTrade',
  aiTryTrade: 'OLD_aiTryTrade'
};

function grab(script, name) {
  let start = script.indexOf('function ' + name + '(');
  if (start < 0) throw new Error('missing function ' + name + ' in ' + REF);
  if (script.slice(Math.max(0, start - 6), start) === 'async ') start -= 6;
  let i = script.indexOf('{', start);
  let depth = 0;
  for (; i < script.length; i++) {
    if (script[i] === '{') depth++;
    else if (script[i] === '}') { depth--; if (!depth) break; }
  }
  return script.slice(start, i + 1);
}

function brainSource() {
  const rel = path.relative(execSync('git rev-parse --show-toplevel').toString().trim(), GAME);
  const blob = execSync('git show ' + REF + ':' + rel.split(path.sep).join('/'), { maxBuffer: 1 << 28 }).toString();
  const script = blob.match(/<script>([\s\S]*)<\/script>/)[1];
  const out = ['const OLD = (function(){'];
  ['spareDeeds', 'bundleValue', 'propValue', 'aiTradeIdeas', 'aiFindTrade', 'aiTryTrade'].forEach(name => {
    let body = grab(script, name);
    for (const [from, to] of Object.entries(FUNCS)) {
      body = body.split('function ' + from + '(').join('function ' + to + '(');
      body = body.split(new RegExp('\\b' + from + '\\(', 'g')).join(to + '(');
    }
    out.push(body, '');
  });
  out.push('return {' + Object.keys(FUNCS).map(k => k + ': OLD_' + k).join(', ') + '};');
  out.push('})();');
  out.push('globalThis.OLD = OLD;');
  return out.join('\n');
}

const DISPATCH = [
';globalThis.__fixedSeats = (process.env.PROBE_OLD || "").split(",").filter(Boolean).reduce(function(a, k){ a[Number(k)] = true; return a; }, {});',
'globalThis.__probeSeats = {};',
'["propValue", "aiTradeIdeas", "aiFindTrade", "aiTryTrade"].forEach(function(name){',
'  const cur = globalThis[name];',
'  const old = globalThis.OLD[name];',
'  globalThis[name] = function(p){',
'    if(p && (globalThis.__fixedSeats[p.id] || globalThis.__probeSeats[p.id])) return old.apply(null, arguments);',
'    return cur.apply(null, arguments);',
'  };',
'});'
].join('\n');

const PROBE_TEST = [
'async function probeTest(seats, games) {',
'  const keys = h.PERSONA_ORDER.slice(0, seats);',
'  const realRandom = Math.random;',
'  let nwTotal = 0, owTotal = 0, nWins = 0, oWins = 0, trades = 0, sets = 0, rounds = 0, out = 0;',
'  let nRank = 0, oRank = 0, counted = 0;',
'  try {',
'    for (let g = 0; g < games; g++) {',
'      const flip = g % 2 === 1;',
'      const half = seats / 2;',
'      globalThis.__probeSeats = {};',
'      for (let i = 0; i < seats; i++) {',
'        const isNew = flip ? i >= half : i < half;',
'        if (!isNew) globalThis.__probeSeats[i] = true;',
'      }',
'      let x = ((g + 11 + Number(process.env.SEED || 0) * 7919) * 2654435761) >>> 0;',
'      Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296;',
'      h.startGame(keys.map(() => ({ name: "", human: false })));',
'      await new Promise(r => realSetTimeout(r, 25));',
'      const live0 = h.getState();',
'      live0.roundLimit = 45;',
'      const t0 = h.trades();',
'      let gameSets = 0;',
'      const s = await pump("probe" + seats + "#" + g, 300000, live => {',
'        let full = 0;',
'        live.players.forEach(pl => {',
'          const cnt = {};',
'          live.owner.forEach((o, i) => {',
'            const grp = h.TILES[i].g;',
'            if (grp && o === pl.id) cnt[grp] = (cnt[grp] || 0) + 1;',
'          });',
'          Object.keys(cnt).forEach(grp => {',
'            if (cnt[grp] === h.TILES.filter(t => t.g === grp).length) full++;',
'          });',
'        });',
'        if (full > gameSets) gameSets = full;',
'      });',
'      if (!s) return null;',
'      trades += h.trades() - t0;',
'      sets += gameSets;',
'      rounds += s.round;',
'      out += s.players.filter(p => p.bankrupt).length;',
'      let nw = 0, ow = 0, nb = 0, ob = 0;',
'      s.players.forEach((p, i) => {',
'        const w = h.netWorth(p);',
'        if (globalThis.__probeSeats[i]) { ow += w; ob = Math.max(ob, w); }',
'        else { nw += w; nb = Math.max(nb, w); }',
'      });',
'      s.players.map((p, i) => ({ i: i, w: h.netWorth(p) })).sort((a, b) => b.w - a.w)',
'        .forEach((r, k) => { if (globalThis.__probeSeats[r.i]) oRank += k + 1; else nRank += k + 1; });',
'      counted += s.players.length;',
'      nwTotal += nw; owTotal += ow;',
'      if (nb > ob) nWins++; else if (ob > nb) oWins++;',
'    }',
'  } finally { Math.random = realRandom; }',
'  const halves = counted / 2;',
'  console.log("PROBE seats=" + seats + " games=" + games +',
'    " newWorth=" + Math.round(nwTotal) + " oldWorth=" + Math.round(owTotal) +',
'    " ratio=" + (owTotal ? (nwTotal / owTotal).toFixed(3) : "n/a") +',
'    " newRank=" + (nRank / halves).toFixed(2) + " oldRank=" + (oRank / halves).toFixed(2) +',
'    " newBestWins=" + nWins + " oldBestWins=" + oWins +',
'    " tradesPerGame=" + (trades / games).toFixed(1) +',
'    " setsPerGame=" + (sets / games).toFixed(1) +',
'    " rounds=" + (rounds / games).toFixed(1) +',
'    " bankruptcies=" + out);',
'  return null;',
'}'
].join('\n');

let src = fs.readFileSync(HARNESS, 'utf8');

const gameLine = "const GAME = path.join(__dirname, '..', 'index.html');";
if (src.indexOf(gameLine) < 0) throw new Error('harness.js no longer locates the game the expected way');
src = src.split(gameLine).join('const GAME = ' + JSON.stringify(GAME) + ';');

const runLine = "vm.runInThisContext(script + epilogue, { filename: 'harbor-city-game.js' });";
if (src.indexOf(runLine) < 0) throw new Error('harness.js no longer builds the game the expected way');
src = src.split(runLine).join(
  "vm.runInThisContext(script + epilogue + globalThis.__BRAIN + '\\n' + globalThis.__DISPATCH, " +
  "{ filename: 'harbor-city-game.js' });");

const modeLine = "const mode = process.argv[2] || 'all';";
if (src.indexOf(modeLine) < 0) throw new Error('harness.js no longer dispatches modes the expected way');
src = src.split(modeLine).join(
  'globalThis.__BRAIN = ' + JSON.stringify(brainSource()) + ';\n' +
  'globalThis.__DISPATCH = ' + JSON.stringify(DISPATCH) + ';\n' + modeLine);

const anchor = "  if (mode === 'all' || mode === 'human') {";
if (src.indexOf(anchor) < 0) throw new Error('harness.js no longer has the human suite anchor');
src = src.split(anchor).join(
  "  if (mode === 'probe') { await probeTest(Number(process.env.SEATS || 4), Number(process.env.GAMES || 24)); }\n" + anchor);

src += '\n' + PROBE_TEST + '\n';

const tmp = path.join(os.tmpdir(), 'hc-probe-' + process.pid + '.js');
fs.writeFileSync(tmp, src);

try {
  const env = Object.assign({}, process.env, {
    SEATS: String(SEATS),
    GAMES: String(GAMES),
    SEED: String(SEED),
    PROBE_OLD: CONTROL ? Array.from({ length: SEATS }, (_, i) => i).join(',') : ''
  });
  const out = execFileSync(process.execPath, ['--max-old-space-size=2048', tmp, 'probe'],
    { env: env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  process.stdout.write(out.split('\n').filter(l => /^PROBE|^FAILURES|ALL SIMULATIONS/.test(l)).join('\n') + '\n');
} finally {
  try { fs.unlinkSync(tmp); } catch (e) {}
}
