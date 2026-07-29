"""Build four composition-ready Melbourne landmark packages in one batch.

The assets are independently authored in metres and share a simple placement
contract: local origin centred on the footprint, grade at Z=0, and no embedded
real-world coordinates. Each complete landmark and its defining modules export
to both .blend and .glb, with one visual QA render per complete package.

Run with:
  /Applications/Blender.app/Contents/MacOS/Blender \
    --background --factory-startup \
    --python scripts/blender/build_melbourne_landmark_batch.py
"""

from __future__ import annotations

import math
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "melbourne" / "entities"
OUT.mkdir(parents=True, exist_ok=True)

RIALTO_SOUTH_HEIGHT = 251.1
RIALTO_SOUTH_FLOORS = 63
RIALTO_NORTH_FLOORS = 43
BHP_HOUSE_FLOORS = 40
PORT_CRANE_COUNT = 3

MATERIALS: dict[str, bpy.types.Material] = {}
ACTIVE_PARENT: bpy.types.Object | None = None

COLORS = {
    "sky": (0.46, 0.68, 0.80, 1.0),
    "studio": (0.43, 0.48, 0.48, 1.0),
    "glass_blue": (0.025, 0.11, 0.18, 1.0),
    "glass_blue_light": (0.08, 0.24, 0.34, 1.0),
    "glass_black": (0.018, 0.025, 0.028, 1.0),
    "glass_green": (0.05, 0.17, 0.13, 1.0),
    "concrete": (0.58, 0.59, 0.57, 1.0),
    "concrete_light": (0.77, 0.77, 0.73, 1.0),
    "steel": (0.18, 0.22, 0.23, 1.0),
    "black_steel": (0.025, 0.032, 0.034, 1.0),
    "white": (0.92, 0.91, 0.85, 1.0),
    "water": (0.045, 0.30, 0.40, 1.0),
    "quay": (0.40, 0.41, 0.39, 1.0),
    "crane": (0.77, 0.16, 0.075, 1.0),
    "crane_white": (0.80, 0.81, 0.77, 1.0),
    "container_red": (0.62, 0.09, 0.045, 1.0),
    "container_blue": (0.045, 0.22, 0.37, 1.0),
    "container_green": (0.05, 0.31, 0.22, 1.0),
    "container_yellow": (0.78, 0.55, 0.08, 1.0),
    "brick": (0.58, 0.28, 0.13, 1.0),
    "cream": (0.86, 0.72, 0.48, 1.0),
    "cream_light": (0.96, 0.86, 0.62, 1.0),
    "dome": (0.18, 0.43, 0.34, 1.0),
    "roof": (0.24, 0.26, 0.24, 1.0),
    "grass": (0.16, 0.40, 0.17, 1.0),
    "grass_light": (0.25, 0.50, 0.22, 1.0),
    "path": (0.63, 0.56, 0.42, 1.0),
    "stone": (0.65, 0.60, 0.50, 1.0),
    "leaf": (0.075, 0.27, 0.11, 1.0),
    "leaf_light": (0.12, 0.38, 0.16, 1.0),
    "trunk": (0.24, 0.13, 0.065, 1.0),
}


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
    roughness: float = 0.60,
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
        ramp = nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = tuple(c * 0.73 for c in color[:3]) + (1.0,)
        ramp.color_ramp.elements[1].color = tuple(min(1.0, c * 1.18) for c in color[:3]) + (1.0,)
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
    root.empty_display_size = 1.8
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
    vertices: int = 24,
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


def cone(
    name: str,
    location: tuple[float, float, float],
    radius1: float,
    radius2: float,
    depth: float,
    mat: bpy.types.Material,
    *,
    vertices: int = 24,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cone_add(
        vertices=vertices,
        radius1=radius1,
        radius2=radius2,
        depth=depth,
        location=location,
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


def text_label(
    name: str,
    body: str,
    location: tuple[float, float, float],
    size: float,
    mat: bpy.types.Material,
    *,
    rotation: tuple[float, float, float] = (math.pi / 2.0, 0.0, 0.0),
) -> bpy.types.Object:
    bpy.ops.object.text_add(location=location, rotation=rotation)
    obj = attach(bpy.context.object)
    obj.name = name
    obj.data.body = body
    obj.data.align_x = "CENTER"
    obj.data.align_y = "CENTER"
    obj.data.size = size
    obj.data.extrude = 0.09
    obj.data.bevel_depth = 0.018
    obj.data.materials.append(mat)
    return obj


def chamfered_prism(
    name: str,
    location: tuple[float, float, float],
    dimensions: tuple[float, float, float],
    chamfer: float,
    mat: bpy.types.Material,
) -> bpy.types.Object:
    width, depth, height = dimensions
    x = width / 2.0
    y = depth / 2.0
    z0 = location[2] - height / 2.0
    z1 = location[2] + height / 2.0
    footprint = (
        (-x + chamfer, -y),
        (x - chamfer, -y),
        (x, -y + chamfer),
        (x, y - chamfer),
        (x - chamfer, y),
        (-x + chamfer, y),
        (-x, y - chamfer),
        (-x, -y + chamfer),
    )
    vertices = [(location[0] + px, location[1] + py, z) for z in (z0, z1) for px, py in footprint]
    faces: list[tuple[int, ...]] = [tuple(range(7, -1, -1)), tuple(range(8, 16))]
    for index in range(8):
        next_index = (index + 1) % 8
        faces.append((index, next_index, 8 + next_index, 8 + index))
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(mat)
    obj = attach(bpy.data.objects.new(name, mesh))
    bpy.context.collection.objects.link(obj)
    return obj


def torus(
    name: str,
    location: tuple[float, float, float],
    major_radius: float,
    minor_radius: float,
    mat: bpy.types.Material,
    *,
    rotation: tuple[float, float, float] = (0.0, 0.0, 0.0),
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major_radius,
        minor_radius=minor_radius,
        major_segments=32,
        minor_segments=8,
        location=location,
        rotation=rotation,
    )
    obj = attach(bpy.context.object)
    obj.name = name
    obj.data.materials.append(mat)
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


# ---------------------------------------------------------------------------
# Rialto Towers


def build_rialto_tower(
    name: str,
    *,
    height: float,
    floors: int,
    width: float,
    depth: float,
    parent: bpy.types.Object | None = None,
) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    glass = material("Rialto_Deep_Blue_Glass", COLORS["glass_blue"], roughness=0.17, metallic=0.08)
    glass_light = material("Rialto_Reflective_Glass", COLORS["glass_blue_light"], roughness=0.14, metallic=0.12)
    concrete = material("Rialto_Concrete", COLORS["concrete_light"], roughness=0.80, texture_scale=7.0, bump_strength=0.12)
    steel = material("Rialto_Mullion_Steel", COLORS["steel"], roughness=0.30, metallic=0.72)

    chamfered_prism("Rialto_Curtain_Wall_Core", (0.0, 0.0, height / 2.0), (width, depth, height), 5.0, glass)
    # Repeated floor bands, corner piers and vertical glazing bays supply scale.
    floor_height = height / floors
    for floor in range(0, floors + 1, 3):
        z = min(height - 0.3, floor * floor_height + 0.25)
        chamfered_prism(f"Rialto_Floor_Band_{floor:02d}", (0.0, 0.0, z), (width + 0.35, depth + 0.35, 0.34), 5.0, concrete)
    for x in (-width / 2.0 + 0.8, width / 2.0 - 0.8):
        for y in (-depth / 2.0 + 5.2, depth / 2.0 - 5.2):
            cube(f"Rialto_Corner_Mullion_{x:+.0f}_{y:+.0f}", (x, y, height / 2.0), (0.65, 0.65, height), steel)
    for index, x in enumerate((-width * 0.25, 0.0, width * 0.25), start=1):
        cube(f"Rialto_Front_Glass_Bay_{index}", (x, -depth / 2.0 - 0.16, height / 2.0), (width * 0.16, 0.28, height - 2.0), glass_light)
    # Stepped mechanical crown preserves the unmistakable upper silhouette.
    chamfered_prism("Rialto_Upper_Setback", (0.0, 0.0, height - 10.0), (width * 0.78, depth * 0.82, 20.0), 4.0, glass_light)
    cube("Rialto_Roof_Plant", (0.0, 0.0, height + 2.2), (width * 0.48, depth * 0.48, 4.4), steel, bevel=0.45)
    for x in (-width * 0.16, width * 0.16):
        rod_between(f"Rialto_Roof_Antenna_{x:+.0f}", (x, 0.0, height + 4.4), (x, 0.0, height + 13.0), 0.13, steel)
    set_parent(previous)
    return root


def build_rialto_podium(name: str = "Rialto_Podium_Module", *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    concrete = material("Rialto_Podium_Stone", COLORS["concrete_light"], roughness=0.82, texture_scale=6.0, bump_strength=0.16)
    glass = material("Rialto_Podium_Glass", COLORS["glass_blue_light"], roughness=0.17)
    steel = material("Rialto_Podium_Steel", COLORS["steel"], roughness=0.28, metallic=0.70)
    cube("Rialto_Main_Podium", (0.0, 0.0, 8.0), (82.0, 58.0, 16.0), concrete, bevel=0.8)
    for y in (-29.2, 29.2):
        for x in (-30.0, -18.0, -6.0, 6.0, 18.0, 30.0):
            cube(f"Rialto_Podium_Glass_{x:+.0f}_{y:+.0f}", (x, y, 8.2), (8.5, 0.35, 9.5), glass, bevel=0.15)
    # Illuminated grid-shell entry canopy represented as a real lattice.
    for x in range(-24, 25, 6):
        rod_between(f"Rialto_Grid_Canopy_X_{x:+03d}", (x, -37.0, 8.0), (x, -24.0, 13.0), 0.16, steel)
    for index, y in enumerate((-36.0, -32.0, -28.0, -24.0), start=1):
        rod_between(f"Rialto_Grid_Canopy_Y_{index}", (-25.0, y, 8.5 + index), (25.0, y, 8.5 + index), 0.16, steel)
    set_parent(previous)
    return root


def build_rialto_assembly() -> bpy.types.Object:
    root = make_root("Rialto_Towers_Assembly")
    build_rialto_podium(parent=root)
    south = build_rialto_tower(
        "Rialto_South_Tower_251m_Module",
        height=RIALTO_SOUTH_HEIGHT,
        floors=RIALTO_SOUTH_FLOORS,
        width=42.0,
        depth=34.0,
        parent=root,
    )
    south.location = (13.0, 4.0, 16.0)
    north = build_rialto_tower(
        "Rialto_North_Tower_43_Floor_Module",
        height=185.0,
        floors=RIALTO_NORTH_FLOORS,
        width=38.0,
        depth=32.0,
        parent=root,
    )
    north.location = (-24.0, 6.0, 16.0)
    previous = set_parent(root)
    white = material("Rialto_Identity_White", COLORS["white"], roughness=0.55)
    text_label("Rialto_Podium_Identity", "RIALTO", (0.0, -29.7, 11.0), 3.0, white)
    set_parent(previous)
    return root


# ---------------------------------------------------------------------------
# Former BHP House, Bourke and William Streets


def build_bhp_house_tower(name: str = "Former_BHP_House_Tower_Module", *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    black_glass = material("BHP_Black_Glass", COLORS["glass_black"], roughness=0.16, metallic=0.08)
    green_glass = material("BHP_Top_Plant_Glass", COLORS["glass_green"], roughness=0.18)
    steel = material("BHP_Expressed_Black_Steel", COLORS["black_steel"], roughness=0.32, metallic=0.72)
    concrete = material("BHP_Core_Concrete", COLORS["concrete"], roughness=0.86, texture_scale=8.0, bump_strength=0.12)
    white = material("BHP_Identity_White", COLORS["white"], roughness=0.55)
    height = 152.0
    width = 38.0
    depth = 38.0
    cube("BHP_Black_Glass_Curtain_Wall", (0.0, 0.0, height / 2.0), (width, depth, height), black_glass, bevel=0.35)
    cube("BHP_Green_Glass_Plant_Levels", (0.0, 0.0, height - 5.0), (width + 0.1, depth + 0.1, 10.0), green_glass, bevel=0.30)
    for floor in range(0, BHP_HOUSE_FLOORS + 1, 2):
        z = min(height - 0.4, floor * height / BHP_HOUSE_FLOORS)
        cube(f"BHP_Floor_Edge_{floor:02d}", (0.0, -depth / 2.0 - 0.18, z), (width, 0.34, 0.24), steel)
        cube(f"BHP_Floor_Edge_Rear_{floor:02d}", (0.0, depth / 2.0 + 0.18, z), (width, 0.34, 0.24), steel)
    # Piers become visibly thinner toward the top.
    for corner_x in (-1, 1):
        for corner_y in (-1, 1):
            for section in range(5):
                bottom = section * height / 5.0
                top = (section + 1) * height / 5.0
                thickness = 1.85 - section * 0.20
                cube(
                    f"BHP_Tapered_Pier_{corner_x}_{corner_y}_{section + 1}",
                    (corner_x * (width / 2.0 + 0.45), corner_y * (depth / 2.0 + 0.45), (bottom + top) / 2.0),
                    (thickness, thickness, top - bottom + 0.2),
                    steel,
                )
    # Five giant X-brace bays on every face are the building's defining feature.
    face_offset = width / 2.0 + 0.68
    for bay in range(5):
        z0 = bay * height / 5.0 + 1.0
        z1 = (bay + 1) * height / 5.0 - 1.0
        for y in (-face_offset, face_offset):
            rod_between(f"BHP_X_Front_A_{bay}_{y:+.0f}", (-width / 2.0, y, z0), (width / 2.0, y, z1), 0.43, steel)
            rod_between(f"BHP_X_Front_B_{bay}_{y:+.0f}", (width / 2.0, y, z0), (-width / 2.0, y, z1), 0.43, steel)
        for x in (-face_offset, face_offset):
            rod_between(f"BHP_X_Side_A_{bay}_{x:+.0f}", (x, -depth / 2.0, z0), (x, depth / 2.0, z1), 0.43, steel)
            rod_between(f"BHP_X_Side_B_{bay}_{x:+.0f}", (x, depth / 2.0, z0), (x, -depth / 2.0, z1), 0.43, steel)
    cube("BHP_Roof_Plant", (0.0, 0.0, height + 2.5), (19.0, 19.0, 5.0), concrete, bevel=0.35)
    text_label("BHP_Historic_Roof_Identity", "BHP", (0.0, -19.9, 145.0), 4.5, white)
    set_parent(previous)
    return root


def build_bhp_plaza(name: str = "Former_BHP_House_Plaza_Module", *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    stone = material("BHP_Plaza_Stone", COLORS["stone"], roughness=0.91, texture_scale=8.0, bump_strength=0.16)
    concrete = material("BHP_Podium_Concrete", COLORS["concrete_light"], roughness=0.84, texture_scale=7.0, bump_strength=0.14)
    glass = material("BHP_Lobby_Glass", COLORS["glass_black"], roughness=0.18)
    cube("BHP_Raised_Plaza", (0.0, 0.0, 0.55), (78.0, 72.0, 1.1), stone, bevel=0.35)
    cube("BHP_Recessed_Lobby", (0.0, 0.0, 7.0), (50.0, 46.0, 14.0), glass, bevel=0.55)
    for x in (-25.0, 25.0):
        for y in (-23.0, 23.0):
            cube(f"BHP_Podium_Pier_{x:+.0f}_{y:+.0f}", (x, y, 7.0), (2.1, 2.1, 14.0), concrete, bevel=0.12)
    for index, x in enumerate((-29.0, -15.0, 0.0, 15.0, 29.0), start=1):
        cube(f"BHP_Plaza_Step_{index}", (x, -33.0, 0.9 + index * 0.16), (12.0, 7.0, 0.32), stone)
    set_parent(previous)
    return root


def build_bhp_assembly() -> bpy.types.Object:
    root = make_root("Former_BHP_House_Bourke_Street_Assembly")
    build_bhp_plaza(parent=root)
    tower = build_bhp_house_tower(parent=root)
    tower.location.z = 14.0
    return root


# ---------------------------------------------------------------------------
# Port Melbourne docks


def build_container(
    name: str,
    location: tuple[float, float, float],
    mat: bpy.types.Material,
    *,
    parent: bpy.types.Object,
) -> bpy.types.Object:
    root = make_root(name, parent=parent, location=location)
    previous = set_parent(root)
    dark = material("Container_Door_Steel", COLORS["steel"], roughness=0.52, metallic=0.45)
    cube("Container_Box", (0.0, 0.0, 1.3), (12.2, 2.45, 2.6), mat, bevel=0.10)
    for x in (-5.4, -4.5, -3.6, -2.7, -1.8, -0.9, 0.0, 0.9, 1.8, 2.7, 3.6, 4.5, 5.4):
        cube(f"Container_Corrugation_{x:+.1f}", (x, -1.26, 1.3), (0.11, 0.08, 2.25), dark)
    for x in (-2.0, 0.0, 2.0):
        cube(f"Container_Door_Rib_{x:+.0f}", (6.16, x * 0.45, 1.3), (0.08, 0.10, 2.25), dark)
    set_parent(previous)
    return root


def build_container_stack(name: str = "Port_Melbourne_Container_Stack_Module", *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    mats = [
        material("Container_Red", COLORS["container_red"], roughness=0.62, metallic=0.22),
        material("Container_Blue", COLORS["container_blue"], roughness=0.62, metallic=0.22),
        material("Container_Green", COLORS["container_green"], roughness=0.62, metallic=0.22),
        material("Container_Yellow", COLORS["container_yellow"], roughness=0.62, metallic=0.22),
    ]
    for row in range(3):
        for tier in range(3 - (row % 2)):
            for col in range(2):
                build_container(
                    f"Container_R{row + 1}_T{tier + 1}_C{col + 1}",
                    (col * 12.7 - 6.35, row * 2.85 - 2.85, tier * 2.72),
                    mats[(row + tier + col) % len(mats)],
                    parent=root,
                )
    return root


def build_container_crane(name: str = "Port_Melbourne_Container_Crane_Module", *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    red = material("Quay_Crane_Red", COLORS["crane"], roughness=0.48, metallic=0.48)
    white = material("Quay_Crane_White", COLORS["crane_white"], roughness=0.50, metallic=0.42)
    dark = material("Quay_Crane_Machinery", COLORS["steel"], roughness=0.40, metallic=0.62)
    glass = material("Quay_Crane_Cab_Glass", COLORS["glass_blue"], roughness=0.17)
    # Portal legs and upper frame.
    for x in (-9.0, 9.0):
        rod_between(f"Crane_Leg_Front_{x:+.0f}", (x, -3.5, 0.0), (x * 0.62, -2.0, 34.0), 0.70, red)
        rod_between(f"Crane_Leg_Rear_{x:+.0f}", (x, 5.5, 0.0), (x * 0.62, 3.0, 34.0), 0.70, red)
    cube("Crane_Gantry_Beam", (0.0, 0.5, 34.0), (18.0, 6.5, 2.0), white, bevel=0.18)
    # Waterside boom, landward backreach and diagonal stays.
    rod_between("Crane_Waterside_Boom_Left", (-5.0, -1.2, 36.0), (-5.0, -38.0, 39.0), 0.42, red)
    rod_between("Crane_Waterside_Boom_Right", (5.0, -1.2, 36.0), (5.0, -38.0, 39.0), 0.42, red)
    rod_between("Crane_Boom_Crossbar", (-5.0, -38.0, 39.0), (5.0, -38.0, 39.0), 0.38, red)
    rod_between("Crane_Backreach_Left", (-5.0, 3.0, 36.0), (-5.0, 22.0, 34.0), 0.42, white)
    rod_between("Crane_Backreach_Right", (5.0, 3.0, 36.0), (5.0, 22.0, 34.0), 0.42, white)
    rod_between("Crane_Mast", (0.0, 1.0, 35.0), (0.0, 4.0, 58.0), 0.55, white)
    for x in (-5.0, 5.0):
        rod_between(f"Crane_Stay_Water_{x:+.0f}", (0.0, 4.0, 58.0), (x, -37.0, 39.0), 0.22, dark)
        rod_between(f"Crane_Stay_Land_{x:+.0f}", (0.0, 4.0, 58.0), (x, 21.0, 34.0), 0.22, dark)
    cube("Crane_Trolley", (0.0, -17.0, 36.8), (5.8, 4.0, 2.2), dark, bevel=0.22)
    cube("Crane_Operator_Cab", (4.1, -13.0, 32.5), (3.2, 3.8, 4.2), glass, bevel=0.28)
    for x in (-2.4, 2.4):
        rod_between(f"Crane_Hoist_Cable_{x:+.0f}", (x, -17.0, 35.8), (x, -17.0, 12.0), 0.045, dark)
    cube("Crane_Container_Spreader", (0.0, -17.0, 11.7), (12.2, 2.6, 0.55), red, bevel=0.10)
    set_parent(previous)
    return root


def build_port_quay(name: str = "Port_Melbourne_Quay_Module", *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    water = material("Port_Phillip_Water", COLORS["water"], roughness=0.24, metallic=0.05, texture_scale=1.1, bump_strength=0.18)
    concrete = material("Port_Quay_Concrete", COLORS["quay"], roughness=0.91, texture_scale=7.0, bump_strength=0.20)
    rail = material("Port_Crane_Rail", COLORS["steel"], roughness=0.38, metallic=0.72)
    yellow = material("Port_Safety_Yellow", COLORS["container_yellow"], roughness=0.58)
    cube("Dock_Water_Basin", (0.0, -48.0, -0.7), (240.0, 96.0, 1.4), water)
    cube("Concrete_Quay_Apron", (0.0, 33.0, 0.0), (240.0, 66.0, 2.0), concrete, bevel=0.22)
    cube("Quay_Wall", (0.0, -0.5, -1.2), (240.0, 3.0, 5.0), concrete)
    for y in (5.0, 15.0):
        cube(f"Quay_Crane_Rail_{y:+.0f}", (0.0, y, 1.15), (235.0, 0.30, 0.22), rail)
    for x in range(-110, 111, 20):
        cylinder(f"Quay_Bollard_{x:+04d}", (float(x), -2.0, 1.7), 0.48, 1.4, yellow, vertices=12)
    set_parent(previous)
    return root


def build_port_warehouse(name: str = "Port_Melbourne_Warehouse_Module", *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    steel = material("Port_Warehouse_Steel", COLORS["crane_white"], roughness=0.63, metallic=0.38)
    dark = material("Port_Warehouse_Doors", COLORS["steel"], roughness=0.48, metallic=0.40)
    cube("Warehouse_Hall", (0.0, 0.0, 8.0), (78.0, 30.0, 16.0), steel, bevel=0.45)
    for x in (-30.0, -18.0, -6.0, 6.0, 18.0, 30.0):
        cube(f"Warehouse_Roller_Door_{x:+.0f}", (x, -15.2, 5.0), (8.5, 0.35, 8.5), dark, bevel=0.12)
    for x in range(-36, 37, 8):
        rod_between(f"Warehouse_Roof_Rib_{x:+03d}", (float(x), -15.0, 16.0), (float(x), 0.0, 21.0), 0.15, dark)
        rod_between(f"Warehouse_Roof_Rib_Rear_{x:+03d}", (float(x), 0.0, 21.0), (float(x), 15.0, 16.0), 0.15, dark)
    set_parent(previous)
    return root


def build_port_ship(name: str = "Port_Melbourne_Container_Ship_Module", *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    hull = material("Container_Ship_Hull", COLORS["black_steel"], roughness=0.52, metallic=0.36)
    red = material("Container_Ship_Antifoul", COLORS["container_red"], roughness=0.66)
    white = material("Container_Ship_Superstructure", COLORS["white"], roughness=0.64)
    chamfered_prism("Ship_Lower_Hull", (0.0, 0.0, 1.5), (118.0, 20.0, 9.0), 6.0, red)
    chamfered_prism("Ship_Upper_Hull", (0.0, 0.0, 7.0), (112.0, 19.0, 8.0), 5.0, hull)
    cube("Ship_Bridge", (40.0, 0.0, 16.0), (20.0, 17.0, 12.0), white, bevel=0.55)
    dark_glass = material("Ship_Bridge_Glass", COLORS["glass_blue"], roughness=0.18)
    cube("Ship_Bridge_Windows", (30.0, -8.7, 17.5), (8.0, 0.28, 3.0), dark_glass)
    mats = [
        material("Ship_Container_Red", COLORS["container_red"], roughness=0.62),
        material("Ship_Container_Blue", COLORS["container_blue"], roughness=0.62),
        material("Ship_Container_Green", COLORS["container_green"], roughness=0.62),
    ]
    for row, x in enumerate((-38.0, -25.0, -12.0, 1.0, 14.0)):
        for tier in range(3):
            cube(
                f"Ship_Container_{row + 1}_{tier + 1}",
                (x, 0.0, 12.0 + tier * 2.7),
                (12.0, 8.0, 2.55),
                mats[(row + tier) % len(mats)],
                bevel=0.08,
            )
    set_parent(previous)
    return root


def build_port_assembly() -> bpy.types.Object:
    root = make_root("Port_Melbourne_Docks_Assembly")
    build_port_quay(parent=root)
    for index, x in enumerate((-72.0, 0.0, 72.0), start=1):
        crane = build_container_crane(f"Port_Melbourne_Quay_Crane_{index}", parent=root)
        crane.location = (x, 8.0, 1.0)
    for index, location in enumerate(((-72.0, 42.0, 1.0), (-25.0, 46.0, 1.0), (28.0, 44.0, 1.0), (77.0, 46.0, 1.0)), start=1):
        stack = build_container_stack(f"Port_Container_Stack_{index}", parent=root)
        stack.location = location
    warehouse = build_port_warehouse(parent=root)
    warehouse.location = (0.0, 73.0, 1.0)
    ship = build_port_ship(parent=root)
    ship.location = (0.0, -53.0, 0.0)
    return root


# ---------------------------------------------------------------------------
# Carlton Gardens and Royal Exhibition Building


def build_exhibition_building(
    name: str = "Royal_Exhibition_Building_Module",
    *,
    parent: bpy.types.Object | None = None,
) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    cream = material("REB_Cream_Masonry", COLORS["cream"], roughness=0.88, texture_scale=7.0, bump_strength=0.20)
    cream_light = material("REB_Masonry_Highlight", COLORS["cream_light"], roughness=0.84, texture_scale=7.0, bump_strength=0.15)
    brick = material("REB_Red_Brick", COLORS["brick"], roughness=0.88, texture_scale=8.0, bump_strength=0.20)
    glass = material("REB_Window_Glass", COLORS["glass_blue"], roughness=0.20)
    roof = material("REB_Slate_Roof", COLORS["roof"], roughness=0.63, texture_scale=8.0, bump_strength=0.10)
    dome = material("REB_Dome_Verdigris", COLORS["dome"], roughness=0.48, metallic=0.30, texture_scale=5.0, bump_strength=0.08)
    dark = material("REB_Window_Frame", COLORS["steel"], roughness=0.45, metallic=0.40)
    cube("REB_Long_Exhibition_Nave", (0.0, 0.0, 11.0), (116.0, 34.0, 22.0), cream, bevel=0.45)
    cube("REB_Central_Transept", (0.0, 0.0, 13.0), (48.0, 62.0, 26.0), cream_light, bevel=0.55)
    cube("REB_Nave_Roof", (0.0, 0.0, 24.0), (116.0, 35.0, 4.0), roof, bevel=1.4, rotation=(0.0, math.radians(7.0), 0.0))
    cube("REB_Transept_Roof", (0.0, 0.0, 28.0), (49.0, 63.0, 4.0), roof, bevel=1.4, rotation=(math.radians(7.0), 0.0, 0.0))
    # Rhythmic masonry bays, recessed windows and pilasters on both long fronts.
    for side_y in (-17.25, 17.25):
        for bay, x in enumerate(range(-52, 53, 8), start=1):
            cube(f"REB_Pilaster_{side_y:+.0f}_{bay:02d}", (float(x), side_y, 11.5), (0.72, 0.8, 23.0), cream_light, bevel=0.08)
            cube(f"REB_Window_Lower_{side_y:+.0f}_{bay:02d}", (float(x + 3), side_y + math.copysign(0.45, side_y), 7.0), (4.2, 0.32, 6.4), glass, bevel=0.28)
            cylinder(
                f"REB_Arched_Window_Head_{side_y:+.0f}_{bay:02d}",
                (float(x + 3), side_y + math.copysign(0.47, side_y), 10.2),
                2.1,
                0.30,
                glass,
                vertices=18,
                rotation=(math.pi / 2.0, 0.0, 0.0),
            )
        cube(f"REB_Cornice_{side_y:+.0f}", (0.0, side_y + math.copysign(0.35, side_y), 20.0), (118.0, 1.1, 1.1), brick, bevel=0.10)
    # Central triumphal entrance.
    for index, x in enumerate((-5.0, 0.0, 5.0), start=1):
        cube(f"REB_Main_Entrance_Door_{index}", (x, -31.3, 6.2), (3.6, 0.55, 9.8), dark, bevel=0.65)
        cylinder(
            f"REB_Main_Entrance_Arch_{index}",
            (x, -31.35, 11.1),
            1.8,
            0.50,
            dark,
            vertices=18,
            rotation=(math.pi / 2.0, 0.0, 0.0),
        )
    for x in (-9.0, 9.0):
        cube(f"REB_Entrance_Pier_{x:+.0f}", (x, -31.0, 12.5), (2.2, 2.0, 25.0), cream_light, bevel=0.18)
    cube("REB_Entrance_Pediment", (0.0, -31.0, 25.2), (25.0, 2.0, 2.2), cream_light, bevel=0.28)
    # Dome, lantern and ribs.
    cylinder("REB_Dome_Drum", (0.0, 0.0, 32.0), 15.0, 8.0, cream_light, vertices=32)
    for angle in range(0, 360, 30):
        theta = math.radians(angle)
        cube(
            f"REB_Drum_Window_{angle:03d}",
            (15.05 * math.cos(theta), 15.05 * math.sin(theta), 32.0),
            (3.0, 0.34, 3.8),
            glass,
            bevel=0.18,
            rotation=(0.0, 0.0, theta + math.pi / 2.0),
        )
    sphere("REB_Great_Dome", (0.0, 0.0, 40.0), (16.5, 16.5, 10.0), dome)
    for angle in range(0, 360, 30):
        theta = math.radians(angle)
        rod_between(
            f"REB_Dome_Rib_{angle:03d}",
            (15.0 * math.cos(theta), 15.0 * math.sin(theta), 37.0),
            (4.0 * math.cos(theta), 4.0 * math.sin(theta), 49.0),
            0.16,
            dark,
        )
    cylinder("REB_Dome_Lantern", (0.0, 0.0, 51.0), 4.2, 5.0, cream_light, vertices=16)
    cone("REB_Dome_Cupola", (0.0, 0.0, 55.3), 4.7, 0.45, 3.6, dome, vertices=16)
    rod_between("REB_Flagpole", (0.0, 0.0, 57.1), (0.0, 0.0, 65.0), 0.10, dark)
    set_parent(previous)
    return root


def build_hochgurtel_fountain(
    name: str = "Carlton_Hochgurtel_Fountain_Module",
    *,
    parent: bpy.types.Object | None = None,
) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    stone = material("Hochgurtel_Stone", COLORS["stone"], roughness=0.88, texture_scale=6.0, bump_strength=0.18)
    water = material("Fountain_Water", COLORS["water"], roughness=0.20)
    bronze = material("Fountain_Bronze", (0.18, 0.25, 0.16, 1.0), roughness=0.36, metallic=0.64)
    cylinder("Fountain_Lower_Basin", (0.0, 0.0, 0.55), 10.0, 1.1, stone, vertices=48)
    cylinder("Fountain_Water_Pool", (0.0, 0.0, 1.15), 8.9, 0.16, water, vertices=48)
    cylinder("Fountain_Central_Plinth", (0.0, 0.0, 3.0), 2.3, 4.2, stone, vertices=16)
    for angle in (0.0, 120.0, 240.0):
        theta = math.radians(angle)
        sphere("Fountain_Sculptural_Figure", (2.0 * math.cos(theta), 2.0 * math.sin(theta), 5.2), (0.85, 0.72, 1.7), bronze)
    cone("Fountain_Upper_Bowl", (0.0, 0.0, 7.1), 4.1, 2.4, 1.3, stone, vertices=32)
    cylinder("Fountain_Central_Column", (0.0, 0.0, 9.0), 0.65, 4.0, bronze, vertices=16)
    cone("Fountain_Crown", (0.0, 0.0, 11.3), 1.5, 0.12, 1.3, bronze, vertices=16)
    set_parent(previous)
    return root


def build_garden_tree(
    name: str,
    location: tuple[float, float, float],
    *,
    parent: bpy.types.Object,
    scale: float = 1.0,
) -> bpy.types.Object:
    root = make_root(name, parent=parent, location=location)
    previous = set_parent(root)
    trunk = material("Carlton_Tree_Trunk", COLORS["trunk"], roughness=0.94, texture_scale=4.0, bump_strength=0.20)
    leaf = material("Carlton_Mature_Foliage", COLORS["leaf"], roughness=0.91, texture_scale=2.2, bump_strength=0.14)
    leaf_light = material("Carlton_Foliage_Highlight", COLORS["leaf_light"], roughness=0.91, texture_scale=2.5, bump_strength=0.12)
    cylinder("Mature_Tree_Trunk", (0.0, 0.0, 4.2 * scale), 0.55 * scale, 8.4 * scale, trunk, vertices=10)
    for index, offset in enumerate(((-2.3, 0.2, 8.0), (2.0, 0.4, 8.5), (0.0, -2.0, 9.0), (0.4, 1.9, 10.0)), start=1):
        sphere(
            f"Mature_Tree_Canopy_{index}",
            tuple(value * scale for value in offset),
            (3.2 * scale, 2.7 * scale, 2.2 * scale),
            leaf_light if index == 4 else leaf,
        )
    set_parent(previous)
    return root


def build_carlton_landscape(
    name: str = "Carlton_Gardens_Landscape_Module",
    *,
    parent: bpy.types.Object | None = None,
) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    grass = material("Carlton_Garden_Grass", COLORS["grass"], roughness=0.94, texture_scale=1.7, bump_strength=0.16)
    grass_light = material("Carlton_Parterre_Planting", COLORS["grass_light"], roughness=0.92, texture_scale=2.0, bump_strength=0.14)
    path = material("Carlton_Gravel_Path", COLORS["path"], roughness=0.95, texture_scale=7.0, bump_strength=0.20)
    water = material("Carlton_Ornamental_Lake", COLORS["water"], roughness=0.20)
    stone = material("Carlton_Path_Edge", COLORS["stone"], roughness=0.88)
    cube("Carlton_Gardens_Grass_Pad", (0.0, 0.0, -0.55), (250.0, 200.0, 1.1), grass, bevel=1.0)
    cube("Carlton_Central_Avenue", (0.0, -38.0, 0.05), (14.0, 124.0, 0.18), path, bevel=0.35)
    cube("Carlton_Cross_Avenue", (0.0, -38.0, 0.06), (170.0, 9.0, 0.18), path, bevel=0.35)
    for angle in (-28.0, 28.0):
        curve_path(
            f"Carlton_Diagonal_Avenue_{angle:+.0f}",
            [(-88.0, -94.0, 0.14), (0.0, -38.0, 0.14), (88.0, -94.0, 0.14)] if angle > 0 else [(-88.0, 2.0, 0.14), (0.0, -38.0, 0.14), (88.0, 2.0, 0.14)],
            2.5,
            path,
        )
    for x in (-30.0, 30.0):
        cylinder(f"Carlton_Formal_Parterre_{x:+.0f}", (x, -50.0, 0.18), 15.0, 0.28, grass_light, vertices=32)
        torus(f"Carlton_Parterre_Edge_{x:+.0f}", (x, -50.0, 0.37), 15.0, 0.28, stone)
    # Ornamental lake and circular French fountain.
    sphere("Carlton_Ornamental_Lake", (73.0, 44.0, -0.2), (24.0, 12.0, 0.65), water)
    torus("Carlton_Lake_Stone_Edge", (73.0, 44.0, 0.05), 17.5, 0.35, stone)
    cylinder("Carlton_French_Fountain_Pool", (-74.0, 43.0, 0.25), 8.0, 0.5, stone, vertices=36)
    cylinder("Carlton_French_Fountain_Water", (-74.0, 43.0, 0.56), 7.2, 0.12, water, vertices=36)
    cylinder("Carlton_French_Fountain_Bronze", (-74.0, 43.0, 2.5), 0.7, 4.0, material("Carlton_Fountain_Bronze", (0.15, 0.24, 0.16, 1.0), roughness=0.38, metallic=0.62), vertices=16)
    set_parent(previous)
    tree_positions = [
        (-108, -78), (-92, -40), (-105, 5), (-96, 55), (-76, 82),
        (-44, -86), (-55, 22), (-43, 75), (44, -86), (55, 22),
        (43, 75), (76, 82), (96, 55), (105, 5), (92, -40), (108, -78),
        (-24, -88), (24, -88), (-22, 70), (22, 70),
    ]
    for index, (x, y) in enumerate(tree_positions, start=1):
        build_garden_tree(f"Carlton_Mature_Tree_{index:02d}", (float(x), float(y), 0.0), parent=root, scale=1.05 if index % 3 == 0 else 0.9)
    return root


def build_carlton_assembly() -> bpy.types.Object:
    root = make_root("Carlton_Gardens_Assembly")
    build_carlton_landscape(parent=root)
    reb = build_exhibition_building(parent=root)
    reb.location = (0.0, 45.0, 0.0)
    fountain = build_hochgurtel_fountain(parent=root)
    fountain.location = (0.0, -49.0, 0.0)
    return root


# ---------------------------------------------------------------------------
# Export and preview pipeline


def select_hierarchy(root: bpy.types.Object) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    root.select_set(True)
    for obj in root.children_recursive:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = root


def export_entity(root: bpy.types.Object, stem: str) -> None:
    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / f"{stem}.blend"))
    select_hierarchy(root)
    bpy.ops.export_scene.gltf(
        filepath=str(OUT / f"{stem}.glb"),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_cameras=False,
        export_lights=False,
    )
    print(f"exported modular entity: {stem}")


def look_at(obj: bpy.types.Object, target: tuple[float, float, float]) -> None:
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def setup_preview(
    filepath: Path,
    *,
    camera_location: tuple[float, float, float],
    target: tuple[float, float, float],
    ortho_scale: float,
    ground_size: tuple[float, float],
) -> None:
    previous = set_parent(None)
    ground = material("Preview_Ground", COLORS["studio"], roughness=0.96, texture_scale=3.0, bump_strength=0.08)
    cube("Preview_Ground", (0.0, 0.0, -2.4), (ground_size[0], ground_size[1], 3.0), ground, bevel=0.8)
    set_parent(previous)
    scene = bpy.context.scene
    world = scene.world or bpy.data.worlds.new("Studio_World")
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = COLORS["sky"]
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.70
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1500
    scene.render.resolution_y = 1000
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = str(filepath)
    scene.view_settings.look = "AgX - Medium High Contrast"
    bpy.ops.object.camera_add(location=camera_location)
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = ortho_scale
    look_at(camera, target)
    scene.camera = camera
    bpy.ops.object.light_add(type="AREA", location=(150.0, -190.0, 280.0))
    key = bpy.context.object
    key.data.energy = 5200
    key.data.size = 80.0
    look_at(key, target)
    bpy.ops.object.light_add(type="AREA", location=(-170.0, 100.0, 160.0))
    fill = bpy.context.object
    fill.data.energy = 2400
    fill.data.size = 90.0
    look_at(fill, target)
    bpy.ops.render.render(write_still=True)
    print(f"rendered {filepath}")


def export_standalone_modules() -> None:
    builders = [
        (
            "rialto-south-tower",
            lambda: build_rialto_tower(
                "Rialto_South_Tower_251m_Module",
                height=RIALTO_SOUTH_HEIGHT,
                floors=RIALTO_SOUTH_FLOORS,
                width=42.0,
                depth=34.0,
            ),
        ),
        (
            "rialto-north-tower",
            lambda: build_rialto_tower(
                "Rialto_North_Tower_43_Floor_Module",
                height=185.0,
                floors=RIALTO_NORTH_FLOORS,
                width=38.0,
                depth=32.0,
            ),
        ),
        ("rialto-podium", lambda: build_rialto_podium()),
        ("former-bhp-house-tower", lambda: build_bhp_house_tower()),
        ("former-bhp-house-plaza", lambda: build_bhp_plaza()),
        ("port-melbourne-container-crane", lambda: build_container_crane()),
        ("port-melbourne-container-stack", lambda: build_container_stack()),
        ("port-melbourne-quay", lambda: build_port_quay()),
        ("port-melbourne-warehouse", lambda: build_port_warehouse()),
        ("port-melbourne-container-ship", lambda: build_port_ship()),
        ("royal-exhibition-building", lambda: build_exhibition_building()),
        ("carlton-hochgurtel-fountain", lambda: build_hochgurtel_fountain()),
        ("carlton-gardens-landscape", lambda: build_carlton_landscape()),
    ]
    for stem, builder in builders:
        cleanup()
        root = builder()
        export_entity(root, stem)


def build_complete_assets() -> None:
    jobs = [
        (
            "rialto-towers",
            build_rialto_assembly,
            (260.0, -320.0, 215.0),
            (0.0, 0.0, 135.0),
            540.0,
            (130.0, 105.0),
        ),
        (
            "former-bhp-house-bourke-street",
            build_bhp_assembly,
            (210.0, -250.0, 150.0),
            (0.0, 0.0, 70.0),
            310.0,
            (110.0, 100.0),
        ),
        (
            "port-melbourne-docks",
            build_port_assembly,
            (270.0, -310.0, 180.0),
            (0.0, 5.0, 20.0),
            285.0,
            (275.0, 195.0),
        ),
        (
            "carlton-gardens",
            build_carlton_assembly,
            (275.0, -315.0, 220.0),
            (0.0, 0.0, 12.0),
            285.0,
            (285.0, 235.0),
        ),
    ]
    for stem, builder, camera, target, scale, ground in jobs:
        cleanup()
        root = builder()
        export_entity(root, stem)
        setup_preview(
            OUT / f"{stem}.png",
            camera_location=camera,
            target=target,
            ortho_scale=scale,
            ground_size=ground,
        )


def main() -> None:
    export_standalone_modules()
    build_complete_assets()


if __name__ == "__main__":
    main()
