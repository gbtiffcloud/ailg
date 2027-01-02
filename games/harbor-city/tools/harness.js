const fs = require('fs');
const path = require('path');
const vm = require('vm');

const GAME = path.join(__dirname, '..', 'index.html');

const DOM = { writes: 0, classWrites: 0, htmlWrites: 0, reads: 0, flushes: 0, dirty: false };
const domWrite = kind => {
  DOM.writes++;
  DOM.dirty = true;
  if (kind === 'class') DOM.classWrites++;
  else if (kind === 'html') DOM.htmlWrites++;
};
const domRead = () => { DOM.reads++; if (DOM.dirty) { DOM.flushes++; DOM.dirty = false; } };
globalThis.__dom = {
  reset() { DOM.writes = 0; DOM.classWrites = 0; DOM.htmlWrites = 0; DOM.reads = 0; DOM.flushes = 0; DOM.dirty = false; },
  peek() { return { writes: DOM.writes, classWrites: DOM.classWrites, htmlWrites: DOM.htmlWrites, reads: DOM.reads, flushes: DOM.flushes }; }
};

function mkStyle() {
  const target = {
    setProperty() { domWrite(); },
    removeProperty() { domWrite(); }
  };
  return new Proxy(target, {
    set(t, k, v) { if (t[k] !== v) domWrite(); t[k] = v; return true; }
  });
}

function mkEl(tag) {
  const el = {
    tagName: tag || 'div',
    children: [],
    _cls: new Set(),
    style: mkStyle(),
    dataset: {},
    disabled: false,
    onclick: null,
    appendChild(c) { if (c) { c._parent = this; this.children.push(c); domWrite(); } return c; },
    append(...cs) { cs.forEach(c => { if (c) { c._parent = this; this.children.push(c); domWrite(); } }); },
    remove() {
      const p = this._parent;
      if (p && p.children) {
        const i = p.children.indexOf(this);
        if (i >= 0) p.children.splice(i, 1);
      }
      this._parent = null;
      domWrite();
    },
    addEventListener() {},
    removeEventListener() {},
    querySelector() { return mkEl('div'); },
    querySelectorAll() { return []; },
    closest() { return null; },
    animate(keyframes, options) {
      const opts = options || {};
      const a = {
        keyframes: keyframes, options: opts, cancelled: false,
        effect: { getTiming: () => ({ fill: opts.fill || 'none', duration: opts.duration || 0, delay: opts.delay || 0 }) },
        onfinish: null, oncancel: null,
        cancel() { this.cancelled = true; }, play() {}, pause() {}
      };
      (this._anims = this._anims || []).push(a);
      if (globalThis.__animLog) {
        globalThis.__animLog.push({
          el: this, keyframes: keyframes, options: opts,
          willChange: this.style ? String(this.style.willChange || '') : ''
        });
      }
      setTimeout(() => { if (a.onfinish) a.onfinish(); }, 0);
      return a;
    },
    getAnimations() { return (this._anims || []).filter(a => !a.cancelled); },
    getBoundingClientRect() { domRead(); return { left: 0, top: 0, width: 30, height: 30, right: 30, bottom: 30 }; },
    clientWidth: 34,
    clientHeight: 30,
    offsetWidth: 30,
    offsetLeft: 0,
    offsetTop: 0,
    classList: {
      _s: new Set(),
      add(...a) { a.forEach(x => { if (!this._s.has(x)) { this._s.add(x); domWrite('class'); } }); },
      remove(...a) { a.forEach(x => { if (this._s.delete(x)) domWrite('class'); }); },
      toggle(c, v) { const on = v === undefined ? !this._s.has(c) : !!v; if (on === this._s.has(c)) return; if (on) this._s.add(c); else this._s.delete(c); domWrite('class'); },
      contains(c) { return this._s.has(c); }
    }
  };
  let _html = '';
  let _text = '';
  Object.defineProperty(el, 'innerHTML', {
    get() { return _html; },
    set(v) { _html = String(v); if (_html === '') el.children.length = 0; domWrite('html'); }
  });
  Object.defineProperty(el, 'textContent', {
    get() { return _text || (_html ? _html.replace(/<[^>]*>/g, '') : ''); },
    set(v) { const next = v == null ? '' : String(v); if (next !== _text) { _text = next; domWrite(); } }
  });
  Object.defineProperty(el, 'className', {
    get() { return [...el.classList._s].join(' '); },
    set(v) { el.classList._s = new Set(String(v).split(/\s+/).filter(Boolean)); domWrite('class'); }
  });
  return el;
}

const store = new Map();
const htmlRef = { value: '' };
globalThis.__ev = { window: {}, document: {} };
const on = target => function (type, fn) {
  const box = globalThis.__ev[target];
  (box[type] = box[type] || []).push(fn);
};
const cache = new Map();
globalThis.document = {
  querySelector(sel) {
    if (sel.indexOf('hc-version') >= 0) {
      if (!cache.has(sel)) {
        const el = mkEl('meta');
        const m = String(htmlRef.value || '').match(/<meta name="hc-version" content="([^"]+)"/);
        el.content = m ? m[1] : '';
        cache.set(sel, el);
      }
      return cache.get(sel);
    }
    if (!cache.has(sel)) cache.set(sel, mkEl('div'));
    return cache.get(sel);
  },
  querySelectorAll(sel) {
    if (sel === '#dice .die') {
      if (!cache.has('__die')) {
        cache.set('__die', [mkEl('div'), mkEl('div')]);
        cache.get('__die').forEach(d => { d.innerHTML = '<i></i>'.repeat(9); for (let i = 0; i < 9; i++) d.appendChild(mkEl('i')); });
      }
      return cache.get('__die');
    }
    return [];
  },
  createElement(t) {
    if (t === 'canvas') {
      const ctx = {
        _size: 10,
        set font(v) { const m = /(\d+(?:\.\d+)?)px/.exec(String(v)); this._size = m ? Number(m[1]) : 10; },
        get font() { return this._size + 'px'; },
        measureText(txt) { const t2 = String(txt || ''); let widest = 0; t2.split('').forEach(() => {}); widest = t2.length * 0.56 * this._size; return { width: widest }; }
      };
      return { getContext: () => ctx };
    }
    return mkEl(t);
  },
  addEventListener: on('document'),
  documentElement: mkEl('html'),
  body: mkEl('body')
};
const AUTOMATION = ['setValueAtTime', 'linearRampToValueAtTime', 'exponentialRampToValueAtTime', 'setTargetAtTime'];
function FParam(v){
  this.value = v;
  this.events = [];
}
AUTOMATION.forEach(m => {
  FParam.prototype[m] = function(v, t){
    if (typeof v === 'number' && isFinite(v)) { this.events.push({ m: m, v: v, t: t }); this.value = v; }
    return this;
  };
});
FParam.prototype.setValueCurveAtTime = function(curve, t){
  let top = 0;
  if (curve && curve.length) for (let i = 0; i < curve.length; i++) if (curve[i] > top) top = curve[i];
  if (top > 0) { this.events.push({ m: 'setValueCurveAtTime', v: top, t: t }); this.value = top; }
  return this;
};
['cancelScheduledValues', 'cancelAndHoldAtTime'].forEach(m => {
  FParam.prototype[m] = function(){ return this; };
});
FParam.prototype.peak = function(){
  let top = 0;
  this.events.forEach(e => { if (e.v > top) top = e.v; });
  return top;
};
function FNode(ctx){ this.ctx = ctx; this.outs = []; }
FNode.prototype.connect = function(n){ if (n) this.outs.push(n); return n; };
FNode.prototype.disconnect = function(){ this.outs.length = 0; };
function FGain(ctx){ FNode.call(this, ctx); this.gain = new FParam(1); }
FGain.prototype = Object.create(FNode.prototype);
function FPanner(ctx){ FNode.call(this, ctx); this.pan = new FParam(0); }
FPanner.prototype = Object.create(FNode.prototype);
function FOsc(ctx){ FNode.call(this, ctx); this.type = 'sine'; this.frequency = new FParam(440); this.detune = new FParam(0); }
FOsc.prototype = Object.create(FNode.prototype);
function FSrc(ctx){ FNode.call(this, ctx); this.buffer = null; this.playbackRate = new FParam(1); }
FSrc.prototype = Object.create(FNode.prototype);
FOsc.prototype.setPeriodicWave = function(w){ this.periodicWave = w; };
[FOsc, FSrc].forEach(K => {
  K.prototype.start = function(t){
    this.ctx.starts++;
    this.ctx.voice(this, t);
  };
  K.prototype.stop = function(t){ if (this._v) this._v.stop = typeof t === 'number' ? t : this._v.stop; };
});
function FWave(ctx){ FNode.call(this, ctx); this.curve = null; this.oversample = 'none'; }
FWave.prototype = Object.create(FNode.prototype);
function FFilter(ctx){ FNode.call(this, ctx); this.type = 'lowpass'; this.frequency = new FParam(350); this.Q = new FParam(1); }
FFilter.prototype = Object.create(FNode.prototype);
function FComp(ctx){ FNode.call(this, ctx); this.threshold = new FParam(0); this.knee = new FParam(0); this.ratio = new FParam(1); this.attack = new FParam(0); this.release = new FParam(0); }
FComp.prototype = Object.create(FNode.prototype);
function FakeCtx(){
  this.sampleRate = 48000;
  this.currentTime = 0;
  this.starts = 0;
  this.state = 'running';
  this.resumes = 0;
  this.voices = [];
  this.nodes = [];
  this.waves = [];
  this.destination = new FNode(this);
  FakeCtx.inst = this;
}
FakeCtx.prototype.voice = function(node, t){
  const v = {
    kind: node instanceof FSrc ? 'noise' : 'tone',
    node: node,
    start: typeof t === 'number' ? t : 0,
    stop: null
  };
  node._v = v;
  this.voices.push(v);
  return v;
};
FakeCtx.prototype.mk = function(n){ this.nodes.push(n); return n; };
FakeCtx.prototype.createGain = function(){ return this.mk(new FGain(this)); };
FakeCtx.prototype.createOscillator = function(){ return this.mk(new FOsc(this)); };
FakeCtx.prototype.createBufferSource = function(){ return this.mk(new FSrc(this)); };
FakeCtx.prototype.createBiquadFilter = function(){ return this.mk(new FFilter(this)); };
FakeCtx.prototype.createDynamicsCompressor = function(){ return this.mk(new FComp(this)); };
FakeCtx.prototype.createBuffer = function(ch, len){ return { getChannelData: () => new Float32Array(len) }; };
FakeCtx.prototype.createStereoPanner = function(){ return this.mk(new FPanner(this)); };
FakeCtx.prototype.createDelay = function(){ const n = new FNode(this); n.delayTime = new FParam(0); return this.mk(n); };
FakeCtx.prototype.createWaveShaper = function(){ return this.mk(new FWave(this)); };
FakeCtx.prototype.createPeriodicWave = function(real, imag){
  const wave = { real: real, imag: imag, duty: 0 };
  if (imag && imag.length > 1) {
    const ratio = Math.max(-1, Math.min(1, imag[1] / (2 / Math.PI)));
    wave.duty = Math.asin(ratio) / Math.PI;
  }
  this.waves.push(wave);
  return wave;
};
FakeCtx.prototype.resume = function(){ this.resumes++; this.state = 'running'; return Promise.resolve(); };
globalThis.__setAudioState = st => { if (FakeCtx.inst) FakeCtx.inst.state = st; };

globalThis.__vibes = [];
globalThis.__wake = { requested: 0, released: 0 };
try{
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      vibrate(p){ globalThis.__vibes.push(p); return true; },
      wakeLock: {
        request(){
          globalThis.__wake.requested++;
          return Promise.resolve({
            addEventListener(){},
            release(){ globalThis.__wake.released++; return Promise.resolve(); }
          });
        }
      }
    }
  });
}catch(e){ globalThis.__navStub = false; }

globalThis.window = { addEventListener: on('window'), innerWidth: 400, innerHeight: 800, devicePixelRatio: 3, AudioContext: FakeCtx };
globalThis.__audioStarts = () => (FakeCtx.inst ? FakeCtx.inst.starts : 0);
globalThis.__audioCtx = () => FakeCtx.inst;
globalThis.__audioWaves = () => (FakeCtx.inst ? FakeCtx.inst.waves.slice() : []);
globalThis.__setAudioTime = t => { if (FakeCtx.inst) FakeCtx.inst.currentTime = t; };
globalThis.localStorage = {
  getItem: k => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: k => store.delete(k)
};
const realSetTimeout = setTimeout;
globalThis.setTimeout = fn => setImmediate(fn);
globalThis.clearTimeout = () => {};

store.set('hc.music', 'off');
const html = fs.readFileSync(GAME, 'utf8');
htmlRef.value = html;
const script = html.match(/<script>([\s\S]*)<\/script>/)[1];
const epilogue = `
;globalThis.__fx = { money:0, jail:0, go:0, sale:0, card:0, text:0, burst:0, turn:0 };
const __wrap = (name, fn) => (...a) => { globalThis.__fx[name]++; return fn(...a); };
globalThis.__moneyFlows = [];
const __fxPointRaw = fxPoint;
fxMoney = (function(orig){
  return function(from, to, amount){
    const a = __fxPointRaw(from), b = __fxPointRaw(to);
    globalThis.__fx.money++;
    globalThis.__moneyFlows.push({
      from: from, to: to, amount: amount,
      fromTile: a ? a.tile : null, toTile: b ? b.tile : null
    });
    return orig(from, to, amount);
  };
})(fxMoney);
fxJailCar = __wrap('jail', fxJailCar);
fxGoBonus = __wrap('go', fxGoBonus);
fxSale = __wrap('sale', fxSale);
fxCard = __wrap('card', fxCard);
fxText = __wrap('text', fxText);
fxBurst = __wrap('burst', fxBurst);
fxTurn = __wrap('turn', fxTurn);
globalThis.__trades = 0;
globalThis.__tradeLog = [];
executeTrade = (function(orig){
  return function(me, partner, t, quiet){
    globalThis.__trades++;
    globalThis.__tradeLog.push(me.name + '->' + partner.name + ' give[' + t.give.join(',') + '] cash' +
      (t.giveCash || 0) + ' get[' + t.get.join(',') + ']');
    return orig(me, partner, t, quiet);
  };
})(executeTrade);
globalThis.__frame = { log: [] };
const __renderOrig = render;
render = function(){
  globalThis.__dom.reset();
  __renderOrig();
  globalThis.__frame.log.push(globalThis.__dom.peek());
};
globalThis.__animLog = null;
globalThis.__jailLand = null;
const __jailLandOrig = fxJailLand;
fxJailLand = function(){
  if (globalThis.__jailLand) globalThis.__jailLand.push(state.players.map(p => p.pos).join(','));
  return __jailLandOrig();
};
;globalThis.__h = {
  fxCounts: () => Object.assign({}, globalThis.__fx),
  moveAndLand, sendToJail, drawCard,
  act, command, owedSeat, startGame, newState, TILES, CARDS, rentOf, netWorth, groupIdx, PIP: PIPS,
  NET, netOnMessage, wireState, packCode, unpackCode,
  getState: () => state,
  isRunning: () => running,
  render: () => render(),
  animLog: () => (globalThis.__animLog || []).slice(),
  jailLand: () => (globalThis.__jailLand || []).slice(),
  jailClear: () => { globalThis.__animLog = []; globalThis.__jailLand = []; },
  jailDisarm: () => { globalThis.__animLog = null; globalThis.__jailLand = null; },
  tokenInner: id => tokenInners[id],
  jailTimeline: () => ({ pickup: JAIL_PICKUP, ride: JAIL_RIDE, beat: JAIL_BEAT, tail: JAIL_TAIL, arrive: JAIL_ARRIVE, fxt: FXT }),
  frameLog: () => globalThis.__frame.log.slice(),
  frameClear: () => { globalThis.__frame.log.length = 0; },
  tileClass: i => (tileEls[i] && tileEls[i].el ? tileEls[i].el.className : ''),
  chipsHTML: () => document.querySelector('#players').innerHTML,
  actionBar: () => document.querySelector('#actionbar').children.map(b => b.textContent).join('|'),
  getSheet: () => sheetResolve,
  answerSheet(v){ const r = sheetResolve; sheetResolve = null; if(r) r.res(v); },
  sheetOpen: () => !document.querySelector('#sheet').classList.contains('hidden'),
  sheetButtons: () => document.querySelector('#sheetactions').children.slice(),
  fundsOpen: () => !!fundCtx && !fundCtx.settled,
  fundsInfo: () => fundCtx ? { need: fundCtx.need, p: fundCtx.p.id } : null,
  fundApply: (kind, i) => { if(fundCtx) fundCtx.apply(kind, i); },
  fundPay: () => { if(fundCtx) fundCtx.finish('paid'); },
  fundGiveUp: () => { if(fundCtx) fundCtx.finish('bankrupt'); },
  fundOptions(){ if(!fundCtx) return []; const p = fundCtx.p, out = [];
    ownedBy(p).forEach(i => {
      if(!canSell(p, i)) out.push({ kind: 'sell', i });
      else if(!canMortgage(p, i)) out.push({ kind: 'mort', i });
    });
    return out; },
  charge,
  fitTileLabels,
  fitInfo(){ return TILES.map((t, i) => { const r = tileEls[i]; return r && r.nm ? { i, text: r.nm.textContent, size: parseFloat(r.nm.style.fontSize) || 0, tileW: r.el.clientWidth, nmW: r.nm.clientWidth, nmEl: r.nm, horiz: !!(r.el.classList && r.el.classList.contains('horiz')) } : null; }); },
  tokenGlyph(id){
    const inner = tokenInners[id];
    if(!inner) return { text: '', fills: [] };
    const fills = typeof inner.getAnimations === 'function'
      ? inner.getAnimations().map(a => (a.effect && a.effect.getTiming ? a.effect.getTiming().fill : 'none'))
      : [];
    return { text: inner.textContent, fills: fills };
  },
  actionButtons(){ const bar = document.querySelector('#actionbar'); return bar.children.map(b => ({ label: b.textContent, act: b.dataset.act })); },
  SND,
  SETTINGS,
  slots: { read: slotRead, write: slotWriteAll, save: saveSlot, load: readSlot, del: deleteSlot, defs: SLOT_DEFS },
  saveGame, loadGame,
  fromBank, toBank, fxGoBonus, charge,
  moneyFlows: () => globalThis.__moneyFlows.slice(),
  clearFlows: () => { globalThis.__moneyFlows.length = 0; },
  fxPoint, fxTilePoint,
  HC_VERSION,
  keepAwake,
  audioStarts: () => globalThis.__audioStarts(),
  vibes: () => globalThis.__vibes.slice(),
  wake: () => Object.assign({}, globalThis.__wake),
  fxNodes: () => document.querySelector('#fx').children.length,
  fxShake, fxConfetti,
  boardEl: () => document.querySelector('#boardwrap'),
  portfolioHTML, portfolioScreen, cycleDeck, openPortfolio(){ portfolioScreen(); },
  deedTop: () => Object.assign({}, portfolioTop),
  setDeedTop(k, v){ portfolioTop[k] = v; },
  sheetBody: () => document.querySelector('#sheetbody').innerHTML,
  propIndexes(t){ return TILES.map((x,i) => x.t === t ? i : -1).filter(i => i >= 0); },
  offerPurchase,
  offerCardOpen: () => !!offerCard,
  offerMarkup: () => (offerCard && offerCard.markup ? offerCard.markup() : ''),
  closeOfferCard, deedOfferHTML,
  auctionDeed, auctionValue, auctionBidChoices,
  aiWantsBuy, aiInvest, aiTryTrade, aiFindTrade, aiTradeIdeas, aiAuctionAnswer,
  propValue, cashReserve, rentPressure, tradeAcceptable, executeTrade,
  PERSONAS, PERSONA_ORDER, personaOf, aiJailChoice, buildScore, traffic, blockValue,
  partnerAsk, counterDeal, proposerPays, setPayoff,
  tradeKeys: () => Object.keys(tradeMemory),
  trades: () => globalThis.__trades,
  tradeLog: () => globalThis.__tradeLog.slice(),
  maxHouses(){ let n = 0; const st = globalThis.__h.getState(); if(st) st.houses.forEach(h => { if(h > n) n = h; }); return n; },
  auctionView(){
    if(!state.auction) return null;
    const a = state.auction;
    return {
      i: a.i, bid: a.bid, leader: a.leader, turn: a.turn, order: a.order.slice(), out: a.out.slice(),
      minBid: a.bid > 0 ? a.bid + AUCTION_STEP : AUCTION_OPEN,
      live: a.order.filter(id => a.out.indexOf(id) < 0)
    };
  },
  auctionAnswer: v => resolveAction(v),
  flushAutoSave,
  HAPTICS,
  diagText,
  hapticsCues: () => HAPTICS.cues(),
  fxLand, fxHop, fxDice, fxJailLand, fxSale, fxBankrupt, fxGoBonus, fxDeedOffer, fxCard,
  breakFx(on){
    if (on) {
      if (globalThis.__fxBreak) return;
      globalThis.__fxBreak = document.createElement;
      document.createElement = function (tag) {
        const el = globalThis.__fxBreak(tag);
        if (el) el.animate = null;
        return el;
      };
    } else if (globalThis.__fxBreak) {
      document.createElement = globalThis.__fxBreak;
      globalThis.__fxBreak = null;
    }
  },
  zeroRects(on){
    tileEls.forEach(r => {
      if (!r || !r.el) return;
      if (on) {
        if (!r.el.__rect) r.el.__rect = r.el.getBoundingClientRect;
        r.el.getBoundingClientRect = () => ({ left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 });
      } else if (r.el.__rect) {
        r.el.getBoundingClientRect = r.el.__rect;
        r.el.__rect = null;
      }
    });
  },
  fireEvent(target, type, extra){
    const fns = (globalThis.__ev[target] || {})[type] || [];
    fns.forEach(fn => fn(Object.assign({type}, extra || {})));
    return fns.length;
  },
  listeners(target, type){ return ((globalThis.__ev[target] || {})[type] || []).length; }
};
`;
vm.runInThisContext(script + epilogue, { filename: 'harbor-city-game.js' });

const h = globalThis.__h;
let failures = [];
const mk = n => [...Array(n)].map((_, i) => ({ name: 'P' + i, human: false }));

function audit(tag, s) {
  s.players.forEach(p => {
    if (Number.isNaN(p.cash) || p.cash < 0) failures.push(`${tag}: bad cash for ${p.name}: ${p.cash}`);
    if (p.pos < 0 || p.pos > 39) failures.push(`${tag}: bad pos for ${p.name}: ${p.pos}`);
    if (!p.piece) failures.push(`${tag}: player without a piece`);
  });
  s.owner.forEach((o, i) => { if (o !== null && !s.players.some(p => p.id === o)) failures.push(`${tag}: owner ${o} at ${i} invalid`); });
  s.houses.forEach((n, i) => {
    if (n < 0 || n > 5) failures.push(`${tag}: houses ${n} at ${i}`);
    if (n > 0 && s.owner[i] === null) failures.push(`${tag}: buildings on unowned ${i}`);
  });
}

async function pump(tag, maxTicks, sample) {
  let ticks = 0;
  const deadline = Date.now() + 20000;
  while (ticks++ < maxTicks && Date.now() < deadline) {
    await new Promise(r => setImmediate(r));
    const s = h.getState();
    if (!s) { failures.push(`${tag}: state lost`); return null; }
    if (sample) sample(s);
    if (ticks % 25 === 0) audit(tag, s);
    if (s.over) { audit(tag, s); return s; }
    if (h.fundsOpen()) {
      const fi = h.fundsInfo();
      const holder = s.players[fi.p];
      if (holder.cash >= fi.need) h.fundPay();
      else {
        const opts = h.fundOptions();
        if (opts.length) h.fundApply(opts[0].kind, opts[0].i);
        else h.fundGiveUp();
      }
      continue;
    }
    if (h.getSheet()) { h.answerSheet(true); continue; }
    if (s.pending === 'roll') h.act('roll');
    else if (s.pending === 'endturn') h.act('end');
    else if (s.pending === 'again') h.act(Math.random() < 0.5 ? 'roll' : 'end');
    else if (s.pending === 'buy') h.act(Math.random() < 0.75 ? 'buy' : 'pass');
    else if (s.pending === 'auction') {
      const v = h.auctionView();
      if (!v) { failures.push(`${tag}: auction pending with no auction state`); return s; }
      const bidder = s.players.find(x => x.id === v.turn);
      if (bidder && bidder.cash >= v.minBid && Math.random() < 0.55) h.auctionAnswer({ bid: v.minBid });
      else h.auctionAnswer('withdraw');
    }
    else if (s.pending === 'jail') h.act(Math.random() < 0.5 ? 'bail' : 'roll');
  }
  const st = h.getState();
  failures.push(`${tag}: did not finish; pending=${st && st.pending} running=${h.isRunning()}`);
  return st;
}

async function moneyTest() {
  const flows = () => h.moneyFlows();
  h.startGame([{ name: 'A', human: true }, { name: 'B', human: true }]);
  await new Promise(r => realSetTimeout(r, 30));
  const st = h.getState();
  const A = st.players[0];
  const B = st.players[1];
  A.cash = 1500;
  B.cash = 1500;
  A.pos = 7;
  B.pos = 23;

  const pa = h.fxPoint(A.id);
  const ta = h.fxTilePoint(A.pos);
  if (!pa || !ta) failures.push('money: no point for a player on the board');
  else {
    if (pa.tile !== A.pos) failures.push('money: player ' + A.id + ' resolves to tile ' + pa.tile + ', not their own tile ' + A.pos);
    if (pa.x !== ta.x || pa.y !== ta.y) failures.push('money: a player point is not where that player stands');
  }
  const centre = h.fxPoint('bank');
  if (!centre) failures.push('money: the bank has no point');
  else if (centre.tile !== null) failures.push('money: the bank resolved to tile ' + centre.tile + ' instead of the board centre');

  const legs = (label, from, to) => {
    const f = flows();
    if (!f.length) { failures.push('money: ' + label + ' animated nothing'); return; }
    if (f[0].fromTile !== from || f[0].toTile !== to) {
      failures.push('money: ' + label + ' drew ' + f[0].fromTile + '->' + f[0].toTile + ', expected ' + from + '->' + to);
    }
  };

  h.clearFlows();
  await h.charge(A, B, 100);
  let f = flows();
  if (f.length !== 1) failures.push('money: rent made ' + f.length + ' flows, expected 1');
  else if (f[0].from !== A.id || f[0].to !== B.id || f[0].amount !== 100) {
    failures.push('money: rent flow wrong ' + JSON.stringify(f[0]));
  }
  legs('rent', A.pos, B.pos);
  if (A.cash !== 1400 || B.cash !== 1600) failures.push('money: rent cash ' + A.cash + '/' + B.cash);

  h.clearFlows();
  await h.charge(B, A, 30);
  legs('rent back', B.pos, A.pos);

  h.clearFlows();
  await h.charge(A, null, 50);
  f = flows();
  if (!f.length) failures.push('money: payment to the bank animated nothing');
  else if (f[0].from !== A.id || f[0].to !== 'bank' || f[0].amount !== 50) {
    failures.push('money: payment to bank should run player->bank, got ' + JSON.stringify(f[0]));
  }
  legs('a tax bill', A.pos, null);

  h.clearFlows();
  h.fromBank(A, 200);
  f = flows();
  if (!f.length || f[0].from !== 'bank' || f[0].to !== A.id || f[0].amount !== 200) {
    failures.push('money: bank payout should run bank->player, got ' + JSON.stringify(f[0] || null));
  }
  legs('a payout', null, A.pos);

  h.clearFlows();
  h.toBank(A, 40);
  f = flows();
  if (!f.length || f[0].from !== A.id || f[0].to !== 'bank' || f[0].amount !== 40) {
    failures.push('money: payment to bank should run player->bank, got ' + JSON.stringify(f[0] || null));
  }
  legs('a fee', A.pos, null);

  h.clearFlows();
  h.fxGoBonus(A);
  f = flows();
  if (!f.length || f[0].from !== 'bank' || f[0].to !== A.id) {
    failures.push('money: GO bonus should run bank->player, got ' + JSON.stringify(f[0] || null));
  }
  legs('the GO bonus', null, A.pos);

  return 'rent player<->player at their own tiles, bank flows to and from the centre, GO from the centre';
}

async function slotsTest() {
  const S = h.slots;
  if (!S) { failures.push('slots: store missing'); return null; }
  ['auto', 's1', 's2', 's3'].forEach(id => S.del(id));
  if (Object.keys(S.read()).length) failures.push('slots: could not clear the store');
  if (S.load('s1') !== null) failures.push('slots: an empty slot should load nothing');

  h.startGame([{ name: 'A', human: false }, { name: 'B', human: false }]);
  await new Promise(r => realSetTimeout(r, 30));
  const live = h.getState();

  if (!S.save('s1', 'Slot 1')) failures.push('slots: save returned false');
  const entry = S.read().s1;
  const meta = entry && entry.meta;
  if (!meta) failures.push('slots: save wrote no metadata');
  else {
    if (meta.round !== live.round) failures.push('slots: round ' + meta.round + ' != ' + live.round);
    if (meta.alive !== 2) failures.push('slots: alive ' + meta.alive);
    if (meta.players.join(',') !== 'A,B') failures.push('slots: names ' + meta.players.join(','));
    if (!(meta.savedAt > 0)) failures.push('slots: no timestamp');
  }

  const snap = S.load('s1');
  if (!snap) failures.push('slots: load returned nothing');
  else {
    if (snap.pending !== null) failures.push('slots: pending left set on load');
    if (snap.players.length !== 2) failures.push('slots: players lost on load');
    if (snap.owner.length !== 40) failures.push('slots: board lost on load');
    if (snap.rentMult !== 1) failures.push('slots: rent multiplier not reset');
  }

  h.saveGame();
  if (!S.read().auto) failures.push('slots: autosave wrapper wrote nothing');
  if (!h.loadGame()) failures.push('slots: autosave wrapper reads nothing');
  if (S.load('auto').players.length !== 2) failures.push('slots: autosave lost players');

  S.del('s1');
  if (S.read().s1) failures.push('slots: delete left the slot behind');

  const raw = S.read();
  raw.s3 = {
    label: 'broken',
    meta: { savedAt: Date.now(), round: 9, turn: 0, players: ['A'], humans: 0, alive: 1, worth: 0 },
    snap: { players: [{ name: 'A' }], over: true }
  };
  S.write(raw);
  if (S.load('s3') !== null) failures.push('slots: a finished game should not load');
  S.del('s3');

  // The autosave follows the match, over the one slot, without a close event.
  const seenAt = S.read().auto ? S.read().auto.meta.savedAt : 0;
  let refreshed = false;
  for (let w = 0; w < 300 && !refreshed; w++) {
    await new Promise(r => realSetTimeout(r, 10));
    const a = S.read().auto;
    if (a && a.meta.savedAt > seenAt) refreshed = true;
  }
  if (!refreshed) failures.push('slots: the autosave was never rewritten as the match went on');

  // A paused human turn holds still, so the close-time save can be checked exactly.
  h.startGame([{ name: 'A', human: true }, { name: 'B', human: false }]);
  await new Promise(r => realSetTimeout(r, 80));
  const paused = h.getState();
  if (paused.pending !== 'roll') failures.push('slots: the human turn did not stop for a roll, pending=' + paused.pending);
  if (!S.read().auto) failures.push('slots: no autosave once a match is under way');
  const keysNow = Object.keys(S.read()).sort().join(',');

  const roundsBefore = paused.round;
  paused.round = roundsBefore + 7;
  paused.players[0].cash = 777;
  paused.pending = 'roll';
  const beforeFlush = S.read().auto ? S.read().auto.meta.savedAt : 0;
  const fired = h.fireEvent('window', 'pagehide');
  if (!fired) failures.push('slots: no pagehide handler to save on close');
  const flushed = S.read().auto;
  if (!flushed) failures.push('slots: closing the page wrote no autosave');
  else {
    if (flushed.meta.round !== paused.round) failures.push('slots: close saved round ' + flushed.meta.round + ' instead of ' + paused.round);
    if (flushed.meta.savedAt < beforeFlush) failures.push('slots: close did not refresh the autosave');
    const back = S.load('auto');
    if (!back) failures.push('slots: the close-time autosave cannot be loaded');
    else {
      if (back.players[0].cash !== 777) failures.push('slots: close saved cash ' + back.players[0].cash);
      if (back.pending !== null) failures.push('slots: close saved a live prompt');
    }
  }
  if (Object.keys(S.read()).sort().join(',') !== keysNow) failures.push('slots: closing the page added or removed a slot');

  if (!h.listeners('window', 'beforeunload')) failures.push('slots: no beforeunload handler');
  if (!h.listeners('document', 'visibilitychange')) failures.push('slots: no visibilitychange handler');
  paused.round = roundsBefore + 9;
  document.hidden = true;
  h.fireEvent('document', 'visibilitychange');
  document.hidden = false;
  const hidden = S.read().auto;
  if (!hidden || hidden.meta.round !== roundsBefore + 9) failures.push('slots: backgrounding the page did not save');

  paused.over = true;
  const beforeOver = JSON.stringify(S.read().auto);
  h.fireEvent('window', 'pagehide');
  if (JSON.stringify(S.read().auto) !== beforeOver) failures.push('slots: a finished match was autosaved over the last save');
  paused.over = false;

  return 'save/load/delete round-trip, metadata correct, autosave follows every turn and every close over one slot, finished saves refused';
}

const PAINT_ELEMENTS = {
  '.tile': 40, '.tile>.ico': 40, '.tile>.bar:after': 22,
  '.tile.corner>.cico': 4, '#board': 1, '#boardwrap': 1, '#dice': 1
};
const PAINT_BUDGET = 600;
const PAINT_LIGHT_SHARE = .55;

function splitLayers(value) {
  const out = [];
  let depth = 0, cur = '';
  for (const ch of String(value)) {
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { out.push(cur); cur = ''; }
    else cur += ch;
  }
  if (cur.trim()) out.push(cur);
  return out.filter(s => s.trim());
}

function cssRule(css, selector) {
  const at = css.indexOf('\n' + selector + '{');
  if (at < 0) return null;
  const start = at + selector.length + 2;
  const end = css.indexOf('}', start);
  return end < 0 ? null : css.slice(start, end);
}

function declMap(body) {
  const map = {};
  if (!body) return map;
  splitLayers(body.replace(/\n/g, ' ')).forEach(() => {});
  let depth = 0, cur = '';
  const parts = [];
  for (const ch of body) {
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    if (ch === ';' && depth === 0) { parts.push(cur); cur = ''; }
    else cur += ch;
  }
  if (cur.trim()) parts.push(cur);
  parts.forEach(part => {
    const i = part.indexOf(':');
    if (i < 0) return;
    map[part.slice(0, i).trim()] = part.slice(i + 1).trim();
  });
  return map;
}

function paintOps(decl) {
  const grads = (decl.match(/gradient\(/g) || []).length;
  const filters = /\bfilter:(?!none)/.test(decl) ? 1 : 0;
  const blur = /backdrop-filter:(?!none)/.test(decl) ? 3 : 0;
  let shadows = 0;
  const shadow = /box-shadow:([^;}]*)/.exec(decl);
  if (shadow) shadows = splitLayers(shadow[1]).length;
  const repaint = /transition:[^;}]*background/.test(decl) || /transition:[^;}]*box-shadow/.test(decl) ? 2 : 0;
  return grads + filters + blur + shadows + repaint;
}

function paintWeight(css, light) {
  const scop = light ? 'html[data-quality="light"] ' : '';
  let total = 0;
  const rows = [];
  Object.keys(PAINT_ELEMENTS).forEach(sel => {
    const base = declMap(cssRule(css, sel));
    const over = light ? declMap(cssRule(css, scop + sel)) : {};
    const props = new Set([...Object.keys(base), ...Object.keys(over)]);
    let ops = 0;
    props.forEach(prop => {
      if (!/^background|box-shadow|^filter$|backdrop-filter|transition/.test(prop)) return;
      const value = over[prop] != null ? over[prop] : base[prop];
      ops += paintOps(prop + ':' + value);
    });
    const counted = ops * PAINT_ELEMENTS[sel];
    total += counted;
    rows.push(sel + ' x' + PAINT_ELEMENTS[sel] + ' x' + ops + ' = ' + counted);
  });
  return { total, rows };
}

async function paintTest() {
  const css = (html.match(/<style>([\s\S]*?)<\/style>/) || [, ''])[1];
  const full = paintWeight(css, false);
  const light = paintWeight(css, true);
  if (!cssRule(css, 'html[data-quality="light"] .tile')) {
    failures.push('paint: there is no html[data-quality="light"] block to fall back on');
  }
  if (!cssRule(css, 'html[data-quality="light"] .tile>.bar:after')) {
    failures.push('paint: light artwork still paints the cloth weave on every colour bar');
  }
  if (!/html\[data-quality="light"\] #dice\{[^}]*backdrop-filter:none/.test(css)) {
    failures.push('paint: light artwork still blurs the backdrop behind the dice tray');
  }
  if (!/html\[data-quality="light"\] \.tile\{[^}]*transition:color/.test(css)) {
    failures.push('paint: light artwork still transitions the tile background and shadow, which repaints the gradients every frame');
  }
  if (full.total > PAINT_BUDGET) {
    failures.push('paint: the board carries ' + full.total + ' paint layers, over the ' + PAINT_BUDGET + ' budget');
  }
  if (light.total > Math.round(full.total * PAINT_LIGHT_SHARE)) {
    failures.push('paint: light artwork is only ' + Math.round(100 - (light.total / full.total) * 100) +
      '% cheaper than full, needs ' + Math.round((1 - PAINT_LIGHT_SHARE) * 100) + '%');
  }
  console.log('paint: board            layers');
  full.rows.forEach((row, i) => console.log('paint:   ' + row.padEnd(34) + ' | light ' + light.rows[i].split(' = ')[1]));
  return 'full ' + full.total + ' paint layers, light ' + light.total + ' (' +
    Math.round(100 - (light.total / full.total) * 100) + '% cheaper), budget ' + PAINT_BUDGET;
}

const tick = () => new Promise(r => setImmediate(r));
const cardSlideClass = /fxCard|fxDeed/;

function cardElements() {
  return document.body.children.filter(c => c && cardSlideClass.test(String(c.className || '')));
}

function animLogSince(mark) {
  return (globalThis.__animLog || []).slice(mark);
}

function flips(entries) {
  return entries.filter(en => (en.keyframes || []).some(k => /rotateY/.test(String(k.transform || ''))));
}

function softMoves(entries) {
  return entries.filter(en => (en.keyframes || []).some(k => /scale/.test(String(k.transform || ''))));
}

async function cardsTest() {
  h.startGame([{ name: 'You', human: true, piece: '🚗' }, { name: 'Cpu', human: false, piece: '🐕' }]);
  await new Promise(r => realSetTimeout(r, 30));
  const st = h.getState();
  if (!st) { failures.push('cards: no game to show a card in'); return null; }
  st.players.forEach(p => { p.cash = 9000; });
  const probe = st.players[0];

  globalThis.__animLog = [];
  const fortune = h.fxCard('f', { text: 'Bank error in your favour.' }, 5);
  if (!cardElements().length) failures.push('cards: the fortune card never reached the screen');
  if (!flips(animLogSince(0)).length) failures.push('cards: the fortune card appeared with no flip in');
  const markIn = (globalThis.__animLog || []).length;
  const openBefore = cardElements().length;
  await tick();
  if (cardElements().length !== openBefore) {
    failures.push('cards: the fortune card left the screen in the same frame its exit began, so there is no flip out');
  }
  if (!flips(animLogSince(markIn)).length) failures.push('cards: the fortune card left with no flip out');
  for (let i = 0; i < 8; i++) await tick();
  if (cardElements().length) failures.push('cards: the fortune card never left the screen after its exit');
  await fortune;

  globalThis.__animLog = [];
  const deed = h.fxDeedOffer(probe, 5);
  if (!deed) failures.push('cards: the deed offer card never opened');
  else {
    if (!cardElements().length) failures.push('cards: the deed offer card never reached the screen');
    if (!flips(animLogSince(0)).length) failures.push('cards: the deed card appeared with no flip in');
    const markOut = (globalThis.__animLog || []).length;
    const deedOpen = cardElements().length;
    deed.close();
    if (cardElements().length !== deedOpen) {
      failures.push('cards: the deed card left the screen in the same frame its exit began, so there is no flip out');
    }
    if (!flips(animLogSince(markOut)).length) failures.push('cards: the deed card left with no flip out');
    for (let i = 0; i < 8; i++) await tick();
    if (cardElements().length) failures.push('cards: the deed card never left the screen after its exit');
  }

  const motion = h.SETTINGS.cycleMotion();
  if (motion !== 'calm') failures.push('cards: calm motion could not be switched on');
  globalThis.__animLog = [];
  const calmCard = h.fxCard('c', { text: 'Calm card' }, 5);
  const calmIn = animLogSince(0);
  if (!cardElements().length) failures.push('cards: the calm card never reached the screen');
  if (!calmIn.length) failures.push('cards: a calm card appeared with no animation at all');
  if (flips(calmIn).length) failures.push('cards: calm motion still spins the card through a 90 degree flip');
  if (!softMoves(calmIn).length) failures.push('cards: a calm card appeared with no fade or scale to speak of');
  const calmMark = (globalThis.__animLog || []).length;
  const calmOpen = cardElements().length;
  await tick();
  if (cardElements().length !== calmOpen) failures.push('cards: a calm card left the screen in the same frame its exit began');
  if (!animLogSince(calmMark).length) failures.push('cards: a calm card started its exit with no animation');
  for (let i = 0; i < 8; i++) await tick();
  if (cardElements().length) failures.push('cards: a calm card never left the screen');
  await calmCard;
  h.SETTINGS.cycleMotion();

  return 'fortune and deed cards flip in and out, neither leaves before its exit runs, and calm motion still fades a card instead of popping it';
}

async function hapticsTest() {
  const H = h.HAPTICS;
  if (!H) { failures.push('haptics: HAPTICS missing'); return null; }
  const probe = { id: 0, pos: 5, name: 'Probe', cash: 1500, human: false, piece: '🚗' };
  const played = () => h.vibes().slice();

  ['play','cancel','toggle','on','label','available','cues','report'].forEach(k => {
    if (typeof H[k] !== 'function') failures.push('haptics: ' + k + '() is missing');
  });
  if (!H.available()) failures.push('haptics: the stub has navigator.vibrate, so available() must be true');
  if (H.label() !== 'on') failures.push('haptics: the menu should read on by default, got ' + H.label());

  const cues = H.cues();
  const names = Object.keys(cues);
  ['toggle','step','land','deed','dice','go','sale','jail','bankrupt'].forEach(n => {
    if (!cues[n]) failures.push('haptics: no cue named ' + n);
  });
  if (!(H.MIN_PULSE > 0)) failures.push('haptics: MIN_PULSE is not exposed as a positive number');

  const signatures = {};
  names.forEach(n => {
    const pattern = cues[n];
    if (!Array.isArray(pattern) || !pattern.length) { failures.push('haptics: cue ' + n + ' has no pattern'); return; }
    pattern.forEach(ms => {
      if (ms < 0) failures.push('haptics: cue ' + n + ' has a negative pulse');
      else if (ms > 0 && ms < H.MIN_PULSE) {
        failures.push('haptics: cue ' + n + ' asks for ' + ms + 'ms, under the ' + H.MIN_PULSE + 'ms floor a motor renders');
      }
    });
    const sig = JSON.stringify(pattern);
    if (signatures[sig]) failures.push('haptics: ' + n + ' and ' + signatures[sig] + ' share the pattern ' + sig);
    else signatures[sig] = n;
  });

  const fired = [];
  names.forEach(n => {
    const before = h.vibes().length;
    const ok = H.play(n);
    if (!ok) failures.push('haptics: play("' + n + '") reported failure where a vibrator exists');
    const got = h.vibes().slice(before);
    if (got.length !== 1) failures.push('haptics: cue ' + n + ' made ' + got.length + ' vibrations, expected 1');
    else {
      fired.push(n);
      if (JSON.stringify(got[0]) !== JSON.stringify(cues[n])) {
        failures.push('haptics: cue ' + n + ' sent ' + JSON.stringify(got[0]) + ' instead of ' + JSON.stringify(cues[n]));
      }
    }
  });

  const heldAt = h.vibes().length;
  H.play('step');
  const afterFirst = h.vibes().length;
  if (afterFirst === heldAt) failures.push('haptics: a fresh step did not vibrate');
  H.play('step');
  if (h.vibes().length !== afterFirst) failures.push('haptics: a step repeated inside 30ms fired again, which the platform drops anyway');
  await new Promise(r => realSetTimeout(r, 45));
  H.play('step');
  if (h.vibes().length === afterFirst) failures.push('haptics: a step after the gap never fired');

  const beforeUnknown = h.vibes().length;
  if (H.play('nonsense') !== false) failures.push('haptics: an unknown cue reported success');
  if (h.vibes().length !== beforeUnknown) failures.push('haptics: an unknown cue vibrated');

  [['land', () => h.fxLand(5)], ['step', () => h.fxHop(probe)], ['go', () => h.fxGoBonus(probe)],
    ['sale', () => h.fxSale(1)], ['bankrupt', () => h.fxBankrupt(probe)]].forEach(pair => {
    const before = h.vibes().length;
    try { pair[1](); } catch (e) {}
    const got = h.vibes().slice(before);
    if (got.length !== 1) failures.push('haptics: the ' + pair[0] + ' event made ' + got.length + ' vibrations');
  });

  h.breakFx(true);
  h.zeroRects(true);
  const beforeDice = h.vibes().length;
  let diceRan = true;
  try { diceRan = h.fxDice() !== null; } catch (e) { diceRan = true; }
  const diceVibes = h.vibes().slice(beforeDice);
  h.breakFx(false);
  h.zeroRects(false);
  if (diceRan) failures.push('haptics: the fault switch left the dice effect alive, so the check proves nothing');
  if (!diceVibes.length) failures.push('haptics: the dice cue died when the animation API was taken away');
  else if (JSON.stringify(diceVibes[0]) !== JSON.stringify(cues.dice)) failures.push('haptics: the dice cue did not send the dice pattern');

  h.zeroRects(true);
  const beforeJail = h.vibes().length;
  h.fxJailLand();
  h.zeroRects(false);
  if (h.vibes().length <= beforeJail) failures.push('haptics: the jail cue died when the board had no geometry');

  h.breakFx(true);
  const beforeDeed = h.vibes().length;
  let deedCard = null;
  try { deedCard = h.fxDeedOffer(probe, 5); } catch (e) { deedCard = null; }
  h.breakFx(false);
  if (deedCard !== null) failures.push('haptics: the fault switch left the deed offer alive, so the check proves nothing');
  if (h.vibes().length <= beforeDeed) failures.push('haptics: the deed cue died when the animation API was taken away');

  const realVibrate = navigator.vibrate;
  delete navigator.vibrate;
  if (H.available()) failures.push('haptics: available() is true with no vibrate API');
  if (H.label() !== 'not on this device') failures.push('haptics: the menu should say not on this device, got ' + H.label());
  const beforeMissing = h.vibes().length;
  if (H.play('dice') !== false) failures.push('haptics: play() claimed success with no vibrator');
  if (h.vibes().length !== beforeMissing) failures.push('haptics: something vibrated with no vibrator');
  const report = H.report();
  if (report.supported) failures.push('haptics: the report says supported with no vibrator');
  if (!report.lastError) failures.push('haptics: the report gives no reason when the device cannot vibrate');
  navigator.vibrate = realVibrate;
  if (!H.available()) failures.push('haptics: available() stayed false after the API came back');

  if (H.toggle() !== false) failures.push('haptics: toggle did not switch off');
  const offAt = h.vibes().length;
  if (H.play('dice') !== false) failures.push('haptics: play() returned true while off');
  if (h.vibes().length !== offAt) failures.push('haptics: it vibrated while off');
  try { if (localStorage.getItem('hc.haptics') !== 'off') failures.push('haptics: the off state is not stored'); } catch(e){}
  const onAt = h.vibes().length;
  if (H.toggle() !== true) failures.push('haptics: toggle did not switch back on');
  if (h.vibes().length <= onAt) failures.push('haptics: switching on gave no confirmation buzz');
  try { if (localStorage.getItem('hc.haptics') !== 'on') failures.push('haptics: the on state is not stored'); } catch(e){}

  H.play('jail');
  const beforeStop = h.vibes().length;
  H.cancel();
  const last = played()[played().length - 1];
  if (h.vibes().length === beforeStop) failures.push('haptics: cancel() did not stop the running pattern');
  else if (last !== 0) failures.push('haptics: stopping should send vibrate(0), got ' + JSON.stringify(last));

  return names.length + ' cues (' + fired.join(', ') + '), ' + H.MIN_PULSE + 'ms floor, ' + 30 +
    'ms same-cue gap, off silences and persists, no vibrator reported honestly, and every cue survives ' +
    'a missing animation API and a board with no geometry';
}

async function settingsTest() {
  const S = h.SETTINGS;
  if (!S) { failures.push('settings: SETTINGS missing'); return null; }
  const expectedVersion = (html.match(/<meta name="hc-version" content="([^"]+)"/) || [])[1];
  if (h.HC_VERSION !== expectedVersion) {
    failures.push('settings: version ' + h.HC_VERSION + ' does not match the meta tag (' + expectedVersion + ')');
  }
  if (!/^\d+\.\d+\.\d+$/.test(h.HC_VERSION)) failures.push('settings: version is not semver');

  if (S.motion() !== 'full') failures.push('settings: motion should default to full, got ' + S.motion());
  if (S.calm()) failures.push('settings: calm should default off');

  const fullBefore = h.fxNodes();
  h.fxConfetti(24);
  const fullSpawned = h.fxNodes() - fullBefore;
  if (fullSpawned < 20) failures.push('settings: full motion spawned only ' + fullSpawned + ' confetti');

  let shakes = 0;
  const board = h.boardEl();
  const realAnimate = board.animate;
  board.animate = function(){ shakes++; return realAnimate.apply(this, arguments); };
  h.fxShake(10);
  if (shakes < 1) failures.push('settings: shake did not animate in full motion');

  if (S.cycleMotion() !== 'calm') failures.push('settings: cycleMotion did not switch to calm');
  if (!S.calm()) failures.push('settings: calm() false after cycling');
  try { if (localStorage.getItem('hc.motion') !== 'calm') failures.push('settings: motion not persisted'); } catch(e){}

  shakes = 0;
  h.fxShake(10);
  if (shakes !== 0) failures.push('settings: shake still ran in calm motion');

  const calmBefore = h.fxNodes();
  h.fxConfetti(24);
  const calmSpawned = h.fxNodes() - calmBefore;
  if (calmSpawned > 6) failures.push('settings: calm spawned ' + calmSpawned + ' confetti (cap 6)');
  if (calmSpawned >= fullSpawned) failures.push('settings: calm did not reduce confetti');

  if (S.cycleMotion() !== 'full') failures.push('settings: cycleMotion did not return to full');

  const vibesBefore = h.vibes().length;
  h.HAPTICS.play('toggle');
  if (h.vibes().length <= vibesBefore) failures.push('settings: haptics did not vibrate');
  if (S.toggleHaptics() !== false) failures.push('settings: toggleHaptics did not switch off');
  const afterOff = h.vibes().length;
  h.HAPTICS.play('step');
  if (h.vibes().length !== afterOff) failures.push('settings: haptics still vibrating when off');
  S.toggleHaptics();
  try { if (localStorage.getItem('hc.haptics') !== 'on') failures.push('settings: haptics not persisted'); } catch(e){}
  if (S.hapticsLabel() !== 'on') failures.push('settings: the menu should read haptics on, got ' + S.hapticsLabel());

  const root = document.documentElement;
  if (S.quality() !== 'full') failures.push('settings: artwork should default to full, got ' + S.quality());
  if (root && root.dataset && root.dataset.quality !== 'full') failures.push('settings: the artwork attribute is not on the document');
  if (S.cycleQuality() !== 'light') failures.push('settings: cycleQuality did not switch to light');
  if (root && root.dataset && root.dataset.quality !== 'light') failures.push('settings: the light artwork attribute is not on the document');
  try { if (localStorage.getItem('hc.quality') !== 'light') failures.push('settings: artwork not persisted'); } catch(e){}
  if (S.cycleQuality() !== 'full') failures.push('settings: cycleQuality did not switch back to full');
  if (!root || !root.dataset || root.dataset.quality !== 'full') failures.push('settings: the artwork attribute did not go back to full');

  const diag = h.diagText();
  if (!diag || String(diag).indexOf(h.HC_VERSION) < 0) failures.push('settings: the diagnostics line does not name the version');
  if (String(diag).indexOf('vibrator') < 0) failures.push('settings: the diagnostics line does not report the vibrator');
  if (String(diag).indexOf('haptics') < 0) failures.push('settings: the diagnostics line does not report the haptics state');

  const meta = document.querySelector('meta[name="theme-color"]');
  if (typeof S.theme !== 'function') { failures.push('settings: SETTINGS.theme missing'); board.animate = realAnimate; return null; }
  if (S.theme() !== 'auto') failures.push('settings: look should follow the device by default, got ' + S.theme());
  if (S.resolved() !== 'light') failures.push('settings: no dark media, so the look should resolve light, got ' + S.resolved());
  if (!meta || meta.content !== '#fffdf7') failures.push('settings: theme-color not matched to the light page, got ' + (meta && meta.content));
  if (S.cycleTheme() !== 'light') failures.push('settings: cycleTheme did not step auto -> light');
  if (S.cycleTheme() !== 'dark') failures.push('settings: cycleTheme did not step light -> dark');
  if (S.resolved() !== 'dark') failures.push('settings: dark look did not resolve');
  if (!meta || meta.content !== '#152a37') failures.push('settings: theme-color did not follow the dark page, got ' + (meta && meta.content));
  try { if (localStorage.getItem('hc.theme') !== 'dark') failures.push('settings: look not persisted'); } catch(e){}
  if (S.cycleTheme() !== 'auto') failures.push('settings: cycleTheme did not wrap back to auto');
  if (!/html\[data-theme="dark"\]\{[\s\S]*?--paper:#0b1a23/.test(html)) failures.push('settings: dark stylesheet tokens missing');
  if (!/:root\{[\s\S]*?--paper:#eef1e6/.test(html)) failures.push('settings: light stylesheet tokens missing');

  await h.keepAwake(false);
  const w0 = h.wake();
  await h.keepAwake(true);
  const w1 = h.wake();
  if (w1.requested <= w0.requested) failures.push('settings: wake lock not requested');
  await h.keepAwake(false);
  const w2 = h.wake();
  if (w2.released <= w1.released) failures.push('settings: wake lock not released');

  board.animate = realAnimate;
  return 'v' + h.HC_VERSION + ', calm caps particles (' + calmSpawned + ' vs ' + fullSpawned +
    '), shake/haptics/wake lock gated, light/dark look synced';
}

async function soundTest() {
  const s = h.SND;
  if (!s) { failures.push('sound: SND missing'); return null; }
  const names = ['click','step','land','slam','stamp','boing','roll','diceStop','cash','lose',
    'build','demolish','siren','clang','whoosh','paper','fanfare','sad','turnChime','win','coins','coin'];
  names.forEach(k => { if (typeof s[k] !== 'function') failures.push('sound: missing ' + k); });
  const base = h.audioStarts();
  names.forEach(k => { if (typeof s[k] === 'function') s[k](); });
  const fired = h.audioStarts() - base;
  if (fired < 40) failures.push('sound: too few voices started (' + fired + ')');
  s.toggle();
  const m0 = h.audioStarts();
  s.slam(); s.cash(); s.roll(); s.siren(); s.clang();
  if (h.audioStarts() !== m0) failures.push('sound: muted still plays');
  s.toggle();
  if (!s.on()) failures.push('sound: did not unmute');
  if (s.masterGain() < .8) failures.push('level: master gain too low (' + s.masterGain() + ')');
  const v1 = s.volume();
  s.level();
  if (!(s.volume() > v1)) failures.push('level: cycle did not raise volume (' + s.volume() + ')');
  s.level();
  s.level();
  if (Math.abs(s.volume() - v1) > 1e-9) failures.push('level: cycle did not return to start (' + s.volume() + ')');
  globalThis.__setAudioState('suspended');
  const rBase = h.audioStarts();
  s.slam();
  if (s.state() !== 'running') failures.push('resilience: suspended context not resumed (' + s.state() + ')');
  if (h.audioStarts() <= rBase) failures.push('resilience: no voice after resume');
  globalThis.__setAudioState('closed');
  s.cash();
  if (s.state() !== 'running') failures.push('resilience: closed context not rebuilt (' + s.state() + ')');
  if (h.audioStarts() <= 0) failures.push('resilience: no voice on rebuilt context');
  if (s.musicOn()) failures.push('music: harness should boot muted');
  const mBase = h.audioStarts();
  s.musicToggle();
  const musicVoices = h.audioStarts() - mBase;
  if (musicVoices < 25) failures.push('music: too few voices (' + musicVoices + ')');
  if (!s.musicOn()) failures.push('music: toggle did not start it');
  const shape = [0, 7, 8, 11, 12, 15, 16, 27, 28, 31].map(b => s.section(b)).join(',');
  if (shape !== 'groove,groove,break,break,build,build,drop,drop,outro,outro') {
    failures.push('music: unexpected arrangement shape (' + shape + ')');
  }
  const dbg = s.debug();
  if (!dbg.timer) failures.push('music: scheduler not armed');
  if (!(dbg.run > 0)) failures.push('music: run bus missing (' + dbg.run + ')');
  if (!(dbg.time > dbg.now)) failures.push('music: cursor not ahead of clock');
  s.musicToggle();
  if (s.musicOn()) failures.push('music: toggle did not stop it');
  const dbg2 = s.debug();
  if (dbg2.run !== -1) failures.push('music: stopped run bus still live (' + dbg2.run + ')');
  if (dbg2.timer) failures.push('music: timer survived stop');
  const g0 = h.audioStarts();
  h.startGame([{ name: 'You', human: true }]);
  await new Promise(r => realSetTimeout(r, 30));
  h.act('roll');
  await new Promise(r => realSetTimeout(r, 260));
  const gameVoices = h.audioStarts() - g0;
  if (gameVoices < 5) failures.push('sound: gameplay made no noise (' + gameVoices + ')');
  return fired + ' voices across ' + names.length + ' sounds, mute works, ' +
    musicVoices + ' music voices, ' + gameVoices + ' during a roll';
}

const MIX_COMP = { threshold: -4, ratio: 20 };
const MIX_CEILING = 26;
const MIX_STACK = 30;
const MIX_BED_GAP = 20;
const MIX_BED_OVER = 24;
const MIX_DROP_LIFT = 3;
const MIX_BREAK_DROP = 3;
const MIX_MUSIC_GR = 6;
const MIX_GR_HELD = .5;
const MIX_MUSIC_DUTY = .45;
const MIX_EFFECTS = ['click','step','land','slam','stamp','boing','roll','diceStop','cash','lose',
  'build','demolish','siren','clang','whoosh','paper','fanfare','sad','turnChime','win','coins','coin'];

const mixDb = x => (x > 0 ? 20 * Math.log10(x) : -Infinity);
const mixLimit = db => (db <= MIX_COMP.threshold ? db : MIX_COMP.threshold + (db - MIX_COMP.threshold) / MIX_COMP.ratio);
const mixShow = x => (isFinite(x) ? (x > 0 ? '+' : '') + x.toFixed(1) : ' -inf');

function mixNodes(){ const c = globalThis.__audioCtx(); return c && c.nodes ? c.nodes : []; }

function mixMaster(){
  const comp = mixNodes().find(n => n instanceof FComp);
  if (!comp) return null;
  const master = mixNodes().find(n => n instanceof FGain && n.outs.indexOf(comp) >= 0);
  return master ? { master: master, comp: comp } : null;
}

function mixDrain(){
  const c = globalThis.__audioCtx();
  if (!c) return [];
  const out = c.voices.slice();
  c.voices.length = 0;
  return out;
}

function mixGainOf(node){
  const seen = new Set();
  let level = [node];
  for (let d = 0; d < 4 && level.length; d++) {
    const next = [];
    for (const n of level) {
      if (seen.has(n)) continue;
      seen.add(n);
      for (const o of (n.outs || [])) {
        if (o instanceof FGain) return o;
        next.push(o);
      }
    }
    level = next;
  }
  return null;
}

function mixPathTo(gainNode, master){
  const seen = new Set();
  let level = [{ n: gainNode, g: 1, shaped: false }];
  for (let d = 0; d < 14 && level.length; d++) {
    const next = [];
    for (const cur of level) {
      if (cur.n === master) return { gain: cur.g, shaped: cur.shaped };
      if (seen.has(cur.n)) continue;
      seen.add(cur.n);
      for (const o of (cur.n.outs || [])) {
        next.push({ n: o, g: cur.g * (o instanceof FGain ? o.gain.value : 1),
          shaped: cur.shaped || o instanceof FWave });
      }
    }
    level = next;
  }
  return null;
}

let mixUnrouted = 0;

function mixVoices(voices){
  const m = mixMaster();
  if (!m) return [];
  const items = [];
  voices.forEach(v => {
    const g = mixGainOf(v.node);
    if (!g) { mixUnrouted++; return; }
    const path = mixPathTo(g, m.master);
    if (path == null) { mixUnrouted++; return; }
    const level = g.gain.peak() * path.gain;
    if (!(level > 0)) return;
    const start = typeof v.start === 'number' ? v.start : 0;
    const stop = typeof v.stop === 'number' ? v.stop : start + .6;
    const f = v.node.frequency ? v.node.frequency.value : null;
    items.push({ kind: v.kind, level: level, path: path.gain, shaped: path.shaped, f: f,
      start: start, stop: Math.max(stop, start + .001) });
  });
  return items;
}

function mixSumAt(items, t){
  let sum = 0;
  items.forEach(x => { if (x.start <= t && t < x.stop) sum += x.level; });
  return sum;
}

function mixMarks(items){
  const marks = [];
  items.forEach(x => { marks.push(x.start); marks.push(x.stop); });
  return marks.sort((a, b) => a - b);
}

function mixPeak(items){
  const marks = mixMarks(items);
  let best = 0, at = 0;
  for (let i = 0; i + 1 < marks.length; i++) {
    const t = (marks[i] + marks[i + 1]) / 2;
    const sum = mixSumAt(items, t);
    if (sum > best) { best = sum; at = t; }
  }
  return { sum: best, db: mixDb(best), at: at };
}

const mixReduce = db => (db <= MIX_COMP.threshold ? 0 : (db - MIX_COMP.threshold) * (1 - 1 / MIX_COMP.ratio));

function mixGr(items){
  const marks = mixMarks(items);
  const seen = [];
  let energy = 0, span = 0, held = 0;
  for (let i = 0; i + 1 < marks.length; i++) {
    const dt = marks[i + 1] - marks[i];
    if (!(dt > 0)) continue;
    const gr = mixReduce(mixDb(mixSumAt(items, (marks[i] + marks[i + 1]) / 2)));
    seen.push({ gr: gr, dt: dt });
    energy += gr * dt;
    span += dt;
    if (gr >= MIX_GR_HELD) held += dt;
  }
  if (!seen.length) return { max: 0, mean: 0, swing: 0, duty: 0 };
  const loud = seen.filter(x => x.dt >= .02).map(x => x.gr);
  const lo = loud.length ? Math.min.apply(null, loud) : 0;
  const hi = loud.length ? Math.max.apply(null, loud) : 0;
  return { max: hi, min: lo, mean: span > 0 ? energy / span : 0, swing: hi - lo,
    duty: span > 0 ? held / span : 0 };
}

function mixMean(items){
  const marks = mixMarks(items);
  let energy = 0, span = 0;
  for (let i = 0; i + 1 < marks.length; i++) {
    const dt = marks[i + 1] - marks[i];
    if (!(dt > 0)) continue;
    energy += mixSumAt(items, (marks[i] + marks[i + 1]) / 2) * dt;
    span += dt;
  }
  return { sum: span > 0 ? energy / span : 0, db: mixDb(span > 0 ? energy / span : 0) };
}

async function mixTest(){
  const realRandom = Math.random;
  let seed = 20101;
  Math.random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  const done = v => { Math.random = realRandom; return v; };
  const s = h.SND;
  if (!s) { failures.push('mix: SND missing'); return done(null); }
  if (!s.on()) s.toggle();
  s.resume();
  s.click();
  mixDrain();
  const shapersBefore = mixNodes().filter(n => n instanceof FWave).length;
  const m = mixMaster();
  if (!m) { failures.push('mix: no master gain feeding the limiter'); return done(null); }
  if (Math.abs(m.master.gain.value - 1) > 1e-9) {
    failures.push('mix: master gain is ' + m.master.gain.value + ', expected 1');
  }
  if (m.comp.threshold.value !== MIX_COMP.threshold) {
    failures.push('mix: limiter threshold is ' + m.comp.threshold.value + ', expected ' + MIX_COMP.threshold);
  }
  if (m.comp.ratio.value !== MIX_COMP.ratio) {
    failures.push('mix: limiter ratio is ' + m.comp.ratio.value + ', expected ' + MIX_COMP.ratio);
  }

  console.log('mix: effect            voices   at master   limited');
  const rows = [];
  let clock = 1;
  MIX_EFFECTS.forEach(k => {
    if (typeof s[k] !== 'function') { failures.push('mix: missing ' + k); return; }
    clock += 4;
    globalThis.__setAudioTime(clock);
    mixDrain();
    s[k]();
    const items = mixVoices(mixDrain());
    if (!items.length) { failures.push('mix: ' + k + ' produced no measurable voice'); return; }
    const peak = mixPeak(items);
    rows.push({ name: k, voices: items.length, db: peak.db, out: mixLimit(peak.db) });
    console.log('mix:   ' + (k + '              ').slice(0, 14) +
      ('     ' + items.length).slice(-7) + '  ' + ('       ' + mixShow(peak.db)).slice(-9) + 'dB  ' +
      ('        ' + mixShow(mixLimit(peak.db))).slice(-9) + 'dB');
  });

  const run = async ms => {
    for (let spent = 0; spent < ms; spent += 20) {
      clock += .02;
      globalThis.__setAudioTime(clock);
      await new Promise(r => realSetTimeout(r, 20));
    }
  };

  s.musicToggle();
  await run(240);
  const bed = mixVoices(mixDrain());
  if (!bed.length) failures.push('mix: the music bed is missing');
  const bedPeak = mixPeak(bed);
  if (!isFinite(bedPeak.db)) failures.push('mix: the music bed measured no level');

  const probeBar = () => {
    mixDrain();
    s.render(0, 1, clock + 400);
    return mixPeak(mixVoices(mixDrain())).sum;
  };
  const probeCue = () => {
    mixDrain();
    globalThis.__setAudioTime(clock + 401);
    s.slam();
    return mixPeak(mixVoices(mixDrain())).sum;
  };
  const barFull = probeBar();
  const cueFull = probeCue();
  if (!(barFull > 0) || !(cueFull > 0)) {
    failures.push('mix: the mixer probe measured nothing');
  } else {
    s.setMusicVol(.5);
    s.setFxVol(1);
    const barHalf = probeBar();
    const cueSame = probeCue();
    s.setMusicVol(1);
    s.setFxVol(.5);
    const barSame = probeBar();
    const cueHalf = probeCue();
    s.setFxVol(1);
    const rBar = barHalf / barFull;
    const rCue = cueHalf / cueFull;
    if (Math.abs(rBar - .5) > .02) {
      failures.push('mix: the Music slider at 50% left the bed at ' + Math.round(rBar * 100) +
        '% — it must scale the music alone');
    }
    if (Math.abs(rCue - .5) > .02) {
      failures.push('mix: the Effects slider at 50% left a cue at ' + Math.round(rCue * 100) +
        '% — it must scale the effects alone');
    }
    if (Math.abs(cueSame / cueFull - 1) > .02) {
      failures.push('mix: the Music slider moved the effects (' + Math.round(cueSame / cueFull * 100) + '%)');
    }
    if (Math.abs(barSame / barFull - 1) > .02) {
      failures.push('mix: the Effects slider moved the music (' + Math.round(barSame / barFull * 100) + '%)');
    }
    console.log('mix: mixer            music 50% -> bed ' + Math.round(rBar * 100) + '%, effects ' +
      Math.round(rCue * 100) + '%; effects 50% -> cue ' + Math.round(rCue * 100) + '%, music ' +
      Math.round(barSame / barFull * 100) + '%');
  }

  console.log('mix: section          voices   peak       mean   grMax    swing   grDuty');
  const profile = {};
  let dropItems = [], dropPeak = null;
  [['groove', 0, 8], ['break', 8, 4], ['build', 12, 4], ['drop', 16, 12], ['outro', 28, 4]].forEach(part => {
    mixDrain();
    s.render(part[1], part[2], clock + 100);
    const items = mixVoices(mixDrain());
    if (!items.length) { failures.push('mix: the ' + part[0] + ' section rendered no voices'); return; }
    const peak = mixPeak(items);
    const mean = mixMean(items);
    const gr = mixGr(items);
    profile[part[0]] = { db: mean.db, peak: peak.db, voices: items.length, sum: Math.round(mean.sum * 1000),
      grMax: gr.max, grMean: gr.mean, grSwing: gr.swing, grDuty: gr.duty };
    if (part[0] === 'drop') { dropItems = items; dropPeak = peak; }
    console.log('mix:   ' + (part[0] + '            ').slice(0, 12) + ('      ' + items.length).slice(-7) +
      '  ' + ('       ' + mixShow(peak.db)).slice(-9) + 'dB' + ('        ' + mixShow(mean.db)).slice(-9) +
      'dB' + ('     ' + gr.max.toFixed(1)).slice(-6) + 'dB' + ('     ' + gr.swing.toFixed(1)).slice(-6) +
      'dB' + ('        ' + Math.round(gr.duty * 100) + '%').slice(-7));
  });

  if (mixUnrouted > 0) {
    failures.push('mix: ' + mixUnrouted + ' voices have no measurable path to the master bus');
  }
  const waves = globalThis.__audioWaves();
  const nearDuty = d => waves.some(w => Math.abs(w.duty - d) < .03);
  if (!waves.length) failures.push('mix: no duty-cycle pulse wave was built');
  else {
    if (!nearDuty(.25)) failures.push('mix: the 25% chip-lead wave is missing');
    if (!nearDuty(.125)) failures.push('mix: the 12.5% nasal wave is missing');
  }
  const chips = mixNodes().filter(n => n instanceof FOsc && n.periodicWave);
  if (chips.length < 50) failures.push('mix: only ' + chips.length + ' voices used a duty-cycle wave');
  const shapers = mixNodes().filter(n => n instanceof FWave);
  const fresh = shapers.length - shapersBefore;
  if (fresh < 1) failures.push('mix: the music built no dirt stage (' + shapers.length + ' shapers, ' +
    shapersBefore + ' before the music started)');
  shapers.forEach(sh => {
    const curve = sh.curve;
    if (!curve || curve.length < 64) failures.push('mix: a dirt shaper has no curve');
    else if (Math.abs(curve[0]) > .95 || Math.abs(curve[curve.length - 1]) > .95) {
      failures.push('mix: a dirt curve is not normalised');
    }
    const guards = mixNodes().filter(n => n instanceof FFilter && n.outs.indexOf(sh) >= 0);
    if (!guards.length) {
      failures.push('mix: nothing filters the dirt input, so its harmonics reach the mids');
    } else {
      guards.forEach(g => {
        if (!(g.frequency.value <= 1200)) {
          failures.push('mix: the dirt pre-filter sits at ' + Math.round(g.frequency.value) +
            'Hz, so clipped mids leak through');
        }
      });
    }
  });

  const dirty = dropItems.filter(x => x.shaped);
  if (!dirty.length) failures.push('mix: no voice is going through the dirt stage');
  else {
    dirty.forEach(x => {
      if (x.kind !== 'tone') failures.push('mix: a noise voice is going through the dirt stage');
      else if (x.f && x.f > 500) {
        failures.push('mix: a voice at ' + Math.round(x.f) + 'Hz is going through the dirt stage');
      }
    });
  }

  const leadOf = idx => {
    mixDrain();
    s.render(idx, 1, clock + 300);
    return mixVoices(mixDrain())
      .filter(x => x.kind === 'tone' && x.f && x.f >= 220 && x.f <= 1400)
      .map(x => Math.round(x.f))
      .sort((a, b) => a - b);
  };
  const dropA = leadOf(16);
  const dropB = leadOf(24);
  if (dropA.length < 8) failures.push('mix: the drop has no upper voices');
  else if (dropA.join(',') !== dropB.join(',')) {
    failures.push('mix: bar 16 and bar 24 share a chord but not their upper voices');
  }

  mixDrain();
  s.render(48, 12, clock + 200);
  const secondPass = mixVoices(mixDrain());

  if (!profile.groove || !profile.drop || !profile.break || !secondPass.length) {
    failures.push('mix: the section profile is incomplete');
  } else {
    const lift = profile.drop.db - profile.groove.db;
    const rest = profile.groove.db - profile.break.db;
    if (lift < MIX_DROP_LIFT) {
      failures.push('mix: the drop is only ' + lift.toFixed(1) + 'dB above the groove, needs ' + MIX_DROP_LIFT);
    }
    if (rest < MIX_BREAK_DROP) {
      failures.push('mix: the breakdown is only ' + rest.toFixed(1) + 'dB under the groove, needs ' + MIX_BREAK_DROP);
    }
    ['groove', 'break', 'build', 'drop', 'outro'].forEach(name => {
      const part = profile[name];
      if (!part) return;
      if (part.grMax > MIX_MUSIC_GR) {
        failures.push('mix: the ' + name + ' asks the limiter for ' + part.grMax.toFixed(1) +
          'dB of gain reduction, above ' + MIX_MUSIC_GR);
      }
      if (part.grDuty > MIX_MUSIC_DUTY) {
        failures.push('mix: the limiter rides the ' + name + ' for ' + Math.round(part.grDuty * 100) +
          '% of its length, above ' + Math.round(MIX_MUSIC_DUTY * 100) +
          '% — that is the pumping');
      }
    });
    const second = mixMean(secondPass);
    if (secondPass.length === profile.drop.voices && Math.round(second.sum * 1000) === profile.drop.sum) {
      failures.push('mix: the second pass of the drop repeats the first exactly');
    }
    const worstDuty = Object.keys(profile).sort((a, b) => profile[b].grDuty - profile[a].grDuty)[0];
    console.log('mix: section profile: drop +' + lift.toFixed(1) + 'dB over the groove, breakdown ' +
      rest.toFixed(1) + 'dB under it, second pass ' + secondPass.length + ' voices against ' +
      profile.drop.voices + ', limiter rides ' + worstDuty + ' ' +
      Math.round(profile[worstDuty].grDuty * 100) + '% of the time, groove ' +
      Math.round(profile.groove.grDuty * 100) + '%');
    console.log('mix: drop motif: ' + dropA.length + ' upper voices, identical at bar 24 on the same chord');
  }

  const sweep = typeof s.filterEvents === 'function' ? s.filterEvents() : [];
  const opens = sweep.filter(e => e.m === 'setValueAtTime' && e.v <= 500).length;
  const reaches = sweep.filter(e => e.m === 'exponentialRampToValueAtTime' && e.v >= 12000).length;
  if (!opens || !reaches) {
    failures.push('timbre: the build does not open a filter — ' + opens + ' low starts and ' +
      reaches + ' high arrivals, needs both (filter automation is the tension)');
  }

  const barSum = idx => {
    mixDrain();
    s.render(idx, 1, clock + 600);
    return mixPeak(mixVoices(mixDrain())).sum;
  };
  const b13 = barSum(13);
  const b15 = barSum(15);
  if (b13 > 0 && b15 > 0) {
    const dropOut = mixDb(b13) - mixDb(b15);
    if (dropOut < 3) {
      failures.push('mix: the bar before the drop is only ' + dropOut.toFixed(1) +
        'dB under the one before it — the gap that makes the drop land is missing');
    } else {
      console.log('mix: pre-drop gap     bar 15 sits ' + dropOut.toFixed(1) + 'dB under bar 13');
    }
  }

  mixDrain();
  s.render(19, 1, clock + 700);
  const ninthHz = 440 * Math.pow(2, (69 - 69) / 12);
  const hasNinth = mixVoices(mixDrain()).some(v => v.kind === 'tone' && v.f &&
    Math.abs(v.f - ninthHz) < 2);
  if (!hasNinth) {
    failures.push('mix: bar 19 never voices the chord extension — the phrase has no ninth to resolve to');
  }

  const nautAt = (idx, off) => {
    mixDrain();
    s.render(idx, 1, clock + off);
    return mixDrain().filter(v => v.node && v.node._naut).map(v => v.node._naut);
  };
  const nautBreak = nautAt(8, 800);
  const nautMid = nautAt(9, 850);
  const nautDrop = nautAt(16, 900);
  const nautOutro = nautAt(28, 1000);
  const nautGroove = nautAt(3, 1100);
  if (nautBreak.indexOf('foghorn') < 0) {
    failures.push('mix: the breakdown has no foghorn under the hook — the harbour is silent');
  }
  if (nautDrop.indexOf('bell') < 0) {
    failures.push('mix: the drop lands with no ship bell');
  }
  if (nautOutro.indexOf('foghorn') < 0) {
    failures.push('mix: the outro never signs off with the horn');
  }
  if (nautGroove.indexOf('ping') < 0) {
    failures.push('mix: the groove has no sonar ping anywhere in the loop');
  }
  if (nautMid.indexOf('gull') < 0) {
    failures.push('mix: nothing gulls over the breakdown');
  }
  console.log('mix: nautical accents  break ' + (nautBreak.concat(nautMid).join(',') || 'none') +
    ' | drop ' + (nautDrop.join(',') || 'none') + ' | outro ' + (nautOutro.join(',') || 'none'));

  const loud = rows.slice().sort((a, b) => b.db - a.db).slice(0, 2).map(r => r.name);
  if (dropPeak) globalThis.__setAudioTime(dropPeak.at);
  mixDrain();
  loud.forEach(k => s[k]());
  const cueItems = mixVoices(mixDrain());
  s.musicToggle();
  if (s.musicOn()) failures.push('mix: music did not stop');
  if (!cueItems.length) { failures.push('mix: the cue stack made no measurable sound'); return done(null); }

  const floor = typeof s.duckFloor === 'function' ? s.duckFloor() : 1;
  if (floor < .3) {
    failures.push('mix: a cue ducks the music to ' + Math.round(floor * 100) + '% of its level, below 30%');
  }
  const cue = mixPeak(cueItems);
  const under = mixSumAt(dropItems, cue.at);
  const gap = cue.db - mixDb(under);
  const whole = mixPeak(dropItems.concat(cueItems));

  let worst = null;
  rows.forEach(r => { if (!worst || r.db > worst.db) worst = r; });
  if (worst && worst.db > MIX_CEILING) {
    failures.push('mix: ' + worst.name + ' peaks at ' + mixShow(worst.db) + 'dB before the limiter, above the ' +
      mixShow(MIX_CEILING) + 'dB ceiling');
  }
  rows.forEach(r => {
    if (!isFinite(r.db)) failures.push('mix: ' + r.name + ' measured no level');
    if (r.out > 0) failures.push('mix: ' + r.name + ' would leave the limiter above 0 dBFS (' + mixShow(r.out) + ')');
  });
  if (whole.db > MIX_STACK) {
    failures.push('mix: ' + loud.join('+') + ' over the bed peaks at ' + mixShow(whole.db) +
      'dB before the limiter, above the ' + mixShow(MIX_STACK) + 'dB stack ceiling');
  }
  if (mixLimit(whole.db) > 0) {
    failures.push('mix: ' + loud.join('+') + ' over the bed clamps the limiter above 0 dBFS (' +
      mixShow(mixLimit(whole.db)) + ')');
  }
  if (gap < MIX_BED_GAP) {
    failures.push('mix: the music bed is only ' + gap.toFixed(1) + 'dB under ' + loud.join('+') +
      ', needs ' + MIX_BED_GAP);
  }
  if (gap > MIX_BED_OVER) {
    failures.push('mix: the music bed is buried ' + gap.toFixed(1) + 'dB under ' + loud.join('+') +
      ', above the ' + MIX_BED_OVER + 'dB ceiling — the effects stop complementing the music');
  }

  console.log('mix: bed ' + mixShow(bedPeak.db) + 'dB standing, ' + loud.join('+') + ' ' + mixShow(cue.db) +
    'dB over the drop (' + gap.toFixed(1) + 'dB apart), ' + mixShow(whole.db) + 'dB together, ' +
    cueItems.length + ' cue voices against ' + dropItems.length + ' drop voices, duck floor ' +
    Math.round(floor * 100) + '%');
  return done(rows.length + ' effects, worst ' + (worst ? worst.name + ' ' + mixShow(worst.db) : 'none') +
    'dB, bed ' + mixShow(bedPeak.db) + 'dB, gap ' + gap.toFixed(1) + 'dB, stack ' + mixShow(whole.db) +
    'dB, ' + chips.length + ' chip voices, ' + fresh + ' dirt stage, ' + dropA.length + ' drop upper voices');
}

const DANCE_GRID = .25;
const DANCE_PASS = 32;
const DANCE_DISTINCT = 18;
const DANCE_DROP_DISTINCT = 6;
const DANCE_GROOVE_DISTINCT = 3;
const DANCE_KICK = 4;
const DANCE_HAT = 10;
const DANCE_HAT_PATTERNS = 3;
const DANCE_OFFBEAT = 4;
const DANCE_SWING = 3;

function danceSignature(hits){
  return hits.slice().sort((a, b) => (a.b - b.b) || (a.r < b.r ? -1 : a.r > b.r ? 1 : 0))
    .map(x => x.r + '@' + x.b.toFixed(2)).join(' ');
}

async function danceTest(){
  const s = h.SND;
  if (!s) { failures.push('dance: SND missing'); return null; }
  if (!s.on()) s.toggle();
  s.resume();
  s.click();
  mixDrain();
  if (s.musicOn()) s.musicToggle();
  const beat = typeof s.beat === 'function' ? s.beat() : .435;
  const barLen = beat * 4;
  let clock = 900;
  const bars = [];
  for (let i = 0; i < DANCE_PASS; i++){
    clock += barLen + 1;
    globalThis.__setAudioTime(clock);
    const at = clock;
    mixDrain();
    s.render(i, 1, at);
    const seen = new Set();
    const hits = [];
    mixDrain().forEach(v => {
      const role = v.node && v.node._role ? v.node._role : null;
      if (!role) return;
      const b = (v.start - at) / beat;
      if (!(b > -.02) || b > 4.02) return;
      const slot = Math.round(b / DANCE_GRID) * DANCE_GRID;
      const key = role + '@' + slot.toFixed(2);
      if (seen.has(key)) return;
      seen.add(key);
      hits.push({ r: role, b: slot, raw: b });
    });
    bars.push(hits);
  }
  if (!bars.some(b => b.length)) {
    failures.push('dance: no percussion was routed through a role — the arrangement is silent or untagged');
    return null;
  }

  const isBack = b => Math.abs(b - 1) < .01 || Math.abs(b - 3) < .01;
  const isOff = b => Math.abs(b % 1 - .5) < .01;
  const isGrid8 = b => Math.abs(b * 2 - Math.round(b * 2)) < .01;

  const profile = {};
  let worst = null;
  const sections = [['groove', 0, 8], ['break', 8, 12], ['build', 12, 16], ['drop', 16, 28], ['outro', 28, 32]];
  sections.forEach(sec => {
    const name = sec[0];
    const slice = bars.slice(sec[1], sec[2]).filter(h => h.length);
    if (!slice.length) return;
    const sigs = slice.map(danceSignature);
    const p = {
      bars: slice.length,
      distinct: new Set(sigs).size,
      kick: slice.reduce((n, h) => n + h.filter(x => x.r === 'kick').length, 0) / slice.length,
      hat: slice.reduce((n, h) => n + h.filter(x => x.r === 'hat').length, 0) / slice.length,
      off: slice.reduce((n, h) => n + h.filter(x => isOff(x.b) && x.r !== 'tom' && x.r !== 'crash').length, 0) / slice.length,
      back: slice.filter(h => h.some(x => isBack(x.b) && (x.r === 'snare' || x.r === 'clap'))).length,
      sync: slice.reduce((n, h) => n + h.filter(x => !isGrid8(x.b)).length, 0) / slice.length
    };
    profile[name] = p;
    if (!worst || p.distinct < worst.distinct) worst = { name: name, distinct: p.distinct };
  });

  console.log('dance: section        bars  distinct  kick/bar  hat/bar  offbeat  backbeat  off-grid');
  Object.keys(profile).forEach(name => {
    const p = profile[name];
    console.log('dance:   ' + (name + '          ').slice(0, 12) + ('    ' + p.bars).slice(-5) +
      ('        ' + p.distinct).slice(-8) + ('       ' + p.kick.toFixed(2)).slice(-8) +
      ('      ' + p.hat.toFixed(1)).slice(-8) + ('      ' + p.off.toFixed(1)).slice(-8) +
      ('       ' + p.back + '/' + p.bars).slice(-10) + ('        ' + p.sync.toFixed(1)).slice(-9));
  });

  const whole = new Set(bars.filter(h => h.length).map(danceSignature)).size;
  const drop = profile.drop;
  if (!drop) failures.push('dance: the drop rendered no percussion');
  else {
    if (drop.distinct < DANCE_DROP_DISTINCT) {
      failures.push('dance: the drop repeats itself — ' + drop.distinct + ' distinct bars in 12, needs ' +
        DANCE_DROP_DISTINCT);
    }
    if (drop.kick < DANCE_KICK) {
      failures.push('dance: the drop averages ' + drop.kick.toFixed(2) + ' kicks a bar, needs ' + DANCE_KICK);
    }
    if (drop.hat < DANCE_HAT) {
      failures.push('dance: the drop averages ' + drop.hat.toFixed(1) + ' hats a bar, needs ' + DANCE_HAT);
    }
    if (drop.off < DANCE_OFFBEAT) {
      failures.push('dance: the drop has ' + drop.off.toFixed(1) + ' off-beat accents a bar, needs ' +
        DANCE_OFFBEAT);
    }
    if (drop.back < drop.bars) {
      failures.push('dance: ' + (drop.bars - drop.back) + ' of the drop\'s bars have no backbeat');
    }
  }
  const hatKeys = (from, to) => new Set(bars.slice(from, to)
    .map(h => h.filter(x => x.r === 'hat').map(x => x.b.toFixed(2)).sort().join(','))
    .filter(k => k)).size;
  const hatDrop = hatKeys(16, 28);
  const hatGroove = hatKeys(0, 8);
  if (hatDrop < DANCE_HAT_PATTERNS) {
    failures.push('dance: the drop only uses ' + hatDrop + ' hat patterns, needs ' + DANCE_HAT_PATTERNS +
      ' — every bar is the same hat');
  }
  const swung = [];
  bars.forEach(h => h.filter(x => x.r === 'hat').forEach(x => {
    const g16 = Math.round(x.raw * 4);
    if (Math.abs(g16) % 2 === 1) swung.push((x.raw * 4 - g16) * .25 * beat * 1000);
  }));
  const swing = swung.length ? swung.reduce((a, b) => a + b, 0) / swung.length : 0;
  if (swing < DANCE_SWING) {
    failures.push('dance: the 16th hats sit ' + swing.toFixed(1) + 'ms off the grid, needs ' +
      DANCE_SWING + 'ms of swing');
  }
  const gro = profile.groove;
  if (gro) {
    if (gro.distinct < DANCE_GROOVE_DISTINCT) {
      failures.push('dance: the groove repeats itself — ' + gro.distinct + ' distinct bars in 8, needs ' +
        DANCE_GROOVE_DISTINCT);
    }
    if (gro.back < gro.bars) {
      failures.push('dance: ' + (gro.bars - gro.back) + ' of the groove\'s bars have no backbeat');
    }
    if (gro.kick < 4) {
      failures.push('dance: the groove averages ' + gro.kick.toFixed(2) + ' kicks a bar, needs 4');
    }
  }
  if (whole < DANCE_DISTINCT) {
    failures.push('dance: only ' + whole + ' distinct bars in a 32-bar pass, needs ' + DANCE_DISTINCT +
      ' — the arrangement is a loop of a loop');
  }
  return 'one pass is ' + whole + ' distinct bars of 32, quietest section ' + worst.name + ' ' +
    worst.distinct + ', ' + hatDrop + ' hat patterns in the drop against ' + hatGroove + ' in the groove, ' +
    swing.toFixed(1) + 'ms of swing, ' +
    (drop ? 'drop ' + drop.distinct + ' bars in 12 with ' + drop.kick.toFixed(2) + ' kicks and ' +
    drop.off.toFixed(1) + ' off-beat accents a bar' : 'drop missing');
}

const TIMBRE_CEILING = 2800;
const TIMBRE_TOP = 6200;

function timbreRow(w){
  let sum = 0, weight = 0, top = 0;
  for (let k = 1; k < w.imag.length; k++){
    const a = Math.abs(w.imag[k]);
    if (!(a > 1e-4)) continue;
    top = k;
    sum += k * a;
    weight += a;
  }
  const fund = w._fund || 0;
  const centroid = weight > 0 ? sum / weight : 0;
  return { duty: w.duty, harm: top, fund: fund, centroid: centroid,
    hz: fund > 0 ? centroid * fund : 0, topHz: fund > 0 ? top * fund : 0 };
}

async function timbreTest(){
  const s = h.SND;
  if (!s) { failures.push('timbre: SND missing'); return null; }
  if (!s.on()) s.toggle();
  s.resume();
  s.click();
  mixDrain();
  if (s.musicOn()) s.musicToggle();
  let clock = 1400;
  const seen = new Set();
  const rows = [];
  for (let i = 0; i < 32; i++){
    clock += 2;
    globalThis.__setAudioTime(clock);
    mixDrain();
    s.render(i, 1, clock);
    mixDrain().forEach(v => {
      const n = v.node;
      if (!(n instanceof FOsc) || !n.periodicWave) return;
      const fund = n.frequency.value;
      if (!(fund > 0)) return;
      const row = timbreRow({ imag: n.periodicWave.imag, duty: n.periodicWave.duty, _fund: fund });
      const key = row.duty.toFixed(3) + '|' + row.harm + '|' + Math.round(fund);
      if (seen.has(key)) return;
      seen.add(key);
      rows.push(row);
    });
  }
  if (!rows.length) { failures.push('timbre: no pulse voice carries a wave and a pitch'); return null; }

  const worst = rows.slice().sort((a, b) => b.hz - a.hz)[0];
  const topHz = rows.slice().sort((a, b) => b.topHz - a.topHz)[0];
  const high = rows.slice().sort((a, b) => b.fund - a.fund)[0];
  console.log('timbre: wave           duty  harmonics  fundamental   centroid   top partial');
  rows.slice().sort((a, b) => b.fund - a.fund).forEach(r => {
    console.log('timbre:   ' + (r.fund.toFixed(0) + 'Hz').padEnd(12) + String(r.duty).padEnd(6) +
      String(r.harm).padStart(9) + (Math.round(r.fund) + 'Hz').padStart(13) +
      (Math.round(r.hz) + 'Hz').padStart(11) + (Math.round(r.topHz) + 'Hz').padStart(14));
  });

  if (worst.hz > TIMBRE_CEILING) {
    failures.push('timbre: the ' + Math.round(worst.fund) + 'Hz voice at duty ' + worst.duty +
      ' has a spectral centroid of ' + Math.round(worst.hz) + 'Hz, above ' + TIMBRE_CEILING +
      ' — that is the twang');
  }
  if (topHz.topHz > TIMBRE_TOP) {
    failures.push('timbre: the ' + Math.round(topHz.fund) + 'Hz voice runs to ' + Math.round(topHz.topHz) +
      'Hz of partials, above ' + TIMBRE_TOP + 'Hz — buzz nobody can hear, on a note everybody can');
  }
  return rows.length + ' pulse waves, highest note ' + Math.round(high.fund) + 'Hz with ' +
    high.harm + ' harmonics, worst centroid ' + Math.round(worst.hz) + 'Hz, top partial ' +
    Math.round(topHz.topHz) + 'Hz';
}

const PERF_BAR_NODES = 200;
const PERF_TICK_NODES = 240;

async function perfTest(){
  const s = h.SND;
  if (!s) { failures.push('perf: SND missing'); return null; }
  if (!s.on()) s.toggle();
  s.resume();
  s.click();
  mixDrain();
  s.musicToggle();
  s.render(0, 1, 1000);
  mixDrain();
  const beat = typeof s.beat === 'function' ? s.beat() : .435;
  const barLen = beat * 4;
  const nodesNow = () => mixNodes().length;
  const rows = [];
  let clock = 2000;
  const sections = [['groove', 0], ['break', 9], ['build', 13], ['drop', 16], ['drop2', 26], ['outro', 28]];
  sections.forEach(sec => {
    clock += barLen + 2;
    globalThis.__setAudioTime(clock);
    mixDrain();
    const n0 = nodesNow();
    s.render(sec[1], 1, clock);
    const voices = mixDrain().length;
    const added = mixNodes().slice(n0);
    const kinds = added.reduce((m, n) => {
      const k = n instanceof FPanner ? 'pan' : n instanceof FFilter ? 'filter' : n instanceof FGain ? 'gain' : 'src';
      m[k] = (m[k] || 0) + 1;
      return m;
    }, {});
    rows.push({ name: sec[0], nodes: nodesNow() - n0, voices: voices, kinds: kinds });
  });
  const sched = typeof s.schedule === 'function' ? s.schedule() : { lookahead: 3.2, guard: 6 };
  const barsPerTick = Math.max(1, Math.min(sched.guard || 1, Math.ceil(sched.lookahead / barLen)));
  const worst = rows.slice().sort((a, b) => b.nodes - a.nodes)[0];
  const burst = worst.nodes * barsPerTick;

  console.log('perf: bar              voices     nodes');
  rows.forEach(r => {
    console.log('perf:   ' + (r.name + '            ').slice(0, 12) + ('     ' + r.voices).slice(-7) +
      ('        ' + r.nodes).slice(-9));
  });
  console.log('perf: worst bar ' + worst.name + ' ' + worst.nodes + ' nodes, ' + barsPerTick +
    ' bars a tick, so the worst tick builds ' + burst + ' nodes');

  if (worst.nodes > PERF_BAR_NODES) {
    failures.push('perf: the ' + worst.name + ' bar builds ' + worst.nodes + ' audio nodes, above ' +
      PERF_BAR_NODES + ' — that is main-thread work the scheduler has to finish in one go');
  }
  mixDrain();
  clock += barLen + 2;
  globalThis.__setAudioTime(clock);
  s.render(16, 1, clock);
  const probe = mixDrain();
  const untearable = probe.filter(v => typeof v.node.onended !== 'function').length;
  if (untearable) {
    failures.push('perf: ' + untearable + ' of ' + probe.length +
      ' voices never register a teardown, so the graph grows for as long as the game plays');
  } else if (probe.length && typeof probe[0].node.onended === 'function') {
    probe[0].node.onended();
    if (probe[0].node.outs && probe[0].node.outs.length) {
      failures.push('perf: a finished voice still holds ' + probe[0].node.outs.length +
        ' connections after its teardown ran');
    }
  }

  if (burst > PERF_TICK_NODES) {
    failures.push('perf: one scheduler tick builds ' + burst + ' nodes (' + worst.nodes + ' x ' +
      barsPerTick + ' bars), above ' + PERF_TICK_NODES + ' — that is the stall that crackles');
  }
  return 'worst bar ' + worst.name + ' ' + worst.nodes + ' nodes and ' + worst.voices + ' voices, ' +
    barsPerTick + ' bars a tick at ' + Math.round(sched.tick || 0) + 'ms, burst ' + burst + ' nodes';
}

async function deedDeckTest() {
  h.startGame([{name:'You', human:true}]);
  await new Promise(r => realSetTimeout(r, 40));
  const s = h.getState();
  const me = s.players[0];
  [1, 3, 5, 6, 8, 9, 12].forEach(i => { s.owner[i] = me.id; });
  s.houses[1] = 2;
  s.houses[3] = 5;
  s.mortgaged[5] = true;
  const html = h.portfolioHTML();
  const decks = (html.match(/class="deck-body"/g) || []).length;
  if (decks !== 4) failures.push('deeds: expected 4 decks, got ' + decks);
  if (!/data-top="1"/.test(html)) failures.push('deeds: missing card markup');
  if (!/2 🏠/.test(html)) failures.push('deeds: house badge missing');
  if (!/HOTEL/.test(html)) failures.push('deeds: hotel badge missing');
  if (!/MORTGAGED/.test(html)) failures.push('deeds: mortgage badge missing');
  const before = h.deedTop();
  if (before['g:brown'] !== 3) failures.push('deeds: brown top should default to last tile, got ' + before['g:brown']);
  h.setDeedTop('g:brown', 1);
  const h2 = h.portfolioHTML();
  const brownDeck = h2.split('data-deck="g:brown"')[1].split('<div class="deck"')[0];
  const tops = [...brownDeck.matchAll(/top:(\d+)px/g)].map(m => Number(m[1]));
  if (tops.join(',') !== '0,40') failures.push('deeds: brown offsets ' + tops.join(','));
  h.cycleDeck('g:brown', 1);
  if (h.deedTop()['g:brown'] !== 3) failures.push('deeds: swipe forward -> ' + h.deedTop()['g:brown']);
  h.cycleDeck('g:brown', 1);
  if (h.deedTop()['g:brown'] !== 1) failures.push('deeds: swipe wraps -> ' + h.deedTop()['g:brown']);
  h.cycleDeck('g:brown', -1);
  if (h.deedTop()['g:brown'] !== 3) failures.push('deeds: swipe back -> ' + h.deedTop()['g:brown']);
  h.cycleDeck('rail', 1);
  if (h.deedTop()['rail'] !== 5) failures.push('deeds: single-card deck moved -> ' + h.deedTop()['rail']);
  return decks + ' decks, swipe cycles + wraps, badges ok';
}

async function offerTest() {
  h.startGame([{ name: 'You', human: true }, { name: 'Cpu', human: false }]);
  await new Promise(r => realSetTimeout(r, 30));
  const st = h.getState();
  const me = st.players[0];
  me.cash = 500;

  const buying = h.offerPurchase(me, 1);
  await new Promise(r => realSetTimeout(r, 10));
  if (!h.offerCardOpen()) { failures.push('offer: no deed card for an unowned street'); return null; }
  if (st.pending !== 'buy') failures.push('offer: pending should be buy, got ' + st.pending);
  const card = h.offerMarkup();
  if (!/Dockside Row/.test(card)) failures.push('offer: card is missing the property name');
  if (!/\$60/.test(card)) failures.push('offer: card is missing the price');
  if (!/fxDeedFace back/.test(card)) failures.push('offer: card has no back face to flip from');
  if (!/data-act="buy"/.test(card)) failures.push('offer: no buy button on the card');
  if (!/data-act="pass"/.test(card)) failures.push('offer: no skip button on the card');
  if (!/1 house/.test(card) || !/Hotel/.test(card)) failures.push('offer: rent ladder missing from the card');
  if (h.actionButtons().some(b => b.act === 'buy')) failures.push('offer: duplicate buy button in the action bar');

  h.act('buy');
  await Promise.race([buying, new Promise(r => realSetTimeout(r, 300))]);
  if (st.owner[1] !== me.id) failures.push('offer: buy did not hand over Dockside Row');
  if (me.cash !== 440) failures.push('offer: buy left cash at ' + me.cash);
  if (h.offerCardOpen()) failures.push('offer: card stayed open after buying');

  me.cash = 10;
  const skipping = h.offerPurchase(me, 3);
  await new Promise(r => realSetTimeout(r, 10));
  const poor = h.offerMarkup();
  if (/data-act="buy"/.test(poor)) failures.push('offer: card offers a buy the player cannot pay for');
  if (!/Need \$50 more/.test(poor)) failures.push('offer: card is missing the shortfall');
  h.act('pass');
  if (h.offerCardOpen()) failures.push('offer: card stayed open after skipping');
  let auctioned = null;
  for (let w = 0; w < 80 && !auctioned; w++) {
    await new Promise(r => realSetTimeout(r, 10));
    auctioned = h.auctionView();
  }
  if (!auctioned) failures.push('offer: skipping did not send the deed to auction');
  else if (auctioned.i !== 3) failures.push('offer: auctioned tile ' + auctioned.i + ' instead of 3');
  h.auctionAnswer('withdraw');
  await Promise.race([skipping, new Promise(r => realSetTimeout(r, 2500))]);
  const cpu = st.players[1];
  if (st.owner[3] !== cpu.id) failures.push('offer: the computer did not take the skipped deed at auction');
  if (me.cash !== 10) failures.push('offer: skip changed the cash to ' + me.cash);
  if (h.sheetOpen()) failures.push('offer: auction sheet left open');

  return 'flip card carries the deed, buy resolves, a shortfall blocks the buy, a skip auctions the deed';
}

async function auctionTest() {
  const wait = ms => new Promise(r => realSetTimeout(r, ms));
  const reset = async (cash, cpuCash) => {
    h.startGame([{ name: 'You', human: true }, { name: 'Cpu', human: false }]);
    await wait(40);
    const st = h.getState();
    st.players[0].cash = cash;
    st.players[1].cash = cpuCash;
    return st;
  };
  const openAuction = async (cash, cpuCash) => {
    const st = await reset(cash, cpuCash);
    const run = h.offerPurchase(st.players[0], 1);
    await wait(10);
    h.act('pass');
    for (let w = 0; w < 120 && !h.auctionView(); w++) await wait(10);
    for (let w = 0; w < 120 && !h.sheetOpen(); w++) await wait(10);
    return { st, run, view: h.auctionView() };
  };

  // 1. A pass opens an auction, and no bid offered can exceed the bidder's cash.
  let { st, run, view } = await openAuction(25, 0);
  let me = st.players[0];
  if (!view) {
    failures.push('auction: passing on a deed did not open an auction');
    return null;
  }
  if (view.i !== 1) failures.push('auction: auctioned tile ' + view.i + ' instead of 1');
  if (view.bid !== 0 || view.leader !== null) failures.push('auction: the opening lot already has a bid');
  if (h.offerCardOpen()) failures.push('auction: the deed card stayed open over the auction');
  if (!h.sheetOpen()) failures.push('auction: the bidder was never shown a sheet');
  const labels = h.sheetButtons().map(b => b.textContent);
  const bidLabels = labels.filter(t => /^Bid \$/.test(t));
  if (!bidLabels.length) failures.push('auction: no bid buttons; buttons=' + JSON.stringify(labels));
  if (!bidLabels.some(t => t === 'Bid $10')) failures.push('auction: no opening bid of $10; buttons=' + JSON.stringify(bidLabels));
  bidLabels.forEach(t => {
    const n = Number(String(t).replace(/[^0-9]/g, ''));
    if (n > me.cash) failures.push('auction: a bid button offers ' + t + ' against $' + me.cash);
  });
  if (!labels.some(t => /No bid/.test(t))) failures.push('auction: no way to decline the opening bid');

  // A bid above the bidder's cash is refused, not honoured.
  h.auctionAnswer({ bid: 9999 });
  await Promise.race([run, wait(3000)]);
  if (st.owner[1] !== null) failures.push('auction: an unaffordable bid took the deed');
  if (me.cash !== 25) failures.push('auction: a refused bid moved cash to ' + me.cash);
  if (st.auction !== null) failures.push('auction: the auction state outlived the auction');
  if (st.pending === 'auction') failures.push('auction: the game stayed stuck on the auction prompt');
  if (h.sheetOpen()) failures.push('auction: the sheet stayed open after the auction');

  // 2. Nobody bids: the deed stays with the bank.
  ({ st, run, view } = await openAuction(500, 0));
  me = st.players[0];
  if (!view) failures.push('auction: no auction for the unsold case');
  else {
    h.auctionAnswer('withdraw');
    await Promise.race([run, wait(3000)]);
    if (st.owner[1] !== null) failures.push('auction: a deed nobody bid on was sold anyway');
    if (me.cash !== 500) failures.push('auction: withdrawing on the opening bid moved cash to ' + me.cash);
    if (st.auction !== null) failures.push('auction: the auction state outlived an unsold lot');
  }

  // 3. A lone bid at the opening figure wins and pays exactly that.
  ({ st, run, view } = await openAuction(500, 0));
  me = st.players[0];
  if (!view) failures.push('auction: no auction for the lone-bid case');
  else {
    h.auctionAnswer({ bid: view.minBid });
    await Promise.race([run, wait(4000)]);
    if (st.owner[1] !== me.id) failures.push('auction: the only bid did not take the deed');
    const paid = 500 - me.cash;
    if (paid !== view.minBid) failures.push('auction: winning bid charged ' + paid + ' instead of ' + view.minBid);
    if (!st.log.some(l => /won .* at auction for/.test(l))) failures.push('auction: the win was not logged');
  }

  // 4. A computer player takes the deed the human withdraws from, within its own valuation.
  ({ st, run, view } = await openAuction(500, 200));
  me = st.players[0];
  const cpu = st.players[1];
  if (!view) failures.push('auction: no auction with a funded computer player');
  else {
    const cap = h.auctionValue(cpu, 1);
    h.auctionAnswer('withdraw');
    await Promise.race([run, wait(4000)]);
    if (st.owner[1] !== cpu.id) failures.push('auction: the computer did not take the deed the human passed on');
    const paid = 200 - cpu.cash;
    if (!(paid > 0 && paid <= cap)) failures.push('auction: the computer paid ' + paid + ' against a valuation of ' + cap);
    if (me.cash !== 500) failures.push('auction: withdrawing cost the human ' + (500 - me.cash));
  }

  // 5. An auction in flight never reaches a save.
  ({ st, run, view } = await openAuction(500, 0));
  if (!view) failures.push('auction: no auction to check the save against');
  else {
    if (!st.auction) failures.push('auction: no auction state while bids are open');
    h.slots.save('s1');
    const back = h.slots.load('s1');
    if (!back) failures.push('auction: a save taken during an auction could not be loaded');
    else {
      if (back.auction !== null) failures.push('auction: a save kept a live auction');
      if (back.pending !== null) failures.push('auction: a save kept a live prompt');
    }
    h.slots.del('s1');
    h.auctionAnswer('withdraw');
    await Promise.race([run, wait(3000)]);
  }

  return 'a pass auctions the deed, bids stay inside cash, the last bidder pays, an empty auction leaves the deed with the bank, saves carry no auction';
}



async function personaTest() {
  const keys = h.PERSONA_ORDER.slice();
  if (keys.length !== 6) failures.push('personas: expected six named opponents, got ' + keys.length);
  const names = keys.map(k => h.PERSONAS[k].name);
  if (new Set(names).size !== names.length) failures.push('personas: two opponents share a name');
  const sigs = {};
  keys.forEach(k => {
    const p = h.PERSONAS[k];
    const sig = [p.buy, p.stray, p.buildReserve, p.maxHouse, p.focus, p.bail, p.auctionMult,
      p.auctionStyle, p.accept, p.cashCap, p.deny, p.railBias, p.guardSet, p.mortgageToBuy, p.stayLate].join('/');
    if (sigs[sig]) failures.push('personas: ' + p.name + ' plays the same game as ' + sigs[sig]);
    sigs[sig] = p.name;
  });

  h.startGame(keys.map(() => ({ name: '', human: false })));
  await new Promise(r => realSetTimeout(r, 60));
  const st = h.getState();
  if (!st) { failures.push('personas: no state after seating six computers'); return null; }
  if (st.players.length !== 6) failures.push('personas: seated ' + st.players.length + ' of 6');
  if (st.players.some(p => p.human)) failures.push('personas: a watch game seated a human');
  keys.forEach((k, i) => {
    if (st.players[i] && st.players[i].key !== k) {
      failures.push('personas: seat ' + i + ' is ' + st.players[i].key + ' not ' + k);
    }
  });
  if (new Set(st.players.map(p => p.name)).size !== 6) failures.push('personas: the six seats do not carry six names');

  const brown = h.TILES.map((t, i) => t.g === 'brown' ? i : -1).filter(i => i >= 0);
  const [d, e] = brown;
  const quote = [];
  st.players.forEach(p => {
    for (let i = 0; i < 40; i++) { st.owner[i] = null; st.houses[i] = 0; st.mortgaged[i] = false; }
    st.owner[d] = p.id;
    st.owner[e] = st.players[(p.id + 1) % st.players.length].id;
    let cash = 0;
    while (cash < 900 && !h.tradeAcceptable(p, [], cash, [d], 0)) cash += 5;
    quote.push({ name: p.name, cash });
  });
  if (new Set(quote.map(q => q.cash)).size < 4) {
    failures.push('personas: the six quote the same price for the same deed · ' +
      quote.map(q => q.name + ' $' + q.cash).join(', '));
  }
  if (quote.some(q => q.cash >= 900)) failures.push('personas: an opponent would never sell a set-completing deed');

  const stuck = new Set();
  const seeds = 6;
  const realRandom = Math.random;
  const runs = [];
  let peakHouse = 0;
  let traded = 0;
  let sets = 0;
  let out = 0;
  try {
    for (let g = 0; g < seeds; g++) {
      let x = ((g + 1) * 2654435761) >>> 0;
      Math.random = () => (x = (x * 1664525 + 1013904223) >>> 0) / 4294967296;
      h.startGame(keys.map(() => ({ name: '', human: false })));
      await new Promise(r => realSetTimeout(r, 30));
      const live0 = h.getState();
      if (!live0) { failures.push('personas: no state for seed ' + g); return null; }
      live0.roundLimit = 45;
      const t0 = h.trades();
      let gameSets = 0;
      const s = await pump('personas#' + g, 200000, live => {
        ['roll', 'buy', 'jail', 'again', 'endturn', 'trade'].forEach(k => {
          if (live.pending === k) stuck.add(k);
        });
        live.houses.forEach(n => { if (n > peakHouse) peakHouse = n; });
        let full = 0;
        live.players.forEach(pl => {
          const cnt = {};
          live.owner.forEach((o, i) => {
            const grp = h.TILES[i].g;
            if (grp && o === pl.id) cnt[grp] = (cnt[grp] || 0) + 1;
          });
          Object.keys(cnt).forEach(grp => {
            if (cnt[grp] === h.TILES.filter(t => t.g === grp).length) full++;
          });
        });
        if (full > gameSets) gameSets = full;
      });
      if (!s) return null;
      const t = h.trades() - t0;
      const ousted = s.players.filter(pl => pl.bankrupt).length;
      traded += t;
      sets += gameSets;
      out += ousted;
      runs.push('r' + s.round + ' t' + t + ' sets' + gameSets + ' out' + ousted);
    }
  } finally {
    Math.random = realRandom;
  }
  ['roll', 'buy', 'jail', 'again', 'endturn', 'trade'].forEach(k => {
    if (stuck.has(k)) failures.push('personas: six computers stopped for a human prompt (' + k + ')');
  });
  if (traded < 4) failures.push('personas: six games of six computers produced only ' + traded + ' trades');
  if (sets < 6) failures.push('personas: six games completed only ' + sets + ' colour groups between them');
  if (out < 3) failures.push('personas: only ' + out + ' players went bankrupt across six games');
  if (peakHouse < 2) failures.push('personas: nobody built two houses across six games');
  return 'six seats, six policies, ' + quote.map(q => q.name + ' $' + q.cash).join(', ') +
    ', six seeded six-handed games: ' + runs.join(' ') + ', ' + traded + ' trades, ' + sets +
    ' sets formed, ' + out + ' bankruptcies, ' + peakHouse + ' peak houses';
}

async function runGame(tag, cfg, maxTicks, sample) {
  h.startGame(cfg);
  return pump(tag, maxTicks, sample);
}

async function runFromStartButton(tag, maxTicks) {
  if (!h.sheetOpen()) { failures.push(`${tag}: setup sheet not open at boot`); return null; }
  const btns = h.sheetButtons();
  const start = btns.find(b => /Start game/.test(b.textContent || ''));
  if (!start) {
    failures.push(`${tag}: no Start game button; buttons=${JSON.stringify(btns.map(b => b.textContent))}`);
    return null;
  }
  start.onclick();
  await new Promise(r => realSetTimeout(r, 30));
  if (!h.isRunning()) { failures.push(`${tag}: pressing Start game did not begin the game`); return null; }
  if (h.sheetOpen()) failures.push(`${tag}: setup sheet still open after Start`);
  const actions = h.actionButtons();
  if (!actions.length) failures.push(`${tag}: empty action bar after start`);
  const roll = actions.find(a => a.act === 'roll');
  if (!roll) failures.push(`${tag}: no roll button on first human turn; actions=${JSON.stringify(actions)}`);
  audit(tag, h.getState());
  return pump(tag, maxTicks);
}

async function onlineTest() {
  const sdp = 'v=0\r\no=- 4611731400430051336 2 IN IP4 127.0.0.1\r\n' +
    'a=candidate:1 1 udp 2130706431 192.168.1.5 54321 typ host generation 0\r\n'.repeat(40);
  const packed = await h.packCode(sdp);
  const back = await h.unpackCode(packed);
  if (back !== sdp) failures.push('online: a pairing code did not round-trip');
  if (packed.length >= sdp.length) failures.push('online: a pairing code did not compress (' + packed.length + ' of ' + sdp.length + ')');
  if (/[^A-Za-z0-9_-]/.test(packed)) failures.push('online: a pairing code carries characters that a share sheet would break');

  h.startGame([{ name: 'You', human: true }, { name: 'Guest', human: true }, { name: 'Cpu', human: false }]);
  await new Promise(r => realSetTimeout(r, 40));
  const st = h.getState();

  const sent = [];
  h.NET.close();
  h.NET.role = 'host';
  h.NET.peerSeat = 1;
  h.NET.ready = true;
  h.NET.ch = { readyState: 'open', send: d => { sent.push(JSON.parse(d)); }, close() {} };

  let ticks = 0;
  while (st.pending !== 'roll' && ticks++ < 600) await new Promise(r => setImmediate(r));
  if (st.pending !== 'roll') { failures.push('online: host never reached a roll prompt'); return null; }
  if (h.owedSeat() !== 0) { failures.push('online: the first prompt should belong to the host seat'); return null; }

  const turnBefore = st.turn;
  h.netOnMessage(JSON.stringify({ t: 'cmd', n: 'roll' }));
  await new Promise(r => realSetTimeout(r, 30));
  if (st.turn !== turnBefore || st.pending !== 'roll') {
    failures.push('online: the host acted on a command that belonged to the guest seat');
  }

  ticks = 0;
  while (ticks++ < 600) {
    await new Promise(r => setImmediate(r));
    if (h.owedSeat() === 1 && st.pending === 'roll') break;
    if (st.pending === 'roll') h.command('roll');
    else if (st.pending === 'buy') h.command('pass');
    else if (st.pending === 'endturn') h.command('end');
    else if (st.pending === 'again') h.command('end');
    else if (st.pending === 'jail') h.command('roll');
    else if (st.pending === 'auction') h.command('withdraw');
    if (h.getSheet()) h.answerSheet(false);
  }
  if (h.owedSeat() !== 1 || st.pending !== 'roll') { failures.push('online: never reached a roll owed to the guest seat'); return null; }

  const snap = h.wireState();
  if (typeof snap.pending !== 'string') failures.push('online: a wire snapshot lost the pending prompt');
  if (JSON.stringify(JSON.parse(JSON.stringify(snap))) !== JSON.stringify(snap)) failures.push('online: a wire snapshot is not JSON-clean');
  sent.length = 0;
  h.netOnMessage(JSON.stringify({ t: 'cmd', n: 'roll', v: undefined }));
  await new Promise(r => realSetTimeout(r, 40));
  if (h.owedSeat() === 1 && st.pending === 'roll') failures.push('online: the host ignored a legal command from the guest seat');

  h.NET.close();
  h.NET.role = 'guest';
  h.NET.seat = 1;
  h.NET.ready = true;
  const out = [];
  h.NET.ch = { readyState: 'open', send: d => { out.push(JSON.parse(d)); }, close() {} };
  h.netOnMessage(JSON.stringify({ t: 'snap', s: snap }));
  await new Promise(r => realSetTimeout(r, 20));

  if (h.command('buy')) failures.push('online: the guest sent a verb its prompt does not allow');
  if (out.length) failures.push('online: the guest transmitted a refused verb');
  const mine = h.command('roll');
  if (!mine) failures.push('online: the guest refused its own legal roll');
  if (!out.length || out[0].t !== 'cmd' || out[0].n !== 'roll') failures.push('online: the guest did not put its roll on the wire');

  h.NET.close();
  return 'pairing code ' + packed.length + ' chars from ' + sdp.length + ', host applied a guest move, guest sent its own';
}

async function commandTest() {
  h.startGame([{ name: 'You', human: true }, { name: 'Cpu', human: false }]);
  await new Promise(r => realSetTimeout(r, 40));
  const st = h.getState();
  let waited = 0;
  while (st.pending !== 'roll' && waited < 400) { await new Promise(r => realSetTimeout(r, 5)); waited += 5; }
  if (st.pending !== 'roll') { failures.push('command: never reached a roll prompt (pending ' + st.pending + ')'); return null; }

  const me = st.players[0];
  const other = st.players[1].id;
  const cashBefore = me.cash;

  if (h.command('buy')) failures.push('command: accepted a buy while a roll was owed');
  if (h.command('bid', 10)) failures.push('command: accepted a bid while a roll was owed');
  if (h.command('accept')) failures.push('command: accepted a trade with no offer open');
  if (h.command('roll', undefined, other)) failures.push('command: accepted a roll from the wrong seat');
  if (st.pending !== 'roll') failures.push('command: a refused command changed the prompt to ' + st.pending);
  if (me.cash !== cashBefore) failures.push('command: a refused command moved cash');
  if (h.owedSeat() !== me.id) failures.push('command: owed seat reads ' + h.owedSeat() + ', expected ' + me.id);

  if (!h.command('roll')) failures.push('command: refused a legal roll');
  await new Promise(r => realSetTimeout(r, 30));

  let games = 0, moves = 0;
  for (let g = 0; g < 2; g++) {
    const cfg = mk(3);
    cfg[0].human = true;
    h.startGame(cfg);
    const t0 = Date.now();
    while (Date.now() - t0 < 30000) {
      await new Promise(r => setImmediate(r));
      const live = h.getState();
      if (!live || live.over) break;
      if (h.fundsOpen()) {
        const fi = h.fundsInfo();
        const holder = live.players[fi.p];
        if (holder.cash >= fi.need) h.fundPay();
        else {
          const opts = h.fundOptions();
          if (opts.length) h.fundApply(opts[0].kind, opts[0].i);
          else h.fundGiveUp();
        }
        continue;
      }
      if (h.getSheet()) { if (h.command('accept')) moves++; continue; }
      if (live.pending === 'auction') {
        const v = h.auctionView();
        if (!v) { failures.push('command: auction pending with no auction state'); break; }
        const bidder = live.players.find(x => x.id === v.turn);
        const acted = bidder && bidder.cash >= v.minBid && Math.random() < 0.55
          ? h.command('bid', v.minBid) : h.command('withdraw');
        if (acted) moves++; else failures.push('command: refused an auction command');
        continue;
      }
      const verb = live.pending === 'roll' ? 'roll'
        : live.pending === 'endturn' ? 'end'
        : live.pending === 'again' ? 'end'
        : live.pending === 'buy' ? 'pass'
        : live.pending === 'jail' ? 'roll' : null;
      if (!verb) continue;
      if (h.command(verb)) moves++;
      else failures.push('command: refused ' + verb + ' while pending was ' + live.pending);
    }
    const fin = h.getState();
    if (!fin || !fin.over) failures.push('command: game ' + g + ' did not finish under the command lane');
    games++;
  }
  return games + ' games and ' + moves + ' commands, refusals held';
}

async function aiTest() {
  const wait = ms => new Promise(r => realSetTimeout(r, ms));
  const reset = st => { for (let i = 0; i < 40; i++) { st.owner[i] = null; st.houses[i] = 0; st.mortgaged[i] = false; } };

  h.startGame([{ name: 'You', human: true, piece: '🚗' }, { name: 'Cpu', human: false, piece: '🐕' },
    { name: 'Cpu2', human: false, piece: '🎩' }]);
  await wait(40);
  const st = h.getState();
  if (!st) { failures.push('ai: no state after start'); return null; }
  const me = st.players[0], cpu = st.players[1];
  if (st.pending !== 'roll') failures.push('ai: human turn should be parked on roll, got ' + st.pending);

  const sky = h.TILES.map((t, i) => t.g === 'sky' ? i : -1).filter(i => i >= 0);
  const [a, b, c] = sky;
  reset(st);
  st.owner[a] = cpu.id;
  st.owner[b] = cpu.id;

  const worth = h.propValue(cpu, c);
  if (!(worth > h.TILES[c].price)) failures.push('ai: the deed that completes a set is valued at ' + worth + ', not above its price');

  cpu.cash = 300;
  if (!h.aiWantsBuy(cpu, c)) failures.push('ai: cpu passed on the deed that completes its set with $300 in hand');
  cpu.cash = 60;
  if (h.aiWantsBuy(cpu, c)) failures.push('ai: cpu reached for a deed with no cash behind it');

  cpu.cash = 130;
  st.owner[a] = null; st.owner[b] = null;
  if (h.aiWantsBuy(cpu, a)) failures.push('ai: cpu spent down to its reserve on a stray deed');

  reset(st);
  st.owner[a] = cpu.id; st.owner[b] = cpu.id; st.owner[c] = cpu.id;
  cpu.cash = 900;
  h.aiInvest(cpu);
  const built = sky.reduce((n, i) => n + st.houses[i], 0);
  if (built < 2) failures.push('ai: cpu with a full set and $900 built only ' + built + ' houses');
  const even = sky.map(i => st.houses[i]);
  if (Math.max(...even) - Math.min(...even) > 1) failures.push('ai: cpu built unevenly ' + JSON.stringify(even));
  if (cpu.cash < 100) failures.push('ai: cpu built itself down to $' + cpu.cash);

  reset(st);
  const poor = sky.reduce((n, i) => n + st.houses[i], 0);
  cpu.cash = 120;
  h.aiInvest(cpu);
  if (sky.reduce((n, i) => n + st.houses[i], 0) !== poor) failures.push('ai: cpu built with no reserve left');

  const brown = h.TILES.map((t, i) => t.g === 'brown' ? i : -1).filter(i => i >= 0);
  const [d, e] = brown;
  reset(st);
  st.owner[d] = cpu.id;
  st.owner[e] = me.id;
  cpu.cash = 900;
  me.cash = 900;
  const deal = h.aiFindTrade(cpu);
  if (!deal) { failures.push('ai: cpu found no trade for the deed it needs'); return null; }
  if (deal.partner !== me.id) failures.push('ai: trade aimed at ' + deal.partner + ' instead of the human');
  if (deal.get.indexOf(e) < 0) failures.push('ai: trade does not ask for ' + e + ' (' + JSON.stringify(deal.get) + ')');
  if (!(deal.giveCash > 0 || deal.give.length)) {
    failures.push('ai: the offer carries no compensation at all for the deed (' + JSON.stringify(deal) + ')');
  }
  const cashFloor = Math.round(h.TILES[e].price * 1.2 * 1.12);
  if (!(deal.giveCash >= cashFloor - 1)) {
    failures.push('ai: the cash on the table is under the deed value + 12% · ' + JSON.stringify(deal));
  }
  const varBefore = cpu.cash;
  const gave = deal.give.slice();
  h.executeTrade(cpu, me, deal);
  if (st.owner[e] !== cpu.id) failures.push('ai: the trade did not hand over the deed');
  if (!(cpu.cash < varBefore) && !gave.length) failures.push('ai: the cpu paid nothing for the deed');

  reset(st);
  st.owner[d] = cpu.id;
  st.owner[e] = me.id;
  cpu.cash = 900;
  me.cash = 900;
  if (h.tradeAcceptable(cpu, [], 80, [d], 0)) {
    failures.push('ai: the cpu still sells the last street of its colour for 1.3x list');
  }
  if (!h.tradeAcceptable(cpu, [], 200, [d], 0)) {
    failures.push('ai: the cpu will not sell a set-completing deed even at 3.3x list');
  }
  const util = h.TILES.findIndex(t => t.t === 'util');
  st.owner[util] = cpu.id;
  st.owner[d] = null;
  if (!h.tradeAcceptable(cpu, [], 250, [util], 0)) {
    failures.push('ai: the cpu will not sell an ordinary deed for a fair price');
  }
  st.owner[util] = null;
  st.owner[d] = cpu.id;

  reset(st);
  st.owner[a] = cpu.id; st.owner[b] = cpu.id; st.owner[c] = me.id;
  st.houses[c] = 1;
  if (h.aiFindTrade(cpu)) failures.push('ai: cpu tried to trade a deed out of a built group');
  st.houses[c] = 0;

  reset(st);
  st.owner[d] = cpu.id; st.owner[e] = me.id;
  cpu.cash = 900; me.cash = 900;
  const offer = h.aiTryTrade(cpu);
  let offered = false;
  for (let k = 0; k < 400 && !offered; k++) {
    await wait(3);
    if (h.getSheet()) offered = true;
  }
  if (!offered) failures.push('ai: no trade offer ever reached the human');
  else {
    if (st.pending !== 'trade') failures.push('ai: a trade offer left pending at ' + st.pending);
    if (!/Trade offer/.test(h.sheetBody() + ' ') && !h.sheetButtons().length) failures.push('ai: the trade sheet has no answer buttons');
    h.answerSheet(true);
  }
  if (await Promise.race([offer.then(() => 'settled'), wait(5000).then(() => 'timeout')]) === 'timeout') {
    failures.push('ai: the offer promise never settled after the human answered · a bare await here exits 0 and silent');
  }
  if (offered && st.owner[e] !== cpu.id) failures.push('ai: accepting the offer did not complete the trade');

  reset(st);
  st.owner[d] = cpu.id; st.owner[e] = me.id;
  cpu.cash = 900; me.cash = 900;
  if (h.tradeAcceptable(me, [], 20, [e], 0)) failures.push('ai: the human takes $20 for a set-completing deed');
  const counter = h.counterDeal(me, { from: cpu.id, partner: me.id, give: [], get: [e], giveCash: 20, getCash: 0 });
  if (!counter) failures.push('ai: a refused price produced no counter-offer');
  else {
    if (!(counter.giveCash > 20)) failures.push('ai: the counter did not raise the price (' + counter.giveCash + ')');
    if (counter.ask !== counter.giveCash - 20) failures.push('ai: the counter does not name the gap it wants closed');
    if (!h.tradeAcceptable(me, [], counter.giveCash, [e], 0)) failures.push('ai: the counter still falls short of the owner price');
    const price = h.partnerAsk(me, [], [e]);
    if (counter.giveCash < price) failures.push('ai: the counter undercuts the owner price (' + counter.giveCash + ' < ' + price + ')');
    if (counter.giveCash > price + 10) failures.push('ai: the counter overpays the owner by more than one bid step');
    if (!(h.setPayoff(cpu, 'brown') > h.TILES[e].price)) failures.push('ai: the cpu prices a complete set at or under one street');
  }
  const keys0 = h.tradeKeys().length;
  const decline = h.aiTryTrade(cpu);
  let refusals = 0;
  let settled = null;
  for (let k = 0; k < 1200 && settled === null; k++) {
    if (h.getSheet()) { h.answerSheet(false); refusals++; }
    settled = await Promise.race([decline.then(() => 'settled'), wait(2).then(() => null)]);
  }
  if (settled !== 'settled') {
    failures.push('ai: a declined offer never settled after refusing ' + refusals + ' sheet(s) · it counts as silent');
  }
  if (h.tradeKeys().length <= keys0) failures.push('ai: a declined offer was not remembered');
  if (h.aiFindTrade(cpu)) failures.push('ai: cpu re-proposed a trade the human just declined');

  reset(st);
  const before = h.trades();
  let houses = 0;
  const realRandom = Math.random;
  let seed = 48271;
  Math.random = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  try {
    await runGame('ai-trades', mk(4), 100000, () => { const m = h.maxHouses(); if (m > houses) houses = m; });
  } finally { Math.random = realRandom; }
  const traded = h.trades() - before;
  if (traded < 1) failures.push('ai: four computers played a whole game without one trade');
  return 'set-completing deeds valued up, reserve kept, ' + built + ' houses built on a full set, ' +
    traded + ' cpu trades in a 4-handed game, offers reach the human';
}

async function doublesTest() {
  const realRandom = Math.random;
  Math.random = () => 0.5;
  try {
    h.startGame([{ name: 'You', human: true, piece: '🚗' }, { name: 'Cpu', human: false, piece: '🐕' }]);
    let ticks = 0;
    let atAgain = false;
    while (ticks++ < 6000) {
      await new Promise(r => realSetTimeout(r, 4));
      const st = h.getState();
      if (!st || !h.isRunning() || st.over) break;
      if (h.getSheet()) { h.answerSheet(true); continue; }
      if (st.pending === 'again') { atAgain = true; break; }
      if (st.pending === 'roll') h.act('roll');
      else if (st.pending === 'buy') h.act('pass');
      else if (st.pending === 'endturn') h.act('end');
      else if (st.pending === 'auction') h.auctionAnswer('withdraw');
    }
    if (!atAgain) { failures.push('doubles: never reached the roll-again state'); return; }
    const btns = h.actionButtons();
    const againBtn = btns.find(b => b.act === 'roll');
    if (!againBtn) failures.push('doubles: no roll-again button; actions=' + JSON.stringify(btns));
    else if (!/again/i.test(againBtn.label)) failures.push('doubles: roll button label wrong: ' + againBtn.label);

    const before = h.getState().players[0].pos;
    h.act('roll');
    let waited = 0;
    while (waited < 400 && h.getState().players[0].pos === before) {
      await new Promise(r => realSetTimeout(r, 20));
      waited += 20;
    }
    const after = h.getState().players[0].pos;
    if (after === before) failures.push(`doubles: tapping Roll again did nothing (pos stayed ${before}, pending=${h.getState().pending})`);
    else console.log(`doubles: re-roll worked, token moved ${before} -> ${after}`);
  } finally {
    Math.random = realRandom;
  }
}

async function fitTest() {
  h.startGame([{ name: 'A', human: false }, { name: 'B', human: false }]);
  await new Promise(r => realSetTimeout(r, 20));
  const infos = h.fitInfo().filter(Boolean);
  if (infos.length < 20) { failures.push('fit: too few label tiles read back: ' + infos.length); }
  let worst = 0;
  infos.forEach(info => {
    if (!info.text || info.i % 10 === 0) return;
    const longest = info.text.split(/\s+/).reduce((a, b) => (b.length > a.length ? b : a), '');
    const widthAtSize = longest.length * 0.56 * info.size;
    const avail = info.tileW - 2.5;
    if (info.size <= 0) failures.push(`fit: no size set for tile ${info.i} (${info.text})`);
    if (widthAtSize > avail + 0.6) failures.push(`fit: "${info.text}" overflows at ${info.size}px (need <= ${avail.toFixed(1)}, got ${widthAtSize.toFixed(1)})`);
    worst = Math.max(worst, widthAtSize / avail);
  });
  const labels = infos.filter(i => i.text && i.i % 10 !== 0 && i.nmEl);
  labels.forEach(info => { info.nmEl.clientWidth = info.horiz ? Math.round(info.tileW * 0.74) : info.tileW; });
  h.fitTileLabels();
  h.fitInfo().filter(Boolean).filter(i => i.text && i.i % 10 !== 0).forEach(info => {
    const longest = info.text.split(/\s+/).reduce((a, b) => (b.length > a.length ? b : a), '');
    const need = longest.length * 0.56 * info.size;
    const room = info.nmW - 2.5;
    if (need > room + 0.6) failures.push(`fit: "${info.text}" ignores its label box · needs ${need.toFixed(1)}px of ${room.toFixed(1)}px, so it wraps mid-word and the tile clips it`);
  });
  const sizes = infos.filter(i => i.text && i.i % 10 !== 0).map(i => i.size);
  console.log('fit: ' + sizes.length + ' labels, smallest=' + Math.min(...sizes).toFixed(2) +
    'px, largest=' + Math.max(...sizes).toFixed(2) + 'px, widest fill=' + worst.toFixed(2) + ' of available');
}

async function lookTest() {
  const sheet = (html.match(/<style>([\s\S]*?)<\/style>/) || [])[1] || '';
  if (!sheet) { failures.push('look: no stylesheet found'); return null; }

  const defined = new Set();
  (sheet.match(/--[\w-]+(?=\s*:)/g) || []).forEach(v => defined.add(v));
  const used = new Set();
  (sheet.match(/var\(\s*(--[\w-]+)/g) || []).forEach(v => used.add(v.replace(/var\(\s*/, '')));
  const fromScript = ['--oc', '--pc', '--dc'];
  const undef = [...used].filter(v => !defined.has(v) && fromScript.indexOf(v) < 0);
  if (undef.length) failures.push('look: stylesheet reads undefined tokens: ' + undef.join(', '));
  const dead = [...defined].filter(v => !used.has(v) && fromScript.indexOf(v) < 0);
  if (dead.length) failures.push('look: tokens defined but never read: ' + dead.join(', '));

  const dark = (sheet.match(/html\[data-theme="dark"\]\{([\s\S]*?)\}/) || [])[1] || '';
  if (!dark) failures.push('look: no dark token block');
  const root = (sheet.match(/:root\{([\s\S]*?)\}/) || [])[1] || '';
  const rootNames = (root.match(/--[\w-]+(?=\s*:)/g) || []);
  const darkNames = (dark.match(/--[\w-]+(?=\s*:)/g) || []);
  const missing = rootNames.filter(v => darkNames.indexOf(v) < 0);
  if (missing.length) failures.push('look: dark theme misses ' + missing.join(', '));

  const frame = (sheet.match(/#board\{[\s\S]*?\}\n/) || [''])[0];
  ['var(--brass)', 'var(--brass-deep)', 'var(--frame-3)'].forEach(t => {
    if (frame.indexOf(t) < 0) failures.push('look: board frame lost its ' + t + ' moulding');
  });
  const tile = (sheet.match(/\.tile\{[\s\S]*?\}/) || [''])[0];
  if (tile.indexOf('var(--tile-sheen)') < 0) failures.push('look: tile faces lost the paper sheen');
  const bar = (sheet.match(/\.tile>\.bar:after\{[\s\S]*?\}/) || [''])[0];
  if (bar.indexOf('160deg') < 0) failures.push('look: group bars lost their bevel');
  const compass = (sheet.match(/#center:before\{[\s\S]*?\}/) || [''])[0];
  if (compass.indexOf('repeating-conic-gradient') < 0) failures.push('look: centre compass ring missing');
  const crest = (sheet.match(/\.tile\.corner>\.cico\{[\s\S]*?\}/) || [''])[0];
  if (crest.indexOf('var(--brass-2)') < 0) failures.push('look: corner crest lost its brass bezel');
  const house = (sheet.match(/\.houses i\{[\s\S]*?\}/) || [''])[0];
  if (!/width:5px/.test(house)) failures.push('look: house markers shrank below 5px');

  const infinite = (sheet.match(/animation\s*:\s*([\w-]+)[^;}]*infinite/g) || []).map(d => d.replace(/animation\s*:\s*/, '').split(/\s+/)[0]);
  const painted = [];
  infinite.forEach(name => {
    const block = (sheet.match(new RegExp('@keyframes\\s+' + name + '\\s*\\{([\\s\\S]*?)\\}\\s*\\}')) || [])[1];
    if (!block) { failures.push('look: the infinite animation ' + name + ' has no keyframes'); return; }
    const props = new Set((block.match(/[{;]\s*([a-z-]+)\s*:/g) || []).map(p => p.replace(/[{;:]\s*/g, '')));
    props.forEach(prop => { if (prop !== 'opacity' && prop !== 'transform') painted.push(name + ' animates ' + prop); });
  });
  if (painted.length) {
    failures.push('look: infinite animation repaints every frame instead of compositing: ' + painted.join(', '));
  }

  return defined.size + ' tokens on both looks, board moulding, tile sheen, compass ring, brass crests, ' +
    infinite.length + ' infinite animations all compositor-only';
}

async function housesTest() {
  h.startGame([{ name: 'You', human: true, piece: '🚗' }, { name: 'Cpu', human: false, piece: '🐕' }]);
  await new Promise(r => realSetTimeout(r, 20));
  const st = h.getState();
  const me = st.players[0];
  st.owner[1] = 0; st.owner[3] = 0;
  st.houses[1] = 3; st.houses[3] = 3;
  me.cash = 60;

  const pending = h.charge(me, null, 240, 'test rent');
  let waited = 0;
  while (waited < 500 && !h.fundsOpen()) {
    await new Promise(r => realSetTimeout(r, 10));
    waited += 10;
  }
  if (!h.fundsOpen()) { failures.push('houses: no raise-funds screen for a short human player'); return; }
  if (st.houses[1] !== 3 || st.houses[3] !== 3) {
    failures.push(`houses: buildings were sold without asking (got ${st.houses[1]} / ${st.houses[3]})`);
  }

  const opts = h.fundOptions();
  if (!opts.length) { failures.push('houses: raise-funds screen offered nothing to sell'); return; }
  const target = opts[0];
  if (target.kind !== 'sell') failures.push('houses: first option should be selling a house, got ' + target.kind);
  h.fundApply(target.kind, target.i);
  await new Promise(r => realSetTimeout(r, 20));
  const afterOne = st.houses[target.i];
  if (afterOne !== 2) failures.push(`houses: one sell should leave 2 houses on tile ${target.i}, got ${afterOne}`);
  if (st.houses[target.i === 1 ? 3 : 1] !== 3) failures.push('houses: selling one deed disturbed the other');

  let guard = 0;
  while (h.fundsOpen() && guard++ < 60) {
    const fi = h.fundsInfo();
    if (me.cash >= fi.need) { h.fundPay(); break; }
    const o = h.fundOptions();
    if (!o.length) { h.fundGiveUp(); break; }
    h.fundApply(o[0].kind, o[0].i);
    await new Promise(r => realSetTimeout(r, 10));
  }
  await Promise.race([pending, new Promise(r => realSetTimeout(r, 200))]);
  if (me.cash < 0) failures.push('houses: negative cash after liquidation');
  if (!st.log.some(l => l.indexOf('paid') >= 0)) failures.push('houses: debt was never paid after raising funds');
  if (me.bankrupt) failures.push('houses: player went bankrupt even though assets covered the debt');
  const housesLeft = st.houses[1] + st.houses[3];
  console.log(`houses: one sell -> ${afterOne} left on that street, ended with ${housesLeft} buildings total, cash ${moneyStr(me.cash)}, bankrupt=${me.bankrupt}`);
}

function moneyStr(n) { return '$' + Math.round(n).toLocaleString('en-US'); }

async function fxTest() {
  h.startGame([{ name: 'You', human: true, piece: '🚗' }, { name: 'Cpu', human: false, piece: '🐕' }]);
  await new Promise(r => realSetTimeout(r, 20));
  const st = h.getState();
  const a = st.players[0], b = st.players[1];
  a.cash = 1000; b.cash = 1000;

  const c0 = h.fxCounts();
  await h.charge(a, b, 120, 'fx test rent');
  const c1 = h.fxCounts();
  if (c1.money <= c0.money) failures.push('fx: paying rent produced no money animation');
  if (b.cash !== 1120) failures.push('fx: rent did not reach the payee, cash=' + b.cash);

  a.pos = 38;
  const g0 = h.fxCounts();
  await h.moveAndLand(a, 2);
  if (h.fxCounts().go <= g0.go) failures.push('fx: passing GO produced no bonus animation');
  if (a.cash !== 1080) failures.push('fx: GO salary not paid correctly, cash=' + a.cash + ' (expected 1080)');

  a.pos = 5;
  const j0 = h.fxCounts();
  await h.sendToJail(a);
  if (h.fxCounts().jail <= j0.jail) failures.push('fx: jail produced no animation');
  if (a.pos !== 10 || !a.inJail) failures.push('fx: jail did not move the token to Detention');
  const glyph = h.tokenGlyph(a.id);
  if (glyph.fills.some(f => f === 'both' || f === 'forwards')) {
    failures.push('fx: the jail fade still fills on the token glyph, so the piece stays a blank circle');
  }
  if (!glyph.text) failures.push('fx: the token lost its piece glyph at Detention');

  st.owner.fill(b.id);
  const k0 = h.fxCounts();
  await h.drawCard(a, 'f');
  if (h.fxCounts().card <= k0.card) failures.push('fx: drawing a card produced no card animation');

  const c = h.fxCounts();
  console.log('fx: money=' + c.money + ' go=' + c.go + ' jail=' + c.jail + ' card=' + c.card + ' burst=' + c.burst + ' turn=' + c.turn);
}

const FRAME_IDLE_WRITES = 0;
const FRAME_IDLE_FLUSHES = 0;
const FRAME_STEP_WRITES = 4;
const FRAME_STEP_FLUSHES = 0;

function frameTally(log) {
  return log.reduce((t, e) => {
    t.writes = Math.max(t.writes, e.writes);
    t.classWrites = Math.max(t.classWrites, e.classWrites);
    t.htmlWrites += e.htmlWrites;
    t.reads = Math.max(t.reads, e.reads);
    t.flushes = Math.max(t.flushes, e.flushes);
    t.hidden = t.hidden + (e.htmlWrites > 0 ? 1 : 0);
    return t;
  }, { writes: 0, classWrites: 0, htmlWrites: 0, reads: 0, flushes: 0, hidden: 0 });
}

async function frameTest(){
  h.startGame([{ name: 'You', human: true, piece: '🚗' }, { name: 'Cpu', human: true, piece: '🐕' }]);
  await new Promise(r => realSetTimeout(r, 40));
  const st = h.getState();
  st.owner.fill(1);
  st.players.forEach(p => { p.cash = 9000; });
  const a = st.players[0];

  h.render();
  h.frameClear();
  h.render();
  const idle = frameTally(h.frameLog());
  if (idle.writes > FRAME_IDLE_WRITES) {
    failures.push(`frame: a render with nothing changed still writes the DOM ${idle.writes} time(s), ${idle.classWrites} of them class writes`);
  }
  if (idle.flushes > FRAME_IDLE_FLUSHES) {
    failures.push(`frame: a render with nothing changed forces ${idle.flushes} layout flush(es) with nothing to flush`);
  }

  a.pos = 5;
  h.render();
  h.frameClear();
  a.pos = 6;
  h.render();
  const step = frameTally(h.frameLog());
  if (step.htmlWrites) failures.push(`frame: a single token step rebuilds ${step.htmlWrites} innerHTML block(s) — the chip list and the action bar have not changed`);
  if (step.writes > FRAME_STEP_WRITES) failures.push(`frame: a single token step writes the DOM ${step.writes} time(s), budget is ${FRAME_STEP_WRITES}`);
  if (step.flushes > FRAME_STEP_FLUSHES) failures.push(`frame: a single token step forces ${step.flushes} layout flush(es), budget is ${FRAME_STEP_FLUSHES}`);

  a.pos = 6;
  h.render();
  h.frameClear();
  await h.moveAndLand(a, 4);
  const walk = frameTally(h.frameLog());
  if (walk.hidden > 1) failures.push(`frame: a four-step walk rebuilds an innerHTML block on ${walk.hidden} renders — only the landing's rent may change the chips`);
  if (walk.flushes > FRAME_STEP_FLUSHES) failures.push(`frame: a four-step walk forces ${walk.flushes} layout flush(es) on one render, budget is ${FRAME_STEP_FLUSHES}`);
  if (walk.writes > FRAME_STEP_WRITES) failures.push(`frame: a four-step walk writes the DOM ${walk.writes} time(s) on one render, budget is ${FRAME_STEP_WRITES}`);

  a.pos = 12;
  st.owner[12] = a.id;
  st.mortgaged[12] = true;
  a.cash = 4321;
  st.pending = 'endturn';
  h.render();
  const cls12 = h.tileClass(12);
  if (cls12.indexOf('owned') < 0) failures.push('frame: the memoised board dropped the owned class');
  if (cls12.indexOf('mort') < 0) failures.push('frame: the memoised board dropped the mortgage class');
  if (cls12.indexOf('here') < 0) failures.push('frame: the memoised board dropped the here ring');
  if (h.tileClass(6).indexOf('here') >= 0) failures.push('frame: the memoised board left the here ring on the last square');
  if (h.chipsHTML().indexOf('4,321') < 0) failures.push('frame: the memoised chips kept the old cash');
  if (h.actionBar().indexOf('End turn') < 0) failures.push('frame: the memoised action bar did not follow the pending state');

  return 'idle render ' + idle.writes + ' writes/' + idle.flushes + ' flushes, token step ' + step.writes +
    ' writes (' + step.classWrites + ' class)/' + step.flushes + ' flush/' + step.reads + ' reads, walk worst ' +
    walk.writes + ' writes/' + walk.flushes + ' flushes, ' + walk.hidden + ' chip rebuild in 4 steps';
}

const JAIL_ANIMS = 44;
const JAIL_BEAT_MS = 150;

async function jailTest(){
  h.startGame([{ name: 'You', human: true, piece: '🚗' }, { name: 'Cpu', human: false, piece: '🐕' }]);
  await new Promise(r => realSetTimeout(r, 40));
  const st = h.getState();
  st.owner.fill(1);
  st.players.forEach(p => { p.cash = 9000; });
  const a = st.players[0];
  a.pos = 5;
  h.render();

  const board = h.boardEl();
  const inner = h.tokenInner(a.id);
  h.jailClear();
  await h.sendToJail(a);

  const log = h.animLog();
  const painted = [];
  log.forEach(an => (an.keyframes || []).forEach(k => Object.keys(k).forEach(prop => {
    if (prop === 'offset' || prop === 'easing') return;
    if (prop !== 'transform' && prop !== 'opacity') painted.push(prop);
  })));
  if (painted.length) {
    failures.push('jail: the police sequence animates paint properties (' + [...new Set(painted)].join(', ') + ') instead of only transform and opacity');
  }

  const shakes = log.filter(an => an.el === board);
  if (!shakes.length) failures.push('jail: the board never reacts to the arrest');
  if (shakes.length > 2) failures.push('jail: ' + shakes.length + ' board shakes in one detention, budget is 2');
  shakes.forEach(an => {
    const frames = JSON.stringify(an.keyframes);
    if (/scale\(/.test(frames)) failures.push('jail: the board shake scales the board, which re-rasterises it every frame');
    if (an.willChange !== 'transform') failures.push('jail: the board shake runs unpromoted (no will-change), so every frame re-rasters all forty squares');
  });

  if (log.length > JAIL_ANIMS) failures.push('jail: the sequence starts ' + log.length + ' animations, budget is ' + JAIL_ANIMS);

  const landings = h.jailLand();
  if (landings.length !== 1) failures.push('jail: the landing fired ' + landings.length + ' times');
  landings.forEach(poses => {
    const own = poses.split(',')[a.id];
    if (own !== '10') failures.push('jail: the landing fired while the player was still on square ' + own + ' — the impact must land after the token arrives');
  });

  const t = h.jailTimeline();
  const fade = log.find(an => an.el === inner);
  if (!fade) {
    failures.push('jail: the token glyph never fades into the car');
  } else {
    const start = fade.options.delay || 0;
    const end = start + (fade.options.duration || 0);
    if (start !== Math.round(t.pickup * t.fxt)) failures.push('jail: the glyph starts leaving at ' + start + 'ms, the car reaches the player at ' + Math.round(t.pickup * t.fxt) + 'ms');
    if (end !== Math.round(t.arrive * t.fxt)) failures.push('jail: the glyph is gone at ' + end + 'ms, the car arrives at ' + Math.round(t.arrive * t.fxt) + 'ms — they must meet');
  }
  if (t.beat < JAIL_BEAT_MS) failures.push('jail: the beat at Detention is ' + t.beat + 'ms, under the ' + JAIL_BEAT_MS + 'ms that reads as deliberate');

  const sheet = (htmlRef.value.match(/<style>([\s\S]*?)<\/style>/) || [, ''])[1];
  ['siren', 'sirenBlue'].forEach(name => {
    const block = (sheet.match(new RegExp('@keyframes\\s+' + name + '\\s*\\{([\\s\\S]*?)\\}\\s*\\}')) || [])[1] || '';
    if (/filter\s*:/.test(block)) failures.push('jail: @keyframes ' + name + ' filters the whole screen every frame (' + name + ')');
    if (/box-shadow\s*:/.test(block)) failures.push('jail: @keyframes ' + name + ' repaints a shadow every frame');
  });

  h.jailDisarm();
  return log.length + ' animations, ' + shakes.length + ' board shake(s) composited, ' + landings.length +
    ' landing after arrival, beat ' + t.beat + 'ms, timeline pickup ' + t.pickup + ' ride ' + t.ride + ' beat ' + t.beat +
    ' tail ' + t.tail + ' (x' + t.fxt + '), glyph hidden ' + Math.round(t.pickup * t.fxt) + '-' + Math.round(t.arrive * t.fxt) + 'ms';
}

const mode = process.argv[2] || 'all';

(async () => {
  let s = null;
  const watchdog = realSetTimeout(() => {
    console.log('FAILURES:\nthe run never finished · an awaited game promise never settled, which exits 0 and silent otherwise');
    process.exit(1);
  }, 900000);
  if (mode === 'all' || mode === 'ui') {
    s = await runFromStartButton('ui-start', 100000);
  }
  if (mode === 'all' || mode === 'fit') {
    await fitTest();
  }
  if (mode === 'all' || mode === 'houses') {
    await housesTest();
  }
  if (mode === 'all' || mode === 'fx') {
    await fxTest();
  }
  if (mode === 'all' || mode === 'cpu') {
    for (let g = 0; g < 6; g++) {
      s = await runGame('cpu4#' + g, mk(4), 100000);
      if (!s) break;
    }
    for (let g = 0; g < 3; g++) {
      s = await runGame('cpu6#' + g, mk(6), 100000);
      if (!s) break;
    }
  }
  if (mode === 'all' || mode === 'ai') {
    const out = await aiTest();
    if (out) console.log('ai: ' + out);
  }
  if (mode === 'all' || mode === 'doubles') {
    await doublesTest();
  }
  if (mode === 'all' || mode === 'money') {
    const out = await moneyTest();
    if (out) console.log('money: ' + out);
  }
  if (mode === 'all' || mode === 'slots') {
    const out = await slotsTest();
    if (out) console.log('slots: ' + out);
  }
  if (mode === 'all' || mode === 'look') {
    const out = await lookTest();
    if (out) console.log('look: ' + out);
  }
  if (mode === 'all' || mode === 'paint') {
    const out = await paintTest();
    if (out) console.log('paint: ' + out);
  }
  if (mode === 'all' || mode === 'cards') {
    const out = await cardsTest();
    if (out) console.log('cards: ' + out);
  }
  if (mode === 'all' || mode === 'haptics') {
    const out = await hapticsTest();
    if (out) console.log('haptics: ' + out);
  }
  if (mode === 'all' || mode === 'settings') {
    const out = await settingsTest();
    if (out) console.log('settings: ' + out);
  }
  if (mode === 'all' || mode === 'sound') {
    const out = await soundTest();
    if (out) console.log('sound: ' + out);
  }
  if (mode === 'all' || mode === 'mix') {
    const out = await mixTest();
    if (out) console.log('mix: ' + out);
  }
  if (mode === 'all' || mode === 'perf') {
    const out = await perfTest();
    if (out) console.log('perf: ' + out);
  }
  if (mode === 'all' || mode === 'frame') {
    const out = await frameTest();
    if (out) console.log('frame: ' + out);
  }
  if (mode === 'all' || mode === 'jail') {
    const out = await jailTest();
    if (out) console.log('jail: ' + out);
  }
  if (mode === 'all' || mode === 'timbre') {
    const out = await timbreTest();
    if (out) console.log('timbre: ' + out);
  }
  if (mode === 'all' || mode === 'dance') {
    const out = await danceTest();
    if (out) console.log('dance: ' + out);
  }
  if (mode === 'all' || mode === 'deeds') {
    const out = await deedDeckTest();
    if (out) console.log('deeds: ' + out);
  }
  if (mode === 'all' || mode === 'offer') {
    const out = await offerTest();
    if (out) console.log('offer: ' + out);
  }
  if (mode === 'all' || mode === 'command') {
    const out = await commandTest();
    if (out) console.log('command: ' + out);
  }
  if (mode === 'all' || mode === 'online') {
    const out = await onlineTest();
    if (out) console.log('online: ' + out);
  }
  if (mode === 'all' || mode === 'auction') {
    const out = await auctionTest();
    if (out) console.log('auction: ' + out);
  }
  if (mode === 'all' || mode === 'personas') {
    const out = await personaTest();
    if (out) console.log('personas: ' + out);
  }
  if (mode === 'all' || mode === 'human') {
    for (let g = 0; g < 6; g++) {
      const cfg = mk(3);
      cfg[0].human = true;
      s = await runGame('human#' + g, cfg, 100000);
      if (!s) break;
    }
  }
  if (s) console.log('last game: survivors=' + s.players.filter(p => !p.bankrupt).length + ' round=' + s.round);
  clearTimeout(watchdog);
  console.log(failures.length ? 'FAILURES:\n' + [...new Set(failures)].slice(0, 20).join('\n') : 'ALL SIMULATIONS PASSED');
  process.exit(failures.length ? 1 : 0);
})();
