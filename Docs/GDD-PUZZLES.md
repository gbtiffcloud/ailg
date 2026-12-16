# GDD — Puzzle Design: Tomb Raider archetypes as AI lessons

This document turns the curriculum into **tombs**. It exists because a learning
game whose levels are labelled boxes does not teach anything: the player reads,
answers a multiple-choice wall, and moves on. A Tomb Raider-style tomb teaches
the *same* content through the shape of the space.

Sources for the design analysis (checked Dec 2026):
- *Designing and Integrating Puzzles in Action-Adventure Games* — gamedeveloper.com
- *Digging deeper: Creating the perfect puzzle in Rise of the Tomb Raider* — gamedeveloper.com
- *Environmental Narrative and Rhythm in Tomb Raider Series* — Rana Jahani, Medium
- Tomb Raider franchise feature "The Tombs" — tombraider.com
- Rise of the Tomb Raider reviews (lighting/palette discussion) — GameGrin, Destructoid

## What Tomb Raider actually does

**Puzzle categories** (from the design literature, in the order they appear in a
tomb):

| Archetype | What the player does | Why it works |
|---|---|---|
| **Object-based** | Finds a thing (key, stone, relic) and inserts it somewhere | Exploration becomes progress; the world is the inventory |
| **Mechanism-based** | Operates counterweights, cogs, levers, pulleys | The mechanism is themed to the culture, so it teaches *who built this* |
| **Traversal / acrobatic** | Leaps chasms, climbs, swings, times a jump | Skill expression; the level is the obstacle |
| **Natural crossing** | Redirects water, wind, fire, light | Reads as physics, not as a lock-and-key |
| **Nested puzzle** | Solves several small puzzles to enable one big one | Rise's key idea: a "Big Problem" the layout itself expresses |
| **Traps** | Times movement past spikes, darts, boulders | Makes stillness dangerous and movement meaningful |

**The vibe** (lighting and space, which is most of the "feel"):
- **Enclosed and vertical.** Tombs are interiors with shafts, ledges and pits.
  You look *up* and *down*, not across a flat plane.
- **Local light sources.** Torches, braziers, glow sticks. The room is dark; the
  light tells you where to go. Contrast is orange (fire) against cyan (cold
  ambient, water, mineral).
- **Fog and shafts.** Volumetric light through gaps; god rays through an oculus.
- **Stillness with sound.** Quiet ambient bed, then a swell at discovery.
- **Environmental storytelling.** Murals, carvings, corpses, offerings: the room
  explains the civilisation before any UI does.
- **Reward for looking.** Optional tombs reward observation, not combat.

## Mapping: AI concepts → tomb mechanics

Each lesson keeps its data (`Data/Curriculum.json`) but gains a *mechanic* the
space enforces. The first four are buildable now; the rest need new actor code.

| Lesson | AI concept | Tomb expression | Buildable |
|---|---|---|---|
| `O1` | A knowledge base must be verifiable | **The Seal Chamber**: three pedestals, only one relic true. The false ones are rumours (glowing, confident, wrong). Reading the wall carving tells you which. | Yes — place three fragments, two decoys |
| `O2` | The five-layer mental model | **The Nested Vault**: five locks in series, each unlocking the next (layer → layer). You must understand the chain, not guess | Partial — five gates in series |
| `O3` | Verification protocol | **The Ledger**: a counterweight that only accepts *dated* stones; undated stones are too light and the floor drops | Needs new actor |
| `L07` (context) | Context budget | **The Lamp Oil**: your light burns while you read. Reading everything is impossible; choose what matters | Attention meter already does this |
| `L19` (prompt injection) | Untrusted instructions | **Whispering idols**: carvings that speak confident instructions. Obeying costs light and breaks your streak | Yes — `APromptInjection` |
| `L27` (dependency risk) | Slopsquatting | **The False Relic**: a relic that *looks* like the one the carving describes, planted by someone else | Needs new actor |
| Compound traps | Context rot | **The Crumbling Floor**: carrying too many relics (context) makes the floor give way | Needs new actor |

## The first tomb: "The Threshold"

Module 00's zone. Layout (centimetres, player enters from -X):

```
                 +---------------------------+
                 |        DAIS (h=400)       |   inner sanctum: O3
                 |   [gate: needs O2 done]   |
                 +------------+--------------+
   niche O1          PIT (water)         niche O3
  +-------+      +-------------+      +---------+
  | orb   |      |  bridge     |      |  orb    |
  +-------+      +-------------+      +---------+
                 |        |                  |
             pillars    braziers         rubble
                 |        |                  |
        +--------+--------+------------------+
        |           ENTRANCE CORRIDOR        |
        +------------------------------------+
```

- **Oculus** in the ceiling above the pit: the only natural light, a gold shaft
  through volumetric fog. This is the single strongest "tomb" cue and costs
  nothing but geometry.
- **Three niches** on the south wall, one per Orientation lesson, each with a
  pedestal, an orb, and a stone slab gate.
- **Flooded pit** with a stone bridge: makes the space vertical and gives the
  one traversal moment.
- **Braziers** at the pit corners and the dais; **wall torches** in the corridor.
- **Palette**: sandstone `(0.45,0.35,0.22)`, wet stone `(0.18,0.16,0.14)`,
  flame emissive `(1.0,0.35,0.05)`, water `(0.02,0.05,0.06)`, cold fill
  `(0.35,0.45,0.55)` so fire reads orange against it.

## What this game cannot do yet, and why

Stated plainly so nobody mistakes the above for the finished article:

- **No character.** `AAILGCharacter` is a cube body with a spring arm. Lara is a
  skeletal mesh with a 2,000-hour animation set. This needs purchased or
  hand-authored rigged assets — not something an agent can write as text.
- **No audio.** Ambience and score require `.wav` assets. Sound is half of
  Tomb Raider's atmosphere; a silent tomb feels like a test map.
- **No physics puzzles.** Counterweights, swinging platforms and collapsing
  floors need `UPhysicsConstraintComponent` rigs and per-puzzle tuning.
- **No climbing.** Traversal needs a ledge/grab system and animations.

So the target is "**reads as a tomb at a glance, and teaches through space**",
not "is Tomb Raider". The gap is art and animation, and it is closing from the
code side as each mechanic lands.

## Level flow: "The Threshold" as a sequence, not a room

Derived from the supplied map concept (start → exploration → intro puzzle →
traversal → basecamp → reinforcement → hazard → platforming → main tomb room
with mural goal and vistas). Each beat carries an AI concept:

| # | Beat (from the map) | Space | AI concept it teaches |
|---|---|---|---|
| 1 | Start area + Basecamp 1 | Small antechamber, shrine, one orb | `O1` — a knowledge base must be checkable; the shrine is where you keep notes |
| 2 | Exploration area + context action | Crawl tunnel with a low ceiling, rubble, side alcoves | Discovery costs effort; you choose what to read |
| 3 | Puzzle Concept Intro + External Vista | Gallery with an open arch onto a lit valley; orb + gate | `O2` — the five layers: each arch is a layer, the gate needs all of them |
| 4 | Simple traversal (running) | Colonnade corridor, braziers | Flow state: no decisions, just movement |
| 5 | Basecamp 2 + Reinforcement | Shrine; second gate with a hint available | `O3` — verification protocol; hints cost attention |
| 6 | Hazard space | Whispering idols either side of the path | Prompt injection: untrusted instructions |
| 7 | Moderate traversal (basic platforming) | Stepping stones across the chasm, gaps to jump | Careful answering beats guessing (one wrong step = restart the run) |
| 8 | Challenging traversal (timed) | Narrow ledge over the flooded pit, timed brazier | Attention budget: you cannot do everything |
| 9 | Main tomb room + Mural | Colossal cavern, three sealed gates, mural panel, internal vista | Synthesis: the mural only opens when all three are proven |

Honest stub status: **combat spaces** are hazard spaces (whispering idols), because
no enemy or health system exists. **Crawl/wall-squeeze** are low-ceiling tunnels
rather than a crouch mechanic. **Timed traversal** is a geometry + light cue, not
a timer yet.
