# PAC-HEROES 3D

A 3D Pac-Man game you play in a browser, with a roster of spoof superheroes. The maze, side tunnels, pellet
economy, power pellets, four villain personalities, scatter/chase phases, ghost house, fright chain and per-level
speedup are faithful to Pac-Man. On top of that, each hero carries a signature power that charges as you eat. The
heroes are knock-offs with kitchen equipment for gear, picked at the start of a run.

It builds to **one self-contained HTML file** (Three.js inlined, no network calls, no assets) that runs from a
phone, a desktop, or a `file://` path.

## Play

Open the deployed page (GitHub Pages) on any device, or open `index.html` from disk.

Pick a hero, then clear the grid:

| Action | Phone | Desktop |
| --- | --- | --- |
| Move | swipe anywhere, or the D-pad | arrows / WASD |
| Fire your special | the round **SPECIAL** button | `Space` |
| Cycle camera | CAM button | `C` |
| Pause | `II` button | `P` or `Esc` |
| Restart after game over | PLAY AGAIN | `Enter` |

- **Energy pellets** are 10 points each; clearing the board pays `500 x level` and starts the next, faster level.
- **Infinity Stones** (the four big glowing pellets) frighten every villain for a few seconds. Banishing them in
  one fright is worth 200, 400, 800, then 1600 - the chain resets when the fright ends.
- Contact with an unfrightened villain costs a life. Three lives, then the run ends. Best score is kept in
  `localStorage`.
- **The side tunnels work.** Row 15 is open at both edges: walk off one side and you come out the other. Camera
  snaps instead of sweeping across the board.
- **Your special charges as you collect.** Every pellet adds 1, every Infinity Stone adds 8, and the meter caps at
  40 - so a fresh special roughly every 40 pellets. The button's ring fills as you charge and pulses when it is
  ready.

Three cameras: high follow (best for reading the maze), chase cam, and full-board overhead.

## The roster

Heroes are player choices; villains are the ghosts. Both are defined in one place - `src/level.ts` - so a reskin is
a data edit, not a code change.

| Heroes | Villains |
| --- | --- |
| Rustbucket, Captain Colander, Sledgelord, Cranky Bulk | Bamboozle, Tinpot, The Great Grape, Bonehead |

### Hero specials

Each hero fires a different power from the same button, so the choice changes how you play, not just what you see.

| Hero | Special | Effect |
| --- | --- | --- |
| Rustbucket | Rust Bolt | Banishes the two closest villains, walls ignored |
| Captain Colander | Lid Ricochet | Banishes every villain sharing your row or column |
| Sledgelord | Mallet Thunder | Freezes all villains for 6s; frozen villains can be taken |
| Cranky Bulk | Tantrum | Banishes villains within 5 tiles and makes you untouchable for 4s |

Powers are pure rules code in `firePower()` in `src/game.ts`; `src/level.ts` holds the tuning numbers
(`powerMax`, `powerBanishScore`, `freezeDuration`, `smashRadius`, `invulnDuration`).

Villain AI is the classic four: a direct chaser, an ambusher that targets four tiles ahead of the hero, a flanker
that pivots on the chaser's position, and a shy one that breaks off when it gets close.

## Layout

| Path | What it is |
| --- | --- |
| `src/level.ts` | Maze layout, roster, colors, and all gameplay tuning numbers |
| `src/grid.ts` | Tile grid: walls, the ghost-house door, pellets, connectivity validation |
| `src/entities.ts` | Grid-locked movement for the hero and the four villain personalities |
| `src/game.ts` | Rules and state machine: scoring, fright, phases, lives, levels. No rendering |
| `src/render.ts` | The Three.js stage: instanced maze, pellets, lighting, shadows, three camera rigs |
| `src/characters.ts` | Character rigs: articulated heroes and villain faces, plus their float poses |
| `src/anim.ts` | Animation clips and state machine: idle, walk, eat, cast, death, spawn |
| `src/vfx.ts` | Ability effects: shockwaves, sparks, pillars, beams, frost rings |
| `src/palette.ts` | The single source of truth for colours, lights, camera and scales |
| `src/input.ts` | Keyboard, swipe, D-pad and toolbar wiring |
| `src/audio.ts` | WebAudio sound effects, generated - no audio files |
| `src/main.ts` | DOM shell: menu, HUD, overlays, hero selection |
| `src/index.html` | Markup and CSS; the build inlines the bundle into it |
| `tests/game.test.mjs` | Headless tests that drive real gameplay frames and build real characters |
| `index.html` | **Generated.** The built single-file game, committed so Pages can serve it |

`game.ts` never touches the DOM or Three.js: it talks to a `GameView` interface, which the tests replace with a
recorder. That is why the mechanics are testable without a browser or a GPU.

## Build and test

```bash
npm install
npm run build      # writes dist/pac-heroes.html and refreshes index.html for Pages
npm test           # maze validation + 13 gameplay tests, no browser needed
npm run typecheck
```

`index.html` at the folder root is the deployable artifact, regenerated by `npm run build`. It is committed
deliberately: GitHub Pages serves static files and has no build step, so the page has to exist in the tree. It is
the only generated file in this folder; edit `src/` and rebuild, never edit it by hand.

## Characters are geometry, not assets

There are no model files, textures or downloads in this folder. Every character is built from Three.js primitives
at runtime, in `src/characters.ts`.

Heroes are articulated rigs, not single blobs: hip -> knee and shoulder -> elbow pivot chains, so the walk cycle
swings limbs from the joints and the torso bobs with the stride. The detail on top is the joke, and it has to land
at 90px, so every gag is a silhouette change rather than a texture: Rustbucket wears an inverted bucket with a
bent handle, rivets, a dent and a broken antenna, with tape over the chest, one oversized pauldron, one knee pad
and a bare bulb where a power source should be; Captain Colander wears the colander - holes, rim and both handles -
and carries a bin lid with a star painted on off-centre; Sledgelord's winged helm is a pair of rubber gloves, his
cape is a striped bath towel and he swings a croquet mallet; Cranky Bulk is shoulders and fists in a layered tutu,
with a bowler hat two sizes too small.

Villains keep the classic ghost silhouette - a lathed bell with five drifting skirt lobes - but each wears its own
head, so they read as characters instead of recolours: Bamboozle's bent coat-hanger antlers and paper crown,
Tinpot's tin-can head with rolled ribs and a wind-up key in its back, The Great Grape's purple skin and shovel
chin, and Bonehead's bare crimson skull with chipped teeth and a nightcap.

Scale is tuned against the follow camera, not against the reference sheet. That camera looks steeply down, so a
character's screen width matters more than its height: a tall thin figure loses to a short wide one. Every hero is
sized to cover more pixels than any villain in the same frame (a headless test enforces it), because the player is
the one character who is always seen from behind at the worst distance the framing allows. For the same reason legs
keep the hero's own hue instead of near-black, so the lower half stays visible against the dark corridor floor, and
dents are shaded with the surface's own colour rather than a black blob, which otherwise reads as a hole.

Two things make this read as "solid" rather than flat: a PMREM environment map generated from a procedural room,
which gives the armour something to reflect, and a shadow-casting key light (1024px on phones, 2048 on desktop)
with ACES filmic tone mapping. Additive bloom on top makes the neon rims, stone pellets and ability effects glow.

### Animation

Heroes run a clip-based state machine in `src/anim.ts`, not rigid part rotation: idle breathing, a walk cycle
with counter-swinging arms and a bobbing torso, a chomp on every pellet, a per-hero cast animation (bolt arms
thrust forward, lid sweep, mallet raised then slammed, tantrum crouch and pound), a death spin and a spawn rise.
Clips blend into each other, so state changes never snap.

### Ability effects

`src/vfx.ts` is a small pooled effect system built from the same geometry as everything else: expanding shockwave
rings, shard bursts with gravity, a light pillar for thunder, beams for the repulsor, and frost rings with shards.
Every effect expires and disposes itself. All of it is additive glow, so bloom catches it.

If you ever want downloaded GLB characters instead, note the trade: the roster is deliberately not licensed
character art, and no downloaded pack will match it. Swapping in generic GLB humans means adding binary assets and
a loader for a worse fit.

## Credits and IP

Pac-Man's mechanics are freely cloneable; the maze, pellets, ghost behaviours and scoring in this folder are an
original implementation of them. The roster is parody of the genre rather than of any single franchise: Rustbucket,
Captain Colander, Sledgelord, Cranky Bulk, Bamboozle, Tinpot, The Great Grape and Bonehead are invented characters,
built from primitives in `src/characters.ts`, with no licensed name, design or logo reproduced.

The whole roster lives in `HEROES` and `GHOSTS` in `src/level.ts`. A new hero is a data entry plus one branch in
`buildHero`, keyed on its `shape`; a new villain is a data entry plus one branch in `buildVillain`, keyed on its
`id`.
