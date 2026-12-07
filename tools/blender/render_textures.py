"""Render the timeline tree's textures in Blender (Cycles, CPU, headless).

Outputs (in ./out):
  smoke_0..2.png  wispy volumetric smoke puffs, white on transparent, for the canopy clouds
  mist.png        a long, streaky mist band, white on transparent, for the ground mist
  backdrop.jpg    a dark emerald nebula with faint stars, for the scene background
All procedural: noise-driven volumes and shaders, no reference imagery.
"""
import math
import os
import sys

import bpy

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
os.makedirs(OUT, exist_ok=True)
QUICK = "--quick" in sys.argv


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 24 if QUICK else 48
    sc.cycles.use_denoising = True
    sc.cycles.volume_bounces = 2
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    world = bpy.data.worlds.new("World")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0
    sc.world = world
    return sc


def ortho_camera(sc, scale, y=-6):
    cam_data = bpy.data.cameras.new("Cam")
    cam_data.type = "ORTHO"
    cam_data.ortho_scale = scale
    cam = bpy.data.objects.new("Cam", cam_data)
    cam.location = (0, y, 0)
    cam.rotation_euler = (math.radians(90), 0, 0)
    sc.collection.objects.link(cam)
    sc.camera = cam


def link(nt, a, out, b, inp):
    nt.links.new(a.outputs[out], b.inputs[inp])


def volume_material(name, seed, scale, detail, distortion, stretch=(1, 1, 1), falloff_power=1.6, density=6.0, emission=2.4):
    """Density = fractal noise shaped by a soft radial falloff; self-lit white emission so it reads as glowing smoke."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    vol = nt.nodes.new("ShaderNodeVolumePrincipled")
    vol.inputs["Color"].default_value = (1, 1, 1, 1)
    vol.inputs["Emission Color"].default_value = (1, 1, 1, 1)
    vol.inputs["Absorption Color"].default_value = (0, 0, 0, 1)

    coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = stretch
    link(nt, coord, "Object", mapping, "Vector")

    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.noise_dimensions = "4D"
    noise.inputs["W"].default_value = seed
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = detail
    noise.inputs["Roughness"].default_value = 0.68
    noise.inputs["Distortion"].default_value = distortion
    link(nt, mapping, "Vector", noise, "Vector")

    # soft spherical falloff so the puff fades to nothing at the edges
    length = nt.nodes.new("ShaderNodeVectorMath")
    length.operation = "LENGTH"
    link(nt, mapping, "Vector", length, "Vector")
    fall = nt.nodes.new("ShaderNodeMapRange")
    fall.inputs["From Min"].default_value = 0.15
    fall.inputs["From Max"].default_value = 1.0
    fall.inputs["To Min"].default_value = 1.0
    fall.inputs["To Max"].default_value = 0.0
    link(nt, length, "Value", fall, "Value")
    shaped = nt.nodes.new("ShaderNodeMath")
    shaped.operation = "POWER"
    shaped.inputs[1].default_value = falloff_power
    link(nt, fall, "Result", shaped, 0)

    # carve wisps: keep only the upper part of the noise
    ramp = nt.nodes.new("ShaderNodeMapRange")
    ramp.inputs["From Min"].default_value = 0.5
    ramp.inputs["From Max"].default_value = 0.74
    link(nt, noise, "Fac", ramp, "Value")

    mul = nt.nodes.new("ShaderNodeMath")
    mul.operation = "MULTIPLY"
    link(nt, ramp, "Result", mul, 0)
    link(nt, shaped, "Value", mul, 1)

    dens = nt.nodes.new("ShaderNodeMath")
    dens.operation = "MULTIPLY"
    dens.inputs[1].default_value = density
    link(nt, mul, "Value", dens, 0)
    link(nt, dens, "Value", vol, "Density")

    emi = nt.nodes.new("ShaderNodeMath")
    emi.operation = "MULTIPLY"
    emi.inputs[1].default_value = emission
    link(nt, mul, "Value", emi, 0)
    link(nt, emi, "Value", vol, "Emission Strength")

    link(nt, vol, "Volume", out, "Volume")
    return mat


def render_volume(path, mat, size, cam_scale, dims=(2, 2, 2)):
    sc = bpy.context.scene
    bpy.ops.mesh.primitive_cube_add(size=2)
    cube = bpy.context.active_object
    cube.scale = (dims[0] / 2, dims[1] / 2, dims[2] / 2)
    cube.data.materials.append(mat)
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = size
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.filepath = path
    ortho_camera(sc, cam_scale)
    bpy.ops.render.render(write_still=True)
    print("wrote", path)


def smoke(i):
    sc = reset()
    seeds = [3.1, 7.7, 12.4]
    scales = [1.6, 2.1, 1.3]
    mat = volume_material(f"smoke{i}", seeds[i], scales[i], detail=12, distortion=0.9 + i * 0.25, density=9.0, emission=3.2)
    render_volume(os.path.join(OUT, f"smoke_{i}.png"), mat, (512, 512) if not QUICK else (256, 256), 2.05)


def mist():
    sc = reset()
    mat = volume_material("mist", 21.0, 1.6, detail=10, distortion=0.6, stretch=(1.0, 1.0, 1.0), falloff_power=1.1, density=6.0, emission=2.6)
    # a wide, shallow band; the camera sees it from the front
    render_volume(os.path.join(OUT, "mist.png"), mat, (1024, 384) if not QUICK else (512, 192), 3.6, dims=(3.5, 1.4, 1.3))


def backdrop():
    sc = reset()
    sc.cycles.samples = 16
    sc.render.film_transparent = False
    w, h = (2048, 1152) if not QUICK else (1024, 576)
    sc.render.resolution_x, sc.render.resolution_y = w, h
    bpy.ops.mesh.primitive_plane_add(size=1)
    plane = bpy.context.active_object
    plane.rotation_euler = (math.radians(90), 0, 0)
    plane.scale = (16 / 9 * 2, 2, 1)
    mat = bpy.data.materials.new("nebula")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emit = nt.nodes.new("ShaderNodeEmission")
    coord = nt.nodes.new("ShaderNodeTexCoord")

    # large soft clouds of nebula
    n1 = nt.nodes.new("ShaderNodeTexNoise")
    n1.inputs["Scale"].default_value = 1.6
    n1.inputs["Detail"].default_value = 10
    n1.inputs["Roughness"].default_value = 0.6
    n1.inputs["Distortion"].default_value = 0.45
    link(nt, coord, "Object", n1, "Vector")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    cr = ramp.color_ramp
    cr.elements[0].position = 0.38
    cr.elements[0].color = (0.0004, 0.0016, 0.001, 1)
    cr.elements[1].position = 0.8
    cr.elements[1].color = (0.007, 0.04, 0.022, 1)
    mid = cr.elements.new(0.6)
    mid.color = (0.0018, 0.011, 0.006, 1)
    link(nt, n1, "Fac", ramp, "Fac")

    # brighter centre, darker edges
    length = nt.nodes.new("ShaderNodeVectorMath")
    length.operation = "LENGTH"
    link(nt, coord, "Object", length, "Vector")
    vign = nt.nodes.new("ShaderNodeMapRange")
    vign.inputs["From Min"].default_value = 0.2
    vign.inputs["From Max"].default_value = 1.9
    vign.inputs["To Min"].default_value = 1.4
    vign.inputs["To Max"].default_value = 0.25
    link(nt, length, "Value", vign, "Value")
    shade = nt.nodes.new("ShaderNodeMixRGB")
    shade.blend_type = "MULTIPLY"
    shade.inputs["Fac"].default_value = 1
    link(nt, ramp, "Color", shade, "Color1")
    link(nt, vign, "Result", shade, "Color2")

    # faint stars from fine voronoi points
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.feature = "DISTANCE_TO_EDGE" if False else "F1"
    vor.inputs["Scale"].default_value = 34
    link(nt, coord, "Object", vor, "Vector")
    starmap = nt.nodes.new("ShaderNodeMapRange")
    starmap.inputs["From Min"].default_value = 0.07
    starmap.inputs["From Max"].default_value = 0.0
    starmap.inputs["To Min"].default_value = 0
    starmap.inputs["To Max"].default_value = 0.55
    link(nt, vor, "Distance", starmap, "Value")
    pick = nt.nodes.new("ShaderNodeMath")  # keep only some cells as stars
    pick.operation = "GREATER_THAN"
    pick.inputs[1].default_value = 0.9
    sep = nt.nodes.new("ShaderNodeSeparateColor")
    link(nt, vor, "Color", sep, "Color")
    link(nt, sep, "Red", pick, 0)
    stars = nt.nodes.new("ShaderNodeMath")
    stars.operation = "MULTIPLY"
    link(nt, starmap, "Result", stars, 0)
    link(nt, pick, "Value", stars, 1)
    star_rgb = nt.nodes.new("ShaderNodeCombineColor")
    for ch, k in (("Red", 0.85), ("Green", 1.0), ("Blue", 0.9)):
        m = nt.nodes.new("ShaderNodeMath")
        m.operation = "MULTIPLY"
        m.inputs[1].default_value = k
        link(nt, stars, "Value", m, 0)
        link(nt, m, "Value", star_rgb, ch)
    add = nt.nodes.new("ShaderNodeMixRGB")
    add.blend_type = "ADD"
    add.inputs["Fac"].default_value = 1
    link(nt, shade, "Color", add, "Color1")
    link(nt, star_rgb, "Color", add, "Color2")

    link(nt, add, "Color", emit, "Color")
    link(nt, emit, "Emission", out, "Surface")
    plane.data.materials.append(mat)
    sc.render.image_settings.file_format = "JPEG"
    sc.render.image_settings.quality = 88
    sc.render.filepath = os.path.join(OUT, "backdrop.jpg")
    ortho_camera(sc, 16 / 9 * 2)
    bpy.ops.render.render(write_still=True)
    print("wrote backdrop")


if __name__ == "__main__":
    which = [a for a in sys.argv if a in ("smoke", "mist", "backdrop")]
    if not which or "smoke" in which:
        for i in range(3):
            smoke(i)
    if not which or "mist" in which:
        mist()
    if not which or "backdrop" in which:
        backdrop()
