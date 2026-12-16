# Build "The Threshold" - the first tomb - from primitives, lights and fog.
#
# Why a script: this repo forbids agents from committing binary assets, and
# hand-placing 150 blocks in the editor is neither reviewable nor repeatable.
# Python in the editor is text, so the level is code: every wall, brazier and
# light below is described in numbers you can read and change.
#
# Run it:  Tools -> Execute Python Script, or through the Remote Control API:
#   curl -X PUT http://localhost:30010/remote/object/call -d @call.json
# Idempotent: does nothing if /Game/Maps/Tomb already exists (set FORCE=True).
#
# Design notes live in Docs/GDD-PUZZLES.md. The short version:
#   - enclosed, vertical space (walls, ceiling, sunken flooded pit)
#   - one natural light source: a gold shaft through the ceiling oculus
#   - local light: braziers with emissive flames, torches in the corridor
#   - orange fire against a cold ambient fill, heavy volumetric fog
#   - three niches for the three Orientation lessons, a raised dais for the seal

import unreal

MAP_PACKAGE = "/Game/Maps/Tomb"
FORCE_REBUILD = False

# C++ classes, by their UHT-registered names (the 'A'/'U' prefix is stripped).
CLASS_FRAGMENT = "/Script/AILG.KnowledgeFragment"
CLASS_GATE = "/Script/AILG.SelfCheckGate"
CLASS_INJECTION = "/Script/AILG.PromptInjection"
# Optional: present only after the module is rebuilt with World/Brazier.*
CLASS_BRAZIER = "/Script/AILG.Brazier"

MATERIAL_DIR = "/Game/Materials"

# ---- palette (linear colour) ---------------------------------------------
SANDSTONE = (0.45, 0.35, 0.22)
WET_STONE = (0.13, 0.125, 0.115)
DARK_STONE = (0.07, 0.065, 0.06)
FLAME = (1.0, 0.35, 0.05)
WATER = (0.015, 0.045, 0.055)

# ---- dimensions (cm) ------------------------------------------------------
HALL_X = 3400.0     # chamber length, entrance end to dais
HALL_Y = 2600.0     # chamber width
WALL_H = 900.0
WALL_T = 60.0
PIT_X0, PIT_X1 = -400.0, 500.0
PIT_Y0, PIT_Y1 = -450.0, 450.0
PIT_DEPTH = 400.0
BRIDGE_HALF_WIDTH = 150.0

DAIS_X0, DAIS_X1 = 900.0, 1700.0
DAIS_H = 400.0

NICHE_X = (-1000.0, 0.0, 1000.0)   # three niches on the south wall
NICHE_W = 500.0
NICHE_D = 320.0

_ED = None


def log(message):
    unreal.log("[AILG-Tomb] %s" % message)


# =========================================================================
# materials
# =========================================================================

def _material(name, base_color, roughness, metallic=0.0, emissive=None, strength=0.0):
    """Create a simple constant-parameter material, or reuse the existing one.

    Written out longhand because it doubles as the reference for "how do I make
    a material from code" - the nodes are: Constant3Vector -> BaseColor,
    Constant -> Roughness/Metallic, optional emissive for flames.
    """
    path = "%s/%s" % (MATERIAL_DIR, name)
    if unreal.EditorAssetLibrary.does_asset_exist(path):
        return unreal.EditorAssetLibrary.load_asset(path)

    tools = unreal.AssetToolsHelpers.get_asset_tools()
    material = tools.create_asset(name, MATERIAL_DIR, unreal.Material, unreal.MaterialFactoryNew())
    if material is None:
        raise RuntimeError("could not create material %s" % path)

    lib = unreal.MaterialEditingLibrary

    colour = lib.create_material_expression(material, unreal.MaterialExpressionConstant3Vector, -500, 0)
    colour.set_editor_property(
        "constant", unreal.LinearColor(base_color[0], base_color[1], base_color[2], 1.0)
    )
    lib.connect_material_property(colour, "", unreal.MaterialProperty.MP_BASE_COLOR)

    rough = lib.create_material_expression(material, unreal.MaterialExpressionConstant, -500, 150)
    rough.set_editor_property("r", roughness)
    lib.connect_material_property(rough, "", unreal.MaterialProperty.MP_ROUGHNESS)

    if metallic > 0.0:
        metal = lib.create_material_expression(material, unreal.MaterialExpressionConstant, -500, 250)
        metal.set_editor_property("r", metallic)
        lib.connect_material_property(metal, "", unreal.MaterialProperty.MP_METALLIC)

    if emissive is not None:
        glow = lib.create_material_expression(material, unreal.MaterialExpressionConstant3Vector, -500, 350)
        glow.set_editor_property(
            "constant",
            unreal.LinearColor(
                emissive[0] * strength, emissive[1] * strength, emissive[2] * strength, 1.0
            ),
        )
        lib.connect_material_property(glow, "", unreal.MaterialProperty.MP_EMISSIVE_COLOR)

    lib.recompile_material(material)
    unreal.EditorAssetLibrary.save_asset(path, only_if_is_dirty=False)
    return material


# =========================================================================
# spawning helpers
# =========================================================================

def _subsystems():
    return (
        unreal.get_editor_subsystem(unreal.LevelEditorSubsystem),
        unreal.get_editor_subsystem(unreal.EditorActorSubsystem),
    )


def _mesh(name):
    return unreal.load_asset("/Engine/BasicShapes/%s.%s" % (name, name))


def _spawn_actor(actors, cls, location, rotation=(0.0, 0.0, 0.0)):
    actor = actors.spawn_actor_from_class(
        cls, unreal.Vector(*location), unreal.Rotator(*rotation)
    )
    if actor is None:
        raise RuntimeError("failed to spawn %s at %s" % (cls, location))
    return actor


def box(actors, centre, size, material, rotation=(0.0, 0.0, 0.0)):
    """Axis-aligned block. The engine cube is 100cm, so scale = size/100."""
    actor = _spawn_actor(actors, unreal.StaticMeshActor, centre, rotation)
    comp = actor.static_mesh_component
    comp.set_mobility(unreal.ComponentMobility.STATIC)
    comp.set_static_mesh(_mesh("Cube"))
    comp.set_relative_scale3d(unreal.Vector(size[0] / 100.0, size[1] / 100.0, size[2] / 100.0))
    if material:
        comp.set_material(0, material)
    return actor


def cylinder(actors, centre, radius, height, material, rotation=(0.0, 0.0, 0.0)):
    actor = _spawn_actor(actors, unreal.StaticMeshActor, centre, rotation)
    comp = actor.static_mesh_component
    comp.set_mobility(unreal.ComponentMobility.STATIC)
    comp.set_static_mesh(_mesh("Cylinder"))
    # engine cylinder is 100 tall, 100 across (radius 50)
    comp.set_relative_scale3d(
        unreal.Vector(radius / 50.0, radius / 50.0, height / 100.0)
    )
    if material:
        comp.set_material(0, material)
    return actor


def cone(actors, centre, radius, height, material, rotation=(0.0, 0.0, 0.0)):
    actor = _spawn_actor(actors, unreal.StaticMeshActor, centre, rotation)
    comp = actor.static_mesh_component
    comp.set_mobility(unreal.ComponentMobility.STATIC)
    comp.set_static_mesh(_mesh("Cone"))
    comp.set_relative_scale3d(
        unreal.Vector(radius / 50.0, radius / 50.0, height / 100.0)
    )
    if material:
        comp.set_material(0, material)
    return actor


def plane(actors, centre, size, material):
    actor = _spawn_actor(actors, unreal.StaticMeshActor, centre)
    comp = actor.static_mesh_component
    comp.set_mobility(unreal.ComponentMobility.STATIC)
    comp.set_static_mesh(_mesh("Plane"))
    comp.set_relative_scale3d(unreal.Vector(size[0] / 100.0, size[1] / 100.0, 1.0))
    if material:
        comp.set_material(0, material)
    return actor


def point_light(actors, location, colour, intensity, radius, name="Light"):
    light = _spawn_actor(actors, unreal.PointLight, location)
    comp = light.point_light_component
    comp.set_mobility(unreal.ComponentMobility.MOVABLE)  # so braziers can flicker later
    comp.set_intensity(intensity)
    comp.set_light_color(unreal.LinearColor(colour[0], colour[1], colour[2], 1.0))
    comp.set_attenuation_radius(radius)
    comp.set_cast_shadows(True)
    light.set_actor_label(name)
    return light


def brazier(actors, location, flame_material, radius=260.0):
    """Pedestal + bowl + flame + light. The signature Tomb Raider light source.

    Prefers ABrazier (C++), which flickers every frame. Falls back to a static
    engine PointLight so this script still runs before the module is rebuilt.
    """
    x, y, z = location
    cylinder(actors, (x, y, z + 60.0), 45.0, 120.0, _material("M_Tomb_Stone", WET_STONE, 0.9))
    cone(actors, (x, y, z + 150.0), 60.0, 70.0, flame_material)
    cone(actors, (x, y, z + 190.0), 28.0, 90.0, flame_material)

    flickering = unreal.load_class(None, CLASS_BRAZIER)
    if flickering:
        actor = _spawn_actor(actors, flickering, (x, y, z + 60.0))
        actor.set_editor_property("base_intensity", 2600.0)
        actor.set_editor_property("radius", 1100.0)
        actor.set_editor_property("flicker_amount", 0.18)
        actor.set_editor_property("b_show_flame", False)  # the cones above are the flame
        actor.set_actor_label("Brazier_Flicker")
    else:
        point_light(actors, (x, y, z + 200.0), FLAME, 2600.0, 1100.0, name="BrazierLight")
    return radius


# =========================================================================
# the tomb
# =========================================================================

def _persist_default_maps(map_object_path):
    """Write the default-map keys into Config/DefaultEngine.ini.

    Settings::SaveConfig is not exposed to Python in 5.9, so this edits the ini
    as text: find the GameMapsSettings section, drop our two keys, put them back
    directly under the header. Keeping them adjacent to the section header is
    just so a human reading the file sees them as one block of settings.
    """
    ini_path = unreal.Paths.convert_relative_path_to_full(
        unreal.Paths.project_config_dir() + "DefaultEngine.ini"
    )
    keys = {"EditorStartupMap": map_object_path, "GameDefaultMap": map_object_path}
    section = "[/Script/EngineSettings.GameMapsSettings]"

    try:
        with open(ini_path, "r", encoding="utf-8") as handle:
            lines = handle.read().splitlines()
    except OSError as error:
        log("could not read %s: %s" % (ini_path, error))
        return

    try:
        start = lines.index(section)
    except ValueError:
        lines += ["", section]
        start = len(lines) - 1
    end = start + 1
    while end < len(lines) and not lines[end].startswith("["):
        end += 1

    kept = [line for line in lines[start + 1:end] if line.split("=")[0].strip() not in keys]
    new_keys = ["%s=%s" % (key, value) for key, value in keys.items()]
    lines[start + 1:end] = new_keys + kept

    try:
        with open(ini_path, "w", encoding="utf-8") as handle:
            handle.write("\n".join(lines) + "\n")
        log("default maps persisted to DefaultEngine.ini")
    except OSError as error:
        log("could not write %s: %s" % (ini_path, error))


def build():
    level, actors = _subsystems()
    if level is None or actors is None:
        raise RuntimeError("editor subsystems unavailable - run inside the editor")

    exists = unreal.EditorAssetLibrary.does_asset_exist(MAP_PACKAGE)
    if exists and not FORCE_REBUILD:
        log("%s exists - nothing to do (FORCE_REBUILD = True to rebuild)" % MAP_PACKAGE)
        return

    # Empty level, not the Basic template: a tomb is an interior. We supply the
    # floor, walls, ceiling and every light ourselves; no sky, no sun.
    if exists:
        # NewLevel refuses to overwrite, so load it and clear the actors. This
        # is the non-destructive rebuild path: the asset is never deleted.
        level.load_level(MAP_PACKAGE)
        for actor in actors.get_all_level_actors():
            actors.destroy_actor(actor)
        log("cleared existing %s for rebuild" % MAP_PACKAGE)
    else:
        if not level.new_level(MAP_PACKAGE):
            raise RuntimeError("could not create %s" % MAP_PACKAGE)
        log("created empty level %s" % MAP_PACKAGE)

    sandstone = _material("M_Tomb_Sandstone", SANDSTONE, 0.85)
    wet_stone = _material("M_Tomb_Stone", WET_STONE, 0.95)
    dark_stone = _material("M_Tomb_DarkStone", DARK_STONE, 0.98)
    flame = _material("M_Tomb_Flame", (0.0, 0.0, 0.0), 0.5, emissive=FLAME, strength=22.0)
    water = _material("M_Tomb_Water", WATER, 0.08, metallic=0.35)

    half_y = HALL_Y / 2.0

    # ---- floor, with the pit left open ---------------------------------
    def floor_slab(x0, x1, y0, y1):
        box(actors, ((x0 + x1) / 2.0, (y0 + y1) / 2.0, -30.0),
            (x1 - x0, y1 - y0, 60.0), sandstone)

    floor_slab(-HALL_X / 2.0, PIT_X0, -half_y, half_y)
    floor_slab(PIT_X1, HALL_X / 2.0, -half_y, half_y)
    floor_slab(PIT_X0, PIT_X1, -half_y, PIT_Y0)
    floor_slab(PIT_X0, PIT_X1, PIT_Y1, half_y)

    # ---- the pit: four inner walls and black water at the bottom -------
    pit_cx, pit_cy = (PIT_X0 + PIT_X1) / 2.0, (PIT_Y0 + PIT_Y1) / 2.0
    pit_w, pit_h = PIT_X1 - PIT_X0, PIT_Y1 - PIT_Y0
    box(actors, (pit_cx, PIT_Y0 - 20.0, -PIT_DEPTH / 2.0), (pit_w, 40.0, PIT_DEPTH), dark_stone)
    box(actors, (pit_cx, PIT_Y1 + 20.0, -PIT_DEPTH / 2.0), (pit_w, 40.0, PIT_DEPTH), dark_stone)
    box(actors, (PIT_X0 - 20.0, pit_cy, -PIT_DEPTH / 2.0), (40.0, pit_h, PIT_DEPTH), dark_stone)
    box(actors, (PIT_X1 + 20.0, pit_cy, -PIT_DEPTH / 2.0), (40.0, pit_h, PIT_DEPTH), dark_stone)
    plane(actors, (pit_cx, pit_cy, -PIT_DEPTH + 40.0), (pit_w, pit_h), water)

    # ---- the bridge: the one traversal moment --------------------------
    box(actors, (pit_cx, 0.0, -15.0),
        (pit_w + 40.0, BRIDGE_HALF_WIDTH * 2.0, 30.0), sandstone)
    # low kerbs so the bridge reads as stonework, not a slab
    for side in (-1.0, 1.0):
        box(actors, (pit_cx, side * (BRIDGE_HALF_WIDTH + 10.0), 15.0),
            (pit_w + 40.0, 20.0, 60.0), wet_stone)

    # ---- outer walls ---------------------------------------------------
    box(actors, (-HALL_X / 2.0 - WALL_T / 2.0, 0.0, WALL_H / 2.0), (WALL_T, HALL_Y, WALL_H), wet_stone)
    box(actors, (HALL_X / 2.0 + WALL_T / 2.0, 0.0, WALL_H / 2.0), (WALL_T, HALL_Y, WALL_H), wet_stone)
    # north wall behind the dais
    box(actors, (0.0, -half_y - WALL_T / 2.0, WALL_H / 2.0), (HALL_X, WALL_T, WALL_H), wet_stone)
    # south wall, built in segments to leave three niche openings
    gaps = []
    for nx in NICHE_X:
        gaps.append((nx - NICHE_W / 2.0, nx + NICHE_W / 2.0))
    cursor = -HALL_X / 2.0
    for gap_start, gap_end in sorted(gaps):
        if gap_start > cursor:
            box(actors, ((cursor + gap_start) / 2.0, half_y + WALL_T / 2.0, WALL_H / 2.0),
                (gap_start - cursor, WALL_T, WALL_H), wet_stone)
        cursor = gap_end
    if cursor < HALL_X / 2.0:
        box(actors, ((cursor + HALL_X / 2.0) / 2.0, half_y + WALL_T / 2.0, WALL_H / 2.0),
            (HALL_X / 2.0 - cursor, WALL_T, WALL_H), wet_stone)

    # ---- niches: a small chamber behind each opening -------------------
    for nx in NICHE_X:
        back_y = half_y + NICHE_D
        box(actors, (nx, back_y + WALL_T / 2.0, WALL_H / 2.0), (NICHE_W, WALL_T, WALL_H), wet_stone)
        for side in (-1.0, 1.0):
            box(actors, (nx + side * (NICHE_W / 2.0 + WALL_T / 2.0), half_y + NICHE_D / 2.0, WALL_H / 2.0),
                (WALL_T, NICHE_D, WALL_H), wet_stone)
        box(actors, (nx, half_y + NICHE_D / 2.0, WALL_H - 20.0), (NICHE_W, NICHE_D, 40.0), wet_stone)
        # dark back face, so the niche reads as depth, not a dead end
        box(actors, (nx, back_y - 10.0, WALL_H / 2.0), (NICHE_W - 40.0, 20.0, WALL_H), dark_stone)

    # ---- ceiling with an oculus above the pit --------------------------
    ceil_z = WALL_H + 20.0
    oculus = (PIT_X0, PIT_X1, PIT_Y0, PIT_Y1)
    for (x0, x1, y0, y1) in [
        (-HALL_X / 2.0, HALL_X / 2.0, -half_y, PIT_Y0),
        (-HALL_X / 2.0, HALL_X / 2.0, PIT_Y1, half_y),
        (-HALL_X / 2.0, PIT_X0, PIT_Y0, PIT_Y1),
        (PIT_X1, HALL_X / 2.0, PIT_Y0, PIT_Y1),
    ]:
        box(actors, ((x0 + x1) / 2.0, (y0 + y1) / 2.0, ceil_z),
            (x1 - x0, y1 - y0, 80.0), wet_stone)
    # a raised lip around the oculus so the shaft has a defined edge
    for (cx, cy, sx, sy) in [
        ((PIT_X0 + PIT_X1) / 2.0, PIT_Y0 - 30.0, PIT_X1 - PIT_X0 + 120.0, 60.0),
        ((PIT_X0 + PIT_X1) / 2.0, PIT_Y1 + 30.0, PIT_X1 - PIT_X0 + 120.0, 60.0),
    ]:
        box(actors, (cx, cy, ceil_z - 90.0), (sx, sy, 140.0), sandstone)

    # ---- dais and its steps -------------------------------------------
    box(actors, ((DAIS_X0 + DAIS_X1) / 2.0, 0.0, DAIS_H / 2.0),
        (DAIS_X1 - DAIS_X0, 1400.0, DAIS_H), sandstone)
    step_w, step_d = 1400.0, 130.0
    steps = 3
    step_h = DAIS_H / steps
    for index in range(steps):
        height = step_h * (steps - index)
        centre_x = DAIS_X0 - step_d * (index + 0.5)
        box(actors, (centre_x, 0.0, height / 2.0), (step_d, step_w, height), sandstone)

    # ---- pillars along the approach -----------------------------------
    for y in (-800.0, 800.0):
        for x in (-1100.0, 600.0):
            cylinder(actors, (x, y, WALL_H / 2.0), 90.0, WALL_H, sandstone)
            box(actors, (x, y, WALL_H - 60.0), (260.0, 260.0, 120.0), wet_stone)   # capital
            box(actors, (x, y, 60.0), (260.0, 260.0, 120.0), wet_stone)           # base

    # ---- braziers ------------------------------------------------------
    for location in [
        (PIT_X0 - 240.0, PIT_Y0 - 240.0, 0.0),
        (PIT_X0 - 240.0, PIT_Y1 + 240.0, 0.0),
        (PIT_X1 + 240.0, PIT_Y0 - 240.0, 0.0),
        (PIT_X1 + 240.0, PIT_Y1 + 240.0, 0.0),
        (DAIS_X0 - 320.0, -1000.0, 0.0),
        (DAIS_X0 - 320.0, 1000.0, 0.0),
    ]:
        brazier(actors, location, flame)

    # ---- entrance corridor --------------------------------------------
    corr_y = 320.0
    corr_start = -HALL_X / 2.0
    corr_len = 900.0
    for side in (-1.0, 1.0):
        box(actors, (corr_start - corr_len / 2.0, side * corr_y, WALL_H / 2.0),
            (corr_len, WALL_T, WALL_H), wet_stone)
    box(actors, (corr_start - corr_len / 2.0, 0.0, 700.0 + 40.0), (corr_len, corr_y * 2.0, 80.0), wet_stone)
    # torches flanking the corridor, cold ambient fill to contrast the fire
    for x in (corr_start - 200.0, corr_start - 700.0):
        for side in (-1.0, 1.0):
            brazier(actors, (x, side * (corr_y - 60.0), 420.0), flame)
    point_light(actors, (0.0, 0.0, 700.0), (0.35, 0.45, 0.55), 900.0, 2600.0, name="ColdFill")

    # ---- the one natural light: a shaft through the oculus -------------
    sun = _spawn_actor(actors, unreal.DirectionalLight, (0.0, 0.0, 1600.0), (-58.0, 25.0, 0.0))
    sun_comp = sun.get_component_by_class(unreal.DirectionalLightComponent)
    sun_comp.set_mobility(unreal.ComponentMobility.MOVABLE)
    sun_comp.set_intensity(6.0)
    sun_comp.set_light_color(unreal.LinearColor(1.0, 0.82, 0.55, 1.0))
    sun_comp.set_cast_shadows(True)
    sun.set_actor_label("OculusSun")

    # ---- fog: this is what makes a shaft visible -----------------------
    fog = _spawn_actor(actors, unreal.ExponentialHeightFog, (0.0, 0.0, 0.0))
    fog_comp = fog.get_component_by_class(unreal.ExponentialHeightFogComponent)
    if fog_comp:
        for key, value in {
            "fog_density": 0.035,
            "fog_height_falloff": 0.15,
            "fog_inscattering_luminance": unreal.LinearColor(0.020, 0.022, 0.030, 1.0),
            # bEnableVolumetricFog -> enable_volumetric_fog. The obvious guess
            # ("volumetric_fog") is wrong and is silently skipped by set_editor_property.
            "enable_volumetric_fog": True,
            "volumetric_fog_scattering_distribution": 0.6,
            "volumetric_fog_extinction_scale": 1.6,
        }.items():
            try:
                fog_comp.set_editor_property(key, value)
            except Exception as error:  # noqa: BLE001 - property names drift between versions
                log("fog %s skipped: %s" % (key, error))
    else:
        log("fog component missing - light shafts will be flat")
    fog.set_actor_label("TombFog")

    # ---- post process: cinematic contrast, warm/cool split -------------
    volume = _spawn_actor(actors, unreal.PostProcessVolume, (0.0, 0.0, 400.0))
    volume.set_editor_property("unbound", True)
    settings = volume.get_editor_property("settings")
    for key, value in {
        "bloom_intensity": 1.4,
        "vignette_intensity": 0.55,
        "film_grain_intensity": 0.12,
        "ambient_occlusion_intensity": 0.7,
        "auto_exposure_bias": -0.35,
        "color_saturation": unreal.Vector4(1.05, 1.05, 1.05, 1.0),
        "color_contrast": unreal.Vector4(1.08, 1.08, 1.08, 1.0),
    }.items():
        try:
            settings.set_editor_property(key, value)
        except Exception as error:  # noqa: BLE001 - field names vary by version
            log("post-process %s skipped: %s" % (key, error))
    volume.set_editor_property("settings", settings)
    volume.set_actor_label("TombGrade")

    # ---- player start --------------------------------------------------
    start = _spawn_actor(actors, unreal.PlayerStart, (corr_start - corr_len + 200.0, 0.0, 100.0), (0.0, 0.0, 0.0))
    start.set_actor_label("PlayerStart_Entrance")

    # ---- curriculum content -------------------------------------------
    fragment_class = unreal.load_class(None, CLASS_FRAGMENT)
    gate_class = unreal.load_class(None, CLASS_GATE)
    injection_class = unreal.load_class(None, CLASS_INJECTION)

    lessons = ["O1", "O2", "O3"]
    for lesson, nx in zip(lessons, NICHE_X):
        pedestal_z = 90.0
        cylinder(actors, (nx, half_y + NICHE_D / 2.0, 45.0), 60.0, pedestal_z, sandstone)
        orb = _spawn_actor(actors, fragment_class, (nx, half_y + NICHE_D / 2.0, pedestal_z + 60.0))
        orb.set_editor_property("lesson_id", lesson)
        # the gate slab seals the niche mouth
        slab = _spawn_actor(actors, gate_class, (nx, half_y + 10.0, 0.0))
        slab.set_editor_property("lesson_id", lesson)
        log("niche %s: pedestal + fragment + gate" % lesson)

    # a false idol beside the path: the O1 lesson says verify your sources
    idol = _spawn_actor(actors, injection_class, (-600.0, -700.0, 40.0))
    idol.set_actor_label("FalseIdol")
    log("placed false idol (prompt injection) beside the approach")

    if not level.save_current_level():
        raise RuntimeError("built the tomb but could not save it")

    # point the project at it
    maps = unreal.get_default_object(unreal.GameMapsSettings)
    maps.set_editor_property("editor_startup_map", unreal.SoftObjectPath(MAP_PACKAGE + ".Tomb"))
    maps.set_editor_property("game_default_map", unreal.SoftObjectPath(MAP_PACKAGE + ".Tomb"))
    _persist_default_maps(MAP_PACKAGE + ".Tomb")
    log("saved the tomb and pointed the project at it")


build()
