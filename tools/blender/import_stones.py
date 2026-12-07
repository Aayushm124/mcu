"""Convert the supplied stone OBJ models (tools/blender/stones_src) into the site's model file.

Each OBJ has its faces turned outward, is centred on its bounding box, scaled so its largest side matches the site's
stone size, renamed stone_0 .. stone_5 in the order the site colours them
(blue, yellow, red, purple, green, orange), and exported as glTF JSON to
public/models/stones.json. Materials are dropped: the site applies its own crystal material.
"""
import os
import sys

import bpy  # must come before other Blender modules
import bmesh  # noqa: E402
from mathutils import Vector  # noqa: E402

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from model_stones import glb_to_embedded_json  # noqa: E402

SRC = os.path.join(HERE, "stones_src")
OUT_GLB = os.path.join(HERE, "out", "stones_imported.glb")
OUT_JSON = os.path.join(HERE, "..", "..", "public", "models", "stones.json")
# site colour order -> source file whose material colour matches
ORDER = ["Space_Stone", "Mind_Stone", "Reality_Stone", "Power_Stone", "Time_Stone", "Soul_Stone"]
DIAMETER = 0.44  # largest side of each stone in site units


def main():
    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for i, name in enumerate(ORDER):
        bpy.ops.wm.obj_import(filepath=os.path.join(SRC, f"{name}.obj"))
        obj = bpy.context.selected_objects[0]
        mesh = obj.data
        # centre the geometry on its bounding box
        lo = Vector((min(v.co[k] for v in mesh.vertices) for k in range(3)))
        hi = Vector((max(v.co[k] for v in mesh.vertices) for k in range(3)))
        centre = (lo + hi) / 2
        scale = DIAMETER / max(hi - lo)
        for v in mesh.vertices:
            v.co = (v.co - centre) * scale
        # make every face point outward (some supplied faces were wound inward)
        bm = bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(mesh)
        bm.free()
        for p in mesh.polygons:
            p.use_smooth = False  # keep crisp facets
        mesh.materials.clear()
        obj.name = mesh.name = f"stone_{i}"
        obj.location = (0, 0, 0)
        obj.rotation_euler = (0, 0, 0)
        obj.scale = (1, 1, 1)
    bpy.ops.export_scene.gltf(filepath=OUT_GLB, export_format="GLB", export_materials="NONE", export_yup=True)
    glb_to_embedded_json(OUT_GLB, OUT_JSON)
    print("wrote", os.path.abspath(OUT_JSON), os.path.getsize(OUT_JSON), "bytes")


if __name__ == "__main__":
    main()
