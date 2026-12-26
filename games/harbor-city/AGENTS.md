# AGENTS.md — Harbor City

Guidance for any agent working on this game. Read this before touching `index.html`; it records the
release path, the traps, and the measurement method that took a full session to work out.

Status: Harbor City **0.40.0** is what is served (check `<meta name="hc-version">` and `git log` for the current
head — never trust a SHA written down in a doc). Live: <https://gbtiffcloud.github.io/ailg/games/harbor-city/>

**If you are starting a session to make the opponents stronger, read §6 "the brief for the next session" first,
then §4 for the method. §6 names the four experiments in order, the numbers that close each rejected idea, and
the external derivation behind every constant it asks you to move.**

## 1. What this is

One self-contained file: `games/harbor-city/index.html` — markup, one `<style>`, one `<script>`, no build
step, no dependencies, no network, no external assets. Budget 400 KB (currently ~228 KB).

| What | Where |
|---|---|
| The game | `index.html` |
| Static audit | `tools/check.mjs` |
| Headless harness | `tools/harness.js` |
| Landing distribution, measured | `tools/landing.js` |
| Third-party yardstick brain | `tools/reference.js` |
| Release notes | `CHANGELOG.md` — the top `## [x.y.z]` must equal `<meta name="hc-version">` |
| Player docs | `README.md` |
| CI | `.github/workflows/games.yml` — runs both checks on any PR touching `games/**` |

    cd games/harbor-city
    node tools/check.mjs                                   # static audit
    node --max-old-space-size=900 tools/harness.js all     # ~20 s, must print ALL SIMULATIONS PASSED

Run the harness **twice**; a silent exit is a failure, not a pass. It used to happen: an unbounded `await` on a
game promise let the process drain its event loop and exit **0** with no output, which CI reads as green. A 900 s
watchdog now turns that into a printed failure (§4). `personas` is the six-opponent bench and
plays six seeded six-handed games of computers in about five seconds. Single suite while iterating:
`node --max-old-space-size=900 tools/harness.js fit` (modes: `all ui fit houses fx doubles cpu human deeds
offer auction slots money sound mix dance timbre perf frame jail haptics paint cards look ai personas settings`).

## 2. Releasing: two hops, both required

GitHub Pages is pinned to the branch **`vibe/pac-heroes-975c32`**, not `main`. Merging to main publishes
nothing.

    # hop 1 — feature into main
    git checkout -b vibe/<slug>-<suffix> origin/main
    git push -u origin vibe/<slug>-<suffix>
    gh pr create --repo gbtiffcloud/ailg --draft --head vibe/<slug>-<suffix> --title "$(cat /tmp/t.txt)" --body-file /tmp/b.md
    gh pr ready <n> && gh pr merge <n> --merge

    # hop 2 — release into the branch Pages serves. Copy the game files, do NOT merge main.
    git remote set-branches --add origin vibe/pac-heroes-975c32   # a fresh clone needs this
    git fetch origin main vibe/pac-heroes-975c32
    git checkout -b vibe/publish-harbor-city-<ver>-<suffix> origin/vibe/pac-heroes-975c32
    git checkout origin/main -- games/harbor-city/index.html games/harbor-city/README.md \
        games/harbor-city/CHANGELOG.md games/harbor-city/AGENTS.md \
        games/harbor-city/tools/harness.js
    node tools/check.mjs && node --max-old-space-size=900 tools/harness.js all
    git push -u origin vibe/publish-harbor-city-<ver>-<suffix>
    gh pr create --repo gbtiffcloud/ailg --base vibe/pac-heroes-975c32 --head <that branch> ...
    gh pr merge <n> --merge

    # verify the rebuild, not the merge
    gh api repos/gbtiffcloud/ailg/pages/builds/latest --jq '.status+" "+.commit'   # wait for "built <sha>"
    curl -s https://gbtiffcloud.github.io/ailg/games/harbor-city/ | grep -o 'hc-version" content="[^"]*"'

Never push directly to the served branch, never force-push it, never delete it. It carries
`games/pac-heroes/`, a stricter `tools/check.mjs`, and until 0.21.0 a 0.6.1 fix that existed nowhere else.

**Hop 2 copies files instead of merging, and that list is exact.** Do not run `git merge origin/main`
into the served branch: it deletes `games/pac-heroes/` (trap 9), and it would replace the served branch's
stricter `check.mjs` with main's looser one (trap 4). Copying that list of five files moves the game and
nothing else; if a release changes a sixth file inside `games/harbor-city/`, add it to the list.

A docs-only change (like this file) needs no release hop — only game changes do.

## 3. Traps

1. **Pages ≠ main.** See §2. Merging to main is half a release.
2. **Fresh clones have no `origin/vibe/pac-heroes-975c32`.** `git fetch origin <branch>` fills `FETCH_HEAD`
   only; without `git remote set-branches --add` the checkout fails and you silently merge onto the wrong
   branch. I did exactly that once.
3. **The 0.6.1 `fxDeedTag` fix is now on `main` too** (it reached main with #55 and was kept on purpose by
   #56), so `index.html` no longer diverges between the branches and release merges stop conflicting on
   it. Keep it: `grep -c fxDeedTag games/harbor-city/index.html` → 2 on both branches.
4. **The served branch's `check.mjs` is stricter than main's**: it rejects duplicate top-level class rules.
   Never edit `check.mjs` on main (it makes every release merge conflict there).
5. **Version + changelog move in one commit.** New behaviour = MINOR, fixes = PATCH, save-format break =
   MAJOR. `check.mjs` fails if the meta tag and the top changelog heading disagree.
6. **A new `state.pending` value must be handled by every prompt driver.** If the state always has a sheet
   open (`askSheet`), the harness's generic `getSheet() → answerSheet(true)` covers `pump()` and
   `doublesTest()` for free — that is how `'trade'` works. Give options **boolean** values so
   `answerSheet(true)` means accept. A pending state with no sheet open hangs every test.
7. **No browser in the sandbox.** You cannot screenshot. Visual claims rest on `check.mjs`, the `look` mode,
   hand-computed contrast, and the human looking at their phone. Say so instead of implying you saw it.
8. **The board is entirely CSS.** Colours are custom properties on `:root` with a dark set of the same names
   on `html[data-theme="dark"]` (43 tokens). `SETTINGS.applyTheme()` writes `data-theme` and repaints
   `<meta name="theme-color">`. Add a colour as a token in both blocks or the `look` mode fails.

9. **`main`'s history has an add-then-remove of `games/pac-heroes/`, so merging main into the served
   branch deletes the live draft game.** PR #55 was cut from the release branch instead of `main` and
   carried the whole served tree onto `main`; #56 removed it again. A revert cannot undo that, because
   the merge base between `main` and the served branch now *contains* `pac-heroes`, so `main`'s deletion
   is what a three-way merge applies. This is why hop 2 copies files (see §2). Do not "clean up" the two
   commits in `main`'s history without re-checking this.

## 4. Measuring AI strength (mandatory before claiming an improvement)

Win rates in this game are enormously noisy: 48-game A/B swings ±6 games, and I shipped three wrong
conclusions before fixing the method. Do all four:

1. **Seed per game** — `let x = (n*2654435761)>>>0; Math.random = () => (x = (x*1664525+1013904223)>>>0)/4294967296;`
2. **Alternate seats** across the game index so first-mover bias cancels.
3. **Yield on `setImmediate`** in `pump()` (already the case, keep it) — a 4 ms timer made replays drift.
4. **Include a null control in the same run** (both seats identical). The tested seat wins **58%** in the null
   case; without it every reading is off by 8 points.

`tools/probe.js` is the committed instrument and it does all four for you:

    cd games/harbor-city
    node tools/probe.js --ref 0817422 --games 96             # frozen brain on half the seats
    node tools/probe.js --ref 0817422 --games 96 --control   # seat-bias baseline, same seeds

It lifts `propValue`, `bundleValue`, `spareDeeds`, `aiTradeIdeas`, `aiFindTrade` and `aiTryTrade` out of `git`
at `--ref`, wraps them per seat, alternates which half runs the frozen brain, and prints net worth, mean
finishing rank, best-seat wins, trades, sets, rounds, bankruptcies and `hits=old:N,new:M`. A ratio from it is
evidence only when all of these hold:

- `--control` prints `new:0` and a non-zero `old`; a mixed run prints both non-zero. A run that seats one brain
  everywhere exits with an error instead of printing a ratio — that guard exists because it once did not.
- A second invocation reproduces the first to the digit.
- **The mirror passes**: point `--ref` at the same code the working tree is running and the split run must equal
  its own `--control` exactly. That is the fidelity test for the extraction, and it is the check that would have
  caught the 0.78× that was never measured. (A `git stash create` sha works as a ref for uncommitted code.)
- The ratio is divided by the control at the same `--games` and `--seed`. Seats carry different personas, so the
  control reads 0.939–0.954, not 1.00; an un-divided ratio measures the persona pair as much as the brain.

One game runs per process. `harness.js` retains ~35 MB per finished game and a leftover turn shifts the next
game's seeded stream, so `--batch N` changes the answer (2.49 at 8, 1.70 at 1 on eight seeds); it is faster and
its figures are not comparable.

**Do not claim a gain below +8 points over null on 200+ games.** Parity is parity — say so.

### The reference bench: the only yardstick here that is not our own past

Every number above compares this repo with an older version of itself, which cannot answer "is this a good
player". `tools/reference.js` is a third-party yardstick: the 28-parameter genome from the published Monopoly
strategy search at `ryan-ltt.github.io/monopoly`, tuned by coordinate ascent over ~415,000 four-player games on
the standard board, ported onto this board's state. It drives eleven hooks per seat — buy, invest, auction ask
and answer, jail, both sides of a trade, and liquidation — so it plays the whole game its own way. It is a
heuristic, not a search player: beating it means "better than a well-tuned Monopoly bot", not "hard for a
strong human".

    node tools/probe.js --reference --paired --games 96            # our six vs the reference
    node tools/probe.js --reference --paired --control --games 48  # reference vs reference

The provenance matters because their repository is private and their page carries no licence: what is ported is
the *model* — parameter names, published values, the shape of their valuations and rules — re-expressed against
`TILES`, `groupStatus`, `houseCost` and this game's protocols. No code was copied, and no absolute win rate from
their study applies here; their board has 28 properties and different cards. The file header lists exactly what
is faithful and what had to be adapted.

**Always run `--paired` with `--reference`.** In the unpaired split the two halves play *different* game seeds,
so a reference-vs-reference control — identical brains on every seat — bounces between **0.997 and 1.243**, and
dividing by it is dividing by noise. `--paired` plays every seed twice with the halves swapped, which cancels
seat order and seed assignment together: the same control then reads **exactly 1.000**, wins split 48/48, mean
rank 2.50/2.50. If a paired control is not exactly 1.000, something is wrong with the seat split, not with the
brain.

### The six against a third-party reference: 0.86×, and behind (0.40.0)

Four seats, one game per process, paired role swap, ours against `tools/reference.js`:

| | seed 0, 192 games | seed 1, 192 games | pooled, 384 games |
|---|---|---|---|
| net worth, ours ÷ reference | 0.762 | 0.967 | **0.858** |
| games our best seat beat theirs | 77 vs 115 (40%) | 96 vs 96 (50%) | 173 vs 211 (**45%**) |
| mean finishing rank, ours vs theirs | 2.60 vs 2.40 | 2.48 vs 2.52 | — |
| trades per game | 2.1 | 2.4 | — |

Read it plainly: **the six are not good Monopoly players yet.** They are close and they are behind — 0.86× a
third-party tuned heuristic's net worth and 45% of games, on their own board, with their own traffic model. The
reference also trades more than they do (3.2 trades a game when it plays all four seats, against their ~2.2).

What it does that they do not, worth testing one at a time in this order:

1. **It is near-total in buying.** Its rule is "buy unless the purchase leaves you under ~$195", not a
   per-persona floor. Our own history agrees — getting the aggression backwards cost 46% — and the six still
   hold different hand-set `buy` values.
2. **It demands 1.75× when selling**, plus a 1.5× premium for every deed it already holds in that group. That is
   stricter than `acceptMargin`, and it is the same insight as §5's clearing-price problem: the seller's price,
   not the buyer's ceiling, is what stops deals.
3. **Rails are worth 1.4× face and utilities 0.9×** — a flat class premium, where `propValue` compounds 0.4×
   per line held. Cheap to test against the rail result in §5.
4. **It stops building at three or four houses and never hotels.** Ava already caps at three; Dev and Fay do not.
5. **It never stays in jail voluntarily and pays when cash allows $50 + 0.5 × reserve.** Three personas
   (`landlord`, `shark`, `harbourmaster`) set `stayLate`.
6. **It guards a deed harder when it already holds part of that group** (`groupScarcityPremium`), which
   `blockValue` only approximates through `feedsRival`.

The caveat cuts both ways: the genome was searched on the standard board, so some of its values may be mistuned
for this one. 0.86 is "behind a strong visitor", not "provably wrong". The way to close it is to take these one
at a time through §4 and keep only what measures.

### The campaign that failed to close it, 2026-12-25

Four seats, paired, one game per process; a screen is 48 games (±7%), a confirmation 96 games per seed (±5%).
Baseline is our 0.40.0 brain: **0.858** pooled over 384 confirmed games. Everything below was measured, and
everything below was rejected.

**Single reference hooks given to our brain** — each one made us worse, and the full set read exactly 1.000,
which is the von Neumann check that the shim was faithful:

| borrowed | ratio | | borrowed | ratio |
|---|---|---|---|---|
| all eleven (identity) | 1.000 | | trade generator | 0.619 |
| buy | 0.635 | | jail | 0.598 |
| build | 0.655 | | auction | 0.562 |

**Our own constants, moved toward the reference** — no help either: build cap 4 (0.661), never stay in jail
(0.603, and the biggest single loss in the set — our three `stayLate` personas are *right* on this board),
near-total buying with a $40 floor (0.671), moderate buying (0.695), a harder seller margin at 1.45 (0.700),
trade more freely (0.621).

**Starting from the reference and keeping one of ours** — this is where signal appeared, and it inverts the
table above, because the hooks are tuned as a set, not singly:

| kept ours | ratio | | kept ours | ratio |
|---|---|---|---|---|
| `tradeAcceptable` | 1.262 | | `raiseCash` | 1.036 |
| `aiWantsBuy` | 1.254 | | `aiTradeIdeas` | 0.937 |
| `counterDeal` | 1.178 | | `aiAuctionAnswer` | 0.834 |
| `proposerPays` | 1.026 | | `aiInvest` | 0.780 |

The two best hybrids pooled to **0.982** at 96 games a seed (1.088 and 0.886), i.e. a tie with the reference and
a real gain on our 0.858 — but a 24-seed screen of the same thing read 1.439, which is the trap: **never trust a
hybrid below 96 paired games.**

That tie is also not shippable as found. Rebuilding the same hybrid natively measured worse (0.896 and 0.859 →
0.878 pooled), because making the trade model self-consistent — our seller price with our buyer valuation —
recovered the trades and lost the edge. The pure hybrid's advantage depends on its two halves disagreeing about
what a set is worth: the reference buyer values a completer at 2× list while its seller demands 1.75× that, so
trades rarely clear and the seats simply build. In other words **the best-scoring configuration wins by not
trading**, which is the opposite of what this release is for. Neither the hybrid nor any sweep of its inherited
parameters (house cap 5 → 0.793, build threshold 140 → 0.870) beat the reference honestly.

What that leaves as the real next step, in order: (1) a *graduate* of the reference's design rather than a graft
of it — one implementation, no persona/valuation mismatch, tuned on this board from the start; (2) tune the
seller margin and the buy floor *together*, since singly they measure flat but interact; (3) accept that the
personas are worth more than a single policy, since making all four seats the same persona dropped our side from
0.703 to 0.457 — two different policies at one table beat two copies of a better one.

### The other references: what is obtainable, and what the table's error is worth

`reference.js` is one bot. Three independent published models were pulled and cross-referenced against *this
game* rather than against an earlier version of it. None of them is code, so none can be grafted the way
`reference.js` was; they are yardsticks you measure against.

| source | what it gives | state |
|---|---|---|
| Truman Collins, *Probabilities in the Game of Monopoly* (`tkcs-collins.com`, tabulated at `pleacher.com`) | the stationary distribution: probability a turn **ends** on each of the 40 squares | obtained, both jail variants |
| Ervin Rodin, *A Monopoly Trade Index* (1988) | `TI = 0.45·SE* + 0.1·K* + 0.45·C*`, one TI unit ≈ **$31.20**; a single deed ≈ TI 2, a red monopoly 47.3 ($1,476), dark blue 57.2 ($1,785) | formula and calibration obtained from the secondary literature; the 1988 PDF refuses automated access |
| Alan Ding, *An Optimal Strategy for Monopoly and Why It Barely Works* (2019) | expected potential profit; how much of net worth to spend buying, by seat count | obtained |
| championship play | **no move-by-move records of any world championship game are public.** Final standings, interviews and heuristics only (Tony Shaw: "buy anything you land on", "sometimes you want to stay in jail") | not obtainable — do not go hunting again |

**`tools/landing.js` — the engine is faithful, and it was the constant that was not.**

    node tools/landing.js --games 60 --seed 0    # 13,993 turn-ends, ~1 min

It wraps `land()` (the single funnel every arrival passes through) and flushes at `nextTurn()`, so a card that
moves you records the square you finish on, and a turn that ends in jail is credited to square 10 — Collins'
definition, not "squares touched". Two independent 60-game runs read **mae 0.174 and 0.192 pp, corr 0.9667 and
0.9655** against the published table. The dice, the two decks and the jail rules in `index.html` reproduce real
Monopoly's landing distribution to within two tenths of a percentage point. The engine was never the problem.

`LANDING` was. The shipped table read **mae 0.369 pp, corr 0.7428** against the same published figure, and
over-weighted every square that is not for sale: the three Fortune squares carried 6.4 points between them
against a published 2.8, and Go to Detention carried 2.4 where the published value is 0 — mass taken straight
out of the properties, with Northgate (Illinois) understated 0.69 pp, about a fifth of its rent stream.

Replacing it with Collins' distribution (corr 0.9988 to the literature, 0.953 to the engine's own play) was
measured, 384 paired games against `reference.js`, one game per process, seats 0–1:

| table | seed 0 | seed 1 | pooled | trades / six-game set |
|---|---|---|---|---|
| shipped | 0.762 | 0.967 | **0.858** | 15 |
| the published one | 0.721 | 0.750 | **0.735** | 12–13 |

**It is 14% worse.** The deviations in that table are load-bearing. It is not a rounding error to be tidied up;
it is a tuned table that happens to disagree with the literature in a direction that suits these six, and the
`personas` suite shows the mechanism — compress the colour values and the seats agree more often, so more deals
clear. Reverted. What survives is the instrument and the answer, which closes the first half of §6 item 7: the
Monte Carlo does not need re-running, and any future change to `LANDING` starts from a measured −14%.

**Rodin's index says our trade side is missing a cost term.** A completed monopoly is worth 23.6–28.6× a single
deed in TI units. Our `setPayoff()` ranks the sets **green > yellow > red > blue** — it puts the most expensive
colour to develop first, because `setPayoff` is gross rent over `SET_HORIZON` with no development cost in it.
Green reads $3,194 against orange's $2,250 at three houses while costing $200 a house against orange's $100,
which is the one order every human source and Rodin's `C*` factor ("the extent of the investment as compared to
the available money and **potential building costs**") agree is backwards. Note the scope: `buildScore()` already
divides by `houseCost()`, so *building* is cost-aware. It is only the trade valuation that is not.

That was tried and rejected. Subtracting the cost of developing to `h` houses, with a floor of a third of gross
so nothing goes negative, does fix the ranking — **blue > yellow > green > orange > red** — and costs 5% of
strength at 96 games a seed (0.763 and 0.878, pooled **0.818** against 0.858). The reason is sharper than the
number: `setPayoff('brown')` falls from 251 to 84, and the `ai` suite goes red with *"cpu found no trade for the
deed it needs"*. A cost term that makes the cheapest sets look not worth completing stops the AI trading for
them, and brown and sky are the sets a game is actually decided by early. Any future attempt has to keep the
cheap colours above their own list value — apply the cost to the *buyer's ceiling* only, or floor it at a
multiple of the set's list price rather than a fraction of gross rent.

**Ding sets the noise floor, from outside this repo.** In a six-player game, spending as much as possible on
property is the optimum — the 3- and 4-player optima are ½ and ¾ of expected net worth, but the six-player curve
is monotone. That is independent support for the near-total buying in item 1 of the table above, on this game's
seat count. And the same paper is the honest answer to "why 96 games": a strategy with a **60% edge** in expected
profit over buy-everything still loses or ties **39% of the time**. A few points of win rate here are not a signal.

**The harness could exit 0 having measured nothing.** In the `ai` suite, `await offer` and `await decline` waited
on game promises with no bound. A promise that never settles leaves Node with an empty event loop: the process
exits **0**, prints nothing, and `all` looks like it ran. It read red or green at random, and it was red when the
negotiation work landed — the AI now *counters* a refusal, so the test answered one sheet and waited forever for a
second. Three fixes, all in `tools/harness.js`: a 900 s `realSetTimeout` watchdog that prints a failure and exits
1 if the run never finishes, bounded `Promise.race` on both awaits, and a refusal loop that answers every counter
until the offer settles — which is what a player who does not want the deal does. Both tables now pass the `ai`
suite 4 of 4.

### The brief's four experiments, measured (2026-12-26)

**First, the ruler: 0.858 does not reproduce here, and that changes what every number below means.** Running the
shipped instrument on `main` (`fb3acff`, `index.html` untouched by #102) prints **0.686 on seed 0** and **0.778 on
seed 1**, pooled **0.732**, over 768 paired game-runs (384 a seed, 192 seeds × 2 halves), one game per process,
never `--batch`. Seed 0 reproduced to the digit on a second invocation, and the paired control reads exactly
**1.000** — wins 48/48, rank 2.50/2.50, `new:0`, 96 game-runs — so the seat split is sound and the gap is not the
split. The bench is byte-identical to the one that recorded 0.858 apart from `--game` (whose default is unchanged),
and `reference.js` has not been touched since `b3538b8`. The honest read is that the earlier figure does not
reproduce on this machine and is superseded; **the baseline to beat from here is 0.732 pooled**, and every
measurement in this subsection is against it. Re-derive it before trusting anything below: one number moved 0.13
and nothing in the game did.

| experiment | seed 0 | seed 1 | pooled | trades/game | suite | verdict |
|---|---|---|---|---|---|---|
| baseline, `main` | 0.686 | 0.778 | **0.732** | 2.2 / 2.4 | green | the ruler |
| `SET_HORIZON` 45 → 28 | 0.687 | 0.769 | **0.728** | 1.9 / 2.2 | **red** | reverted |
| build cost on the buyer's ceiling only | 0.706 | not run | — | 1.8 | **red** | reverted |
| swap-first: mutual deals sorted to the front | 0.697 | not run | — | 2.2 | green | reverted |
| swap-first: mutual deals clear on $60, not `DEAL_EDGE` | 0.687 | not run | — | 2.2 | green | reverted |
| uniform buying reserve $520 (Ding) | 0.674 | 0.698 | **0.686** | 2.0 / 2.3 | green | reverted |

**`SET_HORIZON` 28 is a tie and a red suite.** 192 paired games a seed, 768 game-runs: 0.687 and 0.769, pooled
0.728 against 0.732 — inside the ±5% that means nothing, and slightly the wrong way. It also turns the `ai` suite
red with *"cpu found no trade for the deed it needs"*, the same failure that killed the cost-aware `setPayoff`
(0.818). The mechanism is the floor, not the horizon: `propValue` prices a completer as
`Math.max(tile.price * LAST_PIECE, setPayoff(p, g))`, so shortening the horizon scales gross rent down until
**`LAST_PIECE` sets the price for the cheap colours** and the completer's valuation stops responding to the set at
all. Brown at 45 reads 251; at 28 it reads ~156 against a `LAST_PIECE` floor of ~216 for a $60 deed. Rodin's two
independent valuations (27 and 31) are therefore right about the *rent stream* and wrong about this *buyer*, whose
completer term is a floor-dominated mix rather than a pure horizon. Trades fall 2.2 → 1.9, which is the opposite
of the "lowering the ceiling unsticks deals" prediction in §6. **Closed: `SET_HORIZON` is not the lever it looked
like, and any future move on it has to lift `LAST_PIECE` with it or it does nothing to cheap sets.**

**The buyer's-ceiling cost term reorders the sets exactly as Rodin asks and still loses.** This is the shape §6
prescribed as the one that did not fail: leave `setPayoff` alone, subtract the cost of developing to `h` houses
from the **completer's valuation in `propValue` only**, and let the existing `LAST_PIECE` floor catch what goes
negative. It does fix the ranking — at three houses, from this file's own gross figures and `houseCost`:
blue 2624 − 1200 = **1424** > green 3194 − 1800 = **1394** > orange 2250 − 900 = 1350 > red 2450 − 1350 = 1100,
so the most expensive colour to develop drops below the blue set, which is the ordering every outside source
agrees with. It measures **0.706 seed 0, 192 paired games, 384 game-runs** — +2.9% on 0.686, inside the ±5% band,
a tie — with trades 2.2 → 1.8 and sets formed 4.5 → 4.1, and it turns the `ai` suite **red** on the same brown
position. The arithmetic of that failure is worth keeping: brown's gross is 251 against a `LAST_PIECE` floor of
216 ($60 × 3.6), a **16% margin**, and its development cost at three houses is 2 × $50 × 3 = $300, so the ceiling
lands on the floor at 216. The floor protects brown's price *against its list value* (216 vs $60) but not its
*deal margin*, because the go/no-go test in `aiTradeIdeas` is `net >= max(60, gain * DEAL_EDGE)` — proportional to
the gain — so a 14% cut in the completer's value eats the whole of what that deal had. Seed 1 was not run: a red
suite disqualifies the change on its own, and a tie cannot ship. **Closed as a dead end in this shape: any cost
term that touches the completer's value has to reach the `ai` suite's brown margin, which means the fix has to
carry its own floor for cheap sets — or the cost belongs somewhere other than the buyer's valuation.** The
residual 0.706 → 0.732 gap says buyer overpayment for expensive colour is not where the six are losing.

**Swap-first trades cannot add volume, because there are almost no swaps to bias.** Two shapes, each 192 paired
games on seed 0 (384 game-runs): **priority** — sort mutual-completion deals to the front of `aiFindTrade` *and*
let them clear on `net >= 60` instead of `gain * DEAL_EDGE` — read **0.697** with 2.2 trades and 4.6 sets a game;
**margin only** — the same relaxation without the priority — read **0.687** with 2.2 trades and 4.5 sets. Both are
ties, and trades never rose above the **2.2** the brief set as the bar, which is the outcome to trust: the ratio
is flat because the generator has nothing to work with, not because the idea is wrong. Counting it directly, with
the generator and `executeTrade` instrumented across the six seeded six-handed games of `harness.js personas`:
**4 swap ideas generated, 3 executed deals where the partner completed a set**, against 12 where only the
proposer did. A true two-way swap — one seat holding the deed that completes the other's set while the other holds
all of the first's missing deeds — arises about **half a time a game**. Two consequences worth keeping. The 2.2
trades a game are almost all one-sided cash deals, which is why the reference's 3.2 is a different *kind* of
volume. And `playTurn` calls `aiTryTrade` exactly **once per turn**, so sorting the rare, least-likely deal class
to the front spends that single attempt on it — the priority arm's +0.011 is that effect plus noise, not a gain.
**Closed: closing the trade gap needs the seats to *create* mutually completing positions — holding a deed to
complete someone else's set on purpose — not to re-weight the swaps that happen to arise.** Anything that only
reorders `aiTradeIdeas` is measuring the population, not the policy.

**Ding's $520 reserve is a 6% loss, and it is the sharpest number in the set.** One line —
`const guard = Math.max(520, Math.round(cashReserve(p) * .5))` in `aiWantsBuy`, replacing the six hand-set
`per.buy` floors — measured **0.674 (seed 0) and 0.698 (seed 1), pooled 0.686 over 768 game-runs**, against 0.732.
That is outside the ±5% band on the pooled figure and −10% on seed 1 alone, with best-seat wins 147 → 141 and
170 → 151, trades 2.2 → 2.0, sets 4.5 → 4.4. The scope is worth being precise about: `cashReserve()` is clamped to
120–300 and `per.buy` runs 100–130, so the guard it replaced was **$100–150**, and $520 is three to five times the
actual floor — a deferential reader of "spend three-quarters of expected net worth" would not guess that the
incumbent was already spending far past that line. Ding's derivation is about *expected profit* on the standard
board; this board's rent stream and $250 start put the optimum well below it. **Closed for the four-seat bench,
and note the brief's own caveat: at six seats Ding's curve is monotone, so the product build wants a lower reserve
than this, not a higher one — this measurement argues against raising the floors at either seat count.**

**The product, six seats, and nothing kept.** Everything above is a four-seat game against a four-seat reference;
people play six seats against six personas, so the headline belongs there. Pointed at the code it is running
(`--ref 557feba`, i.e. 0.40.0 itself), `--seats 6 --paired --games 48` reads **exactly 1.000 — wins 48/48, rank
3.50/3.50, 96 game-runs — and its `--control` is identical to the digit with `new:0`**. That is §4's mirror test
passing at the seat count that matters, and it is the whole of the product result this session can honestly claim:
since every one of the four experiments was reverted, the six-seat product is 0.40.0 unchanged. The table figures
from those 96 game-runs are the number to beat next: **2.4 trades, 4.1 completed sets, 44.6 rounds, 2.2 bankruptcies
a game** (214 over 96 game-runs). Run the same command against a future candidate and it is a real six-seat A/B —
the instrument and its control both hold at six.

### The mix bench (sound design)

Sound has the same problem the AI had — you cannot hear it in this sandbox — so the numbers are the
only evidence. `node tools/harness.js mix` is that instrument:

    cd games/harbor-city && node tools/harness.js mix

The stub records every gain automation and the connections between nodes, so the bench finds each
voice's envelope peak, multiplies it by the gain on the path to the master bus (music arrives through
`musicBus` at `MUSIC_GAIN × vol`), and adds up the voices whose start/stop windows overlap. It prints
one line per effect and ends with the bed, the bed-versus-cue gap and the stack.

`SND.render(from, count, at)` exists for this: it plays bars from an index without the scheduler, which
is how the bench measures one section on its own.

Baseline at 0.25.0, with `vol = 1` (`VOL = 5.4`, limiter −4 dB at 20:1). `VOL` is `4.0` since 0.30.2, so the
absolute figures in this table sit 2.6 dB above today's: read them as comparisons between cues, not levels.

| Reading | Value |
|---|---|
| Music bed standing | −2.2 dB (duty pulses, 959 chip voices, 1 dirt stage) |
| Quietest cues | `click` +0.7, `siren` +2.3, `turnChime` +2.6, `whoosh` +2.9 |
| Mid cues | `step` +5.6, `paper` +6.2, `lose` +6.7, `boing` +7.6, `coin` +7.4 |
| Loud cues | `land` +12.1, `cash` +13.3, `build` +13.4, `clang` +15.6, `win` +16.6, `slam` +17.4 |
| `slam`+`win` over the drop | +22.5, 22.7 dB above the bed |
| Post-limiter output | −3.8 to −2.9 dBFS, never above −2.8 |

`CUE_TRIM` in `SND` is where the effect balance lives — one factor per cue, applied in `tone()` and
`noise()` to everything that is not on the music bus, so per-voice gains keep their designed shape. The
big events move least (slam .71, win .71, clang .72) because they are the reference the music is heard
against; the incidental sounds move most (`step` .55, `roll` .7, `land` .75). `step` used to measure
+10.8 dB, louder than `coins`, `paper` or `lose`.

Section profile — this is what "heavier" and "breakdown" mean numerically. It renders **every bar of
every section**, not four of each: until 0.25.0 it measured the first four bars of the drop, which is
why a whole new 8-bar arc could be added to the second half of it without moving a number.

| Section | Bars | Voices | Peak | Mean | GR max | GR duty |
|---|---|---|---|---|---|---|
| groove | 0-7 | 599 | −2.2 dB | −10.3 dB | 1.7 dB | 8% |
| break | 8-11 | 99 | −2.9 dB | −16.1 dB | 0.7 dB | 1% |
| build | 12-15 | 215 | −2.2 dB | −8.9 dB | 1.7 dB | 3% |
| drop | 16-27 | 1509 | +3.7 dB | −5.0 dB | 5.5 dB | 31% |
| outro | 28-31 | 228 | −5.3 dB | −13.9 dB | 0.0 dB | 0% |

Means are time-weighted, so sections of different lengths stay comparable; peaks and duty are honest
over their new spans.

**GR duty is the number that decides whether the music pumps.** A section above the limiter's −4 dBFS
threshold gets compressed on every dense moment and released between them, which the ear hears as the
music ducking itself. The rule is that the *music* stays largely out of the limiter — it is there to
catch the effects — so `grDuty`, the share of a section's length the limiter holds at least 0.5 dB of
reduction on, must stay under 45%. The groove reads 8% and the drop 31% — the groove's 8% is the extra
claps and syncopated kicks of 0.25.0 landing with the bass, a 1.7 dB poke rather than riding.

`grSwing` (max − min over a section) was the old guard and it was the wrong instrument: a section with
both dense and sparse bars always reports `min = 0`, so it was `max` in disguise and forbade any
transient engagement at all. At 0.22.0's bus level it forced the music down to a level the ear rejects.
`max − min` is still printed for information, but 45% duty is what fails.
The suite fails on: a single cue above +26 dB pre-limiter, a cue-over-drop stack above +30 dB, a bed
less than 20 dB under the loudest cue, anything that leaves the limiter above 0 dBFS, a drop less than
3 dB above the groove, a breakdown less than 3 dB under the groove, a second pass that repeats the
first, a drop bar that drifts from its twin on the same chord, no duty-cycle pulse wave, fewer than 50
voices on one, a missing dirt stage, an unnormalised dirt curve, nothing filtering the dirt input, a
dirt pre-filter above 1.2 kHz, a noise voice or anything above 500 Hz routed through the dirt stage, a
section asking the limiter for more than 6 dB or riding it for more than 45% of its length, a bed more
than 24 dB under the loudest cue, ducking below 30% of the music level, or a voice with no measurable
path to the master bus. Changing any gain in `SND` — `VOL`,
a voice's `gain`, `MUSIC_GAIN`, the limiter — or any of the arrangement means running `mix` and putting
the new numbers in the CHANGELOG entry.

The tightest limits are the cue gap from **both** sides and the drop's limiter duty, all three within
1.6 dB or 4 points of their caps at 0.24.0 (22.4 dB between a 20 dB floor and a 24 dB ceiling, 41% duty
against 45%). That is deliberate: the gap used to be floor-only, and 0.23.0 shipped 29.0 dB of it — the
music audible but gone — because nothing objected. `MUSIC_GAIN` above .13 now fails the gap ceiling and
the drop's duty, in that order, which is the intended order: the last time the bus went up, 0.22.0, the
drop asked the limiter for 11.5 dB and it sounded like the music was fading; the level it wants is only
reachable by taking the sub-bass out of the drop's downbeat, which is where the headroom actually was.

One thing is deliberately **not** asserted: the call-and-response between the hook and its answer. In
this arrangement the phrase choice (`pos % 2`) and the chord (`pos % 8`) are locked together, so no
render can vary one while holding the other — a test would prove nothing. It is a musical decision, and
the phone is the judge.

Read it for what it is: the figures are the **linear sum of envelope peaks**, an upper bound, not a
meter. Real voices are not phase-aligned, so the true output is lower; the limiter prediction ignores
the 2 dB knee, so it is slightly optimistic; ducking is not modelled, so the bed always reads at its
unducked level; and the fake clock only advances when the bench drives it, so a run of springy game
timers collapses into one instant (measure a single cue, never a whole action, from real gameplay).
**It measures level, not pitch or timbre** — a sub layer at 27 Hz reads identical to one at 55 Hz, so
choosing the register is a hand decision and the ear on the phone is still the judge. It also **cannot
see the distortion**: the dirt stage is a `WaveShaperNode`, and the bench only multiplies linear gains,
so it under-reports that path and never predicts the harmonics or the intermodulation. Dirt on a dense
mix turns to mush, which is why only the bass group goes through it.

### The dance bench (variety and energy)

"More variety" is a countable thing, so it has an instrument of its own: `node tools/harness.js dance`.

    cd games/harbor-city && node tools/harness.js dance

It renders each of the 32 bars separately, buckets every percussion hit to a 16th of a beat, and
compares bars by what lands where. To make that possible the drum helpers tag the voices they build —
`kick`, `snare`, `clap`, `hats`/`hats16`, `tom` and `crash` set `drumRole`, `tone()` and `noise()` copy it
onto the node as `_role`, and the bench reads it back off `node._role`.

Readings at 0.25.0, one pass:

| Section | Bars | Distinct | Kicks/bar | Hats/bar | Off-beat | Backbeat | Off-grid |
|---|---|---|---|---|---|---|---|
| groove | 8 | 4 | 4.50 | 12.0 | 4.3 | 8/8 | 4.5 |
| break | 3 | 3 | 1.00 | 5.3 | 3.0 | 0/3 | 0.0 |
| build | 4 | 3 | 1.50 | 7.0 | 3.0 | 1/4 | 0.0 |
| drop | 12 | 8 | 4.17 | 10.7 | 4.7 | 12/12 | 3.3 |
| outro | 4 | 4 | 1.50 | 7.0 | 3.0 | 4/4 | 0.0 |

The headline is **distinct bars in a pass: 20 of 32**, against 13 before this bench existed — the groove
was 2 bars on repeat and the drop was 3 bars spread over 12. It also counts **hat patterns**: 4 in the
drop and 4 in the groove.

The suite fails on: fewer than 18 distinct bars in a pass, fewer than 6 in the drop or 3 in the groove,
fewer than 3 hat patterns in the drop, a drop averaging under 4 kicks or under 10 hats a bar, under 4
off-beat accents a bar, or any groove or drop bar without a backbeat. The kick floor of 4 encodes
four-on-the-floor; the rest encode "not a loop of a loop".

Proved by putting faults back: one hat pattern everywhere → `the drop only uses 2 hat patterns, needs 3`;
hats with no off-beat → `the drop has 0.7 off-beat accents a bar`; the kick untagged → `the drop averages
0.00 kicks a bar` and `5 distinct bars in 12, needs 6`. One trap to know: collapsing the stabs to a
single rhythm, or the hats to a single pattern, can still clear the distinct-bar count, because the kick
syncopation and the drop's arc carry it — which is why hat patterns are counted separately.

Three things it does not measure. It only sees **percussion**, so the melodic variety of `PHRASES` is
invisible to it and rests on the ear. It reads a bar signature by **role and grid position**, so two bars
with the same hits at different pitches or velocities are "the same bar". And it says nothing about
whether the result is any good — 20 distinct bars could be 20 bad ones.

### The mixer

Two sliders under **Menu → Mix** set music and effects levels independently (`hc.musicVol`, `hc.fxVol`,
both 0-1, default 1 = the mix every bench measures). The routing that makes them work:

    music voices -> runBus -> musicBus (MUSIC_GAIN x vol x musicVol) -> musicFilter -> master
    effect voices -> fxBus (fxVol) ---------------------------------------> master -> limiter

Both are gain nodes *ahead of* the notes. Multiplying at note-creation time would only take effect on
the next note, and the scheduler runs 1.2 s of lookahead, so a slider would lag by seconds. `duck()`
reads `musicLevel()` so pumping follows the music slider, and `mix` asserts the separation every run:
Music at 50% leaves the bed at 50% and the effects at 100%, Effects at 50% leaves a cue at 50% and the
music at 100%.

`SND.level()` and the 60/100/135% cycle still exist in the API and are still tested by `sound`; they are
no longer surfaced in the menu, because two sliders subsume them.

### The timbre bench (brightness)

`node tools/harness.js timbre` answers "why does it sound twangy", which level and rhythm cannot:
`mix` reports loudness and `dance` reports placement, and neither can see that a note's energy is all
above it. It renders every bar, reads each pulse oscillator's real pitch off `node.frequency.value` and
its harmonic series off the `PeriodicWave` it was given, then reports per voice: duty, harmonic count,
fundamental, spectral centroid in Hz, and the highest partial in Hz.

Reading the pitch off the oscillator matters. Reading it off the cached wave does not work: the cache is
keyed on duty and harmonic count, so every note at a given duty shares one wave and a naive measurement
reports "the 880 Hz voice" for a 1760 Hz arp and understates the twang by an octave.

Readings at 0.25.1:

| Reading | 0.25.0 | 0.25.1 |
|---|---|---|
| Highest pulse note | 1760 Hz | 933 Hz |
| Harmonics on it | 27 | 5 |
| Worst spectral centroid | 12,490 Hz | 2,416 Hz |
| Highest partial | 47,520 Hz | 5,183 Hz |

The suite fails if any pulse voice's centroid passes **2800 Hz** or any partial passes **6200 Hz**. The
second guard is not about hearing a 6 kHz partial — nobody can — it is about the beat products it makes
against the partials below it.

Proved by mutation: 27 fixed harmonics → `6245Hz, above 2800 — that is the twang`; the arp back up an
octave → `3204Hz`; the band limit opened to 9 kHz → `3050Hz` and `runs to 9328Hz of partials`.

### The frame bench (render cost)

`node tools/harness.js frame` is the jank bench. The stub counts every DOM write (class change, `innerHTML`
rebuild, style write, child append/remove) and every layout flush — a flush being a geometry read that
happens while a write is still pending, which is the read-after-write that forces a synchronous layout in a
browser. The harness wraps `render()` so each call is measured on its own.

Readings at 0.29.0, from the fix that made them true:

| Render | Before | 0.29.0 |
|---|---|---|
| Idle render (nothing changed) | 86 writes, 1 flush | 0 writes, 0 flushes |
| One token step | 86 writes (2 innerHTML), 2 flushes | 2 writes (the here-ring leaving and arriving), 0 flushes |
| Four-step walk, worst render | 87 writes | 3 writes, 0 flushes |
| Renders rebuilding the chip list in a 4-step walk | 5 | 0 |

The rule the bench encodes: **a render writes only what changed, and reads geometry before it writes
anything.** A render that repeats itself writes nothing; a token step touches two tiles, not forty. It
fails on an idle render that writes at all, more than 4 writes or any flush on a step, more than one chip
rebuild in a walk, and — the other direction — on a board that drops an `owned`, `mort` or `here` class, a
here-ring left behind on the old square, chips that keep stale cash, or an action bar that ignores a new
`pending` value.

Proved by mutation: dropping the chip memo prints `a single token step rebuilds 1 innerHTML block(s)`;
moving the geometry read back after the writes prints `a single token step forces 1 layout flush(es)`.

What it cannot see: paint and compositing. 0.30.0 took the parts of that it could still assert safely — every
`animation:` declared `infinite` must now animate only `opacity` or `transform`, and `look` fails if one
animates `box-shadow` again. The three forever-pulsing indicators (`#dice.live`, `.act.primary.pulse`,
`.pchip.active`) are opacity pulses on pseudo-elements as a result. What remains unmeasured is one-shot
paint: a landing's `filter:brightness`, the cash chip's ring, the `backdrop-filter` on the dice tray, and the
`.tile` box-shadow transitions on the two squares a step touches.

### The jail bench (the set piece)

`node tools/harness.js jail` is the one bench about a single sequence, because the police car is the only
animation that moves the whole board. `fxShake()` animates `#boardwrap` — forty gradient tiles, the moulding, the
frame's ten-layer shadow — so an unpromoted transform there re-rasters the entire board every frame, and a `scale`
in its keyframes changes the raster size too. At 0.30.0 it ran unpromoted, with `scale`, three times in a second
and a half, over a full-screen `filter:hue-rotate()` siren.

The bench audits every animation the sequence starts: only `transform` and `opacity` are allowed; the board shake
must be promoted (`will-change:transform` set when it starts) and must not scale; the sequence is capped at 44
animations; exactly one landing may fire, and only once the token is on square 10; the glyph must fade out between
pickup and arrival, not before; the still beat at Detention must be at least 150 ms; and `@keyframes siren` /
`sirenBlue` may not filter or shadow.

The choreography is a beat sheet of named constants (`JAIL_PICKUP`, `JAIL_RIDE`, `JAIL_BEAT`, `JAIL_TAIL`,
`JAIL_ARRIVE`) rather than literals inside `setTimeout`, so the phases cannot drift. Keep it that way: move a
constant, do not sprinkle a new number.

### The haptics bench (feedback)

`node tools/harness.js haptics` is the only bench for an output no other mode can see, and it exists because
0.33.0 shipped a changelog claim — "the haptics path is byte-identical" — that was true and useless: `buzz()`,
`SETTINGS.buzz` and `navigator.vibrate` really had not changed, while every call to them sat **below** an
effect's early `return`. `fxDice()` bailed on `Element.animate`, `fxJailLand()` on the board's geometry,
`fxDeedOffer()` on the probe. Cue first, guard second fixes the whole class of bug, and the bench pins it:
`h.breakFx(true)` strips `animate` from `document.createElement`, `h.zeroRects(true)` zeroes every tile rect,
and every cue still has to fire.

Rules the suite encodes: a cue is `HAPTICS.play(name)` as the **first** statement of its event, never after the
sound or the guard; no pulse under `MIN_PULSE = 12` ms (the step's 4 ms was accepted by the platform and
rendered by nothing); no two cues share a pattern; the same cue inside `MIN_GAP = 30` ms is held back and
counted in `dropped`; the setting off silences it and persists; `cancel()` sends `vibrate(0)` when the page is
hidden; and a device without `navigator.vibrate` reports `label() → 'not on this device'` and
`report().supported === false` instead of pretending.

What it cannot see: the motor, the OS touch-feedback setting, battery saver, and iOS, where the Vibration API
does not exist at all. A dead phone is still the human's report, and the honest answer is the Menu row, not the
bench. Proved by putting the faults back: `HAPTICS.play('dice')` under `if(!layer) return null` prints `the dice
cue died when the animation API was taken away`; `step: [4]` prints `cue step asks for 4ms, under the 12ms floor
a motor renders`; the jail cue below `if(!c) return` prints `the jail cue died when the board had no geometry`.

### The cards

Two things on screen are cards: the fortune/civic reveal (`fxCard`) and the deed you are offered
(`fxDeedOffer`). Both enter and leave through `cardIn()`/`cardOut()` and nothing else, because the one time
this was split — a CSS `animation:cardIn` for the entry, `overlay.remove()` for the exit — the card vanished
in the frame the tap landed, and that shipped for as long as the card has existed.

The rule: **the element is removed on the exit animation's `onfinish`, never before.** Calm motion is not an
exception; it swaps the 3D turn for a 150 ms scale/translate fade but still animates both directions, so a
card can never pop. `tools/harness.js cards` asserts exactly that — the card is still on screen when the
exit begins, the exit carries `rotateY`, the card is gone after it — and `html.calm .fxCard{opacity:1;
transform:none}` must never come back, because that override is what made a calm card appear instantly.

The stub records keyframes and durations; it cannot see the flip. Whether it reads as a card turning is the
phone's judgment, so do not claim the animation looks right from a passing suite.

### The paint bench (artwork cost)

`node tools/harness.js paint` exists because `frame` counts DOM writes and **paint was the regression that
walked past it**: from 0.32.0 every tile gained the ruled-paper hairline and a brass inset keyline, and a
seeded turn measured identical DOM writes, animations and audio nodes on 0.29.0 through 0.33.0 while the
phone got choppier. The board's painted layers were the only thing that grew.

It counts paint operators per rule — gradient layers, shadow layers, `filter`, `backdrop-filter` and a
`transition` that includes `background` or `box-shadow` — and multiplies by the elements that wear it
(40 tiles, 40 icons, 22 bars, 4 corners, board, frame, dice tray). Full reads 550, light 182. `PAINT_BUDGET =
600` freezes what ships today; `PAINT_LIGHT_SHARE = .55` requires the light variant to stay meaningfully
cheaper. A new layer on `.tile` costs 40, so the budget is a real ceiling rather than a formality.

It is relative, not milliseconds, and it cannot see the rasteriser, the GPU, or how a layer is cached. The
one-tap experiment is the switch itself: **Menu → Artwork: light** is 67% of the paint for the same board,
so a phone that stutters in full and is smooth in light has told you where the time goes. Default stays
full — that is the owner's call, not the bench's.

### The perf bench (cost)

`node tools/harness.js perf` is the one bench that never listens. It renders one bar per section through
`SND.render`, counts every audio object the bar built, and finds the worst bar; it then multiplies by how
many bars a single scheduler tick has to build and asserts that burst. Modes of failure it exists for are
"scratchy at dense points" and "laggy after a while", neither of which a level bench can see.

    section   voices  nodes
    groove        40     80
    break         19     42
    build         38     80
    drop          68    142
    drop2         65    137
    outro         26     52

Budgets are `PERF_BAR_NODES = 200` on the worst bar and `PERF_TICK_NODES = 240` on the worst tick —
tightened in 0.27.0, because the 0.26.1 figures they were set from (291 a bar) would now hide a
regression the size of that whole release. The
second is the load-bearing one: a tick that builds several hundred objects is a main-thread turn long
enough to be heard as a stutter, and the tick is where 0.26.1's biggest win was.

- **Scheduler constants.** `MUSIC_LOOKAHEAD = 1.2` (seconds of music scheduled ahead), `MUSIC_TICK = 250`
  (how often the tick runs), `MUSIC_GUARD = 2` (bars per tick, a ceiling). At 138 BPM a bar is 1.74 s, so
  the lookahead covers one bar and the guard rarely binds. Do not raise the lookahead back toward 3.2 s to
  "be safe": it tripled the per-tick burst (774 nodes) and changed nothing audible. The bench computes
  `barsPerTick = min(guard, ceil(lookahead / barLen))` from these three, so a tuning change is measured,
  not argued about.
- **The teardown contract.** Every voice is created through `tone()` or `noise()`, and both register an
  `onended` that disconnects the source, its own gain and any local filter — never a shared panner. A node
  that is not disconnected stays in the graph for the life of the page and is walked on every render block,
  so cost grows with play time even though the bar looks unchanged. `perf` fails if any registered voice has
  no teardown. If you add a raw `createOscillator` outside these helpers, you own its `onended`.
- **Shaped noise buffers.** A hat, a snare body or a crash is noise plus a filter, and the filter was a
  node per hit — 13 of them a bar in the drop. `shapedBuf(kind)` renders the band once into a buffer with
  the same RBJ biquad Web Audio would have used, so the spectrum and level are unchanged while the hit
  costs two nodes instead of three and no filter CPU at all. Kinds are `hat`, `hatLow`, `body`, `snap`,
  `tick`, `crash`; anything that sweeps (`f2`) still builds a real filter, because a shape cannot sweep.
- **Shared pan buses.** `panBus(pan, target)` returns a cached `StereoPanner` for a (destination, pan ±.01)
  pair, so a bar pays for about three panners instead of one per voice — 63 → 3 in the drop. The cache is
  keyed to the bus object, and `music()` filters it back to the live `fxBus` whenever the bus is rebuilt;
  a panner that outlives its bus is a leak. `output()` applies pan before the echo send and the echo
  branches from the gain, not from the panner, so panning never doubles the send.

What it cannot say: node count is not CPU time and it is not the ear. The master limiter's gain reduction
during the drop is invisible here, so if the music still sounds torn at density the next suspects are the
drop's pre-limiter peak and the limiter itself, not the object count.

### How the music is built

- **Four chords, one loop.** `PROG` is Am–F–C–G — i–VI–III–VII — one chord a bar at 138 BPM, so the
  harmony comes round every 1.7 s and the arrangement every 32 bars. 0.26.0 had eight chords, an E7♭9
  cadence, a borrowed D major on the second pass and ninth extensions on every entry. Nobody can predict
  that inside a 55-second loop, and harmony you cannot predict is harmony you cannot remember.
- **The hook is written down, not derived.** `HOOK` and `ANSWER` hold literal MIDI notes — four per bar,
  four bars each, F4 to A5, nothing above 880 Hz. This is the change that mattered: the old melody was
  rebuilt every bar from whichever chord was current (`fig = [root, third, fifth, root+12]`), which is an
  arpeggio wearing a tune's clothes. It never repeated, so there was nothing to catch. A hook is the same
  notes every time. `HOOK` is the call over bars 1-4 of the cycle, `ANSWER` the response over bars 5-8;
  they alternate every four bars, and both end on the tonic A over the G chord so the loop restarts
  without a seam.
- **Order.** groove 0-7 (beat, bass, chords, hook stated quietly), break 8-11 (drums down to a pulse, hook
  alone with echo, snare roll on 11), build 12-15 (filter opens, roll accelerates, bar 15 empty), drop
  16-27 (everything, hook doubled an octave below, harmony on the second pass), outro 28-31. The hook is
  alone in the breakdown on purpose: that is where the ear learns it, and the drop is where it pays off.
- **Four layers, not six.** The 16th-note arpeggio, its fused twin, the ninth voicing and the second-pass
  contour inversion are gone — the arp sat in the hook's own register and fought it. What plays is drums,
  bass, chords and hook, plus one riser per build. Stabs are two a bar in the groove and four in the drop;
  the hook sits at .055 against the drop's .074, present without taking over.
- **The bass plays off the beat.** Notes land on .25, 1.25, 2.25 and 3.25 — the 16ths between the kicks —
  so a kick and a bass note never attack on the same sample. That coincidence is what made the limiter
  work hardest, and moving the bass bought headroom in both directions at once: the bed could come back
  up under the 24 dB ceiling without the drop breaking the 6 dB gain-reduction ceiling. Four notes a bar
  instead of eight.
- **Variety is per bar in the drums and per phrase in the melody.** `HATS16` rotates four 16th patterns by
  bar (`v = pos % 4`) — 12 hits with the open "and", 16 busy, 8 half-time, one that leaves the last 16th
  empty. The drop's arc adds an off-beat kick in 24-27, plus a 2.75 kick and an open 3.75 hat on
  alternating bars, which is where 22 distinct bars of 32 come from without adding a voice to play. The
  second pass swaps `HOOK`/`ANSWER` and adds a fourth below the melody in the drop.
- **The nautical accent layer.** `bell`, `horn`, `ping`, `gull` and `wash` live inside `bar()` beside
  the drum helpers and tag their voices with `_naut` through `nautRole`, the same mechanism as `_role`.
  That tag is the only reason `mix` can assert the theme exists: it renders bar 8 and fails if no
  `foghorn` sounds under the hook, bar 16 if no `bell`, bar 28 if no horn, bar 3 if no `ping`, bar 9 if
  no gull. Keep the tags on anything new.
  The bell is an inharmonic partial set (1, 2.76, 5.4 × f) on purpose — whole-number ratios would make it
  a chord and it would fight the hook. The horn is a sawtooth pair behind a 320 Hz lowpass; the wash is
  noise under a lowpass that opens. Everything sits 10-20 dB below the melody, because these are the
  harbour, not the tune.
  Headroom is the binding constraint here: the drop sits exactly on the 6 dB limiter ceiling, so the
  bell's tail is .42 s rather than .9 s, it rings a 16th after the crash rather than with it, and the
  layer costs 6 nodes in the drop bar. Any further accent has to be paid for by the limiter, not by
  shaving the arrangement further.
- **Drum helpers tag their voices** with `_role` (`kick`, `snare`, `clap`, `hat`, `tom`, `crash`) for the
  dance bench; nothing at runtime reads it.
- **Filter automation is the build.** `musicBus` feeds a lowpass (`musicFilter`) before the master, and
  the build opens it `420 → 700 → 1400 → 3200 → 15000 Hz`, one exponential ramp per bar, reset to 20 kHz
  in every other section. This is the tension mechanism from the arrangement literature rather than a
  volume rise. `mix` asserts the automation exists (a start at or under 500 Hz and an arrival at or over
  12 kHz) because the bench models gains, not filters.
- **The bar before the drop is empty.** Bar 15 keeps only a rising noise sweep and a last-beat zap — no
  kick, no bass, no stabs, no hook. It measures ~13 dB under bar 13 and the drop lands into that hole.
  `mix` fails if the gap closes below 3 dB.
- **Swing, in sixteenths.** `hats16` delays the off-16ths by `.07` of a 16th, which is 7.6 ms at
  138 BPM. The unit is the *sixteenth*, not the beat: `.018` reads as a plausible constant but measures
  2 ms and is inaudible. `dance` reads the actual offsets and fails under 3 ms.
- **The drop has an arc.** `arc = pos < 20 ? 0 : pos < 24 ? 1 : 2`. Bars 16-19 are the full band; bars
  20-23 halve the kick and put the hats on the 8ths with a 16th shaker, which is what makes 24-27 land
  when four-on-the-floor and the crash come back. Since the mix bench renders all twelve bars, that
  arc is measured rather than assumed.
- **Chip timbre.** `duty(d, f)` builds a `PeriodicWave` from the Fourier series of a pulse wave,
  `imag[k] = (2/kπ)·sin(kπd)`, cached per duty **and** harmonic count. The count is
  `min(28, ⌊PULSE_TOP/f⌋ + 1)` with `PULSE_TOP = 5000`, so the series is band-limited by pitch: a 110 Hz
  bass keeps 27 harmonics and a 933 Hz lead gets 5. Without that the same 27 harmonics rode every note
  and the high ones had a spectral centroid of 12.5 kHz. `.25` is the reedy lead, `.125` the nasal stab,
  `.5` the hollow octave. Nothing in the arrangement plays above 933 Hz — the hook tops out at A5, 880
  Hz, which is where the 0.25.1 twang fix put the ceiling. `tone({duty})` uses it and falls back to
  `type:'square'` when the browser has no `createPeriodicWave`. This is the single biggest difference
  from a plain oscillator and the reason the lead cuts through.
- **Heaviness.** The bass is a **triangle**, the NES bass channel: four notes a bar with a pick click on
  the first and third, a sine at `note−12` and a hollow octave pulse in the drop. `kick(beat, gain,
  hard)` is a 170→44 Hz sine; `hard` adds a lowpassed thump, a 92→38 Hz sub 12 ms late and a click.
  `snare(beat, gain, hard)` is a shaped-noise body plus a 235→150 Hz triangle, with a bright snap when
  `hard`.
- **The sub is one voice per downbeat.** At the drop's loudest instant the bench counts 68 voices, and
  the low end is three sources rather than seven: the hard kick's sub (.115, +12 ms), the bass sine
  (.055, +12 ms) and the crash sub (.5 × level, +15 ms). Stacking near-identical sub sines on one
  instant is mud and headroom, not weight, and a phone speaker cannot reproduce them anyway.
- **The effect balance is a table, not a scatter of gains.** `CUE_TRIM` maps each cue to one factor,
  applied by `trimmed(name, fn)` through a `cueTrim` the tone/noise builders multiply in for anything
  off the music bus. The ceiling on the cue group is the `MIX_BED_OVER` gap, so the loud events can
  barely move while the over-loud incidental sounds move a lot: `step` .55 and `roll` .7 against `slam`
  .71 and `win` .71.
- **Dirt.** `dirt(o)` builds one chain per destination: gain (.5) → **lowpass 760 Hz** → `WaveShaper`
  (tanh, 1.6 drive) → **lowpass 2.6 kHz** → target. Both filters are load-bearing. The one before the
  shaper is what keeps clipped harmonics out of the mids and highs — clipping a 3.4 kHz click or a
  square octave is the "twisted distortion" of 0.22.0; the one after removes the fizz the shaper
  generates. Only the triangle bass goes through it, and `mix` enforces that no noise voice and nothing
  above 500 Hz may be routed there. `dropDirt(target)` prunes a chain when `runBus` is swapped.
- **Ducking is proportional, shallow and slow.** `duck(k, ramp)` takes a *fraction* of
  `MUSIC_GAIN × vol` (now `.155`) and clamps it at .3, ramping down in 120 ms and back over 1.15 s. It
  used to take an absolute level — `.07` on an `.18` bus, a −8 dB hole with a 60 ms dive and a 750 ms
  recovery, fired by every cash, stamp, slam, clang and win. That was the "fading in weird spots". `mix`
  fails if a cue ever takes the music below 30% of its level.
- Fills at `pos % 4 === 3` in the drop (two toms on the last beat), crashes on bars 16 and 24, a riser on
  bar 27, and a crash on the last bar of the outro.

## 5. How the AI works today

Six opponents, one table. `PERSONAS` in `index.html` holds a row per opponent and every decision reads that
row through `personaOf(p)`, so a personality is data, not a branch. `players[i].key` names the row; a save
without one gets a key from the seat on the way in, which is why 0.38.0 is a MINOR version.

| key | who | the one thing it does that the others do not |
|---|---|---|
| `broker` | Ava | sells a set-completing street cheapest, keeps the deepest reserve, tops out at three houses |
| `landlord` | Bo | buys at a $40 reserve and builds at $90, accepts a trade only at 1.74× its loss |
| `shark` | Cass | prices a rival's near-set at 1.6× to buy the block, demands 2.5× before completing yours |
| `speculator` | Dev | bids to 95% of cash, bails at $60, mortgages as leverage |
| `grudge` | Eli | never pays bail, never spends its card, prices a rival's near-set at 1.7×, will not sell a set |
| `harbourmaster` | Fay | values a transit line at 2.1×, $300 build reserve, stays in Detention late |

- **`LANDING`** is this board's traffic, from a 3.2M-turn Monte Carlo over this file's 32 cards. **`traffic(i)`**
  is its share. Regenerate it if the board's cards or geometry ever change — the model reads the real card
  semantics (nearest transit, nearest utility, the ±3 moves, both Detention cards).
- **`buildScore(i)`** = marginal rent of the next house × `traffic(i)` ÷ `houseCost(i)`. `aiInvest` maximises
  it (`focus:'roi'`) or takes the cheapest house (`focus:'cheapest'`, Bo only). `raiseCash` sells houses in
  *ascending* `buildScore`, so it gives up the worst set first, and mortgages idle deeds before it touches
  a building at all.
- **`propValue()`** — what a deed is worth to me: **3.6×** price for a street that completes my colour
  (× `SET_EDGE`), 1.45× if I am part of it, 1.15× × `rivalNearSet()` to block, 0.9× stray, 0.6× mortgaged;
  rails compound 0.4× per line × `railBias`.
- **`blockValue()`** — what I want when **someone asks me** for a deed: 1.2× (street), 1.35× (rail/utility),
  0.6× mortgaged, but **2.6× × `SET_EDGE` when handing it over completes the asker's colour**.
  `acceptMargin(p, gives, completes)` multiplies that by `1.12 × accept × guardSet`, and charges `guardSet`
  only when the seller is *not* completing a colour of its own in the same deal. Measured 2026-12-25: Ava's
  price for one $60 set-piece is $160, Cass $380, Eli $255.
- **`tradeValue()`** — what I pay when **I** am the one proposing: a blocking tile at 1.2× list, no set
  premium. These two are deliberately different and the difference is worth ~0.7× of the whole AI. A computer
  that priced its own offers at `blockValue()` refused every deal it could afford and completed no colours:
  the four-player ratio went 0.78 → 2.29 when the generator was put back on `tradeValue()` and the
  `tradeAcceptable()` re-check was dropped from `aiTryTrade`. Do not "make the AI's offers honest" by
  pointing them at `blockValue()`. It measures worse.
- **`acceptMargin()` is one-sided on purpose.** It guards what is offered *to* the AI, which is where the human
  is, and it is the whole of the 0.37.0 exploit fix (1.34× list → 2.9×+). Since 0.40.0 the third argument
  `completes` (a set the seller finishes itself) drops the `guardSet` premium, so a mutual swap is not priced
  as a hostage sale; measured neutral, see §5.
- **`partnerAsk()` prices a *new* offer** for the proposer: it ignores cash already in the deal, which is why
  the negotiation lines are narrated from `counterDeal()`'s `ask` and not from `partnerAsk()`. Getting that
  wrong printed "wants $67 more" beside a $20 payment.
- **`aiTradeIdeas()`** is the 0.37.0 generator with two changes: it prices the partner's deed with
  `tradeValue()`, and the decline memory (`tradeKey`) is per proposer **and per deed set**. It offers spares
  only, never a deed that completes the partner's colour, caps cash at $90, and refuses to fund a partner 25%
  richer. An earlier rewrite — bundles, second-piece wants, mutual swaps, `gainsColour()` as a churn guard —
  measured 0.54. It is deleted; do not reintroduce it without a probe run.
- **`financeFor()`** is the one buying change that survived: a computer may mortgage idle deeds to reach the
  last street of a colour. `feedable()` lists the deeds that are safe to mortgage.
- **`financeFor()`** lets a computer mortgage idle deeds to buy — the last street of a colour used to be
  refused outright unless the exact cash was in hand. `feedable()` is the list of deeds that are safe to
  mortgage: no buildings in the group, and not the colour being pursued.
- **`aiJailChoice()`** weighs `rentPressure`/`setPressure` and `persona.stayLate` rather than a flat $150.
- **Auctions**: `auctionValue()` = `propValue × auctionMult ÷ 2.6`, capped by `auctionCap × cash`.
  `auctionStyle` is visible: `stonewall` bids the cap in one move, `nibble` adds 12% a turn, `flat` adds 25%.
- **All-computer games** are supported end to end: nothing sets a human `pending`, `aiPace()` shortens every
  computer pause (`SETTINGS.watch()`, `hc.watch`), and `allCpu` is set in `startGame`/`resumeSnapshot`.

### Consent, not dictation — measured, and it is worth 2.1–2.5× (0.40.0)

Until 0.40.0 a CPU-to-CPU deal never consulted the receiving seat: `aiTryTrade` called
`executeTrade(p, partner, deal, true)` and the partner had no vote on price or terms. Offers were always
accepted, which reads as one player moving deeds rather than two players dealing.

0.40.0 gives the partner the vote: `partnerAsk()` is the owner's price, `counterDeal()` names the gap,
`proposerPays()` decides whether the proposer still wants it, and `OPEN_LOW` starts offers under the ask so
the haggle is visible. Set-for-set swaps are legal, priced by `setPayoff()` (rent at three houses over
`SET_HORIZON` turns) with `SWAP_TAX` charged only when the rival's set would out-earn yours.

**Measured, four seats, 96 games per seed, one game per process, §4 instrument, ratio divided by its own
same-seed control:**

| | seed 0, 96 | seed 1, 96 | seed 0, 192 |
|---|---|---|---|
| mixed ratio (0.40.0 ÷ frozen 0.39.0 net worth) | 1.964 | 2.358 | 2.265 |
| control (seat bias, same seeds) | 0.939 | 0.954 | 0.939 |
| **corrected** | **2.09×** | **2.47×** | **2.41×** |
| best seat was a 0.40.0 one | 66/96 (69%) | 71/96 (74%) | 142/192 (74%) |
| mean rank, new vs old | 2.29 vs 2.71 | 2.25 vs 2.75 | 2.24 vs 2.76 |

Re-run to reproduce: `node tools/probe.js --ref 0817422 --games 96` and the same with `--seed 1` and
`--games 192`, each against its `--control`.

Read the caveat that belongs to that number: half the gap is that **dictation cannot defend itself**. A seat
that never refuses is extracted from and extracts in turn; a seat that prices and refuses keeps the offence and
gains the defence. That is the change, and it is worth stating as such rather than as "consent is 2.2× better
Monopoly".

An earlier revision of this section reported **0.78×** and said this change measured weaker. That figure was
withdrawn: `tools/probe.js` never dispatched, so an all-old control and a mixed run printed identical numbers.
The table statistics that were cited next to it (fewer trades, fewer sets) are still true at the table, but
they are not a head-to-head result and were never evidence of weakness.

Table statistics, six seats, six games, one brain everywhere, same seeds:

| | 0.39.0 | 0.40.0 |
|---|---|---|
| trades per game | 4.5 | 2.2 |
| peak completed colour groups in a game | 5.8 | 3.7 |
| rounds per game | 44.2 | 45.8 |
| bankruptcies over six games | 20 | 13 |

The mechanism worth remembering is the one that made the old number *look* plausible: a dictating brain
extracts from a consenting one, so a mixed table punishes consent even when every deal is individually rational
for both sides. The exception is that a dictating seat has nothing to defend with, which is why the measurement
came out the other way.

### Negotiation is priced, and the price is still too high

`acceptMargin(p, gives, completes)` charges `guardSet` only when the seller hands over a set-completer
**without** completing a set of its own. Before 0.40.0's patch both sides of a mutual swap paid the hostage
premium, so those swaps had no clearing price: the seller asked ~5–6× list against a ~3–4× ceiling.

The change is correct and it does not score. Paired on the same 192 four-seat seeds: net-worth ratio 2.319 →
2.265, best-seat wins 143 → 142, trades 3.2 → 3.3, peak sets 5.9 → 6.0. Mutual swaps are **3 in 12** six-seat
games, so removing a double charge on them cannot move a table. The clearing-price gap is still open and the
double charge was not its cause — `SET_PRICE`, the persona `guardSet` values and `LAST_PIECE × SET_EDGE` are the
real distance, and `SET_HORIZON` (45) is what decides how much the buyer will overpay.

### Every deal is readable by the whole table (0.40.0)

The owner's standing requirement: when any two opponents deal, refuse or swap, every other player can follow it.
`log()` was already shared; the lines were silent on intent. Now each event is one line naming both seats:

    Fay opens on Ava · North Line + $80 for Juniper Street, Kiln Road · Fay wants the orange set
    Ava wants $40 more · the offer is light
    Fay walks away · Ava wanted $40 more

    Eli traded with Dev · gave Bellweather Ave + $330 · got Vantage Point, Crown Harbor · Eli completes the blue set · Dev completes the sky set

`who()` prints `you` for the human seat, `tradeBasket()` renders deeds plus cash, `completesColour()` decides
whether a side finishes a colour and `tradeSets()` says so. Twelve six-seat games, one process each, measured
2026-12-25: **42** openings, **40** completed, **32** settled after a named counter, **2** walked away, **3**
mutual swaps. Every completed trade was preceded by its opening line, so no deed moves in the feed without a
reason beside it.

Two things the feed now shows that the numbers had hidden: proposers almost always pay the counter (32 of 34),
and `OPEN_LOW` is therefore close to cosmetic — the haggle is visible, but it is one-sided.

### Where the strength actually is, measured

Two benches, 2026-12-25, both 200 games, both against a frozen 0.37.0 control that scores **0.997×** against
itself and a mirror null at **53.0–53.5%**:

- **Duels** (buy/build/auction/jail only; `aiFindTrade` returns null with two players): all six **57.0%**,
  +3.5 over null. Under the +8 bar, so no claim is made. Individual: Fay +7.5, Bo +7.0, Ava +5.0, Dev +5.0,
  Eli −0.5, Cass −2.0.
- **Four players, two of the six against two 0.37.0 seats**: **2.29×** their net worth, ahead in **72%** of
  games, bankruptcies 1.06 vs 1.49. This is the claim.

The single biggest lever was not a new idea: it was putting the build reserve back near $120–150 so houses
land a lap earlier, and letting the trade generator price offers at `tradeValue()`. Getting the aggression
backwards cost 46%; every "clever" rewrite that followed cost more.

### What is still the incumbent

Buying thresholds and `cashReserve()` remain hand-set. Cass at −2.0 in a duel is the known weak point: her
3.9× ask means she never completes a colour head-to-head. Fixing her without flattening her character is the
next experiment, and it needs the probe in §4, not a guess.

### Start here: the brief for the next session

State on 2026-12-26. **0.40.0 is live** — merged through PR #100, released to the served branch by PR #101.
Its strength is measured against the previous brain (§5: 2.09–2.47× over frozen 0.39.0). Against a stranger, the
number to beat is **0.732×**, not the 0.858 this section used to carry: §4's new subsection shows 0.686 (seed 0) and
0.778 (seed 1) on the shipped instrument, reproducing to the digit and with a paired control of exactly 1.000, while
the earlier figure does not reproduce at all on this machine. **Re-derive the baseline before any measurement here —
it is the first thing that went wrong in this session.**

The goal is stated plainly so the work is not accidentally aimed elsewhere: **six opponents that a strong human
would find hard, not six opponents that beat one particular bot.** The reference is a floor and a calibrator. It
is a heuristic, not a champion.

The product-level instrument now exists and is verified: `--ref <sha> --seats 6 --paired` reads **exactly 1.000**
against its own `--control` (48 paired games, 96 game-runs, wins 48/48, rank 3.50/3.50, `new:0`), so the trade
brain can be A/B'd at the seat count people actually play. Six-seat table figures for 0.40.0 on those seeds:
**2.4 trades, 4.1 completed sets, 44.6 rounds, 3.6 bankruptcies per game**.

#### The four are measured, and all four are closed

Each was run the prescribed way — `--reference --paired`, 192 games a seed, one game per process, no `--batch` —
against **0.732**, the re-derived baseline. The full arithmetic and the mechanisms are in §4 under *the brief's four
experiments*. In one line each:

1. **`SET_HORIZON` 45 → 28: reverted, 0.728 pooled, red suite.** Rodin's 27 and 31 describe the *rent stream*; this
   buyer's completer term is `max(price × LAST_PIECE, setPayoff)`, so at 28 the floor — not the horizon — prices
   every cheap colour and brown's trade dies in the `ai` suite. Trades fell 2.2 → 1.9, the opposite of the
   prediction. A future move on this constant has to lift `LAST_PIECE` with it.
2. **Build cost on the buyer's ceiling only: reverted, 0.706 seed 0, red suite.** It does reorder the sets exactly
   as `C*` says (blue above green at three houses) and still loses, because brown's gross sits 16% above its own
   floor and the `aiTradeIdeas` margin test is proportional to the gain, so a 14% cut in the completer's value eats
   the deal whole. Any cost term has to carry its own floor for cheap sets.
3. **Swap-first trades: reverted twice, 0.697 and 0.687, trades stuck at 2.2.** Not a policy result but a
   population one: **4 swap ideas in six seeded six-handed games, 3 executed partner-completing deals** (against
   12 proposer-completing ones — the same "3 in 12" §5 records). Mutual swaps arise about half a time a game, and
   `playTurn` gives each seat exactly one trade attempt, so prioritising them spends it on the deal least likely to
   clear. **Volume needs the seats to create completing positions, not to re-rank the ones that appear.**
4. **Ding's $520 uniform reserve: reverted, 0.674 and 0.698 → pooled 0.686 (−6%).** The guard it replaces was
   $100–150 (`cashReserve()` clamps to 120–300), so "three-quarters of expected net worth" is three to five times
   the incumbent floor. It is the clearest refutation in the set, and it points the other way: this board's buying
   optimum is below Ding's standard-board figure, and the six-seat curve is monotone, so no future brief should
   raise the floors at either seat count.

#### What is left

The four external derivations were the right place to start and none of them pays. What survives is a sharper
reading of where the strength is: **the six do not lose on valuations of colour groups — they lose on deals that
never happen and positions that never form.** The next session's candidates, none of them yet measured:

- **Create swaps instead of weighting them.** Item 3's negative result says the population is the constraint. A seat
  that holds a spare deed on purpose — buying the deed that completes a rival's set so it can be traded back for the
  completer it needs — changes the population. That is a policy, not a constant, and it needs the six-seat bench.
- **The seller's price, measured as a pair.** §4 has said twice that `SET_PRICE` / `guardSet` / `LAST_PIECE ×
  SET_EDGE` is where the clearing gap lives, and that the buyer and seller sides must move together. Every single
  move on either side has measured flat or worse; none has been tried as a joint sweep with a swap-aware partner.
- **A graduate of the reference, not a graft** — §4's own first recommendation after the hybrid failed, and still
  unbuilt: one implementation, tuned on this board, no persona/valuation mismatch.

Do not re-run the four above, and re-read the closed-doors table before proposing anything that smells like them.

#### Closed doors — measured, do not re-litigate

| change | result | why it is closed |
|---|---|---|
| `SET_HORIZON` 45 → 28 (Rodin) | **0.728**, red suite | `LAST_PIECE` prices the cheap colours, not the horizon; trades fall |
| build cost on the buyer's ceiling only | **0.706** seed 0, red suite | brown sits 16% over its own floor and the margin test scales with the gain |
| swap-first `aiTradeIdeas`, either shape | 0.697 / 0.687, trades stuck at 2.2 | 4 swap ideas, 3 partner-completing deals in six games; one attempt a turn |
| uniform buying reserve $520 (Ding) | **0.686** pooled (−6%) | the incumbent floor was $100–150; Ding's optimum is above this board's |
| copy the reference's hooks (any, or all) | 0.62–1.00 | tuned as a set; borrowing one at a time makes us worse |
| correct `LANDING` to the published table | **0.735** (−14%) | its errors compress colour values, the seats agree more, more deals clear |
| `setPayoff` minus build cost | **0.818** (−5%) | brown 251→84, CPU stops trading for cheap sets |
| build cap 4 / never stay in jail / near-total buying | 0.60–0.66 | our `stayLate` personas are right on this board |
| hybrid scoring 0.982 then 0.439 on rescreen | noise | **screens under 96 paired games are not evidence** |
| find championship game logs | **do not exist publicly** | standings and heuristics only; the fandom wiki blocks automated access — do not work around it |

#### The ruler, in one paragraph

`node tools/probe.js --reference --paired --games 192 --seed 0` (and `--seed 1`). One game per process; never
`--batch`. `--paired` is mandatory: the unpaired control bounces 0.997–1.243, the paired control reads exactly
1.000. `--control` must print `new:0`; a mixed run must print both brains non-zero or the run aborts rather
than printing a plausible number. Below 96 games a seed, nothing counts. `node tools/harness.js all` twice —
a silent exit is a failure, and since §4 it is now loud. `node tools/landing.js --games 60` re-derives the
engine's own landing distribution if any doubt about `traffic()` returns.

The mechanism to keep in mind, measured three times: **disagreement is strength at this table.** Compressing
valuation spreads makes the six agree, complete more deals, and lose. Making all four seats one persona drops
our side from 0.703 to 0.457. Two different policies at one table beat two copies of a better one.

#### Current constants in `index.html`, with the independent target for each

| constant | value | what it does | external target |
|---|---|---|---|
| `SET_HORIZON` | 45 | turns of three-house rent a completed set is worth to the buyer | 28 measured: **0.728 + red suite** — keep 45 |
| `SET_PRICE` | 2.6 | seller's ask multiplier on `blockValue` | — ; seller price is what stops deals |
| `LAST_PIECE` | 3.6 | floor under the completer's value | 23.6–28.6× a single deed (Rodin) |
| `SWAP_TAX` | 1.5 | penalty when the rival's set would out-earn yours | — |
| `OPEN_LOW` | .72 | fraction of the seller's ask a proposer opens at | cosmetic: 32 of 34 counters were paid |
| `DEAL_EDGE` | .25 | share of the gain a proposer insists on keeping | — |
| buying floors (`buy`) | 100–130 per persona | when a seat will reach for a deed | $520 uniform measured: **−6%** — keep the hand-set floors |
| `LANDING` | stale by 0.37 pp | the traffic model under every valuation | do **not** correct it: worth −14% |

The tension to respect: `OPEN_LOW` and `DEAL_EDGE` decide whether haggling is *visible*; `SET_HORIZON` decides
whether the buyer *overpays*. The first two are weaker levers than they look, and the third was the strongest
suspect in this file for two releases and measured a tie when it was finally moved — with a red suite behind it.
Every external target in this table now has a measurement next to it, and **not one of them beats what is
shipped**: 0.40.0's hand-set numbers are the incumbent for a reason.

#### Product work that is not strength work

- **Difficulty as a feature**, cheap now that personality is a table: `SETTINGS.difficulty` of `fair` / `sharp`,
  persisted like `hc.watch`. `sharp` would add the one-ply expected-rent search §5 does not do.
- **Endgame awareness.** `state.roundLimit` is read only by `endOnRounds()`. Careful: `netWorth()` counts houses
  at full book value, so building near the limit is *score-neutral* — it costs survival, not points.
- **Coalition logic in 3+ seats.** `antiLeader` stops a computer funding the leader; nothing makes two chasers
  coordinate or a lost player king-make. Eli is the natural home. Negotiation is public, so a coalition would be
  visible in the log as it forms.

## 7. Don't

- No new files in `games/harbor-city/` beyond `index.html`, `README.md`, `CHANGELOG.md` and `tools/*`.
- No dependencies, no network calls, no second `<style>` or `<script>` block, no duplicate top-level class rule.
- No comments in code; the repo writes the *why* in `CHANGELOG.md` and `README.md` instead.
- Don't add a `state.pending` value without updating every driver in `tools/harness.js`.
- Don't tell the human a file "is on disk" — delivery is commits, PRs and the live URL.
