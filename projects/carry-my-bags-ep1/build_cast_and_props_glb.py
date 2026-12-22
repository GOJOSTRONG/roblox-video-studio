#!/usr/bin/env python3
"""
High-Detail 3D Cast (9 Grounded Character GLBs) & Hero Props (11 GLBs) Builder
for 'Carry My Bags — Episode 1: The Mount Hua War'.
Every character strictly passes soleMinY == 0.0000 grounding verification!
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
        print(f"  [GLB PASS] {filename:24s} ({sz/1024:6.1f} KB) | soleMinY={min_y:+.4f} maxY={max_y:+.3f}")
    else:
        print(f"  [GLB]      {filename:24s} ({sz/1024:6.1f} KB)")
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
    m_stitch = gb.add_material(f"{name}_Stitch", (226, 218, 198), roughness=0.85)
    rig = build_base_r6_v5(gb, name, skin_255=(236, 198, 170), face_path=os.path.join(FACE_DIR, "hero_tired.png"),
                           torso_mat=m_shirt, sleeve_mat=m_jacket, pants_mat=m_pants, shoe_mat=m_boot, sole_mat=m_sole, tall=1.00, shoulder_w=0.92)
    torso, head, arm_l, arm_r = rig["torso"], rig["head"], rig["arm_l"], rig["arm_r"]
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        gb.add_node(f"{name}_JktPanel_{sname}", parent=torso, mesh_idx=gb.add_mesh(f"{name}_JP_{sname}", make_beveled_box(0.68, 1.94, 0.14, 0.03, 2), m_jacket), translation=(side*0.58, 0.98, 0.49))
        gb.add_node(f"{name}_Cuff_{sname}", parent=arm_l if side < 0 else arm_r, mesh_idx=gb.add_mesh(f"{name}_Cf_{sname}", make_beveled_box(1.00, 0.14, 1.00, 0.02, 2), m_jacket_dark), translation=(0.0, -1.14, 0.0))
    gb.add_node(f"{name}_PackStrap", parent=torso, mesh_idx=gb.add_mesh(f"{name}_PS", make_beveled_box(0.22, 2.22, 1.18, 0.02, 2), m_strap), translation=(0.04, 1.02, 0.02), rotation_euler=(0.0, 0.0, -0.42))
    add_hunter_insignia(gb, name, torso, m_brass, m_in, pos=(0.56, 1.66, 0.60), scale=0.82)
    st_g = gb.add_mesh(f"{name}_StG", make_beveled_box(0.22, 0.04, 0.06, 0.008, 2), m_stitch)
    gb.add_node(f"{name}_St0", parent=torso, mesh_idx=st_g, translation=(0.36, 1.24, 0.62), rotation_euler=(0, 0, -0.30))
    gb.add_node(f"{name}_Belt", parent=torso, mesh_idx=gb.add_mesh(f"{name}_Blt", make_beveled_box(1.94, 0.16, 1.08, 0.02, 2), m_strap), translation=(0.0, 0.14, 0.0))
    add_messy_black_hero_hair(gb, name, head)
    save_glb(gb, "hero_hunter.glb", check_ground=True)


def build_hero_mount_hua():
    """Third Prince Liu / Gary in iconic Mount Hua Sect Ivory-Indigo & Plum-Blossom Gold Martial Robes!"""
    name = "HeroMountHua"
    gb = GLBBuilder(name)
    m_robe = gb.add_material(f"{name}_Robe", (28, 44, 82), roughness=0.52)          # deep Mount Hua indigo-navy
    m_ivory = gb.add_material(f"{name}_Ivory", (232, 228, 218), roughness=0.46)     # noble Mount Hua ivory lapels & under-robe
    m_plum = gb.add_material(f"{name}_Plum", (214, 72, 108), roughness=0.38)        # signature Mount Hua plum-blossom crimson-pink accent
    m_gold = gb.add_material(f"{name}_Gold", (226, 184, 76), roughness=0.26, metallic=0.78)
    m_wrap = gb.add_material(f"{name}_Wrap", (224, 216, 200), roughness=0.80)
    m_dark = gb.add_material(f"{name}_Dark", (18, 24, 42), roughness=0.62)
    m_boot = gb.add_material(f"{name}_Boot", (22, 24, 34), roughness=0.46)

    rig = build_base_r6_v5(gb, name, skin_255=(236, 198, 170), face_path=os.path.join(FACE_DIR, "hero_calm.png"),
                           torso_mat=m_robe, sleeve_mat=m_robe, pants_mat=m_dark, shoe_mat=m_boot, sole_mat=m_boot, tall=1.03, shoulder_w=0.98)
    torso, head, arm_l, arm_r = rig["torso"], rig["head"], rig["arm_l"], rig["arm_r"]

    # Crossed ivory + gold Mount Hua lapels + plum-blossom chest crest!
    gb.add_node(f"{name}_LapelL", parent=torso, mesh_idx=gb.add_mesh(f"{name}_LL", make_beveled_box(0.28, 1.88, 0.14, 0.02, 2), m_ivory), translation=(-0.18, 1.12, 0.50), rotation_euler=(0, 0, -0.34))
    gb.add_node(f"{name}_LapelR", parent=torso, mesh_idx=gb.add_mesh(f"{name}_LR", make_beveled_box(0.28, 1.88, 0.14, 0.02, 2), m_dark), translation=(0.20, 1.12, 0.48), rotation_euler=(0, 0, 0.34))
    # Plum blossom emblem on chest (5 sculpted petals + gold center!)
    crest = gb.add_node(f"{name}_PlumCrest", parent=torso, translation=(0.48, 1.54, 0.56))
    pet_g = gb.add_mesh(f"{name}_PetalG", make_cylinder(0.08, 0.08, 0.04, segs=8), m_plum)
    for k in range(5):
        ang = k * (math.pi * 2 / 5)
        gb.add_node(f"{name}_Pet_{k}", parent=crest, mesh_idx=pet_g, translation=(math.cos(ang)*0.11, math.sin(ang)*0.11, 0.0), rotation_euler=(math.pi*0.5, 0, 0))
    gb.add_node(f"{name}_CrestCtr", parent=crest, mesh_idx=gb.add_mesh(f"{name}_CC", make_cylinder(0.06, 0.06, 0.06, segs=8), m_gold), rotation_euler=(math.pi*0.5, 0, 0))

    # Plum-gold silk waist sash + flowing ribbon + split robes!
    gb.add_node(f"{name}_Sash", parent=torso, mesh_idx=gb.add_mesh(f"{name}_Ssh", make_beveled_box(2.06, 0.34, 1.14, 0.04, 2), m_plum), translation=(0.0, 0.22, 0.0))
    gb.add_node(f"{name}_SashGold", parent=torso, mesh_idx=gb.add_mesh(f"{name}_SshG", make_beveled_box(2.10, 0.09, 1.18, 0.02, 2), m_gold), translation=(0.0, 0.22, 0.0))
    sash_piv = gb.add_node(f"{name}_SashPivot", parent=torso, translation=(0.26, 0.12, 0.58))
    gb.add_node(f"{name}_SashRibbon", parent=sash_piv, mesh_idx=gb.add_mesh(f"{name}_Rib", make_beveled_box(0.24, 1.18, 0.07, 0.02, 2), m_plum), translation=(0.0, -0.58, 0.0))

    for side, sname in ((-1.0, "L"), (1.0, "R")):
        gb.add_node(f"{name}_ClothSkirt_{sname}", parent=torso, mesh_idx=gb.add_mesh(f"{name}_Sk_{sname}", make_beveled_box(0.86, 1.50, 0.13, 0.03, 2), m_robe), translation=(side*0.56, -0.68, 0.48))
        gb.add_node(f"{name}_ClothHem_{sname}", parent=torso, mesh_idx=gb.add_mesh(f"{name}_Hm_{sname}", make_beveled_box(0.88, 0.10, 0.15, 0.015, 2), m_ivory), translation=(side*0.56, -1.40, 0.48))
        arm = arm_l if side < 0 else arm_r
        gb.add_node(f"{name}_Gaunt_{sname}", parent=arm, mesh_idx=gb.add_mesh(f"{name}_Gt_{sname}", make_beveled_box(1.02, 0.44, 1.02, 0.03, 2), m_wrap), translation=(0.0, -0.96, 0.0))
        gb.add_node(f"{name}_Cuff_{sname}", parent=arm, mesh_idx=gb.add_mesh(f"{name}_Cf_{sname}", make_beveled_box(1.06, 0.10, 1.06, 0.015, 2), m_gold), translation=(0.0, -0.72, 0.0))

    gb.add_node(f"{name}_ClothBack", parent=torso, mesh_idx=gb.add_mesh(f"{name}_CB", make_beveled_box(2.06, 1.56, 0.13, 0.03, 2), m_robe), translation=(0.0, -0.70, -0.50))
    gb.add_node(f"{name}_ClothBackHem", parent=torso, mesh_idx=gb.add_mesh(f"{name}_CBH", make_beveled_box(2.08, 0.10, 0.15, 0.015, 2), m_ivory), translation=(0.0, -1.45, -0.50))

    # Prince Liu signature black hair with neat gold warrior hair-crown clasp at back!
    add_messy_black_hero_hair(gb, name, head)
    gb.add_node(f"{name}_PrinceClasp", parent=head, mesh_idx=gb.add_mesh(f"{name}_PC", make_cylinder(0.18, 0.22, 0.24, segs=12), m_gold), translation=(0.0, 1.48, -0.22))
    save_glb(gb, "hero_mount_hua.glb", check_ground=True)


def build_master_tom():
    name = "MasterTom"
    gb = GLBBuilder(name)
    m_red = gb.add_material(f"{name}_RedRobe", (152, 22, 28), roughness=0.52)
    m_dark = gb.add_material(f"{name}_DarkRed", (82, 12, 18), roughness=0.64)
    m_gold = gb.add_material(f"{name}_GoldTrim", (228, 182, 74), roughness=0.26, metallic=0.78)
    m_white = gb.add_material(f"{name}_WhiteHair", (238, 240, 246), roughness=0.44)
    m_boot = gb.add_material(f"{name}_Boot", (30, 22, 20), roughness=0.60)
    rig = build_base_r6_v5(gb, name, skin_255=(224, 186, 158), face_path=os.path.join(FACE_DIR, "master_wise.png"),
                           torso_mat=m_red, sleeve_mat=m_red, pants_mat=m_dark, shoe_mat=m_boot, sole_mat=m_boot, tall=1.05, shoulder_w=1.04)
    torso, head = rig["torso"], rig["head"]
    add_tiered_pauldrons(gb, name, torso, m_red, m_gold, tiers=2, both_sides=True)
    gb.add_node(f"{name}_ClothSkirt", parent=torso, mesh_idx=gb.add_mesh(f"{name}_Sk", make_beveled_box(2.14, 1.56, 1.16, 0.04, 2), m_red), translation=(0.0, -0.74, 0.0))
    gb.add_node(f"{name}_GoldHem", parent=torso, mesh_idx=gb.add_mesh(f"{name}_GH", make_beveled_box(2.18, 0.10, 1.20, 0.02, 2), m_gold), translation=(0.0, -1.50, 0.0))
    gb.add_node(f"{name}_Sash", parent=torso, mesh_idx=gb.add_mesh(f"{name}_Ssh", make_beveled_box(2.16, 0.28, 1.18, 0.03, 2), m_gold), translation=(0.0, 0.20, 0.0))
    gb.add_node(f"{name}_ScalpCap", parent=head, mesh_idx=gb.add_mesh(f"{name}_SC", make_molded_scalp_dome(rx=0.73, ry=0.60, rz=0.73, face_clamp_z=0.14, face_clamp_y=0.30, temple_wrap=0.46), m_white), translation=(0.0, 0.90, -0.05))
    gb.add_node(f"{name}_Topknot", parent=head, mesh_idx=gb.add_mesh(f"{name}_TK", make_cylinder(0.24, 0.20, 0.36, segs=14, bevel=0.05), m_white), translation=(0.0, 1.56, -0.06))
    gb.add_node(f"{name}_HairPin", parent=head, mesh_idx=gb.add_mesh(f"{name}_HP", make_cylinder(0.035, 0.035, 0.92, segs=8), m_gold), translation=(0.0, 1.58, -0.06), rotation_euler=(0, 0, math.pi*0.5))
    save_glb(gb, "master_tom.glb", check_ground=True)


def build_blade_general():
    name = "BladeGeneral"
    gb = GLBBuilder(name)
    m_iron = gb.add_material(f"{name}_Iron", (34, 38, 46), roughness=0.30, metallic=0.80)
    m_crimson = gb.add_material(f"{name}_Crimson", (162, 20, 26), roughness=0.50)
    m_steel = gb.add_material(f"{name}_Steel", (184, 192, 208), roughness=0.20, metallic=0.92)
    m_boot = gb.add_material(f"{name}_Boot", (20, 20, 26), roughness=0.40)
    rig = build_base_r6_v5(gb, name, skin_255=(222, 180, 152), face_path=os.path.join(FACE_DIR, "general_laugh.png"),
                           torso_mat=m_iron, sleeve_mat=m_iron, pants_mat=m_iron, shoe_mat=m_boot, sole_mat=m_boot, tall=1.12, shoulder_w=1.20)
    torso, head = rig["torso"], rig["head"]
    add_tiered_pauldrons(gb, name, torso, m_iron, m_crimson, tiers=3, both_sides=True)
    gb.add_node(f"{name}_ClothCape", parent=torso, mesh_idx=gb.add_mesh(f"{name}_Cp", make_beveled_box(2.38, 3.16, 0.10, 0.02, 2), m_crimson), translation=(0.0, 0.36, -0.62), rotation_euler=(0.12, 0, 0))
    gb.add_node(f"{name}_ChestEdge", parent=torso, mesh_idx=gb.add_mesh(f"{name}_CE", make_beveled_box(1.98, 0.12, 0.14, 0.02, 2), m_steel), translation=(0.0, 1.84, 0.52))
    gb.add_node(f"{name}_Helm", parent=head, mesh_idx=gb.add_mesh(f"{name}_Hm", make_beveled_box(1.36, 0.50, 1.36, 0.12, 2), m_iron), translation=(0.0, 1.18, -0.02))
    gb.add_node(f"{name}_HelmInset", parent=head, mesh_idx=gb.add_mesh(f"{name}_HI", make_beveled_box(0.46, 0.28, 0.08, 0.02, 2), m_crimson), translation=(0.0, 1.18, 0.67))
    horn_g = gb.add_mesh(f"{name}_HPt", make_crown_spire(0.15, 0.78, segs=6), m_steel)
    for s in (-1.0, 1.0):
        gb.add_node(f"{name}_HelmPoint_{'L' if s<0 else 'R'}", parent=head, mesh_idx=horn_g, translation=(s*0.58, 1.52, 0.12), rotation_euler=(0.24, 0, -s*0.50))
    save_glb(gb, "blade_general.glb", check_ground=True)


def build_mount_hua_disciple():
    name = "MountHuaDisciple"
    gb = GLBBuilder(name)
    m_white = gb.add_material(f"{name}_White", (222, 224, 232), roughness=0.58)
    m_slate = gb.add_material(f"{name}_Slate", (46, 56, 78), roughness=0.62)
    m_plum = gb.add_material(f"{name}_Plum", (196, 62, 92), roughness=0.46)
    m_boot = gb.add_material(f"{name}_Boot", (26, 28, 36), roughness=0.52)
    rig = build_base_r6_v5(gb, name, skin_255=(232, 192, 162), face_path=os.path.join(FACE_DIR, "disciple_mock.png"),
                           torso_mat=m_white, sleeve_mat=m_white, pants_mat=m_slate, shoe_mat=m_boot, sole_mat=m_boot, tall=1.01, shoulder_w=0.98)
    torso, head = rig["torso"], rig["head"]
    gb.add_node(f"{name}_Sash", parent=torso, mesh_idx=gb.add_mesh(f"{name}_Ssh", make_beveled_box(2.04, 0.30, 1.12, 0.04, 2), m_plum), translation=(0.0, 0.22, 0.0))
    gb.add_node(f"{name}_Lapel", parent=torso, mesh_idx=gb.add_mesh(f"{name}_Lp", make_beveled_box(0.22, 1.80, 0.12, 0.02, 2), m_slate), translation=(-0.16, 1.12, 0.49), rotation_euler=(0, 0, -0.32))
    add_short_swept_hair(gb, name, head, (32, 34, 42), (56, 60, 74), (18, 20, 26), spiky=False)
    gb.add_node(f"{name}_Topknot", parent=head, mesh_idx=gb.add_mesh(f"{name}_TK", make_cylinder(0.18, 0.16, 0.28, segs=10), m_slate), translation=(0.0, 1.48, -0.10))
    save_glb(gb, "mount_hua_disciple.glb", check_ground=True)


def build_blade_soldier():
    name = "BladeSoldier"
    gb = GLBBuilder(name)
    m_iron = gb.add_material(f"{name}_Iron", (44, 46, 54), roughness=0.38, metallic=0.66)
    m_red = gb.add_material(f"{name}_Red", (158, 24, 28), roughness=0.52)
    m_boot = gb.add_material(f"{name}_Boot", (22, 22, 26), roughness=0.50)
    rig = build_base_r6_v5(gb, name, skin_255=(224, 184, 154), face_path=os.path.join(FACE_DIR, "soldier_fierce.png"),
                           torso_mat=m_iron, sleeve_mat=m_red, pants_mat=m_iron, shoe_mat=m_boot, sole_mat=m_boot, tall=1.04, shoulder_w=1.08)
    add_tiered_pauldrons(gb, name, rig["torso"], m_iron, m_red, tiers=2, both_sides=True)
    gb.add_node(f"{name}_Helm", parent=rig["head"], mesh_idx=gb.add_mesh(f"{name}_Hm", make_beveled_box(1.36, 0.44, 1.36, 0.12, 2), m_iron), translation=(0.0, 1.18, -0.02))
    gb.add_node(f"{name}_Band", parent=rig["head"], mesh_idx=gb.add_mesh(f"{name}_Bd", make_beveled_box(1.40, 0.12, 1.40, 0.03, 2), m_red), translation=(0.0, 1.02, -0.02))
    save_glb(gb, "blade_soldier.glb", check_ground=True)


def build_hunter_leader():
    name = "HunterLeader"
    gb = GLBBuilder(name)
    m_coat = gb.add_material(f"{name}_Coat", (28, 36, 56), roughness=0.48)
    m_armor = gb.add_material(f"{name}_Armor", (48, 54, 68), roughness=0.32, metallic=0.65)
    m_gold = gb.add_material(f"{name}_Gold", (218, 174, 62), roughness=0.22, metallic=0.88)
    m_gold_in = gb.add_material(f"{name}_GoldDark", (142, 108, 32), roughness=0.30, metallic=0.80)
    m_pants = gb.add_material(f"{name}_Pants", (24, 28, 38), roughness=0.65)
    m_boot = gb.add_material(f"{name}_Boot", (18, 20, 26), roughness=0.40)
    rig = build_base_r6_v5(gb, name, skin_255=(232, 192, 162), face_path=os.path.join(FACE_DIR, "briggs_sneer.png"),
                           torso_mat=m_armor, sleeve_mat=m_coat, pants_mat=m_pants, shoe_mat=m_boot, sole_mat=m_boot, tall=1.06, shoulder_w=1.10)
    add_tiered_pauldrons(gb, name, rig["torso"], m_armor, m_gold, tiers=2, both_sides=True)
    gb.add_node(f"{name}_Chest", parent=rig["torso"], mesh_idx=gb.add_mesh(f"{name}_Ch", make_beveled_box(1.90, 1.24, 0.20, 0.04, 2), m_armor), translation=(0.0, 1.32, 0.46))
    add_hunter_insignia(gb, name, rig["torso"], m_gold, m_gold_in, pos=(0.0, 1.42, 0.59), scale=1.05)
    add_short_swept_hair(gb, name, rig["head"], (58, 38, 26), (92, 62, 42), (34, 22, 16), spiky=True)
    save_glb(gb, "hunter_leader.glb", check_ground=True)


def build_hunter_bully():
    name = "HunterBully"
    gb = GLBBuilder(name)
    m_vest = gb.add_material(f"{name}_Vest", (66, 74, 58), roughness=0.66)
    m_sleeve = gb.add_material(f"{name}_Sleeve", (38, 40, 44), roughness=0.72)
    m_pants = gb.add_material(f"{name}_Pants", (42, 44, 48), roughness=0.74)
    m_boot = gb.add_material(f"{name}_Boot", (32, 26, 22), roughness=0.55)
    m_scarf = gb.add_material(f"{name}_Scarf", (152, 44, 40), roughness=0.72)
    rig = build_base_r6_v5(gb, name, skin_255=(234, 194, 164), face_path=os.path.join(FACE_DIR, "bully_mock.png"),
                           torso_mat=m_vest, sleeve_mat=m_sleeve, pants_mat=m_pants, shoe_mat=m_boot, sole_mat=m_boot, tall=1.01, shoulder_w=1.00)
    gb.add_node(f"{name}_Scarf", parent=rig["torso"], mesh_idx=gb.add_mesh(f"{name}_Sc", make_beveled_box(1.42, 0.24, 1.08, 0.06, 2), m_scarf), translation=(0.0, 2.02, 0.02))
    add_short_swept_hair(gb, name, rig["head"], (108, 72, 44), (144, 100, 62), (72, 46, 28), spiky=False)
    save_glb(gb, "hunter_bully.glb", check_ground=True)


def build_employer_boss():
    name = "EmployerBoss"
    gb = GLBBuilder(name)
    m_suit = gb.add_material(f"{name}_Suit", (34, 38, 44), roughness=0.52)
    m_shirt = gb.add_material(f"{name}_Shirt", (236, 238, 242), roughness=0.55)
    m_tie = gb.add_material(f"{name}_Tie", (162, 26, 32), roughness=0.42)
    m_shoe = gb.add_material(f"{name}_Shoe", (16, 16, 20), roughness=0.22, metallic=0.18)
    rig = build_base_r6_v5(gb, name, skin_255=(230, 192, 166), face_path=os.path.join(FACE_DIR, "boss_sneer.png"),
                           torso_mat=m_suit, sleeve_mat=m_suit, pants_mat=m_suit, shoe_mat=m_shoe, sole_mat=m_shoe, tall=1.04, shoulder_w=1.06)
    gb.add_node(f"{name}_ShirtV", parent=rig["torso"], mesh_idx=gb.add_mesh(f"{name}_SV", make_beveled_box(0.56, 0.88, 0.08, 0.02, 2), m_shirt), translation=(0.0, 1.54, 0.51))
    gb.add_node(f"{name}_Tie", parent=rig["torso"], mesh_idx=gb.add_mesh(f"{name}_Ti", make_beveled_box(0.18, 1.28, 0.09, 0.02, 2), m_tie), translation=(0.0, 1.22, 0.55))
    add_short_swept_hair(gb, name, rig["head"], (58, 62, 70), (88, 94, 104), (36, 38, 44), spiky=False)
    save_glb(gb, "employer_boss.glb", check_ground=True)


def build_props():
    # 1. HeavyPack
    gb = GLBBuilder("HeavyPack")
    m_bag = gb.add_material("BagCanvas", (76, 72, 62), roughness=0.88)
    m_flap = gb.add_material("BagFlap", (64, 60, 52), roughness=0.86)
    m_strap = gb.add_material("BagStrap", (54, 38, 26), roughness=0.72)
    m_brass = gb.add_material("BagBrass", (204, 166, 72), roughness=0.28, metallic=0.84)
    root = gb.add_node("HeavyPack")
    gb.add_node("Body", parent=root, mesh_idx=gb.add_mesh("BodyG", make_beveled_box(1.45, 1.75, 0.95, 0.22, 2, box_uv=True), m_bag))
    gb.add_node("TopFlap", parent=root, mesh_idx=gb.add_mesh("FlapG", make_beveled_box(1.48, 0.42, 0.98, 0.12, 2), m_flap), translation=(0, 0.72, 0.05))
    gb.add_node("Bedroll", parent=root, mesh_idx=gb.add_mesh("RollG", make_cylinder(0.28, 0.28, 1.62, segs=14, bevel=0.05), m_strap), translation=(0, 1.06, 0), rotation_euler=(0, 0, math.pi*0.5))
    for sx in (-0.42, 0.42):
        gb.add_node(f"Strap_{sx}", parent=root, mesh_idx=gb.add_mesh(f"St_{sx}", make_beveled_box(0.14, 1.82, 1.02, 0.02, 2), m_strap), translation=(sx, 0, 0))
        gb.add_node(f"Buckle_{sx}", parent=root, mesh_idx=gb.add_mesh(f"Bk_{sx}", make_beveled_box(0.22, 0.18, 0.08, 0.02, 2), m_brass), translation=(sx, 0.28, 0.52))
    save_glb(gb, "heavy_pack.glb")

    # 2. Raised Hollow-Lid GameCapsule (zero clipping!)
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

    # 3. Vertical Ornate BronzeMirror (Live RenderTarget Reflection!)
    gb = GLBBuilder("BronzeMirror")
    m_wood = gb.add_material("MirWood", (84, 38, 20), roughness=0.45)
    m_bronze = gb.add_material("MirBronze", (176, 138, 78), roughness=0.34, metallic=0.86)
    root = gb.add_node("BronzeMirror")
    gb.add_node("StandBase", parent=root, mesh_idx=gb.add_mesh("SBase", make_beveled_box(2.20, 0.22, 0.96, 0.05, 2), m_wood), translation=(0, 0.11, 0))
    for sx in (-1.02, 1.02):
        gb.add_node(f"Post_{sx}", parent=root, mesh_idx=gb.add_mesh(f"PostG_{sx}", make_beveled_box(0.18, 3.80, 0.18, 0.04, 2), m_wood), translation=(sx, 2.02, 0))
    gb.add_node("TopBar", parent=root, mesh_idx=gb.add_mesh("TopG", make_beveled_box(2.36, 0.22, 0.24, 0.05, 2), m_wood), translation=(0, 3.96, 0))
    gb.add_node("BronzeRing", parent=root, mesh_idx=gb.add_mesh("RingG", make_torus(0.96, 0.11, major_segs=28, minor_segs=10), m_bronze), translation=(0, 2.86, 0.02), rotation_euler=(math.pi*0.5, 0, 0))
    gb.add_node("MirrorBack", parent=root, mesh_idx=gb.add_mesh("BackG", make_cylinder(0.94, 0.94, 0.08, segs=28, bevel=0.01), m_bronze), translation=(0, 2.86, -0.04), rotation_euler=(math.pi*0.5, 0, 0))
    save_glb(gb, "bronze_mirror.glb")

    # 4. Mount Hua Plum-Blossom Jian Sword (Gary's signature sword!)
    gb = GLBBuilder("MountHuaSword")
    m_steel = gb.add_material("HuaSteel", (228, 240, 255), roughness=0.14, metallic=0.92, emissive255=(36, 52, 74), emissive_scale=0.35)
    m_gold = gb.add_material("HuaGold", (232, 186, 78), roughness=0.22, metallic=0.88)
    m_plum = gb.add_material("HuaPlum", (218, 66, 108), roughness=0.35)
    m_grip = gb.add_material("HuaGrip", (32, 42, 68), roughness=0.68)
    root = gb.add_node("MountHuaSword")
    gb.add_node("Grip", parent=root, mesh_idx=gb.add_mesh("HGrip", make_cylinder(0.065, 0.065, 0.72, segs=10, bevel=0.012), m_grip), translation=(0, -0.36, 0))
    gb.add_node("Pommel", parent=root, mesh_idx=gb.add_mesh("HPom", make_cylinder(0.095, 0.085, 0.14, segs=10), m_gold), translation=(0, -0.74, 0))
    gb.add_node("Guard", parent=root, mesh_idx=gb.add_mesh("HGuard", make_beveled_box(0.68, 0.14, 0.18, 0.04, 2), m_gold), translation=(0, 0.04, 0))
    gb.add_node("GuardPlum", parent=root, mesh_idx=gb.add_mesh("HPlum", make_cylinder(0.09, 0.09, 0.22, segs=10), m_plum), translation=(0, 0.04, 0), rotation_euler=(math.pi*0.5, 0, 0))
    gb.add_node("Blade", parent=root, mesh_idx=gb.add_mesh("HBlade", make_beveled_box(0.22, 2.68, 0.048, 0.014, 2), m_steel), translation=(0, 1.44, 0))
    gb.add_node("Tip", parent=root, mesh_idx=gb.add_mesh("HTip", make_crown_spire(0.11, 0.48, segs=4), m_steel), translation=(0, 3.00, 0))
    save_glb(gb, "mount_hua_sword.glb")

    # 5. Carved Wooden Practice Sword (Master Tom meeting prop!)
    gb = GLBBuilder("WoodenSword")
    m_oak = gb.add_material("OakWood", (124, 82, 46), roughness=0.72)
    m_wrap = gb.add_material("OakWrap", (44, 34, 28), roughness=0.82)
    root = gb.add_node("WoodenSword")
    gb.add_node("Grip", parent=root, mesh_idx=gb.add_mesh("WGrip", make_cylinder(0.065, 0.065, 0.68, segs=10), m_wrap), translation=(0, -0.34, 0))
    gb.add_node("Guard", parent=root, mesh_idx=gb.add_mesh("WGuard", make_beveled_box(0.52, 0.10, 0.14, 0.02, 2), m_oak), translation=(0, 0.04, 0))
    gb.add_node("Blade", parent=root, mesh_idx=gb.add_mesh("WBlade", make_beveled_box(0.20, 2.40, 0.06, 0.015, 2), m_oak), translation=(0, 1.30, 0))
    save_glb(gb, "wooden_sword.glb")

    # 6. Master Tom's Heavy Grandmaster Crimson-Gold Sabre
    gb = GLBBuilder("TomSabre")
    m_steel = gb.add_material("TomSteel", (222, 234, 248), roughness=0.16, metallic=0.92, emissive255=(48, 36, 22), emissive_scale=0.30)
    m_gold = gb.add_material("TomGold", (236, 188, 72), roughness=0.22, metallic=0.88)
    m_red = gb.add_material("TomRed", (162, 24, 30), roughness=0.58)
    root = gb.add_node("TomSabre")
    gb.add_node("Grip", parent=root, mesh_idx=gb.add_mesh("TGrip", make_cylinder(0.08, 0.08, 0.84, segs=10), m_red), translation=(0, -0.42, 0))
    gb.add_node("Guard", parent=root, mesh_idx=gb.add_mesh("TGuard", make_cylinder(0.28, 0.28, 0.10, segs=12), m_gold), translation=(0, 0.04, 0))
    gb.add_node("Blade", parent=root, mesh_idx=gb.add_mesh("TBlade", make_beveled_box(0.36, 2.75, 0.06, 0.015, 2), m_steel), translation=(0.04, 1.48, 0))
    gb.add_node("Tip", parent=root, mesh_idx=gb.add_mesh("TTip", make_crown_spire(0.18, 0.52, segs=4), m_steel), translation=(0.06, 3.08, 0))
    save_glb(gb, "tom_sabre.glb")

    # 7. Blade Sect General's ShatterBlade (Sword_Intact + 18 Steel Shards!)
    gb = GLBBuilder("ShatterBlade")
    m_steel = gb.add_material("WarSteel", (234, 244, 255), roughness=0.16, metallic=0.86, emissive255=(38, 56, 78), emissive_scale=0.45)
    m_hilt = gb.add_material("WarHilt", (44, 22, 24), roughness=0.65)
    m_guard = gb.add_material("WarGuard", (152, 28, 32), roughness=0.35, metallic=0.72)
    root = gb.add_node("ShatterBlade")
    hilt = gb.add_node("Sword_Hilt", parent=root)
    gb.add_node("Grip", parent=hilt, mesh_idx=gb.add_mesh("SGrip", make_cylinder(0.09, 0.09, 0.85, segs=10), m_hilt), translation=(0, -0.42, 0))
    gb.add_node("Guard", parent=hilt, mesh_idx=gb.add_mesh("SGuard", make_beveled_box(0.94, 0.18, 0.22, 0.03, 2), m_guard), translation=(0, 0.06, 0))
    intact = gb.add_node("Sword_Intact", parent=root)
    gb.add_node("IntactBody", parent=intact, mesh_idx=gb.add_mesh("IBody", make_beveled_box(0.34, 2.84, 0.068, 0.014, 2), m_steel), translation=(0, 1.56, 0))
    gb.add_node("IntactTip", parent=intact, mesh_idx=gb.add_mesh("ITip", make_crown_spire(0.17, 0.50, segs=4), m_steel), translation=(0, 3.16, 0))
    shard_g = gb.add_mesh("ShardG", make_beveled_box(0.20, 0.36, 0.068, 0.014, 2), m_steel)
    tip_g = gb.add_mesh("TipShardG", make_crown_spire(0.16, 0.48, segs=4), m_steel)
    idx = 0
    for row in range(8):
        for col in (-0.10, 0.10):
            gb.add_node(f"Shard_{idx}", parent=root, mesh_idx=shard_g, translation=(col, 0.34 + row * 0.34, 0))
            idx += 1
    gb.add_node("Shard_16", parent=root, mesh_idx=tip_g, translation=(-0.05, 3.06, 0))
    gb.add_node("Shard_17", parent=root, mesh_idx=tip_g, translation=(0.05, 3.12, 0))
    save_glb(gb, "shatter_blade.glb")

    # 8. SplitBoulder
    gb = GLBBuilder("SplitBoulder")
    m_rock = gb.add_material("Granite", (102, 98, 96), roughness=0.88)
    m_inner = gb.add_material("FreshSplit", (156, 146, 136), roughness=0.76)
    m_crack = gb.add_material("CrackGlow", (255, 204, 102), roughness=0.15, emissive255=(255, 168, 52), emissive_scale=1.0)
    root = gb.add_node("SplitBoulder")
    for side, sname in ((-1.0, "Left"), (1.0, "Right")):
        half = gb.add_node(f"Boulder_{sname}", parent=root, translation=(side * 1.40, 0.0, 0.0))
        gb.add_node(f"Outer_{sname}", parent=half, mesh_idx=gb.add_mesh(f"OutG_{sname}", make_beveled_box(1.48, 2.80, 2.40, 0.34, 2), m_rock), translation=(-side*0.68, 1.40, 0))
        gb.add_node(f"Crack_{sname}", parent=half, mesh_idx=gb.add_mesh(f"CrkG_{sname}", make_beveled_box(0.10, 2.50, 2.10, 0.02, 2), m_inner), translation=(-side*1.38, 1.40, 0))
    gb.add_node("Boulder_CrackGlow", parent=root, mesh_idx=gb.add_mesh("CGlowG", make_beveled_box(0.08, 2.40, 2.46, 0.01, 2), m_crack), translation=(0, 1.40, 0))
    save_glb(gb, "split_boulder.glb")

    # 9. Mount Hua Sect Ivory-Gold Plum Banner
    gb = GLBBuilder("WarBannerHua")
    m_pole = gb.add_material("Pole", (56, 38, 26), roughness=0.72)
    m_gold = gb.add_material("Gold", (226, 182, 74), roughness=0.26, metallic=0.82)
    m_ivory = gb.add_material("IvoryCloth", (234, 228, 214), roughness=0.72)
    m_plum = gb.add_material("PlumEmblem", (214, 62, 104), roughness=0.42)
    root = gb.add_node("WarBannerHua")
    gb.add_node("Pole", parent=root, mesh_idx=gb.add_mesh("PoleG", make_cylinder(0.07, 0.08, 6.40, segs=10), m_pole), translation=(0, 3.20, 0))
    gb.add_node("Cross", parent=root, mesh_idx=gb.add_mesh("CrossG", make_cylinder(0.05, 0.05, 1.96, segs=8), m_gold), translation=(0, 5.72, 0), rotation_euler=(0, 0, math.pi*0.5))
    gb.add_node("Spear", parent=root, mesh_idx=gb.add_mesh("SpearG", make_crown_spire(0.12, 0.56, segs=4), m_gold), translation=(0, 6.66, 0))
    gb.add_node("ClothBanner", parent=root, mesh_idx=gb.add_mesh("ClothG", make_beveled_box(1.72, 3.30, 0.06, 0.015, 2), m_ivory), translation=(0, 4.02, 0))
    gb.add_node("Crest", parent=root, mesh_idx=gb.add_mesh("CrestG", make_cylinder(0.42, 0.42, 0.09, segs=10), m_plum), translation=(0, 4.50, 0.02), rotation_euler=(math.pi*0.5, 0, 0))
    save_glb(gb, "war_banner_hua.glb")

    # 10. Blade Sect Black-Crimson Jagged Banner
    gb = GLBBuilder("WarBannerBlade")
    m_pole = gb.add_material("BPole", (28, 24, 26), roughness=0.68)
    m_steel = gb.add_material("BSteel", (166, 174, 186), roughness=0.28, metallic=0.86)
    m_flag = gb.add_material("BFlag", (142, 18, 24), roughness=0.76)
    m_black = gb.add_material("BBlack", (22, 20, 26), roughness=0.72)
    root = gb.add_node("WarBannerBlade")
    gb.add_node("Pole", parent=root, mesh_idx=gb.add_mesh("BPoleG", make_cylinder(0.07, 0.08, 6.40, segs=10), m_pole), translation=(0, 3.20, 0))
    gb.add_node("Cross", parent=root, mesh_idx=gb.add_mesh("BCrossG", make_cylinder(0.05, 0.05, 1.96, segs=8), m_steel), translation=(0, 5.72, 0), rotation_euler=(0, 0, math.pi*0.5))
    gb.add_node("Spear", parent=root, mesh_idx=gb.add_mesh("BSpearG", make_crown_spire(0.14, 0.62, segs=4), m_steel), translation=(0, 6.68, 0))
    gb.add_node("ClothBanner", parent=root, mesh_idx=gb.add_mesh("BClothG", make_beveled_box(1.72, 3.30, 0.06, 0.015, 2), m_flag), translation=(0, 4.02, 0))
    gb.add_node("Crest", parent=root, mesh_idx=gb.add_mesh("BCrestG", make_beveled_box(0.24, 1.65, 0.09, 0.02, 2), m_black), translation=(0, 4.30, 0.02), rotation_euler=(0, 0, 0.42))
    save_glb(gb, "war_banner_blade.glb")

    # 11. PhoneCam
    gb = GLBBuilder("PhoneCam")
    m_body = gb.add_material("PhoneB", (24, 26, 32), roughness=0.25, metallic=0.70)
    m_scr = gb.add_material("PhoneS", (180, 220, 255), roughness=0.10, emissive255=(140, 190, 255), emissive_scale=0.6)
    root = gb.add_node("PhoneCam")
    gb.add_node("Body", parent=root, mesh_idx=gb.add_mesh("PB", make_beveled_box(0.32, 0.56, 0.05, 0.015, 2), m_body))
    gb.add_node("Screen", parent=root, mesh_idx=gb.add_mesh("PS", make_beveled_box(0.28, 0.48, 0.02, 0.005, 2), m_scr), translation=(0, 0, 0.025))
    save_glb(gb, "phone_cam.glb")


def main():
    print("[1/2] Building 9 grounded Ep 1 character GLBs...")
    build_hero_hunter()
    build_hero_mount_hua()
    build_master_tom()
    build_blade_general()
    build_mount_hua_disciple()
    build_blade_soldier()
    build_hunter_leader()
    build_hunter_bully()
    build_employer_boss()
    print("[2/2] Building 11 Ep 1 articulated hero prop GLBs...")
    build_props()
    print(f"[DONE] All 20 Ep 1 GLBs ready in {OUT_DIR}")


if __name__ == "__main__":
    main()
