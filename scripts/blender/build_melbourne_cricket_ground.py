"""Build a modular, metre-scale Melbourne Cricket Ground landmark.

The complete MCG is a composition-ready city landmark, not a cadastral model.
Its local origin is the centre of the playing field, +X follows the long axis,
and grade is Z=0. The field, four stand quadrants, roof, external facade,
scoreboards, gates, light towers, and park apron remain separate hierarchies.

Run with:
  /Applications/Blender.app/Contents/MacOS/Blender \
    --background --factory-startup \
    --python scripts/blender/build_melbourne_cricket_ground.py
"""

from __future__ import annotations

import math
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "melbourne" / "entities"
OUT.mkdir(parents=True, exist_ok=True)

STADIUM_LENGTH = 256.0
STADIUM_WIDTH = 228.0
FIELD_LENGTH = 172.0
FIELD_WIDTH = 146.0
LIGHT_TOWER_HEIGHT = 85.0
LIGHT_TOWER_COUNT = 6
STAND_QUADRANT_ANGLE = 90.0

MATERIALS: dict[str, bpy.types.Material] = {}
ACTIVE_PARENT: bpy.types.Object | None = None

COLORS = {
    "sky": (0.44, 0.67, 0.80, 1.0),
    "concrete": (0.55, 0.56, 0.55, 1.0),
    "concrete_light": (0.73, 0.74, 0.71, 1.0),
    "concrete_dark": (0.25, 0.28, 0.29, 1.0),
    "steel": (0.24, 0.29, 0.31, 1.0),
    "steel_light": (0.65, 0.69, 0.69, 1.0),
    "glass": (0.035, 0.13, 0.17, 1.0),
    "glass_light": (0.12, 0.30, 0.37, 1.0),
    "roof": (0.70, 0.73, 0.71, 1.0),
    "roof_shadow": (0.34, 0.38, 0.38, 1.0),
    "seat_dark": (0.055, 0.18, 0.22, 1.0),
    "seat_mid": (0.12, 0.31, 0.36, 1.0),
    "seat_light": (0.31, 0.53, 0.55, 1.0),
    "seat_gold": (0.83, 0.65, 0.15, 1.0),
    "grass_a": (0.16, 0.42, 0.17, 1.0),
    "grass_b": (0.23, 0.50, 0.20, 1.0),
    "pitch": (0.55, 0.44, 0.23, 1.0),
    "line": (0.93, 0.92, 0.84, 1.0),
    "asphalt": (0.22, 0.24, 0.24, 1.0),
    "paving": (0.48, 0.47, 0.43, 1.0),
    "screen": (0.012, 0.025, 0.032, 1.0),
    "screen_blue": (0.04, 0.38, 0.52, 1.0),
    "lamp": (1.00, 0.88, 0.55, 1.0),
    "red": (0.67, 0.055, 0.035, 1.0),
    "tree_trunk": (0.22, 0.12, 0.065, 1.0),
    "tree_leaf": (0.08, 0.28, 0.12, 1.0),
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
        ramp.color_ramp.elements[1].color = tuple(min(1.0, c * 1.18) for c in color[:3]) + (1.0,)
        links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
        links.new(ramp.outputs["Color"], shader.inputs["Base Color"])
        if bump_strength:
            bump = nodes.new("ShaderNodeBump")
            bump.inputs["Strength"].default_value = bump_strength
            bump.inputs["Distance"].default_value = 0.18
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
    root.empty_display_size = 2.0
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
    *,
    segments: int = 16,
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
    extrude: float = 0.08,
) -> bpy.types.Object:
    bpy.ops.object.text_add(location=location, rotation=rotation)
    obj = attach(bpy.context.object)
    obj.name = name
    obj.data.body = body
    obj.data.align_x = "CENTER"
    obj.data.align_y = "CENTER"
    obj.data.size = size
    obj.data.extrude = extrude
    obj.data.bevel_depth = 0.018
    obj.data.materials.append(mat)
    return obj


def ellipse_point(a: float, b: float, theta: float, z: float = 0.0) -> tuple[float, float, float]:
    return (a * math.cos(theta), b * math.sin(theta), z)


def elliptical_prism(
    name: str,
    a: float,
    b: float,
    depth: float,
    z: float,
    mat: bpy.types.Material,
    *,
    segments: int = 128,
) -> bpy.types.Object:
    vertices: list[tuple[float, float, float]] = []
    faces: list[tuple[int, ...]] = []
    bottom = z - depth / 2.0
    top = z + depth / 2.0
    for height in (bottom, top):
        vertices.extend(ellipse_point(a, b, 2.0 * math.pi * i / segments, height) for i in range(segments))
    faces.append(tuple(range(segments - 1, -1, -1)))
    faces.append(tuple(range(segments, segments * 2)))
    for i in range(segments):
        j = (i + 1) % segments
        faces.append((i, j, segments + j, segments + i))
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(mat)
    obj = attach(bpy.data.objects.new(name, mesh))
    bpy.context.collection.objects.link(obj)
    return obj


def annular_sector(
    name: str,
    inner_a: float,
    inner_b: float,
    outer_a: float,
    outer_b: float,
    start: float,
    end: float,
    z_inner: float,
    z_outer: float,
    thickness: float,
    mat: bpy.types.Material,
    *,
    segments: int = 18,
) -> bpy.types.Object:
    vertices: list[tuple[float, float, float]] = []
    for z_offset in (0.0, -thickness):
        for i in range(segments + 1):
            theta = start + (end - start) * i / segments
            vertices.append(ellipse_point(inner_a, inner_b, theta, z_inner + z_offset))
            vertices.append(ellipse_point(outer_a, outer_b, theta, z_outer + z_offset))
    top_count = (segments + 1) * 2
    faces: list[tuple[int, ...]] = []
    for i in range(segments):
        a0 = i * 2
        a1 = a0 + 1
        b0 = a0 + 2
        b1 = a0 + 3
        faces.append((a0, b0, b1, a1))
        faces.append((top_count + a1, top_count + b1, top_count + b0, top_count + a0))
        faces.append((a0, top_count + a0, top_count + b0, b0))
        faces.append((a1, b1, top_count + b1, top_count + a1))
    faces.append((0, 1, top_count + 1, top_count))
    faces.append((top_count - 2, top_count * 2 - 2, top_count * 2 - 1, top_count - 1))
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(mat)
    obj = attach(bpy.data.objects.new(name, mesh))
    bpy.context.collection.objects.link(obj)
    return obj


def elliptical_wall_sector(
    name: str,
    inner_a: float,
    inner_b: float,
    outer_a: float,
    outer_b: float,
    start: float,
    end: float,
    bottom_z: float,
    top_z: float,
    mat: bpy.types.Material,
    *,
    segments: int = 24,
) -> bpy.types.Object:
    """Create a closed curved façade band with actual wall thickness."""
    vertices: list[tuple[float, float, float]] = []
    for z in (bottom_z, top_z):
        for i in range(segments + 1):
            theta = start + (end - start) * i / segments
            vertices.append(ellipse_point(inner_a, inner_b, theta, z))
            vertices.append(ellipse_point(outer_a, outer_b, theta, z))
    layer = (segments + 1) * 2
    faces: list[tuple[int, ...]] = []
    for i in range(segments):
        inner_0 = i * 2
        outer_0 = inner_0 + 1
        inner_1 = inner_0 + 2
        outer_1 = inner_0 + 3
        faces.extend(
            (
                (inner_0, inner_1, layer + inner_1, layer + inner_0),
                (outer_1, outer_0, layer + outer_0, layer + outer_1),
                (inner_0, outer_0, outer_1, inner_1),
                (layer + inner_1, layer + outer_1, layer + outer_0, layer + inner_0),
            )
        )
    faces.append((0, layer, layer + 1, 1))
    faces.append((layer - 2, layer - 1, layer * 2 - 1, layer * 2 - 2))
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(mat)
    obj = attach(bpy.data.objects.new(name, mesh))
    bpy.context.collection.objects.link(obj)
    return obj


def seat_row_mesh(
    name: str,
    instances: list[tuple[tuple[float, float, float], float]],
    mat: bpy.types.Material,
    *,
    dimensions: tuple[float, float, float] = (0.82, 0.72, 0.68),
) -> bpy.types.Object:
    """Combine visibly separate seat blocks into one efficient row mesh."""
    vertices: list[tuple[float, float, float]] = []
    faces: list[tuple[int, int, int, int]] = []
    half_x, half_y, half_z = (value / 2.0 for value in dimensions)
    local_vertices = (
        (-half_x, -half_y, -half_z),
        (half_x, -half_y, -half_z),
        (half_x, half_y, -half_z),
        (-half_x, half_y, -half_z),
        (-half_x, -half_y, half_z),
        (half_x, -half_y, half_z),
        (half_x, half_y, half_z),
        (-half_x, half_y, half_z),
    )
    local_faces = (
        (0, 3, 2, 1),
        (4, 5, 6, 7),
        (0, 1, 5, 4),
        (1, 2, 6, 5),
        (2, 3, 7, 6),
        (3, 0, 4, 7),
    )
    for location, angle in instances:
        cos_a = math.cos(angle)
        sin_a = math.sin(angle)
        offset = len(vertices)
        for x, y, z in local_vertices:
            vertices.append(
                (
                    location[0] + x * cos_a - y * sin_a,
                    location[1] + x * sin_a + y * cos_a,
                    location[2] + z,
                )
            )
        faces.extend(tuple(offset + index for index in face) for face in local_faces)
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(mat)
    obj = attach(bpy.data.objects.new(name, mesh))
    bpy.context.collection.objects.link(obj)
    bevel = obj.modifiers.new("seat edge radius", "BEVEL")
    bevel.width = 0.055
    bevel.segments = 1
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


def build_field(name: str = "MCG_Field_Module", *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    grass_a = material("Field_Grass_Dark", COLORS["grass_a"], roughness=0.92, texture_scale=1.8, bump_strength=0.12)
    grass_b = material("Field_Grass_Light", COLORS["grass_b"], roughness=0.92, texture_scale=2.1, bump_strength=0.10)
    pitch = material("Cricket_Pitch_Turf", COLORS["pitch"], roughness=0.88, texture_scale=4.0, bump_strength=0.14)
    white = material("Field_Marking_White", COLORS["line"], roughness=0.78)

    elliptical_prism("Oval_Field_Base", FIELD_LENGTH / 2.0, FIELD_WIDTH / 2.0, 0.55, 0.28, grass_a)
    # Alternating clipped mowing bands create real surface articulation.
    half_a = FIELD_LENGTH / 2.0
    half_b = FIELD_WIDTH / 2.0
    band_width = 8.0
    for index, x in enumerate(range(-80, 81, 8)):
        centre = x + band_width / 2.0
        extent = half_b * math.sqrt(max(0.0, 1.0 - (centre / half_a) ** 2))
        if extent < 2.0:
            continue
        cube(
            f"Mown_Stripe_{index:02d}",
            (centre, 0.0, 0.58),
            (band_width - 0.10, extent * 2.0 - 0.5, 0.035),
            grass_b if index % 2 else grass_a,
        )

    boundary = [ellipse_point(half_a - 1.2, half_b - 1.2, 2.0 * math.pi * i / 160, 0.68) for i in range(160)]
    curve_path("Boundary_Rope", boundary, 0.09, white, cyclic=True)
    cube("Cricket_Centre_Pitch", (0.0, 0.0, 0.68), (24.0, 3.05, 0.08), pitch, bevel=0.10)
    for x in (-10.06, 10.06):
        cube(f"Cricket_Crease_{x:+.0f}", (x, 0.0, 0.75), (0.12, 3.7, 0.035), white)
        for y in (-0.22, 0.0, 0.22):
            cylinder(f"Wicket_{x:+.0f}_{y:+.2f}", (x, y, 1.12), 0.025, 0.75, white, vertices=8)

    cube("AFL_Centre_Square", (0.0, -25.0, 0.73), (50.0, 0.10, 0.035), white)
    cube("AFL_Centre_Square_2", (0.0, 25.0, 0.73), (50.0, 0.10, 0.035), white)
    cube("AFL_Centre_Square_3", (-25.0, 0.0, 0.73), (0.10, 50.0, 0.035), white)
    cube("AFL_Centre_Square_4", (25.0, 0.0, 0.73), (0.10, 50.0, 0.035), white)
    circle = [ellipse_point(5.0, 5.0, 2.0 * math.pi * i / 48, 0.76) for i in range(48)]
    curve_path("AFL_Centre_Circle", circle, 0.055, white, cyclic=True)
    set_parent(previous)
    return root


def build_stand_quadrant(
    name: str = "MCG_Stand_Quadrant_Module",
    *,
    parent: bpy.types.Object | None = None,
    start_deg: float = -45.0,
    end_deg: float = 45.0,
) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    concrete = material("Stand_Concrete", COLORS["concrete"], roughness=0.86, texture_scale=5.0, bump_strength=0.18)
    dark = material("Stand_Shadow", COLORS["concrete_dark"], roughness=0.74)
    seat_mats = [
        material("Seats_Deep_Teal", COLORS["seat_dark"], roughness=0.72),
        material("Seats_Mid_Teal", COLORS["seat_mid"], roughness=0.72),
        material("Seats_Light_Teal", COLORS["seat_light"], roughness=0.72),
    ]
    gold = material("Seats_MCG_Gold", COLORS["seat_gold"], roughness=0.70)
    glass = material("Stand_Glazing", COLORS["glass"], roughness=0.19, metallic=0.05)
    steel = material("Stand_Steel", COLORS["steel"], roughness=0.35, metallic=0.68)

    start = math.radians(start_deg + 1.4)
    end = math.radians(end_deg - 1.4)
    tiers = [
        (89.0, 76.0, 10, 1.32, 0.52, 2.0),
        (103.2, 90.2, 9, 1.20, 0.66, 14.0),
        (115.1, 102.1, 7, 1.10, 0.76, 26.0),
        (123.4, 110.4, 5, 1.02, 0.82, 36.0),
    ]
    for tier_index, (base_a, base_b, rows, run, rise, base_z) in enumerate(tiers, start=1):
        for row in range(rows):
            inner_a = base_a + row * run
            inner_b = base_b + row * run
            row_z = base_z + row * rise
            seat_mat = seat_mats[(row + tier_index) % len(seat_mats)]
            annular_sector(
                f"Tier_{tier_index}_Concrete_Row_{row + 1:02d}",
                inner_a,
                inner_b,
                inner_a + run,
                inner_b + run,
                start,
                end,
                row_z,
                row_z + rise,
                0.42,
                concrete,
                segments=20,
            )
            # Individual seat blocks at regular bays stop the terraces reading as flat bands.
            seat_count = 18
            seat_instances: list[tuple[tuple[float, float, float], float]] = []
            gold_instances: list[tuple[tuple[float, float, float], float]] = []
            for seat_index in range(seat_count):
                theta = start + (end - start) * (seat_index + 0.5) / seat_count
                if seat_index in (4, 9, 14):
                    continue
                radius_a = inner_a + run * 0.64
                radius_b = inner_b + run * 0.64
                pos = ellipse_point(radius_a, radius_b, theta, row_z + rise + 0.38)
                instance = (pos, theta + math.pi / 2.0)
                if tier_index == 2 and row in (3, 4) and 7 <= seat_index <= 10:
                    gold_instances.append(instance)
                else:
                    seat_instances.append(instance)
            seat_row_mesh(
                f"Tier_{tier_index}_Row_{row + 1:02d}_Seat_Blocks",
                seat_instances,
                seat_mat,
            )
            if gold_instances:
                seat_row_mesh(
                    f"Tier_{tier_index}_Row_{row + 1:02d}_Gold_Seat_Blocks",
                    gold_instances,
                    gold,
                )

        # Dark concourse reveals and glazed hospitality bands separate all four levels.
        outer_a = base_a + rows * run
        outer_b = base_b + rows * run
        annular_sector(
            f"Tier_{tier_index}_Concourse_Shadow",
            outer_a - 0.5,
            outer_b - 0.5,
            outer_a + 1.4,
            outer_b + 1.4,
            start,
            end,
            base_z + rows * rise - 0.2,
            base_z + rows * rise + 1.0,
            1.0,
            dark,
            segments=20,
        )
        if tier_index in (2, 3):
            annular_sector(
                f"Tier_{tier_index}_Hospitality_Glass",
                outer_a + 0.3,
                outer_b + 0.3,
                outer_a + 1.15,
                outer_b + 1.15,
                start,
                end,
                base_z + rows * rise + 1.0,
                base_z + rows * rise + 4.3,
                0.36,
                glass,
                segments=20,
            )

    # Radial concrete aisles, rails and access vomitories.
    for aisle_index, theta in enumerate(
        start + (end - start) * fraction for fraction in (0.18, 0.36, 0.54, 0.72, 0.90)
    ):
        inner = ellipse_point(88.3, 75.3, theta, 2.2)
        outer = ellipse_point(128.8, 115.8, theta, 43.0)
        rod_between(f"Raked_Aisle_{aisle_index + 1}", inner, outer, 0.42, concrete)
        rod_between(
            f"Aisle_Handrail_{aisle_index + 1}",
            (inner[0], inner[1], inner[2] + 0.8),
            (outer[0], outer[1], outer[2] + 0.8),
            0.055,
            steel,
        )
    for gate_index, theta in enumerate((start + (end - start) * 0.32, start + (end - start) * 0.67), start=1):
        pos = ellipse_point(111.0, 98.0, theta, 17.5)
        cube(
            f"Vomitory_Dark_Opening_{gate_index}",
            pos,
            (7.5, 2.0, 4.8),
            dark,
            bevel=0.35,
            rotation=(0.0, 0.0, theta + math.pi / 2.0),
        )
    set_parent(previous)
    return root


def build_roof_quadrant(
    name: str = "MCG_Roof_Quadrant_Module",
    *,
    parent: bpy.types.Object | None = None,
    start_deg: float = -45.0,
    end_deg: float = 45.0,
) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    roof = material("Roof_Membrane", COLORS["roof"], roughness=0.46, metallic=0.18, texture_scale=6.0, bump_strength=0.08)
    shadow = material("Roof_Underside", COLORS["roof_shadow"], roughness=0.60)
    steel = material("Roof_Truss_Steel", COLORS["steel"], roughness=0.30, metallic=0.72)
    start = math.radians(start_deg + 1.0)
    end = math.radians(end_deg - 1.0)
    annular_sector(
        "Cantilever_Roof_Skin",
        108.0,
        94.0,
        133.0,
        118.0,
        start,
        end,
        44.0,
        48.0,
        0.75,
        roof,
        segments=24,
    )
    annular_sector(
        "Cantilever_Roof_Underside",
        109.0,
        95.0,
        132.0,
        117.0,
        start,
        end,
        43.1,
        47.1,
        0.30,
        shadow,
        segments=24,
    )
    for index in range(9):
        theta = start + (end - start) * index / 8.0
        inner = ellipse_point(108.4, 94.4, theta, 43.4)
        outer = ellipse_point(132.4, 117.4, theta, 47.5)
        rod_between(f"Roof_Radial_Truss_{index + 1}", inner, outer, 0.20, steel)
        midpoint = tuple((Vector(inner) + Vector(outer)) * 0.5)
        rod_between(
            f"Roof_Truss_Diagonal_A_{index + 1}",
            inner,
            (midpoint[0], midpoint[1], midpoint[2] + 2.0),
            0.095,
            steel,
        )
        rod_between(
            f"Roof_Truss_Diagonal_B_{index + 1}",
            (midpoint[0], midpoint[1], midpoint[2] + 2.0),
            outer,
            0.095,
            steel,
        )
    set_parent(previous)
    return root


def build_facade_quadrant(
    name: str = "MCG_External_Facade_Quadrant_Module",
    *,
    parent: bpy.types.Object | None = None,
    start_deg: float = -45.0,
    end_deg: float = 45.0,
) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    concrete = material("Facade_Concrete", COLORS["concrete_light"], roughness=0.84, texture_scale=6.5, bump_strength=0.22)
    concrete_dark = material("Facade_Concrete_Shadow", COLORS["concrete_dark"], roughness=0.78)
    glass = material("Facade_Blue_Glass", COLORS["glass_light"], roughness=0.22, metallic=0.08)
    steel = material("Facade_Steel", COLORS["steel"], roughness=0.32, metallic=0.70)
    red = material("MCG_Identity_Red", COLORS["red"], roughness=0.48)
    start = math.radians(start_deg + 2.0)
    end = math.radians(end_deg - 2.0)
    # Continuous recessed bands make the outside a layered stadium envelope;
    # projecting bays and fins below break up every surface.
    elliptical_wall_sector(
        "Recessed_Concourse_Shadow_Shell",
        128.8,
        114.8,
        130.1,
        116.1,
        start,
        end,
        0.4,
        27.0,
        concrete_dark,
    )
    for level, (bottom, top) in enumerate(((4.2, 8.2), (11.0, 15.0), (17.8, 21.8)), start=1):
        elliptical_wall_sector(
            f"Continuous_Curved_Glass_Band_{level}",
            130.0,
            116.0,
            130.9,
            116.9,
            start,
            end,
            bottom,
            top,
            glass,
        )
    for level, z in enumerate((9.1, 16.0, 23.0), start=1):
        elliptical_wall_sector(
            f"Continuous_Concrete_Belt_{level}",
            129.8,
            115.8,
            131.2,
            117.2,
            start,
            end,
            z,
            z + 1.2,
            concrete,
        )
    bay_count = 12
    for index in range(bay_count):
        theta = start + (end - start) * (index + 0.5) / bay_count
        pos = ellipse_point(131.0, 117.0, theta)
        height = 25.0 + 4.0 * ((index + int(start_deg)) % 3)
        rotation = theta + math.pi / 2.0
        cube(
            f"Facade_Bay_{index + 1:02d}_Concrete_Back",
            (pos[0], pos[1], height / 2.0),
            (9.6, 2.6, height),
            concrete,
            bevel=0.20,
            rotation=(0.0, 0.0, rotation),
        )
        outward = Vector((math.cos(theta), math.sin(theta), 0.0))
        glass_pos = Vector((pos[0], pos[1], 0.0)) + outward * 1.48
        for level, z in enumerate((6.0, 12.0, 18.0), start=1):
            cube(
                f"Facade_Bay_{index + 1:02d}_Glass_Band_{level}",
                (glass_pos.x, glass_pos.y, z),
                (7.4, 0.30, 3.2),
                glass,
                bevel=0.08,
                rotation=(0.0, 0.0, rotation),
            )
        for edge_index, offset in enumerate((-4.6, 4.6), start=1):
            tangent = Vector((-math.sin(theta), math.cos(theta), 0.0))
            fin_pos = Vector((glass_pos.x, glass_pos.y, 0.0)) + tangent * offset
            cube(
                f"Facade_Bay_{index + 1:02d}_Vertical_Fin_{edge_index}",
                (fin_pos.x, fin_pos.y, height * 0.52),
                (0.48, 1.35, height + 1.0),
                steel,
                bevel=0.08,
                rotation=(0.0, 0.0, rotation),
            )
        if index in (2, 8):
            cube(
                f"Facade_Bay_{index + 1:02d}_Gate_Reveal",
                (glass_pos.x, glass_pos.y, 4.0),
                (6.3, 0.55, 7.2),
                concrete_dark,
                bevel=0.28,
                rotation=(0.0, 0.0, rotation),
            )
            cube(
                f"Facade_Bay_{index + 1:02d}_Gate_Canopy",
                (glass_pos.x + outward.x * 2.1, glass_pos.y + outward.y * 2.1, 8.1),
                (8.4, 4.6, 0.55),
                red,
                bevel=0.15,
                rotation=(0.0, 0.0, rotation),
            )
    set_parent(previous)
    return root


def build_light_tower(
    name: str = "MCG_85m_Light_Tower_Module",
    *,
    parent: bpy.types.Object | None = None,
) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    steel = material("Light_Tower_Galvanised_Steel", COLORS["steel_light"], roughness=0.31, metallic=0.78)
    dark = material("Light_Tower_Shadow", COLORS["steel"], roughness=0.45, metallic=0.55)
    lamp = material(
        "Stadium_LED_Lens",
        COLORS["lamp"],
        roughness=0.18,
        metallic=0.12,
        emission=COLORS["lamp"],
        emission_strength=1.4,
    )
    concrete = material("Light_Tower_Footing", COLORS["concrete"], roughness=0.90, texture_scale=5.0, bump_strength=0.18)
    cylinder("Tower_Concrete_Footing", (0.0, 0.0, 0.9), 3.1, 1.8, concrete, vertices=32)
    cone("Tower_Tapered_Shaft", (0.0, 0.0, 38.4), 2.1, 1.0, 75.0, steel, vertices=24)
    for index, z in enumerate((12.0, 24.0, 36.0, 48.0, 60.0, 72.0), start=1):
        radius = 2.1 - (z / 75.0) * 1.1
        bpy.ops.mesh.primitive_torus_add(major_radius=radius + 0.08, minor_radius=0.08, major_segments=20, minor_segments=6, location=(0.0, 0.0, z))
        ring = attach(bpy.context.object)
        ring.name = f"Tower_Maintenance_Ring_{index}"
        ring.data.materials.append(dark)
    # External ladder with hoops provides a visible scale/detail cue.
    for z in range(4, 74, 3):
        cube(f"Tower_Ladder_Rung_{z:02d}", (0.0, -1.18, float(z)), (1.05, 0.08, 0.09), dark, bevel=0.025)
    rod_between("Tower_Ladder_Rail_Left", (-0.52, -1.18, 2.0), (-0.52, -1.02, 74.5), 0.055, dark)
    rod_between("Tower_Ladder_Rail_Right", (0.52, -1.18, 2.0), (0.52, -1.02, 74.5), 0.055, dark)

    head = make_root("Inward_Tilted_Head_Frame", parent=root, location=(0.0, 0.8, 80.0))
    head.rotation_euler.x = math.radians(-15.0)
    set_parent(head)
    cube("Head_Frame_Backplane", (0.0, 0.0, 0.0), (14.5, 1.1, 9.4), dark, bevel=0.28)
    for col in range(8):
        for row in range(6):
            x = -6.1 + col * 1.74
            z = -3.7 + row * 1.47
            cylinder(
                f"LED_Lamp_C{col + 1}_R{row + 1}",
                (x, -0.68, z),
                0.43,
                0.22,
                lamp,
                vertices=12,
                rotation=(math.pi / 2.0, 0.0, 0.0),
            )
    for x in (-7.0, 0.0, 7.0):
        cube(f"Head_Frame_Vertical_{x:+.0f}", (x, 0.0, 0.0), (0.24, 1.5, 10.2), steel)
    for z in (-4.5, 0.0, 4.5):
        cube(f"Head_Frame_Horizontal_{z:+.0f}", (0.0, 0.0, z), (15.2, 1.5, 0.24), steel)
    set_parent(previous)
    return root


def build_scoreboard(
    name: str = "MCG_Scoreboard_Module",
    *,
    parent: bpy.types.Object | None = None,
) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    steel = material("Scoreboard_Steel", COLORS["steel"], roughness=0.35, metallic=0.65)
    screen = material("Scoreboard_Black", COLORS["screen"], roughness=0.16)
    blue = material(
        "Scoreboard_Display_Blue",
        COLORS["screen_blue"],
        roughness=0.22,
        emission=COLORS["screen_blue"],
        emission_strength=0.35,
    )
    white = material("Scoreboard_Lettering", COLORS["line"], roughness=0.55)
    cube("Scoreboard_Frame", (0.0, 0.0, 11.5), (25.0, 2.1, 17.0), steel, bevel=0.45)
    cube("Scoreboard_Main_Screen", (0.0, -1.12, 12.1), (22.4, 0.22, 12.8), screen, bevel=0.18)
    cube("Scoreboard_Header", (0.0, -1.26, 18.7), (22.4, 0.16, 1.2), blue, bevel=0.08)
    text_label("Scoreboard_MCG_Label", "MCG", (0.0, -1.42, 18.72), 0.92, white)
    for x in (-8.0, 8.0):
        cube(f"Scoreboard_Support_{x:+.0f}", (x, 0.8, 4.0), (1.2, 1.2, 8.0), steel, bevel=0.12)
    set_parent(previous)
    return root


def build_gate(
    name: str = "MCG_Gate_Module",
    *,
    parent: bpy.types.Object | None = None,
) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    concrete = material("Gate_Concrete", COLORS["concrete_light"], roughness=0.86, texture_scale=7.0, bump_strength=0.20)
    steel = material("Gate_Steel", COLORS["steel"], roughness=0.34, metallic=0.70)
    red = material("Gate_Red", COLORS["red"], roughness=0.48)
    white = material("Gate_White", COLORS["line"], roughness=0.58)
    for x in (-5.6, 5.6):
        cube(f"Gate_Pier_{x:+.0f}", (x, 0.0, 4.5), (1.3, 2.0, 9.0), concrete, bevel=0.18)
    cube("Gate_Header_Beam", (0.0, 0.0, 8.7), (12.5, 2.1, 1.3), red, bevel=0.18)
    for index, x in enumerate((-4.2, -1.4, 1.4, 4.2), start=1):
        cube(f"Gate_Turnstile_Post_{index}", (x, -0.4, 2.3), (0.18, 0.18, 4.6), steel)
        cylinder(f"Gate_Turnstile_Rotor_{index}", (x, -0.55, 1.4), 0.85, 0.10, steel, vertices=10, rotation=(math.pi / 2.0, 0.0, 0.0))
    text_label("Gate_Identity", "GATE 3", (0.0, -1.12, 8.75), 1.05, white)
    set_parent(previous)
    return root


def build_tree(name: str, location: tuple[float, float, float], *, parent: bpy.types.Object) -> bpy.types.Object:
    root = make_root(name, parent=parent, location=location)
    previous = set_parent(root)
    trunk = material("Park_Tree_Trunk", COLORS["tree_trunk"], roughness=0.94, texture_scale=4.0, bump_strength=0.20)
    leaf = material("Park_Eucalyptus_Foliage", COLORS["tree_leaf"], roughness=0.90, texture_scale=3.0, bump_strength=0.14)
    cylinder("Tree_Trunk", (0.0, 0.0, 3.2), 0.42, 6.4, trunk, vertices=10)
    for index, offset in enumerate(((-1.6, 0.2, 6.4), (1.3, 0.4, 6.8), (0.0, -1.2, 7.5), (0.2, 1.2, 8.0)), start=1):
        sphere(f"Tree_Canopy_{index}", offset, (2.5, 2.0, 1.8), leaf)
    set_parent(previous)
    return root


def build_park_apron(name: str = "MCG_Yarra_Park_Apron_Module", *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    grass = material("Yarra_Park_Grass", COLORS["grass_a"], roughness=0.94, texture_scale=1.6, bump_strength=0.16)
    paving = material("MCG_Pedestrian_Paving", COLORS["paving"], roughness=0.90, texture_scale=7.0, bump_strength=0.15)
    asphalt = material("MCG_Service_Road", COLORS["asphalt"], roughness=0.92, texture_scale=8.0, bump_strength=0.14)
    elliptical_prism("Yarra_Park_Landscape_Pad", 164.0, 147.0, 1.2, -0.6, grass)
    annular_sector("Stadium_Pedestrian_Apron", 134.0, 120.0, 151.0, 136.0, 0.0, math.tau, 0.08, 0.08, 0.16, paving, segments=96)
    annular_sector("Stadium_Service_Road", 151.0, 136.0, 158.0, 143.0, 0.0, math.tau, 0.03, 0.03, 0.12, asphalt, segments=96)
    for index, theta in enumerate(math.radians(value) for value in (18, 42, 72, 104, 136, 164, 198, 228, 258, 292, 322, 344)):
        location = ellipse_point(160.0, 144.0, theta, 0.0)
        build_tree(f"Yarra_Park_Tree_{index + 1:02d}", location, parent=root)
    set_parent(previous)
    return root


def build_mcg_assembly() -> bpy.types.Object:
    mcg = make_root("Melbourne_Cricket_Ground_Assembly")
    build_park_apron(parent=mcg)
    build_field(parent=mcg)
    for quadrant, (start, end) in enumerate(((-45.0, 45.0), (45.0, 135.0), (135.0, 225.0), (225.0, 315.0)), start=1):
        build_stand_quadrant(f"MCG_Stand_Quadrant_{quadrant}", parent=mcg, start_deg=start, end_deg=end)
        build_roof_quadrant(f"MCG_Roof_Quadrant_{quadrant}", parent=mcg, start_deg=start, end_deg=end)
        build_facade_quadrant(f"MCG_External_Facade_Quadrant_{quadrant}", parent=mcg, start_deg=start, end_deg=end)

    # Official MCG arrangement: six 85 m towers around the bowl.
    for index, angle_deg in enumerate((18.0, 78.0, 138.0, 198.0, 258.0, 318.0), start=1):
        theta = math.radians(angle_deg)
        location = ellipse_point(145.0, 130.0, theta, 0.0)
        tower = build_light_tower(f"MCG_85m_Light_Tower_{index}", parent=mcg)
        tower.location = location
        tower.rotation_euler.z = theta + math.pi / 2.0

    for index, (location, rotation_z) in enumerate((((-112.0, 0.0, 0.0), -math.pi / 2.0), ((112.0, 0.0, 0.0), math.pi / 2.0)), start=1):
        board = build_scoreboard(f"MCG_Scoreboard_{index}", parent=mcg)
        board.location = location
        board.rotation_euler.z = rotation_z

    for index, angle_deg in enumerate((270.0, 0.0, 90.0, 180.0), start=1):
        theta = math.radians(angle_deg)
        gate = build_gate(f"MCG_Gate_{index}", parent=mcg)
        gate.location = ellipse_point(151.0, 136.0, theta, 0.0)
        gate.rotation_euler.z = theta + math.pi / 2.0

    # South-side identity lettering reads clearly in the principal preview.
    previous = set_parent(mcg)
    white = material("MCG_Facade_Lettering", COLORS["line"], roughness=0.56)
    text_label(
        "Melbourne_Cricket_Ground_Facade_Lettering",
        "MELBOURNE CRICKET GROUND",
        (0.0, -119.2, 29.0),
        3.6,
        white,
    )
    set_parent(previous)
    return mcg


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
    ground = material("Preview_Ground", (0.39, 0.45, 0.45, 1.0), roughness=0.96, texture_scale=3.0, bump_strength=0.08)
    cube("Preview_Ground", (0.0, 0.0, -2.2), (ground_size[0], ground_size[1], 3.0), ground, bevel=0.7)
    set_parent(previous)

    scene = bpy.context.scene
    world = scene.world or bpy.data.worlds.new("Studio_World")
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = COLORS["sky"]
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.68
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

    bpy.ops.object.light_add(type="AREA", location=(150.0, -180.0, 260.0))
    key = bpy.context.object
    key.name = "Preview_Key"
    key.data.energy = 5200
    key.data.shape = "DISK"
    key.data.size = 80.0
    look_at(key, target)

    bpy.ops.object.light_add(type="AREA", location=(-170.0, 80.0, 150.0))
    fill = bpy.context.object
    fill.name = "Preview_Fill"
    fill.data.energy = 2500
    fill.data.size = 90.0
    look_at(fill, target)

    bpy.ops.render.render(write_still=True)
    print(f"rendered {filepath}")


def export_standalone_modules() -> None:
    builders = [
        ("mcg-field", lambda: build_field()),
        ("mcg-stand-quadrant", lambda: build_stand_quadrant()),
        ("mcg-roof-quadrant", lambda: build_roof_quadrant()),
        ("mcg-external-facade-quadrant", lambda: build_facade_quadrant()),
        ("mcg-85m-light-tower", lambda: build_light_tower()),
        ("mcg-scoreboard", lambda: build_scoreboard()),
        ("mcg-gate", lambda: build_gate()),
        ("mcg-yarra-park-apron", lambda: build_park_apron()),
    ]
    for stem, builder in builders:
        cleanup()
        root = builder()
        export_entity(root, stem)


def build_complete_asset() -> None:
    cleanup()
    mcg = build_mcg_assembly()
    export_entity(mcg, "melbourne-cricket-ground")
    setup_preview(
        OUT / "melbourne-cricket-ground.png",
        camera_location=(310.0, -360.0, 270.0),
        target=(0.0, 0.0, 25.0),
        ortho_scale=390.0,
        ground_size=(350.0, 315.0),
    )


def build_field_bowl_preview() -> None:
    cleanup()
    build_mcg_assembly()
    setup_preview(
        OUT / "melbourne-cricket-ground-field-bowl-preview.png",
        camera_location=(245.0, -275.0, 215.0),
        target=(0.0, 0.0, 17.0),
        ortho_scale=275.0,
        ground_size=(340.0, 305.0),
    )


def build_exterior_detail_preview() -> None:
    cleanup()
    preview = make_root("MCG_Exterior_Detail_Preview")
    stand = build_stand_quadrant(parent=preview, start_deg=225.0, end_deg=315.0)
    stand.location = (0.0, 0.0, 0.0)
    facade = build_facade_quadrant(parent=preview, start_deg=225.0, end_deg=315.0)
    facade.location = (0.0, 0.0, 0.0)
    roof = build_roof_quadrant(parent=preview, start_deg=225.0, end_deg=315.0)
    roof.location = (0.0, 0.0, 0.0)
    tower = build_light_tower(parent=preview)
    tower.location = (-85.0, -112.0, 0.0)
    # Turn the head toward this inspection camera so the 48-lamp grid is legible.
    tower.rotation_euler.z = math.radians(55.0)
    gate = build_gate(parent=preview)
    gate.location = (0.0, -136.0, 0.0)
    setup_preview(
        OUT / "melbourne-cricket-ground-exterior-detail-preview.png",
        camera_location=(240.0, -340.0, 160.0),
        target=(0.0, -93.0, 35.0),
        ortho_scale=285.0,
        ground_size=(320.0, 250.0),
        resolution=(1500, 1000),
    )


def build_exploded_preview() -> None:
    cleanup()
    preview = make_root("MCG_Modular_Exploded_Preview")
    field = build_field(parent=preview)
    field.location = (-95.0, 18.0, 0.0)
    stand = build_stand_quadrant(parent=preview)
    stand.location = (70.0, 20.0, 0.0)
    roof = build_roof_quadrant(parent=preview)
    roof.location = (70.0, 20.0, 18.0)
    tower = build_light_tower(parent=preview)
    tower.location = (145.0, -78.0, 0.0)
    scoreboard = build_scoreboard(parent=preview)
    scoreboard.location = (18.0, -92.0, 0.0)
    gate = build_gate(parent=preview)
    gate.location = (-52.0, -88.0, 0.0)
    setup_preview(
        OUT / "melbourne-cricket-ground-modular-exploded-preview.png",
        camera_location=(370.0, -440.0, 310.0),
        target=(10.0, -12.0, 25.0),
        ortho_scale=435.0,
        ground_size=(440.0, 350.0),
    )


def main() -> None:
    export_standalone_modules()
    build_complete_asset()
    build_field_bowl_preview()
    build_exterior_detail_preview()
    build_exploded_preview()


if __name__ == "__main__":
    main()
