"""Build Alfa Yuuki's original stylized character, rig, clips, and GLB export.

Run with Blender 5.3:
  blender --background --python blender/characters/create_alfa_yuuki.py

All character geometry is authored here in Blender; no third-party character
assets are used. The script writes the editable source beside itself, the game
asset under public/assets, and three review renders under docs/evidence/m3.
"""

from __future__ import annotations

import math
import random
from array import array
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[2]
BLEND_PATH = Path(__file__).resolve().with_name("alfa_yuuki.blend")
GLB_PATH = ROOT / "public" / "assets" / "characters" / "alfa-yuuki.glb"
EVIDENCE_DIR = ROOT / "docs" / "evidence" / "m3"
HEIGHT = 1.98

MESH_OBJECTS: list[bpy.types.Object] = []
MATERIALS: dict[str, bpy.types.Material] = {}
ARMATURE: bpy.types.Object


def clear_scene() -> None:
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for datablocks in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.cameras, bpy.data.lights):
        for datablock in list(datablocks):
            if datablock.users == 0:
                datablocks.remove(datablock)


def make_material(name: str, color: tuple[float, float, float, float], roughness: float = 0.68,
                  metallic: float = 0.0, emission: tuple[float, float, float] | None = None) -> bpy.types.Material:
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = color
    principled = mat.node_tree.nodes.get("Principled BSDF")
    principled.inputs["Base Color"].default_value = color
    principled.inputs["Roughness"].default_value = roughness
    principled.inputs["Metallic"].default_value = metallic
    if emission:
        principled.inputs["Emission Color"].default_value = (*emission, 1.0)
        principled.inputs["Emission Strength"].default_value = 0.12
    MATERIALS[name] = mat
    return mat


def create_cloth_image() -> bpy.types.Image:
    random.seed(8)
    size = 512
    values = array("f")
    for y in range(size):
        for x in range(size):
            n = random.random() * 0.012
            weave = 0.008 if (x % 7 == 0 or y % 7 == 0) else 0.0
            shade = 0.030 + n + weave
            values.extend((shade * 0.84, shade * 0.93, shade * 1.12, 1.0))
    image = bpy.data.images.new("Alfa • woven midnight hoodie • 512", width=size, height=size, alpha=False)
    image.pixels.foreach_set(values)
    image.pack()
    return image


def make_cloth_material(image: bpy.types.Image) -> bpy.types.Material:
    mat = make_material("Hoodie | midnight woven cotton", (0.027, 0.035, 0.055, 1), 0.86)
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    texture = nodes.new("ShaderNodeTexImage")
    texture.name = "Packed 512px woven cloth texture"
    texture.image = image
    principled = nodes.get("Principled BSDF")
    links.new(texture.outputs["Color"], principled.inputs["Base Color"])
    return mat


def bone_assign(obj: bpy.types.Object, bone_name: str) -> None:
    group = obj.vertex_groups.new(name=bone_name)
    group.add(list(range(len(obj.data.vertices))), 1.0, "REPLACE")


def add_uv(obj: bpy.types.Object) -> None:
    if obj.type != "MESH" or obj.data.uv_layers:
        return
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(island_margin=0.015)
    bpy.ops.object.mode_set(mode="OBJECT")


def finish_mesh(obj: bpy.types.Object, name: str, material: bpy.types.Material, bone: str,
                smooth: bool = True) -> bpy.types.Object:
    obj.name = name
    obj.data.name = f"{name} • mesh"
    obj.data.materials.append(material)
    if smooth:
        for polygon in obj.data.polygons:
            polygon.use_smooth = True
    add_uv(obj)
    bone_assign(obj, bone)
    MESH_OBJECTS.append(obj)
    return obj


def ellipsoid(name: str, loc: tuple[float, float, float], scale: tuple[float, float, float],
              material: bpy.types.Material, bone: str, segments: int = 24, rings: int = 16) -> bpy.types.Object:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, location=loc)
    obj = bpy.context.object
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    return finish_mesh(obj, name, material, bone)


def cylinder_between(name: str, start: tuple[float, float, float], end: tuple[float, float, float],
                     radius_a: float, radius_b: float, material: bpy.types.Material, bone: str,
                     vertices: int = 16) -> bpy.types.Object:
    a, b = Vector(start), Vector(end)
    direction = b - a
    bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=radius_a, radius2=radius_b,
                                    depth=direction.length, location=(a + b) * 0.5)
    obj = bpy.context.object
    obj.rotation_mode = "QUATERNION"
    obj.rotation_quaternion = direction.to_track_quat("Z", "Y")
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return finish_mesh(obj, name, material, bone)


def curve_tube(name: str, points: list[tuple[float, float, float]], radius: float,
               material: bpy.types.Material, bone: str) -> bpy.types.Object:
    curve = bpy.data.curves.new(name, "CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 12
    curve.bevel_depth = radius
    curve.bevel_resolution = 3
    spline = curve.splines.new("BEZIER")
    spline.bezier_points.add(len(points) - 1)
    for point, co in zip(spline.bezier_points, points):
        point.co = co
        point.handle_left_type = "AUTO"
        point.handle_right_type = "AUTO"
    obj = bpy.data.objects.new(name, curve)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(material)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target="MESH")
    return finish_mesh(bpy.context.object, name, material, bone)


def hoodie_torso(material: bpy.types.Material) -> bpy.types.Object:
    profiles = [
        (0.93, 0.235, 0.145), (1.00, 0.275, 0.165), (1.18, 0.29, 0.17),
        (1.38, 0.315, 0.16), (1.49, 0.27, 0.14), (1.53, 0.19, 0.12),
    ]
    sides = 24
    verts, faces = [], []
    for z, rx, ry in profiles:
        for i in range(sides):
            a = 2 * math.pi * i / sides
            verts.append((rx * math.cos(a), ry * math.sin(a), z))
    for ring in range(len(profiles) - 1):
        for i in range(sides):
            a = ring * sides + i
            b = ring * sides + (i + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces.append(tuple(range(sides - 1, -1, -1)))
    faces.append(tuple((len(profiles) - 1) * sides + i for i in range(sides)))
    mesh = bpy.data.meshes.new("Tailored hoodie torso • quad rings")
    mesh.from_pydata(verts, [], faces)
    obj = bpy.data.objects.new("Hoodie • tailored torso", mesh)
    bpy.context.collection.objects.link(obj)
    for poly in mesh.polygons:
        poly.use_smooth = True
    mesh.materials.append(material)
    uv = mesh.uv_layers.new(name="Tailored UV")
    for poly in mesh.polygons:
        for loop_index in poly.loop_indices:
            vertex = mesh.vertices[mesh.loops[loop_index].vertex_index].co
            uv.data[loop_index].uv = ((math.atan2(vertex.y, vertex.x) / (2 * math.pi)) % 1,
                                      (vertex.z - 0.93) / 0.60)
    group = obj.vertex_groups.new(name="spine")
    chest = obj.vertex_groups.new(name="chest")
    for vertex in mesh.vertices:
        t = max(0, min(1, (vertex.co.z - 1.22) / 0.20))
        if t < 1:
            group.add([vertex.index], 1 - t, "REPLACE")
        if t > 0:
            chest.add([vertex.index], t, "REPLACE")
    MESH_OBJECTS.append(obj)
    return obj


def text_mesh(body: str, name: str, size: float, material: bpy.types.Material,
              location: tuple[float, float, float], bone: str, extrude: float = 0.0008) -> bpy.types.Object:
    font = bpy.data.curves.new(name, "FONT")
    font.body = body
    font.size = size
    font.align_x = "CENTER"
    font.align_y = "CENTER"
    font.extrude = extrude
    obj = bpy.data.objects.new(name, font)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler.x = math.radians(90)
    obj.data.materials.append(material)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj
    bpy.ops.object.convert(target="MESH")
    obj = bpy.context.object
    add_uv(obj)
    bone_assign(obj, bone)
    MESH_OBJECTS.append(obj)
    return obj


def create_rig() -> bpy.types.Object:
    bpy.ops.object.armature_add(enter_editmode=True, location=(0, 0, 0))
    rig = bpy.context.object
    rig.name = "Alfa Yuuki • humanoid armature"
    arm = rig.data
    arm.name = "Alfa Yuuki • humanoid rig"
    for bone in list(arm.edit_bones):
        if bone.name == "Bone":
            arm.edit_bones.remove(bone)
    definitions = {
        "root": ((0, 0, 0.03), (0, 0, 0.90), None),
        "pelvis": ((0, 0, 0.80), (0, 0, 1.00), "root"),
        "spine": ((0, 0, 0.94), (0, 0, 1.30), "pelvis"),
        "chest": ((0, 0, 1.25), (0, 0, 1.50), "spine"),
        "neck": ((0, 0, 1.48), (0, 0, 1.64), "chest"),
        "head": ((0, 0, 1.60), (0, 0, 1.86), "neck"),
        "upper_arm.L": ((0.25, 0, 1.43), (0.37, 0, 1.18), "chest"),
        "lower_arm.L": ((0.37, 0, 1.18), (0.40, 0, 0.96), "upper_arm.L"),
        "hand.L": ((0.40, 0, 0.98), (0.40, -0.01, 0.84), "lower_arm.L"),
        "upper_arm.R": ((-0.25, 0, 1.43), (-0.37, 0, 1.18), "chest"),
        "lower_arm.R": ((-0.37, 0, 1.18), (-0.40, 0, 0.96), "upper_arm.R"),
        "hand.R": ((-0.40, 0, 0.98), (-0.40, -0.01, 0.84), "lower_arm.R"),
        "thigh.L": ((0.14, 0, 0.93), (0.15, 0, 0.52), "pelvis"),
        "shin.L": ((0.15, 0, 0.52), (0.15, 0, 0.16), "thigh.L"),
        "foot.L": ((0.15, 0, 0.16), (0.15, -0.18, 0.09), "shin.L"),
        "thigh.R": ((-0.14, 0, 0.93), (-0.15, 0, 0.52), "pelvis"),
        "shin.R": ((-0.15, 0, 0.52), (-0.15, 0, 0.16), "thigh.R"),
        "foot.R": ((-0.15, 0, 0.16), (-0.15, -0.18, 0.09), "shin.R"),
        "brow.L": ((0.035, -0.20, 1.76), (0.12, -0.19, 1.78), "head"),
        "brow.R": ((-0.12, -0.19, 1.78), (-0.035, -0.20, 1.76), "head"),
    }
    bones = {}
    for name, (head, tail, parent) in definitions.items():
        bone = arm.edit_bones.new(name)
        bone.head, bone.tail = head, tail
        if parent:
            bone.parent = arm.edit_bones[parent]
            bone.use_connect = (name.startswith("lower_arm") or name.startswith("hand") or
                                name.startswith("shin") or name.startswith("foot"))
        bones[name] = bone
    bpy.ops.object.mode_set(mode="OBJECT")
    arm.display_type = "OCTAHEDRAL"
    rig.show_in_front = True
    return rig


def add_character_geometry() -> None:
    skin = MATERIALS["Skin | warm porcelain"]
    hoodie = MATERIALS["Hoodie | midnight woven cotton"]
    seam = MATERIALS["Hoodie | blue-black seam"]
    pants = MATERIALS["Trousers | graphite"]
    shoe = MATERIALS["Sneakers | ink leather"]
    sole = MATERIALS["Sneakers | pale sole"]
    hair = MATERIALS["Hair | blue-black"]
    hair_glint = MATERIALS["Hair | cool highlights"]
    white = MATERIALS["Eyes | porcelain white"]
    iris = MATERIALS["Eyes | sapphire"]
    pupil = MATERIALS["Eyes | deep navy"]
    glint = MATERIALS["Eyes | catchlight"]
    accent = MATERIALS["Identity | electric blue"]
    logo = MATERIALS["Identity | warm white"]

    # Hoodie silhouette and hood behind the head.
    hoodie_torso(hoodie)
    ellipsoid("Hood • rear shell", (0, 0.105, 1.60), (0.225, 0.13, 0.255), hoodie, "chest")
    ellipsoid("Hood • inner lining", (0, -0.015, 1.61), (0.165, 0.035, 0.195), seam, "chest")
    ellipsoid("Collar • soft rib", (0, -0.01, 1.495), (0.21, 0.145, 0.075), seam, "chest")

    # Sleeves taper from shoulder to cuff; deep overlaps keep pivots clean.
    for side, suffix in ((1, "L"), (-1, "R")):
        shoulder = (side * 0.255, 0, 1.425)
        elbow = (side * 0.365, 0, 1.19)
        wrist = (side * 0.40, -0.005, 0.97)
        cylinder_between(f"Sleeve {suffix} • upper", elbow, shoulder, 0.105, 0.13, hoodie, f"upper_arm.{suffix}")
        cylinder_between(f"Sleeve {suffix} • lower", wrist, elbow, 0.075, 0.105, hoodie, f"lower_arm.{suffix}")
        cylinder_between(f"Sleeve {suffix} • cuff", (side * 0.40, -0.005, 0.94), wrist, 0.073, 0.075, seam, f"lower_arm.{suffix}")
        ellipsoid(f"Hand {suffix}", (side * 0.40, -0.015, 0.88), (0.069, 0.064, 0.09), skin, f"hand.{suffix}")
        ellipsoid(f"Thumb {suffix}", (side * 0.345, -0.055, 0.88), (0.035, 0.042, 0.066), skin, f"hand.{suffix}", 16, 12)
        # Four softly separated fingers create a clean readable hand silhouette.
        for finger in range(4):
            x = side * (0.365 + finger * 0.023)
            ellipsoid(f"Finger {suffix}-{finger+1}", (x, -0.028, 0.825), (0.014, 0.018, 0.052), skin, f"hand.{suffix}", 12, 8)

    # Front pocket, cords and small blue chest mark; raised white ALFA wordmark.
    ellipsoid("Kangaroo pocket • panel", (0, -0.158, 1.045), (0.205, 0.022, 0.092), seam, "spine")
    curve_tube("Pocket • top seam", [(-0.18, -0.181, 1.11), (-0.13, -0.19, 1.13), (0.13, -0.19, 1.13), (0.18, -0.181, 1.11)], 0.006, hoodie, "spine")
    for x in (-0.055, 0.055):
        cylinder_between("Hood drawcord", (x, -0.158, 1.49), (x * 1.1, -0.18, 1.25), 0.009, 0.009, logo, "chest", 8)
        ellipsoid("Drawcord tip", (x * 1.1, -0.18, 1.24), (0.012, 0.012, 0.022), accent, "chest", 12, 8)
    text_mesh("ALFA", "Raised ALFA chest wordmark", 0.084, logo, (0, -0.166, 1.335), "chest", 0.001)
    ellipsoid("Chest mark • blue diamond", (0, -0.17, 1.27), (0.015, 0.008, 0.018), accent, "chest", 12, 8)
    # Back yoke seams and a small signature mark keep the rear design intentional.
    curve_tube("Back yoke seam", [(-0.23, 0.155, 1.39), (-0.15, 0.174, 1.34), (0.15, 0.174, 1.34), (0.23, 0.155, 1.39)], 0.006, seam, "chest")
    curve_tube("Back hem seam", [(-0.22, 0.15, 0.99), (0, 0.174, 0.97), (0.22, 0.15, 0.99)], 0.005, seam, "spine")
    ellipsoid("Back signature • blue diamond", (0.14, 0.163, 1.29), (0.018, 0.008, 0.025), accent, "chest", 12, 8)

    # Tailored graphite trousers with subtle panel seams.
    ellipsoid("Trousers • waist", (0, 0.005, 0.91), (0.228, 0.15, 0.105), pants, "pelvis")
    for side, suffix in ((1, "L"), (-1, "R")):
        x = side * 0.14
        cylinder_between(f"Trousers {suffix} • thigh", (x, 0.005, 0.52), (side * 0.13, 0.005, 0.91), 0.078, 0.108, pants, f"thigh.{suffix}")
        cylinder_between(f"Trousers {suffix} • shin", (x, 0.005, 0.15), (x, 0.005, 0.55), 0.060, 0.078, pants, f"shin.{suffix}")
        cylinder_between(f"Cuff {suffix}", (x, -0.005, 0.13), (x, -0.005, 0.19), 0.062, 0.062, seam, f"shin.{suffix}")
        # Low-top sneakers: pale sole, ink upper, blue heel tab and simple laces.
        ellipsoid(f"Sneaker {suffix} • sole", (x, -0.065, 0.075), (0.105, 0.19, 0.045), sole, f"foot.{suffix}")
        ellipsoid(f"Sneaker {suffix} • upper", (x, -0.055, 0.125), (0.096, 0.16, 0.073), shoe, f"foot.{suffix}")
        ellipsoid(f"Sneaker {suffix} • toe cap", (x, -0.17, 0.13), (0.083, 0.074, 0.05), seam, f"foot.{suffix}")
        ellipsoid(f"Sneaker {suffix} • heel tab", (x, 0.075, 0.145), (0.048, 0.018, 0.056), accent, f"foot.{suffix}")
        for lace in range(3):
            z = 0.145 + lace * 0.026
            curve_tube(f"Lace {suffix}-{lace+1}", [(x - 0.035, -0.138, z), (x, -0.17, z + 0.006), (x + 0.035, -0.138, z)], 0.005, logo, f"foot.{suffix}")

    # Neck and anime-shaped head.
    cylinder_between("Neck", (0, 0, 1.49), (0, 0, 1.64), 0.085, 0.09, skin, "neck", 20)
    ellipsoid("Face • youthful anime proportions", (0, -0.006, 1.70), (0.205, 0.19, 0.275), skin, "head", 32, 24)
    for side, suffix in ((1, "L"), (-1, "R")):
        ellipsoid(f"Ear {suffix}", (side * 0.197, -0.005, 1.68), (0.045, 0.055, 0.078), skin, "head", 20, 14)
        # Eye whites, blue iris, dark pupil and two distinct catchlights.
        ellipsoid(f"Eye {suffix} • sclera", (side * 0.079, -0.172, 1.725), (0.066, 0.031, 0.086), white, "head")
        ellipsoid(f"Eye {suffix} • sapphire iris", (side * 0.079, -0.198, 1.724), (0.038, 0.016, 0.061), iris, "head")
        ellipsoid(f"Eye {suffix} • pupil", (side * 0.079, -0.211, 1.722), (0.019, 0.01, 0.038), pupil, "head", 20, 14)
        ellipsoid(f"Eye {suffix} • main glint", (side * 0.069, -0.222, 1.75), (0.010, 0.006, 0.016), glint, "head", 12, 8)
        ellipsoid(f"Eye {suffix} • secondary glint", (side * 0.091, -0.222, 1.70), (0.005, 0.004, 0.008), glint, "head", 10, 6)
        curve_tube(f"Brow {suffix} • expressive", [(side * 0.135, -0.175, 1.805), (side * 0.09, -0.197, 1.823), (side * 0.035, -0.18, 1.813)], 0.012, hair, f"brow.{suffix}")
    # Tiny nose bridge and warm mouth line, both deliberately understated.
    ellipsoid("Nose • soft bridge", (0, -0.191, 1.682), (0.025, 0.025, 0.042), skin, "head", 16, 12)
    curve_tube("Mouth • calm expression", [(-0.034, -0.181, 1.625), (0, -0.195, 1.619), (0.034, -0.181, 1.625)], 0.0045, MATERIALS["Face | muted rose"], "head")

    # Blue-black scalp, uneven fringe, long swept side locks and back tufts.
    ellipsoid("Hair • crown mass", (0, 0.012, 1.884), (0.226, 0.202, 0.155), hair, "head", 32, 20)
    # Fringe arcs across the forehead with deliberately uneven, separated points.
    fringe = [
        ((-0.19, -0.112, 1.842), (-0.13, -0.219, 1.738)),
        ((-0.13, -0.165, 1.875), (-0.075, -0.226, 1.748)),
        ((-0.065, -0.19, 1.89), (-0.018, -0.231, 1.715)),
        ((0.015, -0.195, 1.89), (0.058, -0.228, 1.752)),
        ((0.09, -0.16, 1.878), (0.133, -0.207, 1.735)),
        ((0.165, -0.10, 1.85), (0.192, -0.164, 1.775)),
    ]
    for index, (base, tip) in enumerate(fringe):
        cylinder_between(f"Fringe lock {index+1:02d}", tip, base,
                         0.008, 0.074 if index in (1, 3, 4) else 0.061,
                         hair if index not in (2, 5) else hair_glint, "head", 12)
    # Side locks frame the jaw and break the outline in profile.
    for side, suffix in ((1, "L"), (-1, "R")):
        cylinder_between(f"Temple lock {suffix}", (side * 0.16, -0.11, 1.61),
                         (side * 0.18, -0.11, 1.83), 0.012, 0.064, hair, "head", 14)
        cylinder_between(f"Swept side tuft {suffix}", (side * 0.13, 0.08, 1.73),
                         (side * 0.235, 0.16, 1.82), 0.005, 0.062, hair_glint, "head", 12)
    for index, (base, tip) in enumerate([
        ((-0.16, 0.13, 1.91), (-0.27, 0.22, 1.97)),
        ((-0.07, 0.16, 1.94), (-0.13, 0.28, 2.02)),
        ((0.02, 0.16, 1.95), (0.05, 0.30, 2.015)),
        ((0.10, 0.14, 1.93), (0.20, 0.27, 1.985)),
        ((0.17, 0.08, 1.90), (0.27, 0.13, 1.94)),
    ]):
        cylinder_between(f"Crown flick {index+1:02d}", tip, base, 0.004, 0.064,
                         hair if index % 2 else hair_glint, "head", 12)
    # Short back silhouette tufts, visible from rear and side.
    for index in range(5):
        x = (index - 2) * 0.075
        cylinder_between(f"Nape tuft {index+1:02d}", (x * 1.25, 0.16, 1.66),
                         (x, 0.11, 1.82 + (0.02 if index % 2 else 0)),
                         0.006, 0.047, hair if index % 2 else hair_glint, "head", 10)


def create_actions(rig: bpy.types.Object) -> None:
    arm = rig.data
    def pose(bone: str, frame: int, rotation: tuple[float, float, float] | None = None,
             location: tuple[float, float, float] | None = None) -> None:
        pb = rig.pose.bones[bone]
        pb.rotation_mode = "XYZ"
        if rotation is not None:
            pb.rotation_euler = rotation
            pb.keyframe_insert(data_path="rotation_euler", frame=frame, group=bone)
        if location is not None:
            pb.location = location
            pb.keyframe_insert(data_path="location", frame=frame, group=bone)

    actions = [
        ("idle", 48, [(0, 0), (12, 1), (24, 0), (36, -1), (48, 0)]),
        # Cyclic locomotion starts and ends at the same neutral pose with matching
        # endpoint slopes; the final key is exactly the action range endpoint.
        ("walk", 24, [(0, 0), (6, 1), (12, 0), (18, -1), (24, 0)]),
        ("run", 18, [(0, 0), (4, 1), (9, 0), (14, -1), (18, 0)]),
        # Jump follows the controller's ~0.72s airtime and finishes in a held tuck.
        ("jump", 18, [(0, 0), (3, 1), (7, 0.68), (11, 0.43), (15, 0.28), (18, 0.42)]),
    ]
    for name, end, keys in actions:
        bpy.ops.object.mode_set(mode="OBJECT")
        bpy.context.view_layer.objects.active = rig
        bpy.ops.object.mode_set(mode="POSE")
        for pb in rig.pose.bones:
            pb.rotation_mode = "XYZ"
            pb.rotation_euler = (0, 0, 0)
            pb.location = (0, 0, 0)
        for frame_value, phase in keys:
            frame = int(frame_value)
            if name == "idle":
                pose("chest", frame, (0.018 * phase, 0, 0))
                pose("head", frame, (0.012 * phase, 0.018 * phase, -0.008 * phase))
                pose("upper_arm.L", frame, (0.02 * phase, 0.015 * phase, -0.04 * phase))
                pose("upper_arm.R", frame, (-0.02 * phase, -0.015 * phase, 0.04 * phase))
            elif name in ("walk", "run"):
                stride = 0.42 if name == "walk" else 0.72
                arm_swing = 0.30 if name == "walk" else 0.58
                pose("thigh.L", frame, (stride * phase, 0, 0))
                pose("thigh.R", frame, (-stride * phase, 0, 0))
                pose("shin.L", frame, (max(0, -phase) * (0.42 if name == "walk" else 0.62), 0, 0))
                pose("shin.R", frame, (max(0, phase) * (0.42 if name == "walk" else 0.62), 0, 0))
                pose("upper_arm.L", frame, (-arm_swing * phase, 0, 0))
                pose("upper_arm.R", frame, (arm_swing * phase, 0, 0))
                pose("chest", frame, (0, 0, 0.018 * phase if name == "run" else 0))
                pose("root", frame, location=(0, 0, 0.018 * phase * phase if name == "run" else 0))
            else:
                pose("thigh.L", frame, (-0.48 * phase, 0, 0))
                pose("thigh.R", frame, (-0.48 * phase, 0, 0))
                pose("shin.L", frame, (0.30 * phase, 0, 0))
                pose("shin.R", frame, (0.30 * phase, 0, 0))
                pose("upper_arm.L", frame, (-0.38 * phase, 0, -0.12 * phase))
                pose("upper_arm.R", frame, (-0.38 * phase, 0, 0.12 * phase))
                pose("chest", frame, (-0.08 * phase, 0, 0))
        bpy.ops.object.mode_set(mode="OBJECT")
        action = rig.animation_data.action
        action.name = f"Alfa | {name.title()}"
        action.use_fake_user = True
        action["loop"] = name != "jump"
        channelbag = action.layers[0].strips[0].channelbag(rig.animation_data.action_slot)
        for fcurve in channelbag.fcurves:
            for keyframe in fcurve.keyframe_points:
                keyframe.interpolation = "BEZIER"
                keyframe.handle_left_type = "AUTO_CLAMPED"
                keyframe.handle_right_type = "AUTO_CLAMPED"
        action.use_frame_range = True
        action.frame_start = 0
        action.frame_end = int(keys[-1][0])
        # Detach so the next clip starts a distinct Blender Action datablock.
        rig.animation_data.action = None
        arm.pose_position = "REST"

    # Blender 5's layered actions export directly as independent glTF clips.
    rig.animation_data.action = None
    for pose_bone in rig.pose.bones:
        pose_bone.location = (0, 0, 0)
        pose_bone.rotation_euler = (0, 0, 0)
    # The GLTF exporter must sample animated pose channels, not the rest skeleton.
    arm.pose_position = "POSE"
    bpy.ops.object.mode_set(mode="OBJECT")


def join_character_meshes(rig: bpy.types.Object) -> bpy.types.Object:
    bpy.ops.object.select_all(action="DESELECT")
    for obj in MESH_OBJECTS:
        obj.select_set(True)
    mesh = MESH_OBJECTS[0]
    bpy.context.view_layer.objects.active = mesh
    bpy.ops.object.join()
    mesh = bpy.context.object
    mesh.name = "Alfa Yuuki • skinned character mesh"
    mesh.data.name = "Alfa Yuuki • UV mapped game mesh"
    mesh.parent = rig
    modifier = mesh.modifiers.new("Humanoid deformation", "ARMATURE")
    modifier.object = rig
    modifier.use_deform_preserve_volume = True
    mesh["design"] = "Original anime-inspired male protagonist; black ALFA hoodie and sapphire eyes"
    mesh["uv_map"] = "Smart unwrap per authored component; tailored quad UV on hoodie torso"
    return mesh


def setup_studio() -> None:
    world = bpy.data.worlds.new("Studio • midnight blue") if not bpy.data.worlds else bpy.data.worlds[0]
    bpy.context.scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.035, 0.055, 0.09, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.45
    for name, location, energy, color, size in [
        ("Key • cool softbox", (3, -4, 5), 520, (0.66, 0.79, 1.0), 4),
        ("Fill • warm", (-4, -2, 3), 310, (1.0, 0.73, 0.59), 3),
        ("Rim • sapphire", (1, 3, 3.8), 650, (0.22, 0.43, 1.0), 2.5),
    ]:
        bpy.ops.object.light_add(type="AREA", location=location)
        light = bpy.context.object
        light.name, light.data.name = name, name
        light.data.energy = energy
        light.data.color = color
        light.data.shape = "DISK"
        light.data.size = size
        light.rotation_euler = (Vector((0, 0, 1)) - light.location).to_track_quat("-Z", "Y").to_euler()
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.render.resolution_x = 960
    scene.render.resolution_y = 960
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = "AgX"
    scene.render.image_settings.file_format = "PNG"
    scene.render.film_transparent = False
    # A dark stage floor is for turntable evidence only and is excluded from GLB.
    stage_mat = make_material("Preview only | slate studio", (0.028, 0.045, 0.07, 1), 0.84)
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.02))
    floor = bpy.context.object
    floor.name = "Preview only • studio floor"
    floor.data.materials.append(stage_mat)


def render_views(mesh: bpy.types.Object, rig: bpy.types.Object) -> None:
    EVIDENCE_DIR.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    bpy.ops.object.camera_add(location=(0, -6.5, 1.03))
    camera = bpy.context.object
    camera.name = "Turntable preview camera"
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 2.35
    camera.rotation_euler = (Vector((0, 0, 1.03)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = camera
    for view, location in (
        ("front", (0, -6.5, 1.03)),
        ("side", (6.5, 0, 1.03)),
        ("back", (0, 6.5, 1.03)),
    ):
        camera.location = location
        camera.rotation_euler = (Vector((0, 0, 1.03)) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = str(EVIDENCE_DIR / f"alfa-yuuki-{view}.png")
        bpy.ops.render.render(write_still=True)


def export_glb(rig: bpy.types.Object, mesh: bpy.types.Object) -> None:
    GLB_PATH.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    rig.select_set(True)
    mesh.select_set(True)
    bpy.context.view_layer.objects.active = rig
    kwargs = dict(
        filepath=str(GLB_PATH),
        export_format="GLB",
        use_selection=True,
        export_animations=True,
        export_animation_mode="ACTIONS",
        export_skins=True,
        export_morph=True,
        export_apply=True,
        export_yup=True,
        export_image_format="AUTO",
        export_nla_strips=False,
    )
    bpy.ops.export_scene.gltf(**kwargs)


def main() -> None:
    clear_scene()
    image = create_cloth_image()
    make_cloth_material(image)
    make_material("Hoodie | blue-black seam", (0.018, 0.025, 0.041, 1), 0.92)
    make_material("Identity | warm white", (0.82, 0.90, 1.0, 1), 0.42, 0.04)
    make_material("Identity | electric blue", (0.025, 0.30, 0.92, 1), 0.34, 0.15, (0.025, 0.08, 0.35))
    make_material("Skin | warm porcelain", (0.73, 0.48, 0.37, 1), 0.72)
    make_material("Face | muted rose", (0.30, 0.065, 0.07, 1), 0.56)
    make_material("Hair | blue-black", (0.012, 0.018, 0.032, 1), 0.32, 0.03)
    make_material("Hair | cool highlights", (0.035, 0.085, 0.17, 1), 0.34, 0.08)
    make_material("Eyes | porcelain white", (0.91, 0.96, 1, 1), 0.24)
    make_material("Eyes | sapphire", (0.015, 0.20, 0.82, 1), 0.20, 0.08, (0.015, 0.045, 0.28))
    make_material("Eyes | deep navy", (0.004, 0.018, 0.075, 1), 0.16)
    make_material("Eyes | catchlight", (0.95, 0.985, 1, 1), 0.1, 0, (0.6, 0.82, 1))
    make_material("Trousers | graphite", (0.08, 0.095, 0.13, 1), 0.82)
    make_material("Sneakers | ink leather", (0.025, 0.035, 0.055, 1), 0.46)
    make_material("Sneakers | pale sole", (0.57, 0.67, 0.8, 1), 0.63)

    rig = create_rig()
    add_character_geometry()
    mesh = join_character_meshes(rig)
    create_actions(rig)
    rig["character"] = "Alfa Yuuki"
    rig["height_m"] = HEIGHT
    rig["facial_controls"] = "head, brow.L, brow.R bones provide expression posing foundation"
    rig["animations"] = "Alfa | Idle; Alfa | Walk; Alfa | Run; Alfa | Jump"
    setup_studio()
    render_views(mesh, rig)
    export_glb(rig, mesh)
    # Store a repository-relative render target rather than this machine's path.
    bpy.context.scene.render.filepath = "//../../docs/evidence/m3/alfa-yuuki-"
    bpy.ops.object.select_all(action="DESELECT")
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.context.scene.frame_start = 0
    bpy.context.scene.frame_end = 48
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND_PATH))
    triangles = sum(len(poly.vertices) - 2 for poly in mesh.data.polygons)
    print(f"ALFA_REPORT height_m={HEIGHT} triangles={triangles} mesh_vertices={len(mesh.data.vertices)}")
    print(f"ALFA_REPORT material_count={len(mesh.data.materials)} uv_layer_count={len(mesh.data.uv_layers)} texture=512x512")
    print(f"ALFA_REPORT blend={BLEND_PATH} bytes={BLEND_PATH.stat().st_size}")
    print(f"ALFA_REPORT glb={GLB_PATH} bytes={GLB_PATH.stat().st_size}")
    print(f"ALFA_REPORT evidence={EVIDENCE_DIR}")


if __name__ == "__main__":
    main()
