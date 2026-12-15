# Content folder

Binary assets (`.umap`, `.uasset`) live here and are committed to git normally — but v0.1 ships **none**, so the game compiles and plays with zero assets:

- The player avatar is a code-created blocky body (`AAILGCharacter`).
- Fragments and gates use engine basic shapes.
- All text comes from `Data/Curriculum.json`.
- All HUD text is on-screen debug messages.

Expected folders as the project grows:

```
Content/
  Maps/        Hub.umap, zone maps (from Docs/SETUP.md step 5)
  UI/          WBP_Journal, WBP_Quiz, WBP_LessonCard (v0.2)
  Characters/  BP_AILGCharacter, meshes, animations
  Art/         zone environments
```
