"""Assemble a composition-driven Melbourne miniature city scene.

This is deliberately a DayCity-style box-garden composition rather than a GIS
reconstruction. Existing metre-scale landmark GLBs are arranged around an
authored Yarra, streets, tram corridor, bridges, parks and detailed infill.
The E class Route 109 tram is animated along the Flinders Street spine.

Outputs:
  assets/melbourne/scenes/melbourne-daycity-scene.blend
  assets/melbourne/scenes/melbourne-daycity-scene.glb
  assets/melbourne/scenes/melbourne-daycity-scene.png
  assets/melbourne/scenes/melbourne-daycity-tram-closeup.png

Run with:
  /Applications/Blender.app/Contents/MacOS/Blender \
    --background --factory-startup \
    --python scripts/blender/build_melbourne_daycity_scene.py
"""

from __future__ import annotations

import math
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
ENTITIES = ROOT / "assets" / "melbourne" / "entities"
OUT = ROOT / "assets" / "melbourne" / "scenes"
OUT.mkdir(parents=True, exist_ok=True)

PLATE_WIDTH = 1000.0
PLATE_DEPTH = 720.0
TRACK_GAUGE = 1.435
ANIMATION_FRAMES = 180

MATERIALS: dict[str, bpy.types.Material] = {}
ACTIVE_PARENT: bpy.types.Object | None = None

COLORS = {
    "sky": (0.48, 0.70, 0.84, 1.0),
    "base": (0.30, 0.28, 0.24, 1.0),
    "soil": (0.38, 0.30, 0.22, 1.0),
    "grass": (0.17, 0.39, 0.18, 1.0),
    "grass_light": (0.26, 0.50, 0.23, 1.0),
    "water": (0.05, 0.37, 0.51, 1.0),
    "water_light": (0.14, 0.55, 0.66, 1.0),
    "road": (0.17, 0.19, 0.20, 1.0),
    "road_edge": (0.40, 0.42, 0.40, 1.0),
    "line": (0.90, 0.84, 0.60, 1.0),
    "paving": (0.55, 0.51, 0.43, 1.0),
    "bluestone": (0.27, 0.31, 0.32, 1.0),
    "concrete": (0.61, 0.62, 0.59, 1.0),
    "steel": (0.18, 0.22, 0.23, 1.0),
    "rail": (0.42, 0.47, 0.48, 1.0),
    "glass": (0.035, 0.16, 0.22, 1.0),
    "glass_light": (0.12, 0.34, 0.42, 1.0),
    "brick_red": (0.49, 0.17, 0.075, 1.0),
    "brick_brown": (0.34, 0.16, 0.09, 1.0),
    "terrace_cream": (0.79, 0.67, 0.47, 1.0),
    "terrace_green": (0.20, 0.36, 0.27, 1.0),
    "roof": (0.17, 0.20, 0.20, 1.0),
    "awning": (0.74, 0.25, 0.08, 1.0),
    "tree_trunk": (0.24, 0.13, 0.06, 1.0),
    "tree_leaf": (0.07, 0.27, 0.11, 1.0),
    "tree_leaf_light": (0.13, 0.40, 0.16, 1.0),
    "white": (0.94, 0.93, 0.87, 1.0),
    "car_red": (0.65, 0.07, 0.045, 1.0),
    "car_blue": (0.04, 0.24, 0.42, 1.0),
    "car_yellow": (0.83, 0.59, 0.08, 1.0),
}


RIVER_SECTIONS = (
    (-520.0, -82.0, 112.0),
    (-380.0, -55.0, 92.0),
    (-230.0, -76.0, 82.0),
    (-60.0, -48.0, 72.0),
    (120.0, -67.0, 76.0),
    (290.0, -54.0, 88.0),
    (520.0, -28.0, 108.0),
)


def cleanup() -> None:
    global ACTIVE_PARENT
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (
        bpy.data.materials,
        bpy.data.meshes,
        bpy.data.curves,
        bpy.data.cameras,
        bpy.data.lights,
        bpy.data.fonts,
    ):
        for block in list(datablocks):
            if block.users == 0:
                datablocks.remove(block)
    MATERIALS.clear()
    ACTIVE_PARENT = None


def material(
    name: str,
    color: tuple[float, float, float, float],
    *,
    roughness: float = 0.62,
    metallic: float = 0.0,
    texture_scale: float | None = None,
    bump_strength: float = 0.0,
    emission: tuple[float, float, float, float] | None = None,
    emission_strength: float = 0.0,
) -> bpy.types.Material:
    if name in MATERIALS:
        return MATERIALS[name]
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = color
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    shader = nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = color
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    if emission is not None:
        shader.inputs["Emission Color"].default_value = emission
        shader.inputs["Emission Strength"].default_value = emission_strength
    if texture_scale is not None:
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = texture_scale
        noise.inputs["Detail"].default_value = 3.0
        noise.inputs["Roughness"].default_value = 0.72
        ramp = nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = tuple(c * 0.72 for c in color[:3]) + (1.0,)
        ramp.color_ramp.elements[1].color = tuple(min(1.0, c * 1.20) for c in color[:3]) + (1.0,)
        links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
        links.new(ramp.outputs["Color"], shader.inputs["Base Color"])
        if bump_strength:
            bump = nodes.new("ShaderNodeBump")
            bump.inputs["Strength"].default_value = bump_strength
            bump.inputs["Distance"].default_value = 0.16
            links.new(noise.outputs["Fac"], bump.inputs["Height"])
            links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    MATERIALS[name] = mat
    return mat


def make_root(
    name: str,
    *,
    parent: bpy.types.Object | None = None,
    location: tuple[float, float, float] = (0.0, 0.0, 0.0),
    rotation_z: float = 0.0,
) -> bpy.types.Object:
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)
    root.empty_display_type = "ARROWS"
    root.empty_display_size = 2.2
    root.parent = parent
    root.location = location
    root.rotation_euler.z = rotation_z
    return root


def set_parent(parent: bpy.types.Object | None) -> bpy.types.Object | None:
    global ACTIVE_PARENT
    previous = ACTIVE_PARENT
    ACTIVE_PARENT = parent
    return previous


def attach(obj: bpy.types.Object) -> bpy.types.Object:
    if ACTIVE_PARENT is not None:
        obj.parent = ACTIVE_PARENT
    return obj


def cube(
    name: str,
    location: tuple[float, float, float],
    dimensions: tuple[float, float, float],
    mat: bpy.types.Material,
    *,
    bevel: float = 0.0,
    rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cube_add(location=location, rotation=rotation)
    obj = attach(bpy.context.object)
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    if bevel:
        edge = obj.modifiers.new("formed edge", "BEVEL")
        edge.width = bevel
        edge.segments = 2
    return obj


def cylinder(
    name: str,
    location: tuple[float, float, float],
    radius: float,
    depth: float,
    mat: bpy.types.Material,
    *,
    vertices: int = 20,
    rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices,
        radius=radius,
        depth=depth,
        location=location,
        rotation=rotation,
    )
    obj = attach(bpy.context.object)
    obj.name = name
    obj.data.materials.append(mat)
    return obj


def sphere(
    name: str,
    location: tuple[float, float, float],
    scale: tuple[float, float, float],
    mat: bpy.types.Material,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1.0, location=location)
    obj = attach(bpy.context.object)
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    return obj


def rod_between(
    name: str,
    start: tuple[float, float, float],
    end: tuple[float, float, float],
    radius: float,
    mat: bpy.types.Material,
) -> bpy.types.Object:
    start_v = Vector(start)
    end_v = Vector(end)
    delta = end_v - start_v
    obj = cylinder(name, tuple((start_v + end_v) * 0.5), radius, delta.length, mat, vertices=10)
    obj.rotation_euler = delta.to_track_quat("Z", "Y").to_euler()
    return obj


def curve_path(
    name: str,
    points: list[tuple[float, float, float]],
    bevel: float,
    mat: bpy.types.Material,
    *,
    cyclic: bool = False,
) -> bpy.types.Object:
    curve = bpy.data.curves.new(f"{name}_Curve", "CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = bevel
    curve.bevel_resolution = 1
    spline = curve.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for point, coord in zip(spline.points, points):
        point.co = (*coord, 1.0)
    spline.use_cyclic_u = cyclic
    obj = attach(bpy.data.objects.new(name, curve))
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def text_label(
    name: str,
    body: str,
    location: tuple[float, float, float],
    size: float,
    mat: bpy.types.Material,
    *,
    rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> bpy.types.Object:
    bpy.ops.object.text_add(location=location, rotation=rotation)
    obj = attach(bpy.context.object)
    obj.name = name
    obj.data.body = body
    obj.data.align_x = "CENTER"
    obj.data.align_y = "CENTER"
    obj.data.size = size
    obj.data.extrude = 0.10
    obj.data.bevel_depth = 0.02
    obj.data.materials.append(mat)
    return obj


def import_glb(
    stem: str,
    name: str,
    *,
    parent: bpy.types.Object,
    location: tuple[float, float, float],
    rotation_z: float = 0.0,
    scale: float = 1.0,
) -> bpy.types.Object:
    filepath = ENTITIES / f"{stem}.glb"
    if not filepath.exists():
        raise FileNotFoundError(filepath)
    before = set(bpy.context.scene.objects)
    bpy.ops.import_scene.gltf(filepath=str(filepath), import_pack_images=True)
    imported = set(bpy.context.scene.objects) - before
    wrapper = make_root(name, parent=parent)
    for obj in imported:
        if obj.parent not in imported:
            world = obj.matrix_world.copy()
            obj.parent = wrapper
            obj.matrix_world = world
    wrapper.location = location
    wrapper.rotation_euler.z = rotation_z
    wrapper.scale = (scale, scale, scale)
    print(f"imported {stem}: {len(imported)} objects")
    return wrapper


def river_y(x: float) -> tuple[float, float]:
    for index in range(len(RIVER_SECTIONS) - 1):
        x0, centre0, width0 = RIVER_SECTIONS[index]
        x1, centre1, width1 = RIVER_SECTIONS[index + 1]
        if x0 <= x <= x1:
            amount = (x - x0) / (x1 - x0)
            return (
                centre0 + (centre1 - centre0) * amount,
                width0 + (width1 - width0) * amount,
            )
    _, centre, width = RIVER_SECTIONS[0 if x < 0 else -1]
    return centre, width


def river_prism(
    name: str,
    sections: tuple[tuple[float, float, float], ...],
    bottom_z: float,
    top_z: float,
    mat: bpy.types.Material,
) -> bpy.types.Object:
    upper = [(x, centre + width, top_z) for x, centre, width in sections]
    lower = [(x, centre - width, top_z) for x, centre, width in reversed(sections)]
    footprint = upper + lower
    vertices = footprint + [(x, y, bottom_z) for x, y, _ in footprint]
    count = len(footprint)
    faces: list[tuple[int, ...]] = [tuple(range(count)), tuple(range(count * 2 - 1, count - 1, -1))]
    for index in range(count):
        next_index = (index + 1) % count
        faces.append((index, next_index, count + next_index, count + index))
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(mat)
    obj = attach(bpy.data.objects.new(name, mesh))
    bpy.context.collection.objects.link(obj)
    return obj


def build_terrain(scene_root: bpy.types.Object) -> bpy.types.Object:
    terrain = make_root("Melbourne_Terrain_And_Water", parent=scene_root)
    previous = set_parent(terrain)
    base = material("Scene_Earth_Base", COLORS["base"], roughness=0.97, texture_scale=3.0, bump_strength=0.16)
    soil = material("Scene_Cut_Soil", COLORS["soil"], roughness=0.98, texture_scale=4.0, bump_strength=0.20)
    grass = material("Scene_Grass", COLORS["grass"], roughness=0.94, texture_scale=1.7, bump_strength=0.15)
    grass_light = material("Scene_Grass_Highlight", COLORS["grass_light"], roughness=0.94, texture_scale=1.9, bump_strength=0.13)
    water = material("Scene_Yarra_Water", COLORS["water"], roughness=0.21, metallic=0.06, texture_scale=0.65, bump_strength=0.20)
    water_light = material(
        "Scene_Water_Glint",
        COLORS["water_light"],
        roughness=0.18,
        metallic=0.08,
        emission=COLORS["water_light"],
        emission_strength=0.08,
    )
    stone = material("Scene_River_Bank_Stone", COLORS["bluestone"], roughness=0.88, texture_scale=7.0, bump_strength=0.18)

    cube("City_Diorama_Base", (0.0, 0.0, -8.0), (PLATE_WIDTH, PLATE_DEPTH, 16.0), base, bevel=7.0)
    cube("City_Diorama_Exposed_Soil", (0.0, 0.0, -1.2), (982.0, 702.0, 2.4), soil, bevel=5.0)
    cube("North_City_Land", (0.0, 186.0, 0.2), (970.0, 338.0, 1.2), grass, bevel=4.0)
    cube("South_City_Land", (0.0, -260.0, 0.2), (970.0, 188.0, 1.2), grass_light, bevel=4.0)
    river_prism("Authored_Yarra_River", RIVER_SECTIONS, 0.15, 1.05, water)

    upper_edge = [(x, centre + width, 1.25) for x, centre, width in RIVER_SECTIONS]
    lower_edge = [(x, centre - width, 1.25) for x, centre, width in RIVER_SECTIONS]
    curve_path("North_Bluestone_River_Edge", upper_edge, 1.15, stone)
    curve_path("South_Bluestone_River_Edge", lower_edge, 1.15, stone)
    for offset in (-24.0, 10.0, 42.0):
        glint = [(x, centre + offset * 0.25, 1.18) for x, centre, _ in RIVER_SECTIONS]
        curve_path(f"Yarra_Water_Glint_{offset:+.0f}", glint, 0.32, water_light)
    set_parent(previous)
    return terrain


def add_road(
    parent: bpy.types.Object,
    name: str,
    location: tuple[float, float, float],
    dimensions: tuple[float, float],
    *,
    along_x: bool,
    tram: bool = False,
) -> None:
    previous = set_parent(parent)
    road = material("Scene_Asphalt", COLORS["road"], roughness=0.91, texture_scale=8.0, bump_strength=0.12)
    edge = material("Scene_Road_Edge", COLORS["road_edge"], roughness=0.90, texture_scale=7.0, bump_strength=0.13)
    line = material("Scene_Road_Line", COLORS["line"], roughness=0.70)
    width, length = dimensions
    dims = (length, width, 0.35) if along_x else (width, length, 0.35)
    cube(name, location, dims, road, bevel=0.45)
    if along_x:
        for y in (-width / 2.0 - 2.3, width / 2.0 + 2.3):
            cube(f"{name}_Footpath_{y:+.0f}", (location[0], location[1] + y, location[2] + 0.18), (length, 4.0, 0.28), edge, bevel=0.25)
        if not tram:
            for x in range(int(location[0] - length / 2.0 + 12), int(location[0] + length / 2.0), 24):
                cube(f"{name}_Lane_Dash_{x:+04d}", (float(x), location[1], location[2] + 0.23), (9.0, 0.22, 0.05), line)
    else:
        for x in (-width / 2.0 - 2.3, width / 2.0 + 2.3):
            cube(f"{name}_Footpath_{x:+.0f}", (location[0] + x, location[1], location[2] + 0.18), (4.0, length, 0.28), edge, bevel=0.25)
        for y in range(int(location[1] - length / 2.0 + 12), int(location[1] + length / 2.0), 24):
            cube(f"{name}_Lane_Dash_{y:+04d}", (location[0], float(y), location[2] + 0.23), (0.22, 9.0, 0.05), line)
    set_parent(previous)


def build_streets(scene_root: bpy.types.Object) -> bpy.types.Object:
    streets = make_root("Melbourne_Street_Grid", parent=scene_root)
    for index, y in enumerate((35.0, 105.0, 185.0, 270.0), start=1):
        add_road(streets, f"East_West_Street_{index}", (0.0, y, 1.35), (22.0 if y != 35.0 else 26.0, 880.0), along_x=True, tram=y == 35.0)
    for index, x in enumerate((-405.0, -300.0, -155.0, 35.0, 185.0, 355.0), start=1):
        add_road(streets, f"North_South_Street_{index}", (x, 190.0, 1.38), (20.0, 300.0), along_x=False)

    previous = set_parent(streets)
    paving = material("Scene_Public_Paving", COLORS["paving"], roughness=0.92, texture_scale=8.0, bump_strength=0.16)
    bluestone = material("Scene_Bluestone_Paving", COLORS["bluestone"], roughness=0.90, texture_scale=9.0, bump_strength=0.18)
    white = material("Scene_Crossing_White", COLORS["white"], roughness=0.74)
    cube("Flinders_Riverfront_Promenade", (-60.0, 8.0, 1.52), (360.0, 25.0, 0.35), bluestone, bevel=0.55)
    cube("Federation_Square_Tiled_Apron", (116.0, 68.0, 1.55), (105.0, 47.0, 0.35), paving, bevel=0.55)
    for x in range(68, 165, 12):
        cube(f"Federation_Square_Tile_Joint_X_{x}", (float(x), 68.0, 1.75), (0.18, 45.0, 0.04), bluestone)
    for y in range(50, 88, 10):
        cube(f"Federation_Square_Tile_Joint_Y_{y}", (116.0, float(y), 1.75), (102.0, 0.18, 0.04), bluestone)
    for cross_x in (-300.0, -155.0, 35.0, 185.0):
        for stripe in range(-8, 9, 4):
            cube(
                f"Tram_Street_Crossing_{cross_x:+.0f}_{stripe:+.0f}",
                (cross_x + stripe, 35.0, 1.78),
                (2.0, 20.0, 0.05),
                white,
            )
    set_parent(previous)
    return streets


def build_bridge(
    name: str,
    x: float,
    parent: bpy.types.Object,
    *,
    tram_bridge: bool = False,
) -> bpy.types.Object:
    centre, width = river_y(x)
    span = width * 2.0 + 20.0
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    concrete = material("Scene_Bridge_Concrete", COLORS["concrete"], roughness=0.86, texture_scale=7.0, bump_strength=0.14)
    steel = material("Scene_Bridge_Steel", COLORS["steel"], roughness=0.38, metallic=0.70)
    road = material("Scene_Bridge_Road", COLORS["road"], roughness=0.91)
    cube("Bridge_Deck", (x, centre, 5.0), (25.0, span, 3.2), concrete, bevel=0.65)
    cube("Bridge_Road_Surface", (x, centre, 6.75), (19.0, span - 5.0, 0.34), road, bevel=0.25)
    for side in (-11.2, 11.2):
        cube(f"Bridge_Parapet_{side:+.0f}", (x + side, centre, 8.0), (0.7, span, 2.1), steel, bevel=0.18)
    for y in (centre - width * 0.55, centre + width * 0.55):
        cylinder(f"Bridge_Pier_{y:+.0f}", (x, y, 1.8), 2.8, 8.0, concrete, vertices=16)
    if tram_bridge:
        for rail_x in (-TRACK_GAUGE / 2.0, TRACK_GAUGE / 2.0):
            cube(f"Bridge_Tram_Rail_{rail_x:+.2f}", (x + rail_x, centre, 7.02), (0.11, span - 5.0, 0.12), steel)
    set_parent(previous)
    return root


def build_bridges(scene_root: bpy.types.Object) -> bpy.types.Object:
    bridges = make_root("Yarra_Bridges", parent=scene_root)
    build_bridge("West_Port_Bridge", -320.0, bridges)
    build_bridge("Central_City_Bridge", 92.0, bridges, tram_bridge=True)
    return bridges


def build_tram_corridor(scene_root: bpy.types.Object) -> tuple[bpy.types.Object, bpy.types.Object]:
    corridor = make_root("Route_109_Tram_Corridor", parent=scene_root)
    previous = set_parent(corridor)
    slab = material("Scene_Embedded_Track_Slab", COLORS["road_edge"], roughness=0.88, texture_scale=8.0, bump_strength=0.14)
    steel = material("Scene_Tram_Rail", COLORS["rail"], roughness=0.26, metallic=0.82)
    dark = material("Scene_Rail_Groove", COLORS["steel"], roughness=0.48, metallic=0.54)
    wire = material("Scene_Overhead_Wire", (0.08, 0.08, 0.07, 1.0), roughness=0.35, metallic=0.78)
    yellow = material("Scene_Tram_Stop_Yellow", COLORS["line"], roughness=0.68)
    glass = material("Scene_Tram_Stop_Glass", COLORS["glass_light"], roughness=0.18)

    cube("Embedded_Track_Street_Slab", (-45.0, 35.0, 1.72), (760.0, 7.0, 0.42), slab, bevel=0.22)
    for rail_y in (35.0 - TRACK_GAUGE / 2.0, 35.0 + TRACK_GAUGE / 2.0):
        cube(f"Route_109_Groove_{rail_y:.3f}", (-45.0, rail_y, 1.98), (760.0, 0.24, 0.12), dark)
        cube(f"Route_109_Rail_{rail_y:.3f}", (-45.0, rail_y, 2.05), (760.0, 0.10, 0.16), steel, bevel=0.025)
    for seam_x in range(-420, 336, 12):
        cube(f"Track_Module_Seam_{seam_x:+04d}", (float(seam_x), 35.0, 1.96), (0.10, 6.7, 0.05), dark)

    for pole_index, x in enumerate(range(-405, 326, 42), start=1):
        cylinder(f"Tram_Wire_Pole_{pole_index:02d}", (float(x), 29.0, 6.0), 0.16, 8.0, steel, vertices=10)
        rod_between(f"Tram_Wire_Arm_{pole_index:02d}", (float(x), 29.0, 9.4), (float(x), 35.0, 9.0), 0.09, steel)
    curve_path("Route_109_Contact_Wire", [(-425.0, 35.0, 9.0), (335.0, 35.0, 9.0)], 0.055, wire)

    for stop_index, x in enumerate((-110.0, 105.0), start=1):
        cube(f"Tram_Stop_{stop_index}_Platform", (x, 29.8, 2.15), (34.0, 3.8, 0.40), slab, bevel=0.20)
        cube(f"Tram_Stop_{stop_index}_Tactile_Edge", (x, 31.65, 2.39), (33.0, 0.35, 0.08), yellow)
        cube(f"Tram_Stop_{stop_index}_Shelter_Roof", (x, 28.8, 5.9), (12.0, 3.0, 0.35), steel, bevel=0.18)
        for support_x in (x - 5.0, x + 5.0):
            cube(f"Tram_Stop_{stop_index}_Glass_{support_x:+.0f}", (support_x, 28.8, 4.2), (0.22, 2.5, 3.2), glass, bevel=0.08)
    set_parent(previous)

    tram = import_glb(
        "e-class-6007-route-109-tram",
        "Animated_E_Class_6007_Route_109",
        parent=scene_root,
        location=(-320.0, 35.0, 2.08),
    )
    tram["cityblocks_animation"] = "Route 109 eastbound trundle"
    tram["animation_duration_frames"] = ANIMATION_FRAMES
    tram.location = (-320.0, 35.0, 2.08)
    tram.keyframe_insert(data_path="location", frame=1)
    tram.location = (245.0, 35.0, 2.08)
    tram.keyframe_insert(data_path="location", frame=ANIMATION_FRAMES)
    if tram.animation_data and tram.animation_data.action:
        try:
            for fcurve in tram.animation_data.action.fcurves:
                for keyframe in fcurve.keyframe_points:
                    keyframe.interpolation = "LINEAR"
        except AttributeError:
            pass
    return corridor, tram


def build_tree(
    name: str,
    location: tuple[float, float, float],
    parent: bpy.types.Object,
    *,
    scale: float = 1.0,
) -> bpy.types.Object:
    root = make_root(name, parent=parent, location=location)
    previous = set_parent(root)
    trunk = material("Scene_Tree_Trunk", COLORS["tree_trunk"], roughness=0.95, texture_scale=4.0, bump_strength=0.18)
    leaf = material("Scene_Eucalyptus_Leaf", COLORS["tree_leaf"], roughness=0.91, texture_scale=2.3, bump_strength=0.13)
    leaf_light = material("Scene_Eucalyptus_Leaf_Light", COLORS["tree_leaf_light"], roughness=0.91, texture_scale=2.5, bump_strength=0.12)
    cylinder("Tree_Trunk", (0.0, 0.0, 3.6 * scale), 0.42 * scale, 7.2 * scale, trunk, vertices=10)
    for index, offset in enumerate(((-1.8, 0.1, 7.0), (1.6, 0.4, 7.3), (0.0, -1.5, 8.0), (0.2, 1.5, 8.6)), start=1):
        sphere(
            f"Tree_Canopy_{index}",
            tuple(value * scale for value in offset),
            (2.5 * scale, 2.1 * scale, 1.8 * scale),
            leaf_light if index == 4 else leaf,
        )
    set_parent(previous)
    return root


def build_terrace(
    name: str,
    location: tuple[float, float, float],
    dimensions: tuple[float, float, float],
    parent: bpy.types.Object,
    *,
    facade: str,
) -> bpy.types.Object:
    root = make_root(name, parent=parent, location=location)
    previous = set_parent(root)
    body_colors = {
        "red": COLORS["brick_red"],
        "brown": COLORS["brick_brown"],
        "cream": COLORS["terrace_cream"],
        "green": COLORS["terrace_green"],
    }
    body = material(f"Scene_Terrace_{facade}", body_colors[facade], roughness=0.88, texture_scale=8.0, bump_strength=0.18)
    trim = material("Scene_Terrace_Trim", COLORS["terrace_cream"], roughness=0.84, texture_scale=7.0, bump_strength=0.12)
    glass = material("Scene_Terrace_Window", COLORS["glass"], roughness=0.20)
    roof = material("Scene_Terrace_Roof", COLORS["roof"], roughness=0.68, texture_scale=7.0, bump_strength=0.10)
    awning = material("Scene_Shop_Awning", COLORS["awning"], roughness=0.62)
    width, depth, height = dimensions
    cube("Terrace_Masonry", (0.0, 0.0, height / 2.0), dimensions, body, bevel=0.22)
    cube("Terrace_Parapet", (0.0, -depth / 2.0 - 0.25, height - 0.7), (width + 0.8, 0.6, 1.4), trim, bevel=0.10)
    cube("Terrace_Roof", (0.0, 0.0, height + 0.6), (width + 0.5, depth + 0.5, 1.2), roof, bevel=0.25)
    floors = max(2, int(height // 4.0))
    bays = max(2, int(width // 4.2))
    for floor in range(floors):
        z = 2.4 + floor * (height - 3.0) / floors
        for bay in range(bays):
            x = -width / 2.0 + (bay + 0.5) * width / bays
            cube(f"Terrace_Window_{floor}_{bay}", (x, -depth / 2.0 - 0.18, z), (2.0, 0.30, 2.0), glass, bevel=0.18)
            cube(f"Terrace_Window_Sill_{floor}_{bay}", (x, -depth / 2.0 - 0.32, z - 1.1), (2.3, 0.42, 0.20), trim)
    cube("Terrace_Ground_Awning", (0.0, -depth / 2.0 - 1.2, 3.1), (width - 1.0, 2.6, 0.35), awning, bevel=0.12)
    for x in (-width / 2.0 + 1.2, width / 2.0 - 1.2):
        cylinder(f"Terrace_Chimney_{x:+.0f}", (x, 0.0, height + 2.0), 0.45, 3.0, body, vertices=10)
    set_parent(previous)
    return root


def build_office(
    name: str,
    location: tuple[float, float, float],
    dimensions: tuple[float, float, float],
    parent: bpy.types.Object,
    *,
    rotation_z: float = 0.0,
) -> bpy.types.Object:
    root = make_root(name, parent=parent, location=location, rotation_z=rotation_z)
    previous = set_parent(root)
    glass = material("Scene_Office_Glass", COLORS["glass"], roughness=0.17, metallic=0.08)
    glass_light = material("Scene_Office_Glass_Light", COLORS["glass_light"], roughness=0.16, metallic=0.10)
    concrete = material("Scene_Office_Concrete", COLORS["concrete"], roughness=0.84, texture_scale=7.0, bump_strength=0.12)
    steel = material("Scene_Office_Mullion", COLORS["steel"], roughness=0.34, metallic=0.68)
    width, depth, height = dimensions
    cube("Office_Curtain_Wall", (0.0, 0.0, height / 2.0), dimensions, glass, bevel=0.55)
    floor_height = 4.0
    for floor, z in enumerate(range(4, int(height), int(floor_height)), start=1):
        cube(f"Office_Floor_Band_{floor:02d}", (0.0, -depth / 2.0 - 0.18, float(z)), (width, 0.35, 0.28), concrete)
        cube(f"Office_Rear_Floor_Band_{floor:02d}", (0.0, depth / 2.0 + 0.18, float(z)), (width, 0.35, 0.28), concrete)
    for index, x in enumerate((-width * 0.35, -width * 0.12, width * 0.12, width * 0.35), start=1):
        cube(f"Office_Vertical_Mullion_{index}", (x, -depth / 2.0 - 0.26, height / 2.0), (0.28, 0.45, height), steel)
    cube("Office_Glass_Lobby", (0.0, -depth / 2.0 - 0.34, 3.0), (width * 0.70, 0.50, 5.5), glass_light, bevel=0.18)
    cube("Office_Roof_Plant", (0.0, 0.0, height + 1.5), (width * 0.46, depth * 0.46, 3.0), steel, bevel=0.35)
    set_parent(previous)
    return root


def build_infill(scene_root: bpy.types.Object) -> bpy.types.Object:
    infill = make_root("Melbourne_Infill_Buildings", parent=scene_root)
    terrace_specs = [
        (-430, 70, 40, 24, 14, "red"),
        (-380, 70, 45, 24, 17, "cream"),
        (-320, 70, 42, 24, 13, "brown"),
        (220, 70, 40, 24, 15, "green"),
        (270, 70, 45, 24, 18, "red"),
        (325, 70, 42, 24, 14, "cream"),
        (390, 70, 40, 24, 16, "brown"),
        (-420, 145, 52, 30, 18, "red"),
        (-80, 145, 48, 30, 16, "cream"),
        (10, 145, 45, 30, 15, "brown"),
        (95, 145, 42, 30, 17, "green"),
        (410, 145, 50, 30, 16, "red"),
        (-420, 230, 52, 32, 20, "brown"),
        (-55, 230, 48, 32, 18, "cream"),
        (45, 230, 52, 32, 19, "red"),
        (410, 230, 48, 32, 18, "green"),
        (-365, 310, 60, 35, 18, "red"),
        (-250, 310, 58, 35, 20, "cream"),
        (-130, 310, 62, 35, 17, "brown"),
        (15, 310, 58, 35, 20, "green"),
        (145, 310, 60, 35, 18, "red"),
        (285, 310, 62, 35, 19, "cream"),
        (415, 310, 55, 35, 17, "brown"),
    ]
    for index, (x, y, width, depth, height, facade) in enumerate(terrace_specs, start=1):
        build_terrace(
            f"Melbourne_Terrace_Block_{index:02d}",
            (float(x), float(y), 1.62),
            (float(width), float(depth), float(height)),
            infill,
            facade=facade,
        )

    office_specs = [
        (-405, 190, 52, 48, 68),
        (-90, 195, 48, 44, 58),
        (15, 195, 50, 44, 82),
        (100, 215, 48, 48, 64),
        (410, 190, 54, 48, 72),
        (-335, 280, 56, 48, 76),
        (-200, 280, 50, 48, 60),
        (85, 280, 54, 50, 70),
        (365, 280, 54, 50, 82),
    ]
    for index, (x, y, width, depth, height) in enumerate(office_specs, start=1):
        build_office(
            f"Melbourne_Office_Block_{index:02d}",
            (float(x), float(y), 1.62),
            (float(width), float(depth), float(height)),
            infill,
            rotation_z=math.radians(2.0 if index % 2 else -2.0),
        )
    return infill


def build_street_life(scene_root: bpy.types.Object) -> bpy.types.Object:
    life = make_root("Melbourne_Street_Life", parent=scene_root)
    previous = set_parent(life)
    wheel = material("Scene_Car_Wheel", COLORS["steel"], roughness=0.58, metallic=0.45)
    glass = material("Scene_Car_Glass", COLORS["glass"], roughness=0.18)
    car_mats = [
        material("Scene_Car_Red", COLORS["car_red"], roughness=0.50, metallic=0.20),
        material("Scene_Car_Blue", COLORS["car_blue"], roughness=0.50, metallic=0.20),
        material("Scene_Car_Yellow", COLORS["car_yellow"], roughness=0.52, metallic=0.16),
    ]
    car_specs = [
        (-365, 105, 0), (-245, 105, 0), (-50, 105, 0), (150, 105, 0), (320, 105, 0),
        (-405, 215, math.pi / 2), (-155, 240, math.pi / 2), (355, 220, math.pi / 2),
    ]
    for index, (x, y, angle) in enumerate(car_specs, start=1):
        car = make_root(f"Street_Car_{index:02d}", parent=life, location=(float(x), float(y), 2.0), rotation_z=angle)
        set_parent(car)
        cube("Car_Body", (0.0, 0.0, 0.75), (4.7, 1.9, 1.25), car_mats[index % len(car_mats)], bevel=0.35)
        cube("Car_Cabin", (0.2, 0.0, 1.55), (2.4, 1.65, 0.85), glass, bevel=0.30)
        for wheel_x in (-1.5, 1.5):
            for wheel_y in (-1.0, 1.0):
                cylinder("Car_Wheel", (wheel_x, wheel_y, 0.48), 0.38, 0.22, wheel, vertices=12, rotation=(math.pi / 2.0, 0.0, 0.0))
    set_parent(previous)

    tree_positions = [
        (-455, 120), (-350, 125), (-250, 125), (-40, 120), (65, 120), (180, 120), (300, 120), (445, 120),
        (-455, 260), (-285, 260), (-120, 260), (45, 260), (215, 260), (445, 260),
        (-430, -220), (-360, -300), (-165, -300), (0, -275), (145, -300), (430, -245),
    ]
    for index, (x, y) in enumerate(tree_positions, start=1):
        build_tree(
            f"Scene_Eucalyptus_{index:02d}",
            (float(x), float(y), 1.25),
            life,
            scale=0.82 if index % 3 else 1.05,
        )

    previous = set_parent(life)
    skin = material("Scene_Person_Skin", (0.61, 0.36, 0.22, 1.0), roughness=0.76)
    clothes = [
        material("Scene_Person_Blue", COLORS["car_blue"], roughness=0.70),
        material("Scene_Person_Red", COLORS["car_red"], roughness=0.70),
        material("Scene_Person_Yellow", COLORS["car_yellow"], roughness=0.70),
    ]
    person_positions = [
        (-145, 27), (-126, 28), (-92, 29), (82, 27), (112, 28),
        (-60, 8), (-20, 8), (25, 8), (88, 8), (145, 8),
        (200, 92), (250, 92), (300, 92),
    ]
    for index, (x, y) in enumerate(person_positions, start=1):
        cylinder(f"Person_{index:02d}_Body", (float(x), float(y), 3.1), 0.28, 1.45, clothes[index % len(clothes)], vertices=10)
        sphere(f"Person_{index:02d}_Head", (float(x), float(y), 4.05), (0.32, 0.32, 0.38), skin)
    set_parent(previous)
    return life


def place_landmarks(scene_root: bpy.types.Object) -> dict[str, bpy.types.Object]:
    assets: dict[str, bpy.types.Object] = {}
    assets["flinders"] = import_glb(
        "flinders-street-station",
        "Landmark_Flinders_Street_Station",
        parent=scene_root,
        location=(-92.0, 68.0, 1.72),
        scale=0.92,
    )
    assets["rialto"] = import_glb(
        "rialto-towers",
        "Landmark_Rialto_Towers",
        parent=scene_root,
        location=(-332.0, 196.0, 1.68),
        rotation_z=math.radians(-5.0),
        scale=0.72,
    )
    assets["bhp"] = import_glb(
        "former-bhp-house-bourke-street",
        "Landmark_Former_BHP_House",
        parent=scene_root,
        location=(-226.0, 203.0, 1.68),
        rotation_z=math.radians(4.0),
        scale=0.84,
    )
    assets["carlton"] = import_glb(
        "carlton-gardens",
        "Landmark_Carlton_Gardens",
        parent=scene_root,
        location=(250.0, 205.0, 1.20),
        rotation_z=math.radians(2.0),
        scale=0.62,
    )
    assets["mcg"] = import_glb(
        "melbourne-cricket-ground",
        "Landmark_Melbourne_Cricket_Ground",
        parent=scene_root,
        location=(273.0, -247.0, 1.15),
        rotation_z=math.radians(-7.0),
        scale=0.74,
    )
    assets["port"] = import_glb(
        "port-melbourne-docks",
        "Landmark_Port_Melbourne_Docks",
        parent=scene_root,
        location=(-276.0, -245.0, 1.15),
        rotation_z=math.radians(4.0),
        scale=0.80,
    )
    return assets


def build_city_scene() -> tuple[bpy.types.Object, bpy.types.Object]:
    scene_root = make_root("Melbourne_DayCity_Composed_Scene")
    scene_root["placement_model"] = "composition-driven, non-geographic"
    scene_root["units"] = "metres"
    build_terrain(scene_root)
    build_streets(scene_root)
    build_bridges(scene_root)
    build_infill(scene_root)
    build_street_life(scene_root)
    place_landmarks(scene_root)
    _, tram = build_tram_corridor(scene_root)
    return scene_root, tram


def select_hierarchy(root: bpy.types.Object) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    root.select_set(True)
    for obj in root.children_recursive:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = root


def export_scene(root: bpy.types.Object) -> None:
    blend_path = OUT / "melbourne-daycity-scene.blend"
    glb_path = OUT / "melbourne-daycity-scene.glb"
    bpy.ops.wm.save_as_mainfile(filepath=str(blend_path))
    select_hierarchy(root)
    bpy.ops.export_scene.gltf(
        filepath=str(glb_path),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_cameras=False,
        export_lights=False,
        export_animations=True,
    )
    print(f"exported scene: {glb_path}")


def look_at(obj: bpy.types.Object, target: tuple[float, float, float]) -> None:
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def configure_render(
    filepath: Path,
    *,
    camera_location: tuple[float, float, float],
    target: tuple[float, float, float],
    ortho_scale: float,
    resolution: tuple[int, int],
    frame: int,
) -> None:
    scene = bpy.context.scene
    world = scene.world or bpy.data.worlds.new("Melbourne_DayCity_World")
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = COLORS["sky"]
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.76
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = resolution[0]
    scene.render.resolution_y = resolution[1]
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.filepath = str(filepath)
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.frame_set(frame)

    bpy.ops.object.camera_add(location=camera_location)
    camera = bpy.context.object
    camera.name = f"Render_Camera_{filepath.stem}"
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = ortho_scale
    look_at(camera, target)
    scene.camera = camera

    bpy.ops.object.light_add(type="AREA", location=(360.0, -460.0, 720.0))
    key = bpy.context.object
    key.name = f"Key_{filepath.stem}"
    key.data.energy = 7800
    key.data.shape = "DISK"
    key.data.size = 170.0
    look_at(key, target)
    bpy.ops.object.light_add(type="AREA", location=(-420.0, 320.0, 390.0))
    fill = bpy.context.object
    fill.name = f"Fill_{filepath.stem}"
    fill.data.energy = 3900
    fill.data.size = 190.0
    look_at(fill, target)
    bpy.ops.render.render(write_still=True)
    print(f"rendered {filepath}")


def remove_render_helpers() -> None:
    for obj in list(bpy.context.scene.objects):
        if obj.type in {"CAMERA", "LIGHT"}:
            bpy.data.objects.remove(obj, do_unlink=True)


def render_previews() -> None:
    configure_render(
        OUT / "melbourne-daycity-scene.png",
        camera_location=(790.0, -910.0, 690.0),
        target=(0.0, 5.0, 55.0),
        ortho_scale=1040.0,
        resolution=(1600, 1100),
        frame=96,
    )
    remove_render_helpers()
    configure_render(
        OUT / "melbourne-daycity-tram-closeup.png",
        camera_location=(360.0, -430.0, 245.0),
        target=(-30.0, 47.0, 24.0),
        ortho_scale=410.0,
        resolution=(1600, 1000),
        frame=96,
    )


def main() -> None:
    cleanup()
    scene = bpy.context.scene
    scene.frame_start = 1
    scene.frame_end = ANIMATION_FRAMES
    scene.render.fps = 30
    root, _ = build_city_scene()
    export_scene(root)
    render_previews()


if __name__ == "__main__":
    main()
