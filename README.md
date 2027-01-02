# AILG — AI Learning Game

**AILG** is a third-person learning adventure, built in Unreal Engine 5.9 (pure C++), that teaches modern AI literacy by making the curriculum's mental models *playable*.

You start the game as a complete beginner on the Orientation Isle. The world is structured exactly like a structured AI knowledge base: twelve modules become twelve zones, forty-six chapters become forty-six levels. Each lesson's core idea is embodied by a game mechanic — the attention budget becomes a real resource meter, prompt injection becomes enemies that whisper fake instructions, the verification protocol becomes a detective minigame. You gain **Insight** by passing each lesson's self-check gate, and knowledge is the only thing that unlocks the world.

> **The intention of this repository**
> 1. Teach the AI Mastery curriculum (Dec 2026 edition) through play, not text.
> 2. Make every mechanic faithful to the real concept — no shallow "quiz reskins".
> 3. Keep all curriculum content as data (`Data/Curriculum.json`), so lessons can be corrected and extended without touching code.
> 4. Be a project a complete beginner can open, run, and grow with. The code is heavily commented as a teaching artifact.
> 5. Let coding agents build the actual features: intent and structure live here in the docs; the work lives in focused, documented commits.

## Curriculum source

The game content is compiled from the **AI Mastery Knowledge Base — December 2026 Edition** (11 modules, 40 chapters) living in the author's Google Drive. The knowledge base is itself written for two readers at once — a human learner and a future AI agent — and this game is that second reader, built.

A second knowledge base (**AI for Web Development & MCP**, 12 modules, 56 chapters) is planned as endgame/expansion zones (see the roadmap in `Docs/GDD.md`). Its first six lessons already exist as **The Frontier**, the endgame zone past the Summit.

## Repository map

| Path | What it is |
|---|---|
| `AILG.uproject` | The Unreal Engine 5.9 project file |
| `Source/` | All C++ (gameplay module `AILG`) |
| `Data/Curriculum.json` | The game's entire curriculum content (compiled from the KB) |
| `Config/` | Engine + game configuration |
| `Docs/GDD.md` | Game design document: vision, pillars, zones, progression |
| `Docs/CURRICULUM-MAP.md` | The heart: all 40 lessons mapped to zones, mechanics, gates |
| `Docs/ARCHITECTURE.md` | C++ systems, data flow, extension guide |
| `Docs/SETUP.md` | From zero to running the game (written for UE beginners) |
| `Docs/CONTENT-PIPELINE.md` | How the Drive knowledge base syncs into the game |
| `games/` | Playable browser games published by GitHub Pages (see [Games](#games)) |
| `AGENTS.md` | Instructions for coding agents working on this repo |

## Games

Small, self-contained browser games live in `games/` and are served by GitHub Pages. Each one
is a single HTML file with no build step, carrying its own verification scripts and changelog.

| Game | Play | What it is |
|---|---|---|
| **Harbor City** | <https://gbtiffcloud.github.io/ailg/games/harbor-city/> | A mobile-first property trading board game for 2–6 players on one device. Original setting, procedural audio, no dependencies. See [`games/harbor-city/README.md`](games/harbor-city/README.md). |
| **Pac Heroes** | <https://gbtiffcloud.github.io/ailg/games/pac-heroes/> | Pac-style arcade game. |

Verification for the games runs in CI (`.github/workflows/games.yml`) on any pull request that
touches `games/**`.

## Quick start (the short version)

Full walkthrough in [`Docs/SETUP.md`](Docs/SETUP.md).

1. Clone this repository.
2. Right-click `AILG.uproject` → **Generate Visual Studio project files**.
3. Open the `.sln`, select **Development Editor | Win64**, build.
4. Open `AILG.uproject` (UE 5.9), create a **Basic** level, press **Play**.
5. WASD to move, mouse to look, `E` to study a Knowledge Fragment, `1/2/3` to answer a gate, `H` for a hint. Watch the **ATTENTION** meter: studying and hinting spend it, and standing still refills it.

The game is fully playable with **zero editor assets**: raw-key input and on-screen text stand in until real widgets and meshes replace them (the code was designed so that swap needs no gameplay changes).

## Progression in one paragraph

Walk the zone → find the glowing **Knowledge Fragment** → study it (mental model + key ideas appear, saved to your Lab Notebook) → face the **Self-Check Gate** wall → answer its "check yourself" questions → the wall opens, you gain Insight (50 + the lesson's honest time estimate), and the lessons that list it as a prerequisite unlock. Everything persists automatically between sessions.

## Status

- **v0.1 (current):** project compiles and plays with zero assets. Curriculum loads from JSON (46 lessons across 12 modules, prereq-gated), fragments teach, gates quiz, progression persists, console commands allow testing (`AILGJournal`, `AILGCompleteLesson`, `AILGReset`).
- **v0.2 (current):** the first two real mechanics, both faithful to the curriculum. **Attention** is a live context budget: first-time study and hints spend it, standing still refills it, and an empty meter refuses to teach you anything. **Prompt injections** are wandering hazards that print confident fake instructions; obeying one costs attention and breaks your streak. Flawless gate runs build a streak that pays bonus Insight.
- **v0.3 (next):** UMG journal + quiz UI, Enhanced Input, zone map (Orientation Isle), real level building.
- **v0.4+:** per-lesson mechanics from `Docs/CURRICULUM-MAP.md`, one zone per module, all the way to the Teaching Tower.

## Content attribution

Curriculum text is condensed from the AI Mastery Knowledge Base (Dec 2026 edition), which itself compiles from public sources with per-claim source IDs and confidence tags. The game data preserves the mental models and key strategies; see `Docs/CONTENT-PIPELINE.md` for fidelity and update rules. Reuse with attribution to the original sources.
