# AGENTS.md — Harbor City

Guidance for any agent working on this game. Read this before touching `index.html`; it records the
release path, the traps, and the measurement method that took a full session to work out.

Status: Harbor City **0.21.0** (check `<meta name="hc-version">` and `git log` for the current head —
never trust a SHA written down in a doc). Live: <https://gbtiffcloud.github.io/ailg/games/harbor-city/>

## 1. What this is

One self-contained file: `games/harbor-city/index.html` — markup, one `<style>`, one `<script>`, no build
step, no dependencies, no network, no external assets. Budget 400 KB (currently ~186 KB).

| What | Where |
|---|---|
| The game | `index.html` |
| Static audit | `tools/check.mjs` |
| Headless harness | `tools/harness.js` |
| Release notes | `CHANGELOG.md` — the top `## [x.y.z]` must equal `<meta name="hc-version">` |
| Player docs | `README.md` |
| CI | `.github/workflows/games.yml` — runs both checks on any PR touching `games/**` |

    cd games/harbor-city
    node tools/check.mjs                                   # static audit
    node --max-old-space-size=900 tools/harness.js all     # ~20 s, must print ALL SIMULATIONS PASSED

Run the harness **twice**; a silent exit is a failure, not a pass. Single suite while iterating:
`node --max-old-space-size=900 tools/harness.js fit` (modes: `all ui fit houses fx doubles cpu human deeds
offer auction slots money sound mix look ai settings`).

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

Recipe: temporarily add a `probe` mode to `harness.js` that spreads overrides over
`globalThis.aiWantsBuy / aiInvest / auctionValue / raiseCash / aiTryTrade` per seat, keeps frozen copies of the
old implementations, and tallies wins, net-worth margin, sets, houses, bankruptcies and trade count. Run twice
to confirm identical output, then trust it. Delete it before committing.

**Do not claim a gain below +8 points over null on 200+ games.** Parity is parity — say so.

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

Baseline at 0.21.0, with `vol = 1` (`VOL = 5.4`, limiter −4 dB at 20:1):

| Reading | Value |
|---|---|
| Music bed standing | +0.1 dB |
| Quietest cues | `click` +0.7, `siren` +2.3, `turnChime` +2.6, `whoosh` +2.9 |
| Mid cues | `paper` +7.3, `lose` +8.1, `boing` +9.3 |
| Loud cues | `land` +14.6, `cash` +15.5, `build` +15.9, `clang` +18.5, `win` +19.6, `slam` +20.4 |
| `slam`+`win` over the drop | +25.6, 21.3 dB above the bed |
| Post-limiter output | −3.8 to −2.8 dBFS, never above −2.8 |

Section profile, time-weighted mean level of four bars each — this is what "heavier" and "breakdown"
mean numerically:

| Section | Bars | Voices | Peak | Mean |
|---|---|---|---|---|
| groove | 0-7 | 221 | +0.1 dB | −6.6 dB |
| break | 8-11 | 83 | +1.7 dB | −10.8 dB |
| build | 12-15 | 183 | +2.4 dB | −4.3 dB |
| drop | 16-27 | 369 | +8.3 dB | +1.2 dB |
| outro | 28-31 | 187 | −1.7 dB | −8.6 dB |

Seven failures guard it: a single cue above +26 dB pre-limiter, a cue-over-drop stack above +30 dB, a
bed less than 20 dB under the loudest cue, anything that leaves the limiter above 0 dBFS, a drop less
than 3 dB above the groove, a breakdown less than 3 dB under the groove, or a second pass that repeats
the first exactly. Changing any gain in `SND` — `VOL`, a voice's `gain`, `MUSIC_GAIN`, the limiter — or
any of the arrangement means running `mix` and putting the new numbers in the CHANGELOG entry.

The bed-versus-cue gap is the tightest of those: 21.3 dB against a 20 dB floor. Raising the music
again means either re-baselining that floor deliberately or cutting a cue.

Read it for what it is: the figures are the **linear sum of envelope peaks**, an upper bound, not a
meter. Real voices are not phase-aligned, so the true output is lower; the limiter prediction ignores
the 2 dB knee, so it is slightly optimistic; ducking is not modelled, so the bed always reads at its
unducked level; and the fake clock only advances when the bench drives it, so a run of springy game
timers collapses into one instant (measure a single cue, never a whole action, from real gameplay).
**It measures level, not pitch or timbre** — a sub layer at 27 Hz reads identical to one at 55 Hz, so
choosing the register is a hand decision and the ear on the phone is still the judge.

### How the music is built

`PROG` is eight chords in A minor at 138 BPM; `section()` maps a bar index to
`groove 0-7 / break 8-11 / build 12-15 / drop 16-27 / outro 28-31`. Everything else is `bar()`, which
receives the chord, the next chord and the bar index:

- **`pass`** is `⌊bar/32⌋ % 2`, so the arrangement repeats every **64 bars**, not 32. The second pass
  swaps the hat pattern and its panning, adds off-beat kicks to the groove and the drop, uses a
  three-note stab voicing with a ninth instead of the plain triad, reorders the drop arpeggio and adds
  a counter-melody over it. That is where the variety comes from — not from new chords.
- **Heaviness** lives in three places: `kick(beat, gain, hard)` adds a 92→38 Hz sine and a 3.2 kHz
  click; `snare(beat, gain, hard)` adds a 1.1 kHz body and a 180 Hz thump; and the drop doubles every
  bass note with a sine at `note−12` clamped at MIDI 33 so the layer never falls below 55 Hz where a
  phone speaker cannot reach. That clamp is deliberate — see the pitch caveat above.
- **Breakdown** is bar 8 of even passes: no kick at all for a full bar, a rising noise bed and a low
  sine pedal. Bar 11 turns it around with eight accelerating snares, a four-tom run and a sweep.
- Fills at `pos % 4 === 3` in the drop (four toms on the last beat), crashes on bars 16 and 24, and a
  crash on the last bar of the outro.

## 5. How the AI works today

- `propValue()` — one valuation everywhere: set-completing street 2.6× price, partner in the group 1.45×,
  block 1.15×, stray 0.9×, mortgaged 0.6×; rails compound 0.4× per line held.
- `blockValue()` — what a player *gives up*: 1.2× (street), 1.35× (rail/utility), 0.6× mortgaged. This
  asymmetry is the only reason a trade ever clears.
- `aiTradeIdeas()` / `aiFindTrade()` / `aiTryTrade()` — computers look for the last street or two of a colour
  group at the start of their turn, offer a spare deed first and cash only from a clear surplus, never with the
  clear leader, never out of a group with buildings. With two players left they do not trade at all (measured:
  trading in a duel loses 31/60 against 35/60, 27 bankruptcies against 16). Offers to the human arrive as a
  `'trade'` sheet; a decline is remembered for eight rounds (`tradeMemory`, reset per game).
- `aiUnmortgage()` runs before building — computers used to leave mortgages dead all game because
  `canUnmortgage()` was only reachable from the deed UI.
- **Buying, building, auctions and cash-raising are still the original greedy logic**, because every measured
  re-tune was worse: value-weighted buying made them more conservative (6.9 houses per game against 9.8),
  rent-gain-sorted building likewise, and denying a rival by bidding up at auction scored 23/60. That greedy
  logic is the incumbent to beat.

## 6. Where to take it next

The game looks right and the computers participate; what they are not is *hard*. Hand-tuned thresholds did not
beat the incumbent, so the next lever is decision quality, not another constant.

1. **Build the bench first** (§4). No strategy work before the instrument exists.
2. **Search instead of heuristics.** Score each candidate purchase or house by expected rent delta over the next
   N turns (landing probability × rent increase − cash cost − rent you can no longer cover), pick the best
   under a liquidity constraint. Target: +10 points over null on 200 seeded duels.
3. **Endgame awareness.** With a round limit set, `endOnRounds()` ranks on net worth; computers should stop
   sinking cash into houses they cannot recover near the limit.
4. **Then difficulty as a product feature**: `SETTINGS.difficulty` of `fair` / `sharp`, persisted like `hc.theme`,
   surfaced in **Menu** next to **Look**, documented in `rulesScreen()`, `README.md` and `CHANGELOG.md`, with a
   harness assertion per mode.

Unmeasured ideas worth trying: a three-house rush (the 3→4 house rent jump is the big one), jail strategy (pay
bail when a set is exposed), coalition logic in 3+ games (back whoever is chasing the leader), and re-testing
trade aggression in multiplayer — the duel result may not transfer.

## 7. Don't

- No new files in `games/harbor-city/` beyond `index.html`, `README.md`, `CHANGELOG.md` and `tools/*`.
- No dependencies, no network calls, no second `<style>` or `<script>` block, no duplicate top-level class rule.
- No comments in code; the repo writes the *why* in `CHANGELOG.md` and `README.md` instead.
- Don't add a `state.pending` value without updating every driver in `tools/harness.js`.
- Don't tell the human a file "is on disk" — delivery is commits, PRs and the live URL.
