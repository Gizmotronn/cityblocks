"""Build a modular, metre-scale Flinders Street Station landmark.

The model follows the station's defining heritage composition:
  - a 45-degree Swanston Street entrance beneath the copper-clad main dome
  - the long, one-room-deep Flinders Street administration building
  - the Elizabeth Street clock tower at the western end
  - repeated platforms and canopy modules behind the street wall

Major architectural systems are separate named roots and are also exported as
standalone Blender/GLB entities. Units are metres, +X runs west-to-east along
Flinders Street, the street facade faces -Y, and ground level is Z=0.

Run with:
  /Applications/Blender.app/Contents/MacOS/Blender \
    --background --factory-startup \
    --python scripts/blender/build_flinders_street_station.py
"""

from __future__ import annotations

import math
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "melbourne" / "entities"
OUT.mkdir(parents=True, exist_ok=True)

STATION_LENGTH = 190.0
STATION_DEPTH = 58.0
WING_BAY_WIDTH = 20.0
WING_DEPTH = 20.0
WING_HEIGHT = 20.0
ENTRANCE_DOME_HEIGHT = 41.0
CLOCK_TOWER_HEIGHT = 36.0
CANOPY_MODULE_LENGTH = 24.0

MATERIALS: dict[str, bpy.types.Material] = {}
ACTIVE_PARENT: bpy.types.Object | None = None


COLORS = {
    "studio": (0.48, 0.67, 0.78, 1.0),
    "ochre": (0.94, 0.61, 0.12, 1.0),
    "ochre_light": (1.00, 0.77, 0.26, 1.0),
    "ochre_shadow": (0.66, 0.36, 0.065, 1.0),
    "cream": (0.96, 0.82, 0.50, 1.0),
    "terracotta": (0.47, 0.13, 0.055, 1.0),
    "verdigris": (0.12, 0.43, 0.32, 1.0),
    "verdigris_light": (0.23, 0.58, 0.43, 1.0),
    "verdigris_dark": (0.055, 0.24, 0.18, 1.0),
    "glass": (0.025, 0.07, 0.085, 1.0),
    "glass_warm": (0.16, 0.13, 0.085, 1.0),
    "clock_face": (0.93, 0.88, 0.70, 1.0),
    "clock_hand": (0.035, 0.027, 0.018, 1.0),
    "stone": (0.73, 0.60, 0.36, 1.0),
    "steel": (0.21, 0.24, 0.23, 1.0),
    "platform": (0.43, 0.43, 0.40, 1.0),
    "platform_edge": (0.85, 0.76, 0.42, 1.0),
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
    roughness: float = 0.62,
    metallic: float = 0.0,
    emission: tuple[float, float, float, float] | None = None,
    emission_strength: float = 0.0,
) -> bpy.types.Material:
    if name in MATERIALS:
        return MATERIALS[name]
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = color
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = color
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    if emission is not None:
        shader.inputs["Emission Color"].default_value = emission
        shader.inputs["Emission Strength"].default_value = emission_strength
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
    root.empty_display_size = 1.2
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
    bevel_segments: int = 3,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cube_add(location=location)
    obj = attach(bpy.context.object)
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    if bevel:
        edge = obj.modifiers.new("masonry edge radius", "BEVEL")
        edge.width = bevel
        edge.segments = bevel_segments
    return obj


def cylinder(
    name: str,
    location: tuple[float, float, float],
    radius: float,
    depth: float,
    mat: bpy.types.Material,
    *,
    vertices: int = 32,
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
    edge = obj.modifiers.new("formed edge", "BEVEL")
    edge.width = min(radius * 0.05, 0.10)
    edge.segments = 2
    return obj


def sphere(
    name: str,
    location: tuple[float, float, float],
    scale: tuple[float, float, float],
    mat: bpy.types.Material,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=14, location=location)
    obj = attach(bpy.context.object)
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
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
    vertices: int = 32,
    rotation_z: float = 0.0,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_cone_add(
        vertices=vertices,
        radius1=radius1,
        radius2=radius2,
        depth=depth,
        location=location,
        rotation=(0.0, 0.0, rotation_z),
    )
    obj = attach(bpy.context.object)
    obj.name = name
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
    obj = cylinder(name, tuple((start_v + end_v) * 0.5), radius, delta.length, mat, vertices=12)
    obj.rotation_euler = delta.to_track_quat("Z", "Y").to_euler()
    return obj


def mesh_object(
    name: str,
    vertices: list[tuple[float, float, float]],
    faces: list[tuple[int, ...]],
    mat: bpy.types.Material,
    *,
    bevel: float = 0.0,
) -> bpy.types.Object:
    mesh = bpy.data.meshes.new(name + "_Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    mesh.materials.append(mat)
    obj = attach(bpy.data.objects.new(name, mesh))
    bpy.context.collection.objects.link(obj)
    if bevel:
        edge = obj.modifiers.new("carved edge", "BEVEL")
        edge.width = bevel
        edge.segments = 3
    return obj


def curve_path(
    name: str,
    points: list[tuple[float, float, float]],
    bevel_depth: float,
    mat: bpy.types.Material,
    *,
    cyclic: bool = False,
) -> bpy.types.Object:
    curve_data = bpy.data.curves.new(name + "_Curve", type="CURVE")
    curve_data.dimensions = "3D"
    curve_data.resolution_u = 2
    curve_data.bevel_depth = bevel_depth
    curve_data.bevel_resolution = 3
    spline = curve_data.splines.new("POLY")
    spline.points.add(len(points) - 1)
    for index, point in enumerate(points):
        spline.points[index].co = (*point, 1.0)
    spline.use_cyclic_u = cyclic
    obj = attach(bpy.data.objects.new(name, curve_data))
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    return obj


def text_label(
    name: str,
    text: str,
    location: tuple[float, float, float],
    size: float,
    mat: bpy.types.Material,
    *,
    extrude: float = 0.04,
) -> bpy.types.Object:
    bpy.ops.object.text_add(location=location, rotation=(math.pi / 2, 0.0, 0.0))
    obj = attach(bpy.context.object)
    obj.name = name
    obj.data.body = text
    obj.data.align_x = "CENTER"
    obj.data.align_y = "CENTER"
    obj.data.size = size
    obj.data.extrude = extrude
    obj.data.bevel_depth = extrude * 0.18
    obj.data.materials.append(mat)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target="MESH")
    return obj


def semicircle_face(
    name: str,
    centre_x: float,
    y: float,
    centre_z: float,
    radius: float,
    mat: bpy.types.Material,
    *,
    segments: int = 24,
) -> bpy.types.Object:
    vertices = [(centre_x, y, centre_z)]
    for index in range(segments + 1):
        angle = math.pi * index / segments
        vertices.append(
            (
                centre_x + math.cos(angle) * radius,
                y,
                centre_z + math.sin(angle) * radius,
            )
        )
    faces = [tuple(range(len(vertices)))]
    return mesh_object(name, vertices, faces, mat)


def arch_frame(
    name: str,
    centre_x: float,
    y: float,
    spring_z: float,
    radius: float,
    column_bottom: float,
    mat: bpy.types.Material,
    *,
    thickness: float,
) -> None:
    points = []
    for index in range(25):
        angle = math.pi * index / 24
        points.append(
            (
                centre_x + math.cos(angle) * radius,
                y,
                spring_z + math.sin(angle) * radius,
            )
        )
    curve_path(name + "_Arch", points, thickness, mat)
    rod_between(
        name + "_Left_Jamb",
        (centre_x - radius, y, column_bottom),
        (centre_x - radius, y, spring_z),
        thickness,
        mat,
    )
    rod_between(
        name + "_Right_Jamb",
        (centre_x + radius, y, column_bottom),
        (centre_x + radius, y, spring_z),
        thickness,
        mat,
    )


def add_clock(
    name: str,
    x: float,
    y: float,
    z: float,
    radius: float,
    *,
    hour_angle: float,
    minute_angle: float,
) -> bpy.types.Object:
    root = make_root(name, parent=ACTIVE_PARENT)
    previous = set_parent(root)
    bezel = material("Clock_Bronze_Bezel", COLORS["terracotta"], roughness=0.38, metallic=0.40)
    face = material("Clock_Cream_Face", COLORS["clock_face"], roughness=0.58)
    hand = material("Clock_Black_Hands", COLORS["clock_hand"], roughness=0.44)
    cylinder(name + "_Bezel", (x, y, z), radius, 0.22, bezel, rotation=(math.pi / 2, 0.0, 0.0))
    cylinder(name + "_Face", (x, y - 0.13, z), radius * 0.88, 0.035, face, rotation=(math.pi / 2, 0.0, 0.0))
    for index in range(12):
        angle = index * math.tau / 12
        tick_x = x + math.sin(angle) * radius * 0.69
        tick_z = z + math.cos(angle) * radius * 0.69
        cube(
            f"{name}_Tick_{index + 1}",
            (tick_x, y - 0.18, tick_z),
            (radius * 0.07, 0.03, radius * (0.16 if index % 3 == 0 else 0.10)),
            hand,
            bevel=0.015,
        )
    centre = (x, y - 0.21, z)
    hour_end = (
        x + math.sin(hour_angle) * radius * 0.43,
        y - 0.21,
        z + math.cos(hour_angle) * radius * 0.43,
    )
    minute_end = (
        x + math.sin(minute_angle) * radius * 0.64,
        y - 0.21,
        z + math.cos(minute_angle) * radius * 0.64,
    )
    rod_between(name + "_Hour_Hand", centre, hour_end, radius * 0.055, hand)
    rod_between(name + "_Minute_Hand", centre, minute_end, radius * 0.035, hand)
    sphere(name + "_Pin", centre, (radius * 0.09, 0.035, radius * 0.09), hand)
    set_parent(previous)
    return root


def add_rustication(name: str, width: float, front_y: float, z_max: float) -> None:
    shadow = material("Rustication_Shadow", COLORS["ochre_shadow"], roughness=0.82)
    course = 0.72
    z = 0.65
    index = 1
    while z < z_max:
        cube(
            f"{name}_Horizontal_Course_{index}",
            (0.0, front_y - 0.025, z),
            (width - 0.30, 0.055, 0.055),
            shadow,
            bevel=0.008,
        )
        z += course
        index += 1


def add_pilaster(name: str, x: float, front_y: float, height: float, *, grand: bool = False) -> None:
    stone = material("Pilaster_Stone", COLORS["cream"], roughness=0.70)
    ochre = material("Pilaster_Ochre", COLORS["ochre_light"], roughness=0.73)
    width = 1.25 if grand else 0.82
    depth = 0.62 if grand else 0.42
    cube(name + "_Shaft", (x, front_y - depth / 2, height / 2), (width, depth, height), ochre, bevel=0.055)
    cube(name + "_Base", (x, front_y - depth / 2 - 0.03, 0.75), (width * 1.34, depth + 0.16, 1.50), stone, bevel=0.045)
    cube(name + "_Capital", (x, front_y - depth / 2 - 0.03, height - 0.45), (width * 1.42, depth + 0.18, 0.90), stone, bevel=0.055)


def add_window(
    name: str,
    x: float,
    front_y: float,
    z: float,
    width: float,
    height: float,
    *,
    arched: bool,
    balcony: bool = False,
) -> None:
    glass = material("Window_Glass", COLORS["glass"], roughness=0.15, metallic=0.16)
    frame = material("Window_Cream_Frame", COLORS["cream"], roughness=0.68)
    dark = material("Window_Recess", (0.018, 0.026, 0.026, 1.0), roughness=0.8)
    y = front_y - 0.075
    rectangular_height = height - (width / 2 if arched else 0.0)
    cube(name + "_Recess", (x, y + 0.025, z), (width + 0.28, 0.14, height + 0.28), dark, bevel=0.06)
    cube(name + "_Glass", (x, y - 0.045, z - (width / 4 if arched else 0.0)), (width, 0.055, rectangular_height), glass, bevel=0.04)
    if arched:
        semicircle_face(name + "_Arched_Glass", x, y - 0.075, z + rectangular_height / 2 - width / 4, width / 2, glass)
        arch_frame(
            name + "_Frame",
            x,
            y - 0.10,
            z + rectangular_height / 2 - width / 4,
            width / 2 + 0.10,
            z - height / 2,
            frame,
            thickness=0.10,
        )
    else:
        cube(name + "_Frame_Top", (x, y - 0.09, z + height / 2), (width + 0.24, 0.13, 0.16), frame, bevel=0.025)
        cube(name + "_Frame_Bottom", (x, y - 0.09, z - height / 2), (width + 0.24, 0.13, 0.16), frame, bevel=0.025)
        for side in (-1, 1):
            cube(
                f"{name}_Frame_Side_{side:+d}",
                (x + side * (width / 2 + 0.08), y - 0.09, z),
                (0.16, 0.13, height),
                frame,
                bevel=0.025,
            )
    cube(name + "_Mullion_V", (x, y - 0.13, z), (0.09, 0.08, height * 0.82), frame, bevel=0.015)
    cube(name + "_Mullion_H", (x, y - 0.13, z), (width * 0.86, 0.08, 0.09), frame, bevel=0.015)
    if balcony:
        steel = material("Balcony_Iron", COLORS["terracotta"], roughness=0.50, metallic=0.42)
        cube(name + "_Balcony_Slab", (x, front_y - 0.72, z - height / 2 - 0.05), (width + 1.1, 1.35, 0.18), frame, bevel=0.05)
        for rail_index in range(7):
            rail_x = x - width / 2 - 0.34 + rail_index * (width + 0.68) / 6
            rod_between(
                f"{name}_Balcony_Rail_{rail_index + 1}",
                (rail_x, front_y - 1.35, z - height / 2 + 0.02),
                (rail_x, front_y - 1.35, z - height / 2 + 0.92),
                0.045,
                steel,
            )
        rod_between(
            name + "_Balcony_Top_Rail",
            (x - width / 2 - 0.40, front_y - 1.35, z - height / 2 + 0.92),
            (x + width / 2 + 0.40, front_y - 1.35, z - height / 2 + 0.92),
            0.06,
            steel,
        )


def add_rear_window(
    name: str,
    x: float,
    rear_y: float,
    z: float,
    width: float,
    height: float,
    *,
    arched: bool,
) -> None:
    glass = material("Window_Glass", COLORS["glass"], roughness=0.15, metallic=0.16)
    frame = material("Window_Cream_Frame", COLORS["cream"], roughness=0.68)
    dark = material("Window_Recess", (0.018, 0.026, 0.026, 1.0), roughness=0.8)
    cube(name + "_Recess", (x, rear_y + 0.05, z), (width + 0.28, 0.15, height + 0.28), dark, bevel=0.06)
    cube(name + "_Glass", (x, rear_y + 0.15, z), (width, 0.055, height), glass, bevel=0.04)
    cube(name + "_Frame_Top", (x, rear_y + 0.20, z + height / 2), (width + 0.24, 0.12, 0.16), frame, bevel=0.025)
    cube(name + "_Frame_Bottom", (x, rear_y + 0.20, z - height / 2), (width + 0.24, 0.12, 0.16), frame, bevel=0.025)
    for side in (-1, 1):
        cube(
            f"{name}_Frame_Side_{side:+d}",
            (x + side * (width / 2 + 0.08), rear_y + 0.20, z),
            (0.16, 0.12, height),
            frame,
            bevel=0.025,
        )
    cube(name + "_Mullion_V", (x, rear_y + 0.24, z), (0.09, 0.07, height * 0.84), frame, bevel=0.012)
    cube(name + "_Mullion_H", (x, rear_y + 0.24, z), (width * 0.86, 0.07, 0.09), frame, bevel=0.012)
    if arched:
        # A shallow arched hood gives the plainer platform facade depth.
        points = []
        for index in range(17):
            angle = math.pi * index / 16
            points.append(
                (
                    x + math.cos(angle) * (width / 2 + 0.12),
                    rear_y + 0.25,
                    z + height / 2 - 0.10 + math.sin(angle) * width * 0.24,
                )
            )
        curve_path(name + "_Arched_Hood", points, 0.085, frame)


def add_rear_masonry_detail(name: str, width: float, rear_y: float) -> None:
    shadow = material("Rustication_Shadow", COLORS["ochre_shadow"], roughness=0.82)
    cream = material("Facade_Cream", COLORS["cream"], roughness=0.68)
    for index in range(1, 22):
        z = index * 0.86
        cube(
            f"{name}_Rear_Masonry_Course_{index}",
            (0.0, rear_y + 0.035, z),
            (width - 0.35, 0.055, 0.045),
            shadow,
            bevel=0.006,
        )
    for side in (-1, 1):
        cube(
            f"{name}_Rear_Pilaster_{side:+d}",
            (side * (width / 2 - 0.52), rear_y + 0.25, WING_HEIGHT / 2),
            (1.02, 0.50, WING_HEIGHT),
            cream,
            bevel=0.045,
        )
    for index, z in enumerate((6.7, 12.35, 19.35), start=1):
        cube(
            f"{name}_Rear_Cornice_{index}",
            (0.0, rear_y + 0.32, z),
            (width + 0.20, 0.64, 0.34),
            cream,
            bevel=0.045,
        )


def add_cornice(name: str, width: float, front_y: float, z: float, *, depth: float) -> None:
    cream = material("Cornice_Cream", COLORS["cream"], roughness=0.69)
    terracotta = material("Cornice_Terracotta", COLORS["terracotta"], roughness=0.72)
    cube(name + "_Main", (0.0, front_y - depth / 2, z), (width + 0.3, depth, 0.42), cream, bevel=0.06)
    cube(name + "_Shadow", (0.0, front_y - depth - 0.04, z - 0.30), (width + 0.45, 0.15, 0.16), terracotta, bevel=0.025)
    for index in range(max(2, int(width / 1.7))):
        x = -width / 2 + 0.70 + index * (width - 1.40) / max(1, int(width / 1.7) - 1)
        cube(f"{name}_Bracket_{index + 1}", (x, front_y - depth - 0.08, z - 0.52), (0.28, 0.25, 0.42), cream, bevel=0.035)


def add_roof(name: str, width: float, depth: float, base_z: float) -> None:
    roof = material("Roof_Verdigris", COLORS["verdigris"], roughness=0.54, metallic=0.24)
    ridge = material("Roof_Ridge_Dark", COLORS["verdigris_dark"], roughness=0.50, metallic=0.32)
    vertices = [
        (-width / 2, -depth / 2, base_z),
        (width / 2, -depth / 2, base_z),
        (-width / 2, depth / 2, base_z),
        (width / 2, depth / 2, base_z),
        (-width / 2, -depth * 0.18, base_z + 3.3),
        (width / 2, -depth * 0.18, base_z + 3.3),
        (-width / 2, depth * 0.18, base_z + 3.3),
        (width / 2, depth * 0.18, base_z + 3.3),
    ]
    faces = [
        (0, 1, 5, 4),
        (2, 6, 7, 3),
        (0, 4, 6, 2),
        (1, 3, 7, 5),
        (4, 5, 7, 6),
    ]
    mesh_object(name + "_Mansard", vertices, faces, roof, bevel=0.08)
    cube(name + "_Ridge", (0.0, 0.0, base_z + 3.35), (width + 0.16, 0.30, 0.22), ridge, bevel=0.06)


def add_dormer(name: str, x: float, front_y: float, base_z: float) -> None:
    ochre = material("Dormer_Ochre", COLORS["ochre_light"], roughness=0.68)
    glass = material("Window_Glass", COLORS["glass"], roughness=0.15, metallic=0.16)
    roof = material("Roof_Verdigris", COLORS["verdigris"], roughness=0.54, metallic=0.24)
    cube(name + "_Body", (x, front_y - 0.30, base_z + 1.05), (2.4, 1.20, 2.10), ochre, bevel=0.08)
    cube(name + "_Window", (x, front_y - 0.94, base_z + 1.05), (1.35, 0.08, 1.25), glass, bevel=0.06)
    cone(name + "_Pediment", (x, front_y - 0.30, base_z + 2.35), 1.70, 0.0, 1.25, roof, vertices=4, rotation_z=math.pi / 4)


def build_wing_bay(name: str, *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    ochre = material("Facade_Ochre", COLORS["ochre"], roughness=0.76)
    shadow = material("Arch_Recess", COLORS["glass_warm"], roughness=0.82)
    cream = material("Facade_Cream", COLORS["cream"], roughness=0.68)
    front_y = -WING_DEPTH / 2
    rear_y = WING_DEPTH / 2
    cube(name + "_Masonry", (0.0, 0.0, WING_HEIGHT / 2), (WING_BAY_WIDTH, WING_DEPTH, WING_HEIGHT), ochre, bevel=0.18)
    add_rustication(name, WING_BAY_WIDTH, front_y, 6.2)
    add_rear_masonry_detail(name, WING_BAY_WIDTH, rear_y)

    for index, x in enumerate((-6.2, 0.0, 6.2), start=1):
        cube(f"{name}_Ground_Arch_Recess_{index}", (x, front_y - 0.08, 3.15), (3.75, 0.16, 4.90), shadow, bevel=0.12)
        semicircle_face(f"{name}_Ground_Arch_Top_{index}", x, front_y - 0.18, 5.20, 1.88, shadow)
        arch_frame(f"{name}_Ground_Arch_{index}", x, front_y - 0.24, 5.18, 2.10, 0.55, cream, thickness=0.18)
        cube(f"{name}_Ground_Door_{index}", (x, front_y - 0.27, 2.10), (2.70, 0.08, 3.40), material("Door_Dark_Green", COLORS["verdigris_dark"], roughness=0.58), bevel=0.06)

    for index, x in enumerate((-7.3, -2.45, 2.45, 7.3), start=1):
        add_window(f"{name}_Level_1_Window_{index}", x, front_y, 9.25, 2.45, 4.15, arched=True, balcony=index in (2, 3))
        add_window(f"{name}_Level_2_Window_{index}", x, front_y, 14.35, 2.20, 3.00, arched=False)
        add_window(f"{name}_Level_3_Window_{index}", x, front_y, 18.10, 1.75, 1.75, arched=True)
        add_rear_window(f"{name}_Rear_Level_1_Window_{index}", x, rear_y, 4.15, 2.55, 4.80, arched=True)
        add_rear_window(f"{name}_Rear_Level_2_Window_{index}", x, rear_y, 9.35, 2.35, 3.75, arched=True)
        add_rear_window(f"{name}_Rear_Level_3_Window_{index}", x, rear_y, 14.45, 2.15, 3.00, arched=False)
        add_rear_window(f"{name}_Rear_Level_4_Window_{index}", x, rear_y, 18.10, 1.70, 1.70, arched=False)

    for index, x in enumerate((-WING_BAY_WIDTH / 2 + 0.52, WING_BAY_WIDTH / 2 - 0.52), start=1):
        add_pilaster(f"{name}_Edge_Pilaster_{index}", x, front_y, WING_HEIGHT, grand=True)
    add_cornice(name + "_First_Cornice", WING_BAY_WIDTH, front_y, 6.75, depth=0.66)
    add_cornice(name + "_Upper_Cornice", WING_BAY_WIDTH, front_y, 19.45, depth=0.82)
    add_roof(name, WING_BAY_WIDTH, WING_DEPTH, WING_HEIGHT)
    add_dormer(name + "_Dormer_A", -4.5, front_y, WING_HEIGHT + 0.15)
    add_dormer(name + "_Dormer_B", 4.5, front_y, WING_HEIGHT + 0.15)
    set_parent(previous)
    return root


def build_clock_row(name: str, *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    for index in range(9):
        x = -6.8 + index * 1.70
        arc_z = 10.75 + (1.0 - abs(index - 4) / 4) * 0.62
        add_clock(
            f"{name}_Indicator_{index + 1}",
            x,
            -11.20,
            arc_z,
            0.67,
            hour_angle=(index + 1) * 0.38,
            minute_angle=(index + 1) * 0.91,
        )
    set_parent(previous)
    return root


def make_dome(name: str, base_z: float, radius: float, height: float) -> bpy.types.Object:
    roof = material("Dome_Verdigris", COLORS["verdigris"], roughness=0.48, metallic=0.32)
    light = material("Dome_Patina_Highlight", COLORS["verdigris_light"], roughness=0.50, metallic=0.25)
    rings = 10
    segments = 36
    vertices: list[tuple[float, float, float]] = []
    for ring in range(rings + 1):
        t = ring / rings
        ring_radius = radius * math.cos(t * math.pi / 2) ** 0.72
        z = base_z + math.sin(t * math.pi / 2) * height
        for segment in range(segments):
            angle = segment * math.tau / segments
            vertices.append((math.cos(angle) * ring_radius, math.sin(angle) * ring_radius, z))
    faces = []
    for ring in range(rings):
        for segment in range(segments):
            next_segment = (segment + 1) % segments
            a = ring * segments + segment
            b = ring * segments + next_segment
            c = (ring + 1) * segments + next_segment
            d = (ring + 1) * segments + segment
            faces.append((a, b, c, d))
    dome = mesh_object(name + "_Copper_Shell", vertices, faces, roof, bevel=0.03)
    for rib_index in range(12):
        angle = rib_index * math.tau / 12
        rib_points = []
        for ring in range(rings + 1):
            t = ring / rings
            ring_radius = radius * math.cos(t * math.pi / 2) ** 0.72
            z = base_z + math.sin(t * math.pi / 2) * height + 0.08
            rib_points.append((math.cos(angle) * ring_radius, math.sin(angle) * ring_radius, z))
        curve_path(f"{name}_Rib_{rib_index + 1}", rib_points, 0.075, light)
    return dome


def build_main_entrance(name: str, *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    ochre = material("Facade_Ochre", COLORS["ochre"], roughness=0.76)
    cream = material("Facade_Cream", COLORS["cream"], roughness=0.68)
    terracotta = material("Trim_Terracotta", COLORS["terracotta"], roughness=0.70)
    dark = material("Entrance_Interior", (0.014, 0.023, 0.023, 1.0), roughness=0.84)
    brass = material("Lettering_Brass", (0.70, 0.43, 0.08, 1.0), roughness=0.30, metallic=0.55)
    front_y = -11.0

    cube(name + "_Pavilion", (0.0, 0.0, 12.0), (30.0, 22.0, 24.0), ochre, bevel=0.24)
    add_rustication(name, 30.0, front_y, 7.0)
    cube(name + "_Entrance_Rectangle", (0.0, front_y - 0.08, 5.1), (14.2, 0.18, 8.2), dark, bevel=0.15)
    semicircle_face(name + "_Entrance_Arch_Dark", 0.0, front_y - 0.18, 8.75, 7.10, dark)
    arch_frame(name + "_Grand_Arch", 0.0, front_y - 0.28, 8.70, 7.70, 0.65, cream, thickness=0.42)

    # Deep entrance doors and the famous broad meeting steps.
    for index in range(6):
        x = -5.0 + index * 2.0
        cube(f"{name}_Door_{index + 1}", (x, front_y - 0.34, 3.15), (1.55, 0.12, 4.90), dark, bevel=0.05)
        cube(f"{name}_Door_Brass_Mullion_{index + 1}", (x, front_y - 0.42, 3.15), (0.075, 0.08, 4.65), brass, bevel=0.015)
    for step_index in range(6):
        cube(
            f"{name}_Meeting_Step_{step_index + 1}",
            (0.0, front_y - 1.0 - step_index * 0.62, 0.16 + step_index * 0.16),
            (18.5 - step_index * 0.65, 1.25, 0.32),
            material("Step_Stone", COLORS["stone"], roughness=0.86),
            bevel=0.04,
        )

    build_clock_row(name + "_Clock_Row", parent=root)
    add_clock(name + "_Main_Clock", 0.0, front_y - 0.34, 18.55, 2.15, hour_angle=0.72, minute_angle=2.55)
    text_label(name + "_Station_Name", "FLINDERS STREET STATION", (0.0, front_y - 0.72, 14.35), 0.76, brass, extrude=0.055)

    for index, x in enumerate((-12.8, -8.6, 8.6, 12.8), start=1):
        add_pilaster(f"{name}_Grand_Pilaster_{index}", x, front_y, 23.5, grand=True)
    add_cornice(name + "_Entrance_Cornice", 30.0, front_y, 23.15, depth=1.05)
    for index, x in enumerate((-10.5, 10.5), start=1):
        add_window(f"{name}_Upper_Window_{index}", x, front_y, 17.25, 3.10, 5.30, arched=True, balcony=True)

    # Main copper-clad dome, drum, lantern and flag pole.
    cylinder(name + "_Dome_Drum", (0.0, 0.0, 25.3), 11.0, 4.2, ochre, vertices=48)
    for index in range(16):
        angle = index * math.tau / 16
        x = math.cos(angle) * 9.65
        y = math.sin(angle) * 9.65
        cube(f"{name}_Drum_Window_{index + 1}", (x, y, 25.6), (1.05, 0.24, 2.15), dark, bevel=0.08)
    make_dome(name + "_Main_Dome", 27.2, 10.7, 10.2)
    cylinder(name + "_Lantern", (0.0, 0.0, 38.2), 1.35, 1.55, cream, vertices=16)
    cone(name + "_Lantern_Roof", (0.0, 0.0, 39.55), 1.65, 0.10, 1.50, material("Dome_Verdigris", COLORS["verdigris"], roughness=0.48, metallic=0.32), vertices=20)
    rod_between(name + "_Flagpole", (0.0, 0.0, 40.3), (0.0, 0.0, 45.2), 0.075, material("Flagpole_Steel", COLORS["steel"], roughness=0.36, metallic=0.72))
    curve_path(
        name + "_Flag",
        [(0.0, 0.0, 44.8), (2.4, 0.0, 44.5), (0.0, 0.0, 43.7)],
        0.06,
        terracotta,
        cyclic=True,
    )

    # Smaller corner cupolas reinforce the French Renaissance silhouette.
    for index, x in enumerate((-11.8, 11.8), start=1):
        cylinder(f"{name}_Corner_Turret_{index}", (x, 3.2, 25.0), 2.35, 3.3, ochre, vertices=24)
        make_local_parent = make_root(f"{name}_Corner_Cupola_{index}", parent=root, location=(x, 3.2, 0.0))
        stored = set_parent(make_local_parent)
        make_dome(f"{name}_Corner_Cupola_{index}", 26.4, 2.55, 3.1)
        set_parent(stored)
    set_parent(previous)
    return root


def build_west_clock_tower(name: str, *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    ochre = material("Facade_Ochre", COLORS["ochre"], roughness=0.76)
    cream = material("Facade_Cream", COLORS["cream"], roughness=0.68)
    roof = material("Roof_Verdigris", COLORS["verdigris"], roughness=0.50, metallic=0.28)
    front_y = -9.0
    cube(name + "_Lower_Tower", (0.0, 0.0, 12.0), (18.0, 18.0, 24.0), ochre, bevel=0.20)
    cube(name + "_Clock_Stage", (0.0, 0.0, 26.0), (15.8, 15.8, 6.0), ochre, bevel=0.18)
    for index, x in enumerate((-7.55, 7.55), start=1):
        add_pilaster(f"{name}_Pilaster_{index}", x, front_y, 29.0, grand=True)
    add_clock(name + "_Elizabeth_Street_Clock", 0.0, front_y - 0.32, 26.0, 2.20, hour_angle=1.18, minute_angle=3.72)
    for index, x in enumerate((-4.8, 0.0, 4.8), start=1):
        add_window(f"{name}_Window_{index}", x, front_y, 14.5, 2.4, 4.2, arched=True, balcony=index == 2)
    add_cornice(name + "_Tower_Cornice", 18.0, front_y, 22.5, depth=0.90)
    cone(name + "_Pyramidal_Roof", (0.0, 0.0, 33.0), 10.6, 1.2, 8.0, roof, vertices=4, rotation_z=math.pi / 4)
    cylinder(name + "_Roof_Finial", (0.0, 0.0, 37.6), 0.28, 2.0, cream, vertices=12)
    set_parent(previous)
    return root


def build_platform_canopy(name: str, *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    platform = material("Platform_Concrete", COLORS["platform"], roughness=0.92)
    edge = material("Platform_Safety_Edge", COLORS["platform_edge"], roughness=0.80)
    steel = material("Canopy_Steel", COLORS["steel"], roughness=0.48, metallic=0.56)
    roof = material("Canopy_Roof", COLORS["verdigris_dark"], roughness=0.65, metallic=0.20)
    timber = material("Platform_Bench_Timber", (0.34, 0.16, 0.065, 1.0), roughness=0.76)
    sign = material("Platform_Sign_Green", (0.02, 0.18, 0.13, 1.0), roughness=0.54)
    lamp = material(
        "Platform_Lamp",
        (1.0, 0.83, 0.45, 1.0),
        roughness=0.25,
        emission=(1.0, 0.83, 0.45, 1.0),
        emission_strength=1.2,
    )
    cube(name + "_Platform", (0.0, 0.0, 0.35), (CANOPY_MODULE_LENGTH, 5.8, 0.70), platform, bevel=0.08)
    for side in (-1, 1):
        cube(name + f"_Safety_Edge_{side:+d}", (0.0, side * 2.76, 0.73), (CANOPY_MODULE_LENGTH, 0.26, 0.08), edge, bevel=0.018)
    for index, x in enumerate((-9.0, -3.0, 3.0, 9.0), start=1):
        cylinder(f"{name}_Column_{index}", (x, 0.0, 2.55), 0.16, 4.4, steel, vertices=16)
        for side in (-1, 1):
            rod_between(
                f"{name}_Roof_Brace_{index}_{side:+d}",
                (x, 0.0, 4.25),
                (x, side * 2.35, 4.75),
                0.10,
                steel,
            )
    roof_vertices = [
        (-CANOPY_MODULE_LENGTH / 2, -2.7, 4.70),
        (CANOPY_MODULE_LENGTH / 2, -2.7, 4.70),
        (-CANOPY_MODULE_LENGTH / 2, 2.7, 4.70),
        (CANOPY_MODULE_LENGTH / 2, 2.7, 4.70),
        (-CANOPY_MODULE_LENGTH / 2, 0.0, 5.45),
        (CANOPY_MODULE_LENGTH / 2, 0.0, 5.45),
    ]
    mesh_object(
        name + "_Canopy_Roof",
        roof_vertices,
        [(0, 1, 5, 4), (4, 5, 3, 2), (0, 4, 2), (1, 3, 5)],
        roof,
        bevel=0.08,
    )
    for bench_index, x in enumerate((-6.0, 6.0), start=1):
        cube(f"{name}_Bench_{bench_index}_Seat", (x, 0.0, 0.92), (3.4, 0.62, 0.18), timber, bevel=0.06)
        cube(f"{name}_Bench_{bench_index}_Back", (x, 0.25, 1.38), (3.4, 0.16, 0.88), timber, bevel=0.06)
        for side in (-1, 1):
            cube(
                f"{name}_Bench_{bench_index}_Leg_{side:+d}",
                (x + side * 1.25, 0.0, 0.62),
                (0.16, 0.52, 0.58),
                steel,
                bevel=0.03,
            )
    cube(name + "_Station_Sign", (0.0, -0.06, 3.35), (5.8, 0.12, 0.90), sign, bevel=0.08)
    text_label(
        name + "_Station_Sign_Text",
        "FLINDERS STREET",
        (0.0, -0.145, 3.35),
        0.52,
        material("Platform_Sign_Text", COLORS["clock_face"], roughness=0.42),
        extrude=0.018,
    )
    for lamp_index, x in enumerate((-9.0, -3.0, 3.0, 9.0), start=1):
        rod_between(
            f"{name}_Lamp_Stem_{lamp_index}",
            (x, 0.0, 4.62),
            (x, 0.0, 4.12),
            0.045,
            steel,
        )
        sphere(f"{name}_Lamp_{lamp_index}", (x, 0.0, 4.00), (0.18, 0.18, 0.15), lamp)
    set_parent(previous)
    return root


def build_station_assembly() -> bpy.types.Object:
    station = make_root("Flinders_Street_Station")
    foundation = make_root("Station_Foundation", parent=station)
    previous = set_parent(foundation)
    cube(
        "Station_Site_Base",
        (0.0, 14.0, -0.45),
        (STATION_LENGTH, STATION_DEPTH, 0.90),
        material("Station_Base", (0.31, 0.30, 0.27, 1.0), roughness=0.94),
        bevel=0.20,
    )
    set_parent(previous)

    # Seven richly detailed, reusable facade bays.
    for index, x in enumerate((-64.0, -44.0, -24.0, -4.0, 16.0, 36.0, 56.0), start=1):
        bay = build_wing_bay(f"Administration_Wing_Bay_{index}", parent=station)
        bay.location.x = x

    tower = build_west_clock_tower("Elizabeth_Street_Clock_Tower_Module", parent=station)
    tower.location = (-84.0, 1.0, 0.0)

    entrance = build_main_entrance("Swanston_Street_Dome_Entrance_Module", parent=station)
    entrance.location = (76.0, -1.8, 0.0)
    entrance.rotation_euler.z = math.radians(45.0)

    # Repeated canopies show the railway function while remaining independent.
    for platform_index, y in enumerate((19.0, 30.0, 41.0), start=1):
        for module_index, x in enumerate((-60.0, -36.0, -12.0, 12.0, 36.0, 60.0), start=1):
            canopy = build_platform_canopy(
                f"Platform_{platform_index}_Canopy_Module_{module_index}",
                parent=station,
            )
            canopy.location = (x, y, 0.0)
    return station


def select_hierarchy(root: bpy.types.Object) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    root.select_set(True)
    for obj in root.children_recursive:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = root


def export_entity(root: bpy.types.Object, stem: str, *, save_blend: bool = True) -> None:
    if save_blend:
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
    resolution: tuple[int, int] = (1600, 1000),
) -> None:
    previous = set_parent(None)
    ground = material("Studio_Ground", (0.43, 0.49, 0.49, 1.0), roughness=0.96)
    cube("Preview_Ground", (0.0, 9.0, -1.20), (ground_size[0], ground_size[1], 1.4), ground, bevel=0.30)
    set_parent(previous)

    scene = bpy.context.scene
    world = scene.world or bpy.data.worlds.new("Studio_World")
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = COLORS["studio"]
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.50
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = resolution[0]
    scene.render.resolution_y = resolution[1]
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.image_settings.color_depth = "8"
    scene.render.filepath = str(filepath)
    scene.view_settings.look = "AgX - Medium High Contrast"

    bpy.ops.object.camera_add(location=camera_location)
    camera = bpy.context.object
    camera.name = "Preview_Camera"
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = ortho_scale
    look_at(camera, target)
    scene.camera = camera

    bpy.ops.object.light_add(type="AREA", location=(80.0, -100.0, 125.0))
    key = bpy.context.object
    key.name = "Preview_Key"
    key.data.energy = 2600
    key.data.shape = "DISK"
    key.data.size = 42.0
    look_at(key, target)

    bpy.ops.object.light_add(type="AREA", location=(-90.0, 55.0, 80.0))
    fill = bpy.context.object
    fill.name = "Preview_Fill"
    fill.data.energy = 1250
    fill.data.size = 50.0
    look_at(fill, target)

    bpy.ops.render.render(write_still=True)
    print(f"rendered {filepath}")


def export_standalone_modules() -> None:
    builders = [
        ("flinders-administration-wing-bay", lambda: build_wing_bay("Administration_Wing_Bay")),
        ("flinders-swanston-dome-entrance", lambda: build_main_entrance("Swanston_Street_Dome_Entrance_Module")),
        ("flinders-elizabeth-clock-tower", lambda: build_west_clock_tower("Elizabeth_Street_Clock_Tower_Module")),
        ("flinders-platform-canopy-24m", lambda: build_platform_canopy("Platform_Canopy_24m_Module")),
        ("flinders-indicator-clock-row", lambda: build_clock_row("Indicator_Clock_Row_Module")),
    ]
    for stem, builder in builders:
        cleanup()
        root = builder()
        export_entity(root, stem)


def build_station_asset() -> None:
    cleanup()
    station = build_station_assembly()
    export_entity(station, "flinders-street-station")
    setup_preview(
        OUT / "flinders-street-station.png",
        camera_location=(165.0, -205.0, 72.0),
        target=(-3.0, 3.0, 12.0),
        ortho_scale=150.0,
        ground_size=(215.0, 90.0),
    )


def build_entrance_detail_preview() -> None:
    cleanup()
    entrance = build_main_entrance("Swanston_Street_Dome_Entrance_Module")
    setup_preview(
        OUT / "flinders-street-station-entrance-detail.png",
        camera_location=(48.0, -66.0, 40.0),
        target=(0.0, -1.0, 20.0),
        ortho_scale=62.0,
        ground_size=(68.0, 52.0),
        resolution=(1400, 1000),
    )
    print(f"entrance detail root: {entrance.name}")


def build_exploded_preview() -> None:
    cleanup()
    preview = make_root("Flinders_Street_Station_Modular_Exploded_Preview")
    wing = build_wing_bay("Administration_Wing_Bay", parent=preview)
    wing.location = (-31.0, 0.0, 0.0)
    tower = build_west_clock_tower("Elizabeth_Street_Clock_Tower_Module", parent=preview)
    tower.location = (-58.0, 0.0, 0.0)
    entrance = build_main_entrance("Swanston_Street_Dome_Entrance_Module", parent=preview)
    entrance.location = (17.0, 0.0, 0.0)
    clocks = build_clock_row("Indicator_Clock_Row_Module", parent=preview)
    clocks.location = (51.0, -1.0, 0.0)
    canopy = build_platform_canopy("Platform_Canopy_24m_Module", parent=preview)
    canopy.location = (50.0, 24.0, 0.0)
    setup_preview(
        OUT / "flinders-street-station-modular-exploded-preview.png",
        camera_location=(115.0, -130.0, 88.0),
        target=(-2.0, 5.0, 14.0),
        ortho_scale=120.0,
        ground_size=(150.0, 88.0),
    )


def build_platform_overview_preview() -> None:
    cleanup()
    build_station_assembly()
    setup_preview(
        OUT / "flinders-street-station-platform-overview.png",
        camera_location=(125.0, 165.0, 96.0),
        target=(0.0, 17.0, 10.0),
        ortho_scale=132.0,
        ground_size=(215.0, 90.0),
    )


def main() -> None:
    export_standalone_modules()
    build_station_asset()
    build_entrance_detail_preview()
    build_exploded_preview()
    build_platform_overview_preview()


if __name__ == "__main__":
    main()
