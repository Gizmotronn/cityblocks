"""Refine the assembled Melbourne scene into a compact square DayCity panel.

This script is intentionally incremental: it opens the already assembled blend
file, compacts the composition, strengthens surface materials, and renders a
square approval image without re-importing the landmark GLBs.

Run with:
  /Applications/Blender.app/Contents/MacOS/Blender \
    --background assets/melbourne/scenes/melbourne-daycity-scene.blend \
    --python scripts/blender/refine_melbourne_daycity_panel.py
"""

from __future__ import annotations

import math
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "melbourne" / "scenes"
PANEL_SIZE = 620.0
FRAME = 96


def object_named(name: str) -> bpy.types.Object:
    obj = bpy.data.objects.get(name)
    if obj is None:
        raise RuntimeError(f"Missing required scene object: {name}")
    return obj


def hide_hierarchy(root: bpy.types.Object) -> None:
    root.hide_render = True
    root.hide_set(True)
    for child in root.children_recursive:
        child.hide_render = True
        child.hide_set(True)


def set_uniform_scale(name: str, scale: float) -> None:
    object_named(name).scale = (scale, scale, scale)


def place(name: str, location: tuple[float, float, float], scale: float) -> None:
    root = object_named(name)
    root.location = location
    root.scale = (scale, scale, scale)


def strengthen_noise_material(
    name: str,
    *,
    scale: float,
    detail: float,
    bump_strength: float,
    bump_distance: float,
) -> None:
    mat = bpy.data.materials.get(name)
    if mat is None or not mat.use_nodes:
        return
    nodes = mat.node_tree.nodes
    for node in nodes:
        if node.type == "TEX_NOISE":
            node.inputs["Scale"].default_value = scale
            node.inputs["Detail"].default_value = detail
            node.inputs["Roughness"].default_value = 0.78
        elif node.type == "BUMP":
            node.inputs["Strength"].default_value = bump_strength
            node.inputs["Distance"].default_value = bump_distance


def set_noise_ramp(
    name: str,
    dark: tuple[float, float, float, float],
    light: tuple[float, float, float, float],
) -> None:
    mat = bpy.data.materials.get(name)
    if mat is None or not mat.use_nodes:
        return
    for node in mat.node_tree.nodes:
        if node.type == "VALTORGB":
            node.color_ramp.elements[0].color = dark
            node.color_ramp.elements[-1].color = light


def add_brick_texture(
    name: str,
    color_a: tuple[float, float, float, float],
    color_b: tuple[float, float, float, float],
    mortar: tuple[float, float, float, float],
    *,
    scale: float,
    mortar_size: float,
    bump_strength: float,
) -> None:
    mat = bpy.data.materials.get(name)
    if mat is None or not mat.use_nodes:
        return
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    shader = nodes.get("Principled BSDF")
    if shader is None:
        return
    for node in list(nodes):
        if node.type in {"TEX_NOISE", "VALTORGB", "BUMP", "TEX_BRICK"}:
            nodes.remove(node)
    texcoord = nodes.get("Texture Coordinate") or nodes.new("ShaderNodeTexCoord")
    mapping = nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (scale, scale, scale)
    brick = nodes.new("ShaderNodeTexBrick")
    brick.inputs["Color1"].default_value = color_a
    brick.inputs["Color2"].default_value = color_b
    brick.inputs["Mortar"].default_value = mortar
    brick.inputs["Scale"].default_value = 5.0
    brick.inputs["Mortar Size"].default_value = mortar_size
    brick.inputs["Mortar Smooth"].default_value = 0.03
    brick.offset = 0.5
    brick.offset_frequency = 2
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = bump_strength
    bump.inputs["Distance"].default_value = 0.18
    links.new(texcoord.outputs["Generated"], mapping.inputs["Vector"])
    links.new(mapping.outputs["Vector"], brick.inputs["Vector"])
    links.new(brick.outputs["Color"], shader.inputs["Base Color"])
    links.new(brick.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], shader.inputs["Normal"])


def compact_panel() -> None:
    base = object_named("City_Diorama_Base")
    soil = object_named("City_Diorama_Exposed_Soil")
    north = object_named("North_City_Land")
    south = object_named("South_City_Land")
    base.dimensions = (PANEL_SIZE, PANEL_SIZE, 18.0)
    base.location.z = -9.0
    soil.dimensions = (PANEL_SIZE - 18.0, PANEL_SIZE - 18.0, 3.0)
    soil.location.z = -1.5
    north.location = (0.0, 148.0, 0.2)
    north.dimensions = (PANEL_SIZE - 28.0, 302.0, 1.3)
    south.location = (0.0, -235.0, 0.2)
    south.dimensions = (PANEL_SIZE - 28.0, 142.0, 1.3)

    # Keep the authored river shape, but terminate it at the square panel edge.
    for name in (
        "Authored_Yarra_River",
        "North_Bluestone_River_Edge",
        "South_Bluestone_River_Edge",
        "Yarra_Water_Glint_-24",
        "Yarra_Water_Glint_+10",
        "Yarra_Water_Glint_+42",
    ):
        obj = bpy.data.objects.get(name)
        if obj is not None:
            obj.scale.x = 0.57

    # Roads now read as a few miniature-city blocks, not an endless GIS grid.
    for name in ("East_West_Street_1", "East_West_Street_2", "East_West_Street_3", "East_West_Street_4"):
        obj = bpy.data.objects.get(name)
        if obj is not None:
            obj.dimensions.x = 565.0
    for obj in bpy.data.objects:
        if obj.name.startswith("East_West_Street_") and (
            "_Footpath_" in obj.name or "_Lane_Dash_" in obj.name
        ):
            if abs(obj.location.x) > 282.0:
                obj.hide_render = True
    for name in ("North_South_Street_1", "North_South_Street_2", "North_South_Street_6"):
        obj = bpy.data.objects.get(name)
        if obj is not None:
            hide_hierarchy(obj)

    # Remove perimeter infill that made the earlier scene feel sprawling.
    infill = object_named("Melbourne_Infill_Buildings")
    for block in list(infill.children):
        x, y = block.location.x, block.location.y
        if abs(x) > 230.0 or y > 235.0:
            hide_hierarchy(block)

    # Landmark locations are deliberately composed rather than geographic.
    place("Landmark_Flinders_Street_Station", (-42.0, 63.0, 1.72), 0.65)
    place("Landmark_Rialto_Towers", (-202.0, 178.0, 1.68), 0.42)
    place("Landmark_Former_BHP_House", (-145.0, 178.0, 1.68), 0.52)
    place("Landmark_Carlton_Gardens", (176.0, 178.0, 1.20), 0.38)
    place("Landmark_Melbourne_Cricket_Ground", (140.0, -180.0, 1.15), 0.42)
    place("Landmark_Port_Melbourne_Docks", (-170.0, -180.0, 1.15), 0.42)

    west_bridge = bpy.data.objects.get("West_Port_Bridge")
    if west_bridge is not None:
        west_bridge.location.x = 110.0

    for name in (
        "Embedded_Track_Street_Slab",
        "Route_109_Groove_34.282",
        "Route_109_Groove_35.718",
        "Route_109_Rail_34.282",
        "Route_109_Rail_35.718",
    ):
        obj = bpy.data.objects.get(name)
        if obj is not None:
            obj.location.x = 0.0
            obj.dimensions.x = 565.0
    contact_wire = bpy.data.objects.get("Route_109_Contact_Wire")
    if contact_wire is not None:
        contact_wire.scale.x = 0.74
    for obj in bpy.data.objects:
        if (
            obj.name.startswith("Track_Module_Seam_")
            or obj.name.startswith("Tram_Wire_Pole_")
            or obj.name.startswith("Tram_Wire_Arm_")
            or obj.name.startswith("Tram_Street_Crossing_")
        ) and abs(obj.location.x) > 282.0:
            obj.hide_render = True

    # Keep the tram animation completely inside the panel.
    tram = object_named("Animated_E_Class_6007_Route_109")
    tram.scale = (1.32, 1.32, 1.32)
    tram.location = (-245.0, 35.0, 2.08)
    tram.keyframe_insert(data_path="location", frame=1)
    tram.location = (220.0, 35.0, 2.08)
    tram.keyframe_insert(data_path="location", frame=180)
    if tram.animation_data and tram.animation_data.action:
        try:
            for curve in tram.animation_data.action.fcurves:
                for key in curve.keyframe_points:
                    key.interpolation = "LINEAR"
        except AttributeError:
            pass

    south_tree_positions = (
        (-270.0, -230.0),
        (-235.0, -272.0),
        (-78.0, -255.0),
        (15.0, -270.0),
        (245.0, -230.0),
        (272.0, -275.0),
    )
    for index, location in enumerate(south_tree_positions, start=15):
        tree = bpy.data.objects.get(f"Scene_Eucalyptus_{index:02d}")
        if tree is not None:
            tree.location.x = location[0]
            tree.location.y = location[1]
            tree.scale = (1.55, 1.55, 1.55)


def refine_materials() -> None:
    strengthen_noise_material(
        "Scene_Earth_Base", scale=22.0, detail=5.0, bump_strength=0.34, bump_distance=0.32
    )
    strengthen_noise_material(
        "Scene_Cut_Soil", scale=34.0, detail=6.0, bump_strength=0.42, bump_distance=0.34
    )
    strengthen_noise_material(
        "Scene_Grass", scale=42.0, detail=7.0, bump_strength=0.44, bump_distance=0.24
    )
    strengthen_noise_material(
        "Scene_Grass_Highlight", scale=38.0, detail=7.0, bump_strength=0.42, bump_distance=0.24
    )
    set_noise_ramp(
        "Scene_Grass",
        (0.075, 0.235, 0.085, 1.0),
        (0.25, 0.52, 0.20, 1.0),
    )
    set_noise_ramp(
        "Scene_Grass_Highlight",
        (0.12, 0.30, 0.10, 1.0),
        (0.38, 0.64, 0.27, 1.0),
    )
    strengthen_noise_material(
        "Scene_Yarra_Water", scale=18.0, detail=5.0, bump_strength=0.34, bump_distance=0.18
    )
    strengthen_noise_material(
        "Scene_Asphalt", scale=68.0, detail=6.0, bump_strength=0.31, bump_distance=0.12
    )
    strengthen_noise_material(
        "Scene_Embedded_Track_Slab", scale=52.0, detail=6.0, bump_strength=0.30, bump_distance=0.12
    )
    add_brick_texture(
        "Scene_Public_Paving",
        (0.56, 0.50, 0.41, 1.0),
        (0.43, 0.38, 0.32, 1.0),
        (0.20, 0.20, 0.19, 1.0),
        scale=3.2,
        mortar_size=0.035,
        bump_strength=0.32,
    )
    add_brick_texture(
        "Scene_Bluestone_Paving",
        (0.31, 0.35, 0.35, 1.0),
        (0.21, 0.25, 0.26, 1.0),
        (0.10, 0.12, 0.12, 1.0),
        scale=4.0,
        mortar_size=0.028,
        bump_strength=0.42,
    )
    add_brick_texture(
        "Scene_River_Bank_Stone",
        (0.30, 0.33, 0.33, 1.0),
        (0.17, 0.20, 0.21, 1.0),
        (0.08, 0.09, 0.09, 1.0),
        scale=4.8,
        mortar_size=0.032,
        bump_strength=0.48,
    )


def look_at(obj: bpy.types.Object, target: tuple[float, float, float]) -> None:
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def clear_render_helpers() -> None:
    for obj in list(bpy.context.scene.objects):
        if obj.type in {"CAMERA", "LIGHT"}:
            bpy.data.objects.remove(obj, do_unlink=True)


def render_square_panel() -> None:
    clear_render_helpers()
    scene = bpy.context.scene
    scene.frame_set(FRAME)
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1200
    scene.render.resolution_y = 1200
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.film_transparent = False
    scene.render.filepath = str(OUT / "melbourne-daycity-panel.png")
    scene.view_settings.look = "AgX - Medium High Contrast"

    world = scene.world or bpy.data.worlds.new("Melbourne_DayCity_World")
    scene.world = world
    world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.46, 0.68, 0.82, 1.0)
    background.inputs["Strength"].default_value = 0.72

    bpy.ops.object.camera_add(location=(430.0, -560.0, 920.0))
    camera = bpy.context.object
    camera.name = "Melbourne_DayCity_Square_Camera"
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 730.0
    camera.data.clip_end = 3000.0
    look_at(camera, (0.0, -25.0, 24.0))
    scene.camera = camera

    bpy.ops.object.light_add(type="SUN", location=(300.0, -300.0, 700.0))
    sun = bpy.context.object
    sun.name = "Melbourne_Sun"
    sun.rotation_euler = (math.radians(28.0), math.radians(-18.0), math.radians(-132.0))
    sun.data.energy = 2.3
    sun.data.angle = math.radians(8.0)

    bpy.ops.object.light_add(type="AREA", location=(-380.0, -260.0, 520.0))
    fill = bpy.context.object
    fill.name = "Melbourne_Sky_Fill"
    fill.data.energy = 2800.0
    fill.data.shape = "DISK"
    fill.data.size = 260.0
    look_at(fill, (0.0, 0.0, 20.0))

    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "melbourne-daycity-panel.blend"))
    bpy.ops.render.render(write_still=True)
    print(f"rendered {scene.render.filepath}")


def main() -> None:
    compact_panel()
    refine_materials()
    render_square_panel()


if __name__ == "__main__":
    main()
