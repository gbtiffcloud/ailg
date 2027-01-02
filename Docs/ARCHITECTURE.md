# ARCHITECTURE — how the C++ is organized

## The shape of the system

```
Data/Curriculum.json
        │  (FJsonObjectConverter, one-to-one with USTRUCTs)
        ▼
UCurriculumSubsystem ──── owns Modules[] ──► FModuleData → FLessonData → FSelfCheckQuestion
        │ lookups: FindLesson / FindModule / prereq graph
        ▼
AKnowledgeFragment (amber orb)          ASelfCheckGate (red→green wall)
   "study" = MarkStudied()                 quiz = SelfChecks[], SubmitAnswer()
        │                                  "pass" = CompleteLesson()
        └────────────┬─────────────────────────┘
                     ▼
UProgressionSubsystem ── StudiedLessons / CompletedLessons / InsightPoints / streak
        │ IsUnlocked(): prereqs completed?        autosave
        ▼
UAILGSaveGame  (slot "AILGSlot" — five fields + SchemaVersion, immune to content edits)

AAILGGameModeBase ── defaults: AAILGCharacter + AAILGPlayerController
AAILGPlayerController ── raw-key input (v0.1), interact trace, notebook, console cmds
        │ Attention (session resource: study + hint cost, idle regen)
        ▼
APromptInjection (magenta sigil) ── whispers fake instructions; obeying costs attention + streak
```

## The rules that keep it clean

1. **Subsystems own state** (GameInstance subsystems survive level travel). Actors are thin: they look up their lesson by `LessonId` and delegate to subsystems. No actor holds curriculum or progression state.
2. **Content is data.** Lesson text lives in `Data/Curriculum.json`; the JSON schema is mirrored in `CurriculumTypes.h`. Both change together.
3. **Delegates at the seams.** `OnFragmentStudied`, `OnGatePassed`, `OnLessonStudied/Completed`, `OnInsightChanged`, `OnStreakChanged`, `OnCurriculumLoaded` — future UMG widgets bind to these; they never re-implement game logic.
4. **The v0.1 HUD is debug text** with fixed on-screen message keys (`AAILGPlayerController` header documents the shared ones; fragments use 200+, gates 300+, injections 900). Replacing it with widgets is purely additive.
5. **Session state is not saved, progress is.** Attention lives on the player controller and resets every session, because it models a working context window. Streaks live in the save because chasing a best-ever number is the point.
6. **Costs are charged before rewards.** The controller owns the attention price list; gates and fragments only ask `SpendAttention()` and obey the answer. One place to tune difficulty, no duplicated arithmetic.

## Class-by-class

| Class | File | Responsibility |
|---|---|---|
| `FAILGModule` | `Public/AILG.h` + `AILG.cpp` | Module entry + `LogAILG` category |
| `AILGGameModeBase` | `AILGGameModeBase.*` | Pawn/controller defaults; startup curriculum log |
| `UCurriculumSubsystem` | `Curriculum/*` | Load/validate/serve curriculum; JSON parsing |
| `UProgressionSubsystem` | `Progression/*` | Studied/completed/Insight; prereq checks; autosave |
| `UAILGSaveGame` | `Progression/AILGSaveGame.*` | Three persisted fields |
| `IInteractable` | `Interaction/Interactable.h` | Prompt + Interact contract |
| `AAILGCharacter` | `Player/*` | Blocky avatar + third-person camera (asset-free) |
| `AAILGPlayerController` | `Player/*` | Input, interact sweep, notebook, console commands |
| `AKnowledgeFragment` | `World/*` | Teaches a lesson; MarkStudied |
| `ASelfCheckGate` | `World/*` | Quizzes; hints; streak result; opens the wall |
| `APromptInjection` | `World/*` | Wandering hazard that whispers injected instructions |

### The class-path trap (cost us a silent failure once)

Anywhere a class is named as a *string* — an `.ini` setting, a Python
`load_class` call, a spawn-by-path call — you must use the name UHT
**registers**, which is the C++ class name with its type prefix stripped:

| C++ class | Registered path |
|---|---|
| `AILGGameModeBase` | `/Script/AILG.ILGGameModeBase` |
| `AAILGCharacter` | `/Script/AILG.AILGCharacter` |
| `AKnowledgeFragment` | `/Script/AILG.KnowledgeFragment` |

`GlobalDefaultGameMode` pointed at `/Script/AILG.AILGGameModeBase` for a while,
which does not exist. Nothing crashed: the log said
`Failed to find object 'Class ...'`, then `Game class is 'GameModeBase'`, and the
game ran with no attention meter and no custom input. If the HUD ever vanishes,
check that line in `Saved/Logs/AILG.log` first.

The related trap: state that only exists once a GameInstance does.
`Curriculum loaded: N modules, N lessons` logs on PIE start, not editor start,
so an empty Output Log before pressing Play is normal.

## How to add things

**A new level mechanic (v0.3+, from CURRICULUM-MAP.md):**
1. Create `Source/AILG/Public/World/<MechanicName>.h` + private `.cpp`.
2. Give it a `LessonId` UPROPERTY and implement `IInteractable` (or drive it from a level script).
3. Read lesson data via `UCurriculumSubsystem::FindLesson`; write progress via `UProgressionSubsystem`.
4. Do not fork the quiz/gate logic — subclass or reuse `ASelfCheckGate`.

**A new UI widget (v0.2):** create the UMG widget in the editor, bind to the delegates listed above, call the BlueprintCallable/Exec functions. Keep every piece of state in the subsystems.

**Enhanced Input upgrade (v0.2):** create `IA_Move`, `IA_Look`, `IA_Jump`, `IA_Interact`, `IA_Journal`, `IA_Answer` assets + one IMC in the editor; in `AAILGPlayerController::SetupInputComponent`, bind them on an `UEnhancedInputComponent` and delete the raw-key bindings. Nothing else changes (the handlers already exist).

**Upgrading the avatar:** make a `BP_AILGCharacter` Blueprint child of `AAILGCharacter`, assign a skeletal mesh + anim blueprint in the editor, set `Game Default Pawn Class` in Project Settings, then delete `BodyProxy` usage.

**Editor steps that require no code** (a level author can do all of these):
placing fragments/gates, setting `LessonId`, scaling the wall, lighting, building levels.

## The attention system, and how to tune it

`AAILGPlayerController` owns it. Three numbers, all `EditDefaultsOnly`:

| Property | Default | Effect |
|---|---|---|
| `AttentionMax` | 100 | Size of the pool: about five studies, or six hints |
| `AttentionRegenPerSecond` | 6 | Refill rate, and **only while standing still** |
| `HintAttentionCost` | 10 | Price of narrowing a question to two options |

Costs are set by the consumer: `AKnowledgeFragment::StudyAttentionCost` (18, first study only — re-reading is free) and `ASelfCheckGate::QuizAttentionCost` (15, to open a quiz). Lower them if playtesting feels like waiting; raise them if the meter never bites.

The design intent: attention makes *the order you do things* a decision. Reading everything first is no longer free, so players start choosing what they actually need — which is the lesson.

## Testing

- Console (PIE, backtick): `AILGJournal`, `AILGCompleteLesson L02`, `AILGReset`, `AILGAnswer 1`.
- `UCurriculumSubsystem::ValidateCurriculum()` logs warnings for unknown prereqs and question-less lessons at startup — watch the Output Log (filter `AILG`) after every curriculum edit.
- Progress persists in slot `AILGSlot`; `AILGReset` wipes it.

## Known v0.1 limitations (accepted deliberately)

- Quiz answers via number keys/console, not a UI.
- Attention has no visual beyond a text bar; a real widget is the natural v0.3 replacement.
- Fragments are re-studyable; gates show feedback instantly (no timers).
- Movement input is raw-key, no gamepad support.
- One map at a time; no streaming yet.
