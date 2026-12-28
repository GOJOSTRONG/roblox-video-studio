#!/usr/bin/env python3
"""
Headless Blender 5.3.1 Cycles PBR Baker & High-Craft GLB Asset Pipeline (v12)
=============================================================================
Reusable module for building 24-32 segment beveled meshes with Weighted Normals,
procedural Cycles shaders (AO crevices + Pointiness edge highlights + grain/bump),
smart UV unwrapping, Cycles PBR baking (Albedo + packed ORM [AO/Roughness/Metallic]
+ Tangent Normal), standards-compliant glTF 2.0 .glb export, and 4-panel Cycles QA!

Run inside Blender 5.3+:
  blender --background --factory-startup --python scripts/demo_bake_trophy_v12.py
"""

import json
import math
import os
import site
import struct
import sys
import tempfile

import bpy
import bmesh
from mathutils import Euler, Matrix, Vector

_user_site = site.getusersitepackages()
if _user_site and os.path.isdir(_user_site) and _user_site not in sys.path:
    sys.path.append(_user_site)

from PIL import Image, ImageDraw, ImageFont

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))


# =============================================================================
# 1. Scene & Color Utilities
# =============================================================================

def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def srgb_to_linear(c):
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def col_srgb(r, g, b, a=1.0):
    return (srgb_to_linear(r / 255.0), srgb_to_linear(g / 255.0), srgb_to_linear(b / 255.0), a)


def set_smooth_weighted(obj, keep_sharp=True):
    """Smooth shading + WeightedNormal (Blender 5.x safe; never touches deprecated use_auto_smooth)."""
    if obj.type != "MESH" or not obj.data:
        return
    polys = obj.data.polygons
    if len(polys) > 0:
        polys.foreach_set("use_smooth", [True] * len(polys))
        obj.data.update()
    wn = obj.modifiers.new(name="WeightedNormal", type="WEIGHTED_NORMAL")
    wn.keep_sharp = keep_sharp
    wn.weight = 50


def add_bevel_weighted(obj, width=0.018, segments=2, angle_deg=32.0):
    """Apply smooth Bevel + WeightedNormal stack to any hard-surface mesh."""
    if obj.type != "MESH" or not obj.data:
        return
    if width > 0.0:
        bev = obj.modifiers.new(name="Bevel", type="BEVEL")
        bev.width = width
        bev.segments = segments
        bev.limit_method = "ANGLE"
        bev.angle_limit = math.radians(angle_deg)
        bev.use_clamp_overlap = True
    set_smooth_weighted(obj, keep_sharp=True)


# =============================================================================
# 2. High-Craft Procedural Geometry Helpers (24-32 Segments)
# =============================================================================

def create_lathe_mesh(name, profile_rz, segments=32, mat=None, loc=(0, 0, 0), rot=(0, 0, 0), cap_ends=True):
    """
    Revolve a 2D profile [(radius, z), ...] around Z with 24-32 smooth segments.
    Automatically avoids zero-radius degenerate rings and sets clean outward normals.
    """
    bm = bmesh.new()
    rings = []
    for r, z in profile_rz:
        if r <= 1e-5:
            v_center = bm.verts.new((0.0, 0.0, z))
            rings.append([v_center])
        else:
            ring = []
            for s in range(segments):
                ang = (2.0 * math.pi * s) / segments
                ring.append(bm.verts.new((math.cos(ang) * r, math.sin(ang) * r, z)))
            rings.append(ring)

    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        if len(r0) == 1 and len(r1) == segments:
            c = r0[0]
            for s in range(segments):
                try:
                    bm.faces.new((c, r1[s], r1[(s + 1) % segments]))
                except ValueError:
                    pass
        elif len(r0) == segments and len(r1) == 1:
            c = r1[0]
            for s in range(segments):
                try:
                    bm.faces.new((r0[s], r0[(s + 1) % segments], c))
                except ValueError:
                    pass
        elif len(r0) == segments and len(r1) == segments:
            for s in range(segments):
                sn = (s + 1) % segments
                try:
                    bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
                except ValueError:
                    pass

    if cap_ends:
        if len(rings[0]) == segments:
            try:
                bm.faces.new(list(reversed(rings[0])))
            except ValueError:
                pass
        if len(rings[-1]) == segments:
            try:
                bm.faces.new(rings[-1])
            except ValueError:
                pass

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = Euler(rot, "XYZ")
    if mat:
        obj.data.materials.append(mat)
    set_smooth_weighted(obj)
    return obj


def create_beveled_prism(name, size=(1, 1, 1), loc=(0, 0, 0), rot=(0, 0, 0), bevel_w=0.02, bevel_segs=3, mat=None):
    """Create a beveled box with smooth WeightedNormals."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=Vector(size), verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = Euler(rot, "XYZ")
    if mat:
        obj.data.materials.append(mat)
    add_bevel_weighted(obj, width=bevel_w, segments=bevel_segs)
    return obj


def _catmull_rom_pts(pts_xyzr, steps_per_seg=5):
    """Smoothly subdivide [(x,y,z,r), ...] along a centripetal-like Catmull-Rom spline."""
    n = len(pts_xyzr)
    if n < 3 or steps_per_seg <= 1:
        return list(pts_xyzr)
    out = []
    for i in range(n - 1):
        p0 = pts_xyzr[max(0, i - 1)]
        p1 = pts_xyzr[i]
        p2 = pts_xyzr[i + 1]
        p3 = pts_xyzr[min(n - 1, i + 2)]
        seg_steps = steps_per_seg if i < n - 2 else steps_per_seg + 1
        for s in range(seg_steps):
            t = s / float(steps_per_seg)
            t2, t3 = t * t, t * t * t
            row = []
            for k in range(4):
                v = 0.5 * (
                    (2.0 * p1[k])
                    + (-p0[k] + p2[k]) * t
                    + (2.0 * p0[k] - 5.0 * p1[k] + 4.0 * p2[k] - p3[k]) * t2
                    + (-p0[k] + 3.0 * p1[k] - 3.0 * p2[k] + p3[k]) * t3
                )
                row.append(v)
            out.append(tuple(row))
    return out


def create_tube_along_points(name, pts_xyzr, ring_segs=24, mat=None, cap_ends=True, smooth_steps=5):
    """
    Sweep a smooth circular cross-section along [(x, y, z, radius), ...] using
    Catmull-Rom spline smoothing + parallel-transport frames (zero angular kinks
    and zero twist flipping!) for buttery-smooth handles, pipes, cables, and arches.
    """
    pts_dense = _catmull_rom_pts(pts_xyzr, steps_per_seg=smooth_steps)
    bm = bmesh.new()
    pts = [Vector((p[0], p[1], p[2])) for p in pts_dense]
    rads = [max(0.002, p[3]) for p in pts_dense]
    n = len(pts)
    assert n >= 2, "Need at least 2 points for tube sweep"

    tangents = []
    for i in range(n):
        if i == 0:
            t = (pts[1] - pts[0]).normalized()
        elif i == n - 1:
            t = (pts[-1] - pts[-2]).normalized()
        else:
            t = (pts[i + 1] - pts[i - 1]).normalized()
        tangents.append(t)

    # Parallel transport frame
    up_ref = Vector((0.0, 1.0, 0.0)) if abs(tangents[0].y) < 0.9 else Vector((1.0, 0.0, 0.0))
    normal = tangents[0].cross(up_ref).normalized()
    rings = []
    for i in range(n):
        t = tangents[i]
        if i > 0:
            rot_q = tangents[i - 1].rotation_difference(t)
            normal = (rot_q @ normal).normalized()
            normal = (normal - t * normal.dot(t)).normalized()
        binorm = t.cross(normal).normalized()
        r = rads[i]
        ring = []
        for s in range(ring_segs):
            ang = (2.0 * math.pi * s) / ring_segs
            off = (normal * math.cos(ang) + binorm * math.sin(ang)) * r
            ring.append(bm.verts.new(pts[i] + off))
        rings.append(ring)

    for i in range(n - 1):
        r0, r1 = rings[i], rings[i + 1]
        for s in range(ring_segs):
            sn = (s + 1) % ring_segs
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))

    if cap_ends:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    if mat:
        obj.data.materials.append(mat)
    set_smooth_weighted(obj)
    return obj


# =============================================================================
# 3. Procedural Cycles PBR Material Library (AO + Pointiness + Grain + Bump)
# =============================================================================

def _add_mix_rgba(nt, factor_socket, color_a_socket, color_b_rgba):
    """Blender 4.x/5.x safe RGBA Mix helper (selects true RGBA sockets, not Float A/B!)."""
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MIX"
    rgba_in = [s for s in mix.inputs if s.type == "RGBA"]
    rgba_out = [s for s in mix.outputs if s.type == "RGBA"][0]
    nt.links.new(factor_socket, mix.inputs[0])  # Float Factor
    nt.links.new(color_a_socket, rgba_in[0])
    rgba_in[1].default_value = color_b_rgba
    return rgba_out


def make_procedural_pbr_mat(
    name,
    base_255=(200, 180, 150),
    crevice_255=(85, 68, 52),
    edge_255=(245, 232, 200),
    roughness=0.45,
    rough_var=0.14,
    metallic=0.0,
    noise_scale=14.0,
    bump_strength=0.18,
    ao_dist=0.35,
    ao_strength=0.55,
    edge_strength=0.32,
    wave_scale=0.0,
    wave_dir="Z",
    emission_255=None,
    emission_strength=0.0,
):
    """
    Rich Cycles procedural PBR shader designed specifically for texture baking:
      - Baked Ambient Occlusion darkens deep crevices into Base Color
      - Geometry Pointiness highlights beveled edges with subtle edge wear
      - 3D Object-space Noise (plus optional Wave wood/brushed grain) varies color,
        roughness, and surface micro-bump (baked directly into Tangent Normal map!)
    """
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # Store numeric metallic on custom property for deterministic Emit-pass metallic bake
    mat["bake_metallic_const"] = float(metallic)

    tex_coord = nt.nodes.new("ShaderNodeTexCoord")

    # 3D Procedural Noise (surface color variation + roughness + micro-bump)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = noise_scale
    noise.inputs["Detail"].default_value = 7.0
    noise.inputs["Roughness"].default_value = 0.58
    nt.links.new(tex_coord.outputs["Object"], noise.inputs["Vector"])

    # Optional directional wave grain (wood grain or brushed metal)
    grain_out = noise.outputs["Fac"]
    if wave_scale > 0.0:
        wave = nt.nodes.new("ShaderNodeTexWave")
        wave.wave_type = "BANDS"
        wave.bands_direction = wave_dir
        wave.inputs["Scale"].default_value = wave_scale
        wave.inputs["Distortion"].default_value = 4.2
        wave.inputs["Detail"].default_value = 5.0
        nt.links.new(tex_coord.outputs["Object"], wave.inputs["Vector"])

        mix_grain = nt.nodes.new("ShaderNodeMath")
        mix_grain.operation = "MULTIPLY_ADD"
        mix_grain.inputs[1].default_value = 0.65
        nt.links.new(wave.outputs["Fac"], mix_grain.inputs[0])
        mix_n = nt.nodes.new("ShaderNodeMath")
        mix_n.operation = "MULTIPLY"
        mix_n.inputs[1].default_value = 0.35
        nt.links.new(noise.outputs["Fac"], mix_n.inputs[0])
        nt.links.new(mix_n.outputs["Value"], mix_grain.inputs[2])
        grain_out = mix_grain.outputs["Value"]

    # Base color subtle tonal variation from grain
    ramp_base = nt.nodes.new("ShaderNodeValToRGB")
    ramp_base.color_ramp.elements[0].position = 0.25
    ramp_base.color_ramp.elements[0].color = col_srgb(
        int(base_255[0] * 0.84), int(base_255[1] * 0.84), int(base_255[2] * 0.84)
    )
    ramp_base.color_ramp.elements[1].position = 0.78
    ramp_base.color_ramp.elements[1].color = col_srgb(
        min(255, int(base_255[0] * 1.10)), min(255, int(base_255[1] * 1.10)), min(255, int(base_255[2] * 1.10))
    )
    nt.links.new(grain_out, ramp_base.inputs["Fac"])

    # Cycles Ambient Occlusion crevice darkening
    ao_node = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao_node.samples = 8
    ao_node.inputs["Distance"].default_value = ao_dist

    ao_ramp = nt.nodes.new("ShaderNodeValToRGB")
    ao_ramp.color_ramp.elements[0].position = 0.15
    ao_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    ao_ramp.color_ramp.elements[1].position = 0.88
    ao_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(ao_node.outputs["AO"], ao_ramp.inputs["Fac"])

    # Mix crevice tint where AO is dark
    inv_ao = nt.nodes.new("ShaderNodeMath")
    inv_ao.operation = "SUBTRACT"
    inv_ao.inputs[0].default_value = 1.0
    nt.links.new(ao_ramp.outputs["Color"], inv_ao.inputs[1])

    crev_fac = nt.nodes.new("ShaderNodeMath")
    crev_fac.operation = "MULTIPLY"
    crev_fac.inputs[1].default_value = ao_strength
    nt.links.new(inv_ao.outputs["Value"], crev_fac.inputs[0])

    mix_ao_out = _add_mix_rgba(nt, crev_fac.outputs["Value"], ramp_base.outputs["Color"], col_srgb(*crevice_255))

    # Geometry Pointiness -> edge curvature highlight!
    geom = nt.nodes.new("ShaderNodeNewGeometry")
    pt_ramp = nt.nodes.new("ShaderNodeValToRGB")
    pt_ramp.color_ramp.elements[0].position = 0.515
    pt_ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1.0)
    pt_ramp.color_ramp.elements[1].position = 0.62
    pt_ramp.color_ramp.elements[1].color = (1.0, 1.0, 1.0, 1.0)
    nt.links.new(geom.outputs["Pointiness"], pt_ramp.inputs["Fac"])

    edge_fac = nt.nodes.new("ShaderNodeMath")
    edge_fac.operation = "MULTIPLY"
    edge_fac.inputs[1].default_value = edge_strength
    nt.links.new(pt_ramp.outputs["Color"], edge_fac.inputs[0])

    mix_edge_out = _add_mix_rgba(nt, edge_fac.outputs["Value"], mix_ao_out, col_srgb(*edge_255))

    nt.links.new(mix_edge_out, bsdf.inputs["Base Color"])

    # Spatial Roughness map (rougher in crevices, shinier on worn edges + micro noise)
    r_map = nt.nodes.new("ShaderNodeMapRange")
    r_map.clamp = True
    r_map.inputs["From Min"].default_value = 0.0
    r_map.inputs["From Max"].default_value = 1.0
    r_map.inputs["To Min"].default_value = max(0.06, roughness - rough_var)
    r_map.inputs["To Max"].default_value = min(0.96, roughness + rough_var)
    nt.links.new(grain_out, r_map.inputs["Value"])
    nt.links.new(r_map.outputs["Result"], bsdf.inputs["Roughness"])

    bsdf.inputs["Metallic"].default_value = metallic

    # Micro-Bump -> baked into Tangent Normal map!
    if bump_strength > 0.0:
        bump = nt.nodes.new("ShaderNodeBump")
        bump.inputs["Strength"].default_value = bump_strength
        bump.inputs["Distance"].default_value = 0.015
        nt.links.new(grain_out, bump.inputs["Height"])
        nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    if emission_255 and emission_strength > 0.0 and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = col_srgb(*emission_255)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
        mat["bake_emission_255"] = list(emission_255)
        mat["bake_emission_strength"] = float(emission_strength)

    return mat


def make_brushed_metal_mat(name, base_255=(246, 198, 66), roughness=0.22, metallic=0.92):
    return make_procedural_pbr_mat(
        name,
        base_255=base_255,
        crevice_255=(int(base_255[0] * 0.42), int(base_255[1] * 0.36), int(base_255[2] * 0.25)),
        edge_255=(min(255, base_255[0] + 45), min(255, base_255[1] + 45), min(255, base_255[2] + 60)),
        roughness=roughness,
        rough_var=0.10,
        metallic=metallic,
        noise_scale=28.0,
        bump_strength=0.10,
        ao_dist=0.40,
        ao_strength=0.62,
        edge_strength=0.40,
        wave_scale=18.0,
        wave_dir="Z",
    )


def make_wood_mat(name, base_255=(118, 72, 42), roughness=0.58):
    return make_procedural_pbr_mat(
        name,
        base_255=base_255,
        crevice_255=(int(base_255[0] * 0.40), int(base_255[1] * 0.36), int(base_255[2] * 0.32)),
        edge_255=(min(255, base_255[0] + 48), min(255, base_255[1] + 38), min(255, base_255[2] + 28)),
        roughness=roughness,
        rough_var=0.16,
        metallic=0.0,
        noise_scale=12.0,
        bump_strength=0.22,
        ao_dist=0.35,
        ao_strength=0.58,
        edge_strength=0.28,
        wave_scale=8.5,
        wave_dir="X",
    )


def make_stone_marble_mat(name, base_255=(46, 52, 64), roughness=0.30):
    return make_procedural_pbr_mat(
        name,
        base_255=base_255,
        crevice_255=(int(base_255[0] * 0.45), int(base_255[1] * 0.45), int(base_255[2] * 0.48)),
        edge_255=(min(255, base_255[0] + 72), min(255, base_255[1] + 74), min(255, base_255[2] + 78)),
        roughness=roughness,
        rough_var=0.14,
        metallic=0.04,
        noise_scale=9.0,
        bump_strength=0.14,
        ao_dist=0.45,
        ao_strength=0.65,
        edge_strength=0.35,
        wave_scale=4.5,
        wave_dir="DIAGONAL",
    )


def make_fabric_mat(name, base_255=(172, 32, 54), roughness=0.82):
    return make_procedural_pbr_mat(
        name,
        base_255=base_255,
        crevice_255=(int(base_255[0] * 0.38), int(base_255[1] * 0.34), int(base_255[2] * 0.38)),
        edge_255=(min(255, base_255[0] + 42), min(255, base_255[1] + 36), min(255, base_255[2] + 40)),
        roughness=roughness,
        rough_var=0.12,
        metallic=0.0,
        noise_scale=42.0,
        bump_strength=0.24,
        ao_dist=0.30,
        ao_strength=0.62,
        edge_strength=0.22,
    )


# =============================================================================
# 4. Cycles PBR Baking + ORM Packing + glTF 2.0 Export Engine
# =============================================================================

def _setup_cycles_bake_engine(samples=16):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.025
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 3
    scene.cycles.diffuse_bounces = 1
    scene.cycles.glossy_bounces = 1
    scene.render.bake.margin = 12
    scene.render.bake.margin_type = "EXTEND"
    scene.render.bake.use_clear = True


def _set_active_bake_image_on_all_mats(obj, img):
    """Add an unconnected active Image Texture node on every material slot for Cycles baking."""
    created_nodes = []
    for slot in obj.material_slots:
        mat = slot.material
        if not mat or not mat.use_nodes:
            continue
        nt = mat.node_tree
        for n in nt.nodes:
            n.select = False
        node = nt.nodes.new("ShaderNodeTexImage")
        node.name = "__BAKE_TARGET__"
        node.image = img
        node.select = True
        nt.nodes.active = node
        created_nodes.append((nt, node))
    return created_nodes


def _cleanup_bake_nodes(created_nodes):
    for nt, node in created_nodes:
        try:
            nt.nodes.remove(node)
        except Exception:
            pass


def _bake_pass_to_png(obj, bake_type, res, out_png, is_color=False, samples=16):
    scene = bpy.context.scene
    _setup_cycles_bake_engine(samples=samples)

    img = bpy.data.images.new(
        name=f"__bake_{bake_type}__",
        width=res,
        height=res,
        alpha=False,
        float_buffer=False,
    )
    img.colorspace_settings.name = "sRGB" if is_color else "Non-Color"
    nodes = _set_active_bake_image_on_all_mats(obj, img)

    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj

    if bake_type == "DIFFUSE":
        scene.render.bake.use_pass_direct = False
        scene.render.bake.use_pass_indirect = False
        scene.render.bake.use_pass_color = True
        bpy.ops.object.bake(type="DIFFUSE")
    elif bake_type == "NORMAL":
        scene.render.bake.normal_space = "TANGENT"
        bpy.ops.object.bake(type="NORMAL")
    else:
        bpy.ops.object.bake(type=bake_type)

    img.filepath_raw = out_png
    img.file_format = "PNG"
    img.save()

    _cleanup_bake_nodes(nodes)
    bpy.data.images.remove(img)
    print(f"[Bake] {bake_type:10s} ({res}x{res}) -> {os.path.basename(out_png)}", flush=True)


def _bake_albedo_via_emit(obj, res, out_png, samples=12):
    """
    Bake true PBR Base Color (including procedural AO crevices & Pointiness edge wear)
    via temporary Emission swap. Avoids Cycles' famous metallic-blackout bug where
    DIFFUSE bake turns Metallic=0.9+ gold/chrome black!
    """
    backups = []
    for slot in obj.material_slots:
        mat = slot.material
        if not mat or not mat.use_nodes:
            continue
        nt = mat.node_tree
        out_node = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not out_node or not bsdf:
            continue
        orig_links = [(l.from_socket, l.to_socket) for l in list(out_node.inputs["Surface"].links)]
        for l in list(out_node.inputs["Surface"].links):
            nt.links.remove(l)

        emit = nt.nodes.new("ShaderNodeEmission")
        emit.inputs["Strength"].default_value = 1.0
        bc_in = bsdf.inputs["Base Color"]
        if bc_in.is_linked:
            nt.links.new(bc_in.links[0].from_socket, emit.inputs["Color"])
        else:
            emit.inputs["Color"].default_value = tuple(bc_in.default_value)
        nt.links.new(emit.outputs["Emission"], out_node.inputs["Surface"])
        backups.append((nt, out_node, orig_links, emit))

    try:
        _bake_pass_to_png(obj, "EMIT", res, out_png, is_color=True, samples=samples)
    finally:
        for nt, out_node, orig_links, emit in backups:
            for l in list(out_node.inputs["Surface"].links):
                nt.links.remove(l)
            nt.nodes.remove(emit)
            for src, dst in orig_links:
                nt.links.new(src, dst)


def _bake_metallic_via_emit(obj, res, out_png):
    """Bake per-material Metallic channel via temporary Emission shader swap."""
    backups = []
    for slot in obj.material_slots:
        mat = slot.material
        if not mat or not mat.use_nodes:
            continue
        nt = mat.node_tree
        out_node = next((n for n in nt.nodes if n.type == "OUTPUT_MATERIAL"), None)
        if not out_node:
            continue
        orig_links = [(l.from_socket, l.to_socket) for l in list(out_node.inputs["Surface"].links)]
        for l in list(out_node.inputs["Surface"].links):
            nt.links.remove(l)

        met_val = float(mat.get("bake_metallic_const", 0.0))
        bsdf = next((n for n in nt.nodes if n.type == "BSDF_PRINCIPLED"), None)
        if bsdf and "Metallic" in bsdf.inputs and not bsdf.inputs["Metallic"].is_linked:
            met_val = float(bsdf.inputs["Metallic"].default_value)

        emit = nt.nodes.new("ShaderNodeEmission")
        emit.inputs["Color"].default_value = (met_val, met_val, met_val, 1.0)
        emit.inputs["Strength"].default_value = 1.0
        nt.links.new(emit.outputs["Emission"], out_node.inputs["Surface"])
        backups.append((nt, out_node, orig_links, emit))

    try:
        _bake_pass_to_png(obj, "EMIT", res, out_png, is_color=False, samples=4)
    finally:
        for nt, out_node, orig_links, emit in backups:
            for l in list(out_node.inputs["Surface"].links):
                nt.links.remove(l)
            nt.nodes.remove(emit)
            for src, dst in orig_links:
                nt.links.new(src, dst)


def _get_or_create_gltf_ao_group():
    """Create the official Blender glTF 2.0 'glTF Material Output' group with Occlusion input."""
    gname = "glTF Material Output"
    if gname in bpy.data.node_groups:
        return bpy.data.node_groups[gname]
    ng = bpy.data.node_groups.new(gname, "ShaderNodeTree")
    ng.interface.new_socket(name="Occlusion", in_out="INPUT", socket_type="NodeSocketFloat")
    return ng


def _build_baked_gltf_material(mat_name, albedo_png, orm_png, normal_png, emission_png=None):
    """Build a single clean glTF 2.0 standards-compliant baked PBR material."""
    mat = bpy.data.materials.new(name=mat_name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])

    # 1. Albedo (sRGB)
    img_alb = bpy.data.images.load(albedo_png, check_existing=False)
    img_alb.colorspace_settings.name = "sRGB"
    img_alb.pack()
    tex_alb = nt.nodes.new("ShaderNodeTexImage")
    tex_alb.image = img_alb
    nt.links.new(tex_alb.outputs["Color"], bsdf.inputs["Base Color"])

    # 2. Packed ORM (R=AO, G=Roughness, B=Metallic, Non-Color)
    img_orm = bpy.data.images.load(orm_png, check_existing=False)
    img_orm.colorspace_settings.name = "Non-Color"
    img_orm.pack()
    tex_orm = nt.nodes.new("ShaderNodeTexImage")
    tex_orm.image = img_orm

    sep = nt.nodes.new("ShaderNodeSeparateColor")
    nt.links.new(tex_orm.outputs["Color"], sep.inputs["Color"])
    nt.links.new(sep.outputs["Green"], bsdf.inputs["Roughness"])
    nt.links.new(sep.outputs["Blue"], bsdf.inputs["Metallic"])

    gltf_ao = nt.nodes.new("ShaderNodeGroup")
    gltf_ao.node_tree = _get_or_create_gltf_ao_group()
    nt.links.new(sep.outputs["Red"], gltf_ao.inputs["Occlusion"])

    # 3. Tangent Normal Map (Non-Color)
    img_nrm = bpy.data.images.load(normal_png, check_existing=False)
    img_nrm.colorspace_settings.name = "Non-Color"
    img_nrm.pack()
    tex_nrm = nt.nodes.new("ShaderNodeTexImage")
    tex_nrm.image = img_nrm

    nrm_node = nt.nodes.new("ShaderNodeNormalMap")
    nrm_node.space = "TANGENT"
    nrm_node.inputs["Strength"].default_value = 0.90
    nt.links.new(tex_nrm.outputs["Color"], nrm_node.inputs["Color"])
    nt.links.new(nrm_node.outputs["Normal"], bsdf.inputs["Normal"])

    # 4. Optional Baked Emission Map (sRGB)
    if emission_png and os.path.exists(emission_png) and "Emission Color" in bsdf.inputs:
        img_em = bpy.data.images.load(emission_png, check_existing=False)
        img_em.colorspace_settings.name = "sRGB"
        img_em.pack()
        tex_em = nt.nodes.new("ShaderNodeTexImage")
        tex_em.image = img_em
        nt.links.new(tex_em.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = 1.0

    return mat


def inspect_glb_stats(glb_path):
    """Parse exported GLB header + JSON chunk to verify tris, bounds, minY, and embedded textures."""
    with open(glb_path, "rb") as f:
        magic, ver, total_len = struct.unpack("<4sII", f.read(12))
        assert magic == b"glTF", f"Not a valid GLB: {glb_path}"
        jlen, jtype = struct.unpack("<II", f.read(8))
        gltf = json.loads(f.read(jlen).decode("utf-8"))

    tris = 0
    min_y = float("inf")
    max_y = float("-inf")
    for m in gltf.get("meshes", []):
        for p in m.get("primitives", []):
            if "indices" in p:
                tris += gltf["accessors"][p["indices"]]["count"] // 3
            pos_acc = gltf["accessors"][p["attributes"]["POSITION"]]
            if "min" in pos_acc and "max" in pos_acc:
                min_y = min(min_y, pos_acc["min"][1])
                max_y = max(max_y, pos_acc["max"][1])

    imgs = len(gltf.get("images", []))
    mats = gltf.get("materials", [])
    has_orm = any(
        "occlusionTexture" in mt and "metallicRoughnessTexture" in mt.get("pbrMetallicRoughness", {})
        for mt in mats
    )
    has_nrm = any("normalTexture" in mt for mt in mats)
    return {
        "file": os.path.basename(glb_path),
        "bytes": os.path.getsize(glb_path),
        "triangles": tris,
        "minY": round(min_y, 5),
        "maxY": round(max_y, 5),
        "embedded_images": imgs,
        "has_packed_orm": has_orm,
        "has_normal_map": has_nrm,
    }


def render_4panel_pbr_qa(hero_obj, albedo_png, orm_png, normal_png, out_sheet, res=640):
    """Render a 4-panel Cycles turnaround (Front 3/4, Back 3/4, Hero Detail, Baked PBR Maps)."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.03
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        pass
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2

    # AgX Punchy view transform
    vt_items = [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items]
    if "AgX" in vt_items:
        scene.view_settings.view_transform = "AgX"
        look_items = [i.identifier for i in scene.view_settings.bl_rna.properties["look"].enum_items]
        for pref in ("AgX - Punchy", "AgX - Medium High Contrast", "None"):
            if pref in look_items:
                scene.view_settings.look = pref
                break

    # Studio dark-slate gradient backdrop
    world = bpy.data.worlds.new("PBR_QA_World")
    scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    wout = nt.nodes.new("ShaderNodeOutputWorld")
    wbg = nt.nodes.new("ShaderNodeBackground")
    wbg.inputs["Color"].default_value = col_srgb(24, 30, 44)
    wbg.inputs["Strength"].default_value = 0.65
    nt.links.new(wbg.outputs["Background"], wout.inputs["Surface"])

    # Compute hero bounding box for automatic camera framing!
    deps = bpy.context.evaluated_depsgraph_get()
    ev = hero_obj.evaluated_get(deps)
    corners = [ev.matrix_world @ Vector(b) for b in ev.bound_box]
    bmin = Vector((min(c.x for c in corners), min(c.y for c in corners), min(c.z for c in corners)))
    bmax = Vector((max(c.x for c in corners), max(c.y for c in corners), max(c.z for c in corners)))
    center = (bmin + bmax) * 0.5
    radius = max(0.35, (bmax - bmin).length * 0.52)

    # Clean smooth satin slate studio turntable floor (zero zebra banding!)
    floor_mat = make_procedural_pbr_mat(
        "QA_StudioFloor",
        base_255=(26, 32, 44),
        crevice_255=(18, 22, 32),
        edge_255=(40, 48, 62),
        roughness=0.38,
        rough_var=0.05,
        metallic=0.04,
        noise_scale=6.0,
        bump_strength=0.02,
        wave_scale=0.0,
    )
    floor = create_lathe_mesh(
        "QA_TurntableFloor",
        [(0.0, -0.06), (radius * 5.0, -0.06), (radius * 5.0, 0.0), (0.0, 0.0)],
        segments=48,
        mat=floor_mat,
    )

    # 3-Point Studio Rim Lighting
    lights = []
    def add_area(lname, loc, target, energy, color_255, size):
        ld = bpy.data.lights.new(lname, type="AREA")
        ld.energy = energy
        ld.color = col_srgb(*color_255)[:3]
        ld.size = size
        lo = bpy.data.objects.new(lname, ld)
        bpy.context.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        lights.append(lo)

    scale_e = max(1.0, radius * radius)
    add_area("Key", center + Vector((radius * 2.2, -radius * 2.4, radius * 2.2)), center, 110.0 * scale_e, (255, 236, 206), radius * 1.6)
    add_area("Fill", center + Vector((-radius * 2.6, -radius * 1.5, radius * 1.2)), center, 45.0 * scale_e, (148, 198, 255), radius * 2.2)
    add_area("RimGold", center + Vector((-radius * 1.4, radius * 2.5, radius * 2.0)), center, 165.0 * scale_e, (255, 198, 108), radius * 1.4)
    add_area("RimCyan", center + Vector((radius * 2.0, radius * 2.0, radius * 1.4)), center, 85.0 * scale_e, (112, 224, 255), radius * 1.2)

    tmp_dir = tempfile.mkdtemp(prefix="pbr_qa_")
    p1 = os.path.join(tmp_dir, "p1_front.png")
    p2 = os.path.join(tmp_dir, "p2_back.png")
    p3 = os.path.join(tmp_dir, "p3_detail.png")

    def shoot(path, loc, target, lens=48.0):
        cd = bpy.data.cameras.new("QACam")
        cd.lens = lens
        co = bpy.data.objects.new("QACam", cd)
        bpy.context.collection.objects.link(co)
        co.location = loc
        co.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        scene.camera = co
        scene.render.resolution_x = res
        scene.render.resolution_y = res
        scene.render.resolution_percentage = 100
        scene.render.image_settings.file_format = "PNG"
        scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
        bpy.data.objects.remove(co, do_unlink=True)

    d = radius * 2.85
    shoot(p1, center + Vector((d * 0.58, -d * 0.88, radius * 0.42)), center, lens=48.0)
    shoot(p2, center + Vector((-d * 0.65, d * 0.82, radius * 0.50)), center, lens=48.0)
    top_focus = Vector((center.x, center.y, bmin.z + (bmax.z - bmin.z) * 0.68))
    shoot(p3, top_focus + Vector((d * 0.28, -d * 0.52, radius * 0.22)), top_focus, lens=62.0)

    # Panel 4: Composite Baked PBR Texture Maps (Albedo / ORM / Normal)
    p4_img = Image.new("RGB", (res, res), (16, 20, 30))
    half = res // 2
    alb_im = Image.open(albedo_png).convert("RGB").resize((half, half), Image.Resampling.LANCZOS)
    orm_im = Image.open(orm_png).convert("RGB").resize((half, half), Image.Resampling.LANCZOS)
    nrm_im = Image.open(normal_png).convert("RGB").resize((half, half), Image.Resampling.LANCZOS)
    ao_im = orm_im.split()[0].convert("RGB")
    p4_img.paste(alb_im, (0, 0))
    p4_img.paste(ao_im, (half, 0))
    p4_img.paste(orm_im, (0, half))
    p4_img.paste(nrm_im, (half, half))

    # Stitch 2x2 QA Sheet
    sheet = Image.new("RGB", (res * 2, res * 2), (14, 18, 28))
    sheet.paste(Image.open(p1).convert("RGB"), (0, 0))
    sheet.paste(Image.open(p2).convert("RGB"), (res, 0))
    sheet.paste(Image.open(p3).convert("RGB"), (0, res))
    sheet.paste(p4_img, (res, res))

    draw = ImageDraw.Draw(sheet)
    font_path = os.path.join(REPO_ROOT, "assets", "fonts", "LilitaOne-Regular.ttf")
    font = ImageFont.truetype(font_path, 24) if os.path.exists(font_path) else ImageFont.load_default()
    small_font = ImageFont.truetype(font_path, 16) if os.path.exists(font_path) else ImageFont.load_default()

    labels = [
        ("1. FRONT 3/4 CYCLES BAKED PBR", 0, 0),
        ("2. BACK 3/4 SILHOUETTE & RIM", res, 0),
        ("3. HERO DETAIL & NORMAL CLOSE-UP", 0, res),
        ("4. BAKED MAPS: ALBEDO | AO / ORM | NORMAL", res, res),
    ]
    for txt, ox, oy in labels:
        draw.rounded_rectangle((ox + 12, oy + 12, ox + res - 12, oy + 52), radius=8, fill=(12, 16, 26))
        draw.text((ox + 22, oy + 20), txt, font=font, fill=(255, 224, 92))

    # Sub-labels for Panel 4 quadrants
    for qtxt, qx, qy in [("ALBEDO", res + 14, res + 60), ("AO", res + half + 14, res + 60), ("ORM (R/G/B)", res + 14, res + half + 12), ("NORMAL", res + half + 14, res + half + 12)]:
        draw.rounded_rectangle((qx, qy, qx + 125, qy + 26), radius=5, fill=(10, 14, 24))
        draw.text((qx + 8, qy + 4), qtxt, font=small_font, fill=(120, 232, 255))

    os.makedirs(os.path.dirname(os.path.abspath(out_sheet)), exist_ok=True)
    sheet.save(out_sheet)
    print(f"[QA] Saved 4-panel PBR QA sheet -> {out_sheet}", flush=True)

    # Clean up temporary QA objects
    bpy.data.objects.remove(floor, do_unlink=True)
    for lo in lights:
        bpy.data.objects.remove(lo, do_unlink=True)


def join_and_bake_pbr_glb(
    objects,
    asset_name,
    out_glb_path,
    bake_res=1024,
    bake_samples=16,
    center_xy=True,
    qa_sheet_path=None,
    bake_emission=False,
):
    """
    Full Cycles PBR Baking & Export Pipeline:
      1. Applies all modifiers & transforms on input mesh objects
      2. Joins into one clean multi-material mesh, grounded at exact minZ == 0.0000
      3. Smart-UV unwraps with bleed-safe island margin (0.025)
      4. Cycles-bakes 1024x1024 Albedo, AO, Roughness, Metallic (via Emit), Normal
      5. Packs R=AO, G=Roughness, B=Metallic into ORM PNG via Pillow
      6. Assigns clean single glTF 2.0 baked PBR material & exports .glb
      7. Validates stats (tris, minY == 0.0000, embedded maps) + renders 4-panel QA!
    """
    mesh_objs = [o for o in objects if o and o.type == "MESH"]
    assert mesh_objs, "No mesh objects passed to join_and_bake_pbr_glb()"

    # 1. Apply modifiers cleanly on each mesh
    bpy.ops.object.select_all(action="DESELECT")
    for o in mesh_objs:
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        for mod in list(o.modifiers):
            try:
                bpy.ops.object.modifier_apply(modifier=mod.name)
            except Exception as exc:
                print(f"[Warn] Could not apply modifier {mod.name} on {o.name}: {exc}")
        o.select_set(False)

    # 2. Join into single hero mesh
    for o in mesh_objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = mesh_objs[0]
    if len(mesh_objs) > 1:
        bpy.ops.object.join()
    hero = bpy.context.view_layer.objects.active
    hero.name = asset_name
    hero.data.name = f"{asset_name}_Mesh"

    # Apply transforms so world coords == local coords
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Ground exact minZ == 0.0000 (becomes exact minY == 0.0000 in glTF Y-up!)
    verts = hero.data.vertices
    min_x = min(v.co.x for v in verts)
    max_x = max(v.co.x for v in verts)
    min_y = min(v.co.y for v in verts)
    max_y = max(v.co.y for v in verts)
    min_z = min(v.co.z for v in verts)
    cx = (min_x + max_x) * 0.5 if center_xy else 0.0
    cy = (min_y + max_y) * 0.5 if center_xy else 0.0
    for v in verts:
        v.co.x -= cx
        v.co.y -= cy
        v.co.z -= min_z
    hero.data.update()

    # 3. Clean Smart-UV Unwrap
    if not hero.data.uv_layers:
        hero.data.uv_layers.new(name="UVMap")
    hero.data.uv_layers.active_index = 0
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    try:
        bpy.ops.uv.smart_project(angle_limit=math.radians(66.0), island_margin=0.025)
    except TypeError:
        bpy.ops.uv.smart_project()
    bpy.ops.object.mode_set(mode="OBJECT")

    # 4. Bake all PBR passes in temp dir
    tmp_dir = tempfile.mkdtemp(prefix=f"bake_{asset_name}_")
    albedo_png = os.path.join(tmp_dir, "albedo.png")
    ao_png = os.path.join(tmp_dir, "ao.png")
    rough_png = os.path.join(tmp_dir, "roughness.png")
    metal_png = os.path.join(tmp_dir, "metallic.png")
    normal_png = os.path.join(tmp_dir, "normal.png")
    orm_png = os.path.join(tmp_dir, "orm.png")
    em_png = os.path.join(tmp_dir, "emission.png") if bake_emission else None

    _bake_albedo_via_emit(hero, bake_res, albedo_png, samples=max(10, bake_samples))
    _bake_pass_to_png(hero, "AO", bake_res, ao_png, is_color=False, samples=bake_samples)
    _bake_pass_to_png(hero, "ROUGHNESS", bake_res, rough_png, is_color=False, samples=max(4, bake_samples // 4))
    _bake_metallic_via_emit(hero, bake_res, metal_png)
    _bake_pass_to_png(hero, "NORMAL", bake_res, normal_png, is_color=False, samples=max(8, bake_samples // 2))
    if bake_emission:
        _bake_pass_to_png(hero, "EMIT", bake_res, em_png, is_color=True, samples=4)

    # 5. Pack R=AO, G=Roughness, B=Metallic into one glTF ORM texture!
    ao_ch = Image.open(ao_png).convert("L")
    rgh_ch = Image.open(rough_png).convert("L")
    met_ch = Image.open(metal_png).convert("L")
    Image.merge("RGB", (ao_ch, rgh_ch, met_ch)).save(orm_png)
    print(f"[Pack] ORM (R=AO, G=Roughness, B=Metallic) -> {orm_png}", flush=True)

    # 6. Replace procedural slots with single clean glTF 2.0 baked PBR material
    baked_mat = _build_baked_gltf_material(f"{asset_name}_BakedPBR", albedo_png, orm_png, normal_png, em_png)
    hero.data.materials.clear()
    hero.data.materials.append(baked_mat)

    # Export standards-compliant .glb
    os.makedirs(os.path.dirname(os.path.abspath(out_glb_path)), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    hero.select_set(True)
    bpy.context.view_layer.objects.active = hero
    bpy.ops.export_scene.gltf(
        filepath=out_glb_path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_tangents=True,
        export_materials="EXPORT",
        export_image_format="AUTO",
    )

    stats = inspect_glb_stats(out_glb_path)
    print(f"[GLB] Baked & Exported -> {json.dumps(stats)}", flush=True)
    assert abs(stats["minY"]) < 0.002, f"Expected grounded minY==0.0, got {stats['minY']}"
    assert stats["has_packed_orm"], "Missing packed ORM occlusion/metallicRoughness texture in GLB!"
    assert stats["has_normal_map"], "Missing normalTexture in GLB!"

    # 7. Optional 4-Panel Cycles QA Sheet
    if qa_sheet_path:
        render_4panel_pbr_qa(hero, albedo_png, orm_png, normal_png, qa_sheet_path)

    return stats
