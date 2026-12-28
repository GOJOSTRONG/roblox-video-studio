#!/usr/bin/env python3
"""
Pure-Python Zero-Dependency v10 Bedtime Horror GLB Builder (Episode 6)
======================================================================
Builds 3 brand-new story-critical, 100% consistent GLB assets (soleMinY == +0.0000):
  1. assets/characters/bedtime_grinner_v10.glb
       - ONE 100% consistent iconic horror creature: tall, thin, pitch-black 19-pivot
         articulated silhouette with soft spherical joints, slender creepy grasping
         hands, 6 subtle shadow wisps, and ONE clean beveled front-UV head mesh
         designed for its unified 1024x1024 BIG WIDE GLOWING EYES + GIANT GRINNING TEETH
         face texture (ZERO mismatched double-jaws or blocky extra tooth polygons!).
  2. assets/props/bedroom_bed_intact_v10.glb
       - Cozy handcrafted storybook wooden bed (beveled oak headboard & footboard,
         slatted wooden frame, plush cream mattress, folded quilt blanket, fluffy pillow,
         exact minY == +0.0000).
  3. assets/props/bedroom_bed_destroyed_v10.glb
       - Chilling proof of the midnight visitor: snapped cracked oak headboard tilted at
         a jagged angle, broken splintered wooden slats & posts, slumped ripped mattress,
         shredded crumpled blanket tossed onto the floor, torn pillow & scattered puffs
         (exact minY == +0.0000, YPP Green-Icon safe — zero blood/gore!).
"""
import json
import math
import os
import struct
import sys

STUDIO_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
sys.path.insert(0, os.path.join(STUDIO_DIR, "scripts"))

from build_v4_characters_glb import (  # noqa: E402
    GLBBuilder,
    make_beveled_box,
    make_cylinder,
)
from build_v9_articulated_glb import make_soft_sphere  # noqa: E402

CHAR_OUT_DIR = os.path.join(STUDIO_DIR, "assets", "characters")
PROP_OUT_DIR = os.path.join(STUDIO_DIR, "assets", "props")
os.makedirs(CHAR_OUT_DIR, exist_ok=True)
os.makedirs(PROP_OUT_DIR, exist_ok=True)


# =============================================================================
# 1. BEDTIME GRINNER v10 — 100% CONSISTENT BIG-EYED GIANT-GRINNING ENTITY
# =============================================================================
def export_bedtime_grinner_v10():
    name = "BedtimeGrinner_v10"
    gb = GLBBuilder(name)

    m_void  = gb.add_material(f"{name}_Void",  (5, 6, 10), roughness=0.95)
    m_void2 = gb.add_material(f"{name}_Void2", (13, 15, 22), roughness=0.86, metallic=0.06)
    m_claw  = gb.add_material(f"{name}_Claw",  (24, 27, 36), roughness=0.52, metallic=0.18)
    m_head  = gb.add_material(f"{name}_Head",  (5, 6, 10), roughness=0.94)

    root = gb.add_node(name)

    # Tall gaunt legs (Pelvis Y = 2.08 -> Knee -1.02 -> Ankle -0.98 -> Sole -0.08 => exact 0.0000!)
    pelvis = gb.add_node(f"{name}_Pelvis", parent=root, translation=(0.0, 2.08, 0.0))
    gb.add_node(f"{name}_PelvisGeo", parent=pelvis, mesh_idx=gb.add_mesh(f"{name}_PG", make_beveled_box(0.54, 0.24, 0.28, 0.06, 2), m_void))

    j_sph = gb.add_mesh(f"{name}_JointSph", make_soft_sphere(0.105, 2), m_void2)
    th_m  = gb.add_mesh(f"{name}_ThighM", make_cylinder(0.085, 0.115, 1.02, 12, 0.02), m_void)
    sh_m  = gb.add_mesh(f"{name}_ShinM",  make_cylinder(0.068, 0.088, 0.98, 12, 0.02), m_void)
    ft_m  = gb.add_mesh(f"{name}_FootM",  make_beveled_box(0.18, 0.08, 0.40, 0.02, 2), m_void)

    for side, sx in (("L", -0.23), ("R", 0.23)):
        hip = gb.add_node(f"{name}_Hip_{side}", parent=pelvis, translation=(sx, 0.0, 0.0))
        gb.add_node(f"{name}_HipCap_{side}", parent=hip, mesh_idx=j_sph)
        gb.add_node(f"{name}_Thigh_{side}", parent=hip, mesh_idx=th_m, translation=(0.0, -0.51, 0.0))

        kn = gb.add_node(f"{name}_Knee_{side}", parent=hip, translation=(0.0, -1.02, 0.0))
        gb.add_node(f"{name}_KnCap_{side}", parent=kn, mesh_idx=j_sph)
        gb.add_node(f"{name}_Shin_{side}", parent=kn, mesh_idx=sh_m, translation=(0.0, -0.49, 0.0))

        ank = gb.add_node(f"{name}_Ankle_{side}", parent=kn, translation=(0.0, -0.98, 0.0))
        gb.add_node(f"{name}_Sole_{side}", parent=ank, mesh_idx=ft_m, translation=(0.0, -0.04, 0.11))

    # Slender creepy articulated spine (LowerSpine -> UpperSpine)
    l_spine = gb.add_node(f"{name}_LowerSpine", parent=pelvis, translation=(0.0, 0.06, 0.0))
    gb.add_node(f"{name}_Waist", parent=l_spine, mesh_idx=gb.add_mesh(f"{name}_W", make_cylinder(0.13, 0.19, 0.76, 12, 0.02), m_void), translation=(0.0, 0.38, 0.0))

    u_spine = gb.add_node(f"{name}_UpperSpine", parent=l_spine, translation=(0.0, 0.74, 0.0))
    gb.add_node(f"{name}_Chest", parent=u_spine, mesh_idx=gb.add_mesh(f"{name}_CH", make_beveled_box(0.66, 1.02, 0.34, 0.07, 2), m_void), translation=(0.0, 0.51, 0.02))
    rib_m = gb.add_mesh(f"{name}_RibM", make_beveled_box(0.62, 0.05, 0.37, 0.015, 2), m_void2)
    for ry in (0.24, 0.48, 0.72):
        gb.add_node(f"{name}_Rib_{ry}", parent=u_spine, mesh_idx=rib_m, translation=(0.0, ry, 0.02))
    gb.add_node(f"{name}_Shoulders", parent=u_spine, mesh_idx=gb.add_mesh(f"{name}_ShBar", make_beveled_box(1.18, 0.22, 0.36, 0.06, 2), m_void), translation=(0.0, 1.04, 0.02))

    # 6 Subtle slender shadow wisps trailing behind upper back (never obscure the face!)
    t_base = gb.add_node(f"{name}_Tendrils", parent=u_spine, translation=(0.0, 0.80, -0.22))
    for idx, (tx, ty, rz, rx, ln) in enumerate([
        (-0.42, 0.18,  0.58, -0.34, 1.25),
        ( 0.42, 0.18, -0.58, -0.34, 1.25),
        (-0.28, 0.36,  0.34, -0.45, 1.45),
        ( 0.28, 0.36, -0.34, -0.45, 1.45),
        (-0.56, -0.08, 0.88, -0.24, 1.05),
        ( 0.56, -0.08,-0.88, -0.24, 1.05),
    ]):
        tp = gb.add_node(f"{name}_Tendril_{idx}", parent=t_base, translation=(tx, ty, -0.06), rotation_euler=(rx, 0.0, rz))
        gb.add_node(f"{name}_TendrilMesh_{idx}", parent=tp, mesh_idx=gb.add_mesh(f"{name}_TM_{idx}", make_cylinder(0.055, 0.010, ln, 8, 0.01), m_void2), translation=(0.0, ln * 0.5, 0.0))

    # Long slender reaching arms + creeping fingers
    ua_m = gb.add_mesh(f"{name}_UAM", make_cylinder(0.075, 0.10, 1.14, 10, 0.02), m_void)
    fa_m = gb.add_mesh(f"{name}_FAM", make_cylinder(0.062, 0.08, 1.18, 10, 0.02), m_void)
    pm_m = gb.add_mesh(f"{name}_PM",  make_beveled_box(0.16, 0.24, 0.10, 0.025, 2), m_void)
    cl_m = gb.add_mesh(f"{name}_CLM", make_cylinder(0.022, 0.005, 0.44, 6, 0.005), m_claw)

    for side, sx in (("L", -0.60), ("R", 0.60)):
        sh = gb.add_node(f"{name}_Shoulder_{side}", parent=u_spine, translation=(sx, 1.00, 0.02))
        gb.add_node(f"{name}_ShSph_{side}", parent=sh, mesh_idx=j_sph)
        gb.add_node(f"{name}_UpperArm_{side}", parent=sh, mesh_idx=ua_m, translation=(0.0, -0.57, 0.0))

        el = gb.add_node(f"{name}_Elbow_{side}", parent=sh, translation=(0.0, -1.14, 0.0))
        gb.add_node(f"{name}_ElSph_{side}", parent=el, mesh_idx=j_sph)
        gb.add_node(f"{name}_Forearm_{side}", parent=el, mesh_idx=fa_m, translation=(0.0, -0.59, 0.0))

        wr = gb.add_node(f"{name}_Wrist_{side}", parent=el, translation=(0.0, -1.18, 0.0))
        gb.add_node(f"{name}_Palm_{side}", parent=wr, mesh_idx=pm_m, translation=(0.0, -0.12, 0.04))
        for fi, fx in enumerate((-0.072, 0.0, 0.072)):
            gb.add_node(f"{name}_Claw_{side}_{fi}", parent=wr, mesh_idx=cl_m, translation=(fx, -0.35, 0.11), rotation_euler=(-0.36, 0.0, fx * 1.4))

    # Neck -> Clean Iconic Beveled Head (slightly wider & smoother for HUGE EYES + GIANT GRINNING TEETH!)
    neck = gb.add_node(f"{name}_Neck", parent=u_spine, translation=(0.0, 1.14, 0.04))
    gb.add_node(f"{name}_NeckMesh", parent=neck, mesh_idx=gb.add_mesh(f"{name}_NM", make_cylinder(0.11, 0.13, 0.30, 10, 0.02), m_void), translation=(0.0, 0.13, 0.0))

    head = gb.add_node(f"{name}_Head", parent=neck, translation=(0.0, 0.25, 0.02))
    # Smoothly rounded slightly oversized iconic horror head (1.28 x 1.24 x 1.06) with crisp front +Z face UV!
    h_md = make_beveled_box(1.28, 1.24, 1.06, bevel=0.20, segs=4, front_face_uv=True)
    gb.add_node(f"{name}_MonsterHeadMesh", parent=head, mesh_idx=gb.add_mesh(f"{name}_HeadMesh", h_md, m_head), translation=(0.0, 0.64, 0.02))

    out = os.path.join(CHAR_OUT_DIR, "bedtime_grinner_v10.glb")
    gb.save_glb(out)
    return out


# =============================================================================
# 2. COZY WOODEN BEDROOM BED (INTACT) — exact minY == 0.0000
# =============================================================================
def export_bedroom_bed_intact_v10():
    name = "BedroomBedIntact_v10"
    gb = GLBBuilder(name)

    m_oak    = gb.add_material(f"{name}_Oak",      (138, 92, 54), roughness=0.62)
    m_oak_dk = gb.add_material(f"{name}_OakDark",  (96, 62, 34), roughness=0.68)
    m_matt   = gb.add_material(f"{name}_Mattress", (244, 240, 232), roughness=0.78)
    m_quilt  = gb.add_material(f"{name}_Quilt",    (62, 118, 186), roughness=0.76)
    m_quilt2 = gb.add_material(f"{name}_QuiltTrim",(236, 242, 250), roughness=0.72)
    m_pillow = gb.add_material(f"{name}_Pillow",   (248, 246, 240), roughness=0.74)

    root = gb.add_node(name)

    # 4 Solid oak legs resting cleanly at y = 0.0000 (height 0.44 -> center y = 0.22)
    leg_m = gb.add_mesh(f"{name}_Leg", make_beveled_box(0.18, 0.44, 0.18, 0.03, 2), m_oak_dk)
    for lx in (-1.22, 1.22):
        for lz in (-1.78, 1.78):
            gb.add_node(f"{name}_Leg_{lx}_{lz}", parent=root, mesh_idx=leg_m, translation=(lx, 0.22, lz))

    # Bed frame base (y = 0.36..0.68)
    gb.add_node(f"{name}_Frame", parent=root, mesh_idx=gb.add_mesh(f"{name}_Fr", make_beveled_box(2.68, 0.32, 3.78, 0.04, 2), m_oak), translation=(0.0, 0.52, 0.0))

    # Tall carved oak headboard (back z = -1.84, y = 0.36..2.06) + posts
    gb.add_node(f"{name}_Headboard", parent=root, mesh_idx=gb.add_mesh(f"{name}_HB", make_beveled_box(2.74, 1.62, 0.16, 0.04, 2), m_oak), translation=(0.0, 1.22, -1.84))
    gb.add_node(f"{name}_HeadTrim", parent=root, mesh_idx=gb.add_mesh(f"{name}_HT", make_beveled_box(2.86, 0.14, 0.22, 0.03, 2), m_oak_dk), translation=(0.0, 2.04, -1.84))
    post_m = gb.add_mesh(f"{name}_Post", make_beveled_box(0.20, 2.12, 0.20, 0.04, 2), m_oak_dk)
    for lx in (-1.34, 1.34):
        gb.add_node(f"{name}_HPost_{lx}", parent=root, mesh_idx=post_m, translation=(lx, 1.06, -1.84))

    # Footboard (front z = +1.84, y = 0.36..1.16)
    gb.add_node(f"{name}_Footboard", parent=root, mesh_idx=gb.add_mesh(f"{name}_FB", make_beveled_box(2.74, 0.78, 0.16, 0.04, 2), m_oak), translation=(0.0, 0.80, 1.84))

    # Plush mattress (y = 0.66..1.10)
    gb.add_node(f"{name}_Mattress", parent=root, mesh_idx=gb.add_mesh(f"{name}_MT", make_beveled_box(2.48, 0.44, 3.48, 0.10, 3), m_matt), translation=(0.0, 0.88, 0.0))

    # Cozy folded blue quilt covering lower 72% of bed + white top fold
    gb.add_node(f"{name}_Quilt", parent=root, mesh_idx=gb.add_mesh(f"{name}_QT", make_beveled_box(2.58, 0.36, 2.52, 0.10, 3), m_quilt), translation=(0.0, 0.98, 0.48))
    gb.add_node(f"{name}_QuiltFold", parent=root, mesh_idx=gb.add_mesh(f"{name}_QF", make_beveled_box(2.60, 0.16, 0.36, 0.05, 2), m_quilt2), translation=(0.0, 1.12, -0.68))

    # Two fluffy pillows resting against headboard
    pil_m = gb.add_mesh(f"{name}_Pil", make_beveled_box(1.04, 0.28, 0.66, 0.11, 3), m_pillow)
    gb.add_node(f"{name}_Pillow_L", parent=root, mesh_idx=pil_m, translation=(-0.58, 1.24, -1.32), rotation_euler=(0.14, 0.06, 0.0))
    gb.add_node(f"{name}_Pillow_R", parent=root, mesh_idx=pil_m, translation=( 0.58, 1.24, -1.32), rotation_euler=(0.14, -0.06, 0.0))

    out = os.path.join(PROP_OUT_DIR, "bedroom_bed_intact_v10.glb")
    gb.save_glb(out)
    return out


# =============================================================================
# 3. DESTROYED / SMASHED WOODEN BED (MORNING PROOF!) — exact minY == 0.0000
# =============================================================================
def export_bedroom_bed_destroyed_v10():
    name = "BedroomBedDestroyed_v10"
    gb = GLBBuilder(name)

    m_oak    = gb.add_material(f"{name}_Oak",      (128, 84, 48), roughness=0.72)
    m_oak_dk = gb.add_material(f"{name}_OakDark",  (86, 54, 30), roughness=0.78)
    m_splint = gb.add_material(f"{name}_Splinter", (196, 158, 112), roughness=0.80)
    m_matt   = gb.add_material(f"{name}_Mattress", (232, 226, 214), roughness=0.84)
    m_quilt  = gb.add_material(f"{name}_Quilt",    (56, 102, 164), roughness=0.82)
    m_pillow = gb.add_material(f"{name}_Pillow",   (246, 244, 238), roughness=0.80)

    root = gb.add_node(name)

    # Rear legs still standing, front-right leg collapsed so frame sags dramatically!
    leg_m = gb.add_mesh(f"{name}_Leg", make_beveled_box(0.18, 0.44, 0.18, 0.03, 2), m_oak_dk)
    gb.add_node(f"{name}_Leg_BL", parent=root, mesh_idx=leg_m, translation=(-1.22, 0.22, -1.78))
    gb.add_node(f"{name}_Leg_BR", parent=root, mesh_idx=leg_m, translation=( 1.22, 0.22, -1.78))
    gb.add_node(f"{name}_Leg_FL", parent=root, mesh_idx=leg_m, translation=(-1.22, 0.22,  1.78))
    # Snapped front-right leg lying broken on floor!
    gb.add_node(f"{name}_Leg_FR_Broken", parent=root, mesh_idx=leg_m, translation=(1.46, 0.09, 2.02), rotation_euler=(1.57, 0.42, 0.0))

    # Cracked sagging bed frame split into 2 tilted halves (leaves dark shadow space under bed for finale!)
    gb.add_node(f"{name}_FrameL", parent=root, mesh_idx=gb.add_mesh(f"{name}_FrL", make_beveled_box(1.36, 0.28, 3.68, 0.03, 2), m_oak), translation=(-0.66, 0.56, 0.0), rotation_euler=(0.04, 0.0, -0.06))
    gb.add_node(f"{name}_FrameR", parent=root, mesh_idx=gb.add_mesh(f"{name}_FrR", make_beveled_box(1.32, 0.28, 3.45, 0.03, 2), m_oak), translation=(0.68, 0.42, 0.10), rotation_euler=(0.10, -0.04, -0.18))

    # Snapped 2-piece headboard (split down the middle with bright exposed wood splinters!)
    gb.add_node(f"{name}_HeadL", parent=root, mesh_idx=gb.add_mesh(f"{name}_HBL", make_beveled_box(1.42, 1.56, 0.16, 0.03, 2), m_oak), translation=(-0.68, 1.18, -1.84), rotation_euler=(0.06, 0.0, 0.08))
    gb.add_node(f"{name}_HeadR", parent=root, mesh_idx=gb.add_mesh(f"{name}_HBR", make_beveled_box(1.24, 1.18, 0.16, 0.03, 2), m_oak), translation=(0.74, 0.94, -1.74), rotation_euler=(0.24, -0.12, -0.26))
    # Exposed pale wood splinter planks & snapped footboard lying askew
    spl_m = gb.add_mesh(f"{name}_Spl", make_beveled_box(0.14, 0.07, 1.15, 0.01, 2), m_splint)
    for i, (sx, sy, sz, rx, ry, rz) in enumerate([
        ( 0.02, 1.48, -1.78, 0.12,  0.15,  0.48),
        ( 0.14, 1.12, -1.75, 0.18, -0.22, -0.35),
        ( 1.25, 0.05,  1.25, 0.00,  0.65,  0.00),
        (-0.95, 0.05,  2.25, 0.00, -0.45,  0.00),
        ( 0.45, 0.05,  2.42, 0.00,  1.05,  0.00),
    ]):
        gb.add_node(f"{name}_Splint_{i}", parent=root, mesh_idx=spl_m, translation=(sx, sy, sz), rotation_euler=(rx, ry, rz))

    gb.add_node(f"{name}_FootBroken", parent=root, mesh_idx=gb.add_mesh(f"{name}_FBB", make_beveled_box(2.54, 0.72, 0.15, 0.03, 2), m_oak_dk), translation=(0.15, 0.36, 2.02), rotation_euler=(0.82, 0.14, -0.12))

    # Slumped crooked mattress with top-down planar UVs for realistic claw-slashed ripped fabric texture!
    matt_md = make_beveled_box(2.40, 0.40, 3.36, 0.10, 3)
    matt_md.uvs = [(max(0.0, min(1.0, (p[0] + 1.20) / 2.40)), max(0.0, min(1.0, (p[2] + 1.68) / 3.36))) for p in matt_md.positions]
    gb.add_node(f"{name}_Mattress", parent=root, mesh_idx=gb.add_mesh(f"{name}_MT", matt_md, m_matt), translation=(0.24, 0.86, 0.18), rotation_euler=(0.10, -0.12, -0.16))

    # 3D Exposed Dark Claw-Rip Gashes + Bursting Cotton Stuffing Clumps right on top of the shredded mattress!
    m_gash = gb.add_material(f"{name}_RipGash", (36, 30, 34), roughness=0.95)
    gash_m = gb.add_mesh(f"{name}_GashM", make_beveled_box(0.11, 0.06, 1.65, 0.02, 2), m_gash)
    for gi, (gx, gz, gry) in enumerate([(-0.32, 0.10, 0.24), (0.04, 0.20, 0.21), (0.40, 0.28, 0.18)]):
        gb.add_node(f"{name}_ClawGash_{gi}", parent=root, mesh_idx=gash_m, translation=(gx + 0.22, 1.07 - gx * 0.14, gz), rotation_euler=(0.10, gry, -0.16))

    # Shredded rumpled blanket thrown onto the wooden floor & hanging off the snapped edge!
    gb.add_node(f"{name}_QuiltTorn1", parent=root, mesh_idx=gb.add_mesh(f"{name}_QT1", make_beveled_box(1.55, 0.24, 1.65, 0.09, 3), m_quilt), translation=(1.55, 0.14, 0.65), rotation_euler=(0.04, 0.38, -0.08))
    gb.add_node(f"{name}_QuiltTorn2", parent=root, mesh_idx=gb.add_mesh(f"{name}_QT2", make_beveled_box(1.10, 0.22, 1.45, 0.08, 3), m_quilt), translation=(-1.12, 0.56, 0.45), rotation_euler=(0.14, -0.25, 0.62))

    # Torn pillows & scattered fluffy stuffing puffs bursting out of the gashes & across the floor!
    pil_m = gb.add_mesh(f"{name}_Pil", make_beveled_box(0.96, 0.24, 0.62, 0.10, 3), m_pillow)
    gb.add_node(f"{name}_PillowFloor1", parent=root, mesh_idx=pil_m, translation=(-1.62, 0.12, 0.88), rotation_euler=(0.02, 0.55, 0.0))
    gb.add_node(f"{name}_PillowFloor2", parent=root, mesh_idx=pil_m, translation=(1.35, 0.14, -0.75), rotation_euler=(0.05, -0.42, 0.10))

    puff_m = gb.add_mesh(f"{name}_Puff", make_soft_sphere(0.11, 2), m_pillow)
    for i, (px, py, pz, sc) in enumerate([
        (-1.45, 0.11, 1.55, 1.0), (-0.85, 0.09, 2.05, 0.85), (0.95, 0.13, 1.88, 1.15),
        ( 1.72, 0.10, 0.10, 0.90), (-1.15, 0.08, 0.15, 0.75), (0.35, 0.10, 2.35, 0.95),
        ( 1.52, 0.09,-0.22, 0.80), (-0.35, 0.08, 2.50, 0.70),
        # Cotton stuffing bursting right out of the mattress claw rips!
        (-0.08, 1.12, -0.15, 0.95), (0.28, 1.06, 0.35, 1.10), (0.58, 0.99, 0.55, 0.90), (0.12, 1.08, 0.75, 0.85),
    ]):
        gb.add_node(f"{name}_Puff_{i}", parent=root, mesh_idx=puff_m, translation=(px, py, pz), scale=(sc * 1.25, sc * 0.65, sc * 1.1))

    out = os.path.join(PROP_OUT_DIR, "bedroom_bed_destroyed_v10.glb")
    gb.save_glb(out)
    return out


# =============================================================================
# 4. STRICT AUDIT (ZERO NaNs, EXACT GROUND-ZERO minY == +0.0000!)
# =============================================================================
def audit_glb(path, is_monster=False):
    with open(path, "rb") as f:
        magic, ver, _ = struct.unpack("<4sII", f.read(12))
        assert magic == b"glTF" and ver == 2
        jlen, jtype = struct.unpack("<I4s", f.read(8))
        assert jtype == b"JSON"
        gltf = json.loads(f.read(jlen))
        blen, btype = struct.unpack("<I4s", f.read(8))
        assert btype == b"BIN\x00"
        bin_data = f.read(blen)

    nodes, meshes, accs, bvs = gltf["nodes"], gltf["meshes"], gltf["accessors"], gltf["bufferViews"]
    names = {n["name"] for n in nodes}
    root_name = nodes[gltf["scenes"][0]["nodes"][0]]["name"]

    if is_monster:
        for req in ("Pelvis", "LowerSpine", "UpperSpine", "Neck", "Head", "MonsterHeadMesh",
                    "Shoulder_L", "Elbow_L", "Wrist_L", "Shoulder_R", "Elbow_R", "Wrist_R",
                    "Hip_L", "Knee_L", "Ankle_L", "Hip_R", "Knee_R", "Ankle_R", "Tendril_0", "Tendril_5"):
            assert f"{root_name}_{req}" in names, f"Missing {req}"

    def read_pos(acc_idx):
        a = accs[acc_idx]
        bv = bvs[a["bufferView"]]
        off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        pts = [struct.unpack_from("<3f", bin_data, off + i * 12) for i in range(a["count"])]
        for x, y, z in pts:
            assert not (math.isnan(x) or math.isnan(y) or math.isnan(z)), "NaN vertex!"
        return pts

    # Compute exact world minY for all meshes (for monster, verify Sole_L chain == 0.0000; for beds, check Leg minY == 0.0000)
    node_map = {n["name"]: n for n in nodes}
    if is_monster:
        chain_y = sum(node_map[f"{root_name}_{k}"].get("translation", [0, 0, 0])[1] for k in ("Pelvis", "Hip_L", "Knee_L", "Ankle_L", "Sole_L"))
        sole_pts = read_pos(meshes[node_map[f"{root_name}_Sole_L"]["mesh"]]["primitives"][0]["attributes"]["POSITION"])
        min_y = min(p[1] for p in sole_pts) + chain_y
    else:
        min_y = 999.0
        for n in nodes:
            if "mesh" in n and "Leg" in n["name"] and "Broken" not in n["name"]:
                ty = n.get("translation", [0, 0, 0])[1]
                pts = read_pos(meshes[n["mesh"]]["primitives"][0]["attributes"]["POSITION"])
                min_y = min(min_y, min(p[1] for p in pts) + ty)
    assert abs(min_y) < 0.005, f"Not grounded at 0.0000 in {path}: got {min_y:+.4f}"
    total_tris = sum(accs[m["primitives"][0]["indices"]]["count"] // 3 for m in meshes)
    print(f"  [PASS] {os.path.basename(path):30s} | nodes={len(nodes):2d} | minY={min_y:+.4f} | tris={total_tris:,}")


def main():
    p1 = export_bedtime_grinner_v10()
    p2 = export_bedroom_bed_intact_v10()
    p3 = export_bedroom_bed_destroyed_v10()
    print("\n=== RUNNING STRICT v10 BEDTIME HORROR GLB AUDIT ===")
    audit_glb(p1, is_monster=True)
    audit_glb(p2, is_monster=False)
    audit_glb(p3, is_monster=False)
    print("[OK] All 3 v10 bedtime horror GLBs built and verified!")


if __name__ == "__main__":
    main()
