#!/usr/bin/env python3
"""
Headless Blender 5.x Sculptor, Rig Builder, GLB Exporter & 4-Panel QA Renderer for
Gary v3 + Cosmic Galaxy Kitten (Purrfect Harvest / Mayor Gary Series).

Run headless:
  "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --python scripts/build_gary_v3_blender.py
"""

import math
import os
import site
import sys
import bpy
import bmesh
from mathutils import Euler, Vector

_user_site = site.getusersitepackages()
if _user_site and os.path.isdir(_user_site) and _user_site not in sys.path:
    sys.path.append(_user_site)

STUDIO_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TEX_DIR = os.path.join(STUDIO_DIR, "assets", "characters", "textures")
OUT_CHAR_DIR = os.path.join(STUDIO_DIR, "assets", "characters")
OUT_QC_DIR = os.path.join(STUDIO_DIR, "projects", "ep3-five-town-mega-gala", "qc")
os.makedirs(OUT_CHAR_DIR, exist_ok=True)
os.makedirs(OUT_QC_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def set_smooth(obj):
    if obj.type == "MESH" and obj.data:
        polys = obj.data.polygons
        if len(polys) > 0:
            polys.foreach_set("use_smooth", [True] * len(polys))
            obj.data.update()


def srgb_to_linear(c):
    if c <= 0.04045:
        return c / 12.92
    return ((c + 0.055) / 1.055) ** 2.4


def col_srgb(r, g, b, a=1.0):
    return (srgb_to_linear(r / 255.0), srgb_to_linear(g / 255.0), srgb_to_linear(b / 255.0), a)


def make_pbr_mat(name, color_255, roughness=0.5, metallic=0.0, spec=0.45, coat=0.0, sss=0.0, emission_255=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    if not mat.node_tree:
        mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = col_srgb(*color_255)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = spec
    if "Coat Weight" in bsdf.inputs and coat > 0:
        bsdf.inputs["Coat Weight"].default_value = coat
    if "Subsurface Weight" in bsdf.inputs and sss > 0:
        bsdf.inputs["Subsurface Weight"].default_value = sss
        if "Subsurface Scale" in bsdf.inputs:
            bsdf.inputs["Subsurface Scale"].default_value = 0.04
    if emission_255 and emission_strength > 0 and "Emission Color" in bsdf.inputs:
        bsdf.inputs["Emission Color"].default_value = col_srgb(*emission_255)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def make_tex_mat(name, img_path, roughness=0.78, metallic=0.0, spec=0.3, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    if not mat.node_tree:
        mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(img_path, check_existing=True)
    img.pack()
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = spec
    if emission_strength > 0 and "Emission Color" in bsdf.inputs:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def make_head_face_mat(name, skin_255, face_img_path):
    """
    Blend crisp transparent modular 2D face PNG cleanly onto warm vinyl head skin!
    Uses CLIP extension so the face appears ONLY on the front projection without tiling.
    """
    mat = bpy.data.materials.new(name=name)
    if not mat.node_tree:
        mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.40
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.45
    if "Subsurface Weight" in bsdf.inputs:
        bsdf.inputs["Subsurface Weight"].default_value = 0.12
    if "Subsurface Scale" in bsdf.inputs:
        bsdf.inputs["Subsurface Scale"].default_value = 0.03

    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.name = "FaceTexture"
    img = bpy.data.images.load(face_img_path, check_existing=True)
    img.pack()
    tex.image = img
    tex.extension = "CLIP"

    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.blend_type = "MIX"
    mix.inputs[6].default_value = col_srgb(*skin_255)  # A = skin color

    nt.links.new(tex.outputs["Alpha"], mix.inputs[0])  # Factor = face alpha
    nt.links.new(tex.outputs["Color"], mix.inputs[7])  # B = face art
    nt.links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    return mat


def add_beveled_box(name, size, location, mat, bevel_width=0.06, bevel_segs=3, rot=(0, 0, 0), parent=None, front_uv_project=False):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    sx, sy, sz = size
    for v in bm.verts:
        v.co.x *= sx
        v.co.y *= sy
        v.co.z *= sz
    if bevel_width > 0:
        bmesh.ops.bevel(
            bm,
            geom=list(bm.edges),
            offset=bevel_width,
            offset_type="OFFSET",
            segments=bevel_segs,
            profile=0.5,
            affect="EDGES",
            clamp_overlap=True,
        )
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()

    # Clean box/front UV unwrap
    uv_layer = mesh.uv_layers.new(name="UVMap")
    for poly in mesh.polygons:
        n = poly.normal
        for loop_idx in poly.loop_indices:
            v = mesh.vertices[mesh.loops[loop_idx].vertex_index].co
            if front_uv_project:
                # Project face cleanly onto -Y facing front of head, clamp back to out-of-bounds (-1,-1)
                if n.y < -0.35:
                    u = (v.x / (sx * 0.96)) + 0.5
                    vv = (v.z / (sz * 0.96)) + 0.5
                else:
                    u, vv = -2.0, -2.0
            else:
                # Box projection per dominant face normal so fabrics map upright cleanly
                if abs(n.y) >= abs(n.x) and abs(n.y) >= abs(n.z):
                    u = (v.x / sx) + 0.5
                    vv = (v.z / sz) + 0.5
                elif abs(n.x) >= abs(n.z):
                    u = (v.y / sy) + 0.5
                    vv = (v.z / sz) + 0.5
                else:
                    u = (v.x / sx) + 0.5
                    vv = (v.y / sy) + 0.5
            uv_layer.data[loop_idx].uv = (u, vv)

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = Euler(rot, "XYZ")
    obj.data.materials.append(mat)
    set_smooth(obj)
    if parent:
        obj.parent = parent
    return obj


def add_cylinder(name, radius, depth, location, mat, segs=28, bevel_w=0.03, rot=(0, 0, 0), parent=None):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=radius, radius2=radius, depth=depth)
    if bevel_w > 0:
        cap_edges = [e for e in bm.edges if abs(e.verts[0].co.z) > depth * 0.45 and abs(e.verts[1].co.z) > depth * 0.45]
        if cap_edges:
            bmesh.ops.bevel(bm, geom=cap_edges, offset=bevel_w, segments=3, profile=0.5, affect="EDGES", clamp_overlap=True)
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = Euler(rot, "XYZ")
    obj.data.materials.append(mat)
    set_smooth(obj)
    if parent:
        obj.parent = parent
    return obj


def add_hair_profile():
    """Flattened anime-diamond bevel cross-section so hair locks look sleek and sculpted, never noodle tubes."""
    curve = bpy.data.curves.new("HairProfile_Curve", type="CURVE")
    curve.dimensions = "2D"
    sp = curve.splines.new("POLY")
    pts = [
        (0.0, 0.085, 0.0, 1.0),
        (0.115, 0.01, 0.0, 1.0),
        (0.0, -0.055, 0.0, 1.0),
        (-0.115, 0.01, 0.0, 1.0),
    ]
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = p
    sp.use_cyclic_u = True
    obj = bpy.data.objects.new("HairProfile_Obj", curve)
    bpy.context.collection.objects.link(obj)
    obj.hide_viewport = True
    obj.hide_render = True
    return obj


def add_hair_lock(name, pts_xyzr, profile_obj, mat, parent, tilt_rad=0.0):
    """Create a smooth sculpted anime hair strand from [(x, y, z, radius), ...] converted to clean mesh."""
    curve = bpy.data.curves.new(name + "_Curve", type="CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 7
    curve.bevel_mode = "OBJECT"
    curve.bevel_object = profile_obj
    curve.use_fill_caps = True

    sp = curve.splines.new("NURBS")
    sp.points.add(len(pts_xyzr) - 1)
    for i, (x, y, z, rad) in enumerate(pts_xyzr):
        sp.points[i].co = (x, y, z, 1.0)
        sp.points[i].radius = rad
        sp.points[i].tilt = tilt_rad
    sp.use_endpoint_u = True
    sp.order_u = min(4, len(pts_xyzr))

    c_obj = bpy.data.objects.new(name + "_TmpCurve", curve)
    bpy.context.collection.objects.link(c_obj)
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = c_obj.evaluated_get(depsgraph)
    mesh = bpy.data.meshes.new_from_object(eval_obj)
    bpy.data.objects.remove(c_obj, do_unlink=True)
    bpy.data.curves.remove(curve, do_unlink=True)

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    set_smooth(obj)
    obj.parent = parent
    return obj


def add_tube_curve(name, pts_xyz, bevel_depth, mat, parent):
    curve = bpy.data.curves.new(name + "_Curve", type="CURVE")
    curve.dimensions = "3D"
    curve.resolution_u = 12
    curve.bevel_depth = bevel_depth
    curve.bevel_resolution = 6
    curve.use_fill_caps = True
    sp = curve.splines.new("NURBS")
    sp.points.add(len(pts_xyz) - 1)
    for i, (x, y, z) in enumerate(pts_xyz):
        sp.points[i].co = (x, y, z, 1.0)
    sp.use_endpoint_u = True
    sp.order_u = min(4, len(pts_xyz))

    c_obj = bpy.data.objects.new(name + "_Tmp", curve)
    bpy.context.collection.objects.link(c_obj)
    depsgraph = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(c_obj.evaluated_get(depsgraph))
    bpy.data.objects.remove(c_obj, do_unlink=True)
    bpy.data.curves.remove(curve, do_unlink=True)

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.data.materials.append(mat)
    set_smooth(obj)
    obj.parent = parent
    return obj


def build_gary_v3(name="Gary_v3", face_expr="neutral", wear_mayor_hat=False, hold_rod=False):
    """Build beveled R6 Gary v3 with sculpted curved anime hair, plush white headphones, and PBR cardigan."""
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)

    skin_255 = (242, 192, 150)
    m_skin = make_pbr_mat(f"{name}_Skin", skin_255, roughness=0.40, spec=0.42, sss=0.12)
    m_face = make_head_face_mat(f"{name}_HeadFace", skin_255, os.path.join(TEX_DIR, f"gary_face_{face_expr}.png"))
    m_cardigan_front = make_tex_mat(f"{name}_CardiganFront", os.path.join(TEX_DIR, "gary_cardigan_1024.png"), roughness=0.80, spec=0.22)
    m_cardigan_plaid = make_tex_mat(f"{name}_CardiganPlaid", os.path.join(TEX_DIR, "gary_cardigan_plaid_1024.png"), roughness=0.80, spec=0.22)
    m_denim = make_tex_mat(f"{name}_Denim", os.path.join(TEX_DIR, "gary_denim_1024.png"), roughness=0.86, spec=0.18)
    m_shoe = make_pbr_mat(f"{name}_ShoeWhite", (236, 240, 248), roughness=0.40, spec=0.45, coat=0.12)
    m_sole = make_pbr_mat(f"{name}_ShoeSole", (40, 44, 52), roughness=0.68)
    m_pearl = make_pbr_mat(f"{name}_ButtonPearl", (245, 248, 255), roughness=0.18, spec=0.70, coat=0.5)

    # Richer warm sandy-blonde hair palette (reads cleanly without washing out!)
    m_hair_main = make_pbr_mat(f"{name}_HairMain", (222, 184, 140), roughness=0.46, spec=0.46, coat=0.10)
    m_hair_hi = make_pbr_mat(f"{name}_HairHi", (236, 202, 160), roughness=0.42, spec=0.50, coat=0.14)
    m_hair_warm = make_pbr_mat(f"{name}_HairWarm", (196, 152, 110), roughness=0.52, spec=0.38)

    # Sleek satin-white over-ear headphones (slight cool off-white so bevels read without blowing out!)
    m_hp_shell = make_pbr_mat(f"{name}_HPWhite", (234, 239, 248), roughness=0.26, spec=0.58, coat=0.38)
    m_hp_pad = make_pbr_mat(f"{name}_HPPad", (178, 188, 206), roughness=0.76, spec=0.22)
    m_hp_metal = make_pbr_mat(f"{name}_HPMetal", (196, 208, 224), roughness=0.24, metallic=0.75)

    # --- LEGS & CHUNKY SNEAKERS (Z = 0.0 .. 2.00) ---
    for sname, sx in (("L", -0.50), ("R", 0.50)):
        leg_piv = bpy.data.objects.new(f"{name}_Leg_{sname}", None)
        bpy.context.collection.objects.link(leg_piv)
        leg_piv.location = (sx, 0.0, 2.00)
        leg_piv.parent = root
        add_beveled_box(f"{name}_Denim_{sname}", (0.94, 0.94, 1.56), (0.0, 0.0, -0.78), m_denim, 0.06, 3, parent=leg_piv)
        add_beveled_box(f"{name}_Shoe_{sname}", (0.98, 1.18, 0.34), (0.0, -0.10, -1.72), m_shoe, 0.09, 3, parent=leg_piv)
        add_beveled_box(f"{name}_Sole_{sname}", (1.02, 1.22, 0.13), (0.0, -0.10, -1.935), m_sole, 0.03, 2, parent=leg_piv)

    # --- TORSO (Z = 2.00 .. 4.00): Front gets V-neck + placket; sides/back get seamless plaid! ---
    torso_piv = bpy.data.objects.new(f"{name}_Torso", None)
    bpy.context.collection.objects.link(torso_piv)
    torso_piv.location = (0.0, 0.0, 2.00)
    torso_piv.parent = root
    torso_obj = add_beveled_box(f"{name}_TorsoMesh", (2.00, 1.04, 2.00), (0.0, 0.0, 1.00), m_cardigan_plaid, 0.08, 3, parent=torso_piv)
    torso_obj.data.materials.append(m_cardigan_front)
    for poly in torso_obj.data.polygons:
        if poly.normal.y < -0.55:
            poly.material_index = 1

    # 3 Crisp 3D Pearl Cardigan Buttons down front placket (no chunky bowtie!)
    for idx, bz in enumerate((1.12, 0.76, 0.40)):
        add_cylinder(f"{name}_Btn_{idx}", 0.055, 0.05, (0.0, -0.53, bz), m_pearl, segs=16, bevel_w=0.012, rot=(math.pi / 2, 0, 0), parent=torso_piv)

    # --- ARMS (Seamless plaid sleeves + beveled warm hands!) ---
    arm_l = bpy.data.objects.new(f"{name}_Arm_L", None)
    bpy.context.collection.objects.link(arm_l)
    arm_l.location = (-1.49, 0.0, 1.72)
    arm_l.rotation_euler = Euler((0.06, -0.12, 0.0), "XYZ")
    arm_l.parent = torso_piv
    add_beveled_box(f"{name}_Sleeve_L", (0.94, 0.94, 1.48), (0.0, 0.0, -0.46), m_cardigan_plaid, 0.07, 3, parent=arm_l)
    add_beveled_box(f"{name}_Hand_L", (0.86, 0.86, 0.50), (0.0, 0.0, -1.43), m_skin, 0.12, 3, parent=arm_l)

    arm_r = bpy.data.objects.new(f"{name}_Arm_R", None)
    bpy.context.collection.objects.link(arm_r)
    arm_r.location = (1.49, 0.0, 1.72)
    arm_r.rotation_euler = Euler((-0.55 if hold_rod else 0.08, 0.14, 0.0), "XYZ")
    arm_r.parent = torso_piv
    add_beveled_box(f"{name}_Sleeve_R", (0.94, 0.94, 1.48), (0.0, 0.0, -0.46), m_cardigan_plaid, 0.07, 3, parent=arm_r)
    add_beveled_box(f"{name}_Hand_R", (0.86, 0.86, 0.50), (0.0, 0.0, -1.43), m_skin, 0.12, 3, parent=arm_r)

    if hold_rod:
        # 1G Bamboo Fishing Rod cleanly gripped in hand + glowing Cosmic Whisker attached directly at rod tip!
        m_bamboo = make_pbr_mat(f"{name}_Bamboo", (206, 168, 86), roughness=0.48)
        m_string = make_pbr_mat(f"{name}_LineGlow", (145, 240, 255), roughness=0.2, emission_255=(145, 240, 255), emission_strength=2.6)
        rod_piv = bpy.data.objects.new(f"{name}_RodPivot", None)
        bpy.context.collection.objects.link(rod_piv)
        rod_piv.location = (0.02, -0.15, -1.50)
        rod_piv.rotation_euler = Euler((math.radians(56), 0.0, math.radians(-12)), "XYZ")
        rod_piv.parent = arm_r
        # Rod extends along local +Z from -0.35 to +3.45
        add_cylinder(f"{name}_Rod", 0.045, 3.80, (0.0, 0.0, 1.55), m_bamboo, segs=14, bevel_w=0.01, parent=rod_piv)
        # Compute exact rod tip in arm_r space and hang whisker straight down from tip!
        tip_in_arm = rod_piv.matrix_basis @ Vector((0.0, 0.0, 3.45))
        add_cylinder(f"{name}_CosmicWhisker", 0.016, 1.35, (tip_in_arm.x, tip_in_arm.y, tip_in_arm.z - 0.675), m_string, segs=8, bevel_w=0.0, parent=arm_r)

    # --- BEVELED ROUNDED ROBLOX HEAD (Z = 4.00 .. 5.32) ---
    neck = bpy.data.objects.new(f"{name}_Head", None)
    bpy.context.collection.objects.link(neck)
    neck.location = (0.0, 0.0, 2.02)
    neck.parent = torso_piv

    # Neck collar plug
    add_cylinder(f"{name}_Neck", 0.34, 0.24, (0.0, 0.0, 0.06), m_skin, segs=20, bevel_w=0.02, parent=neck)

    # Main rounded vinyl head with seamless front-projected modular face!
    add_beveled_box(
        f"{name}_HeadMesh",
        (1.38, 1.30, 1.32),
        (0.0, 0.0, 0.68),
        m_face,
        bevel_width=0.26,
        bevel_segs=5,
        parent=neck,
        front_uv_project=True,
    )

    # --- SCULPTED 3D BEZIER ANIME HAIR (ZERO DOUBLE BANGS!) ---
    hair_grp = bpy.data.objects.new(f"{name}_Hair", None)
    bpy.context.collection.objects.link(hair_grp)
    hair_grp.parent = neck
    prof = add_hair_profile()

    # 1. Lush rounded upper & back scalp volume dome (snug above brows, zero gaps!)
    bm_cap = bmesh.new()
    bmesh.ops.create_icosphere(bm_cap, subdivisions=3, radius=1.0)
    for v in bm_cap.verts:
        # Mold into cozy anime hair volume covering top & back of head
        if v.co.y < -0.15 and v.co.z < 0.28:
            v.co.y = -0.15
        v.co.x *= 0.80
        v.co.y *= 0.78
        v.co.z *= 0.62
    m_cap = bpy.data.meshes.new(f"{name}_ScalpCap_Mesh")
    bm_cap.to_mesh(m_cap)
    bm_cap.free()
    cap_obj = bpy.data.objects.new(f"{name}_ScalpCap", m_cap)
    bpy.context.collection.objects.link(cap_obj)
    cap_obj.location = (0.0, 0.08, 0.96)
    cap_obj.data.materials.append(m_hair_warm)
    set_smooth(cap_obj)
    cap_obj.parent = hair_grp

    # 2. 7 Layered Tapered Front Anime Bangs (draping cleanly in front of forehead, above eyes!)
    front_bangs = [
        # Outer left framing lock
        ("Bang_L3", [(-0.42, -0.18, 1.38, 1.45), (-0.64, -0.48, 1.18, 1.35), (-0.70, -0.68, 0.86, 0.88), (-0.66, -0.71, 0.62, 0.14)], m_hair_warm, 0.22),
        # Mid-left bang
        ("Bang_L2", [(-0.24, -0.16, 1.44, 1.55), (-0.42, -0.58, 1.24, 1.45), (-0.46, -0.74, 0.98, 0.92), (-0.38, -0.74, 0.78, 0.12)], m_hair_main, 0.12),
        # Inner-left wispy bang
        ("Bang_L1", [(-0.08, -0.15, 1.46, 1.55), (-0.18, -0.60, 1.26, 1.40), (-0.22, -0.76, 1.00, 0.90), (-0.12, -0.75, 0.80, 0.10)], m_hair_hi, 0.05),
        # Center fluffy sweep lock (signature Purrfect Harvest split!)
        ("Bang_C0", [(0.02, -0.15, 1.47, 1.60), (0.04, -0.62, 1.28, 1.45), (0.06, -0.77, 1.02, 0.95), (0.00, -0.76, 0.79, 0.10)], m_hair_hi, 0.0),
        # Inner-right wispy bang
        ("Bang_R1", [(0.16, -0.15, 1.45, 1.55), (0.28, -0.60, 1.25, 1.40), (0.30, -0.75, 0.99, 0.90), (0.21, -0.74, 0.79, 0.10)], m_hair_main, -0.08),
        # Mid-right bang
        ("Bang_R2", [(0.30, -0.16, 1.43, 1.55), (0.48, -0.56, 1.22, 1.42), (0.50, -0.73, 0.96, 0.90), (0.43, -0.73, 0.76, 0.12)], m_hair_main, -0.14),
        # Outer right framing lock
        ("Bang_R3", [(0.44, -0.18, 1.38, 1.45), (0.65, -0.48, 1.18, 1.35), (0.71, -0.67, 0.86, 0.88), (0.67, -0.70, 0.62, 0.14)], m_hair_warm, -0.22),
    ]
    for bname, pts, bmat, tilt in front_bangs:
        add_hair_lock(f"{name}_{bname}", pts, prof, bmat, hair_grp, tilt_rad=tilt)

    # 3. Fluffy Side Swept Tufts flaring cleanly behind/above the headphones!
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        side_locks = [
            (f"SideTop_{sname}", [(side * 0.42, 0.05, 1.38, 1.5), (side * 0.78, -0.02, 1.24, 1.3), (side * 0.98, 0.06, 1.06, 0.75), (side * 1.06, 0.12, 0.94, 0.12)], m_hair_hi),
            (f"SideMid_{sname}", [(side * 0.48, 0.18, 1.22, 1.5), (side * 0.82, 0.24, 0.96, 1.3), (side * 0.94, 0.30, 0.68, 0.75), (side * 0.98, 0.34, 0.48, 0.12)], m_hair_main),
            (f"SideLow_{sname}", [(side * 0.46, 0.30, 1.00, 1.4), (side * 0.74, 0.38, 0.68, 1.2), (side * 0.80, 0.40, 0.38, 0.70), (side * 0.76, 0.38, 0.20, 0.12)], m_hair_warm),
        ]
        for lname, pts, lmat in side_locks:
            add_hair_lock(f"{name}_{lname}", pts, prof, lmat, hair_grp, tilt_rad=side * 0.35)

    # 4. Full Layered Back Hair Curtain (lush wide overlapping locks for back & side views!)
    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0  # -1..1
        bx = u * 0.68
        by_mid = 0.72 - abs(u) * 0.14
        bmat = m_hair_main if i % 2 == 0 else m_hair_warm
        pts = [
            (bx * 0.55, 0.22, 1.36 - abs(u) * 0.08, 1.95),
            (bx * 0.92, by_mid + 0.08, 0.98, 1.85),
            (bx * 1.00, by_mid + 0.12, 0.50, 1.25),
            (bx * 0.94, by_mid + 0.04, 0.10, 0.16),
        ]
        add_hair_lock(f"{name}_Back_{i}", pts, prof, bmat, hair_grp)

    # 5. Crown Fluffy Volume Tufts + Signature Cute Curved Ahoge Cowlick!
    if not wear_mayor_hat:
        crown_tufts = [
            ("CrownL", [(-0.14, 0.02, 1.40, 1.3), (-0.36, -0.06, 1.52, 1.05), (-0.54, -0.10, 1.50, 0.55), (-0.64, -0.10, 1.42, 0.10)], m_hair_hi),
            ("CrownR", [(0.14, 0.02, 1.40, 1.3), (0.38, -0.04, 1.51, 1.05), (0.56, -0.06, 1.48, 0.55), (0.64, -0.05, 1.38, 0.10)], m_hair_main),
            # Signature cute looping anime ahoge!
            ("Ahoge", [(0.00, 0.00, 1.44, 0.90), (0.04, -0.06, 1.66, 0.78), (0.20, -0.12, 1.76, 0.52), (0.34, -0.14, 1.66, 0.08)], m_hair_hi),
        ]
        for cname, pts, cmat in crown_tufts:
            add_hair_lock(f"{name}_{cname}", pts, prof, cmat, hair_grp)

    # --- PLUSH CURVED WHITE OVER-EAR HEADPHONES ---
    hp_grp = bpy.data.objects.new(f"{name}_Headphones", None)
    bpy.context.collection.objects.link(hp_grp)
    hp_grp.parent = neck

    # Smooth curved arched headband cleanly hugging over the hair crown
    arch_pts = []
    for i in range(13):
        ang = math.radians(-10 + i * (200.0 / 12.0))  # -10 deg (right ear) over top to 190 deg (left ear)
        ax = math.cos(ang) * 0.84
        az = 0.72 + math.sin(ang) * 0.85
        arch_pts.append((ax, -0.04, az))
    add_tube_curve(f"{name}_HP_Band", arch_pts, 0.085, m_hp_shell, hp_grp)

    # Left & Right plush rounded earcups + gray foam pads + glossy outer accent discs
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        # Plush inner ear cushion
        add_cylinder(f"{name}_HPPad_{sname}", 0.30, 0.14, (side * 0.75, -0.04, 0.64), m_hp_pad, segs=32, bevel_w=0.05, rot=(0.0, math.pi / 2, 0.0), parent=hp_grp)
        # Main sleek white outer earcup shell
        add_cylinder(f"{name}_HPCup_{sname}", 0.31, 0.18, (side * 0.86, -0.04, 0.64), m_hp_shell, segs=32, bevel_w=0.07, rot=(0.0, math.pi / 2, 0.0), parent=hp_grp)
        # Brushed silver-white raised center cap
        add_cylinder(f"{name}_HPRim_{sname}", 0.16, 0.05, (side * 0.95, -0.04, 0.64), m_hp_metal, segs=24, bevel_w=0.015, rot=(0.0, math.pi / 2, 0.0), parent=hp_grp)
        # Metallic hinge yoke connecting headband to cup
        add_cylinder(f"{name}_HPYoke_{sname}", 0.065, 0.22, (side * 0.84, -0.04, 0.92), m_hp_metal, segs=16, bevel_w=0.015, rot=(0.0, 0.0, 0.0), parent=hp_grp)

    # --- OPTIONAL GOLDEN MAYOR TOP HAT (Jaunty fit over headphones & hair!) ---
    if wear_mayor_hat:
        hat_grp = bpy.data.objects.new(f"{name}_MayorHat", None)
        bpy.context.collection.objects.link(hat_grp)
        hat_grp.location = (0.04, 0.02, 1.56)
        hat_grp.rotation_euler = Euler((math.radians(-6), math.radians(7), 0.0), "XYZ")
        hat_grp.parent = neck
        m_gold = make_pbr_mat(f"{name}_GoldHat", (250, 198, 42), roughness=0.22, metallic=0.82, spec=0.7)
        m_gold_bright = make_pbr_mat(f"{name}_GoldTrim", (255, 224, 96), roughness=0.16, metallic=0.90)
        m_ribbon = make_pbr_mat(f"{name}_CrimsonRibbon", (214, 34, 48), roughness=0.58)
        add_cylinder(f"{name}_HatBrim", 0.98, 0.11, (0.0, 0.0, 0.0), m_gold, segs=36, bevel_w=0.04, parent=hat_grp)
        add_cylinder(f"{name}_HatCrown", 0.64, 0.86, (0.0, 0.0, 0.45), m_gold, segs=36, bevel_w=0.06, parent=hat_grp)
        add_cylinder(f"{name}_HatRibbon", 0.665, 0.18, (0.0, 0.0, 0.15), m_ribbon, segs=36, bevel_w=0.02, parent=hat_grp)
        add_beveled_box(f"{name}_HatBuckle", (0.24, 0.08, 0.20), (0.0, -0.66, 0.15), m_gold_bright, 0.02, 2, parent=hat_grp)

    # Clean up temporary profile object
    bpy.data.objects.remove(prof, do_unlink=True)
    return root


def build_cosmic_cat_v3(name="CosmicCat_v3"):
    """Build vibrant glowing 3D Cosmic Galaxy Kitten with sculpted beveled ears, paws, collar & gold bell."""
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)

    m_fur = make_tex_mat(f"{name}_Fur", os.path.join(TEX_DIR, "cosmic_cat_fur_1024.png"), roughness=0.35, spec=0.6, emission_strength=0.65)
    m_face = make_tex_mat(f"{name}_Face", os.path.join(TEX_DIR, "cosmic_cat_face_1024.png"), roughness=0.30, spec=0.65, emission_strength=0.95)
    m_ear_in = make_pbr_mat(f"{name}_EarGlow", (110, 240, 255), roughness=0.25, emission_255=(110, 240, 255), emission_strength=1.8)
    m_collar = make_pbr_mat(f"{name}_Collar", (70, 200, 255), roughness=0.35, emission_255=(70, 200, 255), emission_strength=0.45)
    m_bell = make_pbr_mat(f"{name}_GoldBell", (255, 212, 54), roughness=0.16, metallic=0.92, emission_255=(255, 200, 40), emission_strength=0.25)

    # Main beveled voxel cube body (separate front face plane or material split!)
    body = add_beveled_box(f"{name}_Body", (1.26, 1.24, 1.16), (0.0, 0.0, 0.78), m_fur, bevel_width=0.16, bevel_segs=4, parent=root)
    # Assign glowing cosmic cat face cleanly to front -Y polygons
    body.data.materials.append(m_face)
    uv_layer = body.data.uv_layers.active
    for poly in body.data.polygons:
        if poly.normal.y < -0.55:
            poly.material_index = 1
            for loop_idx in poly.loop_indices:
                v = body.data.vertices[body.data.loops[loop_idx].vertex_index].co
                u = (v.x / 1.16) + 0.5
                vv = (v.z / 1.08) + 0.5
                uv_layer.data[loop_idx].uv = (u, vv)

    # 4 Cute chunky rounded paws
    for pname, px, py in (("FL", -0.34, -0.32), ("FR", 0.34, -0.32), ("BL", -0.34, 0.32), ("BR", 0.34, 0.32)):
        add_beveled_box(f"{name}_Paw_{pname}", (0.34, 0.36, 0.28), (px, py, 0.14), m_fur, bevel_width=0.08, bevel_segs=3, parent=root)

    # Sculpted rounded triangular voxel ears + glowing cyan inner pads
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=4, radius1=0.28, radius2=0.05, depth=0.46)
        for v in bm.verts:
            v.co.y *= 0.55
        bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.035, segments=2, affect="EDGES", clamp_overlap=True)
        emesh = bpy.data.meshes.new(f"{name}_Ear_{sname}_Mesh")
        bm.to_mesh(emesh)
        bm.free()
        ear = bpy.data.objects.new(f"{name}_Ear_{sname}", emesh)
        bpy.context.collection.objects.link(ear)
        ear.location = (side * 0.40, -0.06, 1.48)
        ear.rotation_euler = Euler((0.0, side * math.radians(14), math.radians(45)), "XYZ")
        ear.data.materials.append(m_fur)
        set_smooth(ear)
        ear.parent = root

        # Inner glowing ear triangle tucked cleanly inside the front of the ear!
        add_beveled_box(f"{name}_EarIn_{sname}", (0.14, 0.04, 0.18), (side * 0.39, -0.14, 1.43), m_ear_in, 0.015, 2, rot=(0.0, side * math.radians(14), 0.0), parent=root)

    # Cute curled fluffy tail
    add_beveled_box(f"{name}_TailBase", (0.24, 0.46, 0.24), (0.0, 0.72, 0.56), m_fur, 0.07, 3, rot=(math.radians(28), 0, 0), parent=root)
    add_beveled_box(f"{name}_TailTip", (0.24, 0.24, 0.42), (0.0, 0.90, 0.80), m_fur, 0.07, 3, rot=(math.radians(-18), 0, 0), parent=root)

    # Glowing sky-blue collar + metallic gold bell!
    add_beveled_box(f"{name}_Collar", (1.22, 1.18, 0.14), (0.0, -0.02, 0.28), m_collar, 0.04, 2, parent=root)
    bm_b = bmesh.new()
    bmesh.ops.create_uvsphere(bm_b, u_segments=20, v_segments=14, radius=0.14)
    bmesh_d = bpy.data.meshes.new(f"{name}_Bell_Mesh")
    bm_b.to_mesh(bmesh_d)
    bm_b.free()
    bell = bpy.data.objects.new(f"{name}_Bell", bmesh_d)
    bpy.context.collection.objects.link(bell)
    bell.location = (0.0, -0.66, 0.26)
    bell.data.materials.append(m_bell)
    set_smooth(bell)
    bell.parent = root

    return root


def select_hierarchy(root_obj):
    bpy.ops.object.select_all(action="DESELECT")
    stack = [root_obj]
    while stack:
        o = stack.pop()
        o.select_set(True)
        stack.extend(o.children)
    bpy.context.view_layer.objects.active = root_obj


def export_glb(root_obj, out_path):
    select_hierarchy(root_obj)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="AUTO",
    )
    print(f"[GLB] Exported {out_path} ({os.path.getsize(out_path):,} bytes)")


def setup_stylized_studio_lighting():
    scene = bpy.context.scene
    # Use Cycles CPU + OpenImageDenoise for fast, cinema-grade stylized renders without Intel UHD EEVEE stalls!
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 28
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.03
    scene.cycles.use_denoising = True
    if hasattr(scene.cycles, "denoiser"):
        try:
            scene.cycles.denoiser = "OPENIMAGEDENOISE"
        except Exception:
            pass
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.cycles.transmission_bounces = 2
    scene.cycles.transparent_max_bounces = 4
    scene.cycles.volume_bounces = 0

    # Vibrant stylized color management (AgX Punchy or Standard)
    vt_items = [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items]
    if "AgX" in vt_items:
        scene.view_settings.view_transform = "AgX"
        look_items = [i.identifier for i in scene.view_settings.bl_rna.properties["look"].enum_items]
        for pref in ("AgX - Punchy", "AgX - Medium High Contrast", "None"):
            if pref in look_items:
                scene.view_settings.look = pref
                break
    else:
        scene.view_settings.view_transform = "Standard"
    scene.view_settings.exposure = -0.20

    # Bright cheerful daytime sky gradient world!
    world = bpy.data.worlds.new("PurrfectSky")
    scene.world = world
    if not world.node_tree:
        world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    texc = nt.nodes.new("ShaderNodeTexCoord")

    ramp.color_ramp.elements[0].position = 0.0
    ramp.color_ramp.elements[0].color = col_srgb(154, 214, 255)
    e1 = ramp.color_ramp.elements.new(0.45)
    e1.color = col_srgb(76, 174, 250)
    ramp.color_ramp.elements[-1].position = 1.0
    ramp.color_ramp.elements[-1].color = col_srgb(34, 118, 232)

    bg.inputs["Strength"].default_value = 0.48
    nt.links.new(texc.outputs["Generated"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["Z"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bg.inputs["Color"])
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])

    # 3-Point + Warm Golden Rim Light Rig (balanced so skin & white headphones keep rich detail!)
    def add_area(lname, loc, target, energy, color_255, size):
        ldata = bpy.data.lights.new(lname, type="AREA")
        ldata.energy = energy
        ldata.color = col_srgb(*color_255)[:3]
        ldata.size = size
        lobj = bpy.data.objects.new(lname, ldata)
        bpy.context.collection.objects.link(lobj)
        lobj.location = loc
        direction = Vector(target) - Vector(loc)
        lobj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
        return lobj

    # Key light (warm sunlit 45 deg right-front)
    add_area("KeyLight", (4.8, -5.2, 6.8), (0, 0, 3.2), 460.0, (255, 234, 202), 3.8)
    # Cool sky fill (soft left-front)
    add_area("FillLight", (-5.4, -3.6, 4.2), (0, 0, 3.0), 170.0, (148, 198, 255), 5.0)
    # Strong Golden Rim Light (carves hair locks, beveled cheeks & headphones cleanly off sky!)
    add_area("RimLight", (-3.0, 4.8, 5.8), (0, 0, 3.8), 860.0, (255, 190, 92), 2.8)
    # Secondary cool-cyan accent rim from right-back
    add_area("RimCyan", (4.0, 4.2, 4.2), (0, 0, 2.8), 320.0, (108, 224, 255), 2.4)

    # Stylized grassy sunlit turntable pedestal floor
    m_floor = make_pbr_mat("FloorGrass", (102, 202, 92), roughness=0.72, spec=0.25)
    add_cylinder("TurntableFloor", 18.0, 0.2, (0.0, 0.0, -0.1), m_floor, segs=48, bevel_w=0.0)


def make_camera(loc, target, lens=44.0, fstop=2.4):
    cam_data = bpy.data.cameras.new("QACam")
    cam_data.lens = lens
    cam_data.dof.use_dof = True
    cam_data.dof.focus_distance = (Vector(target) - Vector(loc)).length
    cam_data.dof.aperture_fstop = fstop
    cam = bpy.data.objects.new("QACam", cam_data)
    bpy.context.collection.objects.link(cam)
    cam.location = loc
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.camera = cam
    return cam


def render_panel(out_path, cam_loc, cam_target, lens=46.0, fstop=2.4, res=640):
    print(f"[Render] Starting {os.path.basename(out_path)} ({res}x{res})...", flush=True)
    scene = bpy.context.scene
    scene.render.resolution_x = res
    scene.render.resolution_y = res
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.render.filepath = out_path
    cam = make_camera(cam_loc, cam_target, lens=lens, fstop=fstop)
    bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(cam, do_unlink=True)
    print(f"[Render] Done {os.path.basename(out_path)}", flush=True)


def swap_gary_face(gary_root, expr_name):
    img_path = os.path.join(TEX_DIR, f"gary_face_{expr_name}.png")
    img = bpy.data.images.load(img_path, check_existing=True)
    img.pack()
    for obj in bpy.data.objects:
        if obj.name.startswith(gary_root.name) and obj.type == "MESH":
            for mat in obj.data.materials:
                if mat and mat.node_tree:
                    node = mat.node_tree.nodes.get("FaceTexture")
                    if node:
                        node.image = img


def stitch_4panel_sheet(panel_paths, labels, out_sheet):
    from PIL import Image, ImageDraw, ImageFont
    W = 720
    sheet = Image.new("RGB", (W * 2, W * 2), (18, 22, 32))
    d = ImageDraw.Draw(sheet)
    font_path = os.path.join(STUDIO_DIR, "assets", "fonts", "LilitaOne-Regular.ttf")
    font = ImageFont.truetype(font_path, 28) if os.path.exists(font_path) else ImageFont.load_default()
    coords = [(0, 0), (W, 0), (0, W), (W, W)]
    for path, label, (ox, oy) in zip(panel_paths, labels, coords):
        im = Image.open(path).convert("RGB").resize((W, W), Image.Resampling.LANCZOS)
        sheet.paste(im, (ox, oy))
        d.rounded_rectangle((ox + 14, oy + 14, ox + 460, oy + 62), radius=10, fill=(14, 18, 30))
        d.text((ox + 28, oy + 24), label, font=font, fill=(255, 232, 92))
    sheet.save(out_sheet)
    print(f"[QA] Saved 4-panel sheet -> {out_sheet}")


def main():
    # 1. Build clean base Gary v3 + Cosmic Cat & export .glb assets!
    clear_scene()
    gary = build_gary_v3("Gary_v3", face_expr="neutral", wear_mayor_hat=False, hold_rod=False)
    export_glb(gary, os.path.join(OUT_CHAR_DIR, "gary_v3.glb"))

    clear_scene()
    cat = build_cosmic_cat_v3("CosmicCat_v3")
    export_glb(cat, os.path.join(OUT_CHAR_DIR, "cosmic_cat_v3.glb"))

    # 2. Render 4-Panel Turnaround & Expression QA Sheet in Blender 5.3 EEVEE!
    clear_scene()
    setup_stylized_studio_lighting()

    gary_qa = build_gary_v3("Gary_QA", face_expr="neutral", wear_mayor_hat=False, hold_rod=False)
    cat_qa = build_cosmic_cat_v3("CosmicCat_QA")
    cat_qa.location = (1.95, -0.35, 1.35)
    cat_qa.rotation_euler = Euler((0.0, math.radians(-8), math.radians(-18)), "XYZ")

    p1 = os.path.join(OUT_QC_DIR, "_qa_p1_closeup.png")
    p2 = os.path.join(OUT_QC_DIR, "_qa_p2_hero_hat.png")
    p3 = os.path.join(OUT_QC_DIR, "_qa_p3_back_silhouette.png")
    p4 = os.path.join(OUT_QC_DIR, "_qa_p4_ep3_smirk_rod.png")

    # Panel 1: Tight Portrait Close-Up (Hair curves, headphones, clean hair-free anime eyes, beveled cheeks)
    cat_qa.hide_render = True
    render_panel(p1, cam_loc=(0.55, -4.15, 4.78), cam_target=(0.0, 0.0, 4.65), lens=56.0, fstop=2.2)

    # Panel 3: 3/4 Back-Side Silhouette (check hair volume, headband arch, cardigan, sneaker soles)
    render_panel(p3, cam_loc=(-4.6, 5.2, 4.2), cam_target=(0.0, 0.0, 2.95), lens=44.0, fstop=3.5)

    # Rebuild Gary with Golden Mayor Hat + Ep 3 1G Rod for Panels 2 & 4!
    bpy.ops.object.select_all(action="DESELECT")
    for obj in list(bpy.data.objects):
        if obj.name.startswith("Gary_QA"):
            bpy.data.objects.remove(obj, do_unlink=True)

    cat_qa.hide_render = False
    cat_qa.location = (2.65, -0.35, 0.95)
    cat_qa.rotation_euler = Euler((0.0, math.radians(-8), math.radians(-20)), "XYZ")
    gary_hero = build_gary_v3("Gary_Hero", face_expr="star", wear_mayor_hat=True, hold_rod=True)
    gary_hero.rotation_euler = Euler((0.0, 0.0, math.radians(12)), "XYZ")
    # Panel 2: Full 3/4 Hero + Full Golden Mayor Hat + 1G Rod + Glowing Cosmic Galaxy Kitten!
    render_panel(p2, cam_loc=(-1.5, -10.2, 4.15), cam_target=(0.65, 0.0, 3.25), lens=40.0, fstop=3.2)

    # Panel 4: Ep 3 Smirk Close-Up with Cosmic Cat perched beside Gary!
    swap_gary_face(gary_hero, "smirk")
    cat_qa.location = (1.68, -0.45, 3.85)
    cat_qa.scale = (0.85, 0.85, 0.85)
    render_panel(p4, cam_loc=(-0.95, -5.3, 4.75), cam_target=(0.35, -0.15, 4.55), lens=48.0, fstop=2.4)

    # Stitch all 4 QA panels
    out_sheet = os.path.join(OUT_QC_DIR, "gary-v3-turnaround-qa.png")
    stitch_4panel_sheet(
        [p1, p2, p3, p4],
        [
            "1. CLOSE-UP: CURVED HAIR & FACE",
            "2. HERO + MAYOR HAT + COSMIC CAT",
            "3. BACK/SIDE SILHOUETTE CHECK",
            "4. EP 3 SMIRK + 1G ROD + CAT",
        ],
        out_sheet,
    )
    for tmp in (p1, p2, p3, p4):
        if os.path.exists(tmp):
            os.remove(tmp)


if __name__ == "__main__":
    main()
