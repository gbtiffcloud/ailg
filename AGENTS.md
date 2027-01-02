# AGENTS.md

This file orients any coding agent (Vibe Code, Copilot, Cursor, or a future teammate) working in this repository. Read it before writing any code.

## Not everything here is Unreal

`games/` holds self-contained browser games published to GitHub Pages — plain HTML/CSS/JS, no engine, no
build step. They are not part of the Unreal module and none of the Unreal rules below apply to them.

- `games/harbor-city/` — **Harbor City**, a property trading board game. Start with
  [`games/harbor-city/AGENTS.md`](games/harbor-city/AGENTS.md): release path, traps, and how to measure AI
  changes before claiming an improvement.
- `games/pac-heroes/` — an unmerged draft that the served branch also publishes.

Pages is pinned to the branch `vibe/pac-heroes-975c32`, so a game change reaches the live site in two hops
(feature PR into `main`, then a release PR into that branch). Details in the Harbor City notes.

## What this project is

AILG (AI Learning Game) is an Unreal Engine **5.9**, **C++** (not Blueprint-first) third-person learning game. All curriculum content is data (`Data/Curriculum.json`); all mechanics are code (`Source/AILG/`). The design intent lives in `Docs/` — especially `GDD.md` and `CURRICULUM-MAP.md`. When asked for a feature, check the map first: most lessons already have a designed mechanic.

## Ground rules

1. **Never commit generated files.** `Binaries/`, `Intermediate/`, `Saved/`, `DerivedDataCache/`, `.sln`, `.vs/` are ignored (see `.gitignore`). Commit source, config, `Data/`, `Docs/`, and `Content/` assets when they exist.
2. **No binary assets from agents.** Agents write text (code, JSON, docs). `.uasset`/`.umap` files are created by the human in the Unreal editor (or by build scripts later). If a feature seems to need an asset, write the C++/JSON side and document the exact editor steps in `Docs/SETUP.md` or the commit message.
3. **The curriculum is data.** To add/fix a lesson's text or questions, edit `Data/Curriculum.json` — never hardcode lesson content in C++. Schema is mirrored in `Source/AILG/Public/Curriculum/CurriculumTypes.h`; keep both in sync.
4. **USTRUCT/JSON discipline.** `FJsonObjectConverter` maps JSON keys to UPROPERTY names (case-insensitive). New fields default silently when missing in JSON. After schema changes, run the game and check the log for `ValidateCurriculum()` warnings.
5. **Content fidelity.** Mental models, strategies, and self-check questions are condensed from the AI Mastery Knowledge Base (see `Docs/CONTENT-PIPELINE.md`). Preserve its claims, numbers, and spirit; do not invent facts. When uncertain, mark the lesson for re-sync.
6. **Teaching codebase.** The owner is learning Unreal and C++. Comment *why*, not just *what*. Prefer plain, boring, correct UE patterns over clever ones. Name things after the concept they teach.

## Build

- Generate: right-click `AILG.uproject` → "Generate Visual Studio project files" (or `UnrealBuildTool.exe -projectfiles`).
- Build editor: `Development Editor | Win64` in Visual Studio, or command line:
  `Engine\Build\BatchFiles\Build.bat AILGEditor Win64 Development -project="path\to\AILG.uproject" -WaitMutex`
- No agent runs builds locally in this repo yet: the human builds in Visual Studio. Keep commits small and compiling.

## Conventions

- Module: `AILG`. Class prefix `AILG` (e.g., `AAILGCharacter`), file layout `Public/<Area>/` + `Private/<Area>/`.
- Include paths: relative to module include roots (`"Curriculum/CurriculumTypes.h"`).
- Log: `UE_LOG(LogAILG, ...)` — one category for the game.
- Subsystems (GameInstance) own state; actors are thin and data-driven; UI reads subsystems via delegates.
- v0.1 input is raw-key bound in `AAILGPlayerController::SetupInputComponent`; the Enhanced Input upgrade path is documented in `ARCHITECTURE.md`. Don't half-migrate.
- On-screen debug messages are the v0.1 "UI" (keys 0-8 shared, 200+ fragment, 300+ gate, 900 injection — see `AAILGPlayerController` header). When adding real UMG widgets, bind to the existing delegates; do not duplicate game state in widgets.
- Attention is session state on `AAILGPlayerController`; charge it with `SpendAttention()` before granting anything, and never save it. Streaks live in `UProgressionSubsystem` and the save.

## Mechanics map (v0.2)

| Mechanic | Class | Lesson it teaches |
|---|---|---|
| Attention / context budget | `AAILGPlayerController` | context rot, effort budgeting |
| Hints that cost attention | `ASelfCheckGate::RevealHint` | trade-offs, verification cost |
| Flawless streak + Insight bonus | `UProgressionSubsystem` | careful answering beats guessing |
| Prompt injection hazards | `APromptInjection` | untrusted instructions inside data |

## Testing without playing

Console commands in PIE (backtick):
`AILGJournal`, `AILGCompleteLesson L02`, `AILGReset`, `AILGAnswer 1`.

## Roadmap pointers

- v0.2: UMG journal/quiz widgets, Enhanced Input, first real map.
- v0.3+: per-lesson mechanics per `Docs/CURRICULUM-MAP.md` (start with Module 00 zone: "The Orientation Isle").
