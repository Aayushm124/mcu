"""Render the planet textures for the Phase 6 "incursion" scene in Blender (Cycles, CPU, headless).

Outputs (in ./out), all equirectangular (2:1) so they wrap a sphere seamlessly:
  planet_home.png   blue oceans, green-brown continents, ice caps
  planet_other.png  the alternate Earth: dark teal seas, rust and amber continents
  clouds.png        white cloud layer on transparent
Procedural only: 3D noise sampled on the sphere, no reference imagery.
"""
import math
import os
import sys

import bpy

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
os.makedirs(OUT, exist_ok=True)
QUICK = "--quick" in sys.argv
W, H = (1024, 512) if QUICK else (2048, 1024)


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 4
    sc.cycles.use_denoising = False
    sc.view_settings.view_transform = "Standard"
    sc.render.resolution_x, sc.render.resolution_y = W, H
    world = bpy.data.worlds.new("World")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0
    sc.world = world
    cam_data = bpy.data.cameras.new("Cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = 2
    cam = bpy.data.objects.new("Cam", cam_data)
    cam.location = (0, 0, 5)
    sc.collection.objects.link(cam)
    sc.camera = cam
    bpy.ops.mesh.primitive_plane_add(size=1)
    plane = bpy.context.active_object
    plane.scale = (2, 1, 1)  # 2:1, UVs still run 0..1
    return sc, plane


def node(nt, kind, **inputs):
    n = nt.nodes.new(kind)
    for k, v in inputs.items():
        n.inputs[k].default_value = v
    return n


def link(nt, a, out, b, inp):
    nt.links.new(a.outputs[out], b.inputs[inp])


def math_node(nt, op, a=None, b=None):
    n = nt.nodes.new("ShaderNodeMath")
    n.operation = op
    if isinstance(a, (int, float)):
        n.inputs[0].default_value = a
    if isinstance(b, (int, float)):
        n.inputs[1].default_value = b
    return n


def sphere_point(nt):
    """UV (u, v) -> point on the unit sphere, so noise wraps seamlessly at the seam and poles."""
    uv = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    link(nt, uv, "UV", sep, "Vector")
    lon = math_node(nt, "MULTIPLY", None, 2 * math.pi)
    link(nt, sep, "X", lon, 0)
    lat0 = math_node(nt, "SUBTRACT", None, 0.5)
    link(nt, sep, "Y", lat0, 0)
    lat = math_node(nt, "MULTIPLY", None, math.pi)
    link(nt, lat0, "Value", lat, 0)
    clat = math_node(nt, "COSINE")
    link(nt, lat, "Value", clat, 0)
    slat = math_node(nt, "SINE")
    link(nt, lat, "Value", slat, 0)
    clon = math_node(nt, "COSINE")
    link(nt, lon, "Value", clon, 0)
    slon = math_node(nt, "SINE")
    link(nt, lon, "Value", slon, 0)
    x = math_node(nt, "MULTIPLY")
    link(nt, clat, "Value", x, 0)
    link(nt, clon, "Value", x, 1)
    y = math_node(nt, "MULTIPLY")
    link(nt, clat, "Value", y, 0)
    link(nt, slon, "Value", y, 1)
    comb = nt.nodes.new("ShaderNodeCombineXYZ")
    link(nt, x, "Value", comb, "X")
    link(nt, y, "Value", comb, "Y")
    link(nt, slat, "Value", comb, "Z")
    return comb, slat


def ramp(nt, stops):
    r = nt.nodes.new("ShaderNodeValToRGB")
    cr = r.color_ramp
    cr.elements[0].position, cr.elements[0].color = stops[0]
    cr.elements[1].position, cr.elements[1].color = stops[-1]
    for pos, col in stops[1:-1]:
        e = cr.elements.new(pos)
        e.color = col
    return r


def planet(name, seed, palette, ice=(0.92, 0.95, 0.98, 1)):
    sc, plane = reset()
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emit = nt.nodes.new("ShaderNodeEmission")
    p, z = sphere_point(nt)

    # continents: large-scale fractal noise
    land = node(nt, "ShaderNodeTexNoise", Scale=1.35, Detail=12.0, Roughness=0.58, Distortion=0.35)
    land.noise_dimensions = "4D"
    land.inputs["W"].default_value = seed
    link(nt, p, "Vector", land, "Vector")
    terrain = ramp(nt, palette)
    link(nt, land, "Fac", terrain, "Fac")

    # ice caps toward the poles, with a ragged edge
    az = math_node(nt, "ABSOLUTE")
    link(nt, z, "Value", az, 0)
    jag = node(nt, "ShaderNodeTexNoise", Scale=6.0, Detail=6.0)
    link(nt, p, "Vector", jag, "Vector")
    wobble = math_node(nt, "MULTIPLY", None, 0.12)
    link(nt, jag, "Fac", wobble, 0)
    jagged = math_node(nt, "ADD")
    link(nt, az, "Value", jagged, 0)
    link(nt, wobble, "Value", jagged, 1)
    cap = nt.nodes.new("ShaderNodeMapRange")
    cap.inputs["From Min"].default_value = 0.97
    cap.inputs["From Max"].default_value = 1.0
    link(nt, jagged, "Value", cap, "Value")
    mix = nt.nodes.new("ShaderNodeMixRGB")
    link(nt, cap, "Result", mix, "Fac")
    link(nt, terrain, "Color", mix, "Color1")
    mix.inputs["Color2"].default_value = ice
    link(nt, mix, "Color", emit, "Color")
    link(nt, emit, "Emission", out, "Surface")
    plane.data.materials.append(mat)
    sc.render.film_transparent = False
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGB"
    sc.render.filepath = os.path.join(OUT, f"{name}.png")
    bpy.ops.render.render(write_still=True)
    print("wrote", name)


def clouds():
    sc, plane = reset()
    mat = bpy.data.materials.new("clouds")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emit = nt.nodes.new("ShaderNodeEmission")
    transp = nt.nodes.new("ShaderNodeBsdfTransparent")
    mix = nt.nodes.new("ShaderNodeMixShader")
    p, _ = sphere_point(nt)
    n = node(nt, "ShaderNodeTexNoise", Scale=2.6, Detail=14.0, Roughness=0.6, Distortion=0.5)
    link(nt, p, "Vector", n, "Vector")
    cover = nt.nodes.new("ShaderNodeMapRange")
    cover.inputs["From Min"].default_value = 0.5
    cover.inputs["From Max"].default_value = 0.7
    link(nt, n, "Fac", cover, "Value")
    emit.inputs["Color"].default_value = (1, 1, 1, 1)
    link(nt, cover, "Result", mix, "Fac")
    link(nt, transp, "BSDF", mix, 1)
    link(nt, emit, "Emission", mix, 2)
    link(nt, mix, "Shader", out, "Surface")
    plane.data.materials.append(mat)
    sc.render.film_transparent = True
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.filepath = os.path.join(OUT, "clouds.png")
    bpy.ops.render.render(write_still=True)
    print("wrote clouds")


HOME = [  # deep ocean -> shallows -> coast -> green -> brown highlands -> rock
    (0.0, (0.004, 0.018, 0.07, 1)),
    (0.44, (0.01, 0.06, 0.2, 1)),
    (0.5, (0.03, 0.2, 0.32, 1)),
    (0.52, (0.42, 0.38, 0.22, 1)),
    (0.56, (0.06, 0.2, 0.05, 1)),
    (0.72, (0.18, 0.22, 0.07, 1)),
    (0.82, (0.3, 0.2, 0.1, 1)),
    (1.0, (0.55, 0.5, 0.45, 1)),
]
OTHER = [  # the alternate Earth: dark teal seas, rust and amber land
    (0.0, (0.006, 0.03, 0.035, 1)),
    (0.42, (0.012, 0.08, 0.09, 1)),
    (0.48, (0.06, 0.2, 0.2, 1)),
    (0.5, (0.6, 0.38, 0.15, 1)),
    (0.56, (0.42, 0.16, 0.05, 1)),
    (0.74, (0.62, 0.3, 0.08, 1)),
    (0.86, (0.3, 0.1, 0.05, 1)),
    (1.0, (0.7, 0.55, 0.4, 1)),
]

if __name__ == "__main__":
    planet("planet_home", 4.2, HOME)
    planet("planet_other", 17.9, OTHER, ice=(0.95, 0.85, 0.75, 1))
    clouds()
