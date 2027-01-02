# Changelog

All notable changes to **Harbor City** (`games/harbor-city/index.html`) are recorded here.

The game is a single self-contained HTML file: the page, stylesheet and script travel together.
The version below is duplicated in the page's `<meta name="hc-version">` tag and shown in
**Menu → About**, and `tools/check.mjs` fails the build if the two disagree.

Versioning is [semver](https://semver.org/): breaking changes to the save format bump MAJOR,
new player-facing behaviour bumps MINOR, fixes bump PATCH.

## [0.50.1] — 2027-01-02

**Fixed: buying still shook the card no.** The 0.50.0 gain fired at 560 ms — but `fxMoney` had already
shaken the buyer's chip `loss` at 0 ms, and the next render cut the gain's bounce short at ~720 ms. All
that registered was the shake.

- `fxMoney` now takes the payer chip's kind (`fromKind`, default `'loss'`), and the purchase passes
  `'gain'`: the buyer's card plays the happy gain bounce from the first frame — no shake at all, money
  flying to the bank over a celebrating card, matching the rent experience exactly.

Verified headlessly: `check.mjs` passes, the full `harness.js all` suite passes twice, `paint` unchanged.

## [0.50.0] — 2027-01-02


**Buying feels good too.** The player chip already played its happy `chipGain` motion when rent arrived;
buying a property only played the money flying out to the bank — the purchase itself passed in silence.

- **The gain motion now follows the purchase**: when a player buys a deed, their chip plays the same
  happy `gain` animation rent uses, timed at the same 560 ms beat — the cash flies to the bank, then
  the card bounces green with the gain ring. One line in `offerPurchase`, reusing `fxChip`, so calm
  mode and the animation preferences govern it exactly as they govern rent.

Verified headlessly: `check.mjs` passes, the full `harness.js all` suite passes twice, `paint` unchanged.

## [0.49.8] — 2027-01-02


**Loud water, loud birds.** Two rounds of "still too weak" ended in a bigger canvas for both.

- **Splash v3**: the fish SVG grows to a `viewBox 0 0 30 26` and 6.5% of the centre's width. The splash
  is now a double foam patch at the waterline, a 3-stroke cup arc with a 1.8 echo under it, a two-line
  spout, and five droplets up to 1.4 units — nearly triple the ink of v2.
- **Gulls bigger and darker**: the near gull grows 9.5% → 13% of the centre's width, the banking one
  7% → 10%, the high one 5.5% → 8%; the three detailed gulls switch to `--ink-2` (the darker ink) at
  .85–.9 opacity, the distant pair grows to 5.5%/5% and lifts to .5/.45.

Verified headlessly: `check.mjs` passes, the full `harness.js all` suite passes twice, `paint` unchanged.

## [0.49.7] — 2027-01-02


**A splash you can read from across the table.** The 0.49.6 splash was two thin hairline arcs — at board
scale it vanished. It is rebuilt to be unambiguous.

- **Splash v2**: a wide foam ellipse sits at the waterline where the fish breaks the third wave row; two
  thick cup arcs (2.2/1.5 stroke) rise out of it, a two-line spout climbs under the fish's tail, and five
  droplets of varied size scatter around the crest. The fish is re-anchored (`bottom:16%`) so the splash
  lands exactly on the wave row instead of floating below it.
- Everything else about the fish and the flock is unchanged.

Verified headlessly: `check.mjs` passes, the full `harness.js all` suite passes twice, `paint` unchanged.

## [0.49.6] — 2027-01-02


**Feathers and spray.** The gulls were flat arcs with a blob; the fish jumped out of nothing.

- **Gulls v2**: each detailed gull now carries notched primary feather tips at both wingtips, a visible
  far wing behind the near one, a small fan tail, a clearer head and beak — and they sit at .75 opacity
  instead of .5 so they hold their presence against the centre. The two distant marks stay simple.
- **Fish splash**: two stroked splash-cup arcs rise from the waterline where the fish breaks the third
  wave row, with two flung droplets beside them; the fish's own spray droplets stay at the nose. The
  viewBox grows to hold the splash without shrinking the fish.

Verified headlessly: `check.mjs` passes, the full `harness.js all` suite passes twice, `paint` unchanged.

## [0.49.5] — 2027-01-02


**Scale check.** The flock and the fish shrank into the scenery on the live 0.49.4 board; every one of
them grows.

- Gulls: the near detailed gull goes 6% → 9.5% of the centre's width, the banking one 4.5% → 7%, the
  high one 3.5% → 5.5%; the two distant marks grow to 4% and 3.5% and stay faint.
- Fish: the leaping fish grows 3.5% → 5.5%, still breaking the third wave row beside the dice tray.
- Positions nudged so the larger shapes keep their spread across the sky.

Verified headlessly: `check.mjs` passes, the full `harness.js all` suite passes twice, `paint` unchanged.

## [0.49.4] — 2027-01-02

**The flock grows, and something jumps.** Two bare two-arc gulls become five with detail to match,
and a fish breaks the surface by the dice tray.

- **Three detailed gulls**: each carries a second, lighter inner wing line (the feather echo under the
  primaries), a filled body, a head, and a small beak — one large and near, one mid-size banking the
  other way (`scaleX(-1)`), one high and small. Strokes are heavier in the viewBox so the detail reads
  at board scale.
- **Two distant gulls**: the old simple two-arc mark stays, smaller and fainter, for depth — a flock of
  five spread across the sky above the skyline.
- **A leaping fish**: a new `.hc-fish` inline SVG at the third wave row beside the dice tray — filled
  body, forked tail, side fin, a contrast eye, and two droplets trailing the arc of its jump, in
  `--sea` at three-quarters opacity.

Verified headlessly: `check.mjs` passes, the full `harness.js all` suite passes twice, `paint` unchanged.

## [0.49.3] — 2027-01-02

**Bigger skyline, proportional waves.** From the live 0.49.2 board: the skyline strip still read as a
short low band, and the wave pattern — fixed 78×52 pixel tiles in user space — landed differently on
every screen size, clipping rows mid-arc at the band edges.

- **Skyline enlarged**: the band grows from 16% to 22% of the centre's height, scaling the whole
  silhouette — buildings, windows, crane, masts — up ~40%.
- **Waves rebuilt to scale with the board**: `.hc-water` now draws in a `viewBox 0 0 480 160` stretched
  to the band, so the four swell rows are evenly spaced and fully inside the band at every screen size —
  no clipped rows, no drift. Strokes are thicker in proportion (`3.2` units) and the rows fade gently
  with depth (.85/.7/.55/.4) over the wash.

Verified headlessly: `check.mjs` passes, the full `harness.js all` suite passes twice, `paint` unchanged.

## [0.49.2] — 2027-01-02

**Cleaner water, higher-definition skyline.** Two refinements from the live 0.49.1 board: the wave rows
read as patchy bands (three staggered rects with gaps between them), and the silhouette was too low and
too flat to read as a city.

- **Waves continuous**: the swell pattern tile now carries two staggered arc rows inside one 78×52 tile,
  and a single rect fills the whole water band — no rows, no gaps, no fading steps, just an even field of
  swells over the soft wash gradient.
- **Skyline higher definition**: eighteen buildings spanning the full width edge to edge, with much wider
  height variation (warehouse lows to a mid-board tower), plus **lit windows** — a new `--sky-win` token,
  cream daylight glass on the light theme, warm brass-lit windows on the dark one. `--sky` itself is now
  near-opaque (.92/.88) so the silhouette is crisp. The dock crane and both masts with pennants stay.
- The band is taller (14% → 16%) so the taller towers have room.

Verified headlessly: `check.mjs` passes, the full `harness.js all` suite passes twice, `paint` unchanged.

## [0.49.1] — 2027-01-02

**The skyline and the waves get their eyesight back.** Shipped from the live 0.49.0 board: the skyline's
twelve gradient blocks read as a washed-out grey strip, and the water's gradient arcs were too thin and
too faint to survive contact with a screen.

- **Skyline redrawn as SVG**: `.hc-skyline` is no longer twelve flat gradient rectangles but one inline-SVG
  silhouette — stepped rooftops of varied heights, a dock crane with a jib and counterweight, a mast with
  a pennant — in `--sky`, raised from .34/.50 to .58/.68 so it reads as a silhouette, not a smudge.
- **Waves redrawn as SVG**: `.hc-water`'s sub-pixel gradient hatch became an SVG pattern of stroked swell
  arcs (`stroke-width:2.4`), three staggered rows fading with depth over a soft wash. `--sea-line` was
  raised from .36/.40 to .52/.58, which also restores the arcs around the board.
- Paint bench unmoved: the centre's art classes are outside the counted element set, and the boardwrap
  keeps its four gradient operators.

Verified headlessly: `check.mjs` passes, the full `harness.js all` suite passes twice, `paint` unchanged.

## [0.49.0] — 2027-01-02

**The centre becomes a harbour.** The empty cream field behind the logo now carries the game's own nautical
language: a brass compass rose, a skyline on the waterline, and two gulls above it — and the water itself,
in the centre and around the board, stopped being half-circle hatch and became stacked swell arcs.

- **Compass rose**: `.hc-rose`, a 16-point rose (eight long rays, eight short) in the two brass tones at
  very low alpha, radially masked so it fades before the compass ring. Behind the medallion, pointer-dead.
- **Skyline**: `.hc-skyline`, twelve gradient blocks on the waterline — rooftops of varying heights, two
  masts — in a new `--sky` token (deep navy on the light centre, near-black on the dark one, both blocks).
- **Gulls**: two small inline-SVG gulls (the audio track already cried for two; now the picture matches),
  in `--ink-3` at half opacity, one smaller and higher than the other.
- **Waves redrawn**: the scallop hatch — filled half-circles — became outlined arcs of overlapping swells,
  the vintage-chart wave, in both `.hc-water` and the sea around the board. The boardwrap keeps exactly four
  gradient operators, so the paint bench does not move.
- **Rivets were asked for and deferred**: brass corner rivets on every tile would cost +40 a layer against
  8 points of headroom in the 600-layer budget, so they wait for a deliberate budget decision.

Verified headlessly: `check.mjs` passes, the full `harness.js all` suite passes twice, `paint` still reads
592/600 with light at 222, `look` passes on both themes with the new token paired. The rose, skyline and
gulls are centre-only elements outside the bench's list — one-time paint, noted honestly. Not seen on a
rendered phone (AGENTS.md trap 7).

## [0.48.0] — 2027-01-02

**Depth on the flat parts, from the theme's own palette.** The phone showed a flat grey backdrop, flat
tiles, and a big empty cream centre. Everything added is drawn from tokens that already exist — sea wash,
brass, the tiles' own blues — in both themes.

- **Tiles get an age vignette** — one new radial gradient per tile darkening its edges (`.tile` 10→11 paint
  ops, the bench's 550→592 against its 600 ceiling), and the brass keyline inset deepens .14→.22 so each
  face reads as a printed card rather than a flat fill.
- **The sea around the board gets waves**: `#boardwrap` now repeats the same wave hatch the centre's water
  uses (`--sea-wash`), so the board floats on harbour water instead of soft grey (+2 paint).
- **The page gets a vignette** (`body`, one bottom-edge darkening in `--paper-2`) and **the centre gets
  ruled paper** matching the tiles, under its existing brass glow.
- **Honest about the bench**: `body` and `#center` are single elements outside the paint bench's element
  list, so their layers cost real but one-time paint the bench cannot see; the per-tile growth — the kind
  that made phones choppy — is the +40, and it is counted and inside budget.

Verified headlessly: `check.mjs` passes, the full `harness.js all` suite passes twice, `paint` reports
592/600 full with light at 222 (63% cheaper than full, under the 45% share), `look` passes on both themes. Not seen
on a rendered phone (AGENTS.md trap 7).

## [0.47.0] — 2027-01-02

**Crowds stay on their square.** A fan of pieces on one tile used to spread by 88% of a token each, so
three or more walked off their tile and onto the neighbours — six on one square ran half-way across the
row. The fan now compresses to fit the tile.

- **The step is bounded by the tile**: `min(0.88×size, (92% of tile − size) ÷ (crowd − 1))`, floored at 3px.
  A pair on a phone's edge tile overlaps by about two thirds; six pack into the same tile with every
  medallion's rim still showing. Corners, being 1.4fr, compress less.
- **A vertical stagger** alternates each piece ±10% of a token up and down when a tile is shared, so
  overlapping pieces read as a stack of medallions rather than one blob.
- **The active piece sits on top** of its crowd: a guarded per-token z-index (10+idx for the seat whose
  turn it is, 1+idx otherwise), written only when it changes, keeping the frame bench's token-step count
  untouched.

Verified headlessly: `check.mjs` passes, the full `harness.js all` suite passes twice, `frame` still
reports the same per-step write counts. Not seen on a rendered phone (AGENTS.md trap 7).

## [0.46.0] — 2027-01-02

**One feed, in the old feed's clothes.** 0.45.0 put the activity below the board but left the board-centre
status line in place, so every event showed twice, and the new panel wore the player chips' surface style
instead of the status line's glass.

- **The board-centre `#status` line is gone** — element, CSS and the `log()` write. The centre keeps its
  medal, dice and water; nothing else wrote to it, and no tool references it.
- **The feed wears the old line's material**: the same `--glass` background, sea-green ink, emboss
  text-shadow and 9px radius the status line had, in both themes — only bigger (newest line 13.5px, the
  two before it 12px at reduced opacity instead of a grey ink).
- Still writes only on change, still hidden until the first roll, still restored from a save's own log.

Verified headlessly: `check.mjs` passes, the full `harness.js all` suite passes twice, `frame` still
reports zero idle writes. Not seen on a rendered phone (AGENTS.md trap 7).

## [0.45.0] — 2027-01-02

**The activity feed lives below the board now, big enough to read.** The game has always kept a full log
(`state.log`, 120 entries) but surfaced it as one tiny line inside the board centre and a sheet buried in
the menu. The last three entries now sit in their own panel between the board and the player cards — the
band 0.42.0 reclaimed — with the newest line at 14.5px in full ink and the two before it at 12.5px dimmed.

- **`#feed`** is a flex column in the app's flow (`flex:0 0 auto`), so it takes its height before the
  board's wrapper absorbs any leftover, and it hides itself entirely (`#feed:empty`) until the first roll
  is logged.
- **`renderFeed()`** follows the player-chips pattern: build a string, compare, write only on change, so
  `render()` stays free of idle DOM writes and the frame bench is untouched. It runs from `log()` and the
  central `render()`, so loading a save restores the feed from that save's own log.
- **No new colours and no new paint layers beyond the panel's own two** (surface + the shared
  `--sh-1`/sheen tokens); the paint bench's element list is untouched and both themes' 43 tokens hold.

Verified headlessly: `check.mjs` passes, the full `harness.js all` suite passes twice, `frame` still
reports zero idle writes. Not seen on a rendered phone (AGENTS.md trap 7).

## [0.44.0] — 2027-01-02

**The playing pieces grew up, and 0.43.0's panel changes went away.** The request behind 0.43.0 was about the
little brass pieces that travel the board, not the player cards — and its chips truncated every cash line to
"$…", so `index.html` is restored to its 0.42.0 state and the pieces get the size instead.

- **Tokens are half as big again.** `positionTokens` capped a piece at 15px (18 on a corner) and 44% of its
  tile; the caps are now 22px (26 on a corner) and 62% of the tile, so a piece reads at a glance on a phone.
  The font that carries the piece glyph scales with the token (0.8×), so the medallions grow with it.
- **Reverted from 0.43.0:** player chips back to `flex:0 0 auto` at their 0.42.0 sizes (no ellipsis, no
  truncation), dice back to 28–38px, action buttons back to 60px with Trade as a fixed-width ghost, mute
  button back to 42px, app and board-wrap padding back to 5px/6px. The 0.42.0 board-region layout stays.
- **Token paint unchanged:** the piece is the same brass medallion, just bigger; no new colours, no new
  shadow layers, so the paint bench and both themes' 43 tokens are untouched.

Verified headlessly: `check.mjs` passes, the full `harness.js all` suite passes twice, `fit` still caps every
tile label inside its tile. Crowding is the honest trade-off: six pieces on one tile spread wider than the
tile, as they already did — say so on a phone before shipping more (AGENTS.md trap 7).

## [0.43.0] — 2027-01-02

**The reclaimed space carries content, not background.** 0.42.0 gave the leftover height to the board's
region, but on a phone it read as one more soft-grey band. The panels now stretch to claim the width and
the centre's dice grew, so the space is spent on things you look at.

- **Player chips share the full row.** `flex:0 0 auto` → `flex:1 1 0; min-width:96px`: two to four players
  divide the row evenly with no leftover strip, five or six keep the horizontal scroll. Avatar 31→38px with
  the piece glyph 17→21px, name 13→13.5px, cash 14→15px, sub 11.5→12px, padding 9/13→11/12, and every chip
  line now ellipsises instead of overflowing its share.
- **The dice grew into the board's empty centre.** Die 28–38px → 34–46px, tray padding and radius up — the
  most-watched object in the centre is the biggest thing in it.
- **Buttons read as one row.** Action buttons 60→66px tall at 16px, and `.act.ghost` (Trade) now flexes like
  its neighbours instead of sitting small. The mute button 42→50px wide at 18px.
- **The board itself gained width.** App side padding 5→3px and the board wrap's 6→3px hand the board the
  gutters it wasn't using.
- **Still no new paint and no new colours** — sizes, radii and flex only; the 43 tokens on both themes and
  the paint bench are untouched.

Verified headlessly: `check.mjs` passes, the full `harness.js all` suite passes twice, `fit` still caps every
tile label inside its tile and `look` passes on both themes. Claimed from the harness, not a rendered phone
(AGENTS.md trap 7).

## [0.42.0] — 2027-01-02

**The screen is used edge to edge.** On a tall phone the board was already at its width limit, so the whole
bottom third of the screen was an empty band under the Roll button. The leftover height now belongs to the
board's region and the panels around it, instead of pooling at the bottom.

- **`#boardwrap` grows (`flex:1 0 auto`, grow-only, never shrinks).** Whatever height the top bar, the player
  row and the action bar leave unused goes to the board's region, and the board centers itself in it — the
  sea-wash behind the board stretches to fill the gap. Short screens are untouched: with no leftover the
  wrapper is content-sized and the column overflows exactly as before, and the `62dvh` board cap is unchanged.
- **The player chips carry the space instead of the background.** Avatar 27→31px, padding 6/10→9/13,
  name 12→13px, cash 12.5→14px, sub 11→11.5px — the row reads as a panel, not a strip.
- **Action buttons 52→60px tall**, font 14.5→15.5px; the primary's pulse ring follows the new 16px radius.
  Top-bar minis 36→40px. The status line's clamp ceiling 11→12px.
- **No new paint.** Every change is size, spacing and radius; no colour was added, so the 43 tokens on both
  themes are untouched.

Verified headlessly: `check.mjs` passes and the full `harness.js all` suite passes twice. Claimed from the
harness and hand-measured geometry, not from a rendered phone — AGENTS.md trap 7.

## [0.41.1] — 2027-01-01

**Online play actually had no door.** 0.41.0 added the screens but left the entry point behind a menu that
only draws its buttons once a match exists, so a fresh page showed no way in — and starting a local game to find
the entry would then be thrown away by the online game.

- **The setup sheet carries "Play online"** next to "All computer" and "Watch 6", which is where a player who has
  not started anything can actually reach it.
- **The menu carries it unconditionally**, so it stays reachable mid-match as well.

Caught before release rather than by the first person who tried it on a phone.

## [0.41.0] — 2027-01-01

**Play online, two devices, no server.** One player hosts and sends a code, the other pastes it and sends a
reply back, and the two browsers link to each other directly. Nothing is deployed, no account exists, and no
data passes through a third party.

### How the table works

- **Host authority.** The host's browser runs the real game. The guest is a viewer with a voice: it receives a
  snapshot of the state after every change and renders the same board, and its only way to affect the match is
  `command()`, which puts an intent on the wire instead of mutating state. The host validates that intent against
  the seat that owes the answer — the same check a local tap passes through — and applies it.
- **Pairing is two codes, not a lobby.** `netHostOffer()` builds an offer, waits for ICE gathering to settle,
  compresses the SDP with `deflate-raw` and writes it as base64url. A 2,929-character SDP becomes a
  **168-character** code, short enough to send in a message. The guest answers the same way and the host accepts
  the reply.
- **Computers fill the table.** Pick 2, 3, 4 or 6 seats and the first two are the humans; the rest are the six
  personas. A two-player lobby is still a two-seat game with nobody to trade with, so four is the default.
- **Trade offers reach the far seat.** When the host opens a trade sheet addressed to the guest, the sheet is
  sent over the wire instead of drawn, and the host's `askSheet` promise settles when the guest's accept or
  decline comes back through `command()`.
- **The guest never autosaves.** `saveGame()` returns early on a guest, so a viewer cannot overwrite the
  autosave of its own single-device game.

### What it does not do, on purpose

- **No TURN server, so no guaranteed reach.** Two browsers behind strict symmetric NAT or a corporate firewall
  will fail to connect, and no code in this file can fix that without infrastructure somebody has to own. Public
  STUN only discovers addresses.
- **Pairing is copy-paste.** A six-character room code needs a rendezvous server; this design has none, so the
  code is long and travels by whatever chat the two players already use. That is the honest cost of needing no
  account and no deploy.
- **A guest cannot start a new game**, and the table ends if the host leaves.
- **Verified headlessly, not on two phones.** The `online` suite proves code round-trip and compaction, that the
  host applies a legal guest command, that it ignores one for the wrong seat, and that the guest both sends and
  refuses correctly — all over a fake transport. It cannot prove real NAT traversal; that needs two devices and
  two people.

### Why `check.mjs` is untouched

The rule is "no `fetch`, no `XMLHttpRequest`, no external URLs". None of this uses them: `RTCPeerConnection` is
not a fetch, `CompressionStream` is in the platform, and the STUN entries are `stun:` URIs, which the absolute-URL
rule does not match. The offline game still runs from a download folder with the radio off.

## [0.40.1] — 2027-01-01

**No player-facing change.** Every human action now enters the game through one validated function, so the
same call can later arrive from a socket instead of a finger.

### What moved

- **`command(name, value, seat)`** is the only way a human action reaches the state machine. `act()`'s verb
  branches, the auction buttons and both trade-offer sheets call it instead of `resolveAction()` and
  `renderSheet()` directly. `ACTION_VERBS` is the table: `roll` · `again` · `endturn` · `buy` · `jail` ·
  `auction` · `trade`.
- **It refuses what the game would have ignored anyway.** A verb that does not belong to the pending prompt
  returns `false` without touching state, and so does a command carrying the wrong seat. `owedSeat()` names the
  seat that owes the answer: the current bidder during an auction, the partner while a trade sheet is open,
  otherwise the player whose turn it is.
- **Trade sheets carry a tag** (`{kind, seat, yes, no}`) so `accept`/`decline` can be validated and answered
  through the lane, including the sheet where the human proposes and the partner answers.
- **`harness.js command`** is the new suite. It proves the refusals — a buy while a roll is owed, a bid with no
  auction, a roll from the wrong seat, none of which may move cash or the prompt — and then plays two seeded
  three-handed games driving **only** `command`.

### Why

This is the seam online multiplayer needs and the only part of it that is backend-agnostic: a network transport
must not be able to invent a move, and it must be able to send one. Nothing here changes how the game plays —
offline play is untouched and the `all` suite is unchanged.

## [0.40.0] — 2026-12-25

**Not published.** This release makes the six *negotiate* instead of dictating deals, repairs the bench that was
supposed to measure it, and makes every deal readable to the whole table. Consent is **stronger**, not weaker:
**2.1–2.5×** the frozen 0.39.0 brain's net worth in a mixed four-seat probe, and ahead in **69–74%** of games.

### The defect it fixes

0.39.0 restored trading, but only the proposer ever spoke. `aiTryTrade` handed a CPU-to-CPU deal straight to
`executeTrade`, skipping the partner's own `tradeAcceptable` check entirely: the receiving seat could not
refuse, could not ask for more, and had no say in the price. A spectator watched offers that were always
accepted. That is not two players dealing; it is one player moving deeds.

### What 0.40.0 changes

- **The partner prices the deal.** `partnerAsk()` computes what an owner needs for its deeds, at its own
  `blockValue` and `acceptMargin`. `aiTradeIdeas` builds offers at that price, so a deal exists only when a
  real spread does.
- **The partner can refuse, and name a price.** `counterDeal()` returns the same deal with the gap closed. The
  proposer takes it only if `proposerPays()` still clears its own edge; otherwise it walks away.
- **Proposers open low.** `OPEN_LOW` (0.72) starts the offer under the ask, so most deals show a haggle in the
  log instead of appearing fully formed.
- **The human gets a second offer.** Decline a CPU's offer and it comes back with more cash if it can afford
  to, then stops.
- **Set-for-set swaps are legal.** The guard that forbade ever handing over a set-completer is gone, priced by
  `setPayoff()` — the rent a completed set earns at three houses over `SET_HORIZON` turns — with `SWAP_TAX`
  charged when the rival's set would out-earn the one you complete.
- **A mutual swap no longer pays the hostage premium twice.** `acceptMargin(p, gives, completes)` charges
  `guardSet` only when the seller hands over a set-completer *without* completing a set of its own. Before,
  both sides of a set-for-set swap paid the hostage premium, so the floor sat at ~5–6× list against a ~3–4×
  ceiling and most of those swaps had no clearing price at all.
- **The whole table hears the whole conversation.** Every offer, counter, walk-away and completed deal is one
  log line naming both seats and what each side believed it was buying. `who()` prints `you` for the human
  seat; `tradeBasket()`, `tradeSets()` and `completesColour()` build the sentences.
- Fixed in passing: `acceptMargin`, `tradeAcceptable`, `spareDeeds` and `tradeableDeed` were each declared
  twice, and a completed CPU-to-CPU trade logged its deeds twice.

### The bench was broken, and this release says so

The first version of `tools/probe.js` reported 0.78× for this change. That number was withdrawn, and the
reason matters more than the number: the bench never dispatched anything. Its frozen brain and its per-seat
wrapper were injected at `const mode = process.argv[2]` in `tools/harness.js`, which sits **2,300 lines after**
the `vm.runInThisContext(...)` call that builds the game. Both injections therefore arrived too late, the game
was built from `script + epilogue + "undefined" + "undefined"`, and every seat ran the working tree's brain
while only the *accounting* split the seats. The tell was that `--control` and a mixed run printed identical
figures to the digit.

Three defects came out of the repair, in order:

1. **The injection point.** The brain and the dispatch are now prepended to the generated harness, before the
   game is built, and the bench refuses to run on a harness that has moved the build line again.
2. **Silent failure.** The dispatch now counts which brain answered every call and prints `hits=old:N,new:M`.
   `--control` must show `new:0` and a non-zero `old`; a mixed run must show both non-zero. A run that seats
   one brain everywhere exits with an error instead of printing a plausible ratio.
3. **Games were not independent.** `tools/harness.js` retains roughly 35 MB per finished game, and unfinished
   turns from the previous game keep running into the next one, which shifts the seeded random stream. Batching
   games into one process changed the ratio (2.49 at `--batch 8`, 1.70 at `--batch 1`, 2.55 at `--batch 4` on
   the same eight seeds). The bench now runs **one game per process** by default; `--batch` is still available
   for a fast look, and its figures are not comparable.

Two checks prove the instrument before any ratio is quoted. The mirror — frozen brain and working tree at the
*same* commit — must equal its own `--control` to the digit, and it does: 0.821 both, with the hit counts
showing that one run split the seats and the other did not. And the control must read near 1.00, because both
halves run one brain: it reads 0.939 (seed 0) and 0.954 (seed 1) at 96 games.

### What consent measures, per seat

Four seats, 96 seeded games, seats alternating, one game per process, the working tree against the frozen
0.39.0 brain (`0817422`). The ratio is divided by its own same-seed control to remove the persona pair:

| | seed 0, 96 games | seed 1, 96 games | seed 0, 192 games |
|---|---|---|---|
| mixed ratio (new ÷ old net worth) | 1.964 | 2.358 | 2.265 |
| control ratio (seat bias, same seeds) | 0.939 | 0.954 | 0.939 |
| **corrected** | **2.09×** | **2.47×** | **2.41×** |
| best seat was a new one | 66/96 (69%) | 71/96 (74%) | 142/192 (74%) |
| mean finishing rank, new vs old | 2.29 vs 2.71 | 2.25 vs 2.75 | 2.24 vs 2.76 |
| trades per game | 3.5 | 3.3 | 3.3 |

Every run repeats to the digit; the two 96-game rows each divide by their own control, and the 192-game row
divides by the seed-0 control.

Read one caveat into that number honestly: part of the gap is that a dictating seat has no defence. It cannot
refuse, so a negotiating opponent extracts from it while losing nothing itself. That is what "consent" means
here, and it is the whole point of the change rather than an artefact of the bench — but it is not evidence
that a table of six consenting players beats a table of five dictating ones.

### The clearing-price fix that changed nothing measurable

`acceptMargin` was the documented suspect for Cass never completing a colour: the buyer caps a set-completing
deed at `max(LAST_PIECE × list, setPayoff())` while the seller asks `blockValue × 1.12 × accept × guardSet`,
roughly 5–6× list against a 3–4× ceiling. Charging `guardSet` once instead of twice on a mutual swap was
supposed to lift the floor to ~3.1–4.5× list, inside the ceiling.

It does not, because mutual swaps are rare: **3 in 12** six-seat games. Paired on the same 192 four-seat seeds,
the change reads 2.319 → 2.265 net-worth ratio, best-seat wins 143 → 142, trades 3.2 → 3.3, peak sets 5.9 →
6.0. That is noise. It is kept because it corrects the model — a swap is not a hostage sale — not because it
scores. The clearing-price gap the handoff predicted is real and still open; the double charge was not what
caused it.

### What the table hears now

Twelve six-seat games, one process each: **42** openings, **40** completed, **32** settled after a named
counter, **2** walked away, **3** mutual swaps. Every completed trade was preceded by an opening line, so the
feed has no unexplained deed movements left. One conversation, as it reads in the log:

```
Fay opens on Ava · North Line + $80 for Juniper Street, Kiln Road · Fay wants the orange set
Ava wants $40 more · the offer is light
Fay walks away · Ava wanted $40 more
```

and a swap, where both sides complete a colour:

```
Eli traded with Dev · gave Bellweather Ave + $330 · got Vantage Point, Crown Harbor · Eli completes the blue set · Dev completes the sky set
```

### What it measures at the table

Same seeds, same bench, six seats, six games, one brain at every seat — 0.39.0 as `--control`, this tree as
the mirror:

| | 0.39.0 | 0.40.0 |
|---|---|---|
| trades per game | 4.5 | 2.2 |
| peak completed colour groups in a game | 5.8 | 3.7 |
| rounds per game | 44.2 | 45.8 |
| bankruptcies over six games | 20 | 13 |

Fewer deals, and the ones that happen are priced rather than dictated. Nobody is going broke to make them
happen: bankruptcies fall by a third.

### Recommendation

0.39.0 stays live until this ships through the release PR. The change is no longer unmeasured, so the question
is no longer "is consent stronger" — it is — but whether the owner wants dictation or negotiation at the
table, which is a product decision, not a strength one.


## [0.39.0] — 2026-12-25

0.38.0 gave Harbor City six opponents and then never measured whether they were any **good**. They were not.
This release is the measurement, the diagnosis, and the repair.

### The verdict on 0.38.0: a 46% regression

A duel bench was built for it — a frozen copy of the 0.37.0 brain lifted out of `git` with `propValue`,
`blockValue`, `aiWantsBuy`, `aiInvest`, `auctionValue`, `aiAuctionAnswer`, `aiTradeIdeas`, `raiseCash` and
the jail rule intact, dispatched per seat, seeded per game, seats alternating, and a null control in the same
run. The null (both seats the same brain) reads **52.5%**, and all-old-vs-all-old in the four-seat bench reads
**0.997×**, so the instrument is sound.

Measured against it, the six as shipped:

| | 0.38.0 as shipped | 0.39.0 | null |
|---|---|---|---|
| duel win rate, all six | 47.6% | **57.0%** | 53.5% |
| 4-player, two of them vs two 0.37.0 | **0.54×** their net worth | **2.29×** | 1.00× |
| ahead in a 4-player game | 32% | **72%** | 50% |
| bankruptcies per game (them vs old) | 1.38 vs 0.97 | **1.06 vs 1.49** | 1.27 vs 1.22 |
| Eli, head to head | 29.5% | **53.0%** | 53.5% |

They were being taken apart. The cause was not subtle and it was mine. (The 0.38.0 row was measured against a
null of 53.0%; the 0.39.0 rows against 53.5%. Both nulls are the same instrument inside its error bar.)

### Diagnosis: the aggression was inverted

- **They hoarded houses and gambled on strays.** `buildReserve` was $220–320 against the incumbent's $120, so
  they reached three houses a third of a lap too late, while `aiWantsBuy` let them spend down to a **$40**
  floor on any deed. Restoring only the old buying rule recovered 0.54 → 0.70; restoring only the old building
  rule, 0.54 → 0.61. They now build on a **$110–150** reserve and buy on
  `max(per.buy, cashReserve(p) × 0.5)` — the rent-pressure model that had been sitting unread since 0.30.0.
- **The trade engine paid at its own spiked prices and starved itself.** 0.38.0 priced every offer with the
  new `blockValue()` — 2.6× for a set-completing deed — so a computer buying the last street of a colour was
  quoted 2.9× list and refused, and the deals that *did* clear were the ones that gave a colour away. Fixing
  the price without fixing the generator was worse than either. `aiTradeIdeas` now prices the **partner's**
  deed with `tradeValue()` (a blocking tile, 1.2× list + 12%), exactly as the incumbent did, and the deal is
  executed without re-asking a partner whose own test the offer was built to clear. `tradeAcceptable()` keeps
  the strict `blockValue()` premium, which is what a deal **offered to** the AI is judged by — so the human
  still pays ~2.9× for the last street of a colour.
- **Eli's auction cap was a bankruptcy machine.** He stonedwalled up to **70% of his cash** on marginal deeds.
  At 2.4× / 55% he is 53.0%, up from 29.5%.

### What the six are now, and what is not claimed

Duels, 200 games per pairing, seeded, seats alternating, null at 53.5%:

| | win% | vs null | net-worth margin |
|---|---|---|---|
| Fay, the Harbourmaster | 61.0 | +7.5 | +853 |
| Bo, the Landlord | 60.5 | +7.0 | +966 |
| Ava, the Broker | 58.5 | +5.0 | +621 |
| Dev, the Speculator | 58.5 | +5.0 | +770 |
| Eli, the Grudge | 53.0 | −0.5 | −12 |
| Cass, the Shark | 51.5 | −2.0 | −100 |
| **all six** | **57.0** | **+3.5** | +235 |

**+3.5 is below the +8 that §4 of the handover demands before a strength claim is made**, so none is made for
the duels. What is claimed is the four-player result — 2.29× the incumbent's net worth, ahead in 72% of games,
fewer bankruptcies — because that is the game people actually play, and because it is 200 games against a
control that scores 0.997 against itself.

Cass is the one to watch: her −2.0 is her refusal to sell set-pieces (3.9× list) working against her in a
duel where the only way to a colour is a trade. It is deliberate; it may still be too expensive.

### The bench stays

`probe` was deleted before this commit, as §4 requires. The numbers above are reproducible from the
description in §5 of `AGENTS.md`; the deployed benches are `ai` (which now asserts the set-piece premium in
both directions) and `personas` (six seeded six-handed games, still 27 trades and 33 colour groups between
them). `tools/harness.js` gained no new mode for this release.

## [0.38.0] — 2026-12-25

Every computer in Harbor City was the same player wearing five different names. They bought on the same
thresholds, built in the same order, bailed out of Detention at the same $150, bid the same way, and judged
your trade offers with the same arithmetic. It read as one opponent seated repeatedly, and the handover had
already measured that hand-tuned constants could not make that opponent hard.

This release replaces the single brain with six, and gives each one an intention you can name.

### The six

Attached to `players[i].key` (a save kept from an earlier version loads fine — the seat is given a key on
the way in). Every decision point below reads one row of `PERSONAS`, so a personality is a table entry, not
a branch.

| | Intention | What it actually does differently |
|---|---|---|
| **Ava**, the Broker | Win by contract | Cheapest to buy a set-piece from ($160 for the same deed Bo wants $400 for). Trades most, keeps the deepest cash reserve, stops at three houses |
| **Bo**, the Landlord | Own bricks | Buys almost anything, builds at a $90 reserve, never sweetens a deal (accepts only at 1.74× his loss), ignores which set is better and develops the cheapest |
| **Cass**, the Shark | Count the landings | Picks the best-yield set, blocks the street that would finish yours, demands 2.5× the deed's worth before handing you a colour, stays in Detention late |
| **Dev**, the Speculator | Cash is king | Treats a mortgage as leverage, bids to 95% of his cash in auctions, buys strays as currency, bails at $60, builds as soon as rent beats cash |
| **Eli**, the Grudge | Nobody gets a set | Never pays bail ($999 threshold), never spends his card, wants $490 for the deed Ava would sell for $160, bids his cap in one stonewalling move |
| **Fay**, the Harbourmaster | Rent that cannot be mortgaged | Values a transit line at 2.1× and collects all four, sits on a $300 reserve, builds late and deep and lets the board get expensive |

### Where the strength came from, not the flavour

- **`LANDING`** is the board's own traffic, measured by a 3.2M-turn Monte Carlo over this file's 32 cards:
  Detention 6.0% a lap, Kiln Road 2.85%, Vantage Point 2.46%, Crown Harbor 2.18%. The oranges take 8.16% a
  lap and the blues 4.63% — barely more than the browns — for $1,950 against $1,460. At three houses the
  orange set returns 3.17 cents per lap per dollar invested and the browns 1.34.
- **`buildScore(i)`** is the marginal rent of the next house × the traffic of that square ÷ what the house
  costs. `aiInvest` now builds wherever that is highest instead of wherever the house is cheapest, so the
  computers develop the oranges and not the browns.
- **`SET_EDGE`** weights a colour by what it returns: orange 1.16, brown 0.86.
- **`rivalNearSet()`** prices a street that would complete someone else's colour. Cass multiplies it by 1.6
  and Eli by 1.7, so they buy your last street out from under you and take it to auction.
- **`cashReserve()` and the rent-pressure model finally drive buying, building and Detention.** They existed
  since 0.30.0 and were read by one trade calculation; buying reserved a flat $120 whatever was on the board.

### The exploit, and the trades either side of it

`blockValue()` priced a deed by what its **owner** gave up (1.2× list) even when handing it over completed
**your** colour. The last street of a colour cost you 1.12 × 1.2 = **1.34× list** — $269 for a $200 orange.
It now spikes to what the set is worth to whoever receives it (2.6× × `SET_EDGE`), and `acceptMargin()`
multiplies that by the owner's own `accept` and `guardSet`. On one $60 brown that is $160 from Ava and $490
from Eli; on the $200 orange it is roughly $710 against $2,190. `aiTradeIdeas` prices both sides of every
deal the same way, so an offer is built on the partner's reservation rather than on the giver's.

Two bugs the new bench found in the new engine, both of which shipped twenty seconds into development:

- **Ava and Dev swapped Dockside Row for Cannery Lane every single turn, forever.** Each was "gaining" a
  deed worth 3.6× and "losing" one worth 2.6×, so the arithmetic said profit while neither completed
  anything. **`gainsColour(p, give, take)`** now refuses any trade that does not leave the trader holding
  more of at least one colour — a swap of two pieces of the same colour is not a trade, it is a shuffle.
- A second loop did the same with two oranges. Same rule, same fix.

With the loop closed, `wantedDeeds()` also offers deals that take a colour from one held to two, which is how
a real player builds a set in two moves rather than waiting for the last piece to fall into their lap.

### Watch mode

**All computer** seats six opponents and one tap of **Watch 6** does the same. `aiPace()` shortens every
computer pause when no human is seated, and **Menu → Watch speed** cycles normal / fast / blitz
(`hc.watch`, persisted). The action bar names the opponent thinking, and the turn sweep reads
*Ava · the Broker to play* rather than *Ava · computer*.

### The bench

New harness mode **`personas`**, six seeded six-handed games:

    cd games/harbor-city && node --max-old-space-size=900 tools/harness.js personas

    six seats, six policies, Ava $160, Bo $400, Cass $380, Dev $200, Eli $490, Fay $210,
    six seeded six-handed games: r46 t0 sets0 out0  r46 t1 sets1 out0  r40 t3 sets8 out5
    r46 t4 sets3 out2  r21 t4 sets8 out5  r39 t2 sets8 out5,
    14 trades, 28 sets formed, 17 bankruptcies, 5 peak houses

A game ends where it ends: two of those six reach the 45-round limit, one is over by round 21 with five of
the six out, and the middle game builds eight colour groups. The first game can differ between runs by a
trade or two — an earlier suite may still have a game in flight when the seeds are installed — so the
assertions are floors with room under them, not exact totals.

It asserts the six quote different prices for the identical deed (fewer than four distinct quotes fails),
that no two rows share a policy signature, that a game of computers never parks on a human prompt
(`roll`, `buy`, `jail`, `again`, `endturn`, `trade`), and floors on trades, sets, bankruptcies and houses.
The quote spread is the load-bearing assertion: it is what "six different opponents" means in a number.

The `ai` suite gained the regression it should always have had — a computer must refuse $80 for the last
street of its colour and accept $155 — and its old trade assertion was rewritten, because it asserted the
exploit.

Nothing here claims the six are **stronger** than the old single opponent. §4 of the handover is clear that a
win-rate claim needs the seeded probe against a null control over 200 games, and that has not been run. What
is asserted is that they are **different**, that they complete sets, and that the specific bugs above are
fixed.

## [0.37.0] — 2026-12-25

Cards were the one thing on screen that could still arrive and leave without being seen to move. The
fortune card had a flip **in** — `cardIn`, a 0.62 s CSS animation — and no flip out at all: `finish()` ran
`overlay.remove()` in the same frame your tap landed, so the card was there and then it was not. The deed
card had both directions, but not when motion was calm: its entry was a straight assignment
(`cardEl.style.transform = 'rotateY(360deg)'`) and its exit animated only the wrapper's opacity, so the
card itself vanished inside a fade.

### One pair of flips, used by both cards

- **`cardIn()` / `cardOut()`** are now the only way a card enters or leaves. The entry is
  `rotateY(92deg) scale(.46)` → `rotateY(0) scale(1)` over 320 ms × 1.5, the exit is the same rotation
  carried the other way — `rotateY(-74deg)` at 55%, `rotateY(-92deg) scale(.36)` at the end — over
  300 ms × 1.5. The card is removed **on the exit animation's `onfinish`**, with a timer as the fallback,
  so there is no path where the element goes away before it has turned.
- **The fortune card's CSS animation is gone.** `cardIn` the keyframe is deleted and `.fxCardInner` carries
  no `animation:` — one direction in CSS and the other in JS is exactly how the missing half happened.
- **It reads as a card turning, not a squash.** `.fxCard` gains `perspective:900px` and the inner
  `backface-visibility:hidden`, so the 92° entry is a card swinging into view rather than a horizontal
  flatten.
- **Calm motion still moves.** Reduced motion keeps a 150 ms × 1.5 `scale`/`translateY` fade in both
  directions instead of the 3D turn — shorter and without depth, but never a pop. The `html.calm
  .fxCard{opacity:1;transform:none}` override that forced cards to appear instantly is deleted, and both
  cards route through the same soft pair.
- The deed card keeps its larger 940 ms × 1.5 bank-and-turn entry and its 430 ms × 1.5 spin-away exit; what
  changed is that both are chosen through `cardIn()`/`cardOut()` and that calm motion no longer bypasses
  them.

### Bench

`node tools/harness.js cards` (also part of `all`). It opens both cards and fails if a card appears with no
flip in, if the exit starts while the card is still on screen and the card is gone in that same frame, if
the exit carries no `rotateY`, if the card never leaves after its exit, or if a calm card appears or leaves
with no animation at all. Proved by putting the faults back: `finish()` removing the overlay directly prints
`the fortune card left the screen in the same frame its exit began, so there is no flip out`, and the same
mutation on the deed card prints it for `the deed card`.

What it cannot say: whether the flip looks right. The stub records keyframes and durations, not a single
frame of it — the eye on the phone is still the judge.

## [0.36.0] — 2026-12-25

"0.35.0 fixed the vibration" is not something the phone agreed with, and "it got choppy a few versions
ago" needed a number before it needed a theory. Both came back to the same mistake: **the things that
matter on a phone were the ones nothing measured.**

### The lag is paint, not JavaScript

A probe drove the same seeded turn — start, seven steps, a landing, the purchase sheet answered — through
each release, counting what the page asks the browser to do:

| Release | Animations | Audio nodes | DOM writes | Renders |
|---|---|---|---|---|
| 0.29.0 | 0 | 246 | 214 | 26 |
| 0.30.2 | 115 | 246 | 214 | 26 |
| 0.31.0 | 115 | 246 | 214 | 26 |
| 0.32.0 | 115 | 246 | 214 | 26 |
| 0.33.0 | 115 | 246 | 214 | 26 |

Identical since 0.30.2. The work per turn did not grow, so the stutter is not in the script: it is in what
those turns **paint**. And that did grow, per tile, in 0.32.0: the ruled-paper hairline is a fourth
background layer on all forty squares, the brass keyline a fifth inset shadow on all forty, and each square
still carries a `transition:background,box-shadow` that repaints that whole stack whenever a class changes —
which a token step does twice a hop.

### A bench for paint

`node tools/harness.js paint` counts the paint operators in the rules that cover the board — gradient
layers, shadow layers, filters, backdrop blurs and background transitions — and multiplies each by how many
elements wear it: 40 tiles, 22 colour bars, 4 corners, the board, its frame, the dice tray. It is a
*relative* instrument, not milliseconds, and it is honest about that.

| Rule | Elements | Full | Light |
|---|---|---|---|
| `.tile` | 40 | 400 | 160 |
| `.tile>.ico` | 40 | 40 | 0 |
| `.tile>.bar:after` | 22 | 44 | 0 |
| `.tile.corner>.cico` | 4 | 40 | 16 |
| `#board` | 1 | 13 | 3 |
| `#boardwrap` | 1 | 2 | 0 |
| `#dice` | 1 | 11 | 3 |
| **Total** | | **550** | **182** |

The suite freezes the full board at **600 layers** so the next artwork pass cannot quietly double it, and
requires light to be at least 45% cheaper.

### `Artwork: full / light`

The switch is under **Menu**, next to **Look**, and stored in `hc.quality`. Full is the default and is
byte-for-byte the artwork 0.33.0 shipped — this release takes no decision about how the board should look.
Light drops the cheapest-reading, most-repainted layers: the embossed drop-shadow on all forty icons, the
cloth weave on the colour bars, the brass rings around the frame, the blur behind the dice tray, the conic
sheen in the corners, and the background/shadow transition on the tiles. It is 67% of the paint for the
same board, and it is the one-tap way to find out whether paint is your stutter: if light is smooth on your
phone, this bench is the reason and the default is a decision for the owner, not for me.

### Diagnostics, because a vibration cannot be seen in this sandbox

**Menu → Test vibration** asks for the longest pattern and then reports what happened; **Menu → About** now
prints one line: version, whether the browser gives the page a vibrator at all, whether the page is
top-level or framed, standalone or a tab, the screen ratio, and the haptics state with its played/dropped
counts and last refusal reason. That line is what turns "no haptics" into a fact — 0.34.0's rewrite cannot
fix a phone whose browser never exposes the API, and only the phone can say which it is.

## [0.35.0] — 2026-12-25

The haptics were not broken, they were **unreachable**. Every vibration in the game fired from inside an
effect, after the effect's own guard and after its sound: `fxDice()` returned early when the layer had no
`Element.animate`, `fxJailLand()` returned early when the board had not laid out, `fxDeedOffer()` returned
early when the probe would not animate — and the buzz sat below each of those `return`s. So a device that
declines one animation API, or a board measured before it has a width, silently lost the vibration while
the code that "owns" haptics was byte-identical. That is why the 0.33.0 note could be true and the phone
could still be dead: it verified `buzz()`, and `buzz()` was never the problem.

### Named cues, fired before anything visual

- **`HAPTICS` replaces `buzz()`.** One module with a cue per event — `dice`, `step`, `land`, `deed`, `go`,
  `sale`, `jail`, `bankrupt`, `toggle` — and `play('dice')` is now the *first* statement of `fxDice()`,
  `fxJailLand()`, `fxDeedOffer()` and the rest, ahead of the geometry probe and the sound. A missing
  animation API, a zero-width board or a suspended `AudioContext` can no longer swallow a vibration.
- **No pulse under 12 ms.** The step used to ask for **4 ms**, which is at or below the shortest pulse most
  phone motors render in one go — requested, accepted, unfelt. `MIN_PULSE = 12` lifts any short segment in
  any cue to the floor, and the harness fails a cue that asks for less.
- **The same cue is held back for 30 ms.** A walk fires a step every 195 ms, but a fast replay could ask
  twice inside one motor cycle and the platform drops the repeat anyway. `MIN_GAP` drops it deliberately
  and counts it, instead of leaving the outcome to the driver.
- **The vibration is cancelled when the page is left.** A 220 ms bankruptcy buzz used to run on after
  `pagehide`; `cancel()` stops it, and the setting's stop is a real `vibrate(0)` rather than a silent
  settings change.

### The menu tells the truth

- **`Haptics: not on this device`** when `navigator.vibrate` does not exist. iOS has no Vibration API in any
  browser, so "Haptics: on" was a promise the page could not keep; tapping the row now says so in a toast.
  On a device that has one, the row reads `on` / `off` as before, and `hc.haptics` still carries the setting.
- `HAPTICS.report()` exposes `supported`, `enabled`, `plays`, `dropped`, `lastCue` and `lastError`, which is
  what the harness asserts instead of guessing.

### Bench

`node tools/harness.js haptics` (also part of `all`). It fails on: a cue that asks for a pulse under
12 ms; two cues sharing a pattern; a cue that fires nothing when called; a cue that still fires with the
setting off; a step repeated inside the gap (must be held) or one after it (must fire); the on/off state
not surviving `localStorage`; a missing vibrator reported as `supported`; and — the regression this release
exists for — **any cue that stops firing when `Element.animate` and the board's geometry are taken away**.

What it cannot say: whether the phone in your hand buzzes. The stub records the pattern handed to
`navigator.vibrate`; the motor, the OS touch-feedback setting and battery saver are outside the sandbox,
and on iOS there is nothing to call at all.

## [0.34.0] — 2026-12-25

Two notes from the device, both acted on: the icons needed far more detail, and they did not fit the
palette. The second fixed the first — giving the pieces the board's own material also gave them a
shading model to be detailed in.

### Pieces as cast brass

- **Every piece is modeled in the board's brass now** — body `var(--brass)`, recesses
  `var(--brass-deep)`, highlights `var(--brass-2)`, ink only for the finest details — the classic
  metal-token look, and the same tokens the medallions and moulding already use, so the pieces finally
  belong to the board in both themes.
- **Detail per object, layered like an illustration:** the sedan gets recessed glass with white
  glints, a bright headlight, a red taillight, rimmed wheels with hubs and hub dots, a body crease
  highlight and wheel-arch shadows; the tugboat gets a banded stack with a bright rim, smoke, a
  roof-lit wheelhouse with two windows, three portholes, a bright waterline, a stern flag and sea
  waves in `var(--sea)`; the top hat gets a top face, a crown highlight, a deep band with a sheen and
  a shadow where crown meets brim; the beagle gets inner-ear shading, brow patches, glossy eyes with
  glints, a light muzzle, an ink nose with a highlight and a mouth; the boot gets brass eyelets with
  crossed laces, a dashed toe seam, a deep sole with tread notches and a bright sole edge; the spool
  gets beveled flanges, a deep barrel with bright thread wraps and a trailing thread with a needle
  eye.
## [0.33.0] — 2026-12-25

0.32.0's line art was honest drawing and bad icon design: at 17px a 1.7px stroke flattens every shape,
and a second screenshot said so — the hat read as a laptop, the boot as a bottle, the dog as a ghost.

### Pieces, modeled on the real objects

- **Filled duotone silhouettes on a 32-grid, no strokes.** Each piece is now the object's own
  geometry, chunky enough to read at token size: a sedan with brass windows and hubcaps, a tugboat
  with a banded stack and lit wheelhouse window, a top hat with a wide brim and brass band, a beagle
  face with floppy ears and a brass muzzle, a work boot with brass laces and sole, a thread spool
  with brass wraps between its flanges.
- **Bigger where there is room.** Chip glyphs 17px → 19px, the seat and piece pickers 22px → 25px;
  on the board token the glyph sits at 76% of the medallion so the brass ring still reads.

The haptics path is byte-identical to 0.30.2 (`git diff` over the whole overhaul shows no change to
`buzz()`, `SETTINGS.buzz` or `navigator.vibrate`), so a missing vibration is a device or setting
question, not this release — Menu shows the Haptics state.

## [0.32.0] — 2026-12-25

0.31.0's drawn pieces were blobby silhouettes and the board barely moved. This is the real pass,
driven by a screenshot of the seat picker: the pieces are line art now, and the board, cards and chips
carry visibly new artwork.

### Pieces, redone

- **Line art instead of filled blobs.** `PIECE_ART` is now a coherent stroke-drawn set — 1.7px round
  strokes on a 24-grid, ink line-work with brass accents (the hat's band, the freighter's waterline,
  the boot's sole, the spool's flange, the car's running board) — the same visual language as the
  board's own drawing. Filled blobs at 17px read as smudges; strokes read as pictures.
- **Pieces sit in medallions.** The board token and the player chip both carry the corner-crest
  treatment now — conic sheen over a radial face, brass ring on the chip — so a piece reads as part of
  the board's furniture instead of a sticker on it.
- No `filter` on the token glyph: a drop-shadow there would re-raster on every step of a walk.

### Board artwork

- **The board's seams are navy now**, not paper-gray: `#board`'s ground is `frame-3 → frame-4`, so the
  ring reads as a brass-inlaid navy field rather than a paper mat.
- **Tile faces carry ruled paper and a brass keyline** — a repeating hairline under the sheen and a
  2px inset `rgba(194,148,60,.14)` — and the colour bars wear a diagonal weave over their bevel, so a
  group's tiles read as cloth-bound, not painted chips.
- **The harbour gets a warm glare** behind the medallion and a second brass inset ring at its rim.

### Cards and chips

- **Deed art bands get the weave too**, and the property name is set larger in tracked uppercase on
  the band — the card reads as a title deed, not a labeled panel.
- Taken pieces in the seat picker stay legible (`opacity .34 → .45`).

## [0.31.0] — 2026-12-25

A visual overhaul, driven by screenshots of the live board: the pieces were platform emoji sitting on a
brass-and-navy board, the resting dice nearly vanished against the harbour, tile type was the smallest
read on the screen, and ownership was a hairline ring with a 5-pixel dot.

### Pieces

- **The six pieces are drawn now, not borrowed.** `PIECE_ART` maps each piece id to an inline-SVG
  silhouette in the board's ink with a brass accent — car, freighter, top hat, dog, boot, thread spool —
  rendered through `pieceMark()` on the board token, the player chip, the seat picker and the piece
  picker. The ids stay the emoji they always were, so saves and the harness contract are untouched; the
  token keeps the id as a clipped label, which is what the jail bench still reads. The harness stub's
  `textContent` getter now derives from `innerHTML` when no text was set, so that contract is honest in
  the stub too.
- **The drawn pieces follow both themes** through `currentColor` and `var(--brass)`, so the dark board
  gets bright-brass pieces and the light board gets inked ones.

### Board

- **Colour bars carry ownership now.** An owned tile stamps a player-coloured plate in the middle of its
  group bar (`.tile.owned>.bar:before`), visible at arm's length, under the bar's own bevel so the
  lighting survives. The bars widen 26% → 28%, houses included.
- **Tile type is bigger.** The fit caps rise from 8.3/9px to 8.4/9.6px, and tiles that carry an icon give
  the name 52% of the tile instead of 46%, the icon 48% instead of 54% — the multi-word names
  (Income Tax, North Line) were the cramped ones.
- **The resting dice read.** The anchor watermark darkens (`#b3ab90` → `#7d7460`, full opacity) and the
  dice tray gains a `var(--line-2)` inset ring so the glass separates from the pale harbour in light.
- **The turn banner is quieter.** 15px → 13px, tighter radius and shadow: the red is still the one
  accent, but the board owns the screen.

### Sheets

- **The property sheet's group band is a key, not a strip.** `.groupbar.keyed` — 24px, group name set in
  it in white — instead of a flat bar that read as a loading indicator.
- **Deeds panel:** rent rows breathe (line-height 1.45, 2.5px padding), group headers pin to the top of
  the scroll, and sheet values get left padding so they don't crowd the edge.

## [0.30.2] — 2026-12-24

Everything is 2.6 dB quieter. Not the music against the effects, not the drop against the groove — the whole
output, turned down together, because the complaint was the game as a whole and nothing else.

One constant does it: every voice is multiplied by `VOL`, so `5.4` became `4.0`, and the balance is the same
arrangement it was a minute ago. Checked rather than assumed: the drop still sits +3.3 dB over the groove,
the breakdown 3.1 dB under it, the music bed 23.9 dB under the loudest cue, and the two mix sliders still
scale only their own bus.

The side effect is the interesting part. The master limiter was clamping 6.0 dB during the drop — sitting
exactly on the ceiling that three releases had been fighting over — and now it works 3.5 dB at 7% duty
instead of 23%. Turning the input down means the limiter stops shaping the drop, so the kick and the harbour
accents keep their own transients instead of being pressed into a wall. If the last roughness at volume was
the limiter rather than the arrangement, this is the first release that has a chance to show it.

If it now sits too quiet, the Settings sliders and the system volume are the right place to get it back; the
mix maths is unaffected by how loud you run it.

## [0.30.1] — 2026-12-24

The police car was the one animation in the game that moved the whole board, and it did it three times in one
second and a half. `fxShake()` animates `#boardwrap` — all forty gradient tiles, the brass moulding, the frame's
ten-layer shadow — with no `will-change`, and its keyframes included `scale(1.01)`. An unpromoted transform on
that element makes the browser composite and re-raster the entire board every frame, and the scale changes the
raster size as well, so every vibration re-rendered everything. It fired at 0 ms, 310 ms and 460 ms, which is
why the sequence felt like it was fighting itself.

It also strobed the screen through `filter: hue-rotate()` on a `position:fixed; inset:0` layer — a
full-viewport filter pass, every frame, for 2.2 s.

### Smooth

- **The shake is composited now.** `fxShake()` sets `will-change:transform` for the duration and clears it on
  finish, and drops the `scale`, so the board is a texture that moves instead of a board that is redrawn. There
  are **two** board reactions in a detention instead of three: a nudge when the car reaches you, and the impact
  when you land. The arrival is carried by the car itself.
- **The siren is two washes cross-faded on opacity** — red and blue gradients, `opacity` only, no filter. Same
  alternating strobe, nothing for the rasteriser to do.
- **Fewer layers, weighted.** Speed lines went from 8 randomly-sized, randomly-placed lines to 4 deliberate ones
  on fixed lanes; the arrest sparks from 20 to 8, the landing's from 24 to 10, the lock burst from 8 to 5, and
  the second dust puff is gone. The sequence starts **42 animations instead of ~70**.

### Deliberate

The sequence is a beat sheet with named times instead of literals scattered through `setTimeout`, so the phases
cannot drift apart:

| Phase | Base | At ×FXT | What happens |
|---|---|---|---|
| pickup | 300 | 450 ms | car enters from the left and stops beside you — STOP stamp, cuffs, one nudge |
| ride | 620 | 930 ms | the crossing, speed lines only here, the piece fading into the car |
| arrive | 920 | 1380 ms | the token is at Detention and the piece is back |
| beat | 180 | 270 ms | **nothing fires.** The board is still. This is the pause that makes it read as deliberate |
| tail | 700 | 1050 ms | the impact: rings, sparks, DETENTION stamp, one shake |

The piece now disappears exactly between pickup and arrival (450-1380 ms) — it used to vanish before the car had
even reached the player — and the impact lands *after* the token arrives instead of during the drive.

### The bench

`node tools/harness.js jail` measures the sequence itself: it audits every animation started, and fails if any
of them animates anything but `transform` or `opacity`; fails if the board shake is unpromoted or contains a
`scale`; caps the sequence at 44 animations; requires exactly one landing, fired after the token is on square 10;
requires the glyph's fade to start at pickup and end at arrival; requires the beat to be at least 150 ms; and
checks `@keyframes siren` / `sirenBlue` for `filter` and `box-shadow`.

Proved by mutation four ways: dropping `will-change` prints "the board shake runs unpromoted ... every frame
re-rasters all forty squares"; putting `scale` back prints "the board shake scales the board"; reaching for
`filter` again prints "@keyframes siren filters the whole screen every frame"; and firing the impact early prints
"the landing fired while the player was still on square 5".

## [0.30.0] — 2026-12-24

The three indicators that never stop moving — the red ring around the dice while it is your turn, the roll
button's glow, and the active player's chip — were animating `box-shadow`. A `box-shadow` animation repaints
its element on every frame for as long as it runs, and these three run forever while a human is deciding, so
the phone was rasterising a blurred shadow sixty times a second while nobody touched anything. That is heat
and battery rather than a visible hitch, and it is exactly the cost that makes a low-end phone start dropping
frames a few minutes into a match.

All three now pulse `opacity` on a pre-painted pseudo-element instead. Opacity is composited: the browser
rasterises the ring once and then only changes a number, so the same three indicators cost nothing per frame.

| Indicator | Was | Now |
|---|---|---|
| Dice, your turn | `@keyframes glow` on `#dice.live`, `box-shadow` 3px → 6px | `#dice.live:after` ring, `opacity` .5 → 1 |
| Roll button | `@keyframes pulse` on `.act.primary.pulse`, outer glow 18px → 26px | `.act.primary.pulse:after` ring + glow, `opacity` .4 → 1 |
| Active player chip | `@keyframes chipGlow` on `.pchip.active`, `box-shadow` to `--sh-2` | `.pchip.active:after` ring + glow, `opacity` .35 → 1 |

The look is nearly the same and deliberately not identical: the ring keeps its colour and position but
breathes in and out instead of swelling in blur radius, and the button and chip keep a static glow at the
mid-point of the old range underneath the pulse. `.act` and `.pchip` gained `position:relative` for the
pseudo-elements. Calm motion and `prefers-reduced-motion` hide the rings outright rather than leaving a
static one behind, so both settings still mean *no motion*.

### The guard

`look` now reads every `animation:` declared `infinite`, finds its `@keyframes`, and fails if any of them
animates anything but `opacity` or `transform`. That is a property of the stylesheet, not of one machine, so
it holds on any phone and any browser: proved by mutation, putting `box-shadow` back into `btnPulse` prints
`look: infinite animation repaints every frame instead of compositing: btnPulse animates box-shadow`.

What is left, and unmeasured: one-shot paints (a landing's `filter:brightness` pulse on a tile, the
one-frame ring on a cash chip, the `backdrop-filter` on the dice tray) and the `.tile` transitions, which run
on the two squares a step touches. None of them runs forever, and none of them can be measured without a
browser.

## [0.29.0] — 2026-12-24

The board draws itself about 17 times a turn, once per square the token steps onto, and every one of those
draws was rebuilding the whole interface. A step wrote the DOM 86 times, tore down and rebuilt the player
chips and the action bar, and read layout in between the writes, so the browser had to do a synchronous
layout to answer. On a phone that is a dropped frame at the top of every step — which is what "not smooth"
looks like on a game that spends most of its life mid-animation.

### What a render costs now

| Render | Before | 0.29.0 |
|---|---|---|
| Nothing changed | 86 writes, 1 forced layout | 0 writes, 0 forced layouts |
| One token step | 86 writes, 2 `innerHTML` rebuilds, 2 forced layouts | 2 writes — the here-ring leaving one square and arriving at the next — 0 forced layouts |
| Worst render of a four-step walk | 87 writes | 3 writes |
| Chip-list rebuilds in a four-step walk | 5 of 5 renders | 0 |

### The three changes

- **The board draws only what moved.** `renderBoard()` used to rebuild `className` for all forty squares
  from the live class list and assign it unconditionally, then `classList.toggle` a here-ring on each. Both
  now compare against what the tile already carries — the base class string is captured at build and the
  owner, mortgage and here state are remembered per tile — so a step writes two tiles instead of forty.
- **The chips and the action bar remember themselves.** `renderPlayers()` builds its markup and only
  touches `innerHTML` when the markup changed; `renderActions()` is now a descriptor list (`actionList()`)
  behind a key of what it rendered, so a step that does not change the buttons does not rebuild them. That
  also stops the primary button's `pulse` animation restarting every 195 ms, which it did on every step.
- **Geometry is read before anything is written.** `render()` reads the board and tile rectangles — now in
  `tokenGeometry()`, one read pass for every occupied square — before `renderBoard()`, `renderPlayers()` and
  `renderActions()` write anything, and hands the result to `positionTokens()`. The token's width, height,
  font size and transform are written only when they differ, so the per-step write is a transform the
  compositor can handle alone.

Behaviour is unchanged: every existing mode passes, and the frame bench asserts the other direction too —
that an owned or mortgaged square, the here-ring, new cash in the chips and a new `pending` state still
reach the DOM.

### The bench

"buttery smooth" is not something the audio benches can see, so `node tools/harness.js frame` measures it.
The stub counts DOM writes and, more importantly, **layout flushes**: a flush is a geometry read that
happens while a write is still pending, which is exactly the read-after-write that forces a synchronous
layout. `render()` is wrapped so each call is measured on its own.

Budgets: an idle render writes nothing and flushes nothing; a token step stays inside 4 writes and 0 flushes;
a four-step walk rebuilds the chip list on at most one render (the landing's rent). Proved by mutation —
dropping the chip memo prints `a single token step rebuilds 1 innerHTML block(s)`, and moving the geometry
read back after the writes prints `a single token step forces 1 layout flush(es)`.

### What this does not fix

Paint. Three of the five infinite keyframe animations in the sheet animate `box-shadow` — `#dice.live`,
`.act.primary.pulse` and `.pchip.active` — so they repaint every frame for as long as a player is deciding,
and `#dice` also carries a `backdrop-filter:blur(6px)`. The stub models the DOM, not the rasteriser, so this
release says nothing about that cost and does not touch the look. It is the next lever, and it needs a
browser to measure before it is worth changing a stylesheet this deliberate.
## [0.28.1] — 2026-12-24

A trip to Detention took the player's piece with it: the coloured ring stayed on the corner square, the
token inside it was gone, and it never came back for the rest of the match.

### What was happening

`fxJailCar()` fades the piece out of its token while the police car drives it across the board. That
fade is a Web Animation with `fill: 'both'`, so its last keyframe — `opacity: 0` at `scale(.1)` — keeps
applying after it finishes. That is deliberate: the piece has to stay out of sight until the car arrives.
`sendToJail()` then moves the player to square 10 and repaints, but nothing ever cancelled the animation,
so the glyph it had hidden stayed hidden. `buildTokens()` is the only thing that would have restored it,
and that runs when a board is built — a new game or a load — not when a player is detained. The token was
left as a ring around an invisible piece, which reads as a blank circle.

### The fix

`fxJailCar()` keeps the animation on `tokenInners[id]._jailFade` and `sendToJail()` cancels it as the
token lands. The full `fill` is what makes the fade hold while the car is in flight; cancelling at the
landing is what makes it a fade rather than an amputation.

### Verified

The harness's `fx` mode now reads the glyph's live animations after a jailing and fails on any `both` or
`forwards` fill still attached to it, and on an empty glyph. That needed the harness stub to stop throwing
animations away: `animate()` now records its `fill` and keeps the animation, `cancel()` marks it dead, and
`getAnimations()` returns the live ones — the same three facts a browser gives.

Putting the fault back reproduces it exactly: deleting the `cancel()` prints
`fx: the jail fade still fills on the token glyph, so the piece stays a blank circle`. With the fix,
`check.mjs` and the full harness pass. No visual claim is made here — the sandbox has no browser, so the
confirmation is the animation state the code leaves behind, not a screenshot.

## [0.28.0] — 2026-12-24

The melody is untouched. What changed is everything around it: the accents are now harbour sounds
instead of generic synth decoration, so the track sounds like where the game is set rather than like a
dance loop that happens to play there.

### What is playing, and where

- **Ship's bell** — a struck metal partial set (1, 2.76 and 5.4 × the fundamental, 660 Hz) at the drop's
  two landings, and a lighter buoy bell on the odd bars of the drop's last arc. Inharmonic partials are
  what separate a bell from a tune: the ratios are deliberately not whole numbers, so it reads as an
  object being hit rather than as another melody note competing with the hook.
- **Foghorn** — a sawtooth pair at 74-88 Hz behind a 320 Hz lowpass, swelling over half a second, held
  under the hook through the breakdown and again as the outro's sign-off. It is the only low-frequency
  event in the quiet sections, which is exactly where a harbour would be heard.
- **Sonar ping** — a 1.3 kHz sine with the delay send on it, once in the groove's second phrase and once
  where the drop turns at bar 20. The echo is what makes it read as distance rather than as a beep.
- **Gulls** — two bandpassed noise cries sweeping 1750 → 880 Hz, only in the breakdown, panned right. Two
  notes, not a flock: any more and it is a sound-effects record.
- **Wave wash** — noise under a lowpass opening 800 → 4800 Hz, on the build's last bar and where the drop
  turns. This replaced a generic bright riser; surf does the same tension job and belongs here.

### The constraint that shaped all of it

The master limiter is still a 20:1 clamp at −4 dBFS and the drop already sat exactly against the 6 dB
gain-reduction ceiling the bench enforces. Every accent had to be paid for out of that same budget: the
bell's tail was shortened from .9 s to .42 s, the bell rings a 16th *after* the crash instead of on it,
and the crash under it came down 2 dB. The whole layer costs **six nodes** in the drop bar (142 → 148,
still inside the tightened 200 budget) and about 0.2 dB of the ceiling.

That is worth saying plainly: there is no room left in the master. The next accent, or the next anything,
has to come from the limiter rather than from the arrangement.

### Verified

`mix` now asserts the theme rather than trusting it: a foghorn under the breakdown's hook, a bell where
the drop lands, a horn on the outro, a ping in the groove and gulls over the breakdown. Removing any one
of them fails with its own message — proved by deleting the bar-8 horn and the bar-16 bell and watching
both fire. Levels held: drop 3.3 dB over the groove, breakdown 3.1 dB under it, bed 23.9 dB under the
loudest cue, limiter 6.0 dB maximum at 23% duty. `dance` still reads 22 distinct bars of 32.

## [0.27.0] — 2026-12-24

The music is rewritten, and the cost of it is down again. The complaint was that the tune "sounds weird,
it's trying to do a lot" — and it was. Six rhythmic layers were playing at once, in the same registers,
over a harmony that never repeated. That is not a busy tune, it is a tune with no hierarchy: nothing in
it was allowed to be *the* thing.

### What was making it feel busy

Measured against the arrangement it replaced:

| | 0.26.1 | 0.27.0 |
| --- | --- | --- |
| chords in the loop | 8, with a borrowed D major on the second pass | **4** (Am–F–C–G) |
| notes in a bar that were part of a hook | 0 | **4** |
| layers playing at once in the drop | 6 | **4** |
| distinct bars in a 32-bar pass | 20 | 22 |
| audio nodes in the drop bar | 291 | **142** |
| voices in the drop bar | 121 | **68** |
| panners in the drop bar | 3 | **3** |

The old melody was not a melody. Every bar rebuilt its phrase from whichever chord was underneath
(`fig = [root, third, fifth, root+12]`), so it was an arpeggio that changed shape eight times per pass and
never once repeated itself. You cannot hum something that never comes back. `HOOK` and `ANSWER` are now
literal MIDI notes — four per bar, four bars each, F4 to A5 — stated quietly in the groove, played alone
in the breakdown, and doubled an octave down in the drop. Same notes every time, which is the whole trick.

The 16th-note arpeggio and its fused twin are gone. They sat in the hook's own register and quantised with
it, so the ear had two candidates for the tune and picked neither. Stabs dropped from four a bar to two in
the groove. The progression went from eight chords with an E7♭9 cadence, ninth extensions and a modal-
interchange D major on the second pass, to a four-bar loop you can predict after one hearing.

Section order is now the one the production literature actually uses, and it is in service of the hook:
groove 8 bars (beat, off-beat bass, chords, hook stated) → break 4 (drums down to a pulse, hook solo with
echo, snare roll into the build) → build 4 (filter opens, roll accelerates, bar 15 empty) → drop 12
(everything, hook doubled, arc at 20-23 so 24-27 lands) → outro 4.

### The bass moved off the beat

It now plays on the 16ths between the kicks (.25, 1.25, 2.25, 3.25) instead of eight notes landing on
every kick. Musically that is the house/techno off-beat bass, and it is why the groove pushes instead of
plodding. Mechanically it is the fix for a headroom problem: a kick and a bass note attacking on the same
sample is the loudest thing in the bar, and the limiter was clamping 6 dB because of it. With them
separated, the bed could come back up under the effects without the drop breaking the same ceiling — the
two numbers that had been fighting each other for three releases stopped fighting.

### Four more nodes out of every hit

A hat was three nodes: buffer, highpass, gain. The filter is now baked into the buffer once, using the
same RBJ biquad Web Audio would have instantiated, so the spectrum is identical and the hit costs two
nodes and no filter CPU. Same for snare bodies, snaps, crashes and the bass click. Sweeping sounds still
build a real filter, because a shape cannot sweep.

### Numbers

`perf`: 142 nodes and 68 voices in the drop, 142 per scheduler tick. `mix`: drop 3.5 dB over the groove,
breakdown 4.1 dB under it, music bed 23.9 dB under the loudest cue, limiter riding the drop 23% of its
length with a 6.0 dB maximum. `dance`: 22 distinct bars of 32, 10 of the drop's 12, four hat patterns,
4.4 ms of swing, 4.5 off-beat accents a bar. Budgets in `perf` are tightened from 340/400 nodes to 200/240
so a regression the size of 0.26.1 cannot pass silently again.

### What this release cannot promise

No bench can hear a hook. `dance` counts that the bars differ and the grid swings; `mix` counts that the
levels add up; `timbre` counts that nothing is bright enough to sting. Whether the tune is *catchy* is the
one thing here that is argued from theory — repetition, register separation, one idea at a time — and
settled by your ears, not by `ALL SIMULATIONS PASSED`. The limiter still tops out at exactly the 6 dB
ceiling during the drop, so if one thing in this build is still liable to sound torn at volume, it is
still the master limiter rather than the arrangement.

## [0.26.1] — 2026-12-24

A performance release: nothing about the tune changed, and that is the point. The report was that the
music broke up, got scratchy and went laggy as a game ran — symptoms of work being done in the wrong
place and never undone, not of a wrong note. Counted with a new `perf` bench that renders one bar per
section and counts the audio objects each one builds.

### What the numbers said

| measure | 0.26.0 | 0.26.1 |
| --- | --- | --- |
| audio nodes, drop bar | 387 | **291** |
| voices, drop bar | 133 | **121** |
| stereo panners, drop bar | 63 | **3** |
| nodes a single scheduler tick builds | 774 | **291** |

The last line is the one that matters most. The scheduler ran 3.2 s ahead in 600 ms steps, so every
tick had to build six bars of music at once — 774 objects in one main-thread turn, landing as a stall
in the middle of play. Steps of 250 ms with a 1.2 s horizon and a two-bar cap spread the same music
over the same wall-clock time in quarter-size bites. No sound moved: same notes, same entry times.

### The four fixes

- **Teardown, the actual bug.** Every voice now disconnects its own source and gain when it ends. Before
  this, finished voices stayed wired into the graph for the life of the page, so a long game accumulated
  thousands of dead nodes that the audio thread walked on every render block. Lag that grows with play
  time is this, and it does not show up in a ten-second test.
- **Shared pan buses.** A `StereoPanner` per voice became one cached panner per (destination, position),
  so the drop bar went from 63 panners to 3. Panners are among the more expensive nodes to keep alive,
  and the drop was creating one per hi-hat and per arp note.
- **Scheduler shaping,** above.
- **Cheaper voices where the ear cannot tell.** The bass pick-click fires on alternate steps instead of
  every step, and the drop's sixteenth-note arp fuses pairs of notes, halving its object count for the
  same perceived energy.

### Measurement changes

`tools/harness.js` gained the `perf` mode: per-section node and voice counts, the per-tick burst, an
assertion that every registered voice carries an `onended` teardown that clears its connections, and
budgets on the drop bar (`PERF_BAR_NODES`, `PERF_TICK_NODES`). `mixPathTo` now returns whether a path
passes a `WaveShaper`, so the dirt-hygiene check in the `mix` bench identifies dirt voices by the stage
they traverse rather than by guessing from the lowest path gain — a guess that silently broke once the
echo send was quieter than the dirt chain. Each new assertion was proved by mutation: restoring the old
lookahead fails with "one scheduler tick builds 582 nodes", removing teardown fails with "79 of 121
voices never register a teardown", restoring per-voice panners fails with "the drop bar builds 351 audio
nodes", and routing the drop past the dirt stage fails with "no voice is going through the dirt stage".

### What this bench cannot say

Node counts are not CPU and they are not the ear. The master limiter is still 20:1 at −4 dBFS and the
drop still arrives at it around +3.7 dB, asking for roughly 5.5 dB of gain reduction across a third of
the bar. If density still sounds scratchy after this release, the cause is that limiter rather than the
object count, and the fix is to trim the drop's peaks — which costs some of the weight — not to remove
more voices.

## [0.26.0] — 2026-12-24

Two things: separate level control for music and effects, and a music rebuild done from the literature
rather than from taste. Both were researched first — the production sources are the EDM arrangement
guides on filter-automation tension and pre-drop silence, sidechain literature, and modal-interchange
and motif-development references — and everything below is a technique those sources name, applied to
what this synth can actually do.

### The mixer

Until now there was one volume control, a three-step cycle (60 / 100 / 135%), and it scaled the whole
game. Music and effects now have their own continuous sliders under **Menu → Mix**, persisted as
`hc.musicVol` and `hc.fxVol`.

The routing changed to support it. Effects used to connect straight to the master gain; they now go
through an `fxBus` whose gain is `fxVol`. Music already had `musicBus`, whose gain is now
`MUSIC_GAIN × vol × musicVol`. Both are gain nodes *in front of* the notes rather than multipliers
applied when a note is created, which is what makes a slider move an already-scheduled three seconds of
lookahead instead of waiting for the next bar.

`mix` proves the separation every run: Music at 50% leaves the bed at 50% and the effects at 100%;
Effects at 50% leaves a cue at 50% and the music at 100%. The three-step `SND.level()` cycle still
exists in the API and still works, it is just no longer the only way to set a level, and it no longer
has a button.

### The music

**Harmony.** The progression was eight triads and one seventh. It is now voiced with extensions and two
borrowed chords, and every chord carries an explicit extension tone (`e`) that the melody can resolve to:

| Bar | Chord | Before | Now |
|---|---|---|---|
| 1, 5 | Am | Am7 | **Am9** (B) |
| 2, 6 | F | F (no 7th) | **Fmaj7** (E) + 9th (G) |
| 3 | C/G | C/G | **Cadd9** (D) |
| 4 | G | G | **Gadd9** (A) |
| 7 | Dm/A | Dm | **Dm(add9)** (E), and on the second pass a **D major** — the Dorian IV, modal interchange |
| 8 | E | E | **E7♭9** (D, F) — the harmonic-minor dominant with a flat ninth, the strongest cadence in the key |

**Motif development.** `PUSH` already joined `HOOK` and `ANSWER`. Two more transformations are in: the
drop's fourth bar of each phrase now resolves its last two notes to the chord's **ninth** instead of the
root, and the second arrangement pass **sequences** the drop's final phrase up a whole tone. Repetition,
inversion, sequence and colour — the standard toolkit, with a guard on the ninth.

**Filter automation, which is the tension mechanism in the literature.** `musicBus` now feeds a lowpass
before the master. Through the build it opens `420 → 700 → 1400 → 3200 → 15000 Hz`, one ramp per bar — the
arrangement's whole build is now a filter opening rather than a volume rising.

**Pre-drop silence.** Bar 15 used to be a slightly thinner version of bar 14. It is now empty except for
a rising noise sweep and a zap on the last beat: no kick, no bass after the second beat, no stabs, no
arpeggio. Bar 15 measures **13.3 dB** under bar 13, and the drop lands into that hole.

**Swing.** The 16th hats sit **7.6 ms** late on the off-16ths (7% of a 16th), against a straight kick.
Note for anyone tuning it: the offset is in units of a *sixteenth*, not a beat — the first attempt wrote
`.018`, which measured 2.0 ms and was inaudible. The bench caught it because it reads the offsets rather
than trusting the constant.

### New guards, each proved by putting the fault back

- Music slider also scaling the effects → `the Music slider moved the effects (50%)`
- No filter automation → `the build does not open a filter — 0 low starts and 1 high arrivals`
- Bar 15 restored to a full bar → `the bar before the drop is only 1.2dB under the one before it`
- Swing removed → `the 16th hats sit 0.0ms off the grid, needs 3ms of swing`
- Ninth resolution removed → `bar 19 never voices the chord extension`

### Verification

- `node tools/check.mjs` — static checks pass, 210 KB of 400, version 0.26.0 matches the changelog.
- `node --max-old-space-size=900 tools/harness.js all` — `ALL SIMULATIONS PASSED`, twice.
- `mix` at defaults is unchanged where it should be: bed −2.2 dB, cue gap 22.7 dB, drop 5.5 dB of gain
  reduction at 31% duty, groove 1.7 dB at 8%. `timbre` unchanged: highest note 933 Hz, 5 harmonics,
  centroid 2416 Hz. `dance` reads **19** distinct bars of 32, one fewer than 0.25.0 because bar 15 is now
  deliberately empty.

One honest limit: the bench models gain, not filters or ducking, so the build's filter sweep and the
smoothed slider ramps are asserted by their automation events, not by their measured level.

## [0.25.1] — 2026-12-24

The high notes sounded twangy. Measured, they were: the brightest voice in the arrangement had a
**spectral centroid of 12,490 Hz** with partials running to **47.5 kHz**, on a note whose fundamental was
1760 Hz. There was more energy above the note than in it.

Two causes, both structural:

**The pulse wave had a fixed 27 harmonics at every pitch.** `duty(d)` built one `PeriodicWave` per duty
factor and cached it, so a 110 Hz bass note and a 1760 Hz arp note got the same harmonic count. At 110 Hz
that is a 3 kHz ceiling and sounds like a NES. At 1760 Hz it is 47 kHz of partials, and everything under
about 10 kHz that the ear can actually resolve lands in the 2-5 kHz band that reads as twang.

**The arpeggio and the build stabs were an octave too high.** Both played `chord.v[vi] + 24`, which is
MIDI 93 on the top chord tone — 1760 Hz, above the range where a 12.5% pulse sounds like anything but a
nasal buzz.

### Fixed

- **`duty(d, f)` is now band-limited by pitch.** The harmonic count is `min(28, ⌊PULSE_TOP / f⌋ + 1)` with
  `PULSE_TOP = 5000`, and the cache is keyed on duty *and* harmonic count, so a high note gets a darker
  wave than a low one automatically. A 110 Hz bass still carries 27 harmonics; a 933 Hz lead gets 5.
- **The arpeggio and the build stabs drop an octave**, `+24` → `+12`. The lead's own top note is
  unchanged at 880 Hz.
- **The drop's sawtooth stab is filtered lower**, `lp` 2200 → 1500 Hz. It is the only non-pulse
  oscillator in the arrangement and a raw sawtooth is the brightest source there is.

### The measurement

Brightness had no instrument, so there is a third sound bench: `node tools/harness.js timbre`. It renders
every bar, reads each pulse oscillator's actual pitch off the node and its harmonic series off the
`PeriodicWave`, and reports the fundamental, harmonic count, spectral centroid and highest partial per
voice.

| Reading | 0.25.0 | 0.25.1 |
|---|---|---|
| Highest pulse note | 1760 Hz | **933 Hz** |
| Harmonics on that note | 27 | **5** |
| Worst spectral centroid | 12,490 Hz | **2,416 Hz** |
| Highest partial anywhere | 47,520 Hz | **5,183 Hz** |
| Centroid of the 440 Hz lead | 2,855 Hz | **1,833 Hz** |

The suite now fails if any pulse voice's centroid passes **2800 Hz** or if any partial runs past
**6200 Hz** — the second guard exists because a partial above 6 kHz is inaudible on its own but still
beats against the ones below it.

Each guard was proved by putting the fault back: 27 fixed harmonics → `the 880Hz voice ... has a spectral
centroid of 6245Hz, above 2800 — that is the twang`; the arp back up an octave → `the 1661Hz voice ...
3204Hz`; the band limit opened to 9 kHz → `3050Hz` and `runs to 9328Hz of partials`.

### Verification

- `node tools/check.mjs` — static checks pass, 205 KB of 400, version 0.25.1 matches the changelog.
- `node --max-old-space-size=900 tools/harness.js all` — `ALL SIMULATIONS PASSED`, twice.
- `mix` is unchanged where it should be: bed −2.2 dB, cue gap 22.7 dB, drop 5.5 dB of gain reduction at
  31% duty. `dance` still reads 20 distinct bars of 32.

One thing deliberately left alone: the 12.5% duty on the stabs and the low 16th arpeggio. That nasal
quality is the chip identity, and at 660-988 Hz with five or six harmonics it now sits inside the
centroid ceiling rather than driving it. If it still reads as twangy, the next lever is that duty factor.

## [0.25.0] — 2026-12-24

"More variety and dance energy" is not a vibe, it is a count: how many bars of the 32-bar pass are
actually different from each other. So the bench got a rhythm instrument before the music got touched,
and it said the arrangement was **13 distinct bars out of 32** — the groove was **2 bars on repeat** for
all 8, and the drop was **3 bars** spread over 12. That is what "no variety" is. It now reads **20**.

The percussion had to become measurable first. `kick`, `snare`, `clap`, `hats`, `tom` and `crash` now tag
the voices they build with a `_role`, and `node tools/harness.js dance` renders each bar on its own,
buckets every hit to a 16th and compares bars by what lands where. It reports, per section: how many
bars are distinct, kicks a bar, hats a bar, off-beat accents, how many bars carry a backbeat, and how
many hits sit off the 8th grid.

### Changed

- **Hats rotate through four patterns instead of one.** `hatPattern(variant)` builds four 16th-note
  bars — the old 12-hit bar with the open "and", a busy 16-hit bar, a half-time bar on the 8ths, and a
  bar that leaves the last 16th empty — and the bar picks one by `pos % 4`, rotated again by `pass`. The
  drop uses four distinct hat patterns across its twelve bars; so does the groove.
- **Kicks are syncopated by phrase position.** The groove is four-on-the-floor plus a kick on the "and"
  of 4 in bar 1 of the phrase, a kick on the "and" of 3 in bar 3, and the second pass keeps its 3.75
  push. 4.50 kicks a bar, and no two groove bars are the same.
- **The backbeat is clapped, not just snared.** `clap` used to fire once, on the third beat, and only on
  the second pass. It now hits both backbeats in the groove and the drop, at .04 and .045, so every bar
  in both sections carries a backbeat.
- **The stabs rotate onto four rhythms.** `STABS` holds `.5,1.5,2.5,3.5`, a pushed 8th version,
  `.5,1.75,3.25`, and a pair, selected by `pos % 4` and rotated by pass — so the off-beat chord no longer
  lands in the same place for eight bars running.
- **The bass anticipates.** On phrase positions 1 and 3 an extra triangle note on the "a" of 4 runs
  through the dirt stage, which is the pickup that makes a bar lean into the next one.
- **The drop has an internal arc, not twelve identical bars.** Bars 16-19 are the full band. Bars 20-23
  drop to a half-time kick with the hats off the 8th grid and a 16th shaker — the "hands up" four bars.
  Bars 24-27 come back to four-on-the-floor with the extra kick and the crash on 24. That single change
  is most of the extra distinct bars.
- **A third phrase, `PUSH`,** joins `HOOK` and `ANSWER`, and the drop rotates `PHRASES = [HOOK, ANSWER,
  PUSH, ANSWER]` by bar instead of alternating two. The first drop bar is still `HOOK` and bars 16 and
  24 still match on the same chord, so the call-and-response reading holds.
- **The outro thins out** — the second kick goes to alternate bars and the hats to an 8th bar before the
  final crash, instead of eight identical bars.

### The measurement

`node tools/harness.js dance`, one 32-bar pass:

| Section | Bars | Distinct | Kicks/bar | Hats/bar | Off-beat | Backbeat | Off-grid |
|---|---|---|---|---|---|---|---|
| groove | 8 | 2 → **4** | 4.00 → **4.50** | 12.0 → **12.0** | 4.0 → **4.3** | 8/8 → **8/8** | 4.3 → **4.5** |
| break | 3 | 3 → 3 | 1.00 | 5.3 | 3.0 | 0/3 | 0.0 |
| build | 4 | 3 → 3 | 1.50 | 7.0 | 3.0 | 1/4 | 0.0 |
| drop | 12 | 3 → **8** | 5.00 → **4.17** | 12.0 → **10.7** | 5.0 → **4.7** | 12/12 → **12/12** | 4.5 → **3.3** |
| outro | 4 | 2 → **4** | 2.00 → **1.50** | 8.0 → **7.0** | 4.0 → **3.0** | 4/4 → **4/4** | 0.0 |

Whole pass: **13 → 20** distinct bars of 32, with **4** hat patterns in the drop and **4** in the groove.
The drop gives back some kick and hat density on purpose: 4 of its 12 bars are the half-time hands-up
bars, which is what makes the last four hit.

Levels moved, and the mix bench was extended to catch it: it used to measure **four bars of each
section**, which meant two thirds of the drop — including the whole new arc — was never measured. It now
renders every bar of every section (groove 8, break 4, build 4, drop 12, outro 4) and the second pass
over the same twelve. The bed rises .1 dB and the drop asks for 5.5 dB of gain reduction over its full
twelve bars against 5.0 over its first four, because the second half is now denser.

| Section | Voices | Peak | Mean | GR max | GR duty |
|---|---|---|---|---|---|
| groove | 599 | −2.2 dB | −10.3 dB | 1.7 dB | 8% |
| break | 99 | −2.9 dB | −16.1 dB | 0.7 dB | 1% |
| build | 215 | −2.2 dB | −8.9 dB | 1.7 dB | 3% |
| drop | 1509 | +3.7 dB | −5.0 dB | 5.5 dB | 31% |
| outro | 228 | −5.3 dB | −13.9 dB | 0.0 dB | 0% |

The bed stands at −2.2 dB, the cue gap at 22.7 dB, the stack at +22.5, the drop 5.4 dB over the groove,
the breakdown 5.9 under it, the duck floor at 55%. The groove now rides the limiter 8% of the time at
1.7 dB, which is the cost of the extra claps and syncopated kicks landing with the bass; it is a
transient poke, well inside the 45% duty cap.

### Verification

- `node tools/check.mjs` — static checks pass, 205 KB of 400, version 0.25.0 matches the changelog.
- `node --max-old-space-size=900 tools/harness.js all` — `ALL SIMULATIONS PASSED`, twice.
- Dance guards proved by putting each fault back: one hat pattern everywhere → `the drop only uses 2 hat
  patterns, needs 3`; hats with no off-beat → `the drop has 0.7 off-beat accents a bar, needs 4`; the
  kick untagged → `the drop averages 0.00 kicks a bar` and `5 distinct bars in 12, needs 6`.
- Also proved earlier in this line of work: a single stab rhythm and a single hat pattern both still pass
  the distinct-bar count, because the kick syncopation and the arc carry the variety on their own. That
  is why the hat guard counts *hat patterns* specifically rather than trusting the bar count.

## [0.24.0] — 2026-12-24

0.23.0 fixed the pumping and the fried mids, and broke the balance doing it: the music was left **7.3 dB
quieter** than 0.22.0 with the effects untouched, which is the one thing you hear immediately. This
release puts the music back, and it puts a guard on the bench for the thing that actually went wrong.

**Why the music had to be cut at all.** 0.22.0's problem was that the drop asked the master limiter for
11.5 dB of gain reduction — a dense section compressed on every hit and released between them, heard as
the music fading. Cutting `MUSIC_GAIN` from .18 to .078 fixed that by turning the music down everywhere,
including the sparse sections that had never been the problem. The measurement said "no gain reduction";
the ear said "where did the music go". Both were right.

**The headroom was in the sub, not the music.** At the drop's loudest instant the bench counts 28
overlapping voices, and the top of the pile was **38–44 Hz sine** — four separate sub layers landing on
the same downbeat: the hard kick's own sub (gain .3, on top of the kick body at .245), the bar-16 boom
(.3), the crash's sub (.9 × the crash level) and the bass sub layer. That is mud, it is inaudible on a
phone speaker, and it was eating every decibel of headroom the mix had. Consolidating it — one sub per
downbeat, each a few milliseconds behind the kick instead of on top of it — bought **3.7 dB** of
headroom. Measured: at 0.22.0's bus level of .18 the drop now asks for 7.8 dB instead of 11.5.

### Changed

- **The music bus comes back up: `MUSIC_GAIN` .078 → .13** (+4.4 dB). The bed stands at **−3.2 dB**
  instead of −7.6, which is within 2.8 dB of the level you had before the cut and 4.4 dB above 0.23.0.
- **The drop's sub layers are consolidated and staggered.** The hard kick's second sub drops .3 → .18
  and moves 12 ms behind the kick, the bar-16 boom .3 → .18 at 20 ms, the crash sub .9 → .5 at 15 ms,
  the bass sub .062 → .052 at 14 ms. Four near-identical sub sines at the same instant was never
  weight, it was headroom.
- **A cue trim table rebalances the effects against the music.** `CUE_TRIM` in `SND` is the single place
  the effect balance lives, applied in `tone()` and `noise()` to everything that is not on the music bus,
  so the per-voice gains keep their designed shape. The big events move least — slam .71, win .71, clang
  .72 — because they are the reference the music is heard against. The incidental sounds move most:
  **`step` .55** (it measured +10.8 dB, louder than `coins`, `paper` or `lose`), `roll` .7, `land` .75,
  `coins` .75. Click, siren, whoosh and turnChime are untouched.

### The measurement

| Reading | 0.23.0 | 0.24.0 |
|---|---|---|
| Music bed standing | −7.6 dB | **−3.2 dB** |
| Bed under the loudest cue | 29.0 dB | **22.4 dB** |
| Loudest cue before the limiter | `slam` +20.4 | `slam` +17.4 |
| `step` before the limiter | +10.8 (louder than `coins`) | +5.6 |
| Drop limiter gain reduction | 2.5 dB | 5.1 dB |
| Limiter rides the drop | — | 41% of its length |
| `slam`+`win` stack over the drop | +25.2 | +22.5 |
| Duck floor | 55% | 55% |

Section profile, four bars each:

| Section | Voices | Peak | Mean | GR max | GR duty |
|---|---|---|---|---|---|
| groove | 281 | −3.2 dB | −10.5 dB | 0.8 dB | 2% |
| break | 99 | −2.9 dB | −16.1 dB | 0.7 dB | 1% |
| build | 215 | −2.2 dB | −8.9 dB | 1.7 dB | 3% |
| drop | 523 | +4.0 dB | −3.9 dB | 5.1 dB | 41% |
| outro | 247 | −5.4 dB | −12.8 dB | 0.0 dB | 0% |

Drop still sits 6.6 dB over the groove and the breakdown 5.6 dB under it, the second pass is 581 voices
against 523, cues stand 22.4 dB clear and the duck floor holds at 55%.

### Two bench fixes, because the bench let 0.23.0 through

- **`duck`-style swing was the wrong metric.** `grSwing` was `max − min` of the gain reduction over a
  section, and a section that contains both dense and sparse bars always reports `min = 0`, so it was
  really `max` wearing a disguise: it forbade *any* transient engagement, which is not what pumping is.
  It has been replaced by **`grDuty`** — the share of a section's length the limiter holds at least 0.5 dB
  of reduction on — capped at **45%**. The groove reads **2%** and the drop **41%**; 0.22.0's bus level
  reads **64%** and fails. `grMax` stays at 6 dB.
- **Nothing guarded against the bed being *too far* under the effects.** Every cue guard was a ceiling;
  the music could fall arbitrarily far behind them and still pass — which is exactly how 0.23.0 shipped
  a 29 dB gap. There is now a **`MIX_BED_OVER` ceiling of 24 dB** alongside the 20 dB floor.

Guards are only worth having if they fail when the thing they describe is broken. Each new one was
proved by putting the fault back:

- bus at 0.23.0's `.078` → `the music bed is buried 26.8dB under slam+win, above the 24dB ceiling`
- bus at 0.22.0's `.18` → `the limiter rides the drop for 64% of its length, above 45% — that is the pumping`
- `slam` and `win` back to full → `the music bed is buried 25.3dB under slam+win`
- sub consolidation undone → `the limiter rides the drop for 48% of its length`
- the old swing guard restored → `OLD GUARD: drop swings 5.1dB` — it would have blocked this mix

### Verification

- `node tools/check.mjs` — static checks pass, 202 KB of 400, version 0.24.0 matches the changelog.
- `node --max-old-space-size=900 tools/harness.js all` — `ALL SIMULATIONS PASSED`, twice.
- `node tools/harness.js mix` — identical output across runs.

### What the bench still cannot say

The bed figure is the **linear sum of envelope peaks**, an upper bound: 28 voices do not arrive
phase-aligned, so the real bed is lower than −3.2 dB and the real gap is narrower than 22.4. The
limiter prediction ignores the 2 dB knee. `CUE_TRIM` is therefore a hand mix that the numbers constrain
rather than dictate — the phone is still the judge, and if the music now sits too far forward the next
lever is the trim table, not the bus.

## [0.23.0] — 2026-12-24

0.22.0 was rejected on two counts: the music faded in odd places, and the mids and highs sounded
twisted. Both were real, both had one cause each in the code, and one of them had been invisible to the
bench because of a bug in the bench itself.

**The fading was the limiter and the ducking.** The drop was asking the master compressor for **11.5 dB
of gain reduction** — it was being compressed on every dense moment and released between them, which is
what pumping sounds like. And `duck()` took an *absolute* level, `.07` on an `.18` bus: a −8 dB hole with
a 60 ms dive and a 750 ms recovery, fired by every cash, stamp, slam, clang and win. The music was never
mixed below the limiter; the limiter was doing the mixing.

**The twisted mids and highs were the waveshaper being fed the wrong signal.** It sat on a bus carrying
a 3.4 kHz high-passed pick click, a 50% square octave and a sawtooth stab — clipper food. Clipping
bright content generates intermodulation across the mids, which is exactly what it sounded like.

### Fixed

- **The dirt stage is now a filtered bass amp.** gain (.5) → lowpass **760 Hz** → tanh shaper (drive
  2.6 → **1.6**) → lowpass **2.6 kHz** → bus. The pre-filter is the fix: only the triangle bass
  fundamental is ever clipped. The post-filter removes the fizz the shaper makes. The pick click, the
  square octave and the drop's saw stab no longer go through it at all.
- **Ducking is proportional, shallow and slow.** `duck(k, ramp)` now takes a fraction of
  `MUSIC_GAIN × vol`, clamped at .3, ramping 120 ms down and 1.15 s back. Deepest duck: 50%. It used to
  be 39% by accident and 28% on the clang.
- **The music sits out of the limiter.** `MUSIC_GAIN` .18 → .078, with the drop's sub, octave pulse and
  fused arpeggio trimmed. Every section now asks for **0 dB** of gain reduction except the drop, which
  asks 2.5 dB and swings 2.5. Previously the drop asked 11.5.
- **Fewer harmonics in the pulse waves**, 64 → 28, and the echo send tightened (.38 → .26 gain,
  .24 → .16 feedback, 3.2 → 2.4 kHz damping) so the repeats stop smearing the mids.

### Fixed in the instrument

`mixPathTo` walked at most **six** nodes towards the master bus. The new dirt chain is seven deep, so
**every distorted bass voice was silently dropped from every measurement** — the bench had been mixing
without its bass and reporting a bed quieter than the one being played. That is why 0.22.0's numbers
looked acceptable while the game pumped. The limit is now 14, and `mixVoices` counts unrouted voices
instead of ignoring them: `mix` fails if any voice has no measurable path to the master.

### Added

- **Limiter gain-reduction per section**, max and swing, in the profile table. Swing is the pumping
  metric: the suite fails above 6 dB of reduction or 3 dB of swing in any section.
- **Duck-floor guard**, from `SND.duckFloor()`: a cue may never take the music below 30% of its level.
- **Dirt-hygiene guards**: something must lowpass the shaper's input, that filter must be ≤ 1.2 kHz, and
  no noise voice or anything above 500 Hz may be routed through the dirt stage.

### Measured

| Section | Peak | Mean | Limiter GR (max / swing) |
|---|---|---|---|
| groove | −7.6 dB | −14.9 dB | 0.0 / 0.0 dB |
| break | −6.4 dB | −19.9 dB | 0.0 / 0.0 dB |
| build | −5.7 dB | −12.8 dB | 0.0 / 0.0 dB |
| drop | +0.7 dB | −7.2 dB | 2.5 / 2.5 dB |
| outro | −9.4 dB | −17.2 dB | 0.0 / 0.0 dB |

Bed standing −7.6 dB, cues 29.0 dB above it, duck floor 55%. The drop still sits 7.7 dB over the groove
and the breakdown 5.0 dB under it, so the arrangement did not change shape — only its relationship to the
limiter did.

### Verified

- `check.mjs` passes; `harness all` passes twice; `mix` is identical across runs.
- Six new guards, each proved by mutation: the old absolute duck trips *a cue ducks the music to 8%*; the
  old bus gain trips *the drop asks the limiter for 9.2 dB* and *swings 9.2 dB — that is the pumping*;
  routing the click through the shaper trips *a noise voice is going through the dirt stage*; removing
  the pre-filter trips *nothing filters the dirt input*; opening it to 4 kHz trips *the dirt pre-filter
  sits at 4000 Hz*.
- **Still nobody has heard it.** The bench cannot hear a filter either — it now enforces that the dirt
  input is filtered and that nothing bright reaches the shaper, but the 760 Hz and 2.6 kHz corners are
  ear decisions. 202 KB of 400.

## [0.22.0] — 2026-12-24

The brief was old Castlevania: more weight, dirty, and super catchy. That is a specific sound with a
specific cause, so the first move was reading up on it rather than guessing. The NES audio unit is two
pulse channels, one triangle, one noise and a sample channel, with no filters and no effects; a pulse
channel's only tonal control is its **duty cycle** — 12.5% is nasal and thin, 25% is the classic chip
lead, 50% is a hollow square. Konami's composers got weight from the **triangle** bass channel, chords
from fast arpeggios faking polyphony, and that stuttering sweep from the hardware pitch unit, which
recomputed per frame and so glides in steps rather than smoothly.

The old track used `type: 'square'` and a filtered sawtooth — Web Audio defaults, not chip voices. That
was the whole gap. This version builds the real thing and writes a hook for it.

### Added

- **Duty-cycle pulse waves.** `duty(d)` computes a `PeriodicWave` from the pulse Fourier series
  (`imag[k] = (2/kπ)·sin(kπd)`), cached per duty, and `tone({duty})` uses it — 25% for the lead, 12.5%
  for stabs and the nasal arpeggio, 50% for the drop's octave. Falls back to a plain square when the
  browser has no `createPeriodicWave`. 508 voices in one profile run now speak with it.
- **A lead hook, with an answer.** `HOOK` and `ANSWER` are two rhythmic figures over a bar, played on
  the 25% pulse on alternate drop bars. Both take their pitches from the chord's own trio
  (`[root, third, fifth, root+12]`), so the contour stays memorable while the harmony moves under it —
  the NES way of implying chords from one voice. The last note of each phrase falls through a `curve`,
  the stair-stepped sweep the hardware produced. The groove and outro carry the hook quietly; the drop
  plays it full. The second pass inverts its contour and adds a fifth below.
- **A distorted bass bus.** `dirt(o)` builds a gain → `WaveShaperNode` (tanh, 2.6 drive) → destination
  chain per bus, so the bass and the drop's saw stab get grit while the leads stay clean and their duty
  timbre stays legible. Dirt on a dense mix is mush; this is deliberately confined to the bass group.
  `dropDirt()` prunes a chain when the music bus is swapped, so a restart cannot leave a dead stage.
- **A triangle bass.** The NES bass channel replaces the filtered sawtooth: 16ths on a root/fifth/octave
  pattern, a pick click on every note, a hollow octave pulse on the drop, and a sine an octave down
  clamped at MIDI 33 so it never sinks below what a phone speaker can reproduce.
- **A 16-note fused arpeggio** in the drop, the chip trick of cycling one voice fast enough that the ear
  hears a chord.

### Measured

Mean level over four bars, `vol = 1`:

| Section | 0.21.0 | 0.22.0 |
|---|---|---|
| groove | −6.6 dB | −7.1 dB |
| break | −10.8 dB | −12.0 dB |
| build | −4.3 dB | −5.1 dB |
| drop | +1.2 dB | +0.9 dB |
| outro | −8.6 dB | −9.2 dB |

Voice count rose from 433 to 523 in the drop and 221 to 281 in the groove. The drop sits **8.0 dB** over
the groove and the breakdown 4.9 dB under it; the loudest cues over the drop are 21.1 dB clear. Overall
level is at parity with 0.21.0 — the weight this time is in the timbres and the low register, not in the
master, which is what `MUSIC_GAIN` staying at .18 while the arrangement got denser means.

Two routing bugs the bench caught, both worth recording. The dirt bus first connected straight to
`master`, so every distorted voice **bypassed `musicBus`** — it escaped the volume control and the
ducking. And each `music()` start makes a new `runBus`, so the dirt chain leaked a dead stage per
restart; the dirt-stage assertion found it in `all` mode while `mix` alone passed.

### Verified

- `check.mjs` passes; `harness all` passes twice; `mix` prints an identical table on four runs.
- **The bench was not actually deterministic.** `roll` and `demolish` randomise their noise delays, so
  the peak landing in a gap moved a whole dB between runs — earlier "identical on two runs" readings
  were luck. `mixTest` now seeds `Math.random` with the same LCG the AI recipe uses and restores it on
  every exit, so the table is reproducible to the digit.
- Five new assertions, proved by mutation: replacing the duty wave with a plain square trips *no
  duty-cycle pulse wave was built* and *only 0 voices used a duty-cycle wave*; disabling the dirt path
  trips *the music built no dirt stage*; drifting bar 24's phrase trips *bar 16 and bar 24 share a chord
  but not their upper voices*.
- **Deliberately not asserted:** the hook/answer alternation. Phrase position (`pos % 2`) and chord
  (`pos % 8`) are locked together here, so no render can vary one and hold the other; a test would prove
  nothing, and the handover says so instead of pretending.
- **Nobody has heard this.** The bench measures linear level — it cannot hear a duty cycle, and it
  cannot model the `WaveShaperNode` at all, so it under-reports the dirty path and says nothing about
  harmonics or intermodulation. 201 KB of 400.

## [0.21.0] — 2026-12-24

The music was in the right key and the right mood, and it did the same thing every 32 bars: eight bars
of groove, four of near-silence, four of build, twelve of the same drop. The brief was more hype, a
heavier drop, a real breakdown, and variation instead of a loop. The bench from 0.20.0 is what turned
"heavier" into a number, and measured against the old arrangement the drop was only **1.5 dB** above
the groove — the "hype" was mostly the same level played twice.

### Added

- **A second pass.** `pass` is `⌊bar/32⌋ % 2`, so the arrangement now repeats every **64 bars**. The
  second pass flips the hi-hat pattern and its stereo side, adds off-beat kicks to the groove and the
  drop, voices the stabs as a ninth instead of a plain triad, reorders the drop arpeggio and lays a
  counter-melody over it. Fills land on the last beat of every fourth drop bar, with crashes on bars
  16 and 24 and a last-bar crash in the outro.
- **A breakdown that breaks down.** Bar 8 of even passes has no kick at all for a full bar — a rising
  noise bed and a low sine pedal instead — then bar 11 turns it around with eight accelerating snares,
  a four-tom run and a sweep into the build. On the second pass the same bar keeps a half-time kick so
  the two breakdowns are not the same event.
- **Weight in the drum machine.** `kick(beat, gain, hard)` adds a 92→38 Hz sine and a 3.2 kHz click;
  `snare(beat, gain, hard)` adds a 1.1 kHz body and a 180 Hz thump; there are new `clap()`, `tom()` and
  `crash()` voices. The drop doubles every bass note with a sine at `note−12`, clamped at MIDI 33.
- **A build that ends in nothing.** The last build bar halves the hats, drops the eighth-note arpeggio
  and leaves a lone sweep, so the drop lands after a gap rather than on top of the build.
- **`SND.render(from, count, at)`** — plays bars from an index without the scheduler. It is a test hook:
  it is how the bench measures one section in isolation.

### Measured, before and after

Time-weighted mean and peak of four bars, `vol = 1`, measured by running the bench over each
arrangement through the same `SND.render` hook:

| Section | Before mean | After mean | Before peak | After peak |
|---|---|---|---|---|
| groove | −6.7 dB | −6.6 dB | +0.1 dB | +0.1 dB |
| break | −13.7 dB | −10.8 dB | −3.9 dB | +1.7 dB |
| build | −8.9 dB | −4.3 dB | −2.5 dB | +2.4 dB |
| drop | −5.2 dB | **+1.2 dB** | +2.5 dB | **+8.3 dB** |
| outro | −6.8 dB | −8.6 dB | +0.1 dB | −1.7 dB |

The drop gained **6.4 dB** of mean level and 5.8 dB of peak without touching `MUSIC_GAIN`: the weight is
in the arrangement, not in the master. The breakdown is deliberately *not* quieter on average than the
old one (−10.8 against −13.7 dB) — the old four bars were merely empty, while these have a real full stop
in bar 8 and a turnaround in bar 11 that peaks 5.6 dB higher. That is the difference between space and a
breakdown. The outro is 1.8 dB quieter so the drop gets more contrast on the way back in.

The second pass of the drop is 433 voices against 369, so the loop is no longer identical. The loudest
cues over the drop now read +25.6 dB and 21.3 dB above the bed, against 27.8 dB before — the tightest of
the mix guardrails, at 1.3 dB of slack over its floor. The limiter still holds everything between −3.8
and −2.8 dBFS.

Measured against the old arrangement, the new assertions would have failed two of the three: the drop
was 1.5 dB over the groove where the floor is 3, and the second pass repeated the first exactly.

### Verified

- `check.mjs` passes; `harness all` passes twice; `mix` prints an identical table on two runs.
- Three new assertions, proved by mutation rather than assumed: forcing `pass = 0` trips *the second
  pass repeats the first exactly*; giving the breakdown its groove drums back trips *the breakdown is
  only 1.0 dB under the groove*; and stripping the drop's sub layer and hard kicks leaves it 5.2 dB
  above the groove, still passing — the weight is not hanging on one layer.
- **No browser here, so nobody has heard this.** The bench measures level, not pitch or timbre; the
  register choices (the 55 Hz clamp on the sub layer, the sine pedal on bar 8) were made by hand, and
  the phone is the judge. 202 KB of 400.

## [0.20.0] — 2026-12-24

Sound design had no instrument. The AI section of the handover says the bench comes before the tuning,
and the reason is written down there: without a measurement, three confident conclusions turned out to be
wrong. Audio had nothing at all — the harness could count that voices started, and that was the whole of
it. You also cannot hear the game here, so every mix claim was unverifiable by construction.

This entry adds the measurement and changes nothing players hear.

### Added

- **`mix` mode in `tools/harness.js`, the audio bench.** The stubbed Web Audio context now records gain
  automation (`setValueAtTime`, the two ramps, `setTargetAtTime`, value curves), the graph between nodes,
  and the start/stop window of every oscillator and noise source; `__audioCtx()` and `__setAudioTime()`
  expose it. On top of that the bench finds each voice's envelope peak, multiplies it by every `FGain` on
  the path to the master bus — so music is counted through `musicBus` at `MUSIC_GAIN × vol` — and sums the
  voices whose windows overlap. It prints a table of all 22 effects in dBFS at the master bus, the music
  bed standing alone, the bed under the two loudest cues, and what each reading becomes after the limiter.
- **Four mix assertions**, so the numbers can fail a build: a single cue above +26 dBFS before the limiter;
  a cue-over-bed stack above +30 dBFS; a music bed less than 20 dB under the loudest cue; and any reading
  whose predicted post-limiter peak leaves 0 dBFS. The bench also asserts the model it depends on — master
  gain 1, limiter at −4 dB and 20:1 — and that every effect produces a measurable voice, so the instrument
  cannot silently measure nothing.
- **Determinism.** Two runs print identical tables; the levels do not depend on the random pans and the
  random noise fill.

### Measured

Baseline for the next session, `vol = 1`:

- The music bed stands at **+0.1 dBFS**; `slam` is the loudest cue at **+20.4**, `win` +19.6, `clang`
  +18.5, `build` +15.9, `cash` +15.5, `land` +14.6, down to `click` +0.7 and `whoosh` +2.9.
- `slam`+`win` fired over the bed reaches **+25.3 dBFS**, 27.4 dB above the bed.
- The limiter holds every reading between **−3.8 and −2.8 dBFS**; nothing reaches 0.
- The finding worth acting on: **a UI `click` is as loud as the entire music bed** (+0.7 against +0.1), so
  the bed masks the tick. `slam`/`win` sit 24 dB above the limiter threshold, `click` 4.7 dB above it.

### Verified

- `check.mjs` passes; `harness all` passes twice, `mix` prints an identical table on both runs.
- The bench catches what it is for: raising `VOL` from 5.4 to 16 trips the cue ceiling and the stack
  ceiling; raising `MUSIC_GAIN` from .18 to .62 trips the bed gap at 16.6 dB; dropping the limiter to 1.5:1
  trips the model assertion. All three were reverted.
- **No browser here — the bench cannot hear.** Its figures are the linear sum of envelope peaks, an upper
  bound rather than a meter, the limiter prediction ignores the 2 dB knee, and ducking is not modelled.
  193 KB of 400.

## [0.19.0] — 2026-12-24

The screenshot showed tiles saying only *Income* and *Luxury* — the tax and transit tiles carried
deliberately truncated tags, and after 0.18.2's single-line rule there was no room to say more.
This entry puts the full names on the board.

### Added

- **Full tile names on the icon tiles.** `TILE_TAGS` now carries *Income Tax*, *Luxury Tax*,
  *North Line*, *East Line*, *South Line*, *West Line*, *Power Grid* and *Harbor Water* — the
  single-word truncations are gone.
- **Two-line labels on icon tiles.** The icon shrinks into the top half (`.tile>.ico` bottom
  32% → 46%, 14px → 13px) and the label box grows to 46% with wrap allowed, so *Income Tax* reads
  as two lines. The fitter caps a two-word label at what the box height fits
  (`(boxHeight − 2) ÷ 2 lines`), then fits each line's width.
- **One-line corners first.** `fitCornerLabel()` now tries the whole label on one line at the
  height the corner allows before wrapping — so **GO** renders large instead of being shrunk to
  the two-line budget, while FREE PARKING and GO TO DETENTION keep their two-line fit.

### Verified

- `check.mjs` passes; `harness all` passes twice; `fit` holds every label in its box; `look`
  anchors untouched; 188 KB of 400.
- **No browser here — the next screenshot is the proof.**

## [0.18.2] — 2026-12-24

The corners still clipped — JUST VISITING, FREE PARKING — and the icon tiles' labels (Luxury, Income,
Water) broke mid-word. Two causes the 0.17.1 fitter did not know about.

### Fixed

- **Corners were never checked for height.** `fitCornerLabel()` only measured width, but a corner
  tile must hold the medallion (54% of the tile) *and* two label lines — on a phone those add up to
  more than the tile, so the second line was cut off by the tile's overflow. The fitter now caps the
  label size at what the tile height allows after the medallion:
  `(height − tileWidth×.54 − 6px) ÷ 2.15 lines`, and only then fits the width. It also adds the
  `.cl` rule's `letter-spacing:.02em` per character, which it previously ignored, and widens the
  horizontal margin to 8px.
- **Icon-tile labels now fit as one line.** The 💸/💡/🚰/🚆 tiles carry a single-line label box,
  but the fitter only guaranteed the longest *word* fitted — so a label could wrap mid-word into a
  box with room for one line and show half a word. The fitter now measures the whole label for icon
  tiles, and the label box is `white-space:nowrap` so it can never wrap mid-word.

### Verified

- `check.mjs` passes; `harness all` passes twice; `fit` unchanged on tile names; `look` anchors
  untouched; 188 KB of 400.
- **No browser here — the next screenshot is the proof.**

## [0.18.1] — 2026-12-24

The rebuilt arrest was right in structure but wrong on the phone: it stuttered, and it still read
fast. Two causes, both fixed.

### Fixed

- **The prison-bar overlay is gone.** `fxBars()` animated a full-screen repeating-gradient sheet
  for ~2.9 s on top of everything, every arrest — the stutter the phone showed. The overlay, its
  stylesheet rule and its call are removed entirely. The arrest now carries itself; the DETAINED
  stamp and the jail-tile burst land the "locked up" beat instead.
- **The teleport was out of sync with the car.** The car's keyframes are scaled by `FXT` (1.5×),
  but `sendToJail()` slept a fixed 1120 ms — so the token arrived in Detention ~640 ms *before*
  the car did, which is why the car looked like it floated around after the fact. The sleep is now
  `1500 × FXT × .78` — the same arithmetic as the car's drop keyframe — so the token reappears the
  frame the car reaches the jail.

### Changed

- **Slower, bigger, clearer.** The car grows 56px → 66px with a deeper drop shadow and holds at
  the player ~720 ms (was ~250); the cuffs grow 46px → 60px, swing in from higher, flash harder and
  run 980 ms (was 780); the STOP ring and stamp land a beat later so the skid reads first. The
  whole sequence runs ~2.25 s on device (was ~2.07 s with the bars' tail) and the banner holds 1.8 s.

### Verified

- `check.mjs` passes; `harness all` passes twice; `look` anchors untouched; 188 KB of 400.
- **No browser here — the next screenshot is the proof.**

## [0.18.0] — 2026-12-24

The detention arrest did not read as an arrest: the 🚔 swooped past the player, looped away over the
board and left the right edge, the player's token did a little hop, and only later teleported to the
jail tile — nothing visibly connected the car to the player or the player to the jail.

`fxJailCar()` now plays a proper arrest, in one take, timed against `sendToJail()`'s 1120 ms
teleport.

### Changed

- **The car comes for the player.** It enters from the left edge at speed, brakes with a skid
  overshoot at the player's tile, and holds there — no more looping away mid-approach.
- **The arrest is explicit.** At ~250 ms the player's tile gets a police-blue flash ring and a
  **STOP** stamp; at ~380 ms the ⛓️ cuffs land, the screen shakes, and the player's token is
  visibly taken — it swells, then shrinks into nothing with `fill: both`, so the player stays
  gone for the whole ride instead of hopping in place.
- **The ride is one path.** The car leaves the player's tile (with a dust 💨 kick and the speed
  lines, which now fire at departure instead of before it), arcs once over the board, and brakes at
  the Detention corner with a second overshoot.
- **The drop-off is on time.** The car settles on the jail tile at ~1130 ms — the same moment
  `sendToJail()` teleports the token there — kicks a second dust 💨, and only then drives off the
  bottom edge. `fxJailLand()`'s DETAINED stamp lands on the tile the player is actually standing on.

### Verified

- `check.mjs` passes; `harness all` passes twice (arrests fire in every simulated game); `look`
  anchors untouched; 188 KB of 400.
- **No browser here — the next screenshot is the proof.**

## [0.17.1] — 2026-12-24

A fourth phone screenshot, and this time names were spilling out of their tiles: *Northgate* touching
both edges, *Bellwether* colliding with its neighbours, *Crown Harbor* and *Quarry Bend* crammed, and
*GO TO DETENTION* cut off at the board's edge. The fitter was measuring one font and the tiles were
rendering another.

### Fixed

- **The fitter now measures the font the tiles actually use.** `fitTileLabels()` measured with
  `system-ui`, but the page renders in `ui-rounded` — on iOS that is SF Rounded, whose glyphs run
  slightly wider, so every measurement was a few percent optimistic and the longest names overflowed.
  The canvas font string now leads with `ui-rounded`, the safety margin grows from 2.5px to 4px,
  the step is finer (0.1px over 60 steps), and icon tiles' −.01em letter-spacing is added to the
  measured width instead of ignored.
- **Corner labels are fitted too.** `fitCornerLabel()` is new: it takes each corner's label, tries
  every way of wrapping it onto two lines, and shrinks from 10px to a 4.8px floor until some wrap
  fits the corner tile minus 6px. *GO TO DETENTION* now wraps as GO TO / DETENTION at a size that
  fits instead of being clipped by the tile's 2-line cap.

### Verified

- `check.mjs` passes; `harness all` passes twice; `fit` still holds every tile name inside its box
  under the harness's 0.56-width model; `look` anchors untouched; 188 KB of 400.
- **No browser here — the screenshot is the evidence and the next screenshot is the proof.**

## [0.17.0] — 2026-12-24

The board was done; everything around it still looked like a different, flatter game. This pass brings
the cards, sheets, chips and FX up to the same physical language as the board: every panel lit from
above, every button with an edge, every pop with a spring.

### Added

- **A double brass rail** on the bottom sheet and the banner box: a 3px `--brass-2` cap with a 1px
  `--brass-deep` line floating just above it, so the harbour's frame material continues into the UI.
- **`bannerIn`** — the banner box now springs in (scale .9 → 1 with an overshoot curve) instead of
  fading. It is registered in both the `calm` and the `prefers-reduced-motion` kill lists.
- **A dark big-dice panel.** The full-screen dice tray had a hardcoded light background; dark theme
  now gets its own `rgba(21,42,55,.98)` panel with matching rim light.

### Changed

- **Buttons everywhere get edges.** Deed buttons, sheet buttons (solid and ghost), the offer card's
  Buy/Skip, settings chips, piece buttons, portfolio tiles and the player cards all gain a 1px lit
  top edge via `--tile-sheen`; the solid ones gain a hard 1px underside; Buy gets the same 2px
  extrusion as Roll dice; deed buttons and sheet buttons gain a pressed inset state.
- **Panels get depth.** The bottom sheet, banner box, deed cards, the card-draw card and the mini
  deed tags gain inner top highlights; the mini deed tag's cap switches from navy `--frame-3` to
  `--brass-deep`, matching the brass rails. Rows in sheets and portfolio tiles read as inset trays.
- **The toast gets a spring.** Its enter/exit transitions move to a `.26s cubic-bezier(.2,1.2,.4,1)`
  with an inner rim light, instead of a flat `.2s`.

### Verified

- `check.mjs` passes; `harness all` passes twice; `look` anchors untouched (board rules not edited);
  no new tokens, files or assets; 188 KB of 400.
- **No browser here — the next screenshot is the proof.**

## [0.16.0] — 2026-12-24

The 3D pass landed, but a third phone screenshot showed a sizing problem, not a detail problem: the
board stopped at 56% of the viewport height and left the bottom quarter of the screen empty, the side
tiles' names were the smallest text on the page, the lacquer bars were slivers, and the corner
medallions crowded their labels. This pass rebalances sizes across the whole board.

### Changed

- **The board fills the screen.** `#board` grows from `min(100%,56dvh)` to `min(100%,62dvh)`, so the
  harbour takes the empty space below the controls instead of leaving a grey band.
- **Thicker lacquer bars.** The colour bar grows from 23% to 26% of the tile on both orientations,
  and the house markers' strip grows with it. The `fit` model in `tools/harness.js` follows: the
  horizontal label box is now 74% of the tile (it was 77%), so the suite still checks the geometry
  the phone actually draws.
- **Bigger tile names.** The label fitter's caps rise from 8.3px to 9px (7.2px → 7.8px on icon
  tiles), the tile base size from 8.3px to 9px, and line-height eases to 1.05. The fitter still
  shrinks any name that lacks the room, so nothing clips.
- **Corners breathe.** The medallion shrinks from 58% to 54% of the corner tile and the corner labels
  rise from a 6.4–9px clamp to 7–10px, so FREE PARKING no longer fights its own crest.
- **Larger icons and dice.** Tile icons 13px → 14px, icon-only tiles 16px → 17.5px; the dice grow
  from a 25–34px clamp to 28–38px so they anchor the harbour centre.

### Verified

- `check.mjs` passes; `harness all` passes twice — the fit model now draws its mock tiles at the
  larger board's scale (34px, was 30px) with the 74% horizontal label box, so the suite still checks
  the geometry the phone actually draws; `look` anchors intact; no new tokens or files; 188 KB of 400.
- **No browser here — the next screenshot is the proof.**

## [0.15.0] — 2026-12-24

A second phone screenshot, after 0.14.0: the board read as polished print, not a physical object. Flat
colour bars, flat tiles, flat buttons, dice with walls too thin to notice. This pass makes the whole
board tactile — every piece now has a lit top edge, a shaded underside, or a contact shadow.

### Changed

- **Tiles sit raised on the board.** Each tile keeps its paper sheen and gains a 1px light top edge,
  a 1px dark bottom edge, and a small contact shadow onto the board beneath.
- **Lacquer colour bars.** The 160° bevel on every group bar is steeper (top highlight .62 → .74,
  bottom shade .28 → .34), and both vertical and horizontal bars gain a light inner edge plus a drop
  shadow, so they read as inlaid strips standing on the tile.
- **Coin medallions.** The corner crests and the anchor badge gain a conic-gradient metallic spin
  over their radial fill, a specular top inset, and a deeper bottom engraving — struck brass instead
  of a printed ring. The dark look gets its own dimmer sheen and deeper cavity shadow.
- **Dice with walls.** A hard 1px underside edge plus a two-stage drop shadow gives each die thickness;
  pips become drilled — radial fill, dark inner top shadow, light bottom rim.
- **Buttons are physical.** Every button gains a light top edge; the primary action (Roll dice) gains
  a hard 2px extruded bottom edge (`0 2px 0 #8f1b13`) with a deeper glow; pressing any button now
  darkens it with an inset shadow instead of only shrinking.
- **Board rim domed.** `#board` gains a top inner highlight and a bottom inner cavity shadow under its
  existing moulding, so the brass frame reads as a raised lip around the harbour.
- **Player tokens and chips.** The on-board `.tok` pieces gain inset curvature and a contact shadow;
  the player-chip portraits gain a top specular inset.

### Verified

- `check.mjs` passes; `harness all` passes twice — `look` finds all tokens defined and read on both
  looks with all six anchors intact; `fit` unchanged; no new tokens, files or assets; 188 KB of 400.
- **No browser here — the screenshot is the evidence and the next screenshot is the proof.**

## [0.14.0] — 2026-12-24

A new phone screenshot drove this pass. The frame and the title read as premium, but the centre was
the weak half of the board: a compass you had to know was there, water that still read faint, an
anchor badge sitting flat on the page, and — worst — two blank white dice at the start of every game,
because the pre-roll state clears all pips. This entry deepens the whole middle of the board and
gives the resting dice a face.

### Added

- **A resting face for the dice.** `setDie()` now marks each die `rest` when its value is not a
  number; a `.die.rest::after` anchor sits in the empty face, so a new game shows two struck
  ⚓ dice instead of blank squares. The mark clears on the first roll and never touches values,
  saving or the roll animation.
- **Frosted glass** on the dice tray and the status ribbon: `backdrop-filter:blur(6px)` over the
  same `--glass` fill, plus a hairline inner rim. Browsers without support fall back to the
  previous look unchanged.

### Changed

- **The compass rose is visible at arm's length.** `--rose` .24 → .34 (light) and .26 → .36 (dark);
  `--rose-2` .40 → .55 and .46 → .60. The harbour rings behind the medallion rise from
  .13/.11/.09 to .20/.16/.13.
- **Deeper water.** `--sea-wash` .12 → .15 (light), .15 → .18 (dark); `--sea-line` .34 → .36 and
  .38 → .40. The water band gains a third, softer crest row offset at 4px 25px so the surface
  reads in three depths instead of two.
- **A minted anchor badge.** The medallion now shades to `--center-3` at its rim, carries a brass
  halo (`0 0 18px rgba(194,148,60,.30)`), a top sheen and a lower engraving shadow. The title rule
  beneath becomes a full brass gradient, bright at its centre.
- **The title sits in the board.** `HARBOR CITY` gains a two-step drop shadow, and the dice faces
  get a warm ivory base with an underside shade.
- **Frame and tile depth.** `#board` keeps its brass moulding and gains a two-stage drop shadow
  (44px + 68px) with an inner top highlight; every tile gains a 1px `--tile-sheen` edge; the corner
  crests take a deeper engraving shadow.

### Verified

- `check.mjs` passes; `harness all` passes — `look` still finds every token defined and read on both
  looks, all six anchors intact (board moulding, tile sheen, 160° bevel, conic rose, brass crest
  bezel, 5px house marker); `fit` unchanged.
- No new tokens, no new files, no assets; size 188 KB of 400.
- **No browser here — the screenshot is the evidence and the next screenshot is the proof.**

## [0.13.1] — 2026-12-24

A screenshot from a phone, and three of the four things 0.13.0 added were not what they looked like in the
source. This entry corrects what the screen showed.

### Fixed

- **The left and right column names were being clipped.** `fitTileLabels()` sized every name against
  `ref.el.clientWidth` — the whole tile — but on the left and right columns the colour bar takes 23% of the
  width, so the name box is only 77% of what the fitter assumed. Names were set about 30% too large, broke
  mid-word, and the short tile clipped the result: `Ironworks` drew as `ronworks`, `Saltmarsh` as
  `altmarsh`, `Tidewater` as `idewater`. The fitter now measures `ref.nm.clientWidth`, the box the text
  actually occupies, and falls back to the tile width when that is unreadable.
- **The dashed mooring line never painted.** `outline:2px dashed var(--brass-2)` at
  `outline-offset:5px` produced no visible dashes on device — not faint, absent. It is replaced by a brass
  pinstripe built from the same box-shadow rings as the rest of the frame, which demonstrably render:
  `0 0 0 6px var(--frame-3),0 0 0 7px var(--brass-2),0 0 0 8px var(--frame-3)` leaves a 1px brass inlay
  line inside the navy band.
- **The water read as a dotted divider.** The scallop row sat exactly along the top edge of `.hc-water`, so
  it looked like a decorative border drawn across the board, and the fill beneath it was too faint to read
  as water at all. The crests now sit inside the band at 9px and 17px, the fill deepens from `--sea-wash`
  to `--sea-line` toward the bottom, and the band is 28% tall with the shoreline rule moved to match.
- **The compass rose was legible but faint.** `--rose` goes from .16 to .24 in the light look and .18 to
  .26 in the dark, so the tick ring reads at arm's length.

### Verified

- New `fit` assertion: the suite now models the real geometry — it sets each label box to 77% of the tile
  width on horizontal tiles, re-fits, and fails any name that no longer fits its own box. Run against the
  old fitter it reproduces the phone exactly: *Ridgeline, Saltmarsh, Tidewater, Vantage, Luxury, Crown
  Harbor* all reported as breaking mid-word. With the fix it passes.
- `look` still passes: 43 tokens on both looks, every anchor intact.
- `check.mjs` and `harness all` pass; size 187 KB of 400.
- **No browser here, so the screenshot is the evidence and the next screenshot is the proof.**

## [0.13.0] — 2026-12-24

The board was tidy but flat: a harbour ring on a brass frame, a compass ring in the middle, and vertical
stripes standing in for water. Nothing on it looked made. This entry draws the nautical detail the theme
was promising — a mooring line stitched into the frame, a proper rose, ripples instead of stripes, and
crests that read as engraved brass rather than white dots.

Every piece is a gradient, an outline or a shadow. No image, no font, no asset, no new file.

### Added

- **`--sea-line`** and **`--rose-2`** — the ripple stroke and the cardinal ray, defined in both looks.
  Forty-three tokens now, and `look` mode still finds every one defined and read.
- **A mooring line in the frame.** `#board` gains `outline:2px dashed var(--brass-2)` at
  `outline-offset:5px`, which lands in the `--frame-3` navy band between the brass rings — rope stitching
  around the harbour. Outlines take no space in layout, so the grid and every tile size are untouched.
- **A shoreline.** A hairline `--sea-line` rule across `#center` at 73.2%, just above the water, so the
  harbour has a horizon instead of fading out.
- **Cardinal rays.** `#center:before` keeps its 15° tick ring and gains a second `repeating-conic-gradient`
  at 90° intervals in `--rose-2`, so the rose has four bold points among the fine ticks.
- **Ripples.** `.hc-water` drops the `repeating-linear-gradient` mask — which drew vertical bars, not water
  — for two offset rows of scalloped `radial-gradient` crests at 17×9px, over the same `--sea-wash` fade.
- **Engraved crests.** `.tile.corner>.cico` becomes a struck medallion: a radial sheen instead of flat
  white, a double brass rim (`--brass-2` then `--brass-deep`), and a dashed `--brass` ring inset 4px inside
  the edge. The emoji still sits in the middle; the disc just looks minted now.
- **Harbour reflection.** `#boardwrap` gains a second soft `--sea-wash` ellipse below the board, so the
  frame appears to sit in water rather than on a page.

### Verified

- `look` passes: **43 tokens on both looks**, no token undefined, none dead, dark theme complete, and every
  structural anchor it pins still holds — `#board` moulding, `.tile` sheen, the 160° bar bevel, the
  `repeating-conic-gradient` rose, the `--brass-2` crest bezel, and the 5px house marker.
- `check.mjs` passes on `main`; run against `vibe/pac-heroes-975c32`'s stricter audit it reports exactly one
  failure, the pre-existing duplicate `.fxDeed` rule from the 0.6.1 divergence — byte-identical to the same
  run on pristine `main`, so this change adds no new violation. The fix for that one is landing 0.6.1 on
  `main`, not this entry.
- `harness.js all` passes twice; `fit` unchanged (labels still cap at 8.30px, widest fill 1.00).
- **No browser here, so no screenshot and no claim about how it looks.** The contrast figures are hand
  computed and the geometry is arithmetic; the verdict on whether it is beautiful is a phone in your hand.

## [0.12.0] — 2026-12-24

The type was too small to read on a phone. The sheet's body copy sat at 13px, its rows and notes at
12.5px, the player chips at 9.5–11px, and the rent ladder on the deed card at 10.5px — and the deed
card is the one place a player has to read six numbers in a row before deciding whether to buy. One
phone in hand, at arm's length, that is not text you read; it is texture you squint at.

This entry raises the whole scale, not one screen of it, and raises the smallest sizes the most.

### Changed

- **Sheet and panel text.** `#sheetbody` 13px → 15px, `.row` and `.note` 12.5px → 14px, `.seatname`
  12px → 13.5px, `.card-sheet h2` 16.5px → 17.5px, `h3` 10.5px → 12px. Every sheet in the game —
  rules, portfolio, saves, settings, auction, trade — inherits this, because they all render into the
  same body.
- **The player chips.** Name 10.5px → 12px, cash 11px → 12.5px, the reserve line 9.5px → 11px, the
  seat emoji 15px → 16px. The strip already scrolls horizontally, so the wider chips cost nothing.
- **The action bar.** `.act` 13px → 14.5px inside the same 52px minimum height.
- **Small print.** `.sbtn` 11px → 12.5px, `.chip` 11.5px → 13px, `.smeta` 12.5/10.5/9.5 →
  14/12/11px, `.ptile` 12/10 → 13.5/11.5px, `.deck-hd` 10px → 11.5px, `#toast` 11.5px → 13px,
  `.mini` 11.5px → 13px, `#turnlabel` 13.5px → 15px, `.banner p` 12.5px → 14px.
- **The deed card that stacks in the portfolio.** Rent ladder 10.5px → 11.5px, deed name 12.5px → 14px,
  flags 8.5px → 10px, price 11px → 12.5px, and the buttons 12.5px → 13.5px at 32px → 34px tall.
- **The full-screen offer card.** Rent ladder 11.5px → 13px, deed name 16px → 17px, the price caption
  9px → 10.5px, the note 10.5px → 12px, and the Buy/Skip buttons 14px/13px → 15.5px/14.5px, buy 15px →
  16.5px. Its body already scrolls, so a taller ladder cannot clip.
- **The card draw.** `.fxCardText` 16px → 17.5px, deck line 12px → 13px, hint 10px → 11.5px.
- **Board labels.** `fitTileLabels()` now caps at 8.3px (7.2px on icon tiles) instead of 7.4/6.4, and the
  corner crest clamp moves from `4.8–6.6px` to `6.4–9px`. The fitter still measures every label against
  its own tile and shrinks it to fit, so this only lifts names that had room; the tightest ones stay where
  they were. Widest fill is unchanged at 1.00 of the space available.

### Verified

- `node tools/check.mjs` passes: 186 KB of 400, version matches the changelog, still one style and one
  script block with no external assets.
- `harness.js fit` reports **largest 8.30px** where it reported 7.40px, smallest unchanged at 4.40px (the
  geometry-bound labels on the narrow tiles), widest fill still 1.00 — so the raised cap grows what fits
  and leaves what does not.
- `harness.js look` still finds 41 tokens on both looks, the moulding, the sheen, the compass ring and the
  brass crests: no colour token was added, renamed or orphaned.
- `harness.js all` passes.
- **No browser here, so no screenshot and no claim about how it looks.** The arithmetic is the check: the
  floating deed card is the only card with a fixed height, and its eight rent cells at 11.5px need 74px of
  the 80px left once the taller footer is in place; every other card and sheet either scrolls
  (`overflow:auto`) or is fitted per tile. The real verdict is a phone in your hand.


## [0.11.0] — 2026-12-23

The computers kept to themselves. They bought, they built, they auctioned — and they never once made an
offer, never lifted a mortgage they had taken, and judged whatever you offered them with a yardstick that
priced the last street of a colour group at half its price. A player could buy a set out of a computer's
hand for pocket change, and a computer stuck with a mortgaged deed left it dead for the rest of the match.

This entry gives them a valuation they share and a seat at the trading table.

### Added

- **Computers make offers.** `aiTradeIdeas()` walks the board for the deeds a computer is one or two
  streets short of, prices what it would gain at `propValue()` against what the other side gives up at
  `blockValue()`, and builds a deal — a spare deed first, cash only from a clear surplus. `aiFindTrade()`
  takes the best one, `aiTryTrade()` runs at the start of every computer turn.
- **Offers reach you.** When the computer's target is the human it sets `state.pending = 'trade'`, puts
  the offer on the sheet with Accept and Decline (`askSheet`), and the action bar reads *Trade offer on
  the sheet*. Accept and `executeTrade()` moves the deeds and the cash both ways; decline and the deal is
  remembered for eight rounds (`tradeMemory`, cleared with every new game) so it is not repeated at you.
- **`propValue()`** — one valuation for every decision: a deed that completes a colour group is worth
  2.6× its price, a partner in a group 1.45×, a rival's street 1.15×, a stray 0.9×, mortgages 0.6×, and
  rails compound at 0.4× per line held.
- **`blockValue()`** — what a deed is worth to the player *giving it up*: 1.2× price for a street, 1.35×
  for a line or utility, 0.6× mortgaged. A blocking tile is not worth a buildable set to the player who
  holds it, and the computer's offer reflects that asymmetry.
- **Mortgages get lifted.** `aiUnmortgage()` runs before building: when cash is comfortable it lifts the
  cheapest mortgage first, complete colour groups ahead of the rest, so a mortgaged deed stops being dead
  money. Computers previously never did this — `canUnmortgage()` was reachable only from the deed UI.

### Changed

- **Computers judge your offers with their own valuation.** `submitTrade()` used a local `tradeValue()`
  that added half a street's price for completing a set; partners now use `tradeAcceptable()` and
  `blockValue()`, so the last street of a set costs what it is worth. Fleecing a computer out of a set is
  no longer cheap.
- **Trading is a multiplayer move.** In a two-player game a deal can only hand your only rival an asset,
  so `aiFindTrade()` returns nothing when two players are left: measured over 60 seeded duels, a computer
  that traded lost ground (31/60 against 35/60 for the old logic, with 27 bankruptcies against 16). With
  three or more at the table it trades — about four deals a game at four players.

### Verified

- New harness mode **`ai`** drives the whole thing on a constructed board: a set-completing deed is valued
  above its price, a $300 computer takes it, a $60 computer does not, a stray deed is refused at the
  reserve, a full set and $900 builds evenly (14 houses) without spending past the reserve, the offer for
  the street it needs names the right deed and offers cash, `executeTrade()` completes the set, no offer
  is made out of a built group, a declined offer is remembered and not re-proposed, and the offer opens a
  sheet that says `Trade offer` with answer buttons.
- `tools/check.mjs` passes (186 KB of 400, version matches the changelog) and `harness.js all` prints
  ALL SIMULATIONS PASSED, including four-handed games that now close 4 deals per match.
- Strength was measured, not assumed: a seeded, byte-identical replay (200 games, alternating seats) put
  the reworked decisions at parity with the shipped ones — 34/60 wins against 35/60 — while the computer
  built slightly more (10.1 houses against 9.8) and still never trades in a duel. Earlier drafts that
  traded in duels, or that bid up to deny a rival at auction, measured clearly worse (25/60 and 23/60) and
  were reverted. The measurements came from a throwaway probe that seeds `Math.random` per game and
  alternates seats; `pump()` now yields on `setImmediate` instead of a 4 ms timer, which made those
  replays byte-identical from run to run (they used to drift by ±8 games per hundred).

## [0.10.0] — 2026-12-23

0.9.0 gave the page one palette and a dark look; the board itself was still flat furniture. Tiles were a
two-stop gradient with a solid colour chip for the group, the corners wore a plain white disc, the
medallion sat on rings and nothing else, and the frame was a stack of shadows with no depth. This entry
is the board's own art pass, drawn in CSS with the same tokens so it works in both looks.

### Added

- **A brass moulding on the frame.** `#board` now stacks a brass ring, a `--brass-deep` bevel, the navy
  and near-black rails and the drop shadow, so the ring reads as moulded rather than outlined.
- **A paper sheen on every tile.** `.tile` paints a radial highlight (`--tile-sheen`) over its two-tone
  base, which is nearly transparent in dark so the faces stay flat there on purpose.
- **A compass tick ring behind the medallion.** `#center:before` draws a `repeating-conic-gradient` of
  1° ticks every 15°, masked to a ring between 63% and 73% of the centre, tinted with `--rose`.
- **Brass bezels** on the four corner crests (`.tile.corner > .cico`, on `--brass-2` in light and
  `--brass` in dark) and around the harbour medallion (`.hc-badge`).
- **Roofed house markers**: 5px squares with a 1.5px roof radius and a wider 10px hotel.
- **A halo on the square you stand on**: `.tile.here` keeps its gold inset ring and adds a 12px warm
  glow, so the live square reads at a glance without moving anything.

### Changed

- **Colour-group bars are beveled, not flat.** `.tile > .bar:after` is now a 160° white-to-black
  gradient, so every group colour — set inline per tile — picks up a highlight and a shaded edge without
  any per-group CSS.
- **`#center` gained a positioning context.** Its tick ring needs `#center:before`, so the centre's
  stacking is explicit (`z-index:1` on the ring, content above it).

### Verified

- A new harness mode, `look`, audits the sheet as data: both token blocks carry the same names, no
  `var(--x)` is read that nothing defines (bar the three the script supplies: `--oc`, `--pc`, `--dc`), no
  token is defined and never read, and the frame moulding, tile sheen, bar bevel, compass ring, brass
  crest and 5px house markers are all present. `node tools/harness.js look` prints
  `41 tokens on both looks, board moulding, tile sheen, compass ring, brass crests`.
- Reverting the sheen, the 160° bevel and the conic ring fails it with
  `tokens defined but never read: --tile-sheen, --rose`, `tile faces lost the paper sheen`,
  `group bars lost their bevel` and `centre compass ring missing`; restored, it passes.
- `check.mjs` passes (311 rules, 179 KB of 400) and the full suite still prints
  ALL SIMULATIONS PASSED.

## [0.9.0] — 2026-12-23

The board was a warm harbour and everything around it was not. The ring sat in cream, sea-glass green
and brass, while the chrome above and below it was a different design: Tailwind blues on the chips and
the piece buttons, near-black navy on the settings buttons, a red that belonged to no other colour on the
page, and a `theme-color` of `#080d16` painting the phone's status bar black over a light game. There
was one palette, hardcoded, and no way to ask for a dark board on a phone at night. This entry is the
refit: one set of tokens, two themes, and the chrome brought back onto the board's own colours.

### Added

- **Design tokens.** Every colour, shadow and radius in the sheet is now a custom property on `:root`
  (`--paper`, `--surface`, `--ink`, `--sea`, `--brass`, `--tile`, `--center`, `--frame`, `--sh-1..3`),
  with a second set, the same 38 names, on `html[data-theme="dark"]`.
- **A dark look, and a switch for it.** `SETTINGS.theme()` returns `auto` / `light` / `dark`, defaults
  to `auto`, and persists to `hc.theme`. `SETTINGS.applyTheme()` resolves `auto` against
  `prefers-color-scheme`, sets `data-theme` on the document element and repaints
  `<meta name="theme-color">` (`#fffdf7` or `#152a37`) so the browser chrome follows the board. A
  `matchMedia` change listener keeps `auto` honest when the OS flips at sunset, and **Menu → Look**
  cycles the three.
- **`theme-color` in the head** now ships as the light paper colour instead of `#080d16`, so the very
  first paint is already right before any script runs.

### Changed

- **The chrome is on the palette.** Chips and piece buttons take the sea green instead of `#1d4ed8`;
  the settle buttons take ink on paper (inverting themselves in dark); sheets, rows, save rows, deed
  cards and inputs all sit on `--surface` with the shared shadow scale. The card sheet and the win
  banner carry a 3px brass rule along the top, the same brass as the board frame.
- **Small type got bigger.** Tile labels cap at 7.4px (6.4px with an icon) instead of 6.6 / 5.6, corner
  labels at 6.6px, the centre status line at `clamp(8.6px,2.5vw,11px)` instead of `7.2/9.6`, deed rent
  rows at 10.5px, panel body text at 13px. The fitter still shrinks anything too wide to fit.
- **Player and group colours were retuned** away from the web-default blues and purples, and the pale
  sky group is a deeper `#79c3da` so the deed card header carries white type.
- **The deed card header has a real scrim**: a 178° white-to-black gradient over the group colour, so
  the name reads on every group, pale ones included.

### Fixed

- **Money, gains and losses were washed out on a dark board** — the fx layer now draws on tokens
  (`--gain`, `--lose`, `--surface`) instead of fixed greens and whites.
- **The setup sheet used a hardcoded `#16233b`** for seat names, which went invisible in dark; it is a
  `.seatname` class on `--ink` now.

### Verified

- `tools/harness.js settings` gained the look: default `auto` resolving light with no dark media,
  `auto → light → dark → auto`, `hc.theme` persisted, `theme-color` repainting `#fffdf7 → #152a37`,
  and both token blocks present in the sheet. Reverting the dark block or the meta sync fails it with
  `dark stylesheet tokens missing` / `theme-color did not follow the dark page`.
- `check.mjs` still passes (310 rules, braces balanced, 178 KB of 400), and the whole suite passes with
  tile labels now fitting up to 7.40px.
- Every `var(--x)` in the sheet resolves: the only undefined names are `--oc`, `--pc` and `--dc`, which
  the script supplies per tile and per player.
- Body text was measured against its surface. Light theme: ink 14.5:1, ink-2 7.6:1, ink-3 4.9:1 (was
  3.4:1 on the old `#8d9bb0`), sea 5.9:1, gain 5.1:1. Dark: ink 13.0:1, ink-2 8.8:1, ink-3 5.5:1,
  sea 6.4:1, gain 7.5:1. Only the red call-to-action gradient and the `--ink-3` on `--surface-2` pairs
  stay under 4.5:1, both at sizes and weights where the large-text floor applies.

## [0.8.0] — 2026-12-23

The Autosave said "the start of every turn" and did not do it. `saveGame()` was only ever called from
`startGame()`, so the slot kept the board as it looked before the first roll, and closing the tab
kept nothing else. It now follows the match, and leaving the page writes it again.

### Added

- **A save on the way out.** `pagehide`, `beforeunload` and a `visibilitychange` to hidden all flush
  the match into the Autosave (`flushAutoSave()`), so closing the tab, switching apps on a phone or
  having the page unloaded keeps what has been done. One key — the last autosave is overwritten,
  never appended — and manual Slots 1–3 are left alone.
- **`flushAutoSave()`** refuses when no match is running or the match is over, so the setup screen
  and a finished game cannot write over the save they found.

### Fixed

- **The Autosave only ever held the board before the first roll.** `saveGame()` now runs at the
  start of every turn in `playTurn()`, as the Saves panel and the README always claimed.
- **`saveGame()` reports its result** (`true`/`false`) and refuses a finished match, so the flush
  path and the Saves panel now agree on what "saved" means.

### Changed

- **Close-time autosaves resume mid-turn.** A snapshot is still sanitised — `pending`, `rentMult`,
  `rentOverride` and `auction` cleared — so no half-finished buy, rent, card or auction prompt can
  come back. What changed is the resume point: closing mid-turn now keeps everything already bought,
  paid, sold and mortgaged, and that player rolls again, instead of the turn being lost. The README
  and the menu note say so.

### Verified

- `node tools/check.mjs` — passes, version matches this changelog.
- `node --max-old-space-size=900 tools/harness.js all` — all simulations pass, plus an extended
  `slots` suite: the autosave is rewritten as the match goes on without any close event; a paused
  human turn is then flushed through `pagehide`, and the same slot comes back with the live round
  and cash and `pending` cleared; backgrounding the page saves too; no extra slot appears; a finished
  match leaves the last save untouched. `beforeunload` and `visibilitychange` handlers must both be
  registered. Deleting the `saveGame()` call from `playTurn()` fails it with *the autosave was never
  rewritten as the match went on*; deleting the close handlers fails it with *no pagehide handler*
  and *close saved round 1 instead of 8*.

## [0.7.0] — 2026-12-23

Passing on a deed used to end the matter: the card spun away and the street sat unowned until
somebody landed on it again. Now a pass sends it straight to auction, the way the board game works,
and the deed goes to whoever is willing to pay for it.

### Added

- **Auctions.** Turning a deed down — Skip on the card, or a computer player deciding it does not
  want it — opens an auction immediately. Every player still in the game is in the room, the player
  who passed included, and the bidding runs clockwise from them: `$10` opens the lot and every raise
  has to clear the standing bid by `$10` at least.
- **`auctionDeed(i, openedBy)`** runs the whole thing: it seats the bidders, takes each answer,
  drops the players who withdraw and stops the moment one bidder is left standing. The winner pays
  the bank and the deed is theirs; if nobody will open at `$10` the deed stays with the bank.
- **Cash-only bidding.** A bid can never be more than the bidder holds, so an auction can never
  push anyone into debt or bankruptcy and never asks for a mortgage. A player who cannot cover the
  next raise is dropped with a line in the log rather than being prompted and refused.
- **The auction sheet.** The human bidder sees the deed's group, list price, the standing bid and
  who holds it, their own cash and everyone still bidding, with bid buttons for the minimum raise, a
  bigger raise and their whole balance, plus Withdraw. Buttons that would exceed their cash are
  never drawn. The sheet redraws for each human in turn, so pass-and-play auctions work.
- **`auctionValue(p, i)`** prices a deed for the computer players: a street that completes a colour
  is worth more than twice its price, a second holding in a group about a third more, a line more
  with every line already held, and utilities double the pair. They raise by a quarter of the standing
  bid up to that figure, keep `$60` back, and withdraw once it is passed.

### Changed

- **`offerPurchase()`** now hands a declined deed to `auctionDeed()` instead of leaving it unowned,
  and treats a purchase it cannot afford as a decline, so no path can leave a deed dormant.
- **The card's Skip button** reads `Skip · auction`, because the choice is no longer "skip".
- **Auctions are never saved.** `snapshotOf()` and `readSlot()` clear the in-flight auction along
  with `pending`, `rentMult` and `rentOverride`, so a save is still always the start of a turn and a
  load cannot resume half an auction.
- The action bar shows `Auction · bid on the sheet` while bids are open and board taps are ignored,
  so a tap meant for the board cannot race the bid buttons.

### Verified

- `node tools/check.mjs` — passes, version matches this changelog.
- `node --max-old-space-size=900 tools/harness.js all` — all simulations pass, including a new
  `auction` suite: a passed deed is auctioned, an unsold deed stays with the bank, a lone bid wins at
  the opening figure and pays exactly that, a computer bidder takes the deed when the human
  withdraws, no bid ever exceeds the bidder's cash, the sheet closes on every answer, and the
  in-flight auction never reaches a save.
- The `offer` suite now skips into an auction and answers it, instead of asserting the deed stays
  unowned.

## [0.6.1] — 2026-12-23

The deed card arrived, but you could not read it. On every screen the card was drawn inside a
vertical strip 52 pixels wide, so a flip that should land face up in the middle of the board landed
as a sliver of coloured edge with the name, the price, the rent ladder and the Buy button cut off
behind it. The game itself was fine — you could still buy, because the buttons were there, just
invisible — which is why this shipped.

### Fixed

- **The deed card was 52 pixels wide on every screen.** The stylesheet named two different things
  `.fxDeed`. One is the little paper badge that flies from the bank to a square when you buy
  something, sized `52px` with a 9px coloured top edge, a 7px radius and 7px type. The other is the
  full-screen overlay the card is drawn in. Both rules have the same specificity, so the later one —
  the overlay — won the properties it actually mentioned (`position`, `padding`, `background`) and
  silently inherited the rest from the badge: its `width`, its border, its radius, its font size and
  its centring. Nothing in the overlay ever set a width, so the badge's `width:52px` applied, and the
  330px card inside was clipped to it. The badge is now `.fxDeedTag`, in the stylesheet and in
  `fxDeed()`'s one line that names the class, and the overlay owns `.fxDeed` alone. Both effects are
  unchanged: the card fills the screen, and the paper badge still flies on a sale.
- **The static checks can see a duplicate class rule now.** `tools/check.mjs` counts the class
  selectors declared at the top of the stylesheet (at-rules excluded, so the `@media (max-height)`
  and `prefers-reduced-motion` overrides are not counted) and fails when one is declared twice,
  naming it: *"class declared more than once at the top of the stylesheet: `.fxDeed` — merge the
  rules, or give one a name of its own"*. Reverting the rename makes it fail, which is the point —
  the bug was invisible to every check this project had.

### Verified

- `node tools/check.mjs` — passes, version matches this changelog, 72 top-level class rules each
  declared once. Reintroducing the old `.fxDeed` rule on the badge fails the new check.
- `node --max-old-space-size=900 tools/harness.js all` — every simulation still passes.
- In Chromium, driven through the real `fxDeedOffer()` path at 390×844, 500×760 and 900×800: the
  overlay now measures exactly the viewport width, the card stage the expected `min(330px, 88vw)`
  (330px at all three), the card face is no larger than the viewport, and the overlay reports no
  leaked `border-radius`, `border-top` or `font-size`. Before the fix the same probe measured a
  52px overlay, `border-radius:7px`, `border-top:9px` and `font-size:7px` at every size, and
  reported the overlay as overflowing horizontally.
- The flying badge, sampled mid-flight in the same browser: computed `width:52px`, `border-top:9px`
  in the street's own group colour, `border-radius:7px`, `font-size:7px`.

## [0.6.0] — 2026-12-23

Landing on a street nobody owns used to change a line of text at the top of the screen and put two
buttons in the action bar. Now the deed itself flips up into the middle of the board, carrying the
rent ladder, the price and a Buy button you can read before you commit.

### Added

- **The deed card.** Landing on an unowned street, line or utility flips a card into the screen from
  underneath: it arrives edge-on showing the Harbor City back, spins through 360° and lands face up,
  the group colour glowing around the frame. The front carries the property's symbol and name, its
  group in the corner, the price, the full rent ladder (with the level you would be paying
  highlighted), the build and mortgage figures, and a note about what the deed is worth as part of a
  set — completing a colour, holding both utilities, or adding a line.
- **The choice lives on the card.** `Skip` and `Buy $60` are on the card itself, so the decision is
  made where the information is. The buttons stay inert until the flip lands, so a tap meant to
  hurry the animation along cannot buy a street by accident. Dismissing the card spins it away
  upwards while the scrim fades.
- **Priced against your cash.** When you cannot cover the price the Buy button is replaced by a
  muted `Need $50 more`, which states the shortfall instead of leaving you to work it out, and Skip
  is the only way on.
- **`deedRentCells(i, houses)`** is now shared by the deed decks in the portfolio and the new card,
  so the two cannot drift apart.
- **`closeOfferCard()`** is called from `resolveAction`, `startGame` and `resumeSnapshot`, so the card
  can never be left floating over a new match or a loaded save.

### Changed

- While the card is up the action bar shows `Choose on the deed card` instead of a second pair of
  Buy and Pass buttons, which were previously the only way to answer the prompt and were hidden
  behind the card anyway. The action-bar pair still appears if the card cannot be drawn at all, so
  the game is playable on a browser without the Web Animations API.

### Fixed

- **Money left and arrived at the wrong place.** `fxPoint()` treated every number it was given as a
  board square, but `fxMoney()` was handing it player ids — so a note paid by player 0 flew out of
  GO, player 1's flew out of Dockside Row, player 2's out of the Civic Fund square, and so on down
  the bottom edge. Rent, purchases, tax, fees, bail, card money, GO salary and mortgages were all
  drawn from the wrong square, which read as "money always comes from GO".
  - `fxPoint(target)` now resolves `'bank'` to the board centre and anything else as a **player**,
    returning the point of the square that player is standing on.
  - `fxTilePoint(idx)` is the explicit square lookup, and every caller that meant a square —
    `fxBurst`, `fxLand`, `fxDeed`, `fxSale`, `fxGoBonus`, `fxJailCar`, `fxJailLand`, the purchase
    card's ring and the stereo panning of the step, deal, sale and demolition sounds — now uses it.
    A square is no longer reachable by accident through a player id, or the other way round.
  - Points carry the square they resolved to, so the checks can assert geometry and not just
    plumbing.
- **The amount chip followed the wrong end.** Paying the bank used to print `−$50` at the centre of
  the board, where the money had just arrived. It now prints `−$50` on the payer as the notes leave
  them; a payout prints `+$50` on the receiver. The ring at the source is gold when the centre is
  paying and red when a player is.

### Verified

- `node tools/check.mjs` — passes, version matches this changelog.
- `node --max-old-space-size=900 tools/harness.js all` — all simulations pass, plus a new `offer`
  suite: the card exists for an unowned street and carries the name, price, rent ladder and both
  buttons; the flip has a back face; the action bar no longer repeats the choice; **Buy** hands the
  deed over and charges exactly the price; **Skip** on a card the player cannot afford leaves the
  owner empty and the cash untouched; the card closes on every exit.
- The `money` suite now records the square under each end of every flow with two players standing on
  tiles 7 and 23: rent draws 7→23 and back 23→7, a tax bill draws 7→centre, a payout and the GO
  bonus draw centre→7, a fee draws 7→centre. Restoring the old resolver makes it fail with
  `rent drew 0->1, expected 7->23` — the reported symptom, reproduced and then closed.

## [0.5.0] — 2026-12-23

Money used to appear from, and vanish to, nowhere in several places. Now every coin in the game
travels between the player and the board's centre, or player to player, matching who actually
paid whom.

### Changed

- **Bank and Civic Fund flows run through the board centre.** Paying the bank, tax, a fee, bail,
  a card penalty or repairs now sends notes from the player's tile into the middle of the board;
  a payout from the bank, the Civic Fund or a card sends them the other way. Previously these
  were corrected only because `charge()` routed them at `'bank'` — every other path (GO, card
  collections, repairs credits, mortgage, selling a house, builds, unmortgage, trades) simply
  changed a number with no motion at all.
- **New `fromBank(p, amount)` / `toBank(p, amount)` helpers** beside `charge()`: they mutate cash
  *and* spawn the matching flow, so a future money path cannot add a payment without an
  animation. `charge()` itself keeps handing `(from, to, 'bank')` to the same renderer.
- **Passing GO** now streams from the centre to the player. The separate `+$200` chip at the GO
  tile was removed — the flow already ends in that label, and two of them overlapped.
- **Card collections, repairs credits, mortgage payouts and house sales** all animate out of the
  centre; **builds and unmortgages** animate into it.
- **Trades** animate cash in both directions when both sides put money in.

### Verified

- `node tools/check.mjs` — passes, version matches this changelog.
- `node --max-old-space-size=900 tools/harness.js all` — all simulations pass, plus a new
  `money` suite that records every `fxMoney` call and asserts the endpoints: rent runs
  player → player, a bank charge runs player → `'bank'`, a payout runs `'bank'` → player, and the
  GO bonus runs `'bank'` → player.

## [0.4.0] — 2026-12-23

Long games can now be parked and picked up later, in more than one place.

### Added

- **Save slots.** There are four: one **Autosave**, written at the start of every turn exactly as
  before, plus **Slot 1–3** you control. `Menu → Saves` lists every slot with its round, how many
  players are still in and their names, and how long ago it was written ("just now", "12 min ago",
  "2 hours ago"), with Load, Delete and Save here buttons.
- **Slot metadata** is stored alongside each snapshot (round, turn, surviving players, human count,
  total cash, timestamp) so the panel can describe a save without replaying it.
- **Load** replaces the game in progress after a confirmation-free tap, rebuilds the board and
  restarts the turn loop — the same path the autosave resume already used, now shared as
  `resumeSnapshot()`.
- **Migration.** The old single-key save (`harborcity.save.v1`) is read once at startup, moved into
  the Autosave slot and the legacy key removed, so an upgrade loses nothing.

### Changed

- **`saveGame()` / `loadGame()` / `clearSave()`** are now thin wrappers over the slot store
  (`saveSlot('auto')`, `readSlot('auto')`, `deleteSlot('auto')`). Anything that saved before still
  saves, into the Autosave slot.
- Snapshots are taken the same way everywhere: a deep copy with `pending`, `rentMult` and
  `rentOverride` cleared. A slot therefore always describes "the start of a turn", which is why
  loading one can never drop you into a half-finished buy or rent prompt.
- Storage failures (quota, private mode) are reported as a toast instead of silently doing nothing.

### Verified

- `node tools/check.mjs` — passes, 155 KB, version matches this changelog.
- `node --max-old-space-size=900 tools/harness.js all` — all simulations pass, including a new
  `slots` suite: empty slots read as null, a save records round/players/alive metadata, loading
  clears `pending` and keeps the board and players intact, the autosave wrapper still round-trips,
  delete removes the slot, and a stored game marked `over` refuses to load.

## [0.3.0] — 2026-12-23

The board reads as a game board now instead of a grid, and the title on it is legible at a glance.

### Changed

- **The wordmark.** The centre of the board used to carry the name on a rotated red ribbon at
  roughly 7–12 px and .26em tracking, which made "HARBOR CITY" the hardest thing on the screen
  to read. It is now a horizontal medallion: a badge, the name at `clamp(18px, 8.2vw, 38px)` in
  deep navy with a soft emboss, a letter-spaced "Property Trading" line and a gold rule. That is
  roughly three times the old size at phone widths, and it stays inside the centre square from
  320 px up to tablet sizes.
- **Centre scenery.** The two dashed square outlines are replaced by three faint concentric
  rings and a masked waterline gradient, so the middle of the board reads as water rather than
  as empty space.
- **Board frame.** A layered frame — brass pinline, navy rail, dark edge — replaces the flat
  two-ring outline, with a rounded corner radius, an inner vignette and a deeper drop shadow, so
  the board sits on the page instead of floating on it. The strip behind the board picks up a
  soft water-green wash.
- **Tiles.** Warm paper gradient with a hairline inner keyline, gloss on the colour bands,
  ownership shown as a 2 px ring plus a soft colour bloom instead of a flat 1.5 px outline.
- **Corner tiles.** The icon sits in a translucent white plate, so labels such as "Free Parking"
  no longer collide with the artwork; the label is clamped to two lines.
- **Status line.** The running commentary under the dice gets a translucent plate and slightly
  larger type so it is readable over the new scenery.
- **Top bar.** The turn label is 13.5 px instead of 12.5 px.

### Verified

- `node tools/check.mjs` — static checks pass, 150 KB.
- `node --max-old-space-size=900 tools/harness.js all` — all simulations pass; label fitting is
  unchanged (smallest 4.35 px, largest 6.60 px, widest fill 0.99 of the available width), so the
  bigger wordmark did not cost the tile labels anything.

## [0.2.0] — 2026-12-23

The first release with a real engineering spine: the game can now be verified automatically,
and it respects a phone's motion, haptics and screen-time preferences.

### Added

- **Automated verification, checked into the repo.** `tools/harness.js` boots the real game
  inside a stubbed DOM and Web Audio context and drives complete matches without a browser.
  It covers board-label fitting, token positioning, the even-build rule, house/hotel accounting,
  animation and sound coverage for money, GO, jail, cards and turn changes, doubles re-rolls,
  CPU games through to bankruptcy, human-turn games, deed-deck grouping and swiping, the music
  arrangement shape, and AudioContext suspend/close recovery. Previously this lived only in a
  working session, so a regression could ship with nothing to catch it.
- **`tools/check.mjs` static checks.** Guards the properties that make a single-file game
  possible: exactly one `<style>` and one `<script>` block, the script parses under `node --check`,
  stylesheet braces balance, no external assets or absolute URLs, no `fetch`, no `XMLHttpRequest`,
  no dynamic `import()`, the mobile head tags are present, the page stays inside a 400 KB budget,
  and the version in the page matches this changelog.
- **GitHub Actions workflow** (`.github/workflows/games.yml`) runs both checks on every pull
  request that touches `games/**` and on pushes to `main`. Two commands, no build step, no
  toolchain — matching the "no build" promise the game already makes.
- **Calm motion mode.** The game fires dozens of particles per event; motion-sensitive players
  had no escape and low-end phones had no ceiling. Calm mode disables screen shake, speed lines,
  flashes and the siren strobe, caps rain/confetti at 4–6 particles and spark bursts at a third
  of their count, and turns off the CSS keyframe animations (tile pulse, chip glow, dice land,
  card flip) through both a `html.calm` class and a `prefers-reduced-motion: reduce` media query,
  so the operating-system preference is honoured automatically on first launch.
- **Haptics.** Short vibration patterns on dice, each token step, landing, money changing hands,
  buying and selling, going to jail, passing GO and bankruptcy — using the platform vibrator
  where it exists and silently doing nothing where it does not.
- **Screen wake lock.** A match is pass-and-play on one phone; the screen dimming mid-turn is
  the most annoying thing that can happen. The lock is taken when a game starts or resumes,
  released when the game ends, and the browser's own release is handled by re-requesting on
  return to the tab.
- **Version stamp** in the page head and an About block in the Menu, so a bug report can say
  which build it came from.
- **`tools/` directory** for the verification scripts, and a test mode for the new settings.

### Changed

- **Menu** gained `Motion: full/calm` and `Haptics: on/off`, both persisted to `localStorage`
  alongside the existing sound, music and volume preferences. The Menu now also reports the
  build version.
- **`README.md`** for the game documents the settings, the verification commands and the
  release process.

### Fixed

- **Harness independence.** The new settings suite assumed no wake lock was held when it ran,
  but an earlier mode in the same process can leave one — CI caught this on the first run
  (it passed locally, failed in Actions). The suite now releases any existing lock before
  asserting the request, so it no longer depends on test order or on how a random game ended.
- **Music and effects are gated behind the new settings** rather than hard-coded: calm mode
  short-circuits the effect functions before they spawn any DOM, instead of animating them
  invisibly, which is what keeps the frame budget honest on older devices.

### Verified

- `node tools/check.mjs` — all static checks pass.
- `node --max-old-space-size=900 tools/harness.js all` — all simulations pass, including the
  new `settings` suite: version semver, calm mode caps confetti (6 spawned versus 24), shake
  suppressed in calm, haptics fire then obey the toggle, wake lock requested and released.

## [0.1.0] — 2026-12-23

First public release, published at <https://gbtiffcloud.github.io/ailg/games/harbor-city/>.

### Added

- **The game.** A mobile-first property trading board game for two to six players, human or
  computer, sharing one device: a 40-square harbour ring, four transport lines, two utilities,
  colour groups, houses and hotels, mortgages, trading, Fortune and Civic Fund card decks,
  detention with bail and release cards, and bankruptcy with asset transfer.
- **Original setting and assets.** Property names, places, colours, tokens and card text are
  written for Harbor City; no third-party board game names or artwork are used. Everything is
  drawn with CSS and emoji, so the file needs no images.
- **Animation system.** A viewport-wide effect layer with money flying between players, coin
  rain on GO, board shake, stamp and banner slams, spark bursts, a patrol-car jail sequence with
  a siren strobe and slamming cell bars, dice panels, card flips, and a token trail.
- **Procedural audio.** Every effect and the entire music track are synthesised at runtime with
  the Web Audio API — no audio files, works offline. The music is a 32-bar arrangement at 138 BPM
  in A minor with groove, breakdown, build and drop sections, echo-delayed stabs, a driving
  filtered bass and a square-wave arpeggio; game sounds are tuned to the same key so steps,
  landings and coins sit inside the harmony. A compressor/limiter keeps the mix under 0 dBFS.
- **Audio resilience.** The engine resumes suspended or interrupted contexts, rebuilds a closed
  one, keeps a silent source running so the browser does not suspend an idle graph, and a
  watchdog re-arms the music scheduler if it ever stalls.
- **Deeds sheet.** Each colour set renders as a vertical deck of trading cards — art strip with
  a property icon, house/hotel/mortgage badge, full rent table, build and mortgage controls —
  with the cards under the top card peeking out. Swipe a deck sideways or tap a peeking card to
  bring it forward.
- **Persistence.** The match is saved to `localStorage` at the start of each turn and can be
  resumed.
- **Publishing.** The page lives at `games/harbor-city/index.html` in this repository and is
  served by GitHub Pages.

[0.2.0]: https://github.com/gbtiffcloud/ailg/commits/vibe/pac-heroes-975c32/games/harbor-city
[0.1.0]: https://github.com/gbtiffcloud/ailg/commits/vibe/pac-heroes-975c32/games/harbor-city
