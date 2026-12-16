# Build the temple sequence: nine beats from the level-flow map, at cavern scale.
#
# The references are clear about what reads as "tomb": enormous vertical volume,
# repeated colonnades, a chasm you cross, thick shafts of daylight, and mossy
# sandstone against cold shadow. None of that needs textures - it needs scale,
# repetition, and light. So this script builds a sequence of spaces rather than
# one room, and every zone is a function named after its beat in the flow.
#
# Run: Tools -> Execute Python Script, or via the Remote Control endpoint:
#   curl -X PUT http://localhost:30010/remote/object/call -d @call.json
#
# Layout is laid out along +X, 1 unit = 1 cm:
#   start antechamber -> crawl -> intro gallery (external vista) -> colonnade
#   -> basecamp 2 + reinforcement -> hazard hall -> platforming chasm
#   -> timed ledge -> main tomb room (mural, internal vista)

import unreal

MAP_PACKAGE = "/Game/Maps/Temple"
FORCE_REBUILD = True
MATERIAL_DIR = "/Game/Materials"
# Bump when you change a colour below: material() reuses an existing asset by
# name, so without a version the palette silently stays as it was.
MATERIAL_VERSION = "v3"

CLASS = {
    "fragment": "/Script/AILG.KnowledgeFragment",
    "gate": "/Script/AILG.SelfCheckGate",
    "idol": "/Script/AILG.PromptInjection",
    "brazier": "/Script/AILG.Brazier",
    "shrine": "/Script/AILG.SaveShrine",
    "mural": "/Script/AILG.MuralPanel",
}

# ---- palette (linear) ----------------------------------------------------
SAND = (0.34, 0.26, 0.16)          # warm lit sandstone
SAND_DARK = (0.13, 0.105, 0.075)     # shadowed stone
WET = (0.085, 0.082, 0.078)          # wet rock in the chasm
MOSS = (0.16, 0.24, 0.10)          # vegetation
GOLD = (0.52, 0.36, 0.11)          # inlay, mechanism accents
FLAME = (1.0, 0.38, 0.06)
SKY = (0.40, 0.58, 0.85)           # exterior vista
WATER = (0.03, 0.10, 0.12)

_ED = None


def log(message):
    unreal.log("[AILG-Temple] %s" % message)


# =========================================================================
# assets
# =========================================================================

def material(name, base, roughness, metallic=0.0, emissive=None, strength=0.0,
             translucent=False, opacity=0.5):
    """Constant-parameter material. translucent=True makes water and mist."""
    path = "%s/%s_%s" % (MATERIAL_DIR, name, MATERIAL_VERSION)

    # Load before creating: does_asset_exist() consults the asset registry, which
    # can lag behind an object that exists in memory (for example a material
    # created but not saved). create_asset() then returns None and the whole
    # build dies mid-level - which is exactly what happened once, leaving 17
    # actors and a black screenshot.
    existing = unreal.load_asset(path)
    if existing:
        return existing

    tools = unreal.AssetToolsHelpers.get_asset_tools()
    mat = tools.create_asset(name, MATERIAL_DIR, unreal.Material, unreal.MaterialFactoryNew())
    if mat is None:
        mat = unreal.load_asset(path)
    if mat is None:
        log("material %s unavailable - falling back to the engine default" % path)
        return unreal.load_asset("/Engine/BasicShapes/BasicShapeMaterial.BasicShapeMaterial")

    lib = unreal.MaterialEditingLibrary

    colour = lib.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -520, 0)
    if colour is None:
        # Never fail the level build over a material: grey geometry is recoverable,
        # a half-built map is not.
        log("could not add expressions to %s - using it unmodified" % path)
        return mat
    colour.set_editor_property("constant", unreal.LinearColor(base[0], base[1], base[2], 1.0))
    lib.connect_material_property(colour, "", unreal.MaterialProperty.MP_BASE_COLOR)

    rough = lib.create_material_expression(mat, unreal.MaterialExpressionConstant, -520, 160)
    rough.set_editor_property("r", roughness)
    lib.connect_material_property(rough, "", unreal.MaterialProperty.MP_ROUGHNESS)

    if metallic > 0.0:
        metal = lib.create_material_expression(mat, unreal.MaterialExpressionConstant, -520, 260)
        metal.set_editor_property("r", metallic)
        lib.connect_material_property(metal, "", unreal.MaterialProperty.MP_METALLIC)

    if emissive is not None:
        glow = lib.create_material_expression(mat, unreal.MaterialExpressionConstant3Vector, -520, 360)
        glow.set_editor_property(
            "constant",
            unreal.LinearColor(emissive[0] * strength, emissive[1] * strength, emissive[2] * strength, 1.0))
        lib.connect_material_property(glow, "", unreal.MaterialProperty.MP_EMISSIVE_COLOR)

    if translucent:
        try:
            mat.set_editor_property("blend_mode", unreal.BlendMode.BLEND_TRANSLUCENT)
            mat.set_editor_property("two_sided", True)
        except Exception as error:  # noqa: BLE001
            log("could not set translucency on %s: %s" % (name, error))
        alpha = lib.create_material_expression(mat, unreal.MaterialExpressionConstant, -520, 460)
        alpha.set_editor_property("r", opacity)
        lib.connect_material_property(alpha, "", unreal.MaterialProperty.MP_OPACITY)

    lib.recompile_material(mat)
    unreal.EditorAssetLibrary.save_asset(path, only_if_is_dirty=False)
    return mat


def mesh(name):
    return unreal.load_asset("/Engine/BasicShapes/%s.%s" % (name, name))


def subs():
    return (unreal.get_editor_subsystem(unreal.LevelEditorSubsystem),
            unreal.get_editor_subsystem(unreal.EditorActorSubsystem))


def spawn(actors, cls, loc, rot=(0.0, 0.0, 0.0)):
    actor = actors.spawn_actor_from_class(cls, unreal.Vector(*loc), unreal.Rotator(*rot))
    if actor is None:
        raise RuntimeError("spawn failed: %s at %s" % (cls, loc))
    return actor


def mesh_actor(actors, shape, centre, scale, mat, rot=(0.0, 0.0, 0.0), label=None):
    actor = spawn(actors, unreal.StaticMeshActor, centre, rot)
    comp = actor.static_mesh_component
    comp.set_mobility(unreal.ComponentMobility.STATIC)
    comp.set_static_mesh(mesh(shape))
    comp.set_relative_scale3d(unreal.Vector(scale[0], scale[1], scale[2]))
    if mat:
        comp.set_material(0, mat)
    if label:
        actor.set_actor_label(label)
    return actor


def box(actors, centre, size, mat, rot=(0.0, 0.0, 0.0)):
    """Block with explicit size in cm (engine cube is 100cm)."""
    return mesh_actor(actors, "Cube", centre,
                      (size[0] / 100.0, size[1] / 100.0, size[2] / 100.0), mat, rot)


def cyl(actors, centre, radius, height, mat, rot=(0.0, 0.0, 0.0)):
    return mesh_actor(actors, "Cylinder", centre,
                      (radius / 50.0, radius / 50.0, height / 100.0), mat, rot)


def cone(actors, centre, radius, height, mat, rot=(0.0, 0.0, 0.0)):
    return mesh_actor(actors, "Cone", centre,
                      (radius / 50.0, radius / 50.0, height / 100.0), mat, rot)


def plane(actors, centre, size, mat, rot=(0.0, 0.0, 0.0)):
    return mesh_actor(actors, "Plane", centre, (size[0] / 100.0, size[1] / 100.0, 1.0), mat, rot)


def light(actors, loc, colour, intensity, radius, label="Light", shadows=True):
    actor = spawn(actors, unreal.PointLight, loc)
    comp = actor.point_light_component
    comp.set_mobility(unreal.ComponentMobility.MOVABLE)
    comp.set_intensity(intensity)
    comp.set_light_color(unreal.LinearColor(colour[0], colour[1], colour[2], 1.0))
    comp.set_attenuation_radius(radius)
    comp.set_cast_shadows(shadows)
    actor.set_actor_label(label)
    return actor


# =========================================================================
# set pieces
# =========================================================================

def brazier(actors, loc, flame_mat, scale=1.0):
    """Brazier with a living flame. Falls back to a static light if ABrazier is absent."""
    x, y, z = loc
    cyl(actors, (x, y, z + 60.0 * scale), 45.0 * scale, 120.0 * scale, material("M_Stone_Wet", WET, 0.9))
    cone(actors, (x, y, z + 150.0 * scale), 60.0 * scale, 70.0 * scale, flame_mat)
    cone(actors, (x, y, z + 200.0 * scale), 28.0 * scale, 80.0 * scale, flame_mat)
    cls = unreal.load_class(None, CLASS["brazier"])
    if cls:
        actor = spawn(actors, cls, (x, y, z + 60.0 * scale))
        actor.set_editor_property("base_intensity", 1200.0)
        actor.set_editor_property("radius", 950.0)
        actor.set_editor_property("show_flame", False)
        actor.set_actor_label("Brazier")
    else:
        light(actors, (x, y, z + 200.0 * scale), FLAME, 1200.0, 950.0, "BrazierLight")


def arch(actors, centre, width, height, thickness, mat, rot=(0.0, 0.0, 0.0)):
    """A post-and-lintel arch: two jambs and a header. Cheap, reads as architecture."""
    x, y, z = centre
    jamb = width * 0.16
    box(actors, (x, y - width / 2.0 + jamb / 2.0, z + height / 2.0), (thickness, jamb, height), mat, rot)
    box(actors, (x, y + width / 2.0 - jamb / 2.0, z + height / 2.0), (thickness, jamb, height), mat, rot)
    box(actors, (x, y, z + height + thickness / 2.0), (thickness * 1.3, width, thickness), mat, rot)


def colonnade(actors, x0, x1, y, height, step, mat, capital_mat):
    """A run of columns down one side. Repetition is what sells scale."""
    x = x0
    while x <= x1:
        cyl(actors, (x, y, height / 2.0), 95.0, height, mat)
        box(actors, (x, y, height - 55.0), (250.0, 250.0, 110.0), capital_mat)
        box(actors, (x, y, 55.0), (250.0, 250.0, 110.0), capital_mat)
        x += step


def rubble(actors, centre, count, spread, mat):
    """Scattered debris. Rotated boxes stop a floor reading as a grid."""
    for index in range(count):
        offset_x = ((index * 137) % 100 - 50) / 50.0 * spread
        offset_y = ((index * 271) % 100 - 50) / 50.0 * spread
        scale = 0.25 + ((index * 13) % 100) / 100.0 * 0.7
        box(actors, (centre[0] + offset_x, centre[1] + offset_y, centre[2] + 30.0 * scale),
            (110.0 * scale, 90.0 * scale, 70.0 * scale), mat,
            (0.0, (index * 23) % 45, (index * 17) % 45))


def shaft(actors, loc, direction, colour=(1.0, 0.86, 0.62), intensity=2.6):
    """A directional light angled to fall through an opening. The god-ray generator."""
    actor = spawn(actors, unreal.DirectionalLight, loc, direction)
    comp = actor.get_component_by_class(unreal.DirectionalLightComponent)
    if comp:
        comp.set_mobility(unreal.ComponentMobility.MOVABLE)
        comp.set_intensity(intensity)
        comp.set_light_color(unreal.LinearColor(colour[0], colour[1], colour[2], 1.0))
        comp.set_cast_shadows(True)
    actor.set_actor_label("Shaft")
    return actor


def stairs(actors, x_start, y, width, run, total_height, steps, mat, ascending=True):
    """A flight of steps. Builds actual boxes so it is walkable, not a ramp."""
    rise = total_height / steps
    for index in range(steps):
        height = total_height - index * rise if ascending else rise * (index + 1)
        centre_x = x_start + run * (index + 0.5)
        box(actors, (centre_x, y, height / 2.0), (run, width, height), mat)


def vines(actors, x0, x1, y, z_top, count, mat):
    """Hanging vegetation, as thin slabs. Enough to break up a stone wall."""
    for index in range(count):
        t = index / float(max(count - 1, 1))
        x = x0 + (x1 - x0) * t
        drop = 180.0 + ((index * 53) % 100) * 4.2
        box(actors, (x, y, z_top - drop / 2.0), (26.0, 26.0, drop), mat)


def waterfall(actors, x, y, z_top, z_bottom, width, water_mat, mist_mat):
    """Falling water: a translucent sheet plus a softer sheet for spray."""
    height = z_top - z_bottom
    plane(actors, (x, y, z_bottom + height / 2.0), (width, height), water_mat, (0.0, 0.0, 0.0))
    plane(actors, (x + 40.0, y, z_bottom + height * 0.42), (width * 1.6, height * 0.8), mist_mat)


def step_platforms(actors, x_start, x_end, y, count, z, size, mat):
    """Stepping stones across a chasm. Gaps are the point - keep them jumpable."""
    span = x_end - x_start
    for index in range(count):
        t = (index + 0.5) / count
        box(actors, (x_start + span * t, y + ((index % 3) - 1) * 140.0, z),
            (size, size, 90.0), mat)


# =========================================================================
# the sequence
# =========================================================================

def build():
    level, actors = subs()
    if level is None or actors is None:
        raise RuntimeError("editor subsystems unavailable - run inside the editor")

    # load_asset, not does_asset_exist: the asset registry can report "missing"
    # for a map that is open in the editor, and new_level then fails.
    existing_map = unreal.load_asset(MAP_PACKAGE)
    if existing_map and not FORCE_REBUILD:
        log("%s exists - nothing to do (FORCE_REBUILD = True to rebuild)" % MAP_PACKAGE)
        return
    if existing_map:
        level.load_level(MAP_PACKAGE)
        for actor in actors.get_all_level_actors():
            actors.destroy_actor(actor)
        log("cleared %s for rebuild" % MAP_PACKAGE)
    elif not level.new_level(MAP_PACKAGE):
        raise RuntimeError("could not create %s" % MAP_PACKAGE)

    # ---- materials ----------------------------------------------------
    m_sand = material("M_Sand", SAND, 0.88)
    m_sand_dark = material("M_Sand_Dark", SAND_DARK, 0.92)
    m_wet = material("M_Stone_Wet", WET, 0.55)
    m_moss = material("M_Moss", MOSS, 0.95)
    m_gold = material("M_Gold", GOLD, 0.35, metallic=0.85)
    m_flame = material("M_Flame", (0.0, 0.0, 0.0), 0.5, emissive=FLAME, strength=25.0)
    m_water = material("M_Water", WATER, 0.05, metallic=0.3, translucent=True, opacity=0.72)
    m_mist = material("M_Mist", (0.75, 0.80, 0.85), 1.0, translucent=True, opacity=0.22)
    m_sky = material("M_Sky", (0.0, 0.0, 0.0), 1.0, emissive=SKY, strength=1.8)

    # ---- beat 1: start antechamber + basecamp 1 ------------------------
    z0 = 0.0
    box(actors, (-2700.0, 0.0, -40.0), (1400.0, 1200.0, 80.0), m_sand)          # floor
    box(actors, (-2700.0, -600.0, 350.0), (1400.0, 80.0, 780.0), m_sand_dark)    # wall -Y
    box(actors, (-2700.0, 600.0, 350.0), (1400.0, 80.0, 780.0), m_sand_dark)     # wall +Y
    box(actors, (-2700.0, 0.0, 740.0), (1400.0, 1280.0, 80.0), m_sand_dark)      # ceiling
    box(actors, (-3400.0, 0.0, 350.0), (80.0, 1280.0, 780.0), m_sand_dark)       # back wall
    arch(actors, (-2000.0, 0.0, 0.0), 700.0, 520.0, 90.0, m_sand)                # exit arch
    rubble(actors, (-3100.0, -380.0, 0.0), 9, 260.0, m_sand_dark)
    brazier(actors, (-2300.0, -430.0, z0), m_flame)
    brazier(actors, (-2300.0, 430.0, z0), m_flame)
    light(actors, (-2700.0, 0.0, 620.0), (0.35, 0.45, 0.62), 120.0, 1400.0, "ColdFill_Start")

    shrine_cls = unreal.load_class(None, CLASS["shrine"])
    if shrine_cls:
        shrine = spawn(actors, shrine_cls, (-3050.0, 0.0, 0.0))
        shrine.set_editor_property("shrine_name", "Basecamp: The Threshold")
        shrine.set_actor_label("Basecamp1")

    frag_cls = unreal.load_class(None, CLASS["fragment"])
    gate_cls = unreal.load_class(None, CLASS["gate"])

    def lesson_spot(lesson, orb_loc, gate_loc, label):
        if frag_cls:
            orb = spawn(actors, frag_cls, orb_loc)
            orb.set_editor_property("lesson_id", lesson)
            orb.set_actor_label("Orb_%s" % lesson)
        if gate_cls:
            slab = spawn(actors, gate_cls, gate_loc)
            slab.set_editor_property("lesson_id", lesson)
            slab.set_actor_label("Gate_%s" % lesson)
        log("%s: orb + gate placed (%s)" % (lesson, label))

    cyl(actors, (-2450.0, 0.0, 45.0), 60.0, 90.0, m_sand)                        # pedestal
    lesson_spot("O1", (-2450.0, 0.0, 150.0), (-2150.0, 0.0, 0.0), "start antechamber")

    # ---- beat 2: crawl tunnel (context action, low ceiling) -----------
    box(actors, (-1700.0, 0.0, -40.0), (700.0, 640.0, 80.0), m_wet)
    box(actors, (-1700.0, -320.0, 140.0), (700.0, 60.0, 280.0), m_wet)
    box(actors, (-1700.0, 320.0, 140.0), (700.0, 60.0, 280.0), m_wet)
    box(actors, (-1700.0, 0.0, 300.0), (700.0, 700.0, 60.0), m_wet)               # low ceiling
    rubble(actors, (-1750.0, 0.0, 0.0), 12, 300.0, m_sand_dark)
    light(actors, (-1700.0, 0.0, 200.0), (1.0, 0.45, 0.15), 200.0, 700.0, "CrawlGlow")

    # ---- beat 3: intro gallery + external vista -----------------------
    box(actors, (-800.0, 0.0, -40.0), (1300.0, 2000.0, 80.0), m_sand)
    box(actors, (-800.0, -1000.0, 700.0), (1300.0, 100.0, 1480.0), m_sand_dark)
    box(actors, (-800.0, 0.0, 1420.0), (1300.0, 2100.0, 90.0), m_sand_dark)
    # an open arch on the +Y wall onto a lit exterior: the "external vista"
    box(actors, (-800.0, 1000.0, 350.0), (1300.0, 100.0, 780.0), m_sand)
    arch(actors, (-800.0, 990.0, 620.0), 900.0, 500.0, 110.0, m_sand)
    plane(actors, (-800.0, 2600.0, 700.0), (3000.0, 1600.0), m_sky)               # bright backdrop
    shaft(actors, (-800.0, 1500.0, 2200.0), (-24.0, 14.0, 0.0), intensity=10.0)
    waterfall(actors, -1250.0, 1750.0, 1400.0, 0.0, 380.0, m_water, m_mist)
    colonnade(actors, -1350.0, -300.0, -820.0, 1400.0, 350.0, m_sand, m_sand_dark)
    rubble(actors, (-1000.0, -300.0, 0.0), 10, 380.0, m_sand_dark)
    brazier(actors, (-1400.0, -700.0, 0.0), m_flame)
    brazier(actors, (-200.0, -700.0, 0.0), m_flame)
    cyl(actors, (-800.0, -200.0, 55.0), 70.0, 110.0, m_sand)
    lesson_spot("O2", (-800.0, -200.0, 170.0), (-800.0, 380.0, 0.0), "gallery of layers")

    # ---- beat 4: simple traversal colonnade ---------------------------
    box(actors, (200.0, 0.0, -40.0), (900.0, 900.0, 80.0), m_sand)
    box(actors, (200.0, -450.0, 500.0), (900.0, 80.0, 1060.0), m_sand_dark)
    box(actors, (200.0, 450.0, 500.0), (900.0, 80.0, 1060.0), m_sand_dark)
    colonnade(actors, -150.0, 550.0, -330.0, 1000.0, 320.0, m_sand, m_sand_dark)
    colonnade(actors, -150.0, 550.0, 330.0, 1000.0, 320.0, m_sand, m_sand_dark)
    for x in (-100.0, 250.0, 550.0):
        brazier(actors, (x, -380.0, 0.0), m_flame)
    shaft(actors, (250.0, 0.0, 1800.0), (-52.0, 6.0, 0.0), intensity=8.0)

    # ---- beat 5: basecamp 2 + reinforcement --------------------------
    box(actors, (1100.0, 0.0, -40.0), (900.0, 1400.0, 80.0), m_sand)
    box(actors, (1100.0, -700.0, 550.0), (900.0, 80.0, 1180.0), m_sand_dark)
    box(actors, (1100.0, 700.0, 550.0), (900.0, 80.0, 1180.0), m_sand_dark)
    box(actors, (1100.0, 0.0, 1120.0), (900.0, 1500.0, 80.0), m_sand_dark)
    if shrine_cls:
        shrine2 = spawn(actors, shrine_cls, (800.0, -520.0, 0.0))
        shrine2.set_editor_property("shrine_name", "Basecamp: The Deep Gallery")
        shrine2.set_actor_label("Basecamp2")
    cyl(actors, (1300.0, 300.0, 55.0), 70.0, 110.0, m_sand)
    lesson_spot("O3", (1300.0, 300.0, 170.0), (1300.0, -300.0, 0.0), "reinforcement")
    brazier(actors, (700.0, 520.0, 0.0), m_flame)
    brazier(actors, (1500.0, 520.0, 0.0), m_flame)

    # ---- beat 6: hazard hall -----------------------------------------
    box(actors, (1900.0, 0.0, -40.0), (700.0, 700.0, 80.0), m_wet)
    box(actors, (1900.0, -350.0, 350.0), (700.0, 80.0, 780.0), m_sand_dark)
    box(actors, (1900.0, 350.0, 350.0), (700.0, 80.0, 780.0), m_sand_dark)
    box(actors, (1900.0, 0.0, 740.0), (700.0, 780.0, 80.0), m_sand_dark)
    idol_cls = unreal.load_class(None, CLASS["idol"])
    if idol_cls:
        for sign in (-1.0, 1.0):
            idol = spawn(actors, idol_cls, (1900.0 + sign * 250.0, sign * 220.0, 40.0))
            idol.set_actor_label("FalseIdol")
    light(actors, (1900.0, 0.0, 500.0), (0.65, 0.10, 0.75), 220.0, 800.0, "HazardGlow")

    # ---- beat 7: platforming chasm -----------------------------------
    chasm_x0, chasm_x1 = 2300.0, 3500.0
    box(actors, ((chasm_x0 + chasm_x1) / 2.0, 0.0, -1400.0), (1200.0, 2400.0, 120.0), m_wet)  # chasm floor
    for y in (-1200.0, 1200.0):
        box(actors, ((chasm_x0 + chasm_x1) / 2.0, y, 600.0), (1200.0, 100.0, 3000.0), m_sand_dark)
    plane(actors, ((chasm_x0 + chasm_x1) / 2.0, 0.0, -1320.0), (1200.0, 2400.0), m_water)
    step_platforms(actors, chasm_x0 + 120.0, chasm_x1 - 120.0, 0.0, 5, 40.0, 190.0, m_sand)
    waterfall(actors, chasm_x1, -700.0, 2400.0, -1300.0, 300.0, m_water, m_mist)
    shaft(actors, (2900.0, 0.0, 2600.0), (-70.0, 10.0, 0.0), intensity=9.0)
    vines(actors, chasm_x0, chasm_x1, 1150.0, 2400.0, 8, m_moss)

    # ---- beat 8: timed ledge -----------------------------------------
    box(actors, (3950.0, 0.0, -60.0), (1000.0, 420.0, 120.0), m_wet)              # narrow ledge
    box(actors, (3950.0, 300.0, 500.0), (1000.0, 100.0, 1000.0), m_sand_dark)      # wall one side
    for x in (3600.0, 4200.0):
        brazier(actors, (x, -150.0, 0.0), m_flame, 0.8)
    light(actors, (3950.0, 0.0, 260.0), (1.0, 0.35, 0.10), 300.0, 800.0, "LedgeUrgency")

    # ---- beat 9: the main tomb room ----------------------------------
    room_cx = 5700.0
    box(actors, (room_cx, 0.0, -60.0), (3000.0, 3400.0, 120.0), m_sand)
    # colossal walls and ceiling
    box(actors, (room_cx, -1700.0, 1400.0), (3000.0, 140.0, 2900.0), m_sand_dark)
    box(actors, (room_cx, 1700.0, 1400.0), (3000.0, 140.0, 2900.0), m_sand_dark)
    box(actors, (7200.0, 0.0, 1400.0), (140.0, 3500.0, 2900.0), m_sand_dark)
    box(actors, (room_cx, 0.0, 2860.0), (3000.0, 3500.0, 160.0), m_sand_dark)
    # internal vista: a flooded hole in the middle of the floor with a lip
    box(actors, (room_cx, 0.0, 60.0), (900.0, 900.0, 160.0), m_wet)
    plane(actors, (room_cx, 0.0, 150.0), (860.0, 860.0), m_water)
    light(actors, (room_cx, 0.0, 240.0), (0.22, 0.50, 0.70), 260.0, 1300.0, "VistaGlow")
    # two ranks of colossal columns
    for y in (-1150.0, 1150.0):
        colonnade(actors, 4450.0, 6950.0, y, 2700.0, 500.0, m_sand, m_sand_dark)
    # oculus: three shafts through the ceiling onto the floor
    for x in (-700.0, 0.0, 700.0):
        shaft(actors, (room_cx + x, -200.0, 3000.0), (-64.0, 8.0, 0.0), intensity=9.5)
    # mural wall: three sealed niches, each an arch with its gate
    for index, (lesson, y) in enumerate(zip(["O1", "O2", "O3"], (-800.0, 0.0, 800.0))):
        arch(actors, (7050.0, y, 0.0), 620.0, 900.0, 140.0, m_sand)
        box(actors, (7100.0, y, 480.0), (40.0, 520.0, 900.0), m_gold)             # gilded recess
        if gate_cls:
            slab = spawn(actors, gate_cls, (7000.0, y, 0.0))
            slab.set_editor_property("lesson_id", lesson)
            slab.set_actor_label("Seal_%s" % lesson)
    # the mural itself, centred on the far wall above the seals
    mural_cls = unreal.load_class(None, CLASS["mural"])
    if mural_cls:
        mural = spawn(actors, mural_cls, (7060.0, 0.0, 1500.0), (0.0, 90.0, 0.0))
        mural.set_editor_property("title", "The First Model")
        mural.set_editor_property("lesson_ids", ["O1", "O2", "O3"])
        mural.set_actor_label("Mural_TombGoal")
    # braziers ringing the room, and vines off the ceiling edge
    for y in (-1250.0, 1250.0):
        for x in (-900.0, 0.0, 900.0):
            brazier(actors, (room_cx + x, y, 0.0), m_flame, 1.2)
    vines(actors, 4400.0, 7000.0, -1690.0, 2700.0, 14, m_moss)
    vines(actors, 4400.0, 7000.0, 1690.0, 2700.0, 14, m_moss)
    rubble(actors, (4600.0, -1300.0, 0.0), 14, 500.0, m_sand_dark)
    rubble(actors, (6800.0, 1300.0, 0.0), 14, 500.0, m_sand_dark)

    # ---- global atmosphere -------------------------------------------
    fog = spawn(actors, unreal.ExponentialHeightFog, (0.0, 0.0, 0.0))
    fog_comp = fog.get_component_by_class(unreal.ExponentialHeightFogComponent)
    if fog_comp:
        for key, value in {
            "fog_density": 0.009,
            "fog_height_falloff": 0.08,
            "fog_inscattering_luminance": unreal.LinearColor(0.030, 0.026, 0.022, 1.0),
            "enable_volumetric_fog": True,
            "volumetric_fog_scattering_distribution": 0.45,
            "volumetric_fog_extinction_scale": 1.0,
        }.items():
            try:
                fog_comp.set_editor_property(key, value)
            except Exception as error:  # noqa: BLE001
                log("fog %s skipped: %s" % (key, error))
    fog.set_actor_label("TempleFog")

    volume = spawn(actors, unreal.PostProcessVolume, (0.0, 0.0, 800.0))
    volume.set_editor_property("unbound", True)
    settings = volume.get_editor_property("settings")
    for key, value in {
        "bloom_intensity": 0.65,
        "vignette_intensity": 0.5,
        "film_grain_intensity": 0.10,
        "ambient_occlusion_intensity": 0.8,
        "auto_exposure_bias": 0.0,
        "auto_exposure_min_brightness": 0.9, "auto_exposure_max_brightness": 1.1,
        "color_saturation": unreal.Vector4(1.08, 1.06, 1.02, 1.0),
        "color_contrast": unreal.Vector4(1.05, 1.05, 1.05, 1.0),
        "color_gain": unreal.Vector4(1.04, 1.0, 0.96, 1.0),
    }.items():
        try:
            settings.set_editor_property(key, value)
        except Exception as error:  # noqa: BLE001
            log("post-process %s skipped: %s" % (key, error))
    volume.set_editor_property("settings", settings)
    volume.set_actor_label("TempleGrade")

    start = spawn(actors, unreal.PlayerStart, (-3200.0, 0.0, 110.0))
    start.set_actor_label("PlayerStart")

    census = {}
    for actor in actors.get_all_level_actors():
        name = actor.get_class().get_name()
        census[name] = census.get(name, 0) + 1
    log("built: %s" % census)

    if not level.save_current_level():
        raise RuntimeError("built the temple but could not save")

    maps = unreal.get_default_object(unreal.GameMapsSettings)
    maps.set_editor_property("editor_startup_map", unreal.SoftObjectPath(MAP_PACKAGE + ".Temple"))
    maps.set_editor_property("game_default_map", unreal.SoftObjectPath(MAP_PACKAGE + ".Temple"))
    _persist_default_maps(MAP_PACKAGE + ".Temple")
    log("saved %s and pointed the project at it" % MAP_PACKAGE)


def _persist_default_maps(map_object_path):
    ini = unreal.Paths.convert_relative_path_to_full(
        unreal.Paths.project_config_dir() + "DefaultEngine.ini")
    keys = {"EditorStartupMap": map_object_path, "GameDefaultMap": map_object_path}
    section = "[/Script/EngineSettings.GameMapsSettings]"
    try:
        with open(ini, "r", encoding="utf-8") as handle:
            lines = handle.read().splitlines()
    except OSError as error:
        log("could not read %s: %s" % (ini, error))
        return
    if section not in lines:
        lines += ["", section]
    start = lines.index(section)
    end = start + 1
    while end < len(lines) and not lines[end].startswith("["):
        end += 1
    kept = [line for line in lines[start + 1:end] if line.split("=")[0].strip() not in keys]
    lines[start + 1:end] = ["%s=%s" % (k, v) for k, v in keys.items()] + kept
    try:
        with open(ini, "w", encoding="utf-8") as handle:
            handle.write("\n".join(lines) + "\n")
        log("default maps persisted")
    except OSError as error:
        log("could not write %s: %s" % (ini, error))


build()
