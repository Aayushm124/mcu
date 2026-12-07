"""Model six rough, uncut crystal stones for Phase 3 and export them as one glTF binary.

Each stone is a natural-looking rough crystal: the convex hull of jittered points on a
stretched sphere gives chunky, irregular facets, like raw gemstone before it is cut.
Every stone gets its own seed, proportions and facet count, so all six are one-offs.
Output: public/models/stones.json (a glTF 2.0 file in its JSON form, buffers embedded) with meshes stone_0 .. stone_5 (no materials; the site
applies a glassy crystal material in three.js). Renders a preview to ./out/stones_preview.png.
"""
import math
import os
import random
import sys

import bpy  # must come before bmesh when Blender runs as a Python module
import bmesh  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
OUT_GLB = os.path.join(HERE, "out", "stones.glb")
OUT_GLTF = os.path.join(ROOT, "public", "models", "stones.json")
OUT_PREVIEW = os.path.join(HERE, "out", "stones_preview.png")
os.makedirs(os.path.dirname(OUT_GLTF), exist_ok=True)
os.makedirs(os.path.dirname(OUT_PREVIEW), exist_ok=True)

# (seed, points, stretch x/y/z, jitter) per stone: varied silhouettes from chunky to elongated
STONES = [
    (11, 52, (1.0, 1.25, 0.85), 0.13),
    (27, 44, (1.15, 1.0, 0.9), 0.15),
    (43, 60, (0.95, 1.1, 1.05), 0.11),
    (58, 40, (1.25, 0.95, 0.8), 0.16),
    (71, 56, (0.9, 1.3, 0.9), 0.12),
    (96, 48, (1.05, 1.05, 1.0), 0.14),
]
SIZE = 0.22  # roughly the radius of each stone in site units


def rough_crystal(name, seed, count, stretch, jitter):
    rnd = random.Random(seed)
    bm = bmesh.new()
    golden = math.pi * (3 - math.sqrt(5))
    for i in range(count):
        # spread points evenly over a sphere, then push them in and out
        y = 1 - (i + 0.5) / count * 2
        r = math.sqrt(1 - y * y)
        a = golden * i + rnd.uniform(-0.4, 0.4)
        k = 1 + rnd.uniform(-jitter, jitter)
        bm.verts.new((math.cos(a) * r * stretch[0] * k, y * stretch[1] * k, math.sin(a) * r * stretch[2] * k))
    bmesh.ops.convex_hull(bm, input=bm.verts)
    # merge near-coplanar triangles into larger natural facets
    bmesh.ops.dissolve_limit(bm, angle_limit=math.radians(4), verts=bm.verts, edges=bm.edges)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.scale(bm, vec=(SIZE, SIZE, SIZE), verts=bm.verts)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    for p in mesh.polygons:
        p.use_smooth = False
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    return obj


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    objs = [rough_crystal(f"stone_{i}", *s) for i, s in enumerate(STONES)]
    for i, o in enumerate(objs):
        o.location = ((i - 2.5) * 0.6, 0, 0)

    # preview render
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 48
    sc.render.resolution_x, sc.render.resolution_y = 1200, 360
    sc.render.film_transparent = False
    colours = [(0.15, 0.35, 1), (1, 0.8, 0.1), (1, 0.08, 0.12), (0.55, 0.2, 1), (0.1, 1, 0.4), (1, 0.45, 0.05)]
    for o, c in zip(objs, colours):
        m = bpy.data.materials.new(o.name)
        m.use_nodes = True
        b = m.node_tree.nodes["Principled BSDF"]
        b.inputs["Base Color"].default_value = (*c, 1)
        b.inputs["Roughness"].default_value = 0.08
        b.inputs["Transmission Weight"].default_value = 0.7
        b.inputs["IOR"].default_value = 1.6
        b.inputs["Emission Color"].default_value = (*c, 1)
        b.inputs["Emission Strength"].default_value = 0.6
        o.data.materials.append(m)
    world = bpy.data.worlds.new("W")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.01, 0.03, 0.02, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 1
    sc.world = world
    light = bpy.data.objects.new("L", bpy.data.lights.new("L", "AREA"))
    light.data.energy = 120
    light.data.size = 3
    light.location = (-1, -2, 2.5)
    light.rotation_euler = (math.radians(40), 0, math.radians(-20))
    sc.collection.objects.link(light)
    cam = bpy.data.objects.new("C", bpy.data.cameras.new("C"))
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 3.9
    cam.location = (0, -5, 0.6)
    cam.rotation_euler = (math.radians(83), 0, 0)
    sc.collection.objects.link(cam)
    sc.camera = cam
    sc.render.filepath = OUT_PREVIEW
    bpy.ops.render.render(write_still=True)

    # export the bare meshes, centred at the origin
    for o in objs:
        o.location = (0, 0, 0)
        o.data.materials.clear()
    bpy.data.objects.remove(light)
    bpy.data.objects.remove(cam)
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB", export_materials="NONE", export_yup=True)
    glb_to_embedded_json(OUT_GLB, OUT_GLTF)
    print("wrote", OUT_GLTF, os.path.getsize(OUT_GLTF), "bytes")


def glb_to_embedded_json(glb_path, json_path):
    """Repack a .glb as plain glTF JSON with its binary buffer embedded as a data URI (servable as .json)."""
    import base64
    import json
    import struct

    with open(glb_path, "rb") as f:
        data = f.read()
    magic, _version, _length = struct.unpack_from("<4sII", data, 0)
    assert magic == b"glTF"
    offset, doc, binary = 12, None, b""
    while offset < len(data):
        chunk_len, chunk_type = struct.unpack_from("<II", data, offset)
        chunk = data[offset + 8 : offset + 8 + chunk_len]
        if chunk_type == 0x4E4F534A:  # JSON
            doc = json.loads(chunk.decode("utf-8"))
        elif chunk_type == 0x004E4942:  # BIN
            binary = chunk
        offset += 8 + chunk_len
    doc["buffers"][0]["uri"] = "data:application/octet-stream;base64," + base64.b64encode(binary).decode("ascii")
    with open(json_path, "w") as f:
        json.dump(doc, f, separators=(",", ":"))


if __name__ == "__main__":
    main()
