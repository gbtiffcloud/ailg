# CONTENT PIPELINE — knowledge base → game data

## Where the content comes from

The game's curriculum is compiled from the author's Google Drive:

- **AI Mastery Knowledge Base — December 2026 Edition** (11 modules, 40 chapters) — the spine of the game.
- *AI for Web Development & MCP — December 2026 Edition* (12 modules, 56 chapters) — future expansion zones (see GDD roadmap).

The Mastery KB ships its own machine-readable index (`01-MANIFEST.json`: lesson ids, titles, minutes, difficulty, prereqs, sources) plus a companion volume with every lesson's mental model, do-this, and fails-when. `Data/Curriculum.json` is the game-facing merge of those, plus game-only fields.

## What maps to what

| KB field | Game field |
|---|---|
| `id` (O##/L##, stable forever) | `id` — also the actors' `LessonId` |
| `title` | `title` |
| `minutes`, `difficulty` | `minutes` (also the Insight award: 50 + minutes), `difficulty` |
| `prereqs` | `prereqs` — the unlock graph |
| `question` (module) | `question` |
| Mental model (companion) | `mentalModel` — shown when studying the fragment |
| Do this / Key strategies | `keyIdeas[]` |
| Fails when | `failsWhen` — enemy/trap design source (CURRICULUM-MAP.md) |
| — | `zoneName`, `zoneTheme` (game-only, per module) |
| — | `gameplay` (game-only, the mechanic concept) |
| Check yourself (lesson template) | `selfChecks[]` — gate questions |

## Fidelity rules

1. **Never invent facts.** `mentalModel`, `keyIdeas`, `failsWhen` and question/answer content must be condensations of the KB. If a lesson's content is missing here, mark it `bSelfChecksPending` style gaps in the sync checklist below rather than guessing.
2. **Preserve the KB's confidence discipline.** The KB tags claims (V/S/C/X) and stale-after dates (30–90 days for numbers, ~12 months for methods). The game intentionally carries *methods* (they age well); number-heavy lessons (L04, L22...) should be re-synced from the KB when editions change.
3. **Ids are stable.** New lessons get new numbers; nothing is ever renumbered (KB convention, kept here).
4. **Question quality over quantity.** Two good questions beat six weak ones. Every question carries an `explanation` shown for both right and wrong answers — the explanation is the teaching moment.

## Sync procedure (when the KB updates)

1. Read the KB's new edition (START-HERE → MANIFEST.json → companion volume).
2. Diff against `Data/Curriculum.json` (by lesson id): update `mentalModel`, `keyIdeas`, `failsWhen`, `selfChecks`, `minutes`, `prereqs`.
3. Bump `schemaVersion` minor and note the edition in `sourceKb.edition`.
4. Run the game, check the Output Log for `ValidateCurriculum()` warnings (unknown prereqs, empty questions).
5. Commit: "content: sync curriculum from KB <edition>".

## Current sync status (v0.1)

- Structure (modules, lessons, prereqs, minutes, difficulty): **synced from the 2026-12 manifest**.
- `mentalModel` / `keyIdeas` / `failsWhen`: **condensed from the companion volume** — faithful but shortened for on-screen display; the full text remains the authority in the KB.
- `selfChecks`: **authored for v0.1 from the lesson content** (the KB's reference edition carries the official "Check yourself" sections; first full sync should replace/merge them).
- `gameplay` / `zoneName` / `zoneTheme`: **original game design** (this repo), not KB content.
