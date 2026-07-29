"""Build modular Melbourne E class Route 109 tram and track assets.

The supplied visual target is E class tram 6007: a Melbourne-built Bombardier
Flexity Swift with three articulated sections and four bogies. Every major
system is kept under its own named root and can also be exported independently.

Coordinate contract:
  - Blender units are metres
  - tram forward axis is +X
  - vehicle centreline is Y=0
  - top of rail / wheel contact plane is Z=0

Run with:
  /Applications/Blender.app/Contents/MacOS/Blender \
    --background --factory-startup \
    --python scripts/blender/build_melbourne_e_class_assets.py
"""

from __future__ import annotations

import math
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "melbourne" / "entities"
OUT.mkdir(parents=True, exist_ok=True)

TRAM_LENGTH = 33.45
TRAM_WIDTH = 2.65
TRAM_ROOF_HEIGHT = 3.65
CENTRE_MODULE_LENGTH = 8.75
ARTICULATION_LENGTH = 0.75
END_MODULE_LENGTH = (TRAM_LENGTH - CENTRE_MODULE_LENGTH - 2 * ARTICULATION_LENGTH) / 2
TRACK_MODULE_LENGTH = 12.0
TRACK_GAUGE = 1.435
RAIL_HEAD_WIDTH = 0.08
RAIL_CENTRE_SPACING = TRACK_GAUGE + RAIL_HEAD_WIDTH

MATERIALS: dict[str, bpy.types.Material] = {}
ACTIVE_PARENT: bpy.types.Object | None = None


COLORS = {
    "studio": (0.47, 0.64, 0.72, 1.0),
    "body_white": (0.82, 0.84, 0.82, 1.0),
    "body_grey": (0.38, 0.42, 0.42, 1.0),
    "roof_green": (0.08, 0.58, 0.22, 1.0),
    "green_mid": (0.04, 0.43, 0.20, 1.0),
    "green_dark": (0.015, 0.27, 0.15, 1.0),
    "green_light": (0.20, 0.70, 0.31, 1.0),
    "door_yellow": (0.86, 0.92, 0.03, 1.0),
    "glass": (0.012, 0.035, 0.047, 1.0),
    "glass_soft": (0.035, 0.075, 0.082, 1.0),
    "rubber": (0.018, 0.022, 0.023, 1.0),
    "steel": (0.18, 0.20, 0.20, 1.0),
    "rail": (0.33, 0.35, 0.34, 1.0),
    "concrete": (0.44, 0.45, 0.43, 1.0),
    "concrete_dark": (0.20, 0.21, 0.20, 1.0),
    "amber": (1.0, 0.28, 0.015, 1.0),
    "red": (0.72, 0.015, 0.01, 1.0),
    "warm_white": (1.0, 0.91, 0.68, 1.0),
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
    roughness: float = 0.55,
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
) -> bpy.types.Object:
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)
    root.empty_display_type = "ARROWS"
    root.empty_display_size = 0.55
    root.parent = parent
    root.location = location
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
        edge = obj.modifiers.new("manufactured edge radius", "BEVEL")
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
    edge = obj.modifiers.new("machined edge", "BEVEL")
    edge.width = min(radius * 0.08, 0.025)
    edge.segments = 2
    return obj


def sphere(
    name: str,
    location: tuple[float, float, float],
    scale: tuple[float, float, float],
    mat: bpy.types.Material,
) -> bpy.types.Object:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=10, location=location)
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
        edge = obj.modifiers.new("formed panel radius", "BEVEL")
        edge.width = bevel
        edge.segments = 3
    return obj


def side_panel(
    name: str,
    x: float,
    z: float,
    length: float,
    height: float,
    mat: bpy.types.Material,
    *,
    y_offset: float = 0.0,
    depth: float = 0.026,
    bevel: float = 0.012,
) -> None:
    for side in (-1, 1):
        cube(
            f"{name}_{'Left' if side < 0 else 'Right'}",
            (x, side * (TRAM_WIDTH / 2 + y_offset), z),
            (length, depth, height),
            mat,
            bevel=bevel,
        )


def side_polygon(
    name: str,
    points: list[tuple[float, float]],
    mat: bpy.types.Material,
    *,
    y_offset: float = 0.022,
) -> None:
    for side in (-1, 1):
        y = side * (TRAM_WIDTH / 2 + y_offset)
        vertices = [(x, y, z) for x, z in points]
        order = tuple(range(len(points))) if side > 0 else tuple(reversed(range(len(points))))
        mesh_object(f"{name}_{'Left' if side < 0 else 'Right'}", vertices, [order], mat)


def add_panel_seams(name: str, x_min: float, x_max: float, spacing: float) -> None:
    seam = material("Panel_Seam", (0.08, 0.10, 0.10, 1.0), roughness=0.7)
    x = x_min + spacing
    index = 1
    while x < x_max - 0.1:
        side_panel(f"{name}_Vertical_Seam_{index}", x, 1.00, 0.018, 0.54, seam, y_offset=0.024, depth=0.012)
        x += spacing
        index += 1


def add_network_livery(name: str, x_min: float, x_max: float, *, top: bool) -> None:
    greens = [
        material("Network_Green_Light", COLORS["green_light"], roughness=0.44),
        material("Network_Green_Mid", COLORS["green_mid"], roughness=0.47),
        material("Network_Green_Dark", COLORS["green_dark"], roughness=0.50),
    ]
    line = material("Network_Line", (0.78, 0.86, 0.76, 1.0), roughness=0.5)
    node = material("Network_Node", (0.94, 0.96, 0.91, 1.0), roughness=0.4)
    z_low, z_high = (2.91, 3.52) if top else (0.75, 1.34)
    span = x_max - x_min
    cuts = [x_min, x_min + span * 0.28, x_min + span * 0.55, x_min + span * 0.78, x_max]
    mids = [
        (cuts[0], z_low),
        (cuts[1], z_high),
        (cuts[2], z_low + (z_high - z_low) * 0.58),
        (cuts[3], z_high),
        (cuts[4], z_low),
    ]
    polygons = [
        [(cuts[0], z_low), (cuts[0], z_high), mids[1], mids[2]],
        [(cuts[0], z_low), mids[2], (cuts[2], z_low)],
        [mids[1], (cuts[2], z_high), mids[2]],
        [mids[2], (cuts[2], z_high), mids[3]],
        [mids[2], mids[3], (cuts[4], z_low), (cuts[2], z_low)],
        [mids[3], (cuts[4], z_high), (cuts[4], z_low)],
    ]
    for index, polygon in enumerate(polygons):
        side_polygon(f"{name}_Tile_{index + 1}", polygon, greens[index % len(greens)], y_offset=0.027)
    for side in (-1, 1):
        y = side * (TRAM_WIDTH / 2 + 0.034)
        for index in range(len(mids) - 1):
            a = mids[index]
            b = mids[index + 1]
            rod_between(f"{name}_Line_{side:+d}_{index}", (a[0], y, a[1]), (b[0], y, b[1]), 0.012, line)
        for index, point in enumerate(mids[1:-1], start=1):
            sphere(f"{name}_Node_{side:+d}_{index}", (point[0], y, point[1]), (0.045, 0.016, 0.045), node)


SEGMENTS = {
    "0": "abcedf",
    "1": "bc",
    "2": "abdeg",
    "3": "abcdg",
    "4": "bcfg",
    "5": "acdfg",
    "6": "acdefg",
    "7": "abc",
    "8": "abcdefg",
    "9": "abcdfg",
}


def add_front_digit(name: str, digit: str, x: float, y: float, z: float, facing: int) -> None:
    amber = material(
        "Destination_LED",
        COLORS["amber"],
        roughness=0.2,
        emission=COLORS["amber"],
        emission_strength=2.5,
    )
    horizontal = {"a": (0.0, 0.24), "g": (0.0, 0.0), "d": (0.0, -0.24)}
    vertical = {"f": (-0.13, 0.13), "b": (0.13, 0.13), "e": (-0.13, -0.13), "c": (0.13, -0.13)}
    for segment in SEGMENTS[digit]:
        if segment in horizontal:
            y_offset, z_offset = horizontal[segment]
            dimensions = (0.024, 0.19, 0.042)
        else:
            y_offset, z_offset = vertical[segment]
            dimensions = (0.024, 0.042, 0.18)
        cube(
            f"{name}_{segment}",
            (x + facing * 0.02, y + y_offset, z + z_offset),
            dimensions,
            amber,
            bevel=0.008,
        )


def add_side_digit(
    name: str,
    digit: str,
    x: float,
    y: float,
    z: float,
    side: int,
    mat: bpy.types.Material,
    *,
    scale: float,
) -> None:
    horizontal = {"a": (0.0, 0.24), "g": (0.0, 0.0), "d": (0.0, -0.24)}
    vertical = {"f": (-0.13, 0.13), "b": (0.13, 0.13), "e": (-0.13, -0.13), "c": (0.13, -0.13)}
    for segment in SEGMENTS[digit]:
        if segment in horizontal:
            x_offset, z_offset = horizontal[segment]
            dimensions = (0.20 * scale, 0.022, 0.045 * scale)
        else:
            x_offset, z_offset = vertical[segment]
            dimensions = (0.045 * scale, 0.022, 0.19 * scale)
        cube(
            f"{name}_{segment}_{side:+d}",
            (x + x_offset * scale, y + side * 0.018, z + z_offset * scale),
            dimensions,
            mat,
            bevel=0.006,
        )


def add_side_identity(name: str, facing: int) -> None:
    white = material(
        "Identity_White",
        (0.93, 0.95, 0.92, 1.0),
        roughness=0.30,
        emission=(0.93, 0.95, 0.92, 1.0),
        emission_strength=0.18,
    )
    amber = material(
        "Destination_LED",
        COLORS["amber"],
        roughness=0.2,
        emission=COLORS["amber"],
        emission_strength=2.5,
    )
    for side in (-1, 1):
        y = side * (TRAM_WIDTH / 2 + 0.058)
        fleet_start = 3.56 if facing > 0 else -4.48
        fleet_step = 0.27
        for index, digit in enumerate("6007"):
            add_side_digit(
                f"{name}_Fleet_{digit}_{index}",
                digit,
                fleet_start + index * fleet_step,
                y,
                1.74,
                side,
                white,
                scale=0.58,
            )
        route_start = -0.55
        route_step = 0.30
        for index, digit in enumerate("109"):
            add_side_digit(
                f"{name}_Route_{digit}_{index}",
                digit,
                route_start + index * route_step,
                y,
                2.55,
                side,
                amber,
                scale=0.66,
            )


def add_route_109_display(x: float, facing: int) -> None:
    black = material("Destination_Black", (0.002, 0.004, 0.004, 1.0), roughness=0.22)
    cube("Route_109_Display_Housing", (x, 0.0, 3.03), (0.04, 1.33, 0.46), black, bevel=0.045)
    y_positions = (-0.38, 0.0, 0.38) if facing > 0 else (0.38, 0.0, -0.38)
    for digit, y in zip("109", y_positions):
        add_front_digit(f"Route_{digit}_{y:+.2f}", digit, x, y, 3.03, facing)


def add_door(name: str, x: float) -> None:
    yellow = material("Door_Yellow", COLORS["door_yellow"], roughness=0.43)
    glass = material("Door_Glass", COLORS["glass_soft"], roughness=0.16, metallic=0.16)
    dark = material("Door_Rubber", COLORS["rubber"], roughness=0.78)
    side_panel(name + "_Frame", x, 1.82, 1.43, 2.34, yellow, y_offset=0.025, depth=0.055, bevel=0.025)
    side_panel(name + "_Glass", x, 2.06, 1.13, 1.65, glass, y_offset=0.055, depth=0.025, bevel=0.018)
    side_panel(name + "_CentreSeal", x, 1.83, 0.045, 2.20, dark, y_offset=0.073, depth=0.014, bevel=0.006)
    for side in (-1, 1):
        cube(
            f"{name}_Step_{side:+d}",
            (x, side * 1.38, 0.38),
            (1.28, 0.10, 0.13),
            dark,
            bevel=0.02,
        )


def add_window_divisions(name: str, x_min: float, x_max: float, count: int) -> None:
    dark = material("Window_Mullion", COLORS["rubber"], roughness=0.62)
    for index in range(1, count):
        x = x_min + (x_max - x_min) * index / count
        side_panel(f"{name}_Mullion_{index}", x, 2.19, 0.045, 1.48, dark, y_offset=0.043, depth=0.022, bevel=0.005)


def make_cab_shell(name: str, facing: int) -> None:
    white = material("Body_White", COLORS["body_white"], roughness=0.42)
    green = material("Cab_Roof_Green", COLORS["roof_green"], roughness=0.40)
    black = material("Cab_Black_Mask", COLORS["glass"], roughness=0.19, metallic=0.16)
    grey = material("Lower_Skirt_Grey", COLORS["body_grey"], roughness=0.57, metallic=0.08)

    # Each station has independent lower and upper X positions. The last two
    # stations create the E1's long raked windscreen instead of a bus-like
    # vertical end wall.
    stations = [
        (3.05 * facing, 3.05 * facing, TRAM_WIDTH / 2, 0.48, TRAM_ROOF_HEIGHT),
        (4.18 * facing, 4.06 * facing, 1.30, 0.50, 3.58),
        (5.28 * facing, 4.72 * facing, 1.16, 0.62, 3.43),
        ((END_MODULE_LENGTH / 2) * facing, 4.92 * facing, 0.92, 0.76, 3.27),
    ]
    vertices: list[tuple[float, float, float]] = []
    for x_bottom, x_top, half_width, z_bottom, z_top in stations:
        vertices.extend(
            [
                (x_bottom, -half_width, z_bottom),
                (x_bottom, half_width, z_bottom),
                (x_top, -half_width, z_top),
                (x_top, half_width, z_top),
            ]
        )
    faces: list[tuple[int, ...]] = []
    for index in range(len(stations) - 1):
        a = index * 4
        b = (index + 1) * 4
        faces.extend(
            [
                (a, b, b + 1, a + 1),
                (a + 2, a + 3, b + 3, b + 2),
                (a, a + 2, b + 2, b),
                (a + 1, b + 1, b + 3, a + 3),
            ]
        )
    faces.extend([(0, 1, 3, 2), (len(vertices) - 4, len(vertices) - 2, len(vertices) - 1, len(vertices) - 3)])
    mesh_object(name + "_White_Shell", vertices, faces, white, bevel=0.105)

    x_end = facing * (END_MODULE_LENGTH / 2)
    x_top = facing * 4.92
    x_bottom = x_end - facing * 0.015
    side_polygon(
        name + "_Front_Black_Mask",
        [
            (x_top - facing * 0.02, 3.30),
            (x_bottom - facing * 0.02, 0.92),
            (x_bottom - facing * 0.06, 0.76),
            (x_top - facing * 0.18, 3.38),
        ],
        black,
        y_offset=0.022,
    )

    # Broad sloped front mask and inset windscreen.
    front_vertices = [
        (x_bottom, -0.84, 0.92),
        (x_bottom, 0.84, 0.92),
        (x_top, -0.89, 3.30),
        (x_top, 0.89, 3.30),
    ]
    mesh_object(name + "_Front_Black_Mask", front_vertices, [(0, 2, 3, 1)], black, bevel=0.085)
    cab_glass = material("Cab_Glass", (0.035, 0.085, 0.105, 1.0), roughness=0.08, metallic=0.30)
    windscreen_vertices = [
        (x_bottom + facing * 0.018, -0.69, 1.29),
        (x_bottom + facing * 0.018, 0.69, 1.29),
        (x_top + facing * 0.018, -0.73, 2.80),
        (x_top + facing * 0.018, 0.73, 2.80),
    ]
    mesh_object(name + "_Windscreen", windscreen_vertices, [(0, 2, 3, 1)], cab_glass, bevel=0.055)

    # Green roof cap and grey lower aerodynamic skirt.
    cube(name + "_Green_Roof_Cap", (facing * 3.92, 0.0, 3.53), (1.72, 2.43, 0.18), green, bevel=0.10)
    side_polygon(
        name + "_Lower_Grey_Wedge",
        [
            (facing * 3.10, 0.49),
            (x_end, 0.76),
            (x_end, 0.96),
            (facing * 3.10, 0.73),
        ],
        grey,
        y_offset=0.01,
    )
    cube(name + "_Front_White_Bumper", (x_end + facing * 0.025, 0.0, 0.70), (0.10, 1.65, 0.26), white, bevel=0.09)

    add_route_109_display(x_top + facing * 0.028, facing)

    # E1's distinctive vertical arrays of circular lamps.
    lamp_white = material(
        "Cab_LED_White",
        COLORS["warm_white"],
        roughness=0.18,
        emission=COLORS["warm_white"],
        emission_strength=1.4,
    )
    lamp_red = material("Cab_LED_Red", COLORS["red"], roughness=0.22, emission=COLORS["red"], emission_strength=1.2)
    for side in (-1, 1):
        for index in range(9):
            z = 1.18 + index * 0.16
            rake = (z - 0.92) / (3.30 - 0.92)
            lamp_x = x_bottom * (1.0 - rake) + x_top * rake
            y = side * (0.77 + index * 0.012)
            sphere(
                f"{name}_Vertical_LED_{side:+d}_{index + 1}",
                (lamp_x + facing * 0.035, y, z),
                (0.026, 0.034, 0.034),
                lamp_white,
            )
        sphere(
            f"{name}_Tail_LED_{side:+d}",
            (x_bottom + facing * 0.04, side * 0.70, 0.99),
            (0.035, 0.055, 0.042),
            lamp_red,
        )

    # Twin windscreen wipers.
    wiper = material("Wiper_Black", COLORS["rubber"], roughness=0.52)
    for side in (-1, 1):
        rod_between(
            f"{name}_Wiper_{side:+d}",
            (x_bottom + facing * 0.052, side * 0.14, 1.35),
            (x_top + facing * 0.052, side * 0.54, 2.43),
            0.018,
            wiper,
        )

    # Cab-side triangular glazing and mirror pods.
    for side in (-1, 1):
        y = side * (TRAM_WIDTH / 2 + 0.025)
        points = [
            (facing * 3.08, y, 1.47),
            (facing * 4.62, y, 1.42),
            (facing * 5.22, y, 2.86),
            (facing * 3.08, y, 2.88),
        ]
        mesh_object(f"{name}_Side_Cab_Glass_{side:+d}", points, [(0, 1, 2, 3)], black, bevel=0.025)
        sphere(
            f"{name}_Mirror_Pod_{side:+d}",
            (facing * 4.32, side * 1.44, 2.76),
            (0.13, 0.11, 0.15),
            white,
        )


def add_body_base(name: str, length: float) -> None:
    white = material("Body_White", COLORS["body_white"], roughness=0.42)
    grey = material("Lower_Skirt_Grey", COLORS["body_grey"], roughness=0.57, metallic=0.08)
    roof = material("Roof_Green", COLORS["roof_green"], roughness=0.45)
    glass = material("Passenger_Glass", COLORS["glass"], roughness=0.13, metallic=0.20)
    interior = material("Interior_Shadow", (0.07, 0.09, 0.09, 1.0), roughness=0.72)

    cube(name + "_Interior", (0.0, 0.0, 1.94), (length - 0.12, 2.35, 2.43), interior, bevel=0.12)
    cube(name + "_Body", (0.0, 0.0, 1.92), (length, TRAM_WIDTH, 2.95), white, bevel=0.16)
    cube(name + "_Skirt", (0.0, 0.0, 0.58), (length - 0.06, 2.57, 0.48), grey, bevel=0.08)
    cube(name + "_Roof", (0.0, 0.0, 3.53), (length - 0.10, 2.48, 0.22), roof, bevel=0.10)
    side_panel(name + "_Window_Band", 0.0, 2.18, length - 0.05, 1.49, glass, y_offset=0.016, depth=0.035, bevel=0.025)
    side_panel(name + "_White_Sill", 0.0, 1.20, length - 0.08, 0.40, white, y_offset=0.020, depth=0.035, bevel=0.015)
    add_panel_seams(name, -length / 2, length / 2, 1.35)


def add_interior_details(name: str, x_positions: list[float]) -> None:
    yellow = material("Interior_Handrail_Yellow", COLORS["door_yellow"], roughness=0.35, metallic=0.18)
    seat = material("Interior_Seat_Green", COLORS["green_mid"], roughness=0.72)
    for index, x in enumerate(x_positions, start=1):
        cylinder(f"{name}_Handrail_{index}", (x, 0.0, 1.88), 0.022, 1.72, yellow, vertices=10)
        for side in (-1, 1):
            cube(
                f"{name}_Seat_{index}_{side:+d}",
                (x + 0.23, side * 0.82, 0.87),
                (0.42, 0.40, 0.54),
                seat,
                bevel=0.07,
            )


def build_end_module(name: str, facing: int, *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    body_length = END_MODULE_LENGTH - 2.55
    body_centre = -facing * 1.27
    white = material("Body_White", COLORS["body_white"], roughness=0.42)
    glass = material("Passenger_Glass", COLORS["glass"], roughness=0.13, metallic=0.20)
    grey = material("Lower_Skirt_Grey", COLORS["body_grey"], roughness=0.57)
    roof = material("Roof_Green", COLORS["roof_green"], roughness=0.45)

    cube(name + "_Interior", (body_centre, 0.0, 1.94), (body_length - 0.12, 2.35, 2.43), material("Interior_Shadow", (0.07, 0.09, 0.09, 1.0), roughness=0.72), bevel=0.12)
    cube(name + "_Body", (body_centre, 0.0, 1.92), (body_length, TRAM_WIDTH, 2.95), white, bevel=0.16)
    cube(name + "_Skirt", (body_centre, 0.0, 0.58), (body_length - 0.04, 2.57, 0.48), grey, bevel=0.08)
    cube(name + "_Roof", (body_centre, 0.0, 3.53), (body_length - 0.08, 2.48, 0.22), roof, bevel=0.10)
    side_panel(name + "_Window_Band", body_centre, 2.18, body_length - 0.03, 1.49, glass, y_offset=0.016, depth=0.035, bevel=0.025)
    side_panel(name + "_White_Sill", body_centre, 1.20, body_length - 0.06, 0.40, white, y_offset=0.020, depth=0.035, bevel=0.015)

    make_cab_shell(name + "_Cab", facing)
    door_x = -facing * 1.55
    add_door(name + "_Passenger_Door", door_x)
    add_side_identity(name, facing)
    add_window_divisions(name, -END_MODULE_LENGTH / 2 + 0.35, END_MODULE_LENGTH / 2 - 2.70, 5)
    if facing > 0:
        add_network_livery(name + "_Upper_Network", -END_MODULE_LENGTH / 2 + 0.20, 2.80, top=True)
        add_network_livery(name + "_Lower_Network", -0.10, 3.10, top=False)
    else:
        add_network_livery(name + "_Upper_Network", -2.80, END_MODULE_LENGTH / 2 - 0.20, top=True)
        add_network_livery(name + "_Lower_Network", -3.10, 0.10, top=False)
    add_interior_details(name, [-facing * 3.7, -facing * 0.25, facing * 1.65])
    add_panel_seams(name, -END_MODULE_LENGTH / 2, END_MODULE_LENGTH / 2 - 2.7, 1.35)
    set_parent(previous)
    return root


def build_centre_module(name: str, *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    add_body_base(name, CENTRE_MODULE_LENGTH)
    add_door(name + "_Passenger_Door_A", -2.12)
    add_door(name + "_Passenger_Door_B", 2.12)
    add_window_divisions(name, -CENTRE_MODULE_LENGTH / 2 + 0.25, CENTRE_MODULE_LENGTH / 2 - 0.25, 7)
    add_network_livery(name + "_Upper_Network", -CENTRE_MODULE_LENGTH / 2 + 0.15, CENTRE_MODULE_LENGTH / 2 - 0.15, top=True)
    add_network_livery(name + "_Lower_Network", -1.18, 1.18, top=False)
    add_interior_details(name, [-3.2, -1.05, 1.05, 3.2])
    set_parent(previous)
    return root


def build_articulation(name: str, *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    rubber = material("Articulation_Rubber", (0.045, 0.052, 0.052, 1.0), roughness=0.88)
    rib = material("Articulation_Rib", (0.13, 0.15, 0.15, 1.0), roughness=0.68)
    steel = material("Turntable_Steel", COLORS["steel"], roughness=0.52, metallic=0.28)
    cube(name + "_Bellows_Core", (0.0, 0.0, 1.94), (ARTICULATION_LENGTH, 2.43, 2.84), rubber, bevel=0.12)
    for index in range(9):
        x = -ARTICULATION_LENGTH / 2 + 0.05 + index * (ARTICULATION_LENGTH - 0.10) / 8
        for side in (-1, 1):
            cube(f"{name}_Side_Rib_{index + 1}_{side:+d}", (x, side * 1.235, 1.96), (0.024, 0.045, 2.68), rib, bevel=0.005)
        cube(f"{name}_Roof_Rib_{index + 1}", (x, 0.0, 3.40), (0.024, 2.36, 0.05), rib, bevel=0.005)
    cylinder(name + "_Floor_Turntable", (0.0, 0.0, 0.49), 1.12, 0.10, steel, vertices=40)
    set_parent(previous)
    return root


def build_bogie(name: str, *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    steel = material("Bogie_Steel", COLORS["steel"], roughness=0.43, metallic=0.58)
    rubber = material("Wheel_Tread", COLORS["rubber"], roughness=0.34, metallic=0.30)
    spring = material("Suspension_Spring", (0.12, 0.14, 0.14, 1.0), roughness=0.42, metallic=0.48)
    cube(name + "_Frame", (0.0, 0.0, 0.47), (2.08, 1.72, 0.30), steel, bevel=0.09)
    for axle_index, axle_x in enumerate((-0.72, 0.72), start=1):
        rod_between(f"{name}_Axle_{axle_index}", (axle_x, -1.02, 0.34), (axle_x, 1.02, 0.34), 0.065, steel)
        for side in (-1, 1):
            cylinder(
                f"{name}_Wheel_{axle_index}_{side:+d}",
                (axle_x, side * 1.19, 0.34),
                0.34,
                0.16,
                rubber,
                vertices=32,
                rotation=(math.pi / 2, 0.0, 0.0),
            )
            cylinder(
                f"{name}_Hub_{axle_index}_{side:+d}",
                (axle_x, side * 1.29, 0.34),
                0.14,
                0.04,
                steel,
                vertices=24,
                rotation=(math.pi / 2, 0.0, 0.0),
            )
    for x in (-0.45, 0.45):
        for side in (-1, 1):
            cylinder(
                f"{name}_Suspension_{x:+.2f}_{side:+d}",
                (x, side * 0.71, 0.76),
                0.10,
                0.34,
                spring,
                vertices=14,
            )
    set_parent(previous)
    return root


def build_pantograph(name: str, *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    steel = material("Pantograph_Steel", COLORS["steel"], roughness=0.28, metallic=0.76)
    red = material("Pantograph_Insulator", (0.52, 0.035, 0.02, 1.0), roughness=0.46)
    carbon = material("Pantograph_Carbon", COLORS["rubber"], roughness=0.53, metallic=0.30)
    cube(name + "_Base", (0.0, 0.0, 0.08), (1.52, 0.96, 0.14), steel, bevel=0.035)
    for x in (-0.52, 0.52):
        cylinder(f"{name}_Insulator_{x:+.2f}", (x, 0.0, 0.24), 0.085, 0.24, red, vertices=14)
    rod_between(name + "_Lower_A", (-0.56, -0.29, 0.34), (0.03, -0.29, 0.99), 0.035, steel)
    rod_between(name + "_Lower_B", (0.56, 0.29, 0.34), (0.03, 0.29, 0.99), 0.035, steel)
    rod_between(name + "_Upper_A", (0.03, -0.29, 0.99), (0.54, 0.0, 1.68), 0.035, steel)
    rod_between(name + "_Upper_B", (0.03, 0.29, 0.99), (-0.54, 0.0, 1.68), 0.035, steel)
    rod_between(name + "_Head_Bar", (-0.54, 0.0, 1.68), (0.54, 0.0, 1.68), 0.035, steel)
    cube(name + "_Contact_Strip", (0.0, 0.0, 1.75), (0.13, 1.80, 0.055), carbon, bevel=0.014)
    set_parent(previous)
    return root


def build_roof_equipment(parent: bpy.types.Object) -> bpy.types.Object:
    root = make_root("Roof_Equipment", parent=parent)
    previous = set_parent(root)
    casing = material("HVAC_Casing", (0.27, 0.31, 0.30, 1.0), roughness=0.66, metallic=0.12)
    vent = material("HVAC_Vent", (0.055, 0.065, 0.064, 1.0), roughness=0.72)
    for index, x in enumerate((-11.2, -6.4, 6.4, 11.2), start=1):
        cube(f"HVAC_{index}", (x, 0.0, 3.79), (2.35, 1.55, 0.27), casing, bevel=0.12)
        for slot in range(6):
            slot_x = x - 0.74 + slot * 0.30
            cube(f"HVAC_{index}_Vent_{slot + 1}", (slot_x, 0.0, 3.935), (0.13, 1.07, 0.025), vent, bevel=0.006)
    set_parent(previous)
    return root


def build_tram_assembly() -> bpy.types.Object:
    tram = make_root("Melbourne_E1_6007_Route_109_Tram")
    centre_half = CENTRE_MODULE_LENGTH / 2
    joint_x = centre_half + ARTICULATION_LENGTH / 2
    end_x = centre_half + ARTICULATION_LENGTH + END_MODULE_LENGTH / 2

    front = build_end_module("Front_Cab_Module", 1, parent=tram)
    front.location.x = end_x
    rear = build_end_module("Rear_Cab_Module", -1, parent=tram)
    rear.location.x = -end_x
    build_centre_module("Centre_Passenger_Module", parent=tram)

    articulation_front = build_articulation("Front_Articulation_Module", parent=tram)
    articulation_front.location.x = joint_x
    articulation_rear = build_articulation("Rear_Articulation_Module", parent=tram)
    articulation_rear.location.x = -joint_x

    for index, x in enumerate((-14.55, -3.45, 3.45, 14.55), start=1):
        bogie = build_bogie(f"Bogie_Module_{index}", parent=tram)
        bogie.location.x = x

    pantograph = build_pantograph("Pantograph_Module", parent=tram)
    pantograph.location.z = TRAM_ROOF_HEIGHT + 0.08
    build_roof_equipment(tram)
    return tram


def make_rail(name: str, y: float) -> None:
    rail = material("Rail_Steel", COLORS["rail"], roughness=0.26, metallic=0.80)
    cube(name + "_Foot", (0.0, y, -0.16), (TRACK_MODULE_LENGTH, 0.16, 0.06), rail, bevel=0.012)
    cube(name + "_Web", (0.0, y, -0.095), (TRACK_MODULE_LENGTH, 0.045, 0.14), rail, bevel=0.008)
    cube(name + "_Head", (0.0, y, -0.045), (TRACK_MODULE_LENGTH, RAIL_HEAD_WIDTH, 0.09), rail, bevel=0.018)


def build_single_rail(name: str, *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    make_rail(name, 0.0)
    set_parent(previous)
    return root


def build_track_slab(name: str, *, parent: bpy.types.Object | None = None) -> bpy.types.Object:
    root = make_root(name, parent=parent)
    previous = set_parent(root)
    concrete = material("Track_Concrete", COLORS["concrete"], roughness=0.94)
    dark = material("Rail_Channel", COLORS["concrete_dark"], roughness=0.88)
    cube(name + "_Concrete", (0.0, 0.0, -0.20), (TRACK_MODULE_LENGTH, 3.20, 0.36), concrete, bevel=0.035)
    for side in (-1, 1):
        y = side * RAIL_CENTRE_SPACING / 2
        cube(f"{name}_Rail_Channel_{side:+d}", (0.0, y, -0.01), (TRACK_MODULE_LENGTH, 0.28, 0.11), dark, bevel=0.015)
    for index, x in enumerate((-4.0, 0.0, 4.0), start=1):
        cube(f"{name}_Expansion_Joint_{index}", (x, 0.0, -0.008), (0.035, 3.05, 0.025), dark)
    set_parent(previous)
    return root


def build_track_module() -> bpy.types.Object:
    track = make_root("Melbourne_Embedded_Track_12m")
    build_track_slab("Concrete_Slab_Module", parent=track)
    for side in (-1, 1):
        rail = build_single_rail(f"Grooved_Rail_{'Left' if side < 0 else 'Right'}", parent=track)
        rail.location.y = side * RAIL_CENTRE_SPACING / 2
    steel = material("Track_Tie_Steel", COLORS["steel"], roughness=0.48, metallic=0.55)
    previous = set_parent(track)
    for index, x in enumerate((-4.5, -1.5, 1.5, 4.5), start=1):
        cube(
            f"Gauge_Tie_Bar_{index}",
            (x, 0.0, -0.07),
            (0.08, RAIL_CENTRE_SPACING, 0.045),
            steel,
            bevel=0.008,
        )
    set_parent(previous)
    return track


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
) -> None:
    global ACTIVE_PARENT
    previous = set_parent(None)
    ground = material("Studio_Ground", (0.35, 0.42, 0.43, 1.0), roughness=0.95)
    cube("Preview_Ground", (0.0, 0.0, -0.39), (ground_size[0], ground_size[1], 0.30), ground, bevel=0.15)
    set_parent(previous)

    scene = bpy.context.scene
    world = scene.world or bpy.data.worlds.new("Studio_World")
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = COLORS["studio"]
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.55
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1400
    scene.render.resolution_y = 900
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.filepath = str(filepath)
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.render.image_settings.color_depth = "8"

    bpy.ops.object.camera_add(location=camera_location)
    camera = bpy.context.object
    camera.name = "Preview_Camera"
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = ortho_scale
    look_at(camera, target)
    scene.camera = camera

    bpy.ops.object.light_add(type="AREA", location=(12.0, -16.0, 17.0))
    key = bpy.context.object
    key.name = "Preview_Key"
    key.data.energy = 1900
    key.data.shape = "DISK"
    key.data.size = 8.0
    look_at(key, target)

    bpy.ops.object.light_add(type="AREA", location=(-13.0, 8.0, 10.0))
    fill = bpy.context.object
    fill.name = "Preview_Fill"
    fill.data.energy = 850
    fill.data.size = 10.0
    look_at(fill, target)

    bpy.ops.render.render(write_still=True)
    print(f"rendered {filepath}")


def export_standalone_components() -> None:
    builders = [
        ("e-class-front-cab-module", lambda: build_end_module("Front_Cab_Module", 1)),
        ("e-class-rear-cab-module", lambda: build_end_module("Rear_Cab_Module", -1)),
        ("e-class-centre-passenger-module", lambda: build_centre_module("Centre_Passenger_Module")),
        ("e-class-articulation-module", lambda: build_articulation("Articulation_Module")),
        ("e-class-bogie-module", lambda: build_bogie("Bogie_Module")),
        ("e-class-pantograph-module", lambda: build_pantograph("Pantograph_Module")),
        ("embedded-track-concrete-slab-12m", lambda: build_track_slab("Concrete_Slab_Module")),
        ("embedded-track-grooved-rail-12m", lambda: build_single_rail("Grooved_Rail_Module")),
    ]
    for stem, builder in builders:
        cleanup()
        root = builder()
        export_entity(root, stem)


def build_tram_asset() -> None:
    cleanup()
    tram = build_tram_assembly()
    export_entity(tram, "e-class-6007-route-109-tram")
    setup_preview(
        OUT / "e-class-6007-route-109-tram.png",
        camera_location=(30.0, -31.0, 7.2),
        target=(0.0, 0.0, 1.70),
        ortho_scale=27.2,
        ground_size=(41.0, 10.0),
    )


def build_track_asset() -> None:
    cleanup()
    track = build_track_module()
    export_entity(track, "embedded-track-straight-12m")
    setup_preview(
        OUT / "embedded-track-straight-12m.png",
        camera_location=(12.0, -13.0, 8.0),
        target=(0.0, 0.0, -0.05),
        ortho_scale=13.0,
        ground_size=(15.0, 8.0),
    )


def build_assembly_preview() -> None:
    cleanup()
    preview = make_root("E_Class_Track_Alignment_Preview")
    for index, x in enumerate((-12.0, 0.0, 12.0), start=1):
        module = build_track_module()
        module.name = f"Track_Module_{index}"
        module.parent = preview
        module.location.x = x
    tram = build_tram_assembly()
    tram.parent = preview
    setup_preview(
        OUT / "e-class-6007-route-109-on-track-preview.png",
        camera_location=(30.0, -31.0, 7.2),
        target=(0.0, 0.0, 1.66),
        ortho_scale=27.2,
        ground_size=(41.0, 10.0),
    )


def build_exploded_preview() -> None:
    cleanup()
    preview = make_root("E_Class_Modular_Exploded_Preview")
    centre = build_centre_module("Centre_Passenger_Module", parent=preview)
    centre.location.z = 0.0
    front_joint = build_articulation("Front_Articulation_Module", parent=preview)
    front_joint.location = (5.1, 0.0, 0.0)
    rear_joint = build_articulation("Rear_Articulation_Module", parent=preview)
    rear_joint.location = (-5.1, 0.0, 0.0)
    front = build_end_module("Front_Cab_Module", 1, parent=preview)
    front.location = (12.3, 0.0, 0.0)
    rear = build_end_module("Rear_Cab_Module", -1, parent=preview)
    rear.location = (-12.3, 0.0, 0.0)
    for index, x in enumerate((-14.3, -3.4, 3.4, 14.3), start=1):
        bogie = build_bogie(f"Bogie_Module_{index}", parent=preview)
        bogie.location = (x, -3.1, 0.0)
    pantograph = build_pantograph("Pantograph_Module", parent=preview)
    pantograph.location = (0.0, 3.0, 0.0)
    setup_preview(
        OUT / "e-class-6007-modular-exploded-preview.png",
        camera_location=(29.0, -27.0, 15.0),
        target=(0.0, 0.0, 1.1),
        ortho_scale=27.5,
        ground_size=(43.0, 15.0),
    )


def build_cab_detail_preview() -> None:
    cleanup()
    build_tram_assembly()
    setup_preview(
        OUT / "e-class-6007-cab-detail-preview.png",
        camera_location=(25.5, -14.5, 5.6),
        target=(13.3, 0.0, 1.72),
        ortho_scale=9.4,
        ground_size=(17.0, 10.0),
    )


def main() -> None:
    export_standalone_components()
    build_tram_asset()
    build_track_asset()
    build_assembly_preview()
    build_exploded_preview()
    build_cab_detail_preview()


if __name__ == "__main__":
    main()
