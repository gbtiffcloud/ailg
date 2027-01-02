# Build the Orientation Isle test map from data, with no hand placement.
#
# Why this exists: the repo ships no .umap (maps are binary, and agents are not
# allowed to invent binary assets). Hand-placing six actors in the editor is
# also the most error-prone part of setup - a typo in "Lesson Id" gives you a
# gate that silently never opens. This script builds the same level the same
# way every time, from the lesson ids in Data/Curriculum.json.
#
# How to run it (either):
#   - Unreal Editor: Tools -> Execute Python Script -> pick this file, or
#   - Output Log's Python console:  py "<repo>/Scripts/build_orientation_isle.py"
#
# It is idempotent: if /Game/Maps/Hub already exists it does nothing. Delete
# the map (or set FORCE_REBUILD = True) to build it again.
#
# This is a TEACHING file: it shows the three editor-scripting pieces worth
# knowing - subsystems, spawning actors by class, and editing project settings.

import unreal

# ---- What to build -------------------------------------------------------

MAP_PACKAGE = "/Game/Maps/Hub"                            # asset path (no extension)
MAP_OBJECT_PATH = MAP_PACKAGE + ".Hub"                    # SoftObjectPath form
BASIC_TEMPLATE = "/Engine/Maps/Templates/Template_Default"  # engine's "Basic" level: floor + light + sky

FORCE_REBUILD = False

# C++ classes, addressed by their /Script/<Module>.<Class> path so this script
# keeps working if the classes are ever reparented or renamed.
CLASS_FRAGMENT = "/Script/AILG.KnowledgeFragment"
CLASS_GATE = "/Script/AILG.SelfCheckGate"
CLASS_INJECTION = "/Script/AILG.PromptInjection"

# The Orientation Isle: one fragment + one gate per lesson, laid out in the
# order the curriculum's prereqs require (O3 needs O2 done first).
LESSON_ROW = [
    ("O1", -900.0),
    ("O2", 0.0),
    ("O3", 900.0),
]

FRAGMENT_X = 300.0
GATE_X = 900.0
FRAGMENT_HEIGHT = 60.0   # the orb sits 120cm above its actor pivot
INJECTION_LOCATION = (1500.0, 700.0, 0.0)


def log(message):
    """unreal.log writes to the Output Log with a prefix we can grep for."""
    unreal.log("[AILG-Automation] %s" % message)


def _actor_class(class_path):
    cls = unreal.load_class(None, class_path)
    if not cls:
        raise RuntimeError(
            "Could not load %s. The AILG module is not loaded - build it and "
            "restart the editor before running this script." % class_path
        )
    return cls


def _spawn(actor_subsystem, cls, location, lesson_id=None):
    actor = actor_subsystem.spawn_actor_from_class(
        cls, unreal.Vector(*location), unreal.Rotator(0.0, 0.0, 0.0)
    )
    if actor is None:
        raise RuntimeError("Failed to spawn %s at %s" % (cls, location))
    if lesson_id:
        # UPROPERTY LessonId -> python property name lesson_id.
        actor.set_editor_property("lesson_id", lesson_id)
    return actor


def _point_default_maps_at(map_object_path):
    """So the editor opens the map and Play uses it, without a settings dialog.

    Two steps, because one is not enough: set the live GameMapsSettings object
    so *this* editor session behaves, then write the same values into
    Config/DefaultEngine.ini so the next session remembers. Python's UObject
    wrapper does not expose USettings::SaveConfig (it raised AttributeError),
    so the ini edit is plain text on purpose - it is a config file, not an asset.
    """
    settings = unreal.get_default_object(unreal.GameMapsSettings)
    settings.set_editor_property("editor_startup_map", unreal.SoftObjectPath(map_object_path))
    settings.set_editor_property("game_default_map", unreal.SoftObjectPath(map_object_path))

    ini_path = unreal.Paths.convert_relative_path_to_full(
        unreal.Paths.project_config_dir() + "DefaultEngine.ini"
    )
    keys = {
        "EditorStartupMap": map_object_path,
        "GameDefaultMap": map_object_path,
    }
    section = "[/Script/EngineSettings.GameMapsSettings]"

    try:
        with open(ini_path, "r", encoding="utf-8") as handle:
            lines = handle.read().splitlines()
    except OSError as error:
        log("Could not read %s: %s" % (ini_path, error))
        return

    # Find the section, drop any existing copies of our keys, then put them back
    # directly under the section header so they read as one block of settings.
    try:
        start = lines.index(section)
    except ValueError:
        lines += ["", section]
        start = len(lines) - 1
    end = start + 1
    while end < len(lines) and not lines[end].startswith("["):
        end += 1

    kept = [
        line
        for line in lines[start + 1:end]
        if line.split("=")[0].strip() not in keys
    ]
    new_keys = ["%s=%s" % (key, value) for key, value in keys.items()]
    lines[start + 1:end] = new_keys + kept

    try:
        with open(ini_path, "w", encoding="utf-8") as handle:
            handle.write("\n".join(lines) + "\n")
        log("Default maps set to %s and saved in DefaultEngine.ini." % map_object_path)
    except OSError as error:
        log("Set default maps in memory but could not write %s: %s" % (ini_path, error))


def build():
    level_subsystem = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    actor_subsystem = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    if level_subsystem is None or actor_subsystem is None:
        raise RuntimeError("Editor subsystems unavailable - run this inside the Unreal Editor.")

    if unreal.EditorAssetLibrary.does_asset_exist(MAP_PACKAGE) and not FORCE_REBUILD:
        log("%s already exists - nothing to do. Set FORCE_REBUILD = True to rebuild." % MAP_PACKAGE)
        _point_default_maps_at(MAP_OBJECT_PATH)
        return

    if not level_subsystem.new_level_from_template(MAP_PACKAGE, BASIC_TEMPLATE):
        raise RuntimeError("Could not create %s from %s" % (MAP_PACKAGE, BASIC_TEMPLATE))
    log("Created %s from the Basic template." % MAP_PACKAGE)

    fragment_class = _actor_class(CLASS_FRAGMENT)
    gate_class = _actor_class(CLASS_GATE)
    injection_class = _actor_class(CLASS_INJECTION)

    for lesson_id, y in LESSON_ROW:
        _spawn(actor_subsystem, fragment_class, (FRAGMENT_X, y, FRAGMENT_HEIGHT), lesson_id)
        _spawn(actor_subsystem, gate_class, (GATE_X, y, 0.0), lesson_id)
        log("Placed fragment + gate for %s at y=%.0f." % (lesson_id, y))

    # One hazard, deliberately far from the spawn point: the threat stops being
    # interesting the moment it becomes background noise.
    _spawn(actor_subsystem, injection_class, INJECTION_LOCATION)
    log("Placed one prompt-injection hazard at %s." % (INJECTION_LOCATION,))

    if not level_subsystem.save_current_level():
        raise RuntimeError("Level created but could not be saved.")

    _point_default_maps_at(MAP_OBJECT_PATH)
    log("Saved. Press Play: WASD to move, E to study/interact, 1/2/3 to answer, H hint, J journal.")


build()
