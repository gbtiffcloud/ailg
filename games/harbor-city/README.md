# Harbor City

A mobile-first property trading board game in a single self-contained `index.html`.
No build step, no dependencies, no external assets, no network calls — open the file or load
the page and play.

Play: <https://gbtiffcloud.github.io/ailg/games/harbor-city/>

## What it is

A board game for two to six players, human or computer, sharing one device: a 40-square
harbour ring, transport lines and utilities, colour groups, houses and hotels, mortgages,
trading, two card decks, detention, and bankruptcy. Property names, places and art are original
to Harbor City.

- Turn-based play with animated token movement around the ring. The six playing pieces are cast-brass
  miniatures drawn inline — a sedan, a tugboat, a top hat, a beagle face, a work boot, a thread spool —
  modeled in the board's own brass with deep-brass shading, bright-brass highlights and ink detail, set
  in brass-ringed medallions so they match the board in both themes and render the same on every
  platform.
- Landing on an unowned deed flips that property's card into the screen — symbol, colour group, price
  and the whole rent ladder on the front — with Buy and Skip on the card itself. Skip it and the deed
  goes to auction at once (see [Auctions](#auctions)).
- A light and a dark palette, both drawn from one set of CSS custom properties, so the board
  follows the device theme until you pin one in the menu (see [Settings](#settings)).
- Six computer opponents, each with its own intention, thresholds and manners: Ava trades, Bo builds,
  Cass counts the landings, Dev spends, Eli blocks and Fay collects the transit lines (see [The six](#the-six)).
  They defend their colour groups, lift their mortgages, and in a game of three or more come to you with
  trade offers of their own (see [Trading](#trading)).
- Every seat can be a computer. Tap **Watch 6** on the setup sheet and the six play each other; **Menu →
  Watch speed** sets how fast.
- Sound effects and a looping music track are synthesised at runtime with the Web Audio API,
  so there are no audio files to download and the game works offline. The track loops a four-chord
  i–VI–III–VII progression at 138 BPM in A minor — Am, F, C, G — under a written eight-bar hook, and
  moves through a groove, a breakdown where that hook plays alone, a build, a drop that doubles it an
  octave down, and an outro, with the bar before the drop left empty. The second time through, the call
  and the answer swap and the drop gains a harmony line. Its voices are built the way a Famicom built
  them — pulse waves at 12.5%, 25% and 50% duty, a triangle bass, noise percussion — with a distorted
  bass and a hook that repeats rather than wanders. Around the melody sit the harbour itself: a ship's
  bell where the drop lands, a foghorn under the breakdown and at the sign-off, a sonar ping with the
  delay send on it, two gull cries in the quiet and a surf wash under the build.
- The match saves automatically at the start of each turn, and can be parked in any of three
  manual save slots (see [Saves](#saves)).

## Auctions

A deed nobody buys is not left lying on the board. Skip it — or let a computer player turn it down —
and it is auctioned immediately, the way the board game works.

- Every player still in the game bids, the player who passed included, clockwise from whoever
  passed. The lot opens at `$10` and a raise clears the standing bid by `$10` at least.
- Bids are cash only. Nothing is mortgaged to raise a bid, no bid can exceed what the bidder holds,
  and a player who cannot cover the next raise is dropped instead of being prompted.
- A human bidder picks from buttons for the minimum raise, a bigger raise and their whole balance,
  or withdraws. Buttons above their cash are never shown.
- The last bidder standing pays the bank and takes the deed, counting towards colour groups, lines
  and utilities like any other purchase. If nobody opens, the deed stays with the bank.
- Computer players bid up to their own valuation — a deed that completes a colour is worth more
  than a stray one — and keep `$60` in hand.

An auction is never written to a save: a snapshot is always the start of a turn, so a load can never
restore half a bidding round.

## Trading

Deeds and cash change hands from **Deeds → Trade**. Buildings prevent a group from being traded, cash
limits are shown on the panel, and a computer partner judges the offer rather than always taking it.

- Computers price a deed with `propValue()`: 3.6× price if it completes the colour group, 1.45× if the
  holder is already part of it, 1.15× to block a rival, 0.9× for a stray street, and 0.6× mortgaged. Lines
  compound 0.4× per line held, utilities are worth more once you own one, and the whole figure is scaled by
  what that colour actually returns — the oranges are worth 1.16 of it and the browns 0.86.
- What they give up is priced with `blockValue()`. A stray is 1.2× list, but a street that would complete
  **your** colour is priced at what the set is worth to you, 2.6× — and then again by the owner's own
  patience. Ava will let you finish a colour for about 2.9× list; Cass charges about 4× and Eli about 4.2×.
- When they come to you with an offer they price your deed with `tradeValue()` — a blocking tile at 1.2×
  list plus 12% — and open **under** that price (`OPEN_LOW`, 0.72) so the haggle shows. A deal **you**
  propose is judged by `tradeAcceptable()`, the strict test above. Either way the seat on the other side of
  the table has a say: it can refuse, name the gap with `counterDeal()`, and the proposer pays it or walks
  away. No computer moves another computer's deeds without being asked.
- **Every deal is table talk.** An offer, a refusal, a counter and a settled deal each land in the log with
  both names and the reason — who opened, for which streets and what they wanted them for, why the owner
  priced it where it did, who paid the extra and who walked away. A spectator can follow the whole
  conversation without seeing either hand.
- **Set-for-set swaps are legal**, priced by `setPayoff()`, the rent a finished colour earns at three houses
  over `SET_HORIZON` turns, with `SWAP_TAX` charged when the rival's set would out-earn the one you complete.
  A seller completing a colour of its own no longer pays the hostage premium for the piece it hands over.
- In a game of three or more, computers look for deals at the start of their turn: a spare deed first, then
  cash out of a clear surplus, then a straight piece-for-piece swap. They want a street that finishes a
  colour, or one that takes a colour from one held to two, never out of a group with buildings, and never
  with a partner 25% richer than themselves. If the partner is you, the offer opens as a sheet with
  **Accept** and **Decline**; a decline is remembered for eight rounds, against that deed and that player.
- In a two-player game they do not initiate. Measured over 60 seeded duels, computers that traded lost
  ground to computers that did not.

## The six

Six seats, six opponents, six intentions. Every one of them plays to win; they disagree about how.
Pick your seats on the setup sheet, or tap **Watch 6** and let them argue among themselves.

| | Intention | How they play | How to beat them |
|---|---|---|---|
| **Ava**, the Broker | Win it with a contract | Trades most, sells you a set-piece cheapest, builds on a 140 reserve, tops out at three houses until she is rich | Get to hotels before she buys her second colour |
| **Bo**, the Landlord | Own bricks, not paper | Buys nearly everything, builds the same turn he can, holds almost no cash, and will not sweeten a deal | One big rent before his houses start paying — he cannot absorb it |
| **Cass**, the Shark | Count the landings | Wants the oranges, buys the street that would finish your colour, and charges you double the going rate for a set | Refuse to engage; she ends up with an unfinished board and no cash |
| **Dev**, the Speculator | Cash is king | Mortgages as leverage, bids to 95% of his cash, buys strays to trade, bails out of Detention at $60 | Catch him leveraged — he has the narrowest margin on the table |
| **Eli**, the Grudge | Nobody gets a set | Buys the street that would finish your colour, sits in Detention when the board is lethal, and wants more for a set-piece than anyone else | Outlast him — he is the slowest starter and the most patient |
| **Fay**, the Harbourmaster | Rent no mortgage can take away | Values the four transit lines at more than double, sits on a $300 reserve, builds late and deep | Take a line off her early, or make the board expensive before her reserve matters |

Their differences are measured, not asserted. `node tools/harness.js personas` seats all six, asks each
one the price of the identical deed, and fails if they give the same answer — Ava quotes $160 for a street
Eli will not part with under $255 — then plays six seeded six-handed games and checks that colour groups
form, players go bankrupt and somebody builds.

## Settings

Menu (top left) holds the player-facing preferences. All of them persist in `localStorage`.

| Setting | Values | Notes |
|---|---|---|
| Sound | on / off | Mutes effects and music together. The speaker button in the top bar does the same. |
| Music | on / off | Music only. |
| Music | 0-100% slider | Music level on its own, saved in `hc.musicVol`. Under **Menu → Mix**. |
| Effects | 0-100% slider | Sound-effect level on its own, saved in `hc.fxVol`. The two sliders are independent: moving one never moves the other. |
| Motion | full / calm | Calm disables shake, flashes, the siren strobe and speed lines, and caps particles. Defaults to calm when the OS asks for reduced motion. |
| Haptics | on / off, or `not on this device` | A short vibration on the dice, each token step, a landing, a deed, passing GO, a sale, Detention and bankruptcy. It fires before the artwork of each event, so a slow board cannot swallow it, and no pulse is shorter than 12 ms. The row reads `not on this device` where the browser has no Vibration API — every iOS browser, for one. |
| Look | auto / light / dark | `auto` follows the device's light or dark setting and keeps following it; the other two pin the board. Stored in `hc.theme`. |
| Artwork | full / light | Full is the painted board. Light drops the layers that cost the most to repaint — the embossed icon shadows, the weave on the colour bars, the brass rings around the frame, the blur behind the dice tray — for a phone that stutters. Stored in `hc.quality`; play is identical either way. |
| Test vibration | action | Asks for the longest haptic pattern and reports whether the browser took it, which is the fastest way to tell a game problem from a phone problem. **Menu → About** carries the same diagnosis in text. |

A game in progress holds a screen wake lock so the phone does not dim mid-turn.

## Look

Every colour in the sheet is a custom property on `:root`, with a second set on
`html[data-theme="dark"]`: paper, surfaces, ink, the brass and sea accents, tile faces, the board
frame, shadows and radius. `SETTINGS.applyTheme()` resolves `auto` against
`prefers-color-scheme`, writes `data-theme` on the document element, and repaints
`<meta name="theme-color">` to match so the browser chrome follows the board.

Changing the look is a repaint, not a rebuild: nothing about the match, the saves or the
`pending` prompt changes when the theme does.

The board carries the same idea into its furniture: a brass moulding with a deep bevel around the
frame, a brass pinstripe inlaid in the navy band between its brass rings, a soft harbour
reflection beneath it, a paper sheen across every tile face, a beveled gradient over each colour-group
bar instead of a flat chip, roofed house markers, and a warm halo on the square the player to move is
standing on.

The harbour in the middle is drawn as water rather than as a panel: a shoreline rule across the centre, two
rows of scalloped ripple crests set inside a wash that deepens toward the bottom, and a compass rose of 15°
ticks with four bold cardinal rays
behind the medallion. The four corner crests are struck as medallions — a radial sheen inside a double
brass rim, with a dashed ring inset just inside the edge.

Nothing on the board is an image or a font: it is gradients, outlines and shadows, so it stays inside one
file and follows both palettes.

Type is sized for a phone held at arm's length rather than for a desktop: sheet body copy is `15px`, the
smallest label anywhere in the chrome is `11px`, and the deed card's rent ladder is `11.5px` stacked and
`13px` full screen. Board names are the exception — forty tiles on a phone leave about 26px of width — so
`fitTileLabels()` measures each name against its own tile and shrinks it to fit, from a `9.6px` cap
(`8.4px` on tiles that also carry an icon) down to whatever the narrowest tiles allow. Raise those caps,
not a per-tile size, if the board reads too small.

## Saves

Four slots, all in `localStorage`, all reachable from **Menu → Saves**:

| Slot | Written by | Notes |
|---|---|---|
| Autosave | the game, at the start of every turn and again whenever you close, background or unload the page | what "resume" uses; one slot, overwritten silently |
| Slot 1–3 | you | overwritten only when you tap Save here |

The panel shows each slot's round, how many players are still in, their names and how long ago it
was written, with **Load**, **Delete** and **Save here**.

Every snapshot is deep-copied with `pending`, `rentMult`, `rentOverride` and `auction` cleared, so
loading can never restore a half-finished buy, rent, card or auction prompt. An autosave written at
the start of a turn resumes at that turn; one written as you close mid-turn resumes with the same
player's roll, keeping everything already bought, paid, sold and mortgaged. Loading replaces the
match in progress.

The Autosave is a single key, so it is the last state of the match and nothing else: `pagehide`,
`beforeunload` and the page being hidden all flush into it, and a finished match is never written
over the save it left behind.

Storage keys: `hc.slots.v1` holds every slot as `{label, meta, snap}`. The older single-key save
(`harborcity.save.v1`) is migrated into the Autosave slot once at startup and then deleted. If
storage is unavailable or full, saving reports it with a toast rather than failing silently.

## Developing

There is nothing to build. `index.html` is the source and the artifact.

Working on the game with an agent (or after a break)? Read [`AGENTS.md`](AGENTS.md) first: the two-hop
release path to the live site, the traps around the served branch, and the seeded method for measuring
AI changes before believing them.

To work on it, edit `index.html` and open it in a browser. The whole game — markup,
stylesheet and script — lives in that one file so it can be opened from a phone download
folder (`content://` URI) with no server.

Version lives in `<meta name="hc-version">`, is shown in Menu → About, and must match the
top entry in [`CHANGELOG.md`](CHANGELOG.md). `tools/check.mjs` enforces that.

## Verification

Both checks run in CI (`.github/workflows/games.yml`) on any pull request touching `games/**`:

```sh
cd games/harbor-city
node tools/check.mjs                          # static audit of index.html
node --max-old-space-size=900 tools/harness.js all   # headless simulations
```

`tools/check.mjs` asserts the file is still self-contained (single style/script block, no
external assets or URLs, no `fetch`), that the script parses, that stylesheet braces balance,
that the size stays inside budget, and that the version matches the changelog.

`tools/harness.js` boots the real game inside a stubbed DOM and Web Audio context. Modes:
`all`, `ui`, `fit`, `houses`, `fx`, `doubles`, `cpu`, `human`, `deeds`, `offer`, `auction`, `slots`,
`money`, `sound`, `mix`, `dance`, `timbre`, `perf`, `frame`, `jail`, `haptics`, `paint`, `cards`, `look`, `ai`,
`personas`, `settings`, `command`, `online`.

`mix` is the audio bench. The stub records every gain automation and the graph between nodes, so
the harness can add up the voices that sound at the same instant and report each effect's level at
the master bus in dBFS, plus what survives the limiter. It prints one line per effect, then a
profile of the arrangement — voice count, peak and mean level for the groove, breakdown, build,
drop and outro, rendered bar by bar through `SND.render` — and finally the loudest cues stacked on
top of the drop. It fails if a single cue asks the limiter for more than 26 dB, a cue over the drop
asks for more than 30 dB, the bed sits less than 20 dB **or more than 24 dB** under the loudest cue,
the post-limiter peak leaves 0 dBFS, the drop is less than 3 dB above the groove, the breakdown is
less than 3 dB under the groove, or the second pass repeats the first. The upper bound on that gap is
the one 0.23.0 needed and did not have: the music was audible but gone under the effects, 29 dB down,
and every guard on the bench was a ceiling, so nothing objected. It also checks that the chip voices
are real — a duty-cycle pulse wave is built and used, a drop bar repeats its twin on the same chord,
and the dirt stage exists with a normalised curve — and that the music is not being rescued by the
limiter: no section may ask it for more than 6 dB, or ride it for more than 45% of its length, which is
what makes a bed sound like it is fading. That share is `grDuty`; the old `max − min` swing reading was
thrown out because a section with both dense and sparse bars always reports zero for its minimum, so it
was really a 3 dB cap on the maximum in disguise, and it forbade the one thing that is not pumping: a
limiter catching a transient. Ducking may never drop the music below 30% of its level, the dirt input is
filtered before it is clipped, and every voice has to have a measurable path to the master bus. The figures are the linear sum of the voices' envelope peaks,
so they are an upper bound rather than a real meter; they say nothing about pitch, and nothing about
distortion, which the bench cannot model; and ducking is not modelled, so the bed always reads at its
unducked level.

`perf` is the cost bench, and it exists because "scratchy at dense points" and "laggy after a while" are
not level problems and no other mode can see them. It renders one bar per section and counts the audio
objects each one builds — the drop costs 291 nodes across 121 voices and every other section is cheaper —
then multiplies by the bars one scheduler tick must build and fails above 400 nodes per tick, or above
340 nodes in any single bar. It also fails if a voice is left in the graph after it ends: every voice must
carry an `onended` teardown, because undiscarded nodes are walked on every render block and make a long
game progressively slower. It measures objects, not CPU, and it cannot hear the limiter, which is where
remaining roughness would come from.

`frame` is the jank bench, and it exists because "buttery smooth" is not something the audio benches can
see. It records every DOM write the stub receives — a class change, an `innerHTML` rebuild, a style write —
and every layout flush, counted whenever the game reads geometry (`getBoundingClientRect`) while a write is
still pending, which is exactly the read-after-write that forces a synchronous layout in a browser. It then
reports what one `render()` costs: an idle render must write nothing at all, a single token step must stay
inside 4 writes with no forced layout, and a four-step walk must not rebuild the chip list on more than one
render (only the landing's rent may change the chips). It also guards the other direction — that a change
the board must show still reaches it: an owned or mortgaged tile, the here-ring moving, new cash in the
chips, and the action bar following a new `pending` state.

`jail` is the set-piece bench, and it exists because the detention sequence is the only animation in the game
that moved the whole board. It audits every animation the sequence starts and fails if one of them animates
anything but `transform` or `opacity`; fails if the board shake runs without `will-change` or scales the board;
caps the sequence at 44 animations; requires exactly one landing, fired after the token is on square 10; requires
the piece to fade out between the car's pickup and its arrival; requires the still beat at Detention to be at
least 150 ms; and refuses `filter` or `box-shadow` in the siren keyframes.

`haptics` is the feedback bench, and it exists because a vibration is the one output no other mode can
observe at all. The stub records every pattern handed to `navigator.vibrate`, so the bench requires each
named cue — `dice`, `step`, `land`, `deed`, `go`, `sale`, `jail`, `bankrupt`, `toggle` — to fire exactly one
vibration of the pattern it declares, requires no pulse shorter than 12 ms (the step asked for 4 ms, which a
phone motor accepts and does not render), and requires two cues never to share a pattern. It fails if a cue
fires with the setting off, if a repeated step inside 30 ms is not held back, if the on/off choice does not
survive storage, or if a device without a vibrator is reported as supported. The regression it was written
for is the one that matters: it takes `Element.animate` and the board's geometry away and insists every cue
still fires, because all eight of them used to sit below exactly those guards inside their own effect. It
cannot say whether the motor in your hand runs — the OS touch-feedback setting, battery saver and iOS's
total absence of a Vibration API are all outside the sandbox.

`paint` is the artwork bench, and it exists because the frame bench counts DOM writes and cannot see a single
repaint. It counts the paint operators in the rules that cover the board — gradient layers, shadow layers,
filters, backdrop blurs and background transitions — and multiplies each by the elements that wear it: 40
tiles, 22 colour bars, 4 corners, the board, its frame and the dice tray. Full reads 550 layers and light
182, and the suite freezes full at 600 and requires light to be at least 45% cheaper. It is a relative
instrument: a layer is not a millisecond, and it says nothing about the rasteriser or the GPU.

`dance` is the rhythm bench, and it exists because "more variety" and "more dance energy" are countable.
The drum helpers tag the voices they build, so the bench can render each of the 32 bars on its own,
bucket every percussion hit to a 16th of a beat and compare bars by what lands where. It reports, per
section, how many bars are distinct from each other, kicks a bar, hats a bar, off-beat accents, how many
bars carry a backbeat, and how many hits sit off the 8th grid, plus how many different hat patterns each
section uses. It fails if a pass drops below 18 distinct bars of 32 (it was 13 before this bench
existed — the groove was 2 bars on repeat and the drop was 3 across 12), if the drop falls under 6
distinct bars or the groove under 3, if the drop uses fewer than 3 hat patterns, if the drop averages
under 4 kicks or 10 hats a bar, under 4 off-beat accents a bar, or if any groove or drop bar loses its
backbeat. It counts percussion only, so melodic variety is still the ear's business.

`timbre` is the brightness bench, and it exists because "the high notes sound twangy" is not something a
level meter can see. It renders every bar, reads each pulse oscillator's actual pitch off the node and
its harmonic series off the `PeriodicWave`, then reports the fundamental, harmonic count, spectral
centroid and highest partial per voice. The pulse waves are band-limited by pitch — a 110 Hz bass keeps
27 harmonics, a 933 Hz lead gets 5 — because a fixed harmonic count means the high notes carry their
energy far above themselves. It fails if any pulse voice's spectral centroid passes 2800 Hz, which is the
twang, or if any partial passes 6200 Hz. Before this bench existed the brightest voice measured a
centroid of 12,490 Hz with partials out to 47.5 kHz; it now reads 2,416 Hz and 5.2 kHz.

The audio benches also hold the production techniques in place: `mix` fails if the build stops opening a
filter (a start at or under 500 Hz arriving over 12 kHz), if the bar before the drop stops being a hole
under bar 13 by 3 dB, if bar 19 stops voicing its chord extension (the ninth the phrase resolves to), or
if either mix slider leaks into the other bus, or if the harbour goes quiet — a foghorn missing under the
breakdown, no bell where the drop lands, no ping in the groove, no gulls in the quiet. `dance` fails if the 16th hats lose their swing (under 3
ms off the grid).

It covers board label fitting, token positioning, the even-build rule, house/hotel accounting,
animation and sound coverage for money, GO, jail and the piece the token must still carry at Detention,
cards and turn changes, doubles re-rolls,
full CPU games through to bankruptcy, human-turn games, deed-deck grouping and swipe cycling,
the audio mix on top of the sound coverage above, the purchase card (its contents, the Buy and Skip answers, the shortfall state, and that it closes
on every exit), the auction a skip opens (bids inside cash, the last bidder paying, an empty auction
leaving the deed with the bank, and no auction reaching a save), the music arrangement shape, AudioContext suspend/close recovery, the save-slot round trip
(metadata, `pending` clearing, delete, refusing finished games, and the autosave following every turn
and every close over its one slot), the direction and the geometry of
every money flow (player to player between the squares they stand on, payer to the board centre,
centre to the receiver), the computer traders (how a set-completing deed is valued, when one is taken and
when it is refused, the price of a set-completing street against a low and a fair offer, even building and
the reserve, the offer naming the deed it needs, the human offer sheet and the memory of a decline), the six
opponents (six distinct policies, six different prices for one deed, no human prompt ever reached in a
six-handed game of computers, and floors on trades, colour groups formed, bankruptcies and houses over six
seeded games), the look of the sheet (both token sets carrying the same names, no undefined or
dead custom property, the board moulding, tile sheen, bar bevel, compass ring and brass crests), the
haptic cues (each one firing from its own event, at a duration a motor can render, and still firing with
the animation API and the board's geometry taken away), the cards (both of them flipping in and out, neither
leaving the screen before its exit has run, and both still fading rather than popping when motion is calm) and the
settings gates (motion, haptics, wake lock, and the light/dark look with its `theme-color` sync).

## Online

Two people, two devices, no server and no account.

**Menu → Play online.** One player taps **Host a table** and sends the code it shows to the other. The other taps
**Join a table**, pastes it, and sends back the reply code. When the host pastes that reply and taps **Connect**,
the table is ready: choose 2, 3, 4 or 6 seats, and computers take every seat the two of you do not.

The two browsers link to each other directly and encrypted — nothing is uploaded, and there is nothing to sign up
for. The cost of that is the two codes: they are long, so they travel through whatever chat you already use, and
there is no room list to browse.

The host's device runs the match, so the table ends if the host leaves. The guest's moves are checked on the host
exactly as your own taps are, so a broken or hostile connection cannot move a deed that is not its to move.

Two caveats worth knowing before you plan an evening around it. Some networks — locked-down offices, some mobile
carriers — block the direct connection, and no amount of software here can fix that without a relay server
somebody has to own. And this has been proven against a simulated transport, not yet on two real phones.

## Releases

1. Bump `<meta name="hc-version">` in `index.html`.
2. Add the entry at the top of `CHANGELOG.md` with the same version.
3. Run both checks above.
4. Merge; GitHub Pages rebuilds the site.
