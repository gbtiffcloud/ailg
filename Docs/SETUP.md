# SETUP — from zero to playing AILG

Written for someone brand new to Unreal Engine and C++. Follow it top to bottom. If something fails, check **Troubleshooting** at the end.

## 0. Prerequisites

- **Unreal Engine 5.9** installed via the Epic Games Launcher (already done).
- **Visual Studio 2022** (Community is free) with the **"Game development with C++"** workload.

### Check the Visual Studio workload (2 minutes)

C++ Unreal projects only compile if VS has the game workload:

1. Open the **Visual Studio Installer** (Windows Start menu → "Visual Studio Installer").
2. Find Visual Studio 2022 → click **Modify**.
3. In the **Workloads** tab, make sure **Game development with C++** is checked.
4. In the right-hand "Installation details" panel, these are the important defaults (leave them on):
   - Unreal Engine installer (adds IDE support)
   - C++ profiling tools
   - Windows 10/11 SDK (any listed version is fine)
5. Click **Modify** and let it install (several GB, takes a while).

## 1. Get the project

Clone the repo with GitHub Desktop (easiest) or git:

```
git clone https://github.com/gbtiffcloud/ailg.git
```

Remember the folder you cloned it into (from now on called `<repo>`).

## 2. Generate the Visual Studio project files

1. Close Visual Studio if it is open.
2. In File Explorer, right-click `<repo>\AILG.uproject`.
3. Click **Switch Unreal Engine version...** and pick **5.9** (only needed if it asks).
4. Right-click `AILG.uproject` again → **Generate Visual Studio project files**.

This creates `AILG.sln` next to the `.uproject`.

## 3. Build the game

1. Double-click `AILG.sln` (opens Visual Studio).
2. In the toolbar at the top, set the configuration dropdown to **Development Editor** and platform to **Win64**.
3. Menu → **Build → Build Solution** (Ctrl+Shift+B). First build takes several minutes; later builds are fast.
4. The Output window ends with something like `1 succeeded` — that means your C++ compiled.

## 4. Open the game in Unreal Editor

1. Back in File Explorer, double-click `AILG.uproject`.
2. The editor opens (if it asks to rebuild modules, that means step 3 didn't finish — go back and build).

## 5. Make your first level and play

The repo ships with no maps (maps are binary assets, so they live outside git for now). Make the first one:

1. In the editor: **File → New Level → Basic Level**. You get a floor, a sky, and light.
2. **File → Save Current Level As...** → create folder `Content/Maps` → name it `Hub` → Save.
3. Make it the startup map: **Edit → Project Settings → Maps & Modes** → set both **Editor Startup Map** and **Game Default Map** to `Hub`.
4. Press **Play**. You should be a blocky avatar you can drive with WASD, mouse look, Space to jump — and a control hint plus an `ATTENTION` bar on screen.

### Place the learning content

1. Click the **Window → Place Actor** panel (usually already on the left).
2. Search for **Knowledge Fragment**. Drag it onto the floor anywhere.
3. With it selected, in the **Details** panel find **Lesson Id** and type `O2` (the five-layer mental model lesson).
4. Search for **Self Check Gate** in Place Actors, drag it in front of the fragment so it blocks a corridor.
5. Set its **Lesson Id** to `O2` too. Scale its Wall component to fit your space if needed.
6. Press **Play**:
   - Walk to the amber orb → prompt appears → press **E** → you just studied O2. The mental model and key ideas appear on screen.
   - Walk to the red gate → press **E** → it starts the self-check → answer with keys **1/2/3**.
   - Answer correctly → the wall vanishes, light goes green, Insight is awarded.
   - Press **J** anytime to see your Lab Notebook. Close and reopen the editor: your progress persisted.

### The two new mechanics

**Attention** is the bar at the bottom of the screen. It is a context budget you can see:

| Action | Attention |
|---|---|
| Study a fragment for the first time | −18 |
| Press **H** at a gate for a hint | −10 |
| Open a self-check gate | −15 |
| Stand still | +6 per second |

If it is too low, the world simply refuses: *"Not enough attention. Stand still for a moment to focus."* That is not a bug, it is the point — a full context window refuses too. Re-reading a fragment you already studied is free, so review is always available to you.

Hints remove one wrong option from the current question. Notice what happens to the numbering: with two options left, keys 1 and 2 still work and 3 is blank.

**Flawless streaks** pay. Clear a gate without a single wrong answer and your streak grows; each completion then awards a bonus of 10 Insight per streak step, up to +50. A wrong answer resets it to zero. The notebook (**J**) shows your current and best streak.

### Add a prompt injection hazard

1. **Window → Place Actor**, search **Prompt Injection**, drag it onto the floor near a path.
2. Leave the defaults: it whispers a fake `SYSTEM:` instruction whenever you are within 12 metres, and turns your screen magenta.
3. Walk up and press **E** on it, and watch what obedience costs: −25 attention and your flawless streak gone.

One or two per zone. Ten of them stops being a threat and becomes wallpaper.

### Handy console commands (press ` in game)

| Command | Effect |
|---|---|
| `AILGJournal` | Show your notebook |
| `AILGCompleteLesson L02` | Force-complete a lesson (testing) |
| `AILGAnswer 1` | Answer the active gate question (same as key 1) |
| `AILGReset` | Wipe your progress |

## 6. Daily workflow after setup

- Code changes → build (step 3) → the editor hot-reloads most C++ (or it restarts itself).
- Content changes → edit `Data/Curriculum.json` and restart PIE (the curriculum loads at startup).
- Commit from GitHub Desktop or git as usual.

## 5b. Build the test map by script instead of by hand (optional)

`Scripts/build_orientation_isle.py` creates `Content/Maps/Hub`, places one knowledge fragment and one self-check gate each for `O1`, `O2` and `O3`, adds one prompt-injection hazard, points the project's default maps at it and saves. It is idempotent: it does nothing if the map already exists.

Run it either way:

- **Tools → Execute Python Script** → pick `Scripts/build_orientation_isle.py`, or
- in the Output Log's dropdown set to **Python**: `py "C:/Users/<you>/Documents/GitHub/ailg/Scripts/build_orientation_isle.py"`

The Output Log will show `[AILG-Automation]` lines as it works. If it reports the AILG classes are missing, the module is not loaded — build it and restart the editor first.

This is the recommended path for anyone who does not want to hand-type lesson ids, because a typo in **Lesson Id** produces a gate that silently never opens.

## 7. Optional: let a coding agent drive the editor (Remote Control)

The project enables the engine's **Remote Control API** plugin (`AILG.uproject` → `Plugins`), which serves an HTTP endpoint on `http://localhost:30010` while the editor is open. Anything that can make local HTTP requests — including a coding agent with shell access — can then list objects, spawn actors, set properties, run console commands and take screenshots, instead of asking you to click.

External tools also use this port: the engine ships a Python API (`unreal` module) that is already available in the editor's console, which is how the script in 5b works.

**Turn it off** when you do not want it: set `"Enabled": false` for `RemoteControl` in `AILG.uproject` and restart. The port only listens on localhost, but it is an unauthenticated remote code path into your editor, so treat it like a debugger port rather than something to leave open on a shared machine.

## Troubleshooting

**"Generate project files" is missing from the right-click menu**
Run `<UE install>\Engine\Build\BatchFiles\GenerateProjectFiles.bat -project="<repo>\AILG.uproject"` from a command prompt, or reinstall UE 5.9 via the Epic Launcher with the default options selected.

**Build errors about missing SDK / toolset**
The Game development workload or its MSVC toolset isn't fully installed. Reopen the VS Installer → Modify → make sure "Game development with C++" and an "MSVC v143" toolset are checked. The exact giveaway is `Some Platforms were skipped due to invalid SDK setup: Win64` followed by `Unexpected ProjectFileFormat 'Default'` — both mean "no C++ compiler found", and both disappear once MSVC + a Windows SDK are installed. Skip the Google Test / Boost.Test adapters; Unreal has its own automation framework.

**"Failed to create virtual memory for PCH" / "internal heap limit reached"**
The compiler ran out of RAM while building the precompiled header — a machine limit, not a code problem. Close the editor, browser and anything else heavy; in VS go Tools → Options → Projects and Solutions → Build and Run and lower "maximum number of parallel project builds" to 2; and give Windows a bigger page file (System Properties → Advanced → Performance → Settings → Advanced → Virtual memory → system managed, or a fixed 16–32 GB) then reboot. On a 16 GB machine the page-file fix is usually enough; on 8 GB, expect a painful first build.

**After pulling changes from git, regenerate the project files**
`AILG.sln` is a generated file (gitignored, so it is never in the repo — its absence is normal). If a pulled change adds, moves or renames any `.h`/`.cpp`, right-click `AILG.uproject` → **Generate Visual Studio project files** before rebuilding, or the `.sln` still points at the old file locations and you get stale "cannot open include file" errors.

**"The project was made with a different version"**
Right-click `AILG.uproject` → Switch Unreal Engine version → 5.9.

**No text appears on screen when pressing E**
Check the log: Window → Output Log → filter "AILG". The most common cause is `Data/Curriculum.json` missing at the project root.

**"Not enough attention" keeps blocking me**
Working as designed. Stand still for a few seconds: it refills at 6 per second. If it feels tedious rather than tense, raise `AttentionMax` or `AttentionRegenPerSecond` in `Source/AILG/Public/Player/AILGPlayerController.h` and rebuild.

**The gate says I answered wrong but I pressed the right number**
Hints renumber what you see. With a hint active, key 1 is the first *remaining* option, which may be curriculum option 3. That is deliberately the cost of a hint.

**The game runs but movement is weird in PIE**
In PIE, click in the viewport so it captures your mouse; press Shift+F1 to release it.
