"""Build CityBlocks city plates as real Blender scenes.

Run with:
  blender --background --python scripts/blender/build_city_assets.py

The Expo app consumes the rendered PNGs from assets/cities. This script is the
source of truth for the visible architecture; TypeScript no longer constructs
the buildings used by the app.
"""

from __future__ import annotations

import math
import os
import sys
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / "assets" / "cities"
OUT.mkdir(parents=True, exist_ok=True)


COLORS = {
    "sky": (0.41, 0.67, 0.82, 1),
    "plinth": (0.88, 0.88, 0.83, 1),
    "soil": (0.25, 0.20, 0.15, 1),
    "grass": (0.25, 0.47, 0.22, 1),
    "road": (0.19, 0.23, 0.23, 1),
    "road_line": (0.92, 0.77, 0.38, 1),
    "water": (0.06, 0.38, 0.52, 1),
    "brick": (0.70, 0.25, 0.16, 1),
    "brick_light": (0.84, 0.36, 0.21, 1),
    "cream": (0.90, 0.79, 0.62, 1),
    "limestone": (0.72, 0.69, 0.59, 1),
    "red_tile": (0.47, 0.16, 0.11, 1),
    "slate": (0.12, 0.16, 0.18, 1),
    "glass": (0.20, 0.55, 0.66, 1),
    "wood": (0.45, 0.25, 0.16, 1),
    "eucalyptus": (0.14, 0.34, 0.18, 1),
    "tram": (0.09, 0.36, 0.25, 1),
    "gold": (0.72, 0.48, 0.17, 1),
    "white": (0.94, 0.91, 0.82, 1),
}


CITY_CONFIGS = {
    "generic": {"theme": "generic", "hero": "civic", "water": False},
    "melbourne": {"theme": "melbourne", "hero": "flinders", "water": False},
    "tallinn": {"theme": "tallinn", "hero": "townhall", "water": False},
    "zurich": {"theme": "alpine", "hero": "grossmunster", "water": True},
    "basel": {"theme": "alpine", "hero": "minster", "water": True},
    "reykjavik": {"theme": "iceland", "hero": "hallgrim", "water": True},
    "geneva": {"theme": "alpine", "hero": "jet", "water": True},
    "santiago": {"theme": "santiago", "hero": "gran-torre", "water": False},
    "london": {"theme": "london", "hero": "big-ben", "water": True},
    "san-francisco": {"theme": "sanfran", "hero": "coit", "water": True},
    "nyc": {"theme": "nyc", "hero": "empire", "water": False},
    "amsterdam": {"theme": "amsterdam", "hero": "rijksmuseum", "water": True},
    "oslo": {"theme": "oslo", "hero": "opera", "water": True},
    "berlin": {"theme": "berlin", "hero": "brandenburg", "water": False},
}


MATERIALS: dict[str, bpy.types.Material] = {}


def rgba(color, value=1.0):
    return (color[0], color[1], color[2], value)


def material(name: str, color, *, roughness=0.72, metallic=0.0, texture=None):
    if name in MATERIALS:
        return MATERIALS[name]
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = color
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    nodes.clear()
    out = nodes.new("ShaderNodeOutputMaterial")
    shader = nodes.new("ShaderNodeBsdfPrincipled")
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Metallic"].default_value = metallic
    links.new(shader.outputs["BSDF"], out.inputs["Surface"])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.22
    bump.inputs["Distance"].default_value = 0.08
    links.new(bump.outputs["Normal"], shader.inputs["Normal"])
    if texture == "brick":
        brick = nodes.new("ShaderNodeTexBrick")
        brick.inputs["Color1"].default_value = rgba(color, 1)
        brick.inputs["Color2"].default_value = rgba(tuple(min(1, c * 0.66) for c in color), 1)
        brick.inputs["Mortar"].default_value = (0.08, 0.055, 0.04, 1)
        brick.inputs["Scale"].default_value = 7.0
        brick.inputs["Mortar Size"].default_value = 0.035
        links.new(brick.outputs["Color"], shader.inputs["Base Color"])
        links.new(brick.outputs["Fac"], bump.inputs["Height"])
    elif texture == "stone":
        noise = nodes.new("ShaderNodeTexNoise")
        noise.inputs["Scale"].default_value = 8.0
        noise.inputs["Detail"].default_value = 4.0
        ramp = nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = rgba(tuple(min(1, c * 0.7) for c in color), 1)
        ramp.color_ramp.elements[1].color = rgba(tuple(min(1, c * 1.14) for c in color), 1)
        links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
        links.new(ramp.outputs["Color"], shader.inputs["Base Color"])
        links.new(noise.outputs["Fac"], bump.inputs["Height"])
    elif texture == "wood":
        wave = nodes.new("ShaderNodeTexWave")
        wave.wave_type = "BANDS"
        wave.bands_direction = "X"
        wave.inputs["Scale"].default_value = 10.0
        wave.inputs["Distortion"].default_value = 4.0
        ramp = nodes.new("ShaderNodeValToRGB")
        ramp.color_ramp.elements[0].color = rgba(tuple(min(1, c * 0.6) for c in color), 1)
        ramp.color_ramp.elements[1].color = rgba(tuple(min(1, c * 1.25) for c in color), 1)
        links.new(wave.outputs["Color"], ramp.inputs["Fac"])
        links.new(ramp.outputs["Color"], shader.inputs["Base Color"])
        links.new(wave.outputs["Color"], bump.inputs["Height"])
    else:
        shader.inputs["Base Color"].default_value = color
    MATERIALS[name] = mat
    return mat


def get_material(name: str, color, **kwargs):
    return material(name, color, **kwargs)


def cube(name, location, dimensions, mat, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(location=location)
    obj = bpy.context.object
    obj.name = name
    obj.dimensions = dimensions
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if mat:
        obj.data.materials.append(mat)
    if bevel:
        mod = obj.modifiers.new("soft architectural edges", "BEVEL")
        mod.width = bevel
        mod.segments = 2
    return obj


def cylinder(name, location, radius, depth, mat, vertices=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=location)
    obj = bpy.context.object
    obj.name = name
    if mat:
        obj.data.materials.append(mat)
    bevel = obj.modifiers.new("edge softness", "BEVEL")
    bevel.width = min(radius * 0.12, 0.08)
    bevel.segments = 2
    return obj


def sphere(name, location, scale, mat):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=1, location=location)
    obj = bpy.context.object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if mat:
        obj.data.materials.append(mat)
    return obj


def prism_roof(name, x, y, width, depth, eave_z, pitch, ridge_axis, mat):
    x0, x1 = x - width / 2, x + width / 2
    y0, y1 = y - depth / 2, y + depth / 2
    if ridge_axis == "x":
        vertices = [(x0, y0, eave_z), (x1, y0, eave_z), (x1, y1, eave_z), (x0, y1, eave_z),
                    (x0, y, eave_z + pitch), (x1, y, eave_z + pitch)]
        faces = [(0, 1, 5, 4), (4, 5, 2, 3), (0, 4, 5, 1), (3, 2, 5, 4)]
    else:
        vertices = [(x0, y0, eave_z), (x1, y0, eave_z), (x1, y1, eave_z), (x0, y1, eave_z),
                    (x, y0, eave_z + pitch), (x, y1, eave_z + pitch)]
        faces = [(0, 4, 5, 3), (4, 1, 2, 5), (0, 1, 4), (3, 5, 2)]
    mesh = bpy.data.meshes.new(name + "Mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bevel = obj.modifiers.new("roof edge softness", "BEVEL")
    bevel.width = 0.025
    bevel.segments = 1
    return obj


def window(name, x, y, z, width, height, *, side=False, frame=None, glass=None):
    frame = frame or get_material("window-frame", COLORS["white"])
    glass = glass or get_material("window-glass", COLORS["glass"], roughness=0.24, metallic=0.1)
    if side:
        panel = cube(name + " Glass", (x, y, z), (0.035, width, height), glass, 0.012)
        cube(name + " Vertical Frame", (x - 0.025, y, z), (0.035, 0.045, height + 0.04), frame)
        cube(name + " Horizontal Frame", (x - 0.026, y, z), (0.035, width + 0.04, 0.045), frame)
        return panel
    panel = cube(name + " Glass", (x, y, z), (width, 0.035, height), glass, 0.012)
    cube(name + " Vertical Frame", (x, y - 0.025, z), (0.045, 0.035, height + 0.04), frame)
    cube(name + " Horizontal Frame", (x, y - 0.026, z), (width + 0.04, 0.035, 0.045), frame)
    return panel


def facade_windows(name, x, y, z0, width, depth, floors, style, seed):
    frame_color = COLORS["white"] if style not in {"warehouse", "artdeco", "london"} else COLORS["gold"]
    frame = get_material(name + " frame", frame_color)
    glass_color = (0.08, 0.18, 0.21, 1) if style in {"warehouse", "london", "artdeco"} else COLORS["glass"]
    glass = get_material(name + " glass", glass_color, roughness=0.24, metallic=0.08)
    cols = 1 + ((seed + floors) % 2) if style in {"amsterdam", "tallinn"} else 2
    for floor in range(floors):
        z = z0 + 0.33 + floor * 0.78
        for col in range(cols):
            px = x - width / 2 + width * (col + 0.5) / cols
            if style in {"amsterdam", "tallinn"} and floor == floors - 1 and col == cols - 1 and seed % 2:
                continue
            window_width = width / cols * (0.48 if style == "victorian" else 0.56)
            window(f"{name} front {floor}-{col}", px, y - depth / 2 - 0.028, z, window_width, 0.32, frame=frame, glass=glass)
            sill = get_material(name + " sills", COLORS["cream"] if style != "tallinn" else COLORS["limestone"])
            cube(f"{name} sill {floor}-{col}", (px, y - depth / 2 - 0.07, z - 0.2), (window_width + 0.10, 0.08, 0.05), sill, 0.012)
            if style in {"victorian", "london", "tallinn"}:
                cube(f"{name} lintel {floor}-{col}", (px, y - depth / 2 - 0.065, z + 0.2), (window_width + 0.08, 0.07, 0.06), frame, 0.01)
        side_cols = 1 if style in {"amsterdam", "tallinn"} else 2
        for col in range(side_cols):
            py = y - depth / 2 + depth * (col + 0.5) / side_cols
            window(f"{name} side {floor}-{col}", x + width / 2 + 0.028, py, z, depth / side_cols * 0.55, 0.32, side=True, frame=frame, glass=glass)
    door = get_material(name + " door", COLORS["wood"] if style not in {"artdeco", "london"} else COLORS["slate"], texture="wood")
    cube(name + " entry", (x, y - depth / 2 - 0.04, z0 + 0.3), (min(width * 0.25, 0.32), 0.08, 0.56), door, 0.018)
    if style in {"victorian", "london"}:
        cube(name + " stoop", (x, y - depth / 2 - 0.13, z0 + 0.08), (min(width * 0.42, 0.62), 0.32, 0.10), get_material(name + " stoop", COLORS["limestone"], texture="stone"), 0.02)
    if style in {"amsterdam", "warehouse"}:
        cube(name + " cornice", (x, y - depth / 2 - 0.055, z0 + floors * 0.78 + 0.04), (width + 0.16, 0.08, 0.10), frame, 0.018)
    # Projected corner pilasters and floor bands stop the sides reading as
    # unarticulated boxes. They are deliberately shallow, so the facades keep
    # their handmade miniature scale instead of becoming noisy.
    trim_color = COLORS["cream"] if style in {"victorian", "amsterdam", "london"} else COLORS["limestone"]
    trim = get_material(name + " facade trim", trim_color, roughness=0.84, texture="stone")
    for px in (x - width / 2, x + width / 2):
        cube(name + " front pilaster", (px, y - depth / 2 - 0.06, z0 + floors * 0.39), (0.10, 0.12, floors * 0.78 + 0.08), trim, 0.015)
    for floor in range(1, floors):
        cube(name + " front floor band", (x, y - depth / 2 - 0.065, z0 + floor * 0.78), (width + 0.09, 0.08, 0.055), trim, 0.01)


def add_balcony(name, x, y, width, depth, z, metal):
    cube(name + " balcony slab", (x, y - depth / 2 - 0.18, z), (width, 0.42, 0.08), metal, 0.018)
    rail_z = z + 0.24
    cube(name + " balcony rail", (x, y - depth / 2 - 0.38, rail_z), (width, 0.05, 0.05), metal, 0.01)
    for px in (x - width / 2 + 0.06, x, x + width / 2 - 0.06):
        cube(name + " balcony baluster", (px, y - depth / 2 - 0.38, z + 0.12), (0.035, 0.035, 0.28), metal, 0.008)


def make_sidewalk(name, x, y, width, depth, color=None):
    paving = get_material(name + " paving", color or COLORS["limestone"], roughness=0.9, texture="stone")
    cube(name, (x, y, 0.58), (width, depth, 0.10), paving, 0.018)


def make_tracks(name, x, y, length, axis="x"):
    rail = get_material(name + " rail", (0.16, 0.18, 0.17, 1), roughness=0.35, metallic=0.65)
    sleeper = get_material(name + " sleeper", COLORS["wood"], roughness=0.95)
    if axis == "x":
        for py in (y - 0.24, y + 0.24):
            cube(name + " rail", (x, py, 0.63), (length, 0.035, 0.035), rail)
        for px in [x - length / 2 + i * 0.45 for i in range(int(length / 0.45) + 1)]:
            cube(name + " sleeper", (px, y, 0.60), (0.08, 0.64, 0.035), sleeper)
    else:
        for px in (x - 0.24, x + 0.24):
            cube(name + " rail", (px, y, 0.63), (0.035, length, 0.035), rail)


def make_lamp(name, x, y, height=1.2):
    dark = get_material(name + " iron", (0.08, 0.10, 0.10, 1), roughness=0.35, metallic=0.5)
    glow = get_material(name + " lamp", (1.0, 0.74, 0.28, 1), roughness=0.3)
    cylinder(name + " post", (x, y, 0.58 + height / 2), 0.035, height, dark, 8)
    sphere(name + " lantern", (x, y, 0.58 + height), (0.10, 0.10, 0.12), glow)


def make_person(name, x, y, coat, scale=1.0):
    body = get_material(name + " coat", coat, roughness=0.9)
    skin = get_material(name + " skin", (0.64, 0.39, 0.24, 1), roughness=0.85)
    cylinder(name + " body", (x, y, 0.82 * scale), 0.09 * scale, 0.36 * scale, body, 8)
    sphere(name + " head", (x, y, 1.08 * scale), (0.09 * scale, 0.09 * scale, 0.10 * scale), skin)


def make_bike(name, x, y, color=None):
    metal = get_material(name + " frame", color or COLORS["gold"], roughness=0.4, metallic=0.5)
    wheel = get_material(name + " tires", (0.03, 0.04, 0.04, 1), roughness=0.85)
    for px in (x - 0.18, x + 0.18):
        cylinder(name + " wheel", (px, y, 0.73), 0.14, 0.025, wheel, 12).rotation_euler[0] = math.pi / 2
    cube(name + " frame", (x, y, 0.85), (0.36, 0.035, 0.05), metal, 0.01)
    cube(name + " handlebar", (x + 0.20, y, 0.96), (0.04, 0.11, 0.04), metal, 0.01)


def make_boat(name, x, y, scale=1.0):
    hull = get_material(name + " hull", COLORS["wood"], roughness=0.8, texture="wood")
    sail = get_material(name + " sail", COLORS["white"], roughness=0.7)
    cube(name + " hull", (x, y, 0.66), (0.72 * scale, 0.28 * scale, 0.13), hull, 0.05)
    cylinder(name + " mast", (x, y, 0.98 * scale), 0.018 * scale, 0.62 * scale, hull, 8)
    cube(name + " sail", (x + 0.11 * scale, y, 1.06 * scale), (0.30 * scale, 0.025, 0.36 * scale), sail, 0.01)


def make_bridge(name, x, y, width, depth):
    stone = get_material(name + " stone", COLORS["limestone"], roughness=0.88, texture="stone")
    dark = get_material(name + " rail", COLORS["slate"], roughness=0.45, metallic=0.35)
    cube(name + " deck", (x, y, 0.67), (width, depth, 0.18), stone, 0.03)
    for py in (y - depth / 2, y + depth / 2):
        cube(name + " parapet", (x, py, 0.88), (width, 0.08, 0.36), dark, 0.015)
        for px in [x - width / 2 + 0.25 + i * 0.5 for i in range(max(1, int(width / 0.5)) )]:
            cube(name + " rail post", (px, py, 0.89), (0.035, 0.035, 0.34), dark, 0.008)


def make_wall(name, x, y, width, height, mat):
    wall = get_material(name + " wall", mat, roughness=0.95, texture="stone")
    cube(name + " wall", (x, y, 0.58 + height / 2), (width, 0.28, height), wall, 0.025)
    crenel = get_material(name + " cap", COLORS["limestone"], roughness=0.85)
    for px in [x - width / 2 + 0.25 + i * 0.5 for i in range(max(1, int(width / 0.5)) )]:
        cube(name + " merlon", (px, y, 0.58 + height + 0.12), (0.22, 0.34, 0.24), crenel, 0.015)


def make_mountain(name, x, y, height, width, color):
    mat = get_material(name + " rock", color, roughness=1.0, texture="stone")
    cone = bpy.ops.mesh.primitive_cone_add(vertices=7, radius1=width, radius2=0.1, depth=height, location=(x, y, 0.58 + height / 2))
    obj = bpy.context.object
    obj.name = name
    obj.data.materials.append(mat)


def make_palm(name, x, y, scale=1.0):
    trunk = get_material(name + " trunk", (0.33, 0.20, 0.10, 1), roughness=0.95, texture="wood")
    green = get_material(name + " fronds", (0.13, 0.38, 0.18, 1), roughness=0.95)
    cylinder(name + " trunk", (x, y, 1.2 * scale), 0.08 * scale, 1.3 * scale, trunk, 10)
    for i in range(6):
        angle = i * math.tau / 6
        leaf = cube(name + " frond", (x + math.cos(angle) * 0.35 * scale, y + math.sin(angle) * 0.35 * scale, 1.85 * scale), (0.65 * scale, 0.08 * scale, 0.06 * scale), green, 0.02)
        leaf.rotation_euler[2] = angle


def add_veranda(name, x, y, width, depth, z, mat):
    cube(name + " lintel", (x, y - depth / 2 - 0.13, z), (width + 0.18, 0.16, 0.12), mat, 0.025)
    for px in (x - width / 2 + 0.12, x + width / 2 - 0.12):
        cube(name + " post", (px, y - depth / 2 - 0.14, z - 0.37), (0.09, 0.09, 0.76), mat, 0.015)


def make_house(city, name, x, y, width, depth, floors, style, seed, roof_axis="x"):
    z0 = 0.56
    if style in {"amsterdam", "london", "warehouse", "brownstone"}:
        if style == "amsterdam":
            wall_color, wall_texture = (COLORS["brick_light"] if seed % 3 == 0 else COLORS["brick"]), "brick"
        elif style == "london":
            wall_color, wall_texture = (0.34, 0.22, 0.18, 1), "brick"
        elif style == "brownstone":
            wall_color, wall_texture = (0.39, 0.23, 0.18, 1), "stone"
        else:
            wall_color, wall_texture = (0.25, 0.29, 0.30, 1), None
        wall = get_material(name + " wall", wall_color, texture=wall_texture)
        roof_color = COLORS["slate"] if seed % 3 else COLORS["red_tile"]
        roof = get_material(name + " roof", roof_color, texture="wood")
        pitch = 0.55 if style == "amsterdam" else (0.30 if style == "london" else 0.16)
        body = cube(name + " body", (x, y, z0 + floors * 0.39), (width, depth, floors * 0.78), wall, 0.045)
        if style == "amsterdam":
            prism_roof(name + " gable roof", x, y, width + 0.05, depth + 0.05, z0 + floors * 0.78, pitch, roof_axis, roof)
            facade_windows(name, x, y, z0, width, depth, floors, "amsterdam", seed)
            cube(name + " gutter", (x, y - depth / 2 - 0.04, z0 + floors * 0.78), (width + 0.12, 0.05, 0.06), get_material(name + " gutter", COLORS["gold"]))
            # Narrow stepped/neck gable trims make the canal-house silhouette legible.
            trim = get_material(name + " gable trim", COLORS["cream"], roughness=0.82, texture="stone")
            for step in range(3):
                cube(name + f" gable step {step}", (x, y - depth / 2 - 0.07, z0 + floors * 0.78 + 0.18 + step * 0.13), (width * (0.76 - step * 0.18), 0.08, 0.07), trim, 0.012)
            if seed % 2 == 0:
                cube(name + " chimney", (x + width * 0.26, y + depth * 0.08, z0 + floors * 0.78 + pitch + 0.2), (0.13, 0.13, 0.44), get_material(name + " chimney", COLORS["wood"]))
        elif style == "london":
            prism_roof(name + " slate roof", x, y, width + 0.04, depth + 0.04, z0 + floors * 0.78, pitch, roof_axis, roof)
            facade_windows(name, x, y, z0, width, depth, floors, "london", seed)
            add_balcony(name, x, y, width * 0.62, depth, z0 + 1.42, get_material(name + " ironwork", COLORS["slate"], roughness=0.35, metallic=0.45))
            cube(name + " cornice", (x, y - depth / 2 - 0.05, z0 + floors * 0.78), (width + 0.18, 0.10, 0.11), get_material(name + " cornice", COLORS["limestone"], texture="stone"), 0.015)
        elif style == "brownstone":
            cube(name + " roofline", (x, y, z0 + floors * 0.78 + 0.12), (width + 0.10, depth + 0.10, 0.20), get_material(name + " roofline", COLORS["slate"]), 0.02)
            facade_windows(name, x, y, z0, width, depth, floors, "london", seed)
        else:
            cube(name + " parapet", (x, y, z0 + floors * 0.78 + 0.08), (width + 0.07, depth + 0.07, 0.16), get_material(name + " parapet", COLORS["slate"]), 0.02)
            facade_windows(name, x, y, z0, width, depth, floors, "warehouse", seed)
        return body
    if style in {"victorian", "artdeco"}:
        wall_color = (COLORS["brick_light"] if seed % 3 else COLORS["brick"]) if style == "victorian" else COLORS["cream"]
        wall = get_material(name + " wall", wall_color, texture="brick" if style == "victorian" else "stone")
        roof = get_material(name + " roof", COLORS["slate"] if style == "victorian" else COLORS["cream"], texture="wood")
        body = cube(name + " body", (x, y, z0 + floors * 0.39), (width, depth, floors * 0.78), wall, 0.04)
        if style == "victorian":
            prism_roof(name + " roof", x, y, width + 0.04, depth + 0.04, z0 + floors * 0.78, 0.34, roof_axis, roof)
            add_veranda(name, x, y, width, depth, z0 + 0.73, get_material(name + " veranda", COLORS["cream"]))
            facade_windows(name, x, y, z0, width, depth, floors, "victorian", seed)
            if floors >= 4:
                add_balcony(name, x, y, width * 0.58, depth, z0 + 2.12, get_material(name + " cast iron", COLORS["slate"], roughness=0.32, metallic=0.55))
            cube(name + " parapet ornament", (x, y - depth / 2 - 0.06, z0 + floors * 0.78 + 0.18), (width * 0.32, 0.10, 0.22), get_material(name + " ornament", COLORS["cream"], texture="stone"), 0.02)
        else:
            cube(name + " parapet", (x, y, z0 + floors * 0.78 + 0.12), (width + 0.06, depth + 0.06, 0.24), get_material(name + " parapet", COLORS["gold"]), 0.02)
            cube(name + " upper step", (x, y - 0.01, z0 + floors * 0.78 + 0.31), (width * 0.58, depth * 0.6, 0.18), get_material(name + " step", COLORS["cream"]), 0.02)
            facade_windows(name, x, y, z0, width, depth, floors, "artdeco", seed)
            cube(name + " deco finial", (x, y - depth / 2 - 0.08, z0 + floors * 0.78 + 0.46), (0.10, 0.12, 0.38), get_material(name + " deco metal", COLORS["gold"], metallic=0.45, roughness=0.3), 0.02)
        return body
    if style in {"merchant", "timber", "corrugated"}:
        if style == "corrugated":
            corrugated = get_material(name + " corrugated", (0.32, 0.42, 0.46, 1), roughness=0.85, texture="wood")
            body = cube(name + " body", (x, y, z0 + floors * 0.39), (width, depth, floors * 0.78), corrugated, 0.045)
            roof = get_material(name + " roof", COLORS["red_tile"], texture="wood")
            prism_roof(name + " low roof", x, y, width + 0.05, depth + 0.04, z0 + floors * 0.78, 0.38, roof_axis, roof)
            facade_windows(name, x, y, z0, width, depth, floors, "tallinn", seed)
            return body
        wall = get_material(name + " wall", COLORS["limestone"] if style == "merchant" else COLORS["wood"], texture="stone" if style == "merchant" else "wood")
        roof = get_material(name + " roof", COLORS["red_tile"], texture="wood")
        body = cube(name + " body", (x, y, z0 + floors * 0.39), (width, depth, floors * 0.78), wall, 0.045)
        prism_roof(name + " steep roof", x, y, width + 0.06, depth + 0.04, z0 + floors * 0.78, 0.58, roof_axis, roof)
        facade_windows(name, x, y, z0, width, depth, floors, "tallinn", seed)
        beams = get_material(name + " beams", COLORS["wood"])
        cube(name + " front beam", (x, y - depth / 2 - 0.05, z0 + floors * 0.42), (width + 0.04, 0.07, 0.08), beams)
        if style == "timber":
            for px in (-width * 0.28, width * 0.28):
                cube(name + " timber post", (x + px, y - depth / 2 - 0.055, z0 + floors * 0.42), (0.07, 0.08, floors * 0.74), beams)
            cube(name + " timber diagonal", (x, y - depth / 2 - 0.06, z0 + floors * 0.58), (width * 0.55, 0.08, 0.08), beams)
        return body
    # Generic fallback still uses the same independently modeled geometry.
    wall = get_material(name + " civic wall", COLORS["cream"], texture="stone")
    roof = get_material(name + " civic roof", COLORS["slate"], texture="wood")
    body = cube(name + " body", (x, y, z0 + floors * 0.39), (width, depth, floors * 0.78), wall, 0.04)
    prism_roof(name + " civic roof", x, y, width, depth, z0 + floors * 0.78, 0.28, roof_axis, roof)
    facade_windows(name, x, y, z0, width, depth, floors, "civic", seed)
    return body


def make_tree(name, x, y, scale=1.0, evergreen=False):
    trunk = get_material(name + " trunk", COLORS["wood"])
    leaves = get_material(name + " leaves", COLORS["eucalyptus"] if evergreen else COLORS["grass"], roughness=0.95)
    cylinder(name + " trunk", (x, y, 0.83 * scale), 0.08 * scale, 0.55 * scale, trunk, 10)
    sphere(name + " crown", (x, y, 1.5 * scale), (0.6 * scale, 0.6 * scale, 0.75 * scale), leaves)
    sphere(name + " crown left", (x - 0.35 * scale, y + 0.02, 1.35 * scale), (0.45 * scale, 0.45 * scale, 0.5 * scale), leaves)


def make_road(name, x, y, width, depth):
    road = get_material(name + " asphalt", COLORS["road"], roughness=0.95)
    cube(name, (x, y, 0.51), (width, depth, 0.07), road, 0.015)
    lines = get_material(name + " lane marks", COLORS["road_line"])
    for px in [x - width * 0.25, x + width * 0.25]:
        cube(name + " lane", (px, y, 0.56), (0.035, depth * 0.86, 0.01), lines)


def make_water(name, x, y, width, depth):
    mat = get_material(name + " water", COLORS["water"], roughness=0.18, metallic=0.06)
    cube(name, (x, y, 0.52), (width, depth, 0.08), mat, 0.08)
    foam = get_material(name + " water line", (0.55, 0.82, 0.84, 1))
    for i in range(4):
        cube(name + " ripple", (x - width * .3 + i * width * .18, y + depth * .16 * math.sin(i), 0.58), (0.34, 0.018, 0.012), foam)


def make_tram(name, x, y):
    body = get_material(name + " body", COLORS["tram"], roughness=0.4)
    glass = get_material(name + " windows", (0.73, 0.88, 0.87, 1), roughness=0.2)
    cube(name + " body", (x, y, 0.75), (2.0, 0.52, 0.38), body, 0.08)
    for px in (-0.62, -0.2, 0.2, 0.62):
        cube(name + " window", (x + px, y - 0.275, 0.82), (0.28, 0.025, 0.17), glass, 0.015)
    cube(name + " roof", (x, y, 0.98), (2.05, 0.54, 0.08), get_material(name + " roof", COLORS["cream"]), 0.02)
    cylinder(name + " pole", (x, y, 1.32), 0.025, 0.65, body, 8)


def make_landmark(hero, x, y):
    stone = get_material(hero + " stone", COLORS["limestone"], texture="stone")
    brick = get_material(hero + " brick", COLORS["brick"], texture="brick")
    roof = get_material(hero + " roof", COLORS["red_tile"], texture="wood")
    dark = get_material(hero + " dark", COLORS["slate"])
    gold = get_material(hero + " gold", COLORS["gold"], metallic=0.35, roughness=0.3)
    glass = get_material(hero + " glass", COLORS["glass"], roughness=0.16, metallic=0.15)
    if hero == "rijksmuseum":
        cube(hero + " main hall", (x, y, 2.05), (3.2, 1.55, 3.0), brick, 0.06)
        prism_roof(hero + " central roof", x, y, 3.25, 1.6, 3.55, 0.85, "x", roof)
        for px in (-1.15, 1.15):
            cube(hero + " tower", (x + px, y, 2.2), (0.38, 1.64, 3.35), brick, 0.04)
            prism_roof(hero + " tower roof", x + px, y, .5, 1.75, 3.85, .45, "x", dark)
        facade_windows(hero, x, y, .58, 3.2, 1.55, 4, "amsterdam", 2)
        for px in (-0.82, -0.27, 0.27, 0.82):
            cube(hero + " facade pier", (x + px, y - .82, 2.0), (.10, .10, 2.62), brick, 0.018)
        cylinder(hero + " central rose", (x, y - .85, 2.62), .24, .06, gold, 20).rotation_euler[0] = math.pi / 2
        prism_roof(hero + " central gable", x, y - .04, 1.35, 1.58, 3.48, .58, "x", roof)
        for px in (-.58, .58):
            cylinder(hero + " entrance column", (x + px, y - .88, 1.12), .06, 1.05, stone, 12)
        cube(hero + " entrance", (x, y - .87, .91), (.48, .08, .72), dark, .025)
        return
    if hero == "flinders":
        cube(hero + " station", (x, y, 1.55), (3.8, 1.5, 2.0), brick, 0.06)
        cube(hero + " station roof", (x, y, 2.62), (3.95, 1.62, 0.16), gold, 0.04)
        sphere(hero + " dome", (x - .38, y, 3.05), (.78, .56, .5), gold)
        cube(hero + " clock tower", (x - 1.25, y - .05, 2.35), (.34, 1.62, 2.4), brick, 0.04)
        cylinder(hero + " clock", (x - 1.25, y - .86, 2.55), .22, .04, get_material(hero + " clock face", COLORS["white"]), 24).rotation_euler[0] = math.pi / 2
        facade_windows(hero, x, y, .58, 3.8, 1.5, 3, "victorian", 3)
        for px in (-.75, 0, .75):
            cube(hero + " arched entry", (x + px, y - .84, .92), (.42, .08, .66), get_material(hero + " entry", COLORS["slate"]), .03)
            cylinder(hero + " arch", (x + px, y - .87, 1.28), .21, .05, gold, 20).rotation_euler[0] = math.pi / 2
        return
    if hero == "townhall":
        cube(hero + " guildhall", (x, y, 1.65), (2.8, 1.7, 2.2), stone, .05)
        prism_roof(hero + " guildhall roof", x, y, 2.9, 1.8, 2.75, .36, "x", roof)
        tower = cube(hero + " clock tower", (x + .62, y - .03, 3.55), (.62, 1.75, 3.8), stone, .04)
        prism_roof(hero + " clock roof", x + .62, y, .76, 1.88, 5.45, .55, "x", roof)
        cylinder(hero + " clock face", (x + .62, y - .93, 4.08), .24, .05, gold, 24).rotation_euler[0] = math.pi / 2
        for px in (-.72, -.24, .24, .72):
            cube(hero + " arcade", (x + px, y - .88, 1.08), (.25, .07, .68), dark, .02)
        return
    if hero == "hallgrim":
        # Hallgrímskirkja reads as a single concrete rocket with stepped side fins.
        cube(hero + " nave", (x, y, 1.42), (1.5, 1.35, 1.7), stone, .04)
        for i in range(7):
            inset = abs(3 - i) * .18
            height = 2.0 + (3 - abs(3 - i)) * .42
            cube(hero + " basalt fin", (x - 1.0 + i * .33, y - .72, .58 + height / 2), (.22, .20, height), stone, .018)
        cube(hero + " central tower", (x, y, 3.55), (.70, 1.05, 5.3), stone, .03)
        prism_roof(hero + " pointed crown", x, y, .86, 1.18, 6.20, 1.30, "x", dark)
        for z in (1.15, 1.8, 2.45, 3.1):
            cube(hero + " horizontal relief", (x, y - .57, z), (.95, .06, .06), dark, .01)
        return
    if hero == "big-ben":
        tower = cube(hero + " Elizabeth Tower", (x, y, 3.0), (1.0, 1.05, 4.9), stone, .03)
        for z in (1.7, 2.7, 3.7, 4.7):
            cube(hero + " vertical inset", (x, y - .55, z), (.56, .05, .08), dark, .01)
        for side in (-1, 1):
            cylinder(hero + " clock face", (x, y - .57, 4.62), .29, .05, get_material(hero + " clock", COLORS["white"]), 24).rotation_euler[0] = math.pi / 2
        prism_roof(hero + " lantern", x, y, 1.12, 1.16, 5.5, .55, "x", gold)
        cylinder(hero + " spire", (x, y, 6.35), .06, 1.5, dark, 8)
        cube(hero + " Westminster hall", (x - 1.55, y + .06, 1.15), (2.2, 1.35, 1.5), brick, .04)
        prism_roof(hero + " hall roof", x - 1.55, y, 2.3, 1.45, 1.9, .42, "x", dark)
        return
    if hero in {"grossmunster", "minster"}:
        cube(hero + " nave", (x, y, 1.8), (2.4, 1.6, 2.6), stone, 0.05)
        for px in (-.82, .82):
            tower = cube(hero + " tower", (x + px, y, 3.0), (.5, 1.75, 4.0), stone, 0.04)
            prism_roof(hero + " tower roof", x + px, y, .6, 1.85, 5.0, .7, "x", dark if hero == "grossmunster" else roof)
            cylinder(hero + " tower window", (x + px, y - .90, 3.35), .11, .04, gold, 16).rotation_euler[0] = math.pi / 2
        prism_roof(hero + " nave roof", x, y, 2.5, 1.7, 3.1, .7, "x", dark if hero in {"grossmunster", "big-ben"} else roof)
        return
    if hero == "empire":
        for i, (scale, z) in enumerate([(1.0, 1.5), (.78, 3.4), (.54, 5.0), (.32, 6.35)]):
            tier_h = 1.7 if i == 0 else 1.15
            cube(hero + f" tier {i}", (x, y, z), (2.1 * scale, 1.35 * scale, tier_h), stone, 0.04)
            for row in range(max(1, int(tier_h / .38))):
                for col in (-0.55, 0, 0.55):
                    if abs(col) < scale * .64:
                        window(hero + f" windows {i}-{row}-{col}", x + col * scale, y - .70 * scale, .9 + z - tier_h / 2 + row * .34, .18 * scale, .18, frame=gold, glass=glass)
        cylinder(hero + " mast", (x, y, 7.5), .055, 2.0, gold, 10)
        prism_roof(hero + " crown", x, y, .46, .82, 7.0, .34, "x", gold)
        return
    if hero == "gran-torre":
        cube(hero + " tower", (x, y, 3.2), (1.4, 1.25, 5.6), glass, 0.05)
        for z in [1.4, 2.4, 3.4, 4.4, 5.4]: cube(hero + " glass band", (x, y - .66, z), (1.2, .04, .06), gold)
        for px in (-.46, 0, .46):
            cube(hero + " vertical mullion", (x + px, y - .68, 3.2), (.035, .05, 5.2), gold)
        cylinder(hero + " antenna", (x, y, 6.4), .035, 1.6, gold, 8)
        return
    if hero == "coit":
        cylinder(hero + " tower", (x, y, 2.8), .7, 4.8, stone, 32)
        cylinder(hero + " base", (x, y, .82), .98, .42, stone, 32)
        prism_roof(hero + " cap", x, y, 1.4, 1.4, 5.2, .8, "x", stone)
        for z in (1.8, 2.6, 3.4, 4.2):
            cylinder(hero + " window ring", (x, y - .68, z), .12, .05, dark, 16).rotation_euler[0] = math.pi / 2
        return
    if hero == "jet":
        cylinder(hero + " fountain", (x, y, 2.2), .16, 4.0, glass, 20)
        sphere(hero + " spray", (x, y, 4.2), (.75, .75, .75), glass)
        return
    if hero == "opera":
        for i in range(5):
            cube(hero + f" roof slab {i}", (x + i * .35 - .7, y, 1.0 + i * .22), (1.0, 2.0, .15), stone, .03)
        return
    if hero == "brandenburg":
        cube(hero + " gate", (x, y, 1.2), (3.2, .8, 2.2), stone, .04)
        for i in range(5): cylinder(hero + " column", (x - 1.2 + i * .6, y - .45, 1.45), .13, 2.3, stone, 16)
        cube(hero + " roof", (x, y, 2.55), (3.4, .95, .22), roof, .03)
        return
    cube(hero + " civic building", (x, y, 1.7), (2.8, 1.6, 2.5), stone, .05)
    prism_roof(hero + " civic roof", x, y, 2.9, 1.7, 2.95, .55, "x", roof)


def scene_cleanup():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.materials, bpy.data.meshes, bpy.data.curves, bpy.data.cameras, bpy.data.lights):
        for block in list(datablocks):
            if block.users == 0:
                datablocks.remove(block)
    MATERIALS.clear()


def look_at(obj, target):
    direction = Vector(target) - obj.location
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def build_city(city_id, config):
    scene_cleanup()
    theme = config["theme"]
    world = bpy.context.scene.world or bpy.data.worlds.new("CityBlocks World")
    bpy.context.scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = COLORS["sky"]
    bg.inputs["Strength"].default_value = 0.42

    plinth_mat = get_material("plinth", COLORS["plinth"], roughness=0.82)
    grass_mat = get_material("grass", COLORS["grass"], roughness=0.95, texture="stone")
    soil_mat = get_material("soil", COLORS["soil"], roughness=1.0)
    cube("display plinth", (0, 0, 0.18), (12.5, 11.5, 0.36), plinth_mat, 0.12)
    cube("earth cutaway", (0, 0, 0.39), (11.7, 10.7, 0.12), soil_mat, 0.04)
    cube("city ground", (0, 0, 0.5), (11.3, 10.3, 0.12), grass_mat, 0.025)

    # Reserve open space around the hero. Streets and water are part of the
    # composition, not background decoration, so the plate has readable
    # negative space and grounded circulation.
    plaza_mat = get_material(city_id + " plaza", COLORS["limestone"], roughness=0.92, texture="stone")
    cube(city_id + " hero plaza", (0, 0.25, 0.62), (4.2, 3.25, 0.10), plaza_mat, 0.025)
    make_sidewalk(city_id + " front sidewalk", 0, -3.35, 10.4, .55, COLORS["limestone"])
    make_road(city_id + " front street", 0, -4.05, 10.6, .92)

    if config["water"]:
        make_water("waterfront", 3.45, 1.10, 2.65, 6.55)
        make_sidewalk(city_id + " waterfront quay", 1.92, 1.10, .48, 6.5, COLORS["limestone"])
        make_bridge(city_id + " waterside bridge", 2.72, -1.05, 2.25, .62)
        make_boat(city_id + " moored boat", 3.45, 2.55, .85)
        make_boat(city_id + " small boat", 3.55, -.05, .65)

    if theme in {"amsterdam", "tallinn", "london"}:
        make_sidewalk(city_id + " side paving", -2.7, 1.95, 5.0, .42, COLORS["limestone"])
    if theme == "melbourne":
        make_tracks(city_id + " tram tracks", 0, -4.05, 9.25, "x")
        overhead = get_material(city_id + " overhead wire", COLORS["slate"], roughness=.3, metallic=.55)
        for px in (-4.3, 4.3):
            cylinder(city_id + " wire pole", (px, -4.05, 2.20), .035, 3.25, overhead, 8)
        wire = cylinder(city_id + " overhead wire", (0, -4.05, 3.85), .018, 8.6, overhead, 8)
        wire.rotation_euler[1] = math.pi / 2

    style_map = {
        "amsterdam": [
            ("amsterdam", -4.35, -2.25, 1.28, 1.38, 4),
            ("amsterdam", -4.35, 1.15, 1.42, 1.42, 5),
            ("amsterdam", -4.35, 3.55, 1.25, 1.32, 3),
            ("warehouse", -1.95, 3.65, 1.75, 1.55, 3),
            ("amsterdam", 4.85, 3.75, 1.28, 1.30, 4),
        ],
        "melbourne": [
            ("victorian", -4.35, -2.30, 2.05, 1.48, 3),
            ("victorian", -4.25, 1.70, 1.72, 1.50, 4),
            ("warehouse", 4.65, 1.65, 1.90, 1.65, 5),
            ("artdeco", 4.00, 2.55, 1.85, 1.65, 4),
            ("victorian", -2.05, 3.85, 1.74, 1.55, 3),
        ],
        "tallinn": [
            ("merchant", -4.25, -2.35, 1.72, 1.50, 4),
            ("timber", -4.10, 1.15, 1.62, 1.60, 3),
            ("merchant", -4.05, 3.60, 1.75, 1.48, 3),
            ("timber", 4.55, 1.65, 1.65, 1.45, 3),
            ("merchant", 4.35, 2.70, 1.65, 1.45, 2),
        ],
        "london": [
            ("london", -4.35, -2.30, 1.55, 1.42, 4),
            ("london", -4.15, 1.35, 1.52, 1.44, 3),
            ("london", -4.10, 3.70, 1.60, 1.42, 4),
            ("london", 4.75, 1.75, 1.60, 1.45, 3),
            ("london", 4.45, 2.70, 1.62, 1.46, 4),
        ],
        "nyc": [
            ("brownstone", -4.30, -2.35, 1.58, 1.45, 4),
            ("brownstone", -4.20, 1.30, 1.62, 1.42, 5),
            ("artdeco", 4.75, 1.65, 1.85, 1.60, 5),
            ("warehouse", 4.25, 2.70, 1.75, 1.55, 6),
            ("brownstone", -2.20, 3.75, 1.54, 1.40, 4),
        ],
        "iceland": [
            ("corrugated", -4.20, -2.35, 1.62, 1.48, 2),
            ("corrugated", -4.05, 1.20, 1.72, 1.46, 3),
            ("corrugated", -4.10, 3.45, 1.54, 1.40, 2),
            ("corrugated", 4.65, 1.65, 1.70, 1.44, 2),
            ("corrugated", 4.25, 2.65, 1.58, 1.40, 2),
        ],
        "sanfran": [
            ("victorian", -4.10, -2.20, 1.48, 1.42, 4),
            ("victorian", -4.05, 1.35, 1.46, 1.42, 3),
            ("victorian", 4.70, 1.65, 1.52, 1.44, 4),
            ("victorian", 4.10, 2.75, 1.48, 1.40, 3),
            ("artdeco", -2.15, 3.70, 1.72, 1.50, 4),
        ],
        "santiago": [
            ("civic", -4.25, -2.40, 1.90, 1.52, 3),
            ("civic", -4.10, 1.15, 1.80, 1.50, 4),
            ("artdeco", 4.75, 1.65, 1.82, 1.52, 5),
            ("civic", 4.25, 2.75, 1.78, 1.46, 3),
            ("civic", -2.05, 3.70, 1.86, 1.50, 3),
        ],
        "alpine": [
            ("merchant", -4.25, -2.30, 1.72, 1.50, 3),
            ("merchant", -4.10, 1.25, 1.70, 1.48, 4),
            ("merchant", -4.05, 3.60, 1.68, 1.45, 3),
            ("civic", 4.75, 1.65, 1.78, 1.48, 4),
            ("merchant", 4.30, 2.65, 1.72, 1.45, 3),
        ],
        "oslo": [
            ("civic", -4.20, -2.35, 1.82, 1.50, 3),
            ("civic", -4.10, 1.20, 1.84, 1.50, 4),
            ("warehouse", 4.75, 1.65, 1.90, 1.62, 5),
            ("civic", 4.20, 2.65, 1.78, 1.50, 3),
            ("civic", -2.15, 3.70, 1.84, 1.48, 3),
        ],
        "berlin": [
            ("artdeco", -4.25, -2.30, 1.88, 1.55, 4),
            ("artdeco", -4.10, 1.25, 1.84, 1.52, 5),
            ("artdeco", 4.75, 1.65, 1.88, 1.55, 4),
            ("warehouse", 4.20, 2.70, 1.88, 1.55, 5),
            ("civic", -2.05, 3.72, 1.84, 1.52, 3),
        ],
    }
    houses = style_map.get(theme, [
        ("civic", -4.20, -2.30, 1.90, 1.52, 3),
        ("civic", -4.05, 1.25, 1.84, 1.50, 4),
        ("civic", 4.75, 1.65, 1.88, 1.55, 3),
        ("civic", 4.20, 2.70, 1.84, 1.50, 4),
        ("civic", -2.05, 3.72, 1.84, 1.52, 3),
    ])
    for i, (style, x, y, w, d, floors) in enumerate(houses):
        make_house(city_id, f"{city_id} authored building {i}", x, y, w, d, floors, style, i + len(city_id), "x" if i % 2 == 0 else "y")

    make_landmark(config["hero"], 0, 1.20)

    tree_positions = [(-5.0, 4.45, .9), (-2.65, 4.35, .74), (4.95, 4.35, .82), (4.95, -.15, .68)]
    if theme == "melbourne": tree_positions += [(-4.85, .35, 1.05), (3.35, .10, .72)]
    if theme in {"iceland", "oslo"}: tree_positions = [(-5.0, 4.45, .74), (4.95, 4.35, .66), (4.85, -.15, .58)]
    for i, (x, y, s) in enumerate(tree_positions): make_tree(f"{city_id} tree {i}", x, y, s, theme in {"melbourne", "iceland"})

    # City-specific foreground signatures and small scale cues.
    if theme == "melbourne":
        make_tram("melbourne grounded tram", -2.55, -4.05)
        for i, px in enumerate((-1.85, -.95, 1.05, 2.00)):
            make_lamp(city_id + f" bluestone lamp {i}", px, -3.20, 1.05)
        make_person(city_id + " commuter", -1.35, -3.38, COLORS["gold"], .95)
    elif theme == "amsterdam":
        make_bike(city_id + " parked bike", -2.60, -3.12, COLORS["gold"])
        make_bike(city_id + " second bike", -2.15, -3.12, COLORS["tram"])
    elif theme == "tallinn":
        make_wall(city_id + " medieval wall", 3.0, 4.35, 3.1, 1.35, COLORS["limestone"])
        cylinder(city_id + " wall tower", (4.55, 4.26, 1.85), .58, 2.55, get_material(city_id + " tower stone", COLORS["limestone"], texture="stone"), 20)
        prism_roof(city_id + " wall tower roof", 4.55, 4.26, 1.2, 1.2, 3.02, .55, "x", get_material(city_id + " wall roof", COLORS["red_tile"], texture="wood"))
    elif theme == "london":
        make_bridge(city_id + " Thames bridge", 2.85, -2.25, 2.25, .58)
        make_lamp(city_id + " embankment lamp", 1.85, -2.95, 1.10)
        make_person(city_id + " pedestrian", 1.20, -3.20, COLORS["brick_light"], .9)
    elif theme == "iceland":
        make_mountain(city_id + " Esja mountain", -1.7, 4.95, 3.8, 2.7, (0.24, 0.38, 0.43, 1))
        make_mountain(city_id + " harbor ridge", 3.4, 5.0, 2.8, 2.2, (0.30, 0.44, 0.47, 1))
    elif theme == "santiago":
        make_mountain(city_id + " Andes left", -3.6, 5.0, 4.1, 2.7, (0.49, 0.43, 0.33, 1))
        make_mountain(city_id + " Andes right", 2.7, 5.05, 3.4, 2.5, (0.55, 0.47, 0.34, 1))
        make_palm(city_id + " palm", -2.55, 2.80, .85)
    elif theme == "sanfran":
        make_road(city_id + " steep street", -2.35, .20, 4.4, .62)
        make_lamp(city_id + " cable car lamp", -2.35, -.10, 1.05)
        make_person(city_id + " hill pedestrian", -1.45, -.08, COLORS["tram"], .92)
    elif theme == "nyc":
        make_sidewalk(city_id + " park edge", -1.95, 2.35, 1.05, 3.4, (0.37, 0.39, 0.35, 1))
        make_lamp(city_id + " brownstone lamp", -2.45, -3.20, 1.08)
    elif theme == "alpine":
        make_bridge(city_id + " river bridge", 2.65, -1.65, 2.2, .58)
        make_lamp(city_id + " old town lamp", -1.40, -2.90, 1.08)
    elif theme == "oslo":
        make_mountain(city_id + " fjord ridge", -3.2, 5.0, 3.0, 2.4, (0.28, 0.39, 0.38, 1))
        make_lamp(city_id + " harbor lamp", 1.55, -2.95, 1.05)
    elif theme == "berlin":
        make_lamp(city_id + " boulevard lamp", -1.45, -3.05, 1.1)
        make_person(city_id + " boulevard walker", -0.75, -3.15, COLORS["gold"], .9)

    # Keep furniture sparse: it provides scale and life without filling the
    # plate or obscuring the architecture.
    bench_mat = get_material(city_id + " bench", COLORS["wood"], texture="wood")
    for x in (-1.10, 1.08): cube(city_id + " plaza bench", (x, -.35, .68), (.72, .18, .10), bench_mat, .02)

    scene = bpy.context.scene
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 768
    scene.render.resolution_y = 768
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.image_settings.color_mode = "RGBA"
    scene.render.film_transparent = False
    scene.render.filepath = str(OUT / f"{city_id}.png")
    scene.render.image_settings.color_depth = "8"
    scene.view_settings.look = "AgX - Medium Low Contrast"

    bpy.ops.object.camera_add(location=(14.5, -16.5, 14.0))
    camera = bpy.context.object
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 13.8
    look_at(camera, (0, 0.25, 1.72))
    scene.camera = camera

    bpy.ops.object.light_add(type="AREA", location=(-5, -8, 15))
    key = bpy.context.object
    key.name = "large softbox"
    key.data.energy = 1250
    key.data.shape = "DISK"
    key.data.size = 7
    look_at(key, (0, 0, 0))
    bpy.ops.object.light_add(type="AREA", location=(8, 5, 10))
    fill = bpy.context.object
    fill.data.energy = 550
    fill.data.size = 8
    look_at(fill, (0, 0, 1))

    bpy.ops.wm.save_as_mainfile(filepath=str(OUT / f"{city_id}.blend"))
    bpy.ops.render.render(write_still=True)
    print(f"rendered {city_id} -> {scene.render.filepath}")


def main():
    for city_id, config in CITY_CONFIGS.items():
        build_city(city_id, config)


if __name__ == "__main__":
    main()
