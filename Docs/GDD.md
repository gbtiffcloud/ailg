# GDD — AI Learning Game (AILG)

Version 0.1 · December 2026

## Vision

**AILG teaches modern AI literacy by making the curriculum's mental models playable.**

A complete beginner walks onto the Orientation Isle knowing nothing. Forty lessons later they stand on the Teaching Tower, explaining what they learned to an NPC — because the last lesson says that teaching is how you prove mastery. Between those two points, every idea is *done*, not read: the player manages a real attention budget, routes tasks through an effort dial, builds agent harnesses, gets burned by prompt-injection whisperers, and reads benchmarks like a lawyer in a courtroom.

The source curriculum is the **AI Mastery Knowledge Base (Dec 2026 edition)** — 11 modules, 40 chapters, each with a fixed template (mental model → strategies → failure modes → exercise → check yourself). That template maps cleanly onto game structure:

| KB concept | Game element |
|---|---|
| Module | Zone (a district with one theme) |
| Lesson | Level (fragment + gate + mechanic) |
| Mental model | The mechanic — you operate it |
| Failure modes | The enemies/traps of the level |
| Exercise | The gate's challenge |
| "Check yourself" | The Self-Check Gate questions |
| `my-lab.md` advice | The Lab Notebook (J key) |

## Design pillars

1. **The mechanic IS the mental model.** The attention budget lesson isn't a quiz about attention; it's a level where your light dims as you carry more tokens. If a mechanic can't be honest about the concept, cut it.
2. **Knowledge is progression.** Nothing opens without passing a self-check. Insight points are earned only by completing lessons (50 + the lesson's honest minutes). No grinding, no side content that dodges learning.
3. **The notebook is the point.** The KB's own advice — keep a running lab notebook — becomes the save file's face: every studied lesson lives in your notebook, the in-game record of what you asked, what came back, and what surprised you.
4. **Failure modes are the enemies.** Each lesson's "fails when" text is enemy design: the confidence trap, context rot, one-shotting agents, injection whisperers. The player learns to *feel* failure before reading its name.
5. **The game is a good citizen of the KB.** Numbers decay in weeks; methods don't. Curriculum data carries the KB's confidence discipline, and the content pipeline keeps the game in sync with the knowledge base, not with rumors.

## Core loop

```
enter zone → find Knowledge Fragment → study (mental model + key ideas)
→ play the lesson's mechanic (v0.3+)
→ Self-Check Gate (2 questions, retry allowed, explanations always shown)
→ wall opens · Insight awarded · prereqs unlocked → next lesson
```

Session shape: 20–40 minutes (one or two modules), matching the KB's honest time estimates. Difficulty curve: the KB's own prereq graph (see `Data/Curriculum.json` `prereqs`), never reinvented.

## The world: eleven zones

Modules become districts on one contiguous island (v0.2+). Full lesson-by-lesson mapping with mechanics: **`CURRICULUM-MAP.md`** (the heart of this document).

| Zone | Module | The question it answers |
|---|---|---|
| The Orientation Isle | 00 | "What am I even looking at?" |
| The Machine Room | 01 | "How does this thing work, roughly?" |
| The Context Garden | 02 | "Why do my prompts work one day and fail the next?" |
| The Agency District | 03 | "How do I get it to actually do things?" |
| The Archives | 04 | "How do I make it know my stuff and stop inventing?" |
| The Proving Grounds | 05 | "How do I know it works, before and after I ship?" |
| The Token Exchange | 06 | "Why is this expensive, and how do I make it cheap?" |
| The Senses Quarter | 07 | "What about images, PDFs, voice and video?" |
| The Firewall | 08 | "How does this hurt me, and what do I do?" |
| The Workshop | 09 | "Just show me what to do on Monday." |
| The Summit | 10 | "Prove it, and teach it." |

## Systems (v0.1, all shipped)

- **Knowledge Fragment** (amber orb): studying writes the lesson to your notebook and unlocks its gate.
- **Self-Check Gate** (red wall → green light): 1–3 multiple-choice questions per lesson, retry allowed, explanations shown for right *and* wrong answers. Pass = lesson completed, wall opens, Insight awarded.
- **Progression** (subsystem + save): studied/completed lesson sets, Insight points, prereq checks, autosave.
- **Lab Notebook** (J key): everything studied, `[x]` when passed, Insight total.
- **Console commands** for testing: `AILGJournal`, `AILGCompleteLesson`, `AILGReset`, `AILGAnswer`.

## Roadmap

- **v0.2 — The Orientation Isle.** Real UMG widgets (journal, quiz, lesson card), Enhanced Input, first real map with the Trailhead, Five-Layer Tower and Rumor Mill, a skeletal-mesh avatar.
- **v0.3 — The Machine Room.** First mechanic levels: Token Press (you are the next-token predictor), Attention Ledger (context-rot resource maze), Effort Dial (routing puzzle), Model Gallery (registry/trading cards).
- **v0.4 — v1.0.** One zone per module, in curriculum order. Each zone adds one systemic trick (economy, security sieges, evaluation courtrooms). The Teaching Tower finale: teach an NPC; it "fails" your explanation exactly where your understanding is thin.
- **Expansion — The MCP Port.** Zones from the second knowledge base (AI for Web Development & MCP, 56 chapters): the Protocol Plaza becomes a full port district where MCP servers dock.

## Art & audio direction (placeholder until v0.3)

Low-poly, flat-shaded, high-contrast zones; each module gets a two-color identity (amber orbs and green/red gates are already systemic). Diegetic UI: notebook as a physical object, gates as physical walls. Audio: quiet ambient per zone, chord on lesson pass.

## Out of scope (deliberately)

Leaderboards, procedural content generation, narrative cutscenes, multiplayer. The curriculum is the content; the mechanics are the presentation.
