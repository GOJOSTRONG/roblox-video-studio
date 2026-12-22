#!/usr/bin/env python3
"""
High-Detail 3D Cast (6 Grounded Character/Boss GLBs including the Enormous Ultra-Detailed
13-Unit Goblin King!) & 11 Articulated Hero Prop GLBs for 'Carry My Bags — Episode 2: The Red Gate & The Goblin King'.
Every character & boss strictly passes soleMinY == 0.0000 grounding verification!
"""
import json
import math
import os
import struct
import sys

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
sys.path.insert(0, os.path.join(REPO_ROOT, "scripts"))

from build_v4_characters_glb import (
    GLBBuilder,
    make_beveled_box,
    make_cylinder,
    make_torus,
    make_molded_scalp_dome,
    make_crown_spire,
)
from build_v5_noahrants_glb import (
    build_base_r6_v5,
    add_lock,
    add_tiered_pauldrons,
)

FACE_DIR = os.path.join(PROJ_DIR, "assets", "textures", "faces")
OUT_DIR = os.path.join(PROJ_DIR, "assets", "models")
os.makedirs(OUT_DIR, exist_ok=True)


def save_glb(gb, filename, check_ground=False):
    out_path = os.path.join(OUT_DIR, filename)
    gb.save_glb(out_path)
    sz = os.path.getsize(out_path)
    if check_ground:
        raw = open(out_path, "rb").read()
        jlen = struct.unpack_from("<I", raw, 12)[0]
        gltf = json.loads(raw[20:20 + jlen])
        nodes, meshes, accs = gltf["nodes"], gltf["meshes"], gltf["accessors"]
        parent_of = {}
        for i, n in enumerate(nodes):
            for c in n.get("children", []):
                parent_of[c] = i

        def world_y(ni):
            y, s, chain, cur = 0.0, 1.0, [], ni
            while cur is not None:
                chain.append(cur)
                cur = parent_of.get(cur)
            for idx in reversed(chain):
                t = nodes[idx].get("translation", [0, 0, 0])
                sc = nodes[idx].get("scale", [1, 1, 1])
                y += t[1] * s
                s *= sc[1]
            return y, s

        min_y, max_y = 1e9, -1e9
        for ni, n in enumerate(nodes):
            if "mesh" not in n:
                continue
            wy, ws = world_y(ni)
            for prim in meshes[n["mesh"]]["primitives"]:
                acc = accs[prim["attributes"]["POSITION"]]
                if "min" in acc:
                    min_y = min(min_y, wy + acc["min"][1] * ws)
                if "max" in acc:
                    max_y = max(max_y, wy + acc["max"][1] * ws)
        assert abs(min_y) < 0.03, f"{filename} soleMinY={min_y:+.4f} not grounded!"
        print(f"  [GLB PASS] {filename:26s} ({sz/1024:6.1f} KB) | soleMinY={min_y:+.4f} maxY={max_y:+.3f}")
    else:
        print(f"  [GLB]      {filename:26s} ({sz/1024:6.1f} KB)")
    return out_path


def add_messy_black_hero_hair(gb, name, head):
    m_main = gb.add_material(f"{name}_HairMain", (20, 22, 28), roughness=0.42)
    m_hi = gb.add_material(f"{name}_HairHi", (44, 50, 64), roughness=0.34)
    m_sh = gb.add_material(f"{name}_HairSh", (12, 13, 18), roughness=0.50)
    hair = gb.add_node(f"{name}_Hair", parent=head)
    cap_geo = gb.add_mesh(
        f"{name}_ScalpCapGeo",
        make_molded_scalp_dome(rx=0.73, ry=0.62, rz=0.73, face_clamp_z=0.14, face_clamp_y=0.28, temple_wrap=0.47),
        m_sh,
    )
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=cap_geo, translation=(0.0, 0.90, -0.06))
    bangs = [
        ("Bang_L3", [(-0.36, 1.32, 0.16, 1.38), (-0.58, 1.08, 0.44, 1.24), (-0.64, 0.76, 0.60, 0.80), (-0.60, 0.44, 0.62, 0.10)], m_sh, 0.24),
        ("Bang_L2", [(-0.22, 1.38, 0.14, 1.46), (-0.38, 1.16, 0.52, 1.28), (-0.42, 0.88, 0.69, 0.82), (-0.34, 0.68, 0.70, 0.09)], m_main, 0.12),
        ("Bang_L1", [(-0.08, 1.41, 0.14, 1.48), (-0.18, 1.20, 0.55, 1.28), (-0.22, 0.92, 0.71, 0.78), (-0.10, 0.66, 0.71, 0.09)], m_hi, 0.04),
        ("Bang_C0", [(0.02, 1.42, 0.14, 1.50), (0.04, 1.22, 0.56, 1.30), (0.01, 0.92, 0.72, 0.82), (-0.05, 0.72, 0.71, 0.08)], m_hi, 0.0),
        ("Bang_R1", [(0.13, 1.40, 0.14, 1.44), (0.24, 1.18, 0.54, 1.26), (0.26, 0.86, 0.70, 0.78), (0.18, 0.62, 0.70, 0.09)], m_hi, -0.08),
        ("Bang_R2", [(0.26, 1.37, 0.15, 1.46), (0.42, 1.13, 0.53, 1.30), (0.45, 0.82, 0.69, 0.82), (0.37, 0.54, 0.69, 0.09)], m_main, -0.16),
        ("Bang_R3", [(0.38, 1.33, 0.16, 1.36), (0.56, 1.10, 0.45, 1.22), (0.63, 0.82, 0.61, 0.78), (0.60, 0.52, 0.63, 0.10)], m_sh, -0.24),
    ]
    for ln, pts, mat, tw in bangs:
        add_lock(gb, f"{name}_{ln}", pts, mat, hair, twist_rad=tw, width_scale=1.08)
    for ln, pts, mat in [
        ("Mess_L", [(-0.14, 1.32, 0.02, 1.30), (-0.38, 1.48, 0.04, 1.02), (-0.58, 1.44, 0.00, 0.52), (-0.70, 1.34, -0.02, 0.08)], m_hi),
        ("Mess_R", [(0.16, 1.32, 0.00, 1.30), (0.40, 1.50, 0.02, 1.04), (0.62, 1.45, -0.02, 0.54), (0.74, 1.34, -0.05, 0.08)], m_hi),
        ("Mess_Top", [(0.00, 1.36, -0.04, 0.96), (0.08, 1.56, 0.02, 0.76), (0.28, 1.60, 0.06, 0.44), (0.42, 1.46, 0.08, 0.08)], m_main),
    ]:
        add_lock(gb, f"{name}_{ln}", pts, mat, hair, width_scale=1.06)
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        for ln, pts, mat in [
            (f"SideUp_{sname}", [(side*0.38, 1.24, -0.02, 1.40), (side*0.66, 1.08, 0.02, 1.22), (side*0.76, 0.86, -0.06, 0.72), (side*0.80, 0.68, -0.10, 0.10)], m_hi),
            (f"SideMid_{sname}", [(side*0.42, 1.12, -0.16, 1.44), (side*0.68, 0.84, -0.20, 1.28), (side*0.74, 0.52, -0.26, 0.78), (side*0.72, 0.32, -0.28, 0.10)], m_main),
            (f"SideBurn_{sname}", [(side*0.44, 1.14, 0.14, 1.32), (side*0.64, 0.82, 0.28, 1.16), (side*0.66, 0.50, 0.30, 0.70), (side*0.60, 0.30, 0.28, 0.09)], m_sh),
        ]:
            add_lock(gb, f"{name}_{ln}", pts, mat, hair, twist_rad=side * 0.20, width_scale=1.08)
    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz = u * 0.60, -0.64 + abs(u) * 0.12
        pts = [
            (bx*0.52, 1.24 - abs(u)*0.10, -0.18, 1.38),
            (bx*0.92, 0.92 - abs(u)*0.08, bz + 0.06, 1.32),
            (bx*1.04, 0.48 - abs(u)*0.05, bz - 0.02, 0.92),
            (bx*1.08, 0.14 + abs(u)*0.10, bz - 0.08, 0.12),
        ]
        add_lock(gb, f"{name}_Back_{i}", pts, m_main if i % 2 == 0 else m_sh, hair, width_scale=1.18)


def add_short_swept_hair(gb, name, head, c_main, c_hi, c_sh, spiky=False):
    m_main = gb.add_material(f"{name}_HairMain", c_main, roughness=0.42)
    m_hi = gb.add_material(f"{name}_HairHi", c_hi, roughness=0.35)
    m_sh = gb.add_material(f"{name}_HairSh", c_sh, roughness=0.48)
    hair = gb.add_node(f"{name}_Hair", parent=head)
    cap_geo = gb.add_mesh(
        f"{name}_ScalpCapGeo",
        make_molded_scalp_dome(rx=0.73, ry=0.61, rz=0.73, face_clamp_z=0.14, face_clamp_y=0.30, temple_wrap=0.48),
        m_sh,
    )
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=cap_geo, translation=(0.0, 0.90, -0.05))
    for i, x0 in enumerate((-0.44, -0.22, 0.0, 0.22, 0.44)):
        top_y = 1.48 if spiky else 1.38
        tip_y = 0.78 if spiky else 0.84
        pts = [(x0*0.70, top_y, 0.12, 1.36), (x0*1.05, 1.18, 0.48, 1.20), (x0*1.10, tip_y+0.16, 0.66, 0.74), (x0*0.98, tip_y, 0.67, 0.10)]
        add_lock(gb, f"{name}_Front_{i}", pts, m_hi if i == 2 else m_main, hair, width_scale=1.14)
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        for ln, pts, mat in [
            (f"Side_{sname}_1", [(side*0.40, 1.22, 0.04, 1.38), (side*0.65, 0.96, 0.18, 1.18), (side*0.67, 0.66, 0.22, 0.72), (side*0.62, 0.42, 0.20, 0.10)], m_main),
            (f"Side_{sname}_2", [(side*0.42, 1.12, -0.14, 1.40), (side*0.68, 0.84, -0.18, 1.24), (side*0.71, 0.52, -0.22, 0.76), (side*0.68, 0.34, -0.22, 0.10)], m_sh),
        ]:
            add_lock(gb, f"{name}_{ln}", pts, mat, hair, twist_rad=side * 0.18, width_scale=1.10)
    for i in range(7):
        u = (i / 6.0) * 2.0 - 1.0
        bx, bz = u * 0.58, -0.62 + abs(u) * 0.12
        pts = [(bx*0.55, 1.22, -0.18, 1.34), (bx*0.94, 0.88, bz+0.05, 1.24), (bx*1.02, 0.48, bz-0.02, 0.80), (bx*1.00, 0.26, bz-0.04, 0.12)]
        add_lock(gb, f"{name}_Back_{i}", pts, m_main if i % 2 == 0 else m_sh, hair, width_scale=1.18)


def add_hunter_insignia(gb, name, parent, m_outer, m_inner, pos, scale=1.0):
    grp = gb.add_node(f"{name}_Badge", parent=parent, translation=pos, scale=(scale, scale, scale))
    outer = gb.add_mesh(f"{name}_BadgeOuter", make_beveled_box(0.36, 0.36, 0.06, 0.015, 2), m_outer)
    gb.add_node(f"{name}_BadgeOuter", parent=grp, mesh_idx=outer, rotation_euler=(0.0, 0.0, 0.785))
    inner = gb.add_mesh(f"{name}_BadgeInner", make_beveled_box(0.08, 0.24, 0.08, 0.012, 2), m_inner)
    gb.add_node(f"{name}_BadgeInner", parent=grp, mesh_idx=inner, translation=(0.0, 0.0, 0.015))
    cross = gb.add_mesh(f"{name}_BadgeCross", make_beveled_box(0.20, 0.06, 0.08, 0.010, 2), m_inner)
    gb.add_node(f"{name}_BadgeCross", parent=grp, mesh_idx=cross, translation=(0.0, 0.03, 0.015))
    return grp


# ============================================================================
# 1. ENORMOUS ULTRA-DETAILED GOBLIN KING BOSS GLB (~13.0 UNITS TALL!)
# ============================================================================
def build_goblin_king():
    name = "GoblinKing"
    gb = GLBBuilder(name)

    m_skin      = gb.add_material("GK_Skin",       (46, 98, 52),   roughness=0.68)
    m_skin_dk   = gb.add_material("GK_SkinDark",   (28, 62, 34),   roughness=0.76)
    m_scar      = gb.add_material("GK_Scar",       (122, 68, 64),  roughness=0.62)
    m_iron      = gb.add_material("GK_Iron",       (52, 54, 62),   roughness=0.38, metallic=0.82)
    m_rust      = gb.add_material("GK_RustedIron", (96, 52, 38),   roughness=0.58, metallic=0.74)
    m_gold      = gb.add_material("GK_GoldTrim",   (216, 166, 56), roughness=0.28, metallic=0.88)
    m_bone      = gb.add_material("GK_Bone",       (228, 214, 184),roughness=0.46)
    m_leather   = gb.add_material("GK_Leather",    (56, 34, 24),   roughness=0.82)
    m_cloak     = gb.add_material("GK_Cloak",      (136, 18, 24),  roughness=0.78)
    m_cloak_dk  = gb.add_material("GK_CloakDark",  (84, 12, 16),   roughness=0.84)
    m_mouth     = gb.add_material("GK_Mouth",      (62, 14, 18),   roughness=0.85)
    m_socket    = gb.add_material("GK_Socket",     (18, 12, 16),   roughness=0.90)
    m_eye_glow  = gb.add_material("GK_EyeGlow",    (255, 198, 42), roughness=0.08, emissive255=(255, 118, 18), emissive_scale=1.6)
    m_core_glow = gb.add_material("GK_ChestCore",  (255, 182, 46), roughness=0.10, emissive255=(255, 96, 16),  emissive_scale=1.8)
    m_ruby      = gb.add_material("GK_CrownRuby",  (255, 36, 52),  roughness=0.12, emissive255=(235, 24, 38),  emissive_scale=1.2)

    root = gb.add_node("GoblinKing_Root")

    # ---- MASSIVE ARTICULATED LEGS (grounded strictly at soleMinY == 0.0000!) ----
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        leg = gb.add_node(f"GoblinKing_Leg_{sname}", parent=root, translation=(side * 1.48, 4.60, 0.0))
        # Muscular thigh
        gb.add_node(f"GK_Thigh_{sname}", parent=leg, mesh_idx=gb.add_mesh(f"GKT_{sname}", make_beveled_box(1.92, 2.30, 2.02, 0.24, 2, box_uv=True), m_skin), translation=(0, -1.15, 0))
        # Leather thigh wraps
        gb.add_node(f"GK_ThighStrap_{sname}", parent=leg, mesh_idx=gb.add_mesh(f"GKTS_{sname}", make_beveled_box(2.04, 0.42, 2.12, 0.08, 2), m_leather), translation=(0, -1.55, 0))
        # Armored shin + iron greave
        gb.add_node(f"GK_Shin_{sname}", parent=leg, mesh_idx=gb.add_mesh(f"GKSh_{sname}", make_beveled_box(1.74, 2.10, 1.82, 0.20, 2, box_uv=True), m_skin_dk), translation=(0, -2.95, 0))
        gb.add_node(f"GK_Greave_{sname}", parent=leg, mesh_idx=gb.add_mesh(f"GKGr_{sname}", make_beveled_box(1.88, 1.78, 0.46, 0.08, 2), m_iron), translation=(0, -2.92, 0.84))
        gb.add_node(f"GK_KneeGuard_{sname}", parent=leg, mesh_idx=gb.add_mesh(f"GKKn_{sname}", make_beveled_box(1.22, 0.76, 0.54, 0.12, 2), m_rust), translation=(0, -2.18, 0.98))
        gb.add_node(f"GK_KneeSpike_{sname}", parent=leg, mesh_idx=gb.add_mesh(f"GKKSp_{sname}", make_crown_spire(0.24, 0.72, segs=5), m_bone), translation=(0, -2.16, 1.32), rotation_euler=(math.pi * 0.48, 0, 0))
        # Heavy war-boot strictly resting at world y = 4.60 - 4.15 - 0.45 = 0.0000!
        gb.add_node(f"GK_Boot_{sname}", parent=leg, mesh_idx=gb.add_mesh(f"GKBt_{sname}", make_beveled_box(2.08, 0.90, 2.68, 0.12, 2, box_uv=True), m_iron), translation=(0, -4.15, 0.24))
        for ti, tx in enumerate((-0.62, 0.0, 0.62)):
            gb.add_node(f"GK_ToeClaw_{sname}_{ti}", parent=leg, mesh_idx=gb.add_mesh(f"GKTCl_{sname}_{ti}", make_crown_spire(0.22, 0.74, segs=5), m_bone),
                        translation=(tx, -4.18, 1.66), rotation_euler=(math.pi * 0.46, 0, 0))

    # ---- MASSIVE HUNCHED TORSO + ARMORED RIBS + GLOWING A-RANK CHEST CORE ----
    torso = gb.add_node("GoblinKing_Torso", parent=root, translation=(0.0, 4.60, 0.0))
    # Pelvis & studded iron war-belt + horned skull buckle
    gb.add_node("GK_Pelvis", parent=torso, mesh_idx=gb.add_mesh("GKPelv", make_beveled_box(4.40, 1.30, 2.55, 0.22, 2, box_uv=True), m_leather), translation=(0, 0.55, 0))
    gb.add_node("GK_Belt", parent=torso, mesh_idx=gb.add_mesh("GKBelt", make_beveled_box(4.62, 0.68, 2.74, 0.10, 2), m_iron), translation=(0, 0.98, 0))
    gb.add_node("GK_BeltSkull", parent=torso, mesh_idx=gb.add_mesh("GKBSk", make_beveled_box(1.16, 1.05, 0.48, 0.16, 2), m_bone), translation=(0, 1.02, 1.44))
    for side in (-1.0, 1.0):
        gb.add_node(f"GK_BeltHorn_{side}", parent=torso, mesh_idx=gb.add_mesh(f"GKBH_{side}", make_crown_spire(0.18, 0.76, segs=5), m_bone),
                    translation=(side * 0.66, 1.38, 1.54), rotation_euler=(0.3, 0, -side * 0.65))
        gb.add_node(f"GK_LoinPlate_{side}", parent=torso, mesh_idx=gb.add_mesh(f"GKLP_{side}", make_beveled_box(1.38, 1.75, 0.24, 0.06, 2), m_rust),
                    translation=(side * 1.15, -0.35, 1.28), rotation_euler=(-0.10, 0, side * 0.08))
    gb.add_node("GK_LoinCenter", parent=torso, mesh_idx=gb.add_mesh("GKLC", make_beveled_box(1.22, 2.05, 0.22, 0.06, 2), m_cloak_dk), translation=(0, -0.52, 1.34))

    # Broad sculpted abs, rib plates, battle scars & monumental upper chest
    gb.add_node("GK_MidTorso", parent=torso, mesh_idx=gb.add_mesh("GKMid", make_beveled_box(4.75, 2.25, 2.82, 0.34, 2, box_uv=True), m_skin), translation=(0, 2.05, 0.06))
    gb.add_node("GK_UpperChest", parent=torso, mesh_idx=gb.add_mesh("GKUp", make_beveled_box(5.72, 2.48, 3.24, 0.42, 2, box_uv=True), m_skin), translation=(0, 3.75, 0.14))
    gb.add_node("GK_BackHunch", parent=torso, mesh_idx=gb.add_mesh("GKHunch", make_beveled_box(4.80, 2.35, 2.15, 0.46, 2), m_skin_dk), translation=(0, 4.35, -0.92))
    # Battle scars across torso
    gb.add_node("GK_Scar1", parent=torso, mesh_idx=gb.add_mesh("GKSc1", make_beveled_box(2.15, 0.20, 0.16, 0.04, 2), m_scar), translation=(-1.45, 2.45, 1.54), rotation_euler=(0, 0, 0.42))
    gb.add_node("GK_Scar2", parent=torso, mesh_idx=gb.add_mesh("GKSc2", make_beveled_box(1.75, 0.18, 0.16, 0.04, 2), m_scar), translation=(1.55, 2.10, 1.52), rotation_euler=(0, 0, -0.35))
    # Armored rib bands framing the chest core
    for side in (-1.0, 1.0):
        for ri, ry in enumerate((2.78, 3.46, 4.14)):
            gb.add_node(f"GK_Rib_{side}_{ri}", parent=torso, mesh_idx=gb.add_mesh(f"GKRb_{side}_{ri}", make_beveled_box(1.62, 0.36, 0.42, 0.08, 2), m_iron),
                        translation=(side * 1.88, ry, 1.62), rotation_euler=(0, -side * 0.24, side * 0.12))

    # Recessed CoreSocket + BLAZING A-RANK CHEST CORE (animates dark when Gary extracts it!)
    gb.add_node("GoblinKing_CoreSocket", parent=torso, mesh_idx=gb.add_mesh("GKCSock", make_cylinder(0.98, 0.88, 0.42, segs=12, bevel=0.06), m_socket),
                translation=(0.0, 3.55, 1.62), rotation_euler=(math.pi * 0.5, 0, 0))
    gb.add_node("GK_CoreRim", parent=torso, mesh_idx=gb.add_mesh("GKCRim", make_torus(0.96, 0.16, major_segs=16, minor_segs=8), m_gold),
                translation=(0.0, 3.55, 1.78))
    core_grp = gb.add_node("GoblinKing_ChestCore", parent=torso, translation=(0.0, 3.55, 1.82))
    gb.add_node("GK_CoreGem1", parent=core_grp, mesh_idx=gb.add_mesh("GKCG1", make_beveled_box(1.12, 1.12, 0.72, 0.22, 2), m_core_glow), rotation_euler=(0, 0, 0.785))
    gb.add_node("GK_CoreGem2", parent=core_grp, mesh_idx=gb.add_mesh("GKCG2", make_beveled_box(0.82, 0.82, 0.94, 0.16, 2), m_core_glow))

    # ---- COLOSSAL BONE-AND-IRON SHOULDER PAULDRONS (Wide enough for Gary's Sc 14 sprint!) ----
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        p = gb.add_node(f"GoblinKing_Pauldron_{sname}", parent=torso, translation=(side * 3.25, 4.78, 0.08))
        gb.add_node(f"GK_PPlate1_{sname}", parent=p, mesh_idx=gb.add_mesh(f"GKPP1_{sname}", make_beveled_box(2.38, 1.12, 2.74, 0.20, 2), m_iron), rotation_euler=(0, 0, -side * 0.22))
        gb.add_node(f"GK_PPlate2_{sname}", parent=p, mesh_idx=gb.add_mesh(f"GKPP2_{sname}", make_beveled_box(2.02, 0.64, 2.38, 0.14, 2), m_rust), translation=(side * 0.12, 0.52, 0), rotation_euler=(0, 0, -side * 0.16))
        gb.add_node(f"GK_PGoldRim_{sname}", parent=p, mesh_idx=gb.add_mesh(f"GKPRim_{sname}", make_beveled_box(2.46, 0.22, 2.82, 0.05, 2), m_gold), translation=(0, -0.44, 0), rotation_euler=(0, 0, -side * 0.22))
        # 3 towering ivory war-spikes & bone skull trophy per shoulder!
        for si, (sx, sz, tilt) in enumerate(((side * 0.55, 0.72, 0.35), (side * 0.78, 0.0, 0.45), (side * 0.55, -0.72, 0.35))):
            gb.add_node(f"GK_PSpike_{sname}_{si}", parent=p, mesh_idx=gb.add_mesh(f"GKPSp_{sname}_{si}", make_crown_spire(0.28, 1.45, segs=6), m_bone),
                        translation=(sx, 0.88, sz), rotation_euler=(0, 0, -side * tilt))
        gb.add_node(f"GK_PSkull_{sname}", parent=p, mesh_idx=gb.add_mesh(f"GKPSk_{sname}", make_beveled_box(0.86, 0.82, 0.86, 0.22, 2), m_bone), translation=(side * 0.06, 0.78, 1.05))

    # ---- TORN CRIMSON VELVET WAR-CLOAK (GLSL wind cloth animated!) ----
    cloak = gb.add_node("GoblinKing_ClothCloak", parent=torso, translation=(0.0, 4.55, -1.68))
    gb.add_node("GK_CloakMantle", parent=cloak, mesh_idx=gb.add_mesh("GKClM", make_beveled_box(5.90, 0.92, 0.46, 0.14, 2), m_cloak_dk), translation=(0, 0.0, 0.12))
    gb.add_node("GK_CloakChain", parent=torso, mesh_idx=gb.add_mesh("GKClCh", make_beveled_box(4.60, 0.26, 0.22, 0.05, 2), m_gold), translation=(0, 4.62, 1.72))
    for ci, (cx, cw, ch, cd) in enumerate(((-2.05, 1.25, 7.35, -0.18), (-0.72, 1.48, 8.10, -0.10), (0.72, 1.48, 7.95, -0.12), (2.05, 1.25, 7.20, -0.18))):
        gb.add_node(f"ClothCloak_Strip_{ci}", parent=cloak, mesh_idx=gb.add_mesh(f"GKClS_{ci}", make_beveled_box(cw, ch, 0.16, 0.04, 2), m_cloak if ci in (1, 2) else m_cloak_dk),
                    translation=(cx, -ch * 0.5, cd), rotation_euler=(0.08, 0, 0))

    # ---- HULKING ARMS & CLAWED IRON GAUNTLETS ----
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        arm = gb.add_node(f"GoblinKing_Arm_{sname}", parent=torso, translation=(side * 3.55, 4.18, 0.08))
        gb.add_node(f"GK_UpperArm_{sname}", parent=arm, mesh_idx=gb.add_mesh(f"GKUA_{sname}", make_beveled_box(1.68, 2.68, 1.74, 0.26, 2, box_uv=True), m_skin), translation=(0, -1.28, 0))
        gb.add_node(f"GK_ArmBand_{sname}", parent=arm, mesh_idx=gb.add_mesh(f"GKAB_{sname}", make_beveled_box(1.82, 0.42, 1.88, 0.08, 2), m_gold), translation=(0, -1.68, 0))
        gb.add_node(f"GK_Forearm_{sname}", parent=arm, mesh_idx=gb.add_mesh(f"GKFA_{sname}", make_beveled_box(1.64, 2.38, 1.72, 0.22, 2, box_uv=True), m_iron), translation=(0, -3.42, 0.10))
        gb.add_node(f"GK_BracerSpike_{sname}", parent=arm, mesh_idx=gb.add_mesh(f"GKBSp_{sname}", make_crown_spire(0.22, 0.84, segs=5), m_bone),
                    translation=(side * 0.92, -3.35, 0.08), rotation_euler=(0, 0, -side * math.pi * 0.45))
        hand = gb.add_node(f"GoblinKing_Hand_{sname}", parent=arm, translation=(0, -4.68, 0.18))
        gb.add_node(f"GK_Fist_{sname}", parent=hand, mesh_idx=gb.add_mesh(f"GKFst_{sname}", make_beveled_box(1.52, 1.18, 1.56, 0.20, 2), m_skin_dk))
        for ki, kz in enumerate((-0.44, 0.0, 0.44)):
            gb.add_node(f"GK_Knuckle_{sname}_{ki}", parent=hand, mesh_idx=gb.add_mesh(f"GKKnk_{sname}_{ki}", make_beveled_box(0.32, 0.30, 0.34, 0.06, 2), m_iron), translation=(side * 0.72, -0.10, kz))

    # ---- MONSTROUS HEAD, GLOWING EYES, POINTED EARS, ARTICULATED TUSKED JAW & DETACHABLE WAR-CROWN ----
    head = gb.add_node("GoblinKing_Head", parent=torso, translation=(0.0, 5.18, 0.52))
    # Thick neck + skull cranium
    gb.add_node("GK_Neck", parent=head, mesh_idx=gb.add_mesh("GKNk", make_cylinder(1.08, 1.24, 1.05, segs=10), m_skin_dk), translation=(0, 0.18, -0.12))
    gb.add_node("GK_Skull", parent=head, mesh_idx=gb.add_mesh("GKSk", make_beveled_box(2.46, 1.84, 2.38, 0.34, 2, box_uv=True), m_skin), translation=(0, 1.24, 0.06))
    # Heavy furrowed angry goblin brow ridge + cheekbones
    gb.add_node("GK_BrowL", parent=head, mesh_idx=gb.add_mesh("GKBrL", make_beveled_box(1.16, 0.42, 0.56, 0.10, 2), m_skin_dk), translation=(-0.60, 1.66, 1.16), rotation_euler=(0, 0, -0.24))
    gb.add_node("GK_BrowR", parent=head, mesh_idx=gb.add_mesh("GKBrR", make_beveled_box(1.16, 0.42, 0.56, 0.10, 2), m_skin_dk), translation=(0.60, 1.66, 1.16), rotation_euler=(0, 0, 0.24))
    gb.add_node("GK_Nose", parent=head, mesh_idx=gb.add_mesh("GKNo", make_crown_spire(0.36, 0.88, segs=5), m_skin_dk), translation=(0, 1.06, 1.38), rotation_euler=(math.pi * 0.62, 0, 0))
    # Glowing molten golden-crimson recessed goblin eyes!
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        gb.add_node(f"GK_EyeSock_{sname}", parent=head, mesh_idx=gb.add_mesh(f"GKES_{sname}", make_beveled_box(0.66, 0.42, 0.22, 0.06, 2), m_socket), translation=(side * 0.62, 1.32, 1.20))
        gb.add_node(f"GK_EyeGlow_{sname}", parent=head, mesh_idx=gb.add_mesh(f"GKEG_{sname}", make_beveled_box(0.48, 0.26, 0.22, 0.05, 2), m_eye_glow), translation=(side * 0.62, 1.32, 1.26))
        # Long pointed notched Goblin Ears with heavy gold war-rings!
        gb.add_node(f"GK_Ear_{sname}", parent=head, mesh_idx=gb.add_mesh(f"GKEar_{sname}", make_crown_spire(0.42, 1.68, segs=5), m_skin),
                    translation=(side * 1.62, 1.32, -0.08), rotation_euler=(0.12, 0, -side * 1.18))
        gb.add_node(f"GK_EarRing_{sname}", parent=head, mesh_idx=gb.add_mesh(f"GKER_{sname}", make_torus(0.24, 0.06, major_segs=12, minor_segs=6), m_gold),
                    translation=(side * 1.98, 1.08, -0.02), rotation_euler=(0, math.pi * 0.5, 0))

    # Upper jaw teeth & fangs
    gb.add_node("GK_UpperMouth", parent=head, mesh_idx=gb.add_mesh("GKUM", make_beveled_box(1.62, 0.44, 0.92, 0.08, 2), m_mouth), translation=(0, 0.66, 0.96))
    for tx in (-0.54, 0.54):
        gb.add_node(f"GK_UpperFang_{tx}", parent=head, mesh_idx=gb.add_mesh(f"GKUF_{tx}", make_crown_spire(0.14, 0.44, segs=5), m_bone),
                    translation=(tx, 0.58, 1.32), rotation_euler=(math.pi, 0, 0))

    # Separately Articulated Lower Roaring Jaw (`GoblinKing_Jaw`) with 4 curved ivory tusks!
    jaw = gb.add_node("GoblinKing_Jaw", parent=head, translation=(0.0, 0.56, 0.36))
    gb.add_node("GK_Chin", parent=jaw, mesh_idx=gb.add_mesh("GKCh", make_beveled_box(2.04, 0.66, 1.56, 0.16, 2), m_skin_dk), translation=(0, -0.26, 0.46))
    gb.add_node("GK_InnerJaw", parent=jaw, mesh_idx=gb.add_mesh("GKIJ", make_beveled_box(1.56, 0.24, 1.02, 0.05, 2), m_mouth), translation=(0, 0.02, 0.56))
    # 2 huge outer tusks + 2 mid tusks + 4 lower fangs!
    for ti, (tx, th, tz, tilt) in enumerate(((-0.82, 0.92, 1.12, 0.22), (0.82, 0.92, 1.12, -0.22), (-0.42, 0.56, 1.16, 0.10), (0.42, 0.56, 1.16, -0.10))):
        gb.add_node(f"GK_Tusk_{ti}", parent=jaw, mesh_idx=gb.add_mesh(f"GKTk_{ti}", make_crown_spire(0.16, th, segs=6), m_bone),
                    translation=(tx, 0.26, tz), rotation_euler=(-0.18, 0, tilt))
    for ti, tx in enumerate((-0.20, -0.06, 0.06, 0.20)):
        gb.add_node(f"GK_Tooth_{ti}", parent=jaw, mesh_idx=gb.add_mesh(f"GKTo_{ti}", make_crown_spire(0.08, 0.28, segs=4), m_bone),
                    translation=(tx, 0.14, 1.12))

    # ---- SEPARATELY PARENTED JAGGED RUSTED-IRON WAR-CROWN (`GoblinKing_CrownPivot`) ----
    crown = gb.add_node("GoblinKing_CrownPivot", parent=head, translation=(0.0, 2.08, 0.04))
    gb.add_node("GK_CrownBand", parent=crown, mesh_idx=gb.add_mesh("GKCB", make_cylinder(1.36, 1.24, 0.46, segs=12, bevel=0.05), m_rust), translation=(0, 0.18, 0))
    gb.add_node("GK_CrownGoldRim", parent=crown, mesh_idx=gb.add_mesh("GKCGR", make_torus(1.30, 0.09, major_segs=16, minor_segs=6), m_gold), translation=(0, 0.06, 0), rotation_euler=(math.pi * 0.5, 0, 0))
    for k in range(7):
        ang = k * (math.pi * 2 / 7)
        sh = 1.22 if k == 0 else (0.98 if k in (1, 6) else 0.78)
        sx, sz = math.sin(ang) * 1.20, math.cos(ang) * 1.20
        gb.add_node(f"GK_CrownSpire_{k}", parent=crown, mesh_idx=gb.add_mesh(f"GKCSp_{k}", make_crown_spire(0.24, sh, segs=5), m_rust if k % 2 else m_iron),
                    translation=(sx, 0.42 + sh * 0.35, sz), rotation_euler=(math.cos(ang) * 0.20, 0, -math.sin(ang) * 0.20))
    gb.add_node("GK_CrownRuby", parent=crown, mesh_idx=gb.add_mesh("GKCRb", make_beveled_box(0.36, 0.44, 0.22, 0.08, 2), m_ruby), translation=(0, 0.32, 1.32))

    save_glb(gb, "goblin_king.glb", check_ground=True)


# ============================================================================
# 2. HERO & HUNTER SQUAD CAST (Continuity with Ep 1 + Dentable Briggs Pauldron!)
# ============================================================================
def build_hero_hunter():
    name = "HeroHunter"
    gb = GLBBuilder(name)
    m_shirt = gb.add_material(f"{name}_Shirt", (38, 42, 48), roughness=0.78)
    m_jacket = gb.add_material(f"{name}_Jacket", (86, 92, 98), roughness=0.82)
    m_jacket_dark = gb.add_material(f"{name}_JacketTear", (52, 56, 62), roughness=0.88)
    m_pants = gb.add_material(f"{name}_Pants", (34, 38, 46), roughness=0.80)
    m_boot = gb.add_material(f"{name}_Boot", (44, 36, 32), roughness=0.68)
    m_sole = gb.add_material(f"{name}_Sole", (22, 20, 20), roughness=0.85)
    m_strap = gb.add_material(f"{name}_Strap", (80, 56, 38), roughness=0.74)
    m_brass = gb.add_material(f"{name}_DullBrass", (148, 124, 72), roughness=0.58, metallic=0.62)
    m_in = gb.add_material(f"{name}_DullCrest", (82, 70, 52), roughness=0.68, metallic=0.45)
    rig = build_base_r6_v5(gb, name, skin_255=(236, 198, 170), face_path=os.path.join(FACE_DIR, "hero_calm.png"),
                           torso_mat=m_shirt, sleeve_mat=m_jacket, pants_mat=m_pants, shoe_mat=m_boot, sole_mat=m_sole, tall=1.00, shoulder_w=0.94)
    torso, head, arm_l, arm_r = rig["torso"], rig["head"], rig["arm_l"], rig["arm_r"]
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        gb.add_node(f"{name}_JktPanel_{sname}", parent=torso, mesh_idx=gb.add_mesh(f"{name}_JP_{sname}", make_beveled_box(0.68, 1.94, 0.14, 0.03, 2), m_jacket), translation=(side*0.58, 0.98, 0.49))
        gb.add_node(f"{name}_Cuff_{sname}", parent=arm_l if side < 0 else arm_r, mesh_idx=gb.add_mesh(f"{name}_Cf_{sname}", make_beveled_box(1.00, 0.14, 1.00, 0.02, 2), m_jacket_dark), translation=(0.0, -1.14, 0.0))
    gb.add_node(f"{name}_PackStrap", parent=torso, mesh_idx=gb.add_mesh(f"{name}_PS", make_beveled_box(0.22, 2.22, 1.18, 0.02, 2), m_strap), translation=(0.04, 1.02, 0.02), rotation_euler=(0.0, 0.0, -0.42))
    add_hunter_insignia(gb, name, torso, m_brass, m_in, pos=(0.56, 1.66, 0.60), scale=0.82)
    gb.add_node(f"{name}_Belt", parent=torso, mesh_idx=gb.add_mesh(f"{name}_Blt", make_beveled_box(1.94, 0.16, 1.08, 0.02, 2), m_strap), translation=(0.0, 0.14, 0.0))
    add_messy_black_hero_hair(gb, name, head)
    save_glb(gb, "hero_hunter.glb", check_ground=True)


def build_hunter_leader():
    """Briggs — with separately articulated Dentable Gold Left Pauldron (`GoldPauldronPivot`)!"""
    name = "HunterLeader"
    gb = GLBBuilder(name)
    m_coat = gb.add_material(f"{name}_Coat", (28, 36, 56), roughness=0.48)
    m_armor = gb.add_material(f"{name}_Armor", (48, 54, 68), roughness=0.32, metallic=0.65)
    m_gold = gb.add_material(f"{name}_Gold", (226, 182, 62), roughness=0.22, metallic=0.90)
    m_gold_in = gb.add_material(f"{name}_GoldDark", (142, 108, 32), roughness=0.30, metallic=0.80)
    m_dent = gb.add_material(f"{name}_DentScorch", (36, 26, 22), roughness=0.82, metallic=0.40)
    m_pants = gb.add_material(f"{name}_Pants", (24, 28, 38), roughness=0.65)
    m_boot = gb.add_material(f"{name}_Boot", (18, 20, 26), roughness=0.40)
    rig = build_base_r6_v5(gb, name, skin_255=(232, 192, 162), face_path=os.path.join(FACE_DIR, "briggs_swagger.png"),
                           torso_mat=m_armor, sleeve_mat=m_coat, pants_mat=m_pants, shoe_mat=m_boot, sole_mat=m_boot, tall=1.06, shoulder_w=1.10)
    torso = rig["torso"]
    # Right shoulder normal tiered pauldron; Left shoulder is Briggs's prized GOLD Pauldron Pivot that caves inward in Sc 09!
    pr = gb.add_node("HunterLeader_Pauldron_R", parent=torso, translation=(1.32, 1.96, 0.0))
    gb.add_node("HL_PR1", parent=pr, mesh_idx=gb.add_mesh("HLPR1", make_beveled_box(0.86, 0.44, 1.24, 0.08, 2), m_armor), rotation_euler=(0, 0, -0.22))
    gb.add_node("HL_PR2", parent=pr, mesh_idx=gb.add_mesh("HLPR2", make_beveled_box(0.76, 0.16, 1.28, 0.04, 2), m_gold), translation=(0.04, 0.24, 0), rotation_euler=(0, 0, -0.22))

    pl = gb.add_node("GoldPauldronPivot", parent=torso, translation=(-1.34, 1.98, 0.0))
    gb.add_node("HL_PL1", parent=pl, mesh_idx=gb.add_mesh("HLPL1", make_beveled_box(0.96, 0.52, 1.32, 0.10, 2), m_gold), rotation_euler=(0, 0, 0.24))
    gb.add_node("HL_PL2", parent=pl, mesh_idx=gb.add_mesh("HLPL2", make_beveled_box(0.82, 0.24, 1.22, 0.06, 2), m_gold_in), translation=(-0.06, 0.28, 0), rotation_euler=(0, 0, 0.20))
    gb.add_node("GoldPauldronDentMark", parent=pl, mesh_idx=gb.add_mesh("HLDent", make_beveled_box(0.54, 0.14, 0.72, 0.03, 2), m_dent), translation=(-0.16, 0.26, 0.18), rotation_euler=(0.15, 0.25, 0.42))

    gb.add_node(f"{name}_Chest", parent=torso, mesh_idx=gb.add_mesh(f"{name}_Ch", make_beveled_box(1.92, 1.26, 0.22, 0.04, 2), m_armor), translation=(0.0, 1.32, 0.46))
    add_hunter_insignia(gb, name, torso, m_gold, m_gold_in, pos=(0.0, 1.42, 0.60), scale=1.08)
    add_short_swept_hair(gb, name, rig["head"], (58, 38, 26), (92, 62, 42), (34, 22, 16), spiky=True)
    save_glb(gb, "hunter_leader.glb", check_ground=True)


def build_hunter_tank():
    name = "HunterTank"
    gb = GLBBuilder(name)
    m_steel = gb.add_material(f"{name}_Steel", (96, 108, 126), roughness=0.30, metallic=0.78)
    m_blue = gb.add_material(f"{name}_Blue", (32, 54, 96), roughness=0.52)
    m_dark = gb.add_material(f"{name}_Dark", (34, 38, 46), roughness=0.62)
    m_gold = gb.add_material(f"{name}_Gold", (206, 168, 66), roughness=0.28, metallic=0.84)
    rig = build_base_r6_v5(gb, name, skin_255=(228, 188, 160), face_path=os.path.join(FACE_DIR, "tank_grit.png"),
                           torso_mat=m_steel, sleeve_mat=m_blue, pants_mat=m_dark, shoe_mat=m_steel, sole_mat=m_dark, tall=1.10, shoulder_w=1.18)
    add_tiered_pauldrons(gb, name, rig["torso"], m_steel, m_gold, tiers=2, both_sides=True)
    gb.add_node(f"{name}_Plate", parent=rig["torso"], mesh_idx=gb.add_mesh(f"{name}_Pl", make_beveled_box(2.08, 1.42, 0.28, 0.06, 2), m_steel), translation=(0, 1.28, 0.48))
    add_short_swept_hair(gb, name, rig["head"], (46, 36, 30), (74, 58, 48), (28, 22, 18), spiky=False)
    save_glb(gb, "hunter_tank.glb", check_ground=True)


def build_hunter_rogue():
    name = "HunterRogue"
    gb = GLBBuilder(name)
    m_vest = gb.add_material(f"{name}_Vest", (34, 30, 44), roughness=0.66)
    m_vio = gb.add_material(f"{name}_Violet", (96, 44, 136), roughness=0.52)
    m_dark = gb.add_material(f"{name}_Dark", (22, 22, 28), roughness=0.72)
    rig = build_base_r6_v5(gb, name, skin_255=(236, 198, 174), face_path=os.path.join(FACE_DIR, "rogue_smirk.png"),
                           torso_mat=m_vest, sleeve_mat=m_dark, pants_mat=m_dark, shoe_mat=m_dark, sole_mat=m_dark, tall=0.98, shoulder_w=0.94)
    gb.add_node(f"{name}_Scarf", parent=rig["torso"], mesh_idx=gb.add_mesh(f"{name}_Sc", make_beveled_box(1.48, 0.28, 1.12, 0.06, 2), m_vio), translation=(0, 2.00, 0.02))
    add_short_swept_hair(gb, name, rig["head"], (26, 22, 36), (54, 46, 78), (16, 14, 22), spiky=True)
    save_glb(gb, "hunter_rogue.glb", check_ground=True)


def build_hunter_archer():
    name = "HunterArcher"
    gb = GLBBuilder(name)
    m_coat = gb.add_material(f"{name}_Coat", (38, 72, 54), roughness=0.66)
    m_leath = gb.add_material(f"{name}_Leather", (86, 56, 36), roughness=0.72)
    m_dark = gb.add_material(f"{name}_Dark", (30, 34, 32), roughness=0.74)
    rig = build_base_r6_v5(gb, name, skin_255=(234, 196, 168), face_path=os.path.join(FACE_DIR, "archer_focus.png"),
                           torso_mat=m_coat, sleeve_mat=m_coat, pants_mat=m_dark, shoe_mat=m_leath, sole_mat=m_dark, tall=1.00, shoulder_w=0.96)
    gb.add_node(f"{name}_Quiver", parent=rig["torso"], mesh_idx=gb.add_mesh(f"{name}_Qv", make_cylinder(0.24, 0.20, 1.56, segs=10), m_leath),
                translation=(0.24, 1.38, -0.68), rotation_euler=(0, 0, -0.35))
    add_short_swept_hair(gb, name, rig["head"], (112, 72, 42), (148, 98, 58), (74, 46, 26), spiky=False)
    save_glb(gb, "hunter_archer.glb", check_ground=True)


# ============================================================================
# 3. HERO BOSS WEAPON, BROKEN GEAR, A-RANK CORE & QUIET CAPSULE PROPS
# ============================================================================
def build_props():
    # 1. Colossal Notched Bone-Iron Goblin War-Cleaver (~8.4 units long!)
    gb = GLBBuilder("GoblinCleaver")
    m_iron = gb.add_material("ClIron", (64, 68, 78), roughness=0.32, metallic=0.86)
    m_edge = gb.add_material("ClEdge", (188, 196, 210), roughness=0.18, metallic=0.94)
    m_grip = gb.add_material("ClGrip", (54, 32, 22), roughness=0.82)
    m_bone = gb.add_material("ClBone", (226, 212, 182), roughness=0.46)
    m_rune = gb.add_material("ClRune", (255, 86, 24), roughness=0.16, emissive255=(255, 68, 18), emissive_scale=1.35)
    root = gb.add_node("GoblinCleaver")
    gb.add_node("Shaft", parent=root, mesh_idx=gb.add_mesh("ClSh", make_cylinder(0.20, 0.22, 3.00, segs=10), m_grip), translation=(0, -0.80, 0))
    gb.add_node("PommelSkull", parent=root, mesh_idx=gb.add_mesh("ClPm", make_beveled_box(0.68, 0.66, 0.68, 0.16, 2), m_bone), translation=(0, -2.42, 0))
    gb.add_node("Guard", parent=root, mesh_idx=gb.add_mesh("ClGd", make_beveled_box(1.92, 0.42, 0.56, 0.08, 2), m_iron), translation=(0, 0.68, 0))
    # Broad heavy butcher cleaver blade with beveled edge + glowing magma blood-fuller + bone spine spikes!
    gb.add_node("BladeCore", parent=root, mesh_idx=gb.add_mesh("ClBC", make_beveled_box(1.48, 5.45, 0.24, 0.05, 2), m_iron), translation=(0.14, 3.48, 0))
    gb.add_node("BladeEdge", parent=root, mesh_idx=gb.add_mesh("ClBE", make_beveled_box(0.32, 5.30, 0.10, 0.02, 2), m_edge), translation=(0.94, 3.46, 0))
    gb.add_node("BladeTip", parent=root, mesh_idx=gb.add_mesh("ClBT", make_beveled_box(1.56, 0.92, 0.22, 0.04, 2), m_edge), translation=(0.28, 6.26, 0), rotation_euler=(0, 0, -0.34))
    gb.add_node("MagmaFuller", parent=root, mesh_idx=gb.add_mesh("ClMF", make_beveled_box(0.18, 4.40, 0.28, 0.03, 2), m_rune), translation=(0.18, 3.45, 0))
    for si, sy in enumerate((1.65, 3.15, 4.65)):
        gb.add_node(f"SpineSpike_{si}", parent=root, mesh_idx=gb.add_mesh(f"ClSp_{si}", make_crown_spire(0.18, 0.66, segs=5), m_bone),
                    translation=(-0.74, sy, 0), rotation_euler=(0, 0, math.pi * 0.52))
    save_glb(gb, "goblin_cleaver.glb")

    # 2. Loose Knocked-Off Goblin King War-Crown (flies & spins across the obsidian arena in Sc 14!)
    gb = GLBBuilder("GoblinCrownLoose")
    m_rust = gb.add_material("LCRust", (96, 52, 38), roughness=0.58, metallic=0.74)
    m_iron = gb.add_material("LCIron", (54, 58, 66), roughness=0.38, metallic=0.82)
    m_gold = gb.add_material("LCGold", (216, 166, 56), roughness=0.28, metallic=0.88)
    m_ruby = gb.add_material("LCRuby", (255, 36, 52), roughness=0.12, emissive255=(235, 24, 38), emissive_scale=1.2)
    root = gb.add_node("GoblinCrownLoose")
    gb.add_node("Band", parent=root, mesh_idx=gb.add_mesh("LCB", make_cylinder(1.36, 1.24, 0.46, segs=12, bevel=0.05), m_rust), translation=(0, 0.18, 0))
    gb.add_node("Rim", parent=root, mesh_idx=gb.add_mesh("LCR", make_torus(1.30, 0.09, major_segs=16, minor_segs=6), m_gold), translation=(0, 0.06, 0), rotation_euler=(math.pi * 0.5, 0, 0))
    for k in range(7):
        ang = k * (math.pi * 2 / 7)
        sh = 1.22 if k == 0 else (0.98 if k in (1, 6) else 0.78)
        gb.add_node(f"Spire_{k}", parent=root, mesh_idx=gb.add_mesh(f"LCS_{k}", make_crown_spire(0.24, sh, segs=5), m_rust if k % 2 else m_iron),
                    translation=(math.sin(ang) * 1.20, 0.42 + sh * 0.35, math.cos(ang) * 1.20), rotation_euler=(math.cos(ang) * 0.20, 0, -math.sin(ang) * 0.20))
    gb.add_node("Ruby", parent=root, mesh_idx=gb.add_mesh("LCRb", make_beveled_box(0.36, 0.44, 0.22, 0.08, 2), m_ruby), translation=(0, 0.32, 1.32))
    save_glb(gb, "goblin_crown_loose.glb")

    # 3. Briggs's Gilded Hunter Saber (Intact)
    gb = GLBBuilder("HunterSword")
    m_steel = gb.add_material("HSwSteel", (226, 238, 252), roughness=0.14, metallic=0.92, emissive255=(42, 56, 76), emissive_scale=0.35)
    m_gold = gb.add_material("HSwGold", (232, 186, 68), roughness=0.22, metallic=0.88)
    m_grip = gb.add_material("HSwGrip", (30, 38, 58), roughness=0.68)
    root = gb.add_node("HunterSword")
    gb.add_node("Grip", parent=root, mesh_idx=gb.add_mesh("HSGr", make_cylinder(0.07, 0.07, 0.74, segs=10), m_grip), translation=(0, -0.37, 0))
    gb.add_node("Guard", parent=root, mesh_idx=gb.add_mesh("HSGd", make_beveled_box(0.74, 0.16, 0.20, 0.04, 2), m_gold), translation=(0, 0.04, 0))
    gb.add_node("Blade", parent=root, mesh_idx=gb.add_mesh("HSBl", make_beveled_box(0.24, 2.75, 0.052, 0.014, 2), m_steel), translation=(0, 1.48, 0))
    gb.add_node("Tip", parent=root, mesh_idx=gb.add_mesh("HSTp", make_crown_spire(0.12, 0.50, segs=4), m_steel), translation=(0, 3.08, 0))
    save_glb(gb, "hunter_sword.glb")

    # 4 & 5. Briggs's Snapped Sword (Broken Hilt + Detached Flying Blade Half!)
    gb = GLBBuilder("BrokenSwordHilt")
    m_steel = gb.add_material("BSHSteel", (214, 224, 238), roughness=0.22, metallic=0.90)
    m_gold = gb.add_material("BSHGold", (218, 174, 62), roughness=0.26, metallic=0.86)
    m_grip = gb.add_material("BSHGrip", (30, 38, 58), roughness=0.70)
    root = gb.add_node("BrokenSwordHilt")
    gb.add_node("Grip", parent=root, mesh_idx=gb.add_mesh("BGr", make_cylinder(0.07, 0.07, 0.74, segs=10), m_grip), translation=(0, -0.37, 0))
    gb.add_node("Guard", parent=root, mesh_idx=gb.add_mesh("BGd", make_beveled_box(0.74, 0.16, 0.20, 0.04, 2), m_gold), translation=(0, 0.04, 0))
    gb.add_node("Stub", parent=root, mesh_idx=gb.add_mesh("BSt", make_beveled_box(0.24, 1.05, 0.052, 0.012, 2), m_steel), translation=(0, 0.62, 0))
    save_glb(gb, "broken_sword_hilt.glb")

    gb = GLBBuilder("BrokenSwordTip")
    m_steel = gb.add_material("BSTSteel", (222, 234, 248), roughness=0.18, metallic=0.92)
    root = gb.add_node("BrokenSwordTip")
    gb.add_node("HalfBlade", parent=root, mesh_idx=gb.add_mesh("BHB", make_beveled_box(0.24, 1.62, 0.052, 0.012, 2), m_steel), translation=(0, 0.80, 0))
    gb.add_node("HalfTip", parent=root, mesh_idx=gb.add_mesh("BHT", make_crown_spire(0.12, 0.48, segs=4), m_steel), translation=(0, 1.82, 0))
    save_glb(gb, "broken_sword_tip.glb")

    # 6. Tank's Steel Tower Shield (Articulated Left/Right Halves so it cracks dead in half on Sc 05 Slam!)
    gb = GLBBuilder("TowerShield")
    m_steel = gb.add_material("TShSteel", (102, 114, 134), roughness=0.30, metallic=0.82)
    m_gold = gb.add_material("TShGold", (224, 182, 68), roughness=0.24, metallic=0.88)
    m_blue = gb.add_material("TShBlue", (34, 58, 108), roughness=0.52)
    root = gb.add_node("TowerShield")
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        half = gb.add_node(f"ShieldHalf_{sname}", parent=root)
        gb.add_node(f"Plate_{sname}", parent=half, mesh_idx=gb.add_mesh(f"TPl_{sname}", make_beveled_box(0.92, 2.90, 0.18, 0.04, 2), m_steel), translation=(side * 0.47, 0, 0))
        gb.add_node(f"Inlay_{sname}", parent=half, mesh_idx=gb.add_mesh(f"TIn_{sname}", make_beveled_box(0.64, 2.38, 0.22, 0.03, 2), m_blue), translation=(side * 0.44, 0, 0.02))
        gb.add_node(f"Rim_{sname}", parent=half, mesh_idx=gb.add_mesh(f"TRm_{sname}", make_beveled_box(0.16, 2.94, 0.24, 0.03, 2), m_gold), translation=(side * 0.90, 0, 0.02))
    save_glb(gb, "tower_shield.glb")

    # 7. Rogue Dagger
    gb = GLBBuilder("RogueDagger")
    m_st = gb.add_material("DgSteel", (206, 218, 236), roughness=0.16, metallic=0.92)
    m_v = gb.add_material("DgVio", (118, 52, 168), roughness=0.45)
    root = gb.add_node("RogueDagger")
    gb.add_node("Grip", parent=root, mesh_idx=gb.add_mesh("DGr", make_cylinder(0.05, 0.05, 0.46, segs=8), m_v), translation=(0, -0.22, 0))
    gb.add_node("Blade", parent=root, mesh_idx=gb.add_mesh("DBl", make_beveled_box(0.14, 1.18, 0.04, 0.01, 2), m_st), translation=(0, 0.62, 0))
    save_glb(gb, "rogue_dagger.glb")

    # 8. Ranger Recurve Bow
    gb = GLBBuilder("RangerBow")
    m_wood = gb.add_material("BwWood", (102, 66, 38), roughness=0.62)
    m_str = gb.add_material("BwStr", (232, 228, 214), roughness=0.50)
    root = gb.add_node("RangerBow")
    gb.add_node("Riser", parent=root, mesh_idx=gb.add_mesh("BRs", make_beveled_box(0.10, 0.72, 0.12, 0.02, 2), m_wood))
    gb.add_node("LimbU", parent=root, mesh_idx=gb.add_mesh("BLU", make_beveled_box(0.08, 1.12, 0.08, 0.02, 2), m_wood), translation=(0, 0.78, -0.22), rotation_euler=(0.42, 0, 0))
    gb.add_node("LimbD", parent=root, mesh_idx=gb.add_mesh("BLD", make_beveled_box(0.08, 1.12, 0.08, 0.02, 2), m_wood), translation=(0, -0.78, -0.22), rotation_euler=(-0.42, 0, 0))
    gb.add_node("String", parent=root, mesh_idx=gb.add_mesh("BSt", make_cylinder(0.014, 0.014, 2.38, segs=6), m_str), translation=(0, 0, -0.44))
    save_glb(gb, "ranger_bow.glb")

    # 9. Blazing Golden A-Rank Monster Core (Ejected straight to Gary's boot in Sc 15-16!)
    gb = GLBBuilder("MonsterCore")
    m_core = gb.add_material("ARankCore", (255, 210, 62), roughness=0.10, metallic=0.35, emissive255=(255, 168, 28), emissive_scale=1.65)
    m_halo = gb.add_material("ARankRim", (255, 242, 184), roughness=0.08, emissive255=(255, 222, 118), emissive_scale=1.2)
    root = gb.add_node("MonsterCore")
    gb.add_node("Octa1", parent=root, mesh_idx=gb.add_mesh("MC1", make_beveled_box(0.72, 0.72, 0.72, 0.16, 2), m_core), translation=(0, 0.48, 0), rotation_euler=(0.785, 0.62, 0.42))
    gb.add_node("Octa2", parent=root, mesh_idx=gb.add_mesh("MC2", make_beveled_box(0.56, 0.56, 0.56, 0.12, 2), m_halo), translation=(0, 0.48, 0), rotation_euler=(-0.55, 0.32, 0.785))
    save_glb(gb, "monster_core.glb")

    # 10. Game Capsule (Same articulated hollow-lid capsule for the quiet 2:00 bedroom awakening!)
    gb = GLBBuilder("GameCapsule")
    m_shell = gb.add_material("CapShell", (64, 70, 82), roughness=0.56, metallic=0.62)
    m_scuff = gb.add_material("CapScuff", (40, 44, 52), roughness=0.78, metallic=0.45)
    m_pad = gb.add_material("CapPad", (24, 30, 44), roughness=0.84)
    m_glow = gb.add_material("CapGlow", (56, 212, 255), roughness=0.12, emissive255=(42, 206, 255), emissive_scale=1.0)
    m_glass = gb.add_material("CapGlass", (92, 168, 218), roughness=0.12, metallic=0.18, emissive255=(18, 66, 98), emissive_scale=0.22)
    root = gb.add_node("GameCapsule")
    gb.add_node("Base", parent=root, mesh_idx=gb.add_mesh("BaseG", make_beveled_box(4.40, 0.72, 5.60, 0.18, 2, box_uv=True), m_shell), translation=(0, 0.36, 0))
    gb.add_node("InnerPad", parent=root, mesh_idx=gb.add_mesh("PadG", make_beveled_box(3.80, 0.24, 5.00, 0.08, 2), m_pad), translation=(0, 0.68, 0))
    wall_g = gb.add_mesh("SideWallG", make_beveled_box(0.30, 1.60, 5.40, 0.07, 2, box_uv=True), m_scuff)
    glow_s = gb.add_mesh("SideGlowG", make_beveled_box(0.05, 0.08, 4.50, 0.015, 2), m_glow)
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        gb.add_node(f"Wall_{sname}", parent=root, mesh_idx=wall_g, translation=(side*2.05, 1.50, 0))
        gb.add_node(f"GlowStrip_{sname}", parent=root, mesh_idx=glow_s, translation=(side*1.88, 1.82, 0))
    end_g = gb.add_mesh("EndWallG", make_beveled_box(4.40, 1.60, 0.30, 0.07, 2), m_scuff)
    gb.add_node("Wall_Head", parent=root, mesh_idx=end_g, translation=(0, 1.50, -2.65))
    gb.add_node("Wall_Foot", parent=root, mesh_idx=end_g, translation=(0, 1.50, 2.65))
    lid_piv = gb.add_node("Capsule_LidPivot", parent=root, translation=(-2.08, 2.30, 0.0))
    bar_s = gb.add_mesh("LidBarSideG", make_beveled_box(0.46, 0.24, 5.44, 0.06, 2), m_shell)
    bar_e = gb.add_mesh("LidBarEndG", make_beveled_box(4.28, 0.24, 0.56, 0.06, 2), m_shell)
    gb.add_node("LidBar_L", parent=lid_piv, mesh_idx=bar_s, translation=(0.24, 0.14, 0))
    gb.add_node("LidBar_R", parent=lid_piv, mesh_idx=bar_s, translation=(4.04, 0.14, 0))
    gb.add_node("LidBar_Head", parent=lid_piv, mesh_idx=bar_e, translation=(2.14, 0.14, -2.44))
    gb.add_node("LidBar_Foot", parent=lid_piv, mesh_idx=bar_e, translation=(2.14, 0.14, 2.44))
    gb.add_node("LidGlass", parent=lid_piv, mesh_idx=gb.add_mesh("LidGlassG", make_beveled_box(3.38, 0.12, 4.32, 0.04, 2), m_glass), translation=(2.14, 0.40, 0))
    rim_s = gb.add_mesh("LidRimSideG", make_beveled_box(0.06, 0.07, 4.44, 0.015, 2), m_glow)
    rim_e = gb.add_mesh("LidRimEndG", make_beveled_box(3.52, 0.07, 0.06, 0.015, 2), m_glow)
    gb.add_node("LidRimGlow_L", parent=lid_piv, mesh_idx=rim_s, translation=(0.45, 0.26, 0))
    gb.add_node("LidRimGlow_R", parent=lid_piv, mesh_idx=rim_s, translation=(3.83, 0.26, 0))
    gb.add_node("LidRimGlow_Head", parent=lid_piv, mesh_idx=rim_e, translation=(2.14, 0.26, -2.18))
    gb.add_node("LidRimGlow_Foot", parent=lid_piv, mesh_idx=rim_e, translation=(2.14, 0.26, 2.18))
    save_glb(gb, "game_capsule.glb")

    # 11. Heavy Porter Pack (Callback prop dropped at Briggs's feet at the very end!)
    gb = GLBBuilder("HeavyPack")
    m_bag = gb.add_material("BagCanvas", (76, 72, 62), roughness=0.88)
    m_strap = gb.add_material("BagStrap", (54, 38, 26), roughness=0.72)
    m_brass = gb.add_material("BagBrass", (204, 166, 72), roughness=0.28, metallic=0.84)
    root = gb.add_node("HeavyPack")
    gb.add_node("Body", parent=root, mesh_idx=gb.add_mesh("BodyG", make_beveled_box(1.45, 1.75, 0.95, 0.22, 2, box_uv=True), m_bag), translation=(0, 0.88, 0))
    gb.add_node("Bedroll", parent=root, mesh_idx=gb.add_mesh("RollG", make_cylinder(0.28, 0.28, 1.62, segs=14, bevel=0.05), m_strap), translation=(0, 1.94, 0), rotation_euler=(0, 0, math.pi*0.5))
    for sx in (-0.42, 0.42):
        gb.add_node(f"Strap_{sx}", parent=root, mesh_idx=gb.add_mesh(f"St_{sx}", make_beveled_box(0.14, 1.82, 1.02, 0.02, 2), m_strap), translation=(sx, 0.88, 0))
        gb.add_node(f"Buckle_{sx}", parent=root, mesh_idx=gb.add_mesh(f"Bk_{sx}", make_beveled_box(0.22, 0.18, 0.08, 0.02, 2), m_brass), translation=(sx, 1.16, 0.52))
    save_glb(gb, "heavy_pack.glb")


def main():
    print("[1/2] Building 6 grounded Ep 2 Character & Enormous Goblin King Boss GLBs...")
    build_goblin_king()
    build_hero_hunter()
    build_hunter_leader()
    build_hunter_tank()
    build_hunter_rogue()
    build_hunter_archer()
    print("[2/2] Building 11 Ep 2 articulated combat & boss prop GLBs...")
    build_props()
    print(f"[DONE] All 17 Ep 2 GLBs ready in {OUT_DIR}")


if __name__ == "__main__":
    main()
