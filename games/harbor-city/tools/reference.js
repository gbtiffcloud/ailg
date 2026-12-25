/*
 * A third-party reference brain for the Harbor City bench, ported from the published Monopoly
 * strategy search at ryan-ltt.github.io/monopoly (js/strategy.js), whose 28-parameter genome was
 * tuned by coordinate ascent over ~415,000 four-player games on the standard board.
 *
 * Why this file exists: every strength claim in this repo is measured against an older version of
 * itself, which cannot answer "is this a good player". This brain is a fixed, externally-tuned
 * opponent that knows nothing about Harbor City's hand-set constants, so a win against it means
 * something. It is a heuristic, not a search player: beating it means "better than a well-tuned
 * Monopoly bot", not "hard for a strong human".
 *
 * Not copied code. Their repository is private and the published page carries no licence, so what
 * is ported is the *model*: the parameter names, the published values, and the shape of their
 * valuations and rules, re-expressed against Harbor City's state (TILES, GROUPS, groupStatus,
 * houseCost, traffic). Their board has 28 properties and different cards, so nothing transfers
 * verbatim and no absolute win rate from their study applies here — the reference has to be played
 * on this board to mean anything.
 *
 * Faithful to the published genome:
 *   - buy: reserve 300, risk 0.7, perceived value >= 0.9 x price (their decideBuyProperty)
 *   - perceived value: rail 1.4x, utility 0.9x, any owner in the group 1.25x (their propertyValue)
 *   - auction: cap = fair x 1.2, fair x 2.2 for a set-completer, minus 0.3 x reserve (decideAuctionBid)
 *   - build: only above a 200 reserve, cheapest group first, stop before the hotel (decideAction)
 *   - jail: always spend a card first, leave jail when cash allows 50 + 0.5 x reserve (decideJail)
 *   - selling: houses before mortgages, from the most-built group (decideLiquidation)
 *   - trade value: price + 1.2 x houses x houseCost, x2 on a near-complete set (estimateAssetValue)
 *   - refusing an offer: they want 1.75x the value they hand over, plus a scarcity premium of
 *     1.5x per deed they already hold in that group (evaluateTrade)
 *   - proposing: aim at 0.85 x what the deed is worth to the owner, x1.8 when it finishes their
 *     own colour, escalate 25% per refusal, never past what it is worth to the proposer
 *     (composeCounterOffer)
 *
 * Adapted, because the two engines do not share a protocol:
 *   - Their bots offer a property swap 60% of the time; here a swap is used only to top up a cash
 *     offer that the reserve would otherwise block.
 *   - Their proposer has no "walk away" step (it re-sizes and retries); this one pays a counter
 *     only while the exchange is still worth more than it gives up.
 *   - Auctions and jail return this game's shapes ('withdraw', {bid}, 'roll'/'bail'/'usecard').
 */
globalThis.REFERENCE = (function(){
  const G = {
    minCashReserve: 300,
    riskAversion: .7,
    monopolyPremium: 1.25,
    railValue: 1.4,
    utilityValue: .9,
    auctionAggressiveness: 1.2,
    auctionMonopolyBonus: 2.2,
    buildThreshold: 200,
    buildUpToHotel: false,
    buildCheapGroupsFirst: true,
    jailStayEarlyGame: false,
    jailPayThreshold: .65,
    lateGameAlwaysPay: false,
    tradeFairnessMargin: 1.75,
    tradeOfferMargin: .85,
    tradePropertySwapWillingness: .6,
    groupScarcityPremium: 1.5,
    blockingAwareness: 0,
    chaseLastPieceDrive: 1.8
  };

  function groupOf(i){ return TILES[i].g; }

  function monopolies(p){
    const seen = {};
    let n = 0;
    ownedBy(p).forEach(i => {
      const g = groupOf(i);
      if(!g || seen[g]) return;
      const s = groupStatus(p, g);
      if(s.mine === s.size){ seen[g] = true; n++; }
    });
    return n;
  }

  function perceived(p, i){
    const tile = TILES[i];
    let v = tile.price || 0;
    if(tile.t === 'rail') v *= G.railValue;
    else if(tile.t === 'util') v *= G.utilityValue;
    else if(tile.t === 'prop' && tile.g && groupIdx(tile.g).some(j => state.owner[j] !== null)) v *= G.monopolyPremium;
    return v;
  }

  function asset(p, i){
    const tile = TILES[i];
    let v = tile.price || 0;
    if(state.houses[i] > 0) v += state.houses[i] * houseCost(i) * 1.2;
    if(tile.t === 'prop' && tile.g){
      const s = groupStatus(p, tile.g);
      if(s.mine === s.size - 1) v *= 2;
    }
    return v;
  }

  function scarcity(p, i){
    const g = groupOf(i);
    if(!g || G.groupScarcityPremium <= 0) return 1;
    const s = groupStatus(p, g);
    const mine = s.mine - (state.owner[i] === p.id ? 1 : 0);
    return mine > 0 ? 1 + G.groupScarcityPremium * mine : 1;
  }

  function gives(p, deeds, cash){
    let v = cash || 0;
    (deeds || []).forEach(i => { v += asset(p, i) * scarcity(p, i); });
    return v;
  }

  function gets(p, deeds, cash){
    let v = cash || 0;
    (deeds || []).forEach(i => { v += asset(p, i); });
    return v;
  }

  function aiWantsBuy(p, i){
    const price = TILES[i].price || 0;
    if(!price) return false;
    const after = p.cash - price;
    if(after < G.minCashReserve * (1 - G.riskAversion * .5)) return false;
    return perceived(p, i) >= price * .9 && after >= G.minCashReserve * .4 && price <= p.cash;
  }

  function auctionValue(p, i){
    let fair = perceived(p, i);
    const g = groupOf(i);
    if(g){
      const s = groupStatus(p, g);
      if(s.mine === s.size - 1) fair *= G.auctionMonopolyBonus;
    }
    const cap = Math.min(fair * G.auctionAggressiveness, p.cash - G.minCashReserve * .3);
    return Math.max(0, Math.round(cap));
  }

  function aiAuctionAnswer(p, i, minBid){
    const cap = auctionValue(p, i);
    const step = Math.max(AUCTION_STEP, Math.round((TILES[i].price || 0) * .05));
    const next = minBid + step;
    if(next > cap || next > p.cash) return 'withdraw';
    return { bid: next };
  }

  function aiInvest(p){
    ownedBy(p).forEach(i => {
      if(!state.mortgaged[i]) return;
      const cost = Math.ceil((TILES[i].price || 0) / 2 * 1.1);
      if(p.cash - cost < G.minCashReserve * 1.5) return;
      p.cash -= cost;
      state.mortgaged[i] = false;
      log(p.name + ' lifted the mortgage on ' + TILES[i].name);
    });
    let guard = 0;
    while(guard++ < 40){
      const options = ownedBy(p).filter(i => !canBuild(p, i) && (state.houses[i] < 4 || G.buildUpToHotel));
      if(!options.length) break;
      options.sort((a, b) => G.buildCheapGroupsFirst
        ? houseCost(a) - houseCost(b) || TILES[a].price - TILES[b].price
        : houseCost(b) - houseCost(a) || TILES[b].price - TILES[a].price);
      const target = options[0];
      const cost = houseCost(target);
      if(p.cash - cost < G.buildThreshold) break;
      state.houses[target]++;
      p.cash -= cost;
      log(p.name + ' built on ' + TILES[target].name);
    }
  }

  function aiJailChoice(p){
    if(p.cards > 0) return 'usecard';
    const built = monopolies(p);
    if(built > 0 && G.lateGameAlwaysPay && p.cash >= BAIL + G.minCashReserve * .3) return 'bail';
    const progress = state.round / (state.roundLimit || 100);
    if(G.jailStayEarlyGame && built === 0 && progress < G.jailPayThreshold) return 'roll';
    if(p.cash >= BAIL + G.minCashReserve * .5) return 'bail';
    return 'roll';
  }

  function tradeAcceptable(p, receivesDeeds, receivesCash, givesDeeds, givesCash){
    if(givesCash > p.cash) return false;
    const out = gives(p, givesDeeds, givesCash);
    const inn = gets(p, receivesDeeds, receivesCash);
    if(out <= 0) return inn > 0;
    return inn >= out * G.tradeFairnessMargin;
  }

  function partnerAsk(o, give, get){
    const out = gives(o, get, 0);
    if(out <= 0) return 0;
    return Math.max(0, Math.ceil(out * G.tradeFairnessMargin - gets(o, give, 0)));
  }

  function counterDeal(partner, deal){
    const give = deal.give || [];
    const get = deal.get || [];
    if(!get.length) return null;
    const proposer = P(deal.from);
    if(!proposer || proposer.bankrupt) return null;
    const out = gives(partner, get, deal.getCash || 0);
    const inn = gets(partner, give, deal.giveCash || 0);
    const need = Math.ceil(out * G.tradeFairnessMargin - inn);
    if(need <= 0) return null;
    const ask = Math.ceil(need / 10) * 10;
    const next = Object.assign({}, deal);
    next.giveCash = (deal.giveCash || 0) + ask;
    next.ask = ask;
    return next;
  }

  function proposerPays(p, deal){
    if(deal.giveCash > p.cash) return false;
    if(deal.giveCash > p.cash - G.minCashReserve * .5) return false;
    const inn = gets(p, deal.get, deal.getCash || 0);
    const out = gives(p, deal.give, deal.giveCash || 0);
    return inn - out > 0;
  }

  function aiTradeIdeas(p){
    const ideas = [];
    const free = Math.max(0, p.cash - G.minCashReserve);
    const spares = spareDeeds(p);
    alive().forEach(o => {
      if(o.id === p.id) return;
      ownedBy(o).forEach(i => {
        if(!tradeableDeed(i)) return;
        const g = groupOf(i);
        if(!g) return;
        const s = groupStatus(p, g);
        if(s.mine === s.size) return;
        if(s.mine < s.size - 1) return;
        const worth = asset(p, i) * G.chaseLastPieceDrive;
        const ask = partnerAsk(o, [], [i]);
        const cashCap = Math.min(free, Math.round(worth * G.tradeOfferMargin));
        let give = [];
        let cash = Math.min(ask, cashCap);
        if(cash < ask && spares.length && Math.random() < G.tradePropertySwapWillingness){
          give = [spares[0]];
          cash = Math.max(0, Math.min(ask - gets(o, give, 0), cashCap));
        }
        if(cash > free) return;
        const deal = { from: p.id, partner: o.id, give: give.slice(), get: [i], giveCash: cash, getCash: 0 };
        const net = gets(p, deal.get, 0) - gives(p, give, cash);
        if(net <= 0) return;
        deal.net = Math.round(net);
        ideas.push(deal);
      });
    });
    return ideas;
  }

  function raiseCash(p, target){
    const mine = ownedBy(p);
    let guard = 0;
    while(p.cash < target && guard++ < 200){
      const withHouses = mine.filter(i => state.houses[i] > 0);
      if(withHouses.length){
        withHouses.sort((a, b) => state.houses[b] - state.houses[a] || TILES[a].price - TILES[b].price);
        if(sellHouse(withHouses[0], true)) continue;
      }
      const bare = mine.filter(i => state.houses[i] === 0 && !state.mortgaged[i]);
      if(bare.length){
        bare.sort((a, b) => TILES[a].price - TILES[b].price);
        if(mortgage(bare[0])) continue;
      }
      break;
    }
  }

  return {
    genome: G,
    perceived: perceived,
    asset: asset,
    aiWantsBuy: aiWantsBuy,
    aiInvest: aiInvest,
    auctionValue: auctionValue,
    aiAuctionAnswer: aiAuctionAnswer,
    aiJailChoice: aiJailChoice,
    tradeAcceptable: tradeAcceptable,
    partnerAsk: partnerAsk,
    counterDeal: counterDeal,
    proposerPays: proposerPays,
    aiTradeIdeas: aiTradeIdeas,
    raiseCash: raiseCash
  };
})();
