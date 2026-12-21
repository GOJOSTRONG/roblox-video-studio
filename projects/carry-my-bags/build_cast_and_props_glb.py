#!/usr/bin/env python3
"""
Elseworld-Grade 3D Character Cast (9 GLBs) & Hero Props (10 GLBs) Builder
for 'Carry My Bags (Part 1)'.

Reuses the proven zero-gap beveled R6 + temple-wrapped merged-hair GLB kernel
(soleMinY == 0.0000 verified on every character!) to build bespoke characters
and articulated props for all 14 scenes.
"""
import math
import os
import sys

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
SCRIPTS_DIR = os.path.join(REPO_ROOT, "scripts")
sys.path.insert(0, SCRIPTS_DIR)

from build_v4_characters_glb import (
    GLBBuilder,
    MeshData,
    make_beveled_box,
    make_cylinder,
    make_torus,
    make_molded_scalp_dome,
    make_diamond_hair_lock,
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
        import json, struct
        raw = open(out_path, "rb").read()
        jlen = struct.unpack_from("<I", raw, 12)[0]
        gltf = json.loads(raw[20:20 + jlen])
        blen = struct.unpack_from("<I", raw, 20 + jlen)[0]
        bstart = 28 + jlen
        blob = raw[bstart:bstart + blen]
        nodes = gltf["nodes"]
        meshes = gltf["meshes"]
        accs = gltf["accessors"]
        bvs = gltf["bufferViews"]
        parent_of = {}
        for i, n in enumerate(nodes):
            for c in n.get("children", []):
                parent_of[c] = i
        def world_y(ni):
            y, s = 0.0, 1.0
            chain = []
            cur = ni
            while cur is not None:
                chain.append(cur)
                cur = parent_of.get(cur)
            for idx in reversed(chain):
                t = nodes[idx].get("translation", [0, 0, 0])
                sc = nodes[idx].get("scale", [1, 1, 1])
                y = y + t[1] * s
                s = s * sc[1]
            return y, s
        min_y = 1e9
        for ni, n in enumerate(nodes):
            if "mesh" not in n:
                continue
            wy, ws = world_y(ni)
            for prim in meshes[n["mesh"]]["primitives"]:
                ai = prim["attributes"]["POSITION"]
                acc = accs[ai]
                if "min" in acc:
                    min_y = min(min_y, wy + acc["min"][1] * ws)
        assert abs(min_y) < 0.03, f"{filename} soleMinY={min_y:+.4f} not grounded!"
        print(f"  [GLB PASS] {filename:24s} ({sz/1024:6.1f} KB) | soleMinY={min_y:+.4f}")
    else:
        print(f"  [GLB]      {filename:24s} ({sz/1024:6.1f} KB)")
    return out_path


def add_messy_black_hero_hair(gb, name, head):
    """Consistent messy jet-black anime hair for Hero across both Hunter & Martial outfits."""
    m_main = gb.add_material(f"{name}_HairMain", (20, 22, 28), roughness=0.42)
    m_hi = gb.add_material(f"{name}_HairHi", (40, 46, 58), roughness=0.35)
    m_sh = gb.add_material(f"{name}_HairSh", (12, 13, 18), roughness=0.50)

    hair = gb.add_node(f"{name}_Hair", parent=head)
    cap_geo = gb.add_mesh(
        f"{name}_ScalpCapGeo",
        make_molded_scalp_dome(rx=0.73, ry=0.62, rz=0.73, face_clamp_z=0.14, face_clamp_y=0.28, temple_wrap=0.47),
        m_sh,
    )
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=cap_geo, translation=(0.0, 0.90, -0.06))

    # Messy jagged bangs hanging slightly past tired sharp eyes
    bangs = [
        ("Bang_L3", [(-0.36, 1.32, 0.16, 1.38), (-0.58, 1.08, 0.44, 1.24), (-0.64, 0.76, 0.60, 0.80), (-0.60, 0.44, 0.62, 0.10)], m_sh, 0.24),
        ("Bang_L2", [(-0.22, 1.38, 0.14, 1.46), (-0.38, 1.16, 0.52, 1.28), (-0.42, 0.88, 0.69, 0.82), (-0.34, 0.66, 0.70, 0.09)], m_main, 0.12),
        ("Bang_L1", [(-0.08, 1.41, 0.14, 1.48), (-0.18, 1.20, 0.55, 1.28), (-0.22, 0.92, 0.71, 0.78), (-0.10, 0.64, 0.71, 0.09)], m_hi, 0.04),
        ("Bang_C0", [(0.02, 1.42, 0.14, 1.50), (0.06, 1.22, 0.56, 1.30), (0.04, 0.90, 0.72, 0.82), (-0.04, 0.68, 0.71, 0.08)], m_hi, 0.0),
        ("Bang_R1", [(0.14, 1.39, 0.14, 1.44), (0.28, 1.18, 0.54, 1.26), (0.30, 0.88, 0.69, 0.76), (0.20, 0.66, 0.69, 0.09)], m_main, -0.10),
        ("Bang_R2", [(0.28, 1.36, 0.15, 1.44), (0.46, 1.14, 0.52, 1.28), (0.50, 0.86, 0.67, 0.80), (0.42, 0.62, 0.68, 0.10)], m_main, -0.16),
        ("Bang_R3", [(0.38, 1.32, 0.16, 1.36), (0.58, 1.08, 0.44, 1.22), (0.65, 0.78, 0.60, 0.80), (0.62, 0.46, 0.62, 0.10)], m_sh, -0.24),
    ]
    for ln, pts, mat, tw in bangs:
        add_lock(gb, f"{name}_{ln}", pts, mat, hair, twist_rad=tw, width_scale=1.08)

    # Tousled crown strands
    spikes = [
        ("Mess_L", [(-0.14, 1.32, 0.02, 1.30), (-0.38, 1.48, 0.04, 1.02), (-0.58, 1.44, 0.00, 0.52), (-0.70, 1.34, -0.02, 0.08)], m_hi),
        ("Mess_R", [(0.16, 1.32, 0.00, 1.30), (0.40, 1.50, 0.02, 1.04), (0.62, 1.45, -0.02, 0.54), (0.74, 1.34, -0.05, 0.08)], m_hi),
        ("Mess_Top", [(0.00, 1.36, -0.04, 0.96), (0.08, 1.56, 0.02, 0.76), (0.28, 1.60, 0.06, 0.44), (0.42, 1.46, 0.08, 0.08)], m_main),
    ]
    for ln, pts, mat in spikes:
        add_lock(gb, f"{name}_{ln}", pts, mat, hair, width_scale=1.06)

    for side, sname in ((-1.0, "L"), (1.0, "R")):
        sl = [
            (f"SideUp_{sname}", [(side * 0.38, 1.24, -0.02, 1.40), (side * 0.66, 1.08, 0.02, 1.22), (side * 0.76, 0.86, -0.06, 0.72), (side * 0.80, 0.68, -0.10, 0.10)], m_hi),
            (f"SideMid_{sname}", [(side * 0.42, 1.12, -0.16, 1.44), (side * 0.68, 0.84, -0.20, 1.28), (side * 0.74, 0.52, -0.26, 0.78), (side * 0.72, 0.32, -0.28, 0.10)], m_main),
            (f"SideBurn_{sname}", [(side * 0.44, 1.14, 0.14, 1.32), (side * 0.64, 0.82, 0.28, 1.16), (side * 0.66, 0.50, 0.30, 0.70), (side * 0.60, 0.30, 0.28, 0.09)], m_sh),
        ]
        for ln, pts, mat in sl:
            add_lock(gb, f"{name}_{ln}", pts, mat, hair, twist_rad=side * 0.20, width_scale=1.08)

    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz = u * 0.60, -0.64 + abs(u) * 0.12
        mat = m_main if i % 2 == 0 else m_sh
        pts = [
            (bx * 0.52, 1.24 - abs(u) * 0.10, -0.18, 1.38),
            (bx * 0.92, 0.92 - abs(u) * 0.08, bz + 0.06, 1.32),
            (bx * 1.04, 0.48 - abs(u) * 0.05, bz - 0.02, 0.92),
            (bx * 1.08, 0.14 + abs(u) * 0.10, bz - 0.08, 0.12),
        ]
        add_lock(gb, f"{name}_Back_{i}", pts, mat, hair, width_scale=1.18)


def add_short_swept_hair(gb, name, head, c_main, c_hi, c_sh, spiky=False):
    m_main = gb.add_material(f"{name}_HairMain", c_main, roughness=0.42)
    m_hi = gb.add_material(f"{name}_HairHi", c_hi, roughness=0.36)
    m_sh = gb.add_material(f"{name}_HairSh", c_sh, roughness=0.48)
    hair = gb.add_node(f"{name}_Hair", parent=head)
    cap_geo = gb.add_mesh(
        f"{name}_ScalpCapGeo",
        make_molded_scalp_dome(rx=0.72, ry=0.60, rz=0.72, face_clamp_z=0.14, face_clamp_y=0.30, temple_wrap=0.44),
        m_sh,
    )
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=cap_geo, translation=(0.0, 0.90, -0.05))
    for i, x0 in enumerate((-0.42, -0.22, 0.0, 0.22, 0.42)):
        top_y = 1.46 if spiky else 1.38
        tip_y = 0.82 if not spiky else 0.74
        pts = [
            (x0 * 0.7, top_y, 0.12, 1.35),
            (x0 * 1.05, 1.18, 0.48, 1.18),
            (x0 * 1.10, tip_y + 0.18, 0.66, 0.72),
            (x0 * 0.98, tip_y, 0.67, 0.10),
        ]
        add_lock(gb, f"{name}_Front_{i}", pts, m_hi if i == 2 else m_main, hair, width_scale=1.12)
    for i in range(7):
        u = (i / 6.0) * 2.0 - 1.0
        bx, bz = u * 0.58, -0.62 + abs(u) * 0.12
        pts = [
            (bx * 0.55, 1.22, -0.18, 1.32),
            (bx * 0.94, 0.88, bz + 0.05, 1.22),
            (bx * 1.02, 0.48, bz - 0.02, 0.78),
            (bx * 1.00, 0.26, bz - 0.04, 0.12),
        ]
        add_lock(gb, f"{name}_Back_{i}", pts, m_main if i % 2 == 0 else m_sh, hair, width_scale=1.18)


# ==============================================================================
# 9 CHARACTER MODELS
# ==============================================================================
def build_hero_hunter():
    name = "HeroHunter"
    gb = GLBBuilder(name)
    m_shirt = gb.add_material(f"{name}_Shirt", (38, 42, 48), roughness=0.78)
    m_jacket = gb.add_material(f"{name}_Jacket", (86, 92, 98), roughness=0.82)
    m_jacket_dark = gb.add_material(f"{name}_JacketTear", (54, 58, 64), roughness=0.88)
    m_pants = gb.add_material(f"{name}_Pants", (34, 38, 46), roughness=0.80)
    m_boot = gb.add_material(f"{name}_Boot", (44, 36, 32), roughness=0.68)
    m_sole = gb.add_material(f"{name}_Sole", (22, 20, 20), roughness=0.85)
    m_strap = gb.add_material(f"{name}_Strap", (72, 52, 36), roughness=0.72)

    rig = build_base_r6_v5(
        gb, name, skin_255=(236, 198, 170), face_path=os.path.join(FACE_DIR, "hero_tired.png"),
        torso_mat=m_shirt, sleeve_mat=m_jacket, pants_mat=m_pants,
        shoe_mat=m_boot, sole_mat=m_sole, tall=1.00, shoulder_w=0.92,
    )
    torso, head, arm_l, arm_r = rig["torso"], rig["head"], rig["arm_l"], rig["arm_r"]

    # Open weathered torn gray hunter jacket lapels & ragged shorter coat hem
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        panel = gb.add_mesh(f"{name}_JktPanel_{sname}", make_beveled_box(0.68, 1.94, 0.14, 0.03, 2), m_jacket)
        gb.add_node(f"{name}_JktPanel_{sname}", parent=torso, mesh_idx=panel, translation=(side * 0.58, 0.98, 0.49))
        # Torn frayed hem patches (asymmetrical weathered detail)
        tear = gb.add_mesh(f"{name}_Tear_{sname}", make_beveled_box(0.56, 0.34 if side < 0 else 0.24, 0.13, 0.02, 2), m_jacket_dark)
        gb.add_node(f"{name}_Tear_{sname}", parent=torso, mesh_idx=tear, translation=(side * 0.58, -0.14, 0.48))
        # Rolled worn cuff
        cuff = gb.add_mesh(f"{name}_Cuff_{sname}", make_beveled_box(1.00, 0.14, 1.00, 0.02, 2), m_jacket_dark)
        gb.add_node(f"{name}_Cuff_{sname}", parent=arm_l if side < 0 else arm_r, mesh_idx=cuff, translation=(0.0, -1.14, 0.0))

    # Rumpled jacket collar & worn backpack shoulder strap
    collar = gb.add_mesh(f"{name}_Collar", make_beveled_box(1.48, 0.26, 0.20, 0.04, 2), m_jacket_dark)
    gb.add_node(f"{name}_Collar", parent=torso, mesh_idx=collar, translation=(0.0, 2.04, -0.44), rotation_euler=(-0.22, 0.0, 0.0))
    strap = gb.add_mesh(f"{name}_PackStrap", make_beveled_box(0.18, 2.18, 1.14, 0.02, 2), m_strap)
    gb.add_node(f"{name}_PackStrap", parent=torso, mesh_idx=strap, translation=(-0.12, 1.00, 0.02), rotation_euler=(0.0, 0.0, 0.42))
    belt = gb.add_mesh(f"{name}_Belt", make_beveled_box(1.94, 0.16, 1.08, 0.02, 2), m_strap)
    gb.add_node(f"{name}_Belt", parent=torso, mesh_idx=belt, translation=(0.0, 0.14, 0.0))

    add_messy_black_hero_hair(gb, name, head)
    save_glb(gb, "hero_hunter.glb", check_ground=True)


def build_hero_martial():
    name = "HeroMartial"
    gb = GLBBuilder(name)
    m_robe = gb.add_material(f"{name}_Robe", (24, 42, 78), roughness=0.58)
    m_robe_dark = gb.add_material(f"{name}_RobeDark", (16, 26, 52), roughness=0.65)
    m_trim = gb.add_material(f"{name}_Trim", (164, 184, 212), roughness=0.38, metallic=0.35)
    m_sash = gb.add_material(f"{name}_Sash", (192, 206, 224), roughness=0.45)
    m_wrap = gb.add_material(f"{name}_Wrap", (214, 204, 188), roughness=0.80)
    m_boot = gb.add_material(f"{name}_Boot", (22, 24, 34), roughness=0.48)
    m_sole = gb.add_material(f"{name}_Sole", (14, 16, 22), roughness=0.75)

    rig = build_base_r6_v5(
        gb, name, skin_255=(236, 198, 170), face_path=os.path.join(FACE_DIR, "hero_calm.png"),
        torso_mat=m_robe, sleeve_mat=m_robe, pants_mat=m_robe_dark,
        shoe_mat=m_boot, sole_mat=m_sole, tall=1.02, shoulder_w=0.96,
    )
    torso, head, arm_l, arm_r = rig["torso"], rig["head"], rig["arm_l"], rig["arm_r"]

    # Traditional East-Asian crossed V-collar martial lapel with crisp silver trim
    lap_l = gb.add_mesh(f"{name}_LapelL", make_beveled_box(0.24, 1.85, 0.14, 0.02, 2), m_trim)
    gb.add_node(f"{name}_LapelL", parent=torso, mesh_idx=lap_l, translation=(-0.18, 1.12, 0.50), rotation_euler=(0.0, 0.0, -0.34))
    lap_r = gb.add_mesh(f"{name}_LapelR", make_beveled_box(0.24, 1.85, 0.14, 0.02, 2), m_robe_dark)
    gb.add_node(f"{name}_LapelR", parent=torso, mesh_idx=lap_r, translation=(0.20, 1.12, 0.48), rotation_euler=(0.0, 0.0, 0.34))

    # Wide martial waist sash + trailing front ribbon
    sash = gb.add_mesh(f"{name}_Sash", make_beveled_box(2.04, 0.34, 1.12, 0.04, 2), m_sash)
    gb.add_node(f"{name}_Sash", parent=torso, mesh_idx=sash, translation=(0.0, 0.22, 0.0))
    knot = gb.add_mesh(f"{name}_SashKnot", make_beveled_box(0.32, 0.26, 0.18, 0.04, 2), m_trim)
    gb.add_node(f"{name}_SashKnot", parent=torso, mesh_idx=knot, translation=(0.24, 0.18, 0.56))
    ribbon = gb.add_mesh(f"{name}_SashRibbon", make_beveled_box(0.22, 1.12, 0.07, 0.02, 2), m_sash)
    gb.add_node(f"{name}_SashRibbon", parent=torso, mesh_idx=ribbon, translation=(0.26, -0.44, 0.56))

    # Flowing lower martial robe skirts (named for CoatClothWindShader hook!)
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        sk = gb.add_mesh(f"{name}_ClothSkirt_{sname}", make_beveled_box(0.84, 1.48, 0.13, 0.03, 2), m_robe)
        gb.add_node(f"{name}_ClothSkirt_{sname}", parent=torso, mesh_idx=sk, translation=(side * 0.56, -0.68, 0.48))
        hem = gb.add_mesh(f"{name}_ClothHem_{sname}", make_beveled_box(0.86, 0.09, 0.15, 0.015, 2), m_trim)
        gb.add_node(f"{name}_ClothHem_{sname}", parent=torso, mesh_idx=hem, translation=(side * 0.56, -1.39, 0.48))
        # Wrapped martial forearm gauntlets
        gaunt = gb.add_mesh(f"{name}_Gaunt_{sname}", make_beveled_box(1.01, 0.46, 1.01, 0.03, 2), m_wrap)
        gb.add_node(f"{name}_Gaunt_{sname}", parent=arm_l if side < 0 else arm_r, mesh_idx=gaunt, translation=(0.0, -0.98, 0.0))

    back_sk = gb.add_mesh(f"{name}_ClothBack", make_beveled_box(2.04, 1.54, 0.13, 0.03, 2), m_robe)
    gb.add_node(f"{name}_ClothBack", parent=torso, mesh_idx=back_sk, translation=(0.0, -0.70, -0.50))
    back_hem = gb.add_mesh(f"{name}_ClothBackHem", make_beveled_box(2.06, 0.09, 0.15, 0.015, 2), m_trim)
    gb.add_node(f"{name}_ClothBackHem", parent=torso, mesh_idx=back_hem, translation=(0.0, -1.44, -0.50))

    add_messy_black_hero_hair(gb, name, head)
    save_glb(gb, "hero_martial.glb", check_ground=True)


def build_hunter_leader():
    name = "HunterLeader"
    gb = GLBBuilder(name)
    m_coat = gb.add_material(f"{name}_Coat", (28, 36, 56), roughness=0.48)
    m_armor = gb.add_material(f"{name}_Armor", (48, 54, 68), roughness=0.32, metallic=0.65)
    m_gold = gb.add_material(f"{name}_Gold", (218, 174, 62), roughness=0.26, metallic=0.85)
    m_pants = gb.add_material(f"{name}_Pants", (24, 28, 38), roughness=0.65)
    m_boot = gb.add_material(f"{name}_Boot", (18, 20, 26), roughness=0.40)

    rig = build_base_r6_v5(
        gb, name, skin_255=(232, 192, 162), face_path=os.path.join(FACE_DIR, "bully_mock.png"),
        torso_mat=m_armor, sleeve_mat=m_coat, pants_mat=m_pants,
        shoe_mat=m_boot, sole_mat=m_boot, tall=1.06, shoulder_w=1.10,
    )
    add_tiered_pauldrons(gb, name, rig["torso"], m_armor, m_gold, tiers=2, both_sides=True)
    # Armored chest plate + gold emblem
    chest = gb.add_mesh(f"{name}_Chest", make_beveled_box(1.90, 1.24, 0.20, 0.04, 2), m_armor)
    gb.add_node(f"{name}_Chest", parent=rig["torso"], mesh_idx=chest, translation=(0.0, 1.32, 0.46))
    emblem = gb.add_mesh(f"{name}_Emblem", make_beveled_box(0.36, 0.36, 0.08, 0.02, 2), m_gold)
    gb.add_node(f"{name}_Emblem", parent=rig["torso"], mesh_idx=emblem, translation=(0.0, 1.42, 0.56), rotation_euler=(0.0, 0.0, 0.785))
    add_short_swept_hair(gb, name, rig["head"], (58, 38, 26), (92, 62, 42), (34, 22, 16), spiky=True)
    save_glb(gb, "hunter_leader.glb", check_ground=True)


def build_hunter_bully():
    name = "HunterBully"
    gb = GLBBuilder(name)
    m_vest = gb.add_material(f"{name}_Vest", (66, 74, 58), roughness=0.66)
    m_sleeve = gb.add_material(f"{name}_Sleeve", (38, 40, 44), roughness=0.72)
    m_pants = gb.add_material(f"{name}_Pants", (42, 44, 48), roughness=0.74)
    m_boot = gb.add_material(f"{name}_Boot", (32, 26, 22), roughness=0.55)
    m_scarf = gb.add_material(f"{name}_Scarf", (142, 46, 42), roughness=0.72)

    rig = build_base_r6_v5(
        gb, name, skin_255=(234, 194, 164), face_path=os.path.join(FACE_DIR, "bully_mock.png"),
        torso_mat=m_vest, sleeve_mat=m_sleeve, pants_mat=m_pants,
        shoe_mat=m_boot, sole_mat=m_boot, tall=1.01, shoulder_w=1.00,
    )
    scarf = gb.add_mesh(f"{name}_Scarf", make_beveled_box(1.42, 0.24, 1.08, 0.06, 2), m_scarf)
    gb.add_node(f"{name}_Scarf", parent=rig["torso"], mesh_idx=scarf, translation=(0.0, 2.02, 0.02))
    add_short_swept_hair(gb, name, rig["head"], (108, 72, 44), (144, 100, 62), (72, 46, 28), spiky=False)
    save_glb(gb, "hunter_bully.glb", check_ground=True)


def build_employer_boss():
    name = "EmployerBoss"
    gb = GLBBuilder(name)
    m_suit = gb.add_material(f"{name}_Suit", (34, 38, 44), roughness=0.52)
    m_shirt = gb.add_material(f"{name}_Shirt", (236, 238, 242), roughness=0.60)
    m_tie = gb.add_material(f"{name}_Tie", (152, 28, 34), roughness=0.45)
    m_shoe = gb.add_material(f"{name}_Shoe", (18, 18, 22), roughness=0.28)

    rig = build_base_r6_v5(
        gb, name, skin_255=(230, 192, 166), face_path=os.path.join(FACE_DIR, "boss_sneer.png"),
        torso_mat=m_suit, sleeve_mat=m_suit, pants_mat=m_suit,
        shoe_mat=m_shoe, sole_mat=m_shoe, tall=1.04, shoulder_w=1.06,
    )
    shirt_v = gb.add_mesh(f"{name}_ShirtV", make_beveled_box(0.56, 0.88, 0.08, 0.02, 2), m_shirt)
    gb.add_node(f"{name}_ShirtV", parent=rig["torso"], mesh_idx=shirt_v, translation=(0.0, 1.54, 0.51))
    tie = gb.add_mesh(f"{name}_Tie", make_beveled_box(0.18, 1.26, 0.09, 0.02, 2), m_tie)
    gb.add_node(f"{name}_Tie", parent=rig["torso"], mesh_idx=tie, translation=(0.0, 1.24, 0.55))
    add_short_swept_hair(gb, name, rig["head"], (58, 62, 70), (88, 94, 104), (36, 38, 44), spiky=False)
    save_glb(gb, "employer_boss.glb", check_ground=True)


def build_noble_guard():
    name = "NobleGuard"
    gb = GLBBuilder(name)
    m_armor = gb.add_material(f"{name}_Armor", (42, 46, 54), roughness=0.38, metallic=0.58)
    m_red = gb.add_material(f"{name}_Red", (142, 28, 30), roughness=0.55)
    m_brass = gb.add_material(f"{name}_Brass", (196, 158, 68), roughness=0.30, metallic=0.78)
    m_pants = gb.add_material(f"{name}_Pants", (28, 30, 36), roughness=0.70)
    m_boot = gb.add_material(f"{name}_Boot", (20, 20, 24), roughness=0.52)

    rig = build_base_r6_v5(
        gb, name, skin_255=(228, 188, 158), face_path=os.path.join(FACE_DIR, "guard_scowl.png"),
        torso_mat=m_armor, sleeve_mat=m_red, pants_mat=m_pants,
        shoe_mat=m_boot, sole_mat=m_boot, tall=1.05, shoulder_w=1.08,
    )
    add_tiered_pauldrons(gb, name, rig["torso"], m_red, m_brass, tiers=2, both_sides=True)
    # Traditional iron conical guard helmet cap
    helm = gb.add_mesh(f"{name}_Helm", make_cylinder(0.76, 0.44, 0.42, segs=18, bevel=0.04), m_armor)
    gb.add_node(f"{name}_Helm", parent=rig["head"], mesh_idx=helm, translation=(0.0, 1.24, -0.02))
    rim = gb.add_mesh(f"{name}_HelmRim", make_cylinder(0.84, 0.80, 0.08, segs=18, bevel=0.02), m_brass)
    gb.add_node(f"{name}_HelmRim", parent=rig["head"], mesh_idx=rim, translation=(0.0, 1.06, -0.02))
    save_glb(gb, "noble_guard.glb", check_ground=True)


def build_red_master():
    name = "RedMaster"
    gb = GLBBuilder(name)
    m_red = gb.add_material(f"{name}_RedRobe", (142, 22, 26), roughness=0.56)
    m_dark = gb.add_material(f"{name}_DarkRed", (88, 14, 18), roughness=0.64)
    m_gold = gb.add_material(f"{name}_GoldTrim", (212, 168, 72), roughness=0.32, metallic=0.60)
    m_white = gb.add_material(f"{name}_WhiteHair", (236, 238, 244), roughness=0.45)
    m_boot = gb.add_material(f"{name}_Boot", (26, 18, 18), roughness=0.60)

    rig = build_base_r6_v5(
        gb, name, skin_255=(224, 186, 158), face_path=os.path.join(FACE_DIR, "master_wise.png"),
        torso_mat=m_red, sleeve_mat=m_red, pants_mat=m_dark,
        shoe_mat=m_boot, sole_mat=m_boot, tall=1.03, shoulder_w=0.98,
    )
    torso, head = rig["torso"], rig["head"]
    # Wide sweeping crimson robe skirt & gold belt sash
    sk = gb.add_mesh(f"{name}_Skirt", make_beveled_box(2.14, 1.66, 1.16, 0.04, 2), m_red)
    gb.add_node(f"{name}_Skirt", parent=torso, mesh_idx=sk, translation=(0.0, -0.78, 0.0))
    sash = gb.add_mesh(f"{name}_Sash", make_beveled_box(2.16, 0.28, 1.18, 0.03, 2), m_gold)
    gb.add_node(f"{name}_Sash", parent=torso, mesh_idx=sash, translation=(0.0, 0.20, 0.0))
    # White scalp cap + traditional martial topknot bun + wooden pin
    cap_geo = gb.add_mesh(
        f"{name}_ScalpCapGeo",
        make_molded_scalp_dome(rx=0.72, ry=0.60, rz=0.72, face_clamp_z=0.14, face_clamp_y=0.30, temple_wrap=0.44),
        m_white,
    )
    gb.add_node(f"{name}_ScalpCap", parent=head, mesh_idx=cap_geo, translation=(0.0, 0.90, -0.05))
    bun = gb.add_mesh(f"{name}_Topknot", make_cylinder(0.24, 0.20, 0.34, segs=14, bevel=0.05), m_white)
    gb.add_node(f"{name}_Topknot", parent=head, mesh_idx=bun, translation=(0.0, 1.56, -0.06))
    pin = gb.add_mesh(f"{name}_HairPin", make_cylinder(0.03, 0.03, 0.88, segs=8), m_gold)
    gb.add_node(f"{name}_HairPin", parent=head, mesh_idx=pin, translation=(0.0, 1.58, -0.06), rotation_euler=(0.0, 0.0, math.pi * 0.5))
    save_glb(gb, "red_master.glb", check_ground=True)


def build_enemy_captain():
    name = "EnemyCaptain"
    gb = GLBBuilder(name)
    m_iron = gb.add_material(f"{name}_Iron", (32, 34, 40), roughness=0.32, metallic=0.78)
    m_crimson = gb.add_material(f"{name}_Crimson", (128, 20, 24), roughness=0.58)
    m_steel = gb.add_material(f"{name}_Steel", (148, 154, 166), roughness=0.25, metallic=0.88)
    m_boot = gb.add_material(f"{name}_Boot", (20, 20, 24), roughness=0.40)

    rig = build_base_r6_v5(
        gb, name, skin_255=(222, 180, 152), face_path=os.path.join(FACE_DIR, "captain_laugh.png"),
        torso_mat=m_iron, sleeve_mat=m_iron, pants_mat=m_iron,
        shoe_mat=m_boot, sole_mat=m_boot, tall=1.10, shoulder_w=1.18,
    )
    torso, head = rig["torso"], rig["head"]
    add_tiered_pauldrons(gb, name, torso, m_iron, m_steel, tiers=3, both_sides=True)
    # Torn battle cape
    cape = gb.add_mesh(f"{name}_ClothCape", make_beveled_box(2.30, 3.10, 0.10, 0.02, 2), m_crimson)
    gb.add_node(f"{name}_ClothCape", parent=torso, mesh_idx=cape, translation=(0.0, 0.36, -0.62), rotation_euler=(0.12, 0.0, 0.0))
    # Warlord iron horned crest helmet
    helm = gb.add_mesh(f"{name}_Helm", make_beveled_box(1.34, 0.62, 1.34, 0.14, 2), m_iron)
    gb.add_node(f"{name}_Helm", parent=head, mesh_idx=helm, translation=(0.0, 1.12, -0.02))
    horn_g = gb.add_mesh(f"{name}_Horn", make_crown_spire(0.14, 0.66, segs=6), m_steel)
    for s in (-1.0, 1.0):
        gb.add_node(f"{name}_Horn_{'L' if s<0 else 'R'}", parent=head, mesh_idx=horn_g,
                    translation=(s * 0.56, 1.48, 0.10), rotation_euler=(0.24, 0.0, -s * 0.52))
    save_glb(gb, "enemy_captain.glb", check_ground=True)


def build_towering_monster():
    """Massive ~9.5-unit obsidian dungeon beast with glowing chest core & articulated arms/jaw."""
    name = "ToweringMonster"
    gb = GLBBuilder(name)
    m_shell = gb.add_material(f"{name}_Shell", (20, 22, 30), roughness=0.45, metallic=0.38)
    m_ridge = gb.add_material(f"{name}_Ridge", (40, 36, 52), roughness=0.38, metallic=0.52)
    m_eye = gb.add_material(f"{name}_Eye", (255, 72, 28), roughness=0.10, emissive255=(255, 86, 24), emissive_scale=1.0)
    m_core = gb.add_material(f"{name}_Core", (255, 196, 56), roughness=0.12, emissive255=(255, 184, 42), emissive_scale=1.0)
    m_claw = gb.add_material(f"{name}_Claw", (196, 190, 182), roughness=0.30, metallic=0.60)

    root = gb.add_node(name)
    # Heavy legs (soleMinY == 0.0000!)
    leg_g = gb.add_mesh(f"{name}_LegGeo", make_beveled_box(1.55, 3.20, 1.75, 0.18, 2), m_shell)
    foot_g = gb.add_mesh(f"{name}_FootGeo", make_beveled_box(1.85, 0.56, 2.30, 0.12, 2), m_ridge)
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        leg = gb.add_node(f"{name}_Leg_{sname}", parent=root, translation=(side * 1.45, 3.48, 0.0))
        gb.add_node(f"{name}_LegM_{sname}", parent=leg, mesh_idx=leg_g, translation=(0.0, -1.60, 0.0))
        gb.add_node(f"{name}_Foot_{sname}", parent=leg, mesh_idx=foot_g, translation=(0.0, -3.20, 0.24))

    # Massive hunched armored torso
    torso = gb.add_node(f"{name}_Torso", parent=root, translation=(0.0, 3.40, 0.0))
    body_g = gb.add_mesh(f"{name}_BodyGeo", make_beveled_box(4.80, 4.10, 3.10, 0.36, 2), m_shell)
    gb.add_node(f"{name}_Body", parent=torso, mesh_idx=body_g, translation=(0.0, 2.05, 0.0))
    # Spiked dorsal ridges
    spike_g = gb.add_mesh(f"{name}_Spike", make_crown_spire(0.42, 1.65, segs=5), m_ridge)
    for i, (sy, sz) in enumerate([(4.1, -0.4), (3.5, -1.3), (2.4, -1.5)]):
        gb.add_node(f"{name}_BackSpike_{i}", parent=torso, mesh_idx=spike_g,
                    translation=(0.0, sy, sz), rotation_euler=(-0.65, 0.0, 0.0))
    # Glowing monster chest core (the prize hero extracts in Scene 14!)
    core_g = gb.add_mesh(f"{name}_CoreGeo", make_beveled_box(1.12, 1.12, 0.72, 0.28, 2), m_core)
    gb.add_node(f"{name}_ChestCore", parent=torso, mesh_idx=core_g, translation=(0.0, 2.25, 1.48), rotation_euler=(0.0, 0.0, 0.785))

    # Huge clawed arms
    arm_g = gb.add_mesh(f"{name}_ArmGeo", make_beveled_box(1.50, 4.20, 1.65, 0.22, 2), m_shell)
    claw_g = gb.add_mesh(f"{name}_ClawGeo", make_crown_spire(0.20, 1.05, segs=4), m_claw)
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        arm = gb.add_node(f"{name}_Arm_{sname}", parent=torso, translation=(side * 3.10, 3.45, 0.25))
        gb.add_node(f"{name}_ArmM_{sname}", parent=arm, mesh_idx=arm_g, translation=(0.0, -1.90, 0.0))
        for k in (-0.42, 0.0, 0.42):
            gb.add_node(f"{name}_Claw_{sname}_{k}", parent=arm, mesh_idx=claw_g,
                        translation=(k, -4.25, 0.35), rotation_euler=(math.pi + 0.22, 0.0, 0.0))

    # Horned beast head + articulated roaring jaw
    head = gb.add_node(f"{name}_Head", parent=torso, translation=(0.0, 4.15, 0.95))
    skull_g = gb.add_mesh(f"{name}_Skull", make_beveled_box(2.55, 1.85, 2.45, 0.28, 2), m_shell)
    gb.add_node(f"{name}_Skull", parent=head, mesh_idx=skull_g, translation=(0.0, 0.85, 0.15))
    jaw = gb.add_node(f"{name}_Jaw", parent=head, translation=(0.0, 0.12, 0.35))
    jaw_g = gb.add_mesh(f"{name}_JawGeo", make_beveled_box(2.05, 0.56, 1.95, 0.12, 2), m_ridge)
    gb.add_node(f"{name}_JawM", parent=jaw, mesh_idx=jaw_g, translation=(0.0, -0.22, 0.32))
    # 4 glowing predator eyes + twin curved horns
    eye_g = gb.add_mesh(f"{name}_EyeGeo", make_beveled_box(0.46, 0.22, 0.20, 0.06, 2), m_eye)
    for s in (-1.0, 1.0):
        gb.add_node(f"{name}_Eye1_{s}", parent=head, mesh_idx=eye_g, translation=(s * 0.62, 0.98, 1.35), rotation_euler=(0.0, 0.0, -s * 0.22))
        gb.add_node(f"{name}_Eye2_{s}", parent=head, mesh_idx=eye_g, translation=(s * 0.88, 1.34, 1.24), rotation_euler=(0.0, 0.0, -s * 0.32))
        horn = gb.add_mesh(f"{name}_Horn_{s}", make_crown_spire(0.38, 2.35, segs=6), m_ridge)
        gb.add_node(f"{name}_Horn_{s}", parent=head, mesh_idx=horn, translation=(s * 1.15, 2.15, -0.10), rotation_euler=(0.25, 0.0, -s * 0.58))

    save_glb(gb, "towering_monster.glb", check_ground=True)


# ==============================================================================
# 10 HERO PROPS
# ==============================================================================
def build_props():
    # 1. Heavy Hunter Pack
    gb = GLBBuilder("HeavyPack")
    m_bag = gb.add_material("BagCanvas", (76, 72, 62), roughness=0.88)
    m_strap = gb.add_material("BagStrap", (54, 38, 26), roughness=0.72)
    m_brass = gb.add_material("BagBrass", (196, 158, 66), roughness=0.30, metallic=0.80)
    root = gb.add_node("HeavyPack")
    gb.add_node("Body", parent=root, mesh_idx=gb.add_mesh("BodyG", make_beveled_box(1.45, 1.75, 0.95, 0.22, 2), m_bag))
    gb.add_node("Bedroll", parent=root, mesh_idx=gb.add_mesh("RollG", make_cylinder(0.28, 0.28, 1.62, segs=14, bevel=0.05), m_strap),
                translation=(0.0, 1.02, 0.0), rotation_euler=(0.0, 0.0, math.pi * 0.5))
    for sx in (-0.42, 0.42):
        gb.add_node(f"Strap_{sx}", parent=root, mesh_idx=gb.add_mesh(f"St_{sx}", make_beveled_box(0.14, 1.82, 1.02, 0.02, 2), m_strap),
                    translation=(sx, 0.0, 0.0))
        gb.add_node(f"Buckle_{sx}", parent=root, mesh_idx=gb.add_mesh(f"Bk_{sx}", make_beveled_box(0.20, 0.16, 0.08, 0.02, 2), m_brass),
                    translation=(sx, 0.25, 0.52))
    save_glb(gb, "heavy_pack.glb")

    # 2. Stained Hunter Broadsword (Scene 2)
    gb = GLBBuilder("StainedBlade")
    m_steel = gb.add_material("Steel", (166, 174, 184), roughness=0.28, metallic=0.85)
    m_stain = gb.add_material("DarkStain", (118, 18, 22), roughness=0.38, metallic=0.25)
    m_hilt = gb.add_material("Hilt", (46, 36, 30), roughness=0.75)
    m_guard = gb.add_material("Guard", (74, 78, 86), roughness=0.35, metallic=0.80)
    root = gb.add_node("StainedBlade")
    gb.add_node("Grip", parent=root, mesh_idx=gb.add_mesh("GripG", make_cylinder(0.08, 0.08, 0.72, segs=10, bevel=0.015), m_hilt), translation=(0.0, -0.36, 0.0))
    gb.add_node("Crossguard", parent=root, mesh_idx=gb.add_mesh("GuardG", make_beveled_box(0.76, 0.12, 0.16, 0.03, 2), m_guard), translation=(0.0, 0.04, 0.0))
    gb.add_node("Blade", parent=root, mesh_idx=gb.add_mesh("BladeG", make_beveled_box(0.26, 2.30, 0.055, 0.018, 2), m_steel), translation=(0.0, 1.24, 0.0))
    gb.add_node("Tip", parent=root, mesh_idx=gb.add_mesh("TipG", make_crown_spire(0.13, 0.44, segs=4), m_steel), translation=(0.0, 2.60, 0.0))
    gb.add_node("Stain1", parent=root, mesh_idx=gb.add_mesh("St1G", make_beveled_box(0.24, 0.56, 0.064, 0.01, 2), m_stain), translation=(0.0, 1.56, 0.0))
    save_glb(gb, "stained_blade.glb")

    # 3. Battered Game Capsule with Separately Pivoted Hinged Lid!
    gb = GLBBuilder("GameCapsule")
    m_shell = gb.add_material("CapShell", (68, 74, 84), roughness=0.58, metallic=0.62)
    m_scuff = gb.add_material("CapScuff", (44, 48, 56), roughness=0.76, metallic=0.45)
    m_pad = gb.add_material("CapPad", (28, 34, 46), roughness=0.82)
    m_glow = gb.add_material("CapGlow", (56, 212, 255), roughness=0.12, emissive255=(42, 206, 255), emissive_scale=1.0)
    m_glass = gb.add_material("CapGlass", (82, 162, 214), roughness=0.14, metallic=0.20, emissive255=(22, 84, 126), emissive_scale=0.35)
    root = gb.add_node("GameCapsule")
    # Heavy lower cradle resting cleanly at Y=0
    gb.add_node("Base", parent=root, mesh_idx=gb.add_mesh("BaseG", make_beveled_box(2.40, 0.72, 4.90, 0.20, 2), m_shell), translation=(0.0, 0.36, 0.0))
    gb.add_node("InnerPad", parent=root, mesh_idx=gb.add_mesh("PadG", make_beveled_box(1.88, 0.24, 4.20, 0.08, 2), m_pad), translation=(0.0, 0.68, 0.0))
    for sx in (-1.08, 1.08):
        gb.add_node(f"Wall_{sx}", parent=root, mesh_idx=gb.add_mesh(f"WallG_{sx}", make_beveled_box(0.26, 0.68, 4.60, 0.08, 2), m_scuff), translation=(sx, 0.86, 0.0))
        gb.add_node(f"GlowStrip_{sx}", parent=root, mesh_idx=gb.add_mesh(f"GlowG_{sx}", make_beveled_box(0.08, 0.09, 3.80, 0.02, 2), m_glow), translation=(sx * 0.90, 1.08, 0.0))
    # Articulated Hinged Canopy Lid (pivots along X=-1.12 so it opens/slams shut cleanly!)
    lid_pivot = gb.add_node("Capsule_LidPivot", parent=root, translation=(-1.12, 1.18, 0.0))
    gb.add_node("LidFrame", parent=lid_pivot, mesh_idx=gb.add_mesh("LidFrameG", make_beveled_box(2.36, 0.20, 4.70, 0.08, 2), m_shell), translation=(1.12, 0.26, 0.0))
    gb.add_node("LidGlass", parent=lid_pivot, mesh_idx=gb.add_mesh("LidGlassG", make_beveled_box(1.76, 0.44, 3.70, 0.16, 2), m_glass), translation=(1.12, 0.42, 0.0))
    gb.add_node("LidRimGlow", parent=lid_pivot, mesh_idx=gb.add_mesh("LidGlowG", make_beveled_box(1.86, 0.08, 3.82, 0.02, 2), m_glow), translation=(1.12, 0.30, 0.0))
    save_glb(gb, "game_capsule.glb")

    # 4. Ornate Noble Bronze Mirror (Scene 6)
    gb = GLBBuilder("BronzeMirror")
    m_wood = gb.add_material("MirWood", (88, 42, 22), roughness=0.45)
    m_bronze = gb.add_material("MirBronze", (206, 166, 98), roughness=0.16, metallic=0.92)
    m_face = gb.add_material("MirDisc", (226, 206, 162), roughness=0.08, metallic=0.95)
    root = gb.add_node("BronzeMirror")
    gb.add_node("StandBase", parent=root, mesh_idx=gb.add_mesh("SBase", make_beveled_box(1.60, 0.18, 0.80, 0.04, 2), m_wood), translation=(0.0, 0.09, 0.0))
    for sx in (-0.66, 0.66):
        gb.add_node(f"Post_{sx}", parent=root, mesh_idx=gb.add_mesh(f"PostG_{sx}", make_beveled_box(0.14, 1.90, 0.14, 0.03, 2), m_wood), translation=(sx, 1.04, 0.0))
    gb.add_node("TopBar", parent=root, mesh_idx=gb.add_mesh("TopG", make_beveled_box(1.68, 0.18, 0.20, 0.04, 2), m_wood), translation=(0.0, 2.02, 0.0))
    gb.add_node("BronzeRing", parent=root, mesh_idx=gb.add_mesh("RingG", make_cylinder(0.68, 0.68, 0.10, segs=24, bevel=0.02), m_bronze),
                translation=(0.0, 1.18, 0.0), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    gb.add_node("MirrorDisc", parent=root, mesh_idx=gb.add_mesh("DiscG", make_cylinder(0.58, 0.58, 0.12, segs=24, bevel=0.01), m_face),
                translation=(0.0, 1.18, 0.01), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    save_glb(gb, "bronze_mirror.glb")

    # 5. Pre-Fractured Split Boulder (Scene 9)
    gb = GLBBuilder("SplitBoulder")
    m_rock = gb.add_material("Granite", (102, 98, 96), roughness=0.88)
    m_inner = gb.add_material("FreshSplit", (148, 138, 128), roughness=0.76)
    root = gb.add_node("SplitBoulder")
    for side, sname in ((-1.0, "Left"), (1.0, "Right")):
        half = gb.add_node(f"Boulder_{sname}", parent=root, translation=(side * 0.72, 1.40, 0.0))
        gb.add_node(f"Outer_{sname}", parent=half, mesh_idx=gb.add_mesh(f"OutG_{sname}", make_beveled_box(1.48, 2.80, 2.40, 0.34, 2), m_rock))
        gb.add_node(f"Crack_{sname}", parent=half, mesh_idx=gb.add_mesh(f"CrkG_{sname}", make_beveled_box(0.10, 2.50, 2.10, 0.02, 2), m_inner),
                    translation=(-side * 0.70, 0.0, 0.0))
    save_glb(gb, "split_boulder.glb")

    # 6. Pre-Shattered Enemy Captain Broadsword (Scene 11: intact -> 18 flying steel shards!)
    gb = GLBBuilder("ShatterBlade")
    m_steel = gb.add_material("WarSteel", (196, 206, 222), roughness=0.20, metallic=0.92)
    m_edge = gb.add_material("WarEdge", (240, 246, 255), roughness=0.14, metallic=0.96)
    m_hilt = gb.add_material("WarHilt", (44, 22, 24), roughness=0.65)
    m_guard = gb.add_material("WarGuard", (52, 54, 62), roughness=0.32, metallic=0.85)
    root = gb.add_node("ShatterBlade")
    hilt = gb.add_node("Sword_Hilt", parent=root)
    gb.add_node("Grip", parent=hilt, mesh_idx=gb.add_mesh("WGrip", make_cylinder(0.09, 0.09, 0.85, segs=10, bevel=0.015), m_hilt), translation=(0.0, -0.42, 0.0))
    gb.add_node("Guard", parent=hilt, mesh_idx=gb.add_mesh("WGuard", make_beveled_box(0.92, 0.16, 0.22, 0.03, 2), m_guard), translation=(0.0, 0.06, 0.0))
    # 18 interlocking rectangular/jagged blade segments from y=0.20 to y=3.08
    shard_g = gb.add_mesh("ShardG", make_beveled_box(0.18, 0.34, 0.065, 0.014, 2), m_steel)
    tip_g = gb.add_mesh("TipShardG", make_crown_spire(0.16, 0.48, segs=4), m_edge)
    idx = 0
    for row in range(8):
        for col in (-0.09, 0.09):
            y = 0.32 + row * 0.32
            gb.add_node(f"Shard_{idx}", parent=root, mesh_idx=shard_g, translation=(col, y, 0.0))
            idx += 1
    gb.add_node("Shard_16", parent=root, mesh_idx=tip_g, translation=(-0.05, 2.98, 0.0))
    gb.add_node("Shard_17", parent=root, mesh_idx=tip_g, translation=(0.05, 3.04, 0.0))
    save_glb(gb, "shatter_blade.glb")

    # 7. Torn War Banner (Scene 10)
    gb = GLBBuilder("WarBanner")
    m_pole = gb.add_material("Pole", (54, 38, 28), roughness=0.72)
    m_tip = gb.add_material("PoleTip", (142, 148, 158), roughness=0.30, metallic=0.85)
    m_flag = gb.add_material("FlagCloth", (148, 26, 26), roughness=0.78)
    m_crest = gb.add_material("FlagCrest", (212, 170, 68), roughness=0.45)
    root = gb.add_node("WarBanner")
    gb.add_node("Pole", parent=root, mesh_idx=gb.add_mesh("PoleG", make_cylinder(0.07, 0.08, 6.20, segs=10), m_pole), translation=(0.0, 3.10, 0.0))
    gb.add_node("Cross", parent=root, mesh_idx=gb.add_mesh("CrossG", make_cylinder(0.05, 0.05, 1.90, segs=8), m_pole),
                translation=(0.0, 5.55, 0.0), rotation_euler=(0.0, 0.0, math.pi * 0.5))
    gb.add_node("Spear", parent=root, mesh_idx=gb.add_mesh("SpearG", make_crown_spire(0.12, 0.56, segs=4), m_tip), translation=(0.0, 6.46, 0.0))
    gb.add_node("ClothBanner", parent=root, mesh_idx=gb.add_mesh("ClothG", make_beveled_box(1.68, 3.20, 0.06, 0.015, 2), m_flag), translation=(0.0, 3.92, 0.0))
    gb.add_node("Crest", parent=root, mesh_idx=gb.add_mesh("CrestG", make_beveled_box(0.54, 0.54, 0.08, 0.02, 2), m_crest),
                translation=(0.0, 4.45, 0.02), rotation_euler=(0.0, 0.0, 0.785))
    save_glb(gb, "war_banner.glb")

    # 8. Overturned Crushed Sedan (Scene 13 Wrecked Avenue)
    gb = GLBBuilder("OverturnedCar")
    m_car = gb.add_material("CarPaint", (58, 72, 92), roughness=0.42, metallic=0.60)
    m_glass = gb.add_material("CarGlass", (22, 30, 44), roughness=0.18, metallic=0.45)
    m_tire = gb.add_material("Tire", (18, 18, 20), roughness=0.88)
    m_light = gb.add_material("Headlight", (255, 232, 168), roughness=0.15, emissive255=(255, 224, 140), emissive_scale=0.65)
    root = gb.add_node("OverturnedCar")
    gb.add_node("Body", parent=root, mesh_idx=gb.add_mesh("CarBodyG", make_beveled_box(2.50, 1.05, 5.20, 0.16, 2), m_car), translation=(0.0, 0.85, 0.0))
    gb.add_node("Cabin", parent=root, mesh_idx=gb.add_mesh("CarCabG", make_beveled_box(2.15, 0.92, 2.55, 0.16, 2), m_glass), translation=(0.0, 1.72, -0.25))
    wg = gb.add_mesh("WheelG", make_cylinder(0.46, 0.46, 0.34, segs=14, bevel=0.04), m_tire)
    for sx in (-1.28, 1.28):
        for sz in (-1.55, 1.55):
            gb.add_node(f"Wheel_{sx}_{sz}", parent=root, mesh_idx=wg, translation=(sx, 0.46, sz), rotation_euler=(0.0, 0.0, math.pi * 0.5))
    lg = gb.add_mesh("LightG", make_beveled_box(0.42, 0.22, 0.12, 0.03, 2), m_light)
    for sx in (-0.82, 0.82):
        gb.add_node(f"HL_{sx}", parent=root, mesh_idx=lg, translation=(sx, 0.95, 2.58))
    save_glb(gb, "overturned_car.glb")

    # 9. Glowing Monster Core Crystal (Scene 14 Payback!)
    gb = GLBBuilder("MonsterCore")
    m_core = gb.add_material("CoreOuter", (255, 188, 48), roughness=0.12, metallic=0.25, emissive255=(255, 168, 32), emissive_scale=1.0)
    m_heart = gb.add_material("CoreHeart", (255, 248, 210), roughness=0.05, emissive255=(255, 244, 198), emissive_scale=1.0)
    root = gb.add_node("MonsterCore")
    gb.add_node("CrystalTop", parent=root, mesh_idx=gb.add_mesh("CTop", make_crown_spire(0.36, 0.52, segs=6), m_core), translation=(0.0, 0.26, 0.0))
    gb.add_node("CrystalBot", parent=root, mesh_idx=gb.add_mesh("CBot", make_crown_spire(0.36, 0.52, segs=6), m_core),
                translation=(0.0, -0.26, 0.0), rotation_euler=(math.pi, 0.0, 0.0))
    gb.add_node("Heart", parent=root, mesh_idx=gb.add_mesh("HeartG", make_beveled_box(0.24, 0.24, 0.24, 0.08, 2), m_heart),
                rotation_euler=(0.785, 0.785, 0.0))
    save_glb(gb, "monster_core.glb")

    # 10. Smartphone Camera Prop (Scene 3)
    gb = GLBBuilder("PhoneCam")
    m_body = gb.add_material("PhBody", (24, 26, 32), roughness=0.26, metallic=0.72)
    m_scr = gb.add_material("PhScr", (180, 220, 255), roughness=0.10, emissive255=(160, 208, 255), emissive_scale=0.85)
    m_flash = gb.add_material("PhFlash", (255, 255, 255), roughness=0.05, emissive255=(255, 255, 255), emissive_scale=1.0)
    root = gb.add_node("PhoneCam")
    gb.add_node("Body", parent=root, mesh_idx=gb.add_mesh("PhG", make_beveled_box(0.34, 0.62, 0.06, 0.02, 2), m_body))
    gb.add_node("Screen", parent=root, mesh_idx=gb.add_mesh("ScrG", make_beveled_box(0.28, 0.52, 0.02, 0.005, 2), m_scr), translation=(0.0, 0.0, 0.032))
    gb.add_node("FlashLens", parent=root, mesh_idx=gb.add_mesh("FlG", make_cylinder(0.055, 0.055, 0.03, segs=12), m_flash),
                translation=(0.08, 0.18, -0.035), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    save_glb(gb, "phone_cam.glb")


if __name__ == "__main__":
    print("[1/2] Building 9 Elseworld-grade 3D character GLBs...")
    build_hero_hunter()
    build_hero_martial()
    build_hunter_leader()
    build_hunter_bully()
    build_employer_boss()
    build_noble_guard()
    build_red_master()
    build_enemy_captain()
    build_towering_monster()
    print("[2/2] Building 10 articulated hero prop GLBs...")
    build_props()
    print("[DONE] All 19 GLBs built in", OUT_DIR)
