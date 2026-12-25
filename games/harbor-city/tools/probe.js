#!/usr/bin/env node
/*
 * A/B bench for Harbor City's AI. Freezes one brain from git, seats it against the working tree's brain,
 * alternates seats, and reports net worth plus mean finishing rank with a matched mirror control.
 *
 *   node tools/probe.js --ref HEAD~1 --games 24            # old brain = the commit before this work
 *   node tools/probe.js --ref 0817422 --games 24 --control # all-old seats: the seat-bias baseline
 *   node tools/probe.js --reference --paired --games 96    # our six vs the third-party reference brain
 *   node tools/probe.js --reference --paired --control --games 48 # reference vs reference: must be 1.000
 *
 * --reference swaps the frozen brain for tools/reference.js, a ported third-party Monopoly genome that drives
 * eleven hooks per seat (buy, invest, auctions, jail, both sides of a trade, liquidation). It is the only
 * yardstick here that is not an older version of this repo. --paired plays every seed twice with the seat
 * halves swapped, which is what makes that comparison honest: unpaired, the two halves play different seeds
 * and a control of identical brains reads anywhere from 0.997 to 1.243. Paired, the same control reads exactly
 * 1.000. Use it whenever --reference is on, and check the control before believing a ratio.
 *
 * Why the mirror matters: seats carry different personas, so a raw "new vs old" split measures the persona
 * pair as much as the brain. Run --control with the same --games/--ref, then read the ratio as
 * (new/old) / (control new/old). A sound instrument reads ~1.00 on the control.
 *
 * The bench now checks itself. Every dispatch it installs counts which brain answered, and the run fails
 * loudly instead of printing a plausible number when the seat split did not happen:
 *
 *   --control   every seat must answer from the frozen brain: hits=old:N/new:0, and no other mix is accepted.
 *   mixed       both brains must be answering: hits=old:N/new:M with N and M both non-zero.
 *
 * That check exists because 0.40.0 shipped a probe that printed a mixed run identical to its control to the
 * digit. The injection point for the frozen brain and the dispatch sat at `const mode = ...` near the end of
 * `tools/harness.js`, 2,300 lines AFTER the line that builds the game, so `script + epilogue` was concatenated
 * with the string "undefined" twice and every seat ran the working tree. Figures looked plausible; nothing was
 * measured. Do not move the injection back below `vm.runInThisContext`.
 *
 * Only the valuation and trading decisions are swapped per seat: propValue, aiTradeIdeas, aiFindTrade,
 * aiTryTrade, plus the helpers they call (bundleValue, spareDeeds). Everything else (buying, building,
 * auctions, jail) stays the working tree's code for both sides, so this bench answers "is the trade brain
 * better", not "is the whole file better".
 *
 * One game runs per child process. harness.js retains roughly 35 MB per finished game and a leftover turn
 * from the previous game shifts the next one's seeded stream, so batching changes the answer (2.49 at
 * --batch 8, 1.70 at --batch 1 and 2.55 at --batch 4 on the same eight seeds). --batch N still exists for a
 * quick look; its figures are not comparable with the default. HC_KEEP=1 leaves the generated harness in
 * /tmp and prints its path, for reading the code the bench actually ran.
 *
 * Reference figures, 2026-12-25, four seats, --ref 0817422 (0.39.0):
 *   mixed --games 96            ratio 1.964, best seat new in 66/96
 *   --control --games 96        ratio 0.939  <- the seat bias to divide by
 *   mixed --games 96 --seed 1   ratio 2.358, best seat new in 71/96
 *   --control --games 96 --seed 1  0.954
 * A split run against the commit it is running reads exactly its own control; that mirror is the fidelity
 * test for the extraction.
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
const REFERENCE_MODE = argv.includes('--reference');
const PAIRED = argv.includes('--paired');
const SEED = Number(arg('seed', 0));
const GAME_PATH = arg('game', GAME);

const FUNCS = {
  propValue: 'OLD_propValue',
  bundleValue: 'OLD_bundleValue',
  spareDeeds: 'OLD_spareDeeds',
  aiTradeIdeas: 'OLD_aiTradeIdeas',
  aiFindTrade: 'OLD_aiFindTrade',
  aiTryTrade: 'OLD_aiTryTrade'
};

function grab(script, name) {
  let start = script.lastIndexOf('function ' + name + '(');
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
';globalThis.__probeHits = { old: 0, new: 0 };',
'globalThis.__fixedSeats = (process.env.PROBE_OLD || "").split(",").filter(Boolean).reduce(function(a, k){ a[Number(k)] = true; return a; }, {});',
'globalThis.__probeSeats = {};',
'["propValue", "aiTradeIdeas", "aiFindTrade", "aiTryTrade"].forEach(function(name){',
'  const liveFn = globalThis[name];',
'  const oldFn = globalThis.OLD[name];',
'  if(typeof liveFn !== "function") throw new Error("probe: " + name + " is not a global function; the game no longer declares it");',
'  if(typeof oldFn !== "function") throw new Error("probe: no frozen " + name + " in " + process.env.PROBE_REF);',
'  globalThis[name] = function(p){',
'    const seat = p && typeof p.id === "number" ? p.id : -1;',
'    if(globalThis.__fixedSeats[seat] || globalThis.__probeSeats[seat]){ globalThis.__probeHits.old++; return oldFn.apply(null, arguments); }',
'    globalThis.__probeHits.new++;',
'    return liveFn.apply(null, arguments);',
'  };',
'});'
].join('\n');

const DISPATCH_REFERENCE = [
';globalThis.__probeHits = { ref: 0, new: 0 };',
'globalThis.__fixedSeats = (process.env.PROBE_OLD || "").split(",").filter(Boolean).reduce(function(a, k){ a[Number(k)] = true; return a; }, {});',
'globalThis.__probeSeats = {};',
'["aiWantsBuy", "aiInvest", "auctionValue", "aiAuctionAnswer", "aiJailChoice", "tradeAcceptable", "partnerAsk", "counterDeal", "proposerPays", "aiTradeIdeas", "raiseCash"].forEach(function(name){',
'  const liveFn = globalThis[name];',
'  const refFn = globalThis.REFERENCE && globalThis.REFERENCE[name];',
'  if(typeof liveFn !== "function") throw new Error("reference: " + name + " is no longer a global function in the game");',
'  if(typeof refFn !== "function") throw new Error("reference: reference.js does not export " + name);',
'  globalThis[name] = function(p){',
'    const seat = p && typeof p.id === "number" ? p.id : -1;',
'    if(globalThis.__fixedSeats[seat] || globalThis.__probeSeats[seat]){ globalThis.__probeHits.ref++; return refFn.apply(null, arguments); }',
'    globalThis.__probeHits.new++;',
'    return liveFn.apply(null, arguments);',
'  };',
'});'
].join('\n');

const PROBE_TEST = [
'async function probeTest(seats, games) {',
'  const keys = h.PERSONA_ORDER.slice(0, seats);',
'  const realRandom = Math.random;',
'  let nwTotal = 0, owTotal = 0, nWins = 0, oWins = 0, trades = 0, sets = 0, rounds = 0, out = 0;',
'  let nRank = 0, oRank = 0, counted = 0;',
'  const seatIsNew = i => !!globalThis.__probeSeats[i];',
'  try {',
'    const from = Number(process.env.PROBE_FROM || 0);',
'    for (let k = 0; k < games; k++) {',
'      const g = from + k;',
'      const flip = (g + Number(process.env.PROBE_FLIP || 0)) % 2 === 1;',
'      const half = seats / 2;',
'      globalThis.__probeSeats = {};',
'      for (let i = 0; i < seats; i++) {',
'        const isNew = flip ? i >= half : i < half;',
'        if (!isNew) globalThis.__probeSeats[i] = true;',
'      }',
'      let x = ((g + 11 + Number(process.env.SEED || 0) * 7919) * 2654435761) >>> 0;',
'      Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296;',
'      h.startGame(keys.map(() => ({ name: "", human: false })));',
'      if (globalThis.__moneyFlows) globalThis.__moneyFlows.length = 0;',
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
'      s.players.forEach(p => {',
'        const w = h.netWorth(p);',
'        if (seatIsNew(p.id)) { nw += w; nb = Math.max(nb, w); }',
'        else { ow += w; ob = Math.max(ob, w); }',
'      });',
'      s.players.map(p => ({ id: p.id, w: h.netWorth(p) })).sort((a, b) => b.w - a.w)',
'        .forEach((r, k) => { if (seatIsNew(r.id)) nRank += k + 1; else oRank += k + 1; });',
'      counted += s.players.length;',
'      nwTotal += nw; owTotal += ow;',
'      if (nb > ob) nWins++; else if (ob > nb) oWins++;',
'    }',
'  } finally { Math.random = realRandom; }',
'  const hits = globalThis.__probeHits;',
'  console.log("PROBE_RAW " + JSON.stringify({',
'    seats: seats, games: games, nw: nwTotal, ow: owTotal, counted: counted,',
'    nRank: nRank, oRank: oRank, nWins: nWins, oWins: oWins,',
'    trades: trades, sets: sets, rounds: rounds, out: out,',
'    oldHits: hits.old || 0, newHits: hits.new || 0, refHits: hits.ref || 0',
'  }));',
'  return null;',
'}'
].join('\n');

let src = fs.readFileSync(HARNESS, 'utf8');

const gameLine = "const GAME = path.join(__dirname, '..', 'index.html');";
if (src.indexOf(gameLine) < 0) throw new Error('harness.js no longer locates the game the expected way');
src = src.split(gameLine).join('const GAME = ' + JSON.stringify(GAME_PATH) + ';');

const runLine = "vm.runInThisContext(script + epilogue, { filename: 'harbor-city-game.js' });";
if (src.indexOf(runLine) < 0) throw new Error('harness.js no longer builds the game the expected way');
src = src.split(runLine).join(
  "vm.runInThisContext(globalThis.__BRAIN + '\\n' + script + epilogue + '\\n' + globalThis.__REFERENCE_SRC + " +
  "'\\n' + globalThis.__DISPATCH, { filename: 'harbor-city-game.js' });");

const REFERENCE_SOURCE = path.join(__dirname, 'reference.js');
if (REFERENCE_MODE && !fs.existsSync(REFERENCE_SOURCE)) throw new Error('--reference needs tools/reference.js');
src = 'globalThis.__BRAIN = ' + JSON.stringify(REFERENCE_MODE ? '' : brainSource()) + ';\n' +
  'globalThis.__REFERENCE_SRC = ' + JSON.stringify(REFERENCE_MODE ? fs.readFileSync(REFERENCE_SOURCE, 'utf8') : '') + ';\n' +
  'globalThis.__DISPATCH = ' + JSON.stringify(REFERENCE_MODE ? DISPATCH_REFERENCE : DISPATCH) + ';\n' +
  'process.env.PROBE_REF = ' + JSON.stringify(REF) + ';\n' + src;

const anchor = "  if (mode === 'all' || mode === 'human') {";
if (src.indexOf(anchor) < 0) throw new Error('harness.js no longer has the human suite anchor');
src = src.split(anchor).join(
  "  if (mode === 'probe') { await probeTest(Number(process.env.SEATS || 4), Number(process.env.GAMES || 24)); }\n" + anchor);

src += '\n' + PROBE_TEST + '\n';

const tmp = path.join(os.tmpdir(), 'hc-probe-' + process.pid + '.js');
fs.writeFileSync(tmp, src);

function verdict(t) {
  if (REFERENCE_MODE) {
    if (CONTROL && t.newHits !== 0)
      throw new Error('--control dispatched ' + t.newHits + ' calls to the working tree; every seat should be the reference');
    if (CONTROL && t.refHits === 0)
      throw new Error('--control never reached the reference brain: the dispatch is not installed');
    if (!CONTROL && (t.refHits === 0 || t.newHits === 0))
      throw new Error('mixed run answered from one brain only (reference ' + t.refHits + ', working tree ' + t.newHits +
        '): the seat split did not take effect');
    return;
  }
  if (CONTROL && t.newHits !== 0)
    throw new Error('--control dispatched ' + t.newHits + ' calls to the working tree; every seat should be frozen');
  if (CONTROL && t.oldHits === 0)
    throw new Error('--control never reached the frozen brain: the dispatch is not installed');
  if (!CONTROL && (t.oldHits === 0 || t.newHits === 0))
    throw new Error('mixed run answered from one brain only (old ' + t.oldHits + ', new ' + t.newHits +
      '): the seat split did not take effect');
}

function batch(from, count, offset) {
  const env = Object.assign({}, process.env, {
    SEATS: String(SEATS),
    GAMES: String(count),
    SEED: String(SEED),
    PROBE_REF: REF,
    PROBE_FROM: String(from),
    PROBE_FLIP: String(offset || 0),
    PROBE_OLD: CONTROL ? Array.from({ length: SEATS }, (_, i) => i).join(',') : ''
  });
  const out = execFileSync(process.execPath, ['--max-old-space-size=2048', tmp, 'probe'],
    { env: env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 });
  const raw = out.split('\n').filter(l => /^PROBE_RAW /.test(l));
  if (!raw.length) throw new Error('a batch produced no PROBE_RAW line:\n' + out.slice(-2000));
  return raw.map(l => JSON.parse(l.slice('PROBE_RAW '.length))).reduce((a, t) => {
    for (const k of Object.keys(t)) a[k] = (a[k] || 0) + t[k];
    return a;
  }, {});
}

const batchSize = Number(arg('batch', 1));
const total = { seats: SEATS, games: 0, nw: 0, ow: 0, counted: 0, nRank: 0, oRank: 0, nWins: 0, oWins: 0,
  trades: 0, sets: 0, rounds: 0, out: 0, oldHits: 0, newHits: 0, refHits: 0 };

try {
  for (let from = 0; from < GAMES; from += batchSize) {
    const count = Math.min(batchSize, GAMES - from);
    for (const offset of (PAIRED ? [0, 1] : [0])) {
      const t = batch(from, count, offset);
      verdict(t);
      for (const k of Object.keys(total)) if (k !== 'seats') total[k] += t[k];
    }
  }
  const halves = total.counted / 2;
  const mode = (REFERENCE_MODE ? ' brain=reference' : '') + (PAIRED ? ' paired=2x' : '');
  const line = 'PROBE seats=' + total.seats + ' games=' + total.games + mode +
    ' newWorth=' + Math.round(total.nw) + ' oldWorth=' + Math.round(total.ow) +
    ' ratio=' + (total.ow ? (total.nw / total.ow).toFixed(3) : 'n/a') +
    ' newRank=' + (total.nRank / halves).toFixed(2) + ' oldRank=' + (total.oRank / halves).toFixed(2) +
    ' newBestWins=' + total.nWins + ' oldBestWins=' + total.oWins +
    ' tradesPerGame=' + (total.trades / total.games).toFixed(1) +
    ' setsPerGame=' + (total.sets / total.games).toFixed(1) +
    ' rounds=' + (total.rounds / total.games).toFixed(1) +
    ' bankruptcies=' + total.out +
    ' hits=old:' + total.oldHits + ',new:' + total.newHits +
    (REFERENCE_MODE ? ',ref:' + total.refHits : '');
  process.stdout.write(line + '\n');
  if (process.env.HC_KEEP) process.stderr.write('kept ' + tmp + '\n');
} finally {
  if (!process.env.HC_KEEP) try { fs.unlinkSync(tmp); } catch (e) {}
}
