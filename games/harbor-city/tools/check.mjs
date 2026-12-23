#!/usr/bin/env node
// Static checks for games/harbor-city/index.html.
// The game is one self-contained file, so these checks defend the properties that
// make that possible: single style/script block, no network calls, no external assets,
// valid JS, and a version that agrees with the changelog.

import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const GAME = join(root, 'index.html');
const CHANGELOG = join(root, 'CHANGELOG.md');
const MAX_BYTES = 400 * 1024;

const failures = [];
const notes = [];
const fail = (msg) => failures.push(msg);
const ok = (msg) => notes.push(msg);

const html = readFileSync(GAME, 'utf8');

// 1. One style, one script — the whole game lives in these two blocks.
const styles = html.match(/<style>/g) || [];
const scripts = html.match(/<script/g) || [];
if (styles.length !== 1) fail(`expected exactly 1 <style> block, found ${styles.length}`);
if (scripts.length !== 1) fail(`expected exactly 1 <script> block, found ${scripts.length}`);
ok(`${styles.length} style block, ${scripts.length} script block`);

const styleBlock = (html.match(/<style>([\s\S]*?)<\/style>/) || [, ''])[1];
const scriptBlock = (html.match(/<script>([\s\S]*?)<\/script>/) || [, ''])[1];
if (!scriptBlock.trim()) fail('the script block is empty');

// 2. The script has to parse.
const dir = mkdtempSync(join(tmpdir(), 'hc-check-'));
const jsFile = join(dir, 'game.js');
writeFileSync(jsFile, scriptBlock);
try {
  execFileSync(process.execPath, ['--check', jsFile], { stdio: 'pipe' });
  ok('script parses (node --check)');
} catch (err) {
  fail('script does not parse:\n' + String(err.stderr || err.message).trim());
}

// 3. Stylesheet braces balance — a cheap guard against a dropped closing brace.
const open = (styleBlock.match(/{/g) || []).length;
const close = (styleBlock.match(/}/g) || []).length;
if (open !== close) fail(`stylesheet braces do not balance (${open} open, ${close} close)`);
else ok(`stylesheet braces balance (${open} rules)`);

// 4. One rule per class. Two top-level rules sharing a bare class selector have equal specificity,
// so the later one wins outright and every property the first declared that the second does not
// redeclare leaks through. That is how the deed badge's `width:52px` reached the deed card's
// full-screen overlay, which never mentions `width`, and clipped the card to a 52px strip.
const withoutAtRules = (src) => {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const at = src.indexOf('@', i);
    if (at === -1) {
      out += src.slice(i);
      break;
    }
    out += src.slice(i, at);
    let depth = 0;
    let k = src.indexOf('{', at);
    if (k === -1) break;
    for (; k < src.length; k++) {
      if (src[k] === '{') depth++;
      else if (src[k] === '}' && --depth === 0) {
        k++;
        break;
      }
    }
    i = k;
  }
  return out;
};
const classRules = new Map();
for (const m of withoutAtRules(styleBlock).matchAll(/(?:^|\})\s*(\.[A-Za-z][\w-]*)\s*\{/g)) {
  classRules.set(m[1], (classRules.get(m[1]) || 0) + 1);
}
const declaredTwice = [...classRules].filter(([, n]) => n > 1).map(([sel]) => sel);
if (declaredTwice.length) {
  fail(`class declared more than once at the top of the stylesheet: ${declaredTwice.join(', ')} — merge the rules, or give one a name of its own`);
} else ok(`${classRules.size} top-level class rules, each declared once`);

// 5. Self-contained: no network, no external assets.
const external = [/<script[^>]+src=/i, /<link[^>]+href=/i, /\bsrc\s*=\s*["']https?:/i, /\bhref\s*=\s*["']https?:/i];
for (const re of external) {
  const m = html.match(re);
  if (m) fail(`external asset reference found: ${m[0]}`);
}
if (/\bfetch\s*\(/.test(scriptBlock)) fail('script calls fetch() — the game must run with no network');
if (/XMLHttpRequest/.test(scriptBlock)) fail('script uses XMLHttpRequest — the game must run with no network');
if (/\bimport\s*\(/.test(scriptBlock)) fail('script uses dynamic import() — the file must stay self-contained');
if (/https?:\/\//.test(html)) {
  const hits = (html.match(/https?:\/\/\S+/g) || []).filter((u) => !u.includes('www.w3.org'));
  if (hits.length) fail(`absolute URL(s) in the page: ${hits.slice(0, 3).join(', ')}`);
}
ok('no external assets, no network calls');

// 6. Version agreement between the page and the changelog.
const metaVersion = (html.match(/<meta\s+name="hc-version"\s+content="([^"]+)"/) || [])[1];
if (!metaVersion) fail('missing <meta name="hc-version">');
let logVersion = null;
try {
  logVersion = (readFileSync(CHANGELOG, 'utf8').match(/^##\s*\[?(\d+\.\d+\.\d+)\]?/m) || [])[1];
} catch {
  fail('CHANGELOG.md is missing');
}
if (metaVersion && logVersion && metaVersion !== logVersion) {
  fail(`version mismatch: index.html says ${metaVersion}, CHANGELOG.md says ${logVersion}`);
}
if (metaVersion && logVersion && metaVersion === logVersion) ok(`version ${metaVersion} matches the changelog`);

// 7. Mobile-critical head tags.
for (const [name, re] of [
  ['viewport', /<meta\s+name="viewport"/i],
  ['theme-color', /<meta\s+name="theme-color"/i],
  ['lang attribute', /<html[^>]+lang="/i],
]) {
  if (!re.test(html)) fail(`missing ${name}`);
}
ok('head tags present (viewport, theme-color, lang)');

// 8. Size budget, so the single file stays openable from a phone download.
const bytes = Buffer.byteLength(html, 'utf8');
if (bytes > MAX_BYTES) fail(`index.html is ${(bytes / 1024).toFixed(0)} KB, over the ${MAX_BYTES / 1024} KB budget`);
else ok(`${(bytes / 1024).toFixed(0)} KB (budget ${MAX_BYTES / 1024} KB)`);

for (const n of notes) console.log('  ok   ' + n);
if (failures.length) {
  console.error('\nFAILED');
  for (const f of failures) console.error('  x    ' + f);
  process.exit(1);
}
console.log('\nstatic checks passed');
