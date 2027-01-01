#!/usr/bin/env node
/*
 * Diagnostic, not a bench. Wraps the live aiTradeIdeas and counts, over six-handed games:
 *   - turns where a TRUE mutual swap position exists (p holds a deed that completes a rival's
 *     colour, and that rival holds a deed that completes p's colour)
 *   - of those, how many the generator converted into an offer naming the rival's completer
 * It also prints the generator's own early-return counters when GAME_OVERRIDE points at an
 * instrumented copy of the game. Answers "is the population the constraint, or the policy?"
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const HARNESS = path.join(ROOT, 'tools', 'harness.js');

const WRAPPER = [
';(function(){',
'  globalThis.HC_DIAG = { turns: 0, mutualTurns: 0, mutualPairs: 0, mutualEmitted: 0, swapIdeas: 0, anyIdeas: 0 };',
'  var orig = aiTradeIdeas;',
'  globalThis.aiTradeIdeas = function(p){',
'    var ideas = orig(p);',
'    var D = globalThis.HC_DIAG;',
'    D.turns++;',
'    D.anyIdeas += ideas.length;',
'    D.swapIdeas += ideas.filter(function(d){ return d.arms !== undefined; }).length;',
'    var chips = ownedBy(p).filter(function(i){ return tradeableDeed(i); });',
'    var mutual = [];',
'    alive().forEach(function(o){',
'      if(o.id === p.id) return;',
'      var chip = chips.filter(function(i){ return wouldComplete(o, i); })[0];',
'      var need = ownedBy(o).filter(function(j){ return wouldComplete(p, j); })[0];',
'      if(chip !== undefined && need !== undefined) mutual.push({ o: o.id, chip: chip, need: need });',
'    });',
'    if(!mutual.length) return ideas;',
'    D.mutualTurns++;',
'    D.mutualPairs += mutual.length;',
'    var emitted = ideas.some(function(d){',
'      return mutual.some(function(m){ return d.partner === m.o && d.get.indexOf(m.need) >= 0; });',
'    });',
'    if(emitted) D.mutualEmitted++;',
'    return ideas;',
'  };',
'})();'
].join('\n');

const DIAG_TEST = [
'async function diagTest(seats, games) {',
'  const keys = h.PERSONA_ORDER.slice(0, seats);',
'  const realRandom = Math.random;',
'  try {',
'    for (let g = 0; g < games; g++) {',
'      globalThis.HC_GATES = null;',
'      globalThis.HC_VALS = null;',
'      globalThis.HC_BAL = null;',
'      globalThis.HC_DIAG = { turns: 0, mutualTurns: 0, mutualPairs: 0, mutualEmitted: 0, swapIdeas: 0, anyIdeas: 0 };',
'      let x = ((g + 11 + Number(process.env.SEED || 0) * 7919) * 2654435761) >>> 0;',
'      Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296;',
'      h.startGame(keys.map(() => ({ name: "", human: false })));',
'      await new Promise(r => realSetTimeout(r, 25));',
'      h.getState().roundLimit = 45;',
'      const s = await pump("diag#" + g, 300000, null);',
'      const D = globalThis.HC_DIAG;',
'      console.log("DIAG_GATES " + JSON.stringify(globalThis.HC_GATES || {}));',
'      console.log("DIAG_VALS " + JSON.stringify((globalThis.HC_VALS || []).slice(0, 6)));',
'      console.log("DIAG_BAL " + JSON.stringify(globalThis.HC_BAL || {}));',
'      console.log("DIAG_GAME " + JSON.stringify({',
'        game: g, ok: !!s, rounds: s ? s.round : 0, trades: s ? h.trades() : 0,',
'        turns: D.turns, mutualTurns: D.mutualTurns, mutualPairs: D.mutualPairs,',
'        mutualEmitted: D.mutualEmitted, swapIdeas: D.swapIdeas, anyIdeas: D.anyIdeas',
'      }));',
'    }',
'  } finally { Math.random = realRandom; }',
'  return null;',
'}'
].join('\n');

let src = fs.readFileSync(HARNESS, 'utf8');
const gameLine = "const GAME = path.join(__dirname, '..', 'index.html');";
if (src.indexOf(gameLine) < 0) throw new Error('harness.js no longer locates the game the expected way');
src = src.split(gameLine).join(
  'const GAME = ' + JSON.stringify(process.env.GAME_OVERRIDE || path.join(ROOT, 'index.html')) + ';');

const runLine = "vm.runInThisContext(script + epilogue, { filename: 'harbor-city-game.js' });";
if (src.indexOf(runLine) < 0) throw new Error('harness.js no longer builds the game the expected way');
src = src.split(runLine).join(
  "vm.runInThisContext(script + epilogue + '\\n' + globalThis.__WRAPPER, { filename: 'harbor-city-game.js' });");
src = 'globalThis.__WRAPPER = ' + JSON.stringify(WRAPPER) + ';\n' + src;

const anchor = "  if (mode === 'all' || mode === 'human') {";
if (src.indexOf(anchor) < 0) throw new Error('harness.js no longer has the human suite anchor');
src = src.split(anchor).join(
  "  if (mode === 'diag') { await diagTest(Number(process.env.SEATS || 6), Number(process.env.GAMES || 6)); }\n" + anchor);
src += '\n' + DIAG_TEST + '\n';

const tmp = path.join(os.tmpdir(), 'hc-diag-' + process.pid + '.js');
fs.writeFileSync(tmp, src);
try {
  const out = execFileSync(process.execPath, ['--max-old-space-size=2048', tmp, 'diag'],
    { env: Object.assign({}, process.env, { SEATS: process.env.SEATS || '6', GAMES: process.env.GAMES || '6' }),
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 1 << 26 });
  process.stdout.write(out);
} finally {
  try { fs.unlinkSync(tmp); } catch (e) {}
}
