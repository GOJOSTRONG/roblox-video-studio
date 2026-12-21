#!/usr/bin/env python3
"""
High-Quality Elseworld-Grade 3D Character Cast (9 GLBs) & Hero Props (12 GLBs) Builder
for 'Carry My Bags (Part 1)' — Full 56-Shot Expanded Cut (direction.md compliant).

Key upgrades implemented per direction.md:
  - GameCapsule REBUILT to 4.40 x 5.60 outer cradle, 3.80 x 5.00 usable pad (top Y=0.800),
    inner clear rail gap >= 3.80, REAL 4-bar hollow lid aperture (closed underside Y=2.36),
    articulated Capsule_LatchPivot, thumb-polished release tab, chipped corner, 4 recessed
    fasteners, empty screw recess + mismatched brass bolt & broken gasket leak (Insert C).
  - ToweringMonster REBUILT at full authored 7.700 x 10.656 x 4.601 scale (Torso Y=3.40),
    4 cleanly separated predator eyes, worn right horn tip, dark mouth interior + 2 pale
    corner fangs, 3 dark-root/pale-tip claws per hand, separate dark ChestSocket + glowing
    ChestCore so empty socket stays dark after core ejection.
  - All 9 characters upgraded per Character Design table: Gary's 3 uneven right-brow locks,
    matching dull/polished hunter insignia + pale repair stitches + pack-rub patch on Gary,
    Briggs's articulated bendable left gold pauldron + loose strap, Master Tom's gold-hemmed
    deep crimson robe + scuffed training boots, Enemy Captain's twin steel helmet points +
    crimson inset + open brow, Guard's squared helm + red band + brass plates.
  - ShatterBlade includes intact blade with diagonal nick (Sword_Intact) + 18 shards + Hilt.
  - HeavyPack includes folded flap, brass buckle, repair stitches & pivoted Pack_LooseStrap.
  - OverturnedCar includes independently pivoted spinning front wheel (Car_SpinWheel).
  - NEW cave_meal_props.glb (chipped bowl, dented serving pot, leather pouch, cloth rag) for
    Scene 02A & Insert B, and road_barrier.glb (bending guardrail + street brass badge) for
    Insert E / Scene 13A / 14A.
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
        nodes = gltf["nodes"]
        meshes = gltf["meshes"]
        accs = gltf["accessors"]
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
        max_y = -1e9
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
    """Signature Gary messy jet-black hair with 3 distinct uneven locks above right brow."""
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

    # Left sweep + 3 signature uneven locks hanging above Gary's right brow (+X viewer-left/hero-right)
    bangs = [
        ("Bang_L3", [(-0.36, 1.32, 0.16, 1.38), (-0.58, 1.08, 0.44, 1.24), (-0.64, 0.76, 0.60, 0.80), (-0.60, 0.44, 0.62, 0.10)], m_sh, 0.24),
        ("Bang_L2", [(-0.22, 1.38, 0.14, 1.46), (-0.38, 1.16, 0.52, 1.28), (-0.42, 0.88, 0.69, 0.82), (-0.34, 0.68, 0.70, 0.09)], m_main, 0.12),
        ("Bang_L1", [(-0.08, 1.41, 0.14, 1.48), (-0.18, 1.20, 0.55, 1.28), (-0.22, 0.92, 0.71, 0.78), (-0.10, 0.66, 0.71, 0.09)], m_hi, 0.04),
        ("Bang_C0", [(0.02, 1.42, 0.14, 1.50), (0.04, 1.22, 0.56, 1.30), (0.01, 0.92, 0.72, 0.82), (-0.05, 0.72, 0.71, 0.08)], m_hi, 0.0),
        # Signature 3 uneven locks above right brow: medium, long, short!
        ("Bang_R1", [(0.13, 1.40, 0.14, 1.44), (0.24, 1.18, 0.54, 1.26), (0.26, 0.86, 0.70, 0.78), (0.18, 0.62, 0.70, 0.09)], m_hi, -0.08),
        ("Bang_R2", [(0.26, 1.37, 0.15, 1.46), (0.42, 1.13, 0.53, 1.30), (0.45, 0.82, 0.69, 0.82), (0.37, 0.54, 0.69, 0.09)], m_main, -0.16),
        ("Bang_R3", [(0.38, 1.33, 0.16, 1.36), (0.56, 1.10, 0.45, 1.22), (0.63, 0.82, 0.61, 0.78), (0.60, 0.52, 0.63, 0.10)], m_sh, -0.24),
    ]
    for ln, pts, mat, tw in bangs:
        add_lock(gb, f"{name}_{ln}", pts, mat, hair, twist_rad=tw, width_scale=1.08)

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
    """Temple-wrapped clean swept hair with zero bare temple strip or forehead bleed."""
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
        tip_y = 0.84 if not spiky else 0.78
        pts = [
            (x0 * 0.70, top_y, 0.12, 1.36),
            (x0 * 1.05, 1.18, 0.48, 1.20),
            (x0 * 1.10, tip_y + 0.16, 0.66, 0.74),
            (x0 * 0.98, tip_y, 0.67, 0.10),
        ]
        add_lock(gb, f"{name}_Front_{i}", pts, m_hi if i == 2 else m_main, hair, width_scale=1.14)
    # Dedicated temple side locks to eliminate any bare skin gap!
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        sl = [
            (f"Side_{sname}_1", [(side * 0.40, 1.22, 0.04, 1.38), (side * 0.65, 0.96, 0.18, 1.18), (side * 0.67, 0.66, 0.22, 0.72), (side * 0.62, 0.42, 0.20, 0.10)], m_main),
            (f"Side_{sname}_2", [(side * 0.42, 1.12, -0.14, 1.40), (side * 0.68, 0.84, -0.18, 1.24), (side * 0.71, 0.52, -0.22, 0.76), (side * 0.68, 0.34, -0.22, 0.10)], m_sh),
        ]
        for ln, pts, mat in sl:
            add_lock(gb, f"{name}_{ln}", pts, mat, hair, twist_rad=side * 0.18, width_scale=1.10)
    for i in range(7):
        u = (i / 6.0) * 2.0 - 1.0
        bx, bz = u * 0.58, -0.62 + abs(u) * 0.12
        pts = [
            (bx * 0.55, 1.22, -0.18, 1.34),
            (bx * 0.94, 0.88, bz + 0.05, 1.24),
            (bx * 1.02, 0.48, bz - 0.02, 0.80),
            (bx * 1.00, 0.26, bz - 0.04, 0.12),
        ]
        add_lock(gb, f"{name}_Back_{i}", pts, m_main if i % 2 == 0 else m_sh, hair, width_scale=1.18)


def add_hunter_insignia(gb, name, parent, m_outer, m_inner, pos, scale=1.0):
    """Shared Guild Hunter Insignia geometry worn by BOTH Gary (dull/mended) and Briggs (polished gold)."""
    grp = gb.add_node(f"{name}_Badge", parent=parent, translation=pos, scale=(scale, scale, scale))
    # Outer diamond plate
    outer = gb.add_mesh(f"{name}_BadgeOuter", make_beveled_box(0.36, 0.36, 0.06, 0.015, 2), m_outer)
    gb.add_node(f"{name}_BadgeOuter", parent=grp, mesh_idx=outer, rotation_euler=(0.0, 0.0, 0.785))
    # Inner vertical bar crest
    inner = gb.add_mesh(f"{name}_BadgeInner", make_beveled_box(0.08, 0.24, 0.08, 0.012, 2), m_inner)
    gb.add_node(f"{name}_BadgeInner", parent=grp, mesh_idx=inner, translation=(0.0, 0.0, 0.015))
    cross = gb.add_mesh(f"{name}_BadgeCross", make_beveled_box(0.20, 0.06, 0.08, 0.010, 2), m_inner)
    gb.add_node(f"{name}_BadgeCross", parent=grp, mesh_idx=cross, translation=(0.0, 0.03, 0.015))
    return grp


# ==============================================================================
# 9 CHARACTER MODELS
# ==============================================================================
def build_hero_hunter():
    name = "HeroHunter"
    gb = GLBBuilder(name)
    m_shirt = gb.add_material(f"{name}_Shirt", (38, 42, 48), roughness=0.78)
    m_jacket = gb.add_material(f"{name}_Jacket", (86, 92, 98), roughness=0.82)          # #565C62
    m_jacket_rub = gb.add_material(f"{name}_JacketRub", (104, 110, 116), roughness=0.52)  # smoother pack-rub patch
    m_jacket_dark = gb.add_material(f"{name}_JacketTear", (52, 56, 62), roughness=0.88)
    m_pants = gb.add_material(f"{name}_Pants", (34, 38, 46), roughness=0.80)
    m_boot = gb.add_material(f"{name}_Boot", (44, 36, 32), roughness=0.68)
    m_sole = gb.add_material(f"{name}_Sole", (22, 20, 20), roughness=0.85)
    m_strap = gb.add_material(f"{name}_Strap", (80, 56, 38), roughness=0.74)
    m_brass_dull = gb.add_material(f"{name}_DullBrass", (148, 124, 72), roughness=0.58, metallic=0.62)
    m_dull_in = gb.add_material(f"{name}_DullCrest", (82, 70, 52), roughness=0.68, metallic=0.45)
    m_stitch = gb.add_material(f"{name}_RepairStitch", (226, 218, 198), roughness=0.85)  # contrasting pale repair stitches!

    rig = build_base_r6_v5(
        gb, name, skin_255=(236, 198, 170), face_path=os.path.join(FACE_DIR, "hero_tired.png"),
        torso_mat=m_shirt, sleeve_mat=m_jacket, pants_mat=m_pants,
        shoe_mat=m_boot, sole_mat=m_sole, tall=1.00, shoulder_w=0.92,
    )
    torso, head, arm_l, arm_r = rig["torso"], rig["head"], rig["arm_l"], rig["arm_r"]

    # Open weathered slate hunter jacket lapels + asymmetrical torn outer hem
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        panel = gb.add_mesh(f"{name}_JktPanel_{sname}", make_beveled_box(0.68, 1.94, 0.14, 0.03, 2), m_jacket)
        gb.add_node(f"{name}_JktPanel_{sname}", parent=torso, mesh_idx=panel, translation=(side * 0.58, 0.98, 0.49))
        tear = gb.add_mesh(f"{name}_Tear_{sname}", make_beveled_box(0.56, 0.36 if side < 0 else 0.22, 0.13, 0.02, 2), m_jacket_dark)
        gb.add_node(f"{name}_Tear_{sname}", parent=torso, mesh_idx=tear, translation=(side * 0.58, -0.14, 0.48))
        cuff = gb.add_mesh(f"{name}_Cuff_{sname}", make_beveled_box(1.00, 0.14, 1.00, 0.02, 2), m_jacket_dark)
        gb.add_node(f"{name}_Cuff_{sname}", parent=arm_l if side < 0 else arm_r, mesh_idx=cuff, translation=(0.0, -1.14, 0.0))

    # Smoother worn patch where pack strap rubs right shoulder (+X side!)
    rub = gb.add_mesh(f"{name}_RubPatch", make_beveled_box(0.54, 0.44, 0.16, 0.02, 2), m_jacket_rub)
    gb.add_node(f"{name}_RubPatch", parent=torso, mesh_idx=rub, translation=(0.56, 1.66, 0.49))

    # Rumpled jacket collar & diagonal backpack shoulder strap
    collar = gb.add_mesh(f"{name}_Collar", make_beveled_box(1.48, 0.26, 0.20, 0.04, 2), m_jacket_dark)
    gb.add_node(f"{name}_Collar", parent=torso, mesh_idx=collar, translation=(0.0, 2.04, -0.44), rotation_euler=(-0.22, 0.0, 0.0))
    strap = gb.add_mesh(f"{name}_PackStrap", make_beveled_box(0.22, 2.22, 1.18, 0.02, 2), m_strap)
    gb.add_node(f"{name}_PackStrap", parent=torso, mesh_idx=strap, translation=(0.04, 1.02, 0.02), rotation_euler=(0.0, 0.0, -0.42))

    # Insert A Hero Detail: Brass strap buckle + 2 contrasting pale repair stitches + matching dull hunter badge!
    buckle_grp = gb.add_node(f"{name}_StrapBuckle", parent=torso, translation=(0.36, 1.38, 0.62), rotation_euler=(0.0, 0.0, -0.42))
    bk_frame = gb.add_mesh(f"{name}_BuckleFrame", make_beveled_box(0.28, 0.24, 0.06, 0.015, 2), m_brass_dull)
    gb.add_node(f"{name}_BuckleFrame", parent=buckle_grp, mesh_idx=bk_frame)
    bk_tongue = gb.add_mesh(f"{name}_BuckleTongue", make_beveled_box(0.05, 0.22, 0.08, 0.01, 2), m_brass_dull)
    gb.add_node(f"{name}_BuckleTongue", parent=buckle_grp, mesh_idx=bk_tongue, translation=(0.0, 0.02, 0.01))

    # Two uneven contrasting pale repair stitches holding the strained strap right below/above buckle!
    st_g = gb.add_mesh(f"{name}_StitchGeo", make_beveled_box(0.24, 0.042, 0.06, 0.008, 2), m_stitch)
    gb.add_node(f"{name}_Stitch_0", parent=buckle_grp, mesh_idx=st_g, translation=(0.01, -0.17, 0.01), rotation_euler=(0.0, 0.0, 0.14))
    gb.add_node(f"{name}_Stitch_1", parent=buckle_grp, mesh_idx=st_g, translation=(-0.02, -0.25, 0.01), rotation_euler=(0.0, 0.0, -0.11))

    # Matching dull hunter insignia just above the buckle!
    add_hunter_insignia(gb, name, torso, m_brass_dull, m_dull_in, pos=(0.56, 1.66, 0.60), scale=0.82)

    belt = gb.add_mesh(f"{name}_Belt", make_beveled_box(1.94, 0.16, 1.08, 0.02, 2), m_strap)
    gb.add_node(f"{name}_Belt", parent=torso, mesh_idx=belt, translation=(0.0, 0.14, 0.0))

    add_messy_black_hero_hair(gb, name, head)
    save_glb(gb, "hero_hunter.glb", check_ground=True)


def build_hero_martial():
    name = "HeroMartial"
    gb = GLBBuilder(name)
    m_robe = gb.add_material(f"{name}_Robe", (24, 42, 78), roughness=0.56)          # #182A4E
    m_robe_dark = gb.add_material(f"{name}_RobeDark", (14, 24, 48), roughness=0.66)
    m_trim = gb.add_material(f"{name}_Trim", (184, 202, 226), roughness=0.30, metallic=0.45)  # bright silver cuff & lapel trim
    m_sash = gb.add_material(f"{name}_Sash", (196, 210, 228), roughness=0.45)
    m_wrap = gb.add_material(f"{name}_Wrap", (222, 212, 194), roughness=0.82)       # warm cotton wraps (darkened in training!)
    m_boot = gb.add_material(f"{name}_Boot", (22, 24, 34), roughness=0.48)
    m_sole = gb.add_material(f"{name}_Sole", (14, 16, 22), roughness=0.75)

    rig = build_base_r6_v5(
        gb, name, skin_255=(236, 198, 170), face_path=os.path.join(FACE_DIR, "hero_calm.png"),
        torso_mat=m_robe, sleeve_mat=m_robe, pants_mat=m_robe_dark,
        shoe_mat=m_boot, sole_mat=m_sole, tall=1.02, shoulder_w=0.96,
    )
    torso, head, arm_l, arm_r = rig["torso"], rig["head"], rig["arm_l"], rig["arm_r"]

    # Crossed martial V-collar with darker inner fold + gleaming silver trim
    lap_l = gb.add_mesh(f"{name}_LapelL", make_beveled_box(0.24, 1.85, 0.14, 0.02, 2), m_trim)
    gb.add_node(f"{name}_LapelL", parent=torso, mesh_idx=lap_l, translation=(-0.18, 1.12, 0.50), rotation_euler=(0.0, 0.0, -0.34))
    lap_r = gb.add_mesh(f"{name}_LapelR", make_beveled_box(0.26, 1.85, 0.15, 0.02, 2), m_robe_dark)
    gb.add_node(f"{name}_LapelR", parent=torso, mesh_idx=lap_r, translation=(0.20, 1.12, 0.48), rotation_euler=(0.0, 0.0, 0.34))

    # Wide martial waist sash + raised overlap at sash knot + articulated trailing ribbon
    sash = gb.add_mesh(f"{name}_Sash", make_beveled_box(2.04, 0.34, 1.12, 0.04, 2), m_sash)
    gb.add_node(f"{name}_Sash", parent=torso, mesh_idx=sash, translation=(0.0, 0.22, 0.0))
    overlap = gb.add_mesh(f"{name}_SashOverlap", make_beveled_box(0.56, 0.38, 0.16, 0.04, 2), m_sash)
    gb.add_node(f"{name}_SashOverlap", parent=torso, mesh_idx=overlap, translation=(0.14, 0.22, 0.54), rotation_euler=(0.0, 0.0, -0.10))
    knot = gb.add_mesh(f"{name}_SashKnot", make_beveled_box(0.32, 0.28, 0.20, 0.04, 2), m_trim)
    gb.add_node(f"{name}_SashKnot", parent=torso, mesh_idx=knot, translation=(0.24, 0.18, 0.59))
    sash_piv = gb.add_node(f"{name}_SashPivot", parent=torso, translation=(0.26, 0.12, 0.58))
    ribbon = gb.add_mesh(f"{name}_SashRibbon", make_beveled_box(0.22, 1.14, 0.07, 0.02, 2), m_sash)
    gb.add_node(f"{name}_SashRibbon", parent=sash_piv, mesh_idx=ribbon, translation=(0.0, -0.56, 0.0))

    # Flowing split lower martial robe skirts + silver cuff trim clear of palms (06B sun glint & 11B catch!)
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        sk = gb.add_mesh(f"{name}_ClothSkirt_{sname}", make_beveled_box(0.84, 1.48, 0.13, 0.03, 2), m_robe)
        gb.add_node(f"{name}_ClothSkirt_{sname}", parent=torso, mesh_idx=sk, translation=(side * 0.56, -0.68, 0.48))
        hem = gb.add_mesh(f"{name}_ClothHem_{sname}", make_beveled_box(0.86, 0.09, 0.15, 0.015, 2), m_trim)
        gb.add_node(f"{name}_ClothHem_{sname}", parent=torso, mesh_idx=hem, translation=(side * 0.56, -1.39, 0.48))
        arm = arm_l if side < 0 else arm_r
        gaunt = gb.add_mesh(f"{name}_Gaunt_{sname}", make_beveled_box(1.01, 0.42, 1.01, 0.03, 2), m_wrap)
        gb.add_node(f"{name}_Gaunt_{sname}", parent=arm, mesh_idx=gaunt, translation=(0.0, -0.96, 0.0))
        ctrim = gb.add_mesh(f"{name}_CuffTrim_{sname}", make_beveled_box(1.04, 0.09, 1.04, 0.015, 2), m_trim)
        gb.add_node(f"{name}_CuffTrim_{sname}", parent=arm, mesh_idx=ctrim, translation=(0.0, -0.74, 0.0))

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
    m_armor = gb.add_material(f"{name}_Armor", (48, 54, 68), roughness=0.32, metallic=0.65)    # #303644
    m_gold = gb.add_material(f"{name}_Gold", (218, 174, 62), roughness=0.22, metallic=0.88)    # #DAAE3E
    m_gold_in = gb.add_material(f"{name}_GoldDark", (142, 108, 32), roughness=0.30, metallic=0.80)
    m_strap = gb.add_material(f"{name}_Strap", (42, 32, 26), roughness=0.68)
    m_pants = gb.add_material(f"{name}_Pants", (24, 28, 38), roughness=0.65)
    m_boot = gb.add_material(f"{name}_Boot", (18, 20, 26), roughness=0.40)

    rig = build_base_r6_v5(
        gb, name, skin_255=(232, 192, 162), face_path=os.path.join(FACE_DIR, "briggs_sneer.png"),
        torso_mat=m_armor, sleeve_mat=m_coat, pants_mat=m_pants,
        shoe_mat=m_boot, sole_mat=m_boot, tall=1.06, shoulder_w=1.10,
    )
    add_tiered_pauldrons(gb, name, rig["torso"], m_armor, m_gold, tiers=2, both_sides=True)
    chest = gb.add_mesh(f"{name}_Chest", make_beveled_box(1.90, 1.24, 0.20, 0.04, 2), m_armor)
    gb.add_node(f"{name}_Chest", parent=rig["torso"], mesh_idx=chest, translation=(0.0, 1.32, 0.46))
    # Matching polished hunter insignia identical to Gary's (Insert A contrast!)
    add_hunter_insignia(gb, name, rig["torso"], m_gold, m_gold_in, pos=(0.0, 1.42, 0.59), scale=1.05)
    # Articulated shoulder strap that loosens on left side after street attack (13A/14A!)
    strap_piv = gb.add_node(f"{name}_LooseStrapPivot", parent=rig["torso"], translation=(-0.65, 1.88, 0.52))
    strap = gb.add_mesh(f"{name}_ChestStrap", make_beveled_box(0.16, 1.65, 0.08, 0.02, 2), m_strap)
    gb.add_node(f"{name}_ChestStrap", parent=strap_piv, mesh_idx=strap, translation=(0.0, -0.82, 0.0))

    add_short_swept_hair(gb, name, rig["head"], (58, 38, 26), (92, 62, 42), (34, 22, 16), spiky=True)
    save_glb(gb, "hunter_leader.glb", check_ground=True)


def build_hunter_bully():
    name = "HunterBully"
    gb = GLBBuilder(name)
    m_vest = gb.add_material(f"{name}_Vest", (66, 74, 58), roughness=0.66)
    m_patch = gb.add_material(f"{name}_VestPatch", (48, 54, 42), roughness=0.82)
    m_sleeve = gb.add_material(f"{name}_Sleeve", (38, 40, 44), roughness=0.72)
    m_pants = gb.add_material(f"{name}_Pants", (42, 44, 48), roughness=0.74)
    m_boot = gb.add_material(f"{name}_Boot", (32, 26, 22), roughness=0.55)
    m_scarf = gb.add_material(f"{name}_Scarf", (152, 44, 40), roughness=0.72)

    rig = build_base_r6_v5(
        gb, name, skin_255=(234, 194, 164), face_path=os.path.join(FACE_DIR, "bully_mock.png"),
        torso_mat=m_vest, sleeve_mat=m_sleeve, pants_mat=m_pants,
        shoe_mat=m_boot, sole_mat=m_boot, tall=1.01, shoulder_w=1.00,
    )
    scarf = gb.add_mesh(f"{name}_Scarf", make_beveled_box(1.42, 0.24, 1.08, 0.06, 2), m_scarf)
    gb.add_node(f"{name}_Scarf", parent=rig["torso"], mesh_idx=scarf, translation=(0.0, 2.02, 0.02))
    knot = gb.add_mesh(f"{name}_ScarfKnot", make_beveled_box(0.32, 0.34, 0.20, 0.05, 2), m_scarf)
    gb.add_node(f"{name}_ScarfKnot", parent=rig["torso"], mesh_idx=knot, translation=(0.24, 1.78, 0.56), rotation_euler=(0.0, 0.0, -0.18))
    patch = gb.add_mesh(f"{name}_VestPatch", make_beveled_box(0.56, 0.48, 0.06, 0.015, 2), m_patch)
    gb.add_node(f"{name}_VestPatch", parent=rig["torso"], mesh_idx=patch, translation=(-0.44, 0.72, 0.52))
    add_short_swept_hair(gb, name, rig["head"], (108, 72, 44), (144, 100, 62), (72, 46, 28), spiky=False)
    save_glb(gb, "hunter_bully.glb", check_ground=True)


def build_employer_boss():
    name = "EmployerBoss"
    gb = GLBBuilder(name)
    m_suit = gb.add_material(f"{name}_Suit", (34, 38, 44), roughness=0.52)
    m_shirt = gb.add_material(f"{name}_Shirt", (236, 238, 242), roughness=0.55)
    m_tie = gb.add_material(f"{name}_Tie", (162, 26, 32), roughness=0.42)
    m_shoe = gb.add_material(f"{name}_Shoe", (16, 16, 20), roughness=0.22, metallic=0.18)

    rig = build_base_r6_v5(
        gb, name, skin_255=(230, 192, 166), face_path=os.path.join(FACE_DIR, "boss_sneer.png"),
        torso_mat=m_suit, sleeve_mat=m_suit, pants_mat=m_suit,
        shoe_mat=m_shoe, sole_mat=m_shoe, tall=1.04, shoulder_w=1.06,
    )
    shirt_v = gb.add_mesh(f"{name}_ShirtV", make_beveled_box(0.56, 0.88, 0.08, 0.02, 2), m_shirt)
    gb.add_node(f"{name}_ShirtV", parent=rig["torso"], mesh_idx=shirt_v, translation=(0.0, 1.54, 0.51))
    tie = gb.add_mesh(f"{name}_Tie", make_beveled_box(0.18, 1.28, 0.09, 0.02, 2), m_tie)
    gb.add_node(f"{name}_Tie", parent=rig["torso"], mesh_idx=tie, translation=(0.0, 1.22, 0.55))
    # Rigid white dress cuffs
    cuff_g = gb.add_mesh(f"{name}_CuffGeo", make_beveled_box(0.98, 0.14, 0.98, 0.02, 2), m_shirt)
    gb.add_node(f"{name}_Cuff_L", parent=rig["arm_l"], mesh_idx=cuff_g, translation=(0.0, -1.24, 0.0))
    gb.add_node(f"{name}_Cuff_R", parent=rig["arm_r"], mesh_idx=cuff_g, translation=(0.0, -1.24, 0.0))
    add_short_swept_hair(gb, name, rig["head"], (58, 62, 70), (88, 94, 104), (36, 38, 44), spiky=False)
    save_glb(gb, "employer_boss.glb", check_ground=True)


def build_noble_guard():
    name = "NobleGuard"
    gb = GLBBuilder(name)
    m_armor = gb.add_material(f"{name}_Armor", (42, 46, 54), roughness=0.38, metallic=0.58)
    m_red = gb.add_material(f"{name}_Red", (146, 28, 30), roughness=0.54)
    m_brass = gb.add_material(f"{name}_Brass", (196, 158, 68), roughness=0.30, metallic=0.78)
    m_pants = gb.add_material(f"{name}_Pants", (28, 30, 36), roughness=0.70)
    m_boot = gb.add_material(f"{name}_Boot", (20, 20, 24), roughness=0.52)

    rig = build_base_r6_v5(
        gb, name, skin_255=(228, 188, 158), face_path=os.path.join(FACE_DIR, "guard_scowl.png"),
        torso_mat=m_armor, sleeve_mat=m_red, pants_mat=m_pants,
        shoe_mat=m_boot, sole_mat=m_boot, tall=1.05, shoulder_w=1.08,
    )
    add_tiered_pauldrons(gb, name, rig["torso"], m_red, m_brass, tiers=2, both_sides=True)
    # Shorter squared guard helm + red headband + small brass front plates (per direction.md!)
    helm = gb.add_mesh(f"{name}_Helm", make_beveled_box(1.36, 0.44, 1.36, 0.12, 2), m_armor)
    gb.add_node(f"{name}_Helm", parent=rig["head"], mesh_idx=helm, translation=(0.0, 1.18, -0.02))
    band = gb.add_mesh(f"{name}_RedBand", make_beveled_box(1.40, 0.12, 1.40, 0.03, 2), m_red)
    gb.add_node(f"{name}_RedBand", parent=rig["head"], mesh_idx=band, translation=(0.0, 1.02, -0.02))
    plate = gb.add_mesh(f"{name}_BrassPlate", make_beveled_box(0.32, 0.22, 0.08, 0.02, 2), m_brass)
    gb.add_node(f"{name}_BrassPlate", parent=rig["head"], mesh_idx=plate, translation=(0.0, 1.16, 0.68))
    chest_p = gb.add_mesh(f"{name}_ChestBrass", make_beveled_box(0.42, 0.24, 0.08, 0.02, 2), m_brass)
    gb.add_node(f"{name}_ChestBrass", parent=rig["torso"], mesh_idx=chest_p, translation=(0.0, 1.44, 0.54))
    save_glb(gb, "noble_guard.glb", check_ground=True)


def build_red_master():
    name = "RedMaster"
    gb = GLBBuilder(name)
    m_red = gb.add_material(f"{name}_RedRobe", (142, 22, 26), roughness=0.56)          # #8E161A
    m_dark = gb.add_material(f"{name}_DarkRed", (82, 12, 16), roughness=0.66)
    m_gold = gb.add_material(f"{name}_GoldTrim", (214, 170, 74), roughness=0.30, metallic=0.64)
    m_white = gb.add_material(f"{name}_WhiteHair", (238, 240, 246), roughness=0.44)
    m_boot = gb.add_material(f"{name}_Boot", (30, 22, 20), roughness=0.64)
    m_scuff = gb.add_material(f"{name}_BootScuff", (76, 66, 58), roughness=0.88)       # scuffed grit for Insert D!

    rig = build_base_r6_v5(
        gb, name, skin_255=(224, 186, 158), face_path=os.path.join(FACE_DIR, "master_wise.png"),
        torso_mat=m_red, sleeve_mat=m_red, pants_mat=m_dark,
        shoe_mat=m_boot, sole_mat=m_boot, tall=1.03, shoulder_w=0.98,
    )
    torso, head = rig["torso"], rig["head"]
    # Weighted crimson skirt with narrow gold border along bottom (visible sliver in Insert D!)
    sk = gb.add_mesh(f"{name}_Skirt", make_beveled_box(2.14, 1.56, 1.16, 0.04, 2), m_red)
    gb.add_node(f"{name}_Skirt", parent=torso, mesh_idx=sk, translation=(0.0, -0.74, 0.0))
    gold_hem = gb.add_mesh(f"{name}_GoldHem", make_beveled_box(2.18, 0.09, 1.20, 0.02, 2), m_gold)
    gb.add_node(f"{name}_GoldHem", parent=torso, mesh_idx=gold_hem, translation=(0.0, -1.50, 0.0))
    sash = gb.add_mesh(f"{name}_Sash", make_beveled_box(2.16, 0.28, 1.18, 0.03, 2), m_gold)
    gb.add_node(f"{name}_Sash", parent=torso, mesh_idx=sash, translation=(0.0, 0.20, 0.0))
    # Scuffed boot toe caps for Insert D close-up
    scuff_g = gb.add_mesh(f"{name}_ScuffGeo", make_beveled_box(1.01, 0.14, 0.36, 0.02, 2), m_scuff)
    gb.add_node(f"{name}_BootScuff_L", parent=rig["leg_l"], mesh_idx=scuff_g, translation=(0.0, -1.78, 0.42))
    gb.add_node(f"{name}_BootScuff_R", parent=rig["leg_r"], mesh_idx=scuff_g, translation=(0.0, -1.78, 0.42))
    # Clean white hair silhouette + topknot + gold pin
    cap_geo = gb.add_mesh(
        f"{name}_ScalpCapGeo",
        make_molded_scalp_dome(rx=0.73, ry=0.60, rz=0.73, face_clamp_z=0.14, face_clamp_y=0.30, temple_wrap=0.46),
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
    m_iron = gb.add_material(f"{name}_Iron", (38, 42, 50), roughness=0.32, metallic=0.76)
    m_crimson = gb.add_material(f"{name}_Crimson", (142, 22, 26), roughness=0.54)
    m_steel = gb.add_material(f"{name}_Steel", (166, 174, 188), roughness=0.22, metallic=0.90)
    m_boot = gb.add_material(f"{name}_Boot", (22, 22, 28), roughness=0.40)

    rig = build_base_r6_v5(
        gb, name, skin_255=(222, 180, 152), face_path=os.path.join(FACE_DIR, "captain_laugh.png"),
        torso_mat=m_iron, sleeve_mat=m_iron, pants_mat=m_iron,
        shoe_mat=m_boot, sole_mat=m_boot, tall=1.10, shoulder_w=1.18,
    )
    torso, head = rig["torso"], rig["head"]
    add_tiered_pauldrons(gb, name, torso, m_iron, m_steel, tiers=3, both_sides=True)
    # Torn battle cape + steel chest edge (gives cold glint for 11D -> 12A visual match!)
    cape = gb.add_mesh(f"{name}_ClothCape", make_beveled_box(2.30, 3.10, 0.10, 0.02, 2), m_crimson)
    gb.add_node(f"{name}_ClothCape", parent=torso, mesh_idx=cape, translation=(0.0, 0.36, -0.62), rotation_euler=(0.12, 0.0, 0.0))
    trim = gb.add_mesh(f"{name}_ChestEdge", make_beveled_box(1.96, 0.10, 0.12, 0.02, 2), m_steel)
    gb.add_node(f"{name}_ChestEdge", parent=torso, mesh_idx=trim, translation=(0.0, 1.84, 0.52))
    # Warlord iron helmet seated HIGH so brow stays 100% open in 11D + twin steel points + crimson inset!
    helm = gb.add_mesh(f"{name}_Helm", make_beveled_box(1.34, 0.50, 1.34, 0.12, 2), m_iron)
    gb.add_node(f"{name}_Helm", parent=head, mesh_idx=helm, translation=(0.0, 1.18, -0.02))
    inset = gb.add_mesh(f"{name}_HelmInset", make_beveled_box(0.44, 0.28, 0.08, 0.02, 2), m_crimson)
    gb.add_node(f"{name}_HelmInset", parent=head, mesh_idx=inset, translation=(0.0, 1.18, 0.67))
    horn_g = gb.add_mesh(f"{name}_HelmPoint", make_crown_spire(0.14, 0.72, segs=6), m_steel)
    for s in (-1.0, 1.0):
        gb.add_node(f"{name}_HelmPoint_{'L' if s<0 else 'R'}", parent=head, mesh_idx=horn_g,
                    translation=(s * 0.56, 1.50, 0.12), rotation_euler=(0.24, 0.0, -s * 0.50))
    save_glb(gb, "enemy_captain.glb", check_ground=True)


def build_towering_monster():
    """
    Rebuilt Towering Monster per direction.md (7.700 W x 10.656 H x 4.601 D, Torso Y=3.40):
      - Charcoal #14161E shell + 3 violet-black #282434 dorsal ridges
      - 4 cleanly separated angled red-orange predator eyes (readable at phone size!)
      - Twin swept horns with right horn visibly worn/chipped at tip for orientation
      - Dark mouth cavity + 2 pale corner fang teeth on articulated Jaw
      - 3 claws per arm (1.05 long) with dark roots and pale worn tips
      - Recessed dark CoreSocket + toggleable glowing gold ChestCore
    """
    name = "ToweringMonster"
    gb = GLBBuilder(name)
    m_shell = gb.add_material(f"{name}_Shell", (20, 22, 30), roughness=0.44, metallic=0.38)       # #14161E
    m_ridge = gb.add_material(f"{name}_Ridge", (40, 36, 52), roughness=0.36, metallic=0.52)       # #282434
    m_bevel = gb.add_material(f"{name}_Bevel", (66, 68, 82), roughness=0.38, metallic=0.58)
    m_mouth = gb.add_material(f"{name}_MouthDark", (6, 5, 8), roughness=0.95)
    m_tooth = gb.add_material(f"{name}_Tooth", (218, 212, 198), roughness=0.35)
    m_eye = gb.add_material(f"{name}_Eye", (255, 76, 26), roughness=0.10, emissive255=(255, 88, 24), emissive_scale=1.0)
    m_socket = gb.add_material(f"{name}_SocketDark", (12, 11, 16), roughness=0.82, metallic=0.35)
    m_core = gb.add_material(f"{name}_Core", (255, 196, 56), roughness=0.14, emissive255=(255, 180, 40), emissive_scale=0.95)
    m_claw_root = gb.add_material(f"{name}_ClawRoot", (36, 34, 42), roughness=0.60, metallic=0.35)
    m_claw_tip = gb.add_material(f"{name}_ClawTip", (206, 198, 186), roughness=0.28, metallic=0.55)

    root = gb.add_node(name)
    # Heavy legs & feet (soleMinY == 0.0000, ankle separation 2.90!)
    leg_g = gb.add_mesh(f"{name}_LegGeo", make_beveled_box(1.55, 3.20, 1.75, 0.18, 2), m_shell)
    foot_g = gb.add_mesh(f"{name}_FootGeo", make_beveled_box(1.85, 0.56, 2.30, 0.12, 2), m_ridge)
    toe_g = gb.add_mesh(f"{name}_ToeClawGeo", make_beveled_box(0.28, 0.24, 0.56, 0.08, 2), m_claw_tip)
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        leg = gb.add_node(f"{name}_Leg_{sname}", parent=root, translation=(side * 1.45, 3.48, 0.0))
        gb.add_node(f"{name}_LegM_{sname}", parent=leg, mesh_idx=leg_g, translation=(0.0, -1.60, 0.0))
        gb.add_node(f"{name}_Foot_{sname}", parent=leg, mesh_idx=foot_g, translation=(0.0, -3.20, 0.24))
        for k in (-0.54, 0.0, 0.54):
            gb.add_node(f"{name}_Toe_{sname}_{k}", parent=leg, mesh_idx=toe_g,
                        translation=(k, -3.28, 1.46), rotation_euler=(0.12, 0.0, 0.0))

    # Massive armored torso at authored Y=3.40 (4.80 x 4.10 x 3.10)
    torso = gb.add_node(f"{name}_Torso", parent=root, translation=(0.0, 3.40, 0.0))
    body_g = gb.add_mesh(f"{name}_BodyGeo", make_beveled_box(4.80, 4.10, 3.10, 0.34, 2), m_shell)
    gb.add_node(f"{name}_Body", parent=torso, mesh_idx=body_g, translation=(0.0, 2.05, 0.0))
    # Worn armored breastplate bevel edges so torso reads in grayscale!
    plate_g = gb.add_mesh(f"{name}_BreastPlate", make_beveled_box(4.20, 1.55, 0.32, 0.10, 2), m_bevel)
    gb.add_node(f"{name}_BreastPlate", parent=torso, mesh_idx=plate_g, translation=(0.0, 1.35, 1.44))
    # 3 violet-black dorsal spine ridges
    spike_g = gb.add_mesh(f"{name}_Spike", make_crown_spire(0.42, 1.65, segs=5), m_ridge)
    for i, (sy, sz) in enumerate([(4.10, -0.40), (3.50, -1.30), (2.40, -1.50)]):
        gb.add_node(f"{name}_BackSpike_{i}", parent=torso, mesh_idx=spike_g,
                    translation=(0.0, sy, sz), rotation_euler=(-0.65, 0.0, 0.0))
    # Recessed dark chest socket + separate glowing gold diamond core (1.12 x 1.12 x 0.72)
    sock_g = gb.add_mesh(f"{name}_SocketGeo", make_beveled_box(1.26, 1.26, 0.40, 0.14, 2), m_socket)
    gb.add_node(f"{name}_CoreSocket", parent=torso, mesh_idx=sock_g, translation=(0.0, 2.25, 1.40), rotation_euler=(0.0, 0.0, 0.785))
    core_g = gb.add_mesh(f"{name}_CoreGeo", make_beveled_box(1.12, 1.12, 0.72, 0.24, 2), m_core)
    gb.add_node(f"{name}_ChestCore", parent=torso, mesh_idx=core_g, translation=(0.0, 2.25, 1.48), rotation_euler=(0.0, 0.0, 0.785))

    # Huge clawed arms (1.50 x 4.20 x 1.65) with dark claw roots + pale worn tips (1.05 long!)
    arm_g = gb.add_mesh(f"{name}_ArmGeo", make_beveled_box(1.50, 4.20, 1.65, 0.22, 2), m_shell)
    c_root_g = gb.add_mesh(f"{name}_ClawRootGeo", make_cylinder(0.20, 0.14, 0.42, segs=5), m_claw_root)
    c_tip_g = gb.add_mesh(f"{name}_ClawTipGeo", make_crown_spire(0.15, 0.72, segs=4), m_claw_tip)
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        arm = gb.add_node(f"{name}_Arm_{sname}", parent=torso, translation=(side * 3.10, 3.45, 0.25))
        gb.add_node(f"{name}_ArmM_{sname}", parent=arm, mesh_idx=arm_g, translation=(0.0, -1.90, 0.0))
        for k in (-0.44, 0.0, 0.44):
            gb.add_node(f"{name}_ClawRoot_{sname}_{k}", parent=arm, mesh_idx=c_root_g,
                        translation=(k, -4.08, 0.28), rotation_euler=(0.22, 0.0, 0.0))
            gb.add_node(f"{name}_ClawTip_{sname}_{k}", parent=arm, mesh_idx=c_tip_g,
                        translation=(k, -4.55, 0.40), rotation_euler=(math.pi + 0.22, 0.0, 0.0))

    # Horned beast skull (2.55 x 1.85 x 2.45) + articulated jaw + 2 pale corner teeth + 4 clear eyes
    head = gb.add_node(f"{name}_Head", parent=torso, translation=(0.0, 4.15, 0.95))
    skull_g = gb.add_mesh(f"{name}_Skull", make_beveled_box(2.55, 1.85, 2.45, 0.28, 2), m_shell)
    gb.add_node(f"{name}_Skull", parent=head, mesh_idx=skull_g, translation=(0.0, 0.85, 0.15))
    mouth_g = gb.add_mesh(f"{name}_MouthCavity", make_beveled_box(1.90, 0.46, 1.65, 0.06, 2), m_mouth)
    gb.add_node(f"{name}_MouthCavity", parent=head, mesh_idx=mouth_g, translation=(0.0, 0.10, 0.56))
    # Two pale upper corner fangs
    tooth_g = gb.add_mesh(f"{name}_ToothGeo", make_crown_spire(0.11, 0.34, segs=4), m_tooth)
    for s in (-1.0, 1.0):
        gb.add_node(f"{name}_Tooth_{'L' if s<0 else 'R'}", parent=head, mesh_idx=tooth_g,
                    translation=(s * 0.72, 0.04, 1.24), rotation_euler=(math.pi, 0.0, 0.0))
    # Articulated Jaw (2.05 x 0.56 x 1.95)
    jaw = gb.add_node(f"{name}_Jaw", parent=head, translation=(0.0, 0.12, 0.35))
    jaw_g = gb.add_mesh(f"{name}_JawGeo", make_beveled_box(2.05, 0.56, 1.95, 0.12, 2), m_ridge)
    gb.add_node(f"{name}_JawM", parent=jaw, mesh_idx=jaw_g, translation=(0.0, -0.22, 0.32))
    # 4 distinctly separated angled predator eyes (wide gap between lower and upper pairs!)
    eye_g = gb.add_mesh(f"{name}_EyeGeo", make_beveled_box(0.40, 0.18, 0.18, 0.05, 2), m_eye)
    for s in (-1.0, 1.0):
        gb.add_node(f"{name}_EyeLow_{'L' if s<0 else 'R'}", parent=head, mesh_idx=eye_g,
                    translation=(s * 0.54, 0.86, 1.37), rotation_euler=(0.0, 0.0, -s * 0.20))
        gb.add_node(f"{name}_EyeHi_{'L' if s<0 else 'R'}", parent=head, mesh_idx=eye_g,
                    translation=(s * 0.94, 1.38, 1.28), rotation_euler=(0.0, 0.0, -s * 0.34))
    # Left full sharp horn + Right worn/blunted tip horn for clear orientation!
    horn_l = gb.add_mesh(f"{name}_HornL", make_crown_spire(0.38, 2.35, segs=6), m_ridge)
    gb.add_node(f"{name}_Horn_L", parent=head, mesh_idx=horn_l, translation=(-1.15, 2.15, -0.10), rotation_euler=(0.25, 0.0, 0.58))
    horn_r = gb.add_mesh(f"{name}_HornRWorn", make_cylinder(0.11, 0.36, 1.95, segs=6, bevel=0.04), m_ridge)
    gb.add_node(f"{name}_Horn_R", parent=head, mesh_idx=horn_r, translation=(1.08, 1.98, -0.10), rotation_euler=(0.25, 0.0, -0.58))
    worn_tip = gb.add_mesh(f"{name}_HornTipWear", make_cylinder(0.10, 0.12, 0.14, segs=6, bevel=0.02), m_bevel)
    gb.add_node(f"{name}_HornTipWear", parent=head, mesh_idx=worn_tip, translation=(1.60, 2.79, 0.14), rotation_euler=(0.25, 0.0, -0.58))

    save_glb(gb, "towering_monster.glb", check_ground=True)


# ==============================================================================
# 12 ARTICULATED HERO PROPS
# ==============================================================================
def build_props():
    # 1. Heavy Hunter Pack (folded flap, inset seam, brass buckle, repair stitches, pivoted swinging loose strap!)
    gb = GLBBuilder("HeavyPack")
    m_bag = gb.add_material("BagCanvas", (76, 72, 62), roughness=0.88)
    m_flap = gb.add_material("BagFlap", (64, 60, 52), roughness=0.86)
    m_strap = gb.add_material("BagStrap", (54, 38, 26), roughness=0.72)
    m_brass = gb.add_material("BagBrass", (204, 166, 72), roughness=0.28, metallic=0.84)
    m_stitch = gb.add_material("BagStitch", (222, 214, 192), roughness=0.86)
    root = gb.add_node("HeavyPack")
    gb.add_node("Body", parent=root, mesh_idx=gb.add_mesh("BodyG", make_beveled_box(1.45, 1.75, 0.95, 0.22, 2, box_uv=True), m_bag))
    # Folded top flap + inset seam
    gb.add_node("TopFlap", parent=root, mesh_idx=gb.add_mesh("FlapG", make_beveled_box(1.48, 0.42, 0.98, 0.12, 2), m_flap), translation=(0.0, 0.72, 0.05))
    gb.add_node("Bedroll", parent=root, mesh_idx=gb.add_mesh("RollG", make_cylinder(0.28, 0.28, 1.62, segs=14, bevel=0.05), m_strap),
                translation=(0.0, 1.06, 0.0), rotation_euler=(0.0, 0.0, math.pi * 0.5))
    for sx in (-0.42, 0.42):
        gb.add_node(f"Strap_{sx}", parent=root, mesh_idx=gb.add_mesh(f"St_{sx}", make_beveled_box(0.14, 1.82, 1.02, 0.02, 2), m_strap),
                    translation=(sx, 0.0, 0.0))
        gb.add_node(f"Buckle_{sx}", parent=root, mesh_idx=gb.add_mesh(f"Bk_{sx}", make_beveled_box(0.22, 0.18, 0.08, 0.02, 2), m_brass),
                    translation=(sx, 0.28, 0.52))
    # Contrasting repair stitches on right buckle strap
    st_g = gb.add_mesh("PackStitchG", make_beveled_box(0.16, 0.035, 0.05, 0.008, 2), m_stitch)
    gb.add_node("PackStitch_0", parent=root, mesh_idx=st_g, translation=(0.42, 0.10, 0.52), rotation_euler=(0, 0, 0.14))
    gb.add_node("PackStitch_1", parent=root, mesh_idx=st_g, translation=(0.42, 0.02, 0.52), rotation_euler=(0, 0, -0.12))
    # Pivoted loose strap end (swings once past resting line at catch +234ms in 01B!)
    loose_piv = gb.add_node("Pack_LooseStrap", parent=root, translation=(0.42, 0.18, 0.53))
    gb.add_node("LooseTail", parent=loose_piv, mesh_idx=gb.add_mesh("LooseG", make_beveled_box(0.13, 0.68, 0.05, 0.015, 2), m_strap), translation=(0.0, -0.34, 0.0))
    save_glb(gb, "heavy_pack.glb")

    # 2. Stained Hunter Broadsword (Scene 02A & 02B)
    gb = GLBBuilder("StainedBlade")
    m_steel = gb.add_material("Steel", (176, 184, 196), roughness=0.22, metallic=0.90)
    m_spine = gb.add_material("SteelSpine", (112, 118, 128), roughness=0.52, metallic=0.72)
    m_stain = gb.add_material("DarkStain", (96, 16, 20), roughness=0.44, metallic=0.20)
    m_hilt = gb.add_material("Hilt", (46, 36, 30), roughness=0.75)
    m_guard = gb.add_material("Guard", (74, 78, 86), roughness=0.35, metallic=0.80)
    root = gb.add_node("StainedBlade")
    gb.add_node("Grip", parent=root, mesh_idx=gb.add_mesh("GripG", make_cylinder(0.08, 0.08, 0.72, segs=10, bevel=0.015), m_hilt), translation=(0.0, -0.36, 0.0))
    gb.add_node("Crossguard", parent=root, mesh_idx=gb.add_mesh("GuardG", make_beveled_box(0.76, 0.12, 0.16, 0.03, 2), m_guard), translation=(0.0, 0.04, 0.0))
    gb.add_node("BladeEdge", parent=root, mesh_idx=gb.add_mesh("BladeG", make_beveled_box(0.28, 2.30, 0.050, 0.014, 2), m_steel), translation=(0.0, 1.24, 0.0))
    gb.add_node("BladeSpine", parent=root, mesh_idx=gb.add_mesh("SpineG", make_beveled_box(0.10, 2.26, 0.064, 0.016, 2), m_spine), translation=(-0.09, 1.22, 0.0))
    gb.add_node("Tip", parent=root, mesh_idx=gb.add_mesh("TipG", make_crown_spire(0.14, 0.44, segs=4), m_steel), translation=(0.0, 2.60, 0.0))
    gb.add_node("Stain1", parent=root, mesh_idx=gb.add_mesh("St1G", make_beveled_box(0.22, 0.52, 0.066, 0.01, 2), m_stain), translation=(0.02, 1.48, 0.0))
    save_glb(gb, "stained_blade.glb")

    # 3. REBUILT Game Capsule per direction.md (4.40 x 5.60 outer, 3.80 x 5.00 usable pad, REAL HOLLOW APERTURE LID!)
    gb = GLBBuilder("GameCapsule")
    m_shell = gb.add_material("CapShell", (64, 70, 82), roughness=0.56, metallic=0.62)
    m_scuff = gb.add_material("CapScuff", (40, 44, 52), roughness=0.78, metallic=0.45)
    m_chip = gb.add_material("CapChip", (132, 138, 148), roughness=0.34, metallic=0.84)       # bare chipped metal corner!
    m_brass = gb.add_material("CapBrassBolt", (206, 166, 70), roughness=0.30, metallic=0.86) # mismatched brass replacement bolt (Insert C)!
    m_recess = gb.add_material("CapRecess", (14, 16, 22), roughness=0.88)                    # empty screw recess!
    m_tab = gb.add_material("CapReleaseTab", (176, 184, 196), roughness=0.18, metallic=0.92) # thumb-polished release tab!
    m_pad = gb.add_material("CapPad", (24, 30, 44), roughness=0.84)
    m_pad_seam = gb.add_material("CapPadSeam", (36, 44, 62), roughness=0.78)
    m_glow = gb.add_material("CapGlow", (56, 212, 255), roughness=0.12, emissive255=(42, 206, 255), emissive_scale=1.0)
    m_glass = gb.add_material("CapGlass", (92, 168, 218), roughness=0.12, metallic=0.18, emissive255=(18, 66, 98), emissive_scale=0.22)

    root = gb.add_node("GameCapsule")
    # Outer cradle 4.40 x 0.72 x 5.60 resting cleanly at Y=0.000
    gb.add_node("Base", parent=root, mesh_idx=gb.add_mesh("BaseG", make_beveled_box(4.40, 0.72, 5.60, 0.18, 2, box_uv=True), m_shell), translation=(0.0, 0.36, 0.0))
    # Usable navy fabric pad 3.80 x 0.24 x 5.00 -> top surface at exact Y = 0.800!
    gb.add_node("InnerPad", parent=root, mesh_idx=gb.add_mesh("PadG", make_beveled_box(3.80, 0.24, 5.00, 0.08, 2), m_pad), translation=(0.0, 0.68, 0.0))
    gb.add_node("PadSeam", parent=root, mesh_idx=gb.add_mesh("PadSeamG", make_beveled_box(0.08, 0.04, 4.70, 0.01, 2), m_pad_seam), translation=(0.0, 0.79, 0.0))
    # Left & Right side walls at X = ±2.05 (inner faces at ±1.90 = exact 3.80 clear gap, height 1.60 for padded sleeper headroom!)
    wall_g = gb.add_mesh("SideWallG", make_beveled_box(0.30, 1.60, 5.40, 0.07, 2, box_uv=True), m_scuff)
    glow_s = gb.add_mesh("SideGlowG", make_beveled_box(0.05, 0.08, 4.50, 0.015, 2), m_glow)
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        gb.add_node(f"Wall_{sname}", parent=root, mesh_idx=wall_g, translation=(side * 2.05, 1.50, 0.0))
        gb.add_node(f"GlowStrip_{sname}", parent=root, mesh_idx=glow_s, translation=(side * 1.88, 1.82, 0.0))
    # Head & Foot end walls at Z = ±2.65 (depth 0.30 -> inner length 5.00 clear!)
    end_g = gb.add_mesh("EndWallG", make_beveled_box(4.40, 1.60, 0.30, 0.07, 2), m_scuff)
    gb.add_node("Wall_Head", parent=root, mesh_idx=end_g, translation=(0.0, 1.50, -2.65))
    gb.add_node("Wall_Foot", parent=root, mesh_idx=end_g, translation=(0.0, 1.50, 2.65))

    # Secondhand repair & latch details along free +X rail (X=+2.05, Y=2.30) — identical Alley -> Apartment -> 14D!
    gb.add_node("Capsule_ChipCorner", parent=root, mesh_idx=gb.add_mesh("ChipG", make_beveled_box(0.24, 0.16, 0.36, 0.02, 2), m_chip),
                translation=(2.14, 2.26, 0.56), rotation_euler=(0.0, 0.12, -0.18))
    # 4 recessed fasteners along +X rail
    fast_g = gb.add_mesh("FastG", make_cylinder(0.07, 0.07, 0.06, segs=10), m_recess)
    for idx, fz in enumerate((-1.95, -0.95, 1.15, 2.05)):
        gb.add_node(f"Capsule_Fastener_{idx}", parent=root, mesh_idx=fast_g, translation=(2.05, 2.30, fz))
    # Insert C close-up hero marks: empty screw recess beside mismatched brass replacement bolt + broken gasket cyan pulse!
    gb.add_node("Capsule_EmptyRecess", parent=root, mesh_idx=gb.add_mesh("EmpRecG", make_cylinder(0.11, 0.11, 0.09, segs=12), m_recess),
                translation=(2.05, 2.30, -0.34))
    gb.add_node("Capsule_BrassBolt", parent=root, mesh_idx=gb.add_mesh("BoltG", make_cylinder(0.11, 0.11, 0.15, segs=6, bevel=0.015), m_brass),
                translation=(2.05, 2.35, -0.02))
    gb.add_node("Capsule_GasketGlow", parent=root, mesh_idx=gb.add_mesh("GaskG", make_beveled_box(0.12, 0.06, 0.96, 0.01, 2), m_glow),
                translation=(2.17, 2.24, 0.12))
    # Articulated Latch + thumb-polished release tab (twitches before lid slams!)
    latch_piv = gb.add_node("Capsule_LatchPivot", parent=root, translation=(2.16, 2.24, 0.26))
    gb.add_node("LatchBody", parent=latch_piv, mesh_idx=gb.add_mesh("LatG", make_beveled_box(0.14, 0.28, 0.44, 0.03, 2), m_shell), translation=(0.04, 0.02, 0.0))
    gb.add_node("Capsule_ReleaseTab", parent=latch_piv, mesh_idx=gb.add_mesh("TabG", make_beveled_box(0.20, 0.09, 0.26, 0.02, 2), m_tab), translation=(0.09, 0.13, 0.0))

    # REAL HOLLOW 4-BAR APERTURE LID pivoted at (-2.08, 2.30, 0.0) -> underside Y=2.66 (clean clearance above padded sleeper!)
    lid_piv = gb.add_node("Capsule_LidPivot", parent=root, translation=(-2.08, 2.30, 0.0))
    # Perimeter frame bars enclosing open 3.36 x 4.24 window (NEVER a solid slab blocking Gary!)
    bar_side_g = gb.add_mesh("LidBarSideG", make_beveled_box(0.46, 0.24, 5.44, 0.06, 2), m_shell)
    bar_end_g = gb.add_mesh("LidBarEndG", make_beveled_box(4.28, 0.24, 0.56, 0.06, 2), m_shell)
    gb.add_node("LidBar_L", parent=lid_piv, mesh_idx=bar_side_g, translation=(0.24, 0.14, 0.0))
    gb.add_node("LidBar_R", parent=lid_piv, mesh_idx=bar_side_g, translation=(4.04, 0.14, 0.0))
    gb.add_node("LidBar_Head", parent=lid_piv, mesh_idx=bar_end_g, translation=(2.14, 0.14, -2.44))
    gb.add_node("LidBar_Foot", parent=lid_piv, mesh_idx=bar_end_g, translation=(2.14, 0.14, 2.44))
    # Raised perimeter riser ring + thin arched canopy glass (underside at local Y=+0.34 -> world Y=2.36!)
    gb.add_node("LidGlass", parent=lid_piv, mesh_idx=gb.add_mesh("LidGlassG", make_beveled_box(3.38, 0.12, 4.32, 0.04, 2), m_glass),
                translation=(2.14, 0.40, 0.0))
    # 4 perimeter cyan rim lights strictly around the frame edge (NEVER across Gary's face!)
    rim_side_g = gb.add_mesh("LidRimSideG", make_beveled_box(0.06, 0.07, 4.44, 0.015, 2), m_glow)
    rim_end_g = gb.add_mesh("LidRimEndG", make_beveled_box(3.52, 0.07, 0.06, 0.015, 2), m_glow)
    gb.add_node("LidRimGlow_L", parent=lid_piv, mesh_idx=rim_side_g, translation=(0.45, 0.26, 0.0))
    gb.add_node("LidRimGlow_R", parent=lid_piv, mesh_idx=rim_side_g, translation=(3.83, 0.26, 0.0))
    gb.add_node("LidRimGlow_Head", parent=lid_piv, mesh_idx=rim_end_g, translation=(2.14, 0.26, -2.18))
    gb.add_node("LidRimGlow_Foot", parent=lid_piv, mesh_idx=rim_end_g, translation=(2.14, 0.26, 2.18))
    # Hinge knuckles along pivot X=0
    hinge_g = gb.add_mesh("HingeKnuckleG", make_cylinder(0.10, 0.10, 0.42, segs=12), m_chip)
    for hz in (-1.65, 0.0, 1.65):
        gb.add_node(f"Hinge_{hz}", parent=lid_piv, mesh_idx=hinge_g, translation=(0.0, 0.0, hz), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    save_glb(gb, "game_capsule.glb")

    # 4. Ornate Noble Bronze Mirror (tarnished bronze rim + polished thumb mark + larger planar disc for real reflection!)
    gb = GLBBuilder("BronzeMirror")
    m_wood = gb.add_material("MirWood", (84, 38, 20), roughness=0.45)
    m_bronze = gb.add_material("MirBronze", (176, 138, 78), roughness=0.34, metallic=0.86)    # tarnished bronze rim
    m_thumb = gb.add_material("MirThumb", (228, 198, 128), roughness=0.10, metallic=0.96)     # polished thumb mark
    m_face = gb.add_material("MirDisc", (236, 224, 196), roughness=0.06, metallic=0.10)
    root = gb.add_node("BronzeMirror")
    gb.add_node("StandBase", parent=root, mesh_idx=gb.add_mesh("SBase", make_beveled_box(2.20, 0.22, 0.96, 0.05, 2), m_wood), translation=(0.0, 0.11, 0.0))
    for sx in (-1.02, 1.02):
        gb.add_node(f"Post_{sx}", parent=root, mesh_idx=gb.add_mesh(f"PostG_{sx}", make_beveled_box(0.18, 3.80, 0.18, 0.04, 2), m_wood), translation=(sx, 2.02, 0.0))
    gb.add_node("TopBar", parent=root, mesh_idx=gb.add_mesh("TopG", make_beveled_box(2.36, 0.22, 0.24, 0.05, 2), m_wood), translation=(0.0, 3.96, 0.0))
    # Ornate vertical bronze bezel ring (rotated +90 deg X so torus frames the circular mirror face vertically!) + polished thumb mark
    gb.add_node("BronzeRing", parent=root, mesh_idx=gb.add_mesh("RingG", make_torus(0.96, 0.11, major_segs=28, minor_segs=10), m_bronze),
                translation=(0.0, 2.86, 0.02), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    gb.add_node("ThumbMark", parent=root, mesh_idx=gb.add_mesh("ThumbG", make_beveled_box(0.14, 0.24, 0.14, 0.04, 2), m_thumb),
                translation=(0.94, 2.66, 0.06))
    # Backing disc (scene.js attaches live RenderTarget planar reflection Plane/Circle right over +Z face!)
    gb.add_node("MirrorBack", parent=root, mesh_idx=gb.add_mesh("BackG", make_cylinder(0.94, 0.94, 0.08, segs=28, bevel=0.01), m_bronze),
                translation=(0.0, 2.86, -0.04), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    save_glb(gb, "bronze_mirror.glb")

    # 5. Pre-Fractured Split Boulder (hinged at outer bottom edges + glowing hairline crack mesh!)
    gb = GLBBuilder("SplitBoulder")
    m_rock = gb.add_material("Granite", (102, 98, 96), roughness=0.88)
    m_inner = gb.add_material("FreshSplit", (152, 142, 132), roughness=0.76)
    m_crack = gb.add_material("CrackGlow", (255, 198, 96), roughness=0.15, emissive255=(255, 162, 48), emissive_scale=1.0)
    root = gb.add_node("SplitBoulder")
    for side, sname in ((-1.0, "Left"), (1.0, "Right")):
        # Pivot right at bottom outer rock corner (X = side*1.40, Y=0.0) so halves rotate cleanly around lower edges!
        half = gb.add_node(f"Boulder_{sname}", parent=root, translation=(side * 1.40, 0.0, 0.0))
        gb.add_node(f"Outer_{sname}", parent=half, mesh_idx=gb.add_mesh(f"OutG_{sname}", make_beveled_box(1.48, 2.80, 2.40, 0.34, 2), m_rock),
                    translation=(-side * 0.68, 1.40, 0.0))
        gb.add_node(f"Crack_{sname}", parent=half, mesh_idx=gb.add_mesh(f"CrkG_{sname}", make_beveled_box(0.10, 2.50, 2.10, 0.02, 2), m_inner),
                    translation=(-side * 1.38, 1.40, 0.0))
    # Bright hairline crack seam (lights up at 79.180s +72ms after contact before halves separate!)
    gb.add_node("Boulder_CrackGlow", parent=root, mesh_idx=gb.add_mesh("CGlowG", make_beveled_box(0.08, 2.40, 2.46, 0.01, 2), m_crack),
                translation=(0.0, 1.40, 0.0))
    save_glb(gb, "split_boulder.glb")

    # 6. Pre-Shattered Enemy Captain Broadsword (Sword_Hilt + intact Sword_Intact w/ diagonal nick + 18 Shards!)
    gb = GLBBuilder("ShatterBlade")
    m_steel = gb.add_material("WarSteel", (196, 206, 222), roughness=0.18, metallic=0.92)
    m_bevel = gb.add_material("WarBevel", (128, 134, 146), roughness=0.46, metallic=0.78)
    m_edge = gb.add_material("WarEdge", (242, 248, 255), roughness=0.10, metallic=0.96)
    m_nick = gb.add_material("WarNick", (44, 48, 56), roughness=0.58, metallic=0.72)
    m_hilt = gb.add_material("WarHilt", (44, 22, 24), roughness=0.65)
    m_guard = gb.add_material("WarGuard", (52, 54, 62), roughness=0.32, metallic=0.85)
    root = gb.add_node("ShatterBlade")
    hilt = gb.add_node("Sword_Hilt", parent=root)
    gb.add_node("Grip", parent=hilt, mesh_idx=gb.add_mesh("WGrip", make_cylinder(0.09, 0.09, 0.85, segs=10, bevel=0.015), m_hilt), translation=(0.0, -0.42, 0.0))
    gb.add_node("Guard", parent=hilt, mesh_idx=gb.add_mesh("WGuard", make_beveled_box(0.92, 0.16, 0.22, 0.03, 2), m_guard), translation=(0.0, 0.06, 0.0))
    # Intact blade mesh hidden on exact break frame f2768 (carries recognizable diagonal nick!)
    intact = gb.add_node("Sword_Intact", parent=root)
    gb.add_node("IntactBody", parent=intact, mesh_idx=gb.add_mesh("IntactBodyG", make_beveled_box(0.32, 2.74, 0.062, 0.014, 2), m_steel), translation=(0.0, 1.52, 0.0))
    gb.add_node("IntactBack", parent=intact, mesh_idx=gb.add_mesh("IntactBackG", make_beveled_box(0.11, 2.70, 0.072, 0.014, 2), m_bevel), translation=(-0.10, 1.50, 0.0))
    gb.add_node("IntactEdge", parent=intact, mesh_idx=gb.add_mesh("IntactEdgeG", make_beveled_box(0.05, 2.72, 0.044, 0.008, 2), m_edge), translation=(0.15, 1.52, 0.0))
    gb.add_node("IntactTip", parent=intact, mesh_idx=gb.add_mesh("IntactTipG", make_crown_spire(0.16, 0.48, segs=4), m_edge), translation=(0.0, 3.06, 0.0))
    gb.add_node("IntactNick", parent=intact, mesh_idx=gb.add_mesh("IntactNickG", make_beveled_box(0.24, 0.04, 0.082, 0.006, 2), m_nick),
                translation=(0.02, 1.62, 0.0), rotation_euler=(0.0, 0.0, 0.48))

    # 18 individual steel fragments launched from the exact same blade transform at f2768!
    shard_g = gb.add_mesh("ShardG", make_beveled_box(0.18, 0.34, 0.065, 0.014, 2), m_steel)
    lead_g = gb.add_mesh("LeadShardG", make_beveled_box(0.30, 0.56, 0.070, 0.014, 2), m_steel)
    tip_g = gb.add_mesh("TipShardG", make_crown_spire(0.16, 0.48, segs=4), m_edge)
    idx = 0
    for row in range(8):
        for col in (-0.09, 0.09):
            y = 0.32 + row * 0.32
            if idx == 7:
                # Lead largest fragment carrying the same diagonal nick!
                lead = gb.add_node("Shard_7", parent=root, mesh_idx=lead_g, translation=(0.0, 1.62, 0.0))
                gb.add_node("Shard7Nick", parent=lead, mesh_idx=gb.add_mesh("S7NickG", make_beveled_box(0.24, 0.04, 0.082, 0.006, 2), m_nick),
                            rotation_euler=(0.0, 0.0, 0.48))
            else:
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

    # 8. Overturned Crushed Sedan (with independently pivoted spinning wheel Car_SpinWheel + hub spokes for Insert E!)
    gb = GLBBuilder("OverturnedCar")
    m_car = gb.add_material("CarPaint", (58, 72, 92), roughness=0.42, metallic=0.60)
    m_glass = gb.add_material("CarGlass", (22, 30, 44), roughness=0.18, metallic=0.45)
    m_tire = gb.add_material("Tire", (18, 18, 22), roughness=0.88)
    m_rim = gb.add_material("WheelRim", (166, 174, 186), roughness=0.28, metallic=0.86)
    m_light = gb.add_material("Headlight", (255, 232, 168), roughness=0.15, emissive255=(255, 224, 140), emissive_scale=0.55)
    root = gb.add_node("OverturnedCar")
    gb.add_node("Body", parent=root, mesh_idx=gb.add_mesh("CarBodyG", make_beveled_box(2.50, 1.05, 5.20, 0.16, 2), m_car), translation=(0.0, 0.85, 0.0))
    gb.add_node("Cabin", parent=root, mesh_idx=gb.add_mesh("CarCabG", make_beveled_box(2.15, 0.92, 2.55, 0.16, 2), m_glass), translation=(0.0, 1.72, -0.25))
    wg = gb.add_mesh("WheelG", make_cylinder(0.48, 0.48, 0.36, segs=16, bevel=0.05), m_tire)
    spoke_g = gb.add_mesh("SpokeG", make_beveled_box(0.08, 0.40, 0.64, 0.015, 2), m_rim)
    for sx in (-1.28, 1.28):
        for sz in (-1.55, 1.55):
            wn = "Car_SpinWheel" if (sx > 0 and sz > 0) else f"Wheel_{sx}_{sz}"
            w_piv = gb.add_node(wn, parent=root, translation=(sx, 0.48, sz))
            gb.add_node(f"{wn}_Tire", parent=w_piv, mesh_idx=wg, rotation_euler=(0.0, 0.0, math.pi * 0.5))
            gb.add_node(f"{wn}_Spoke1", parent=w_piv, mesh_idx=spoke_g, rotation_euler=(0.0, 0.0, math.pi * 0.5))
            gb.add_node(f"{wn}_Spoke2", parent=w_piv, mesh_idx=spoke_g, rotation_euler=(math.pi * 0.5, 0.0, math.pi * 0.5))
    lg = gb.add_mesh("LightG", make_beveled_box(0.42, 0.22, 0.12, 0.03, 2), m_light)
    for sx in (-0.82, 0.82):
        gb.add_node(f"HL_{sx}", parent=root, mesh_idx=lg, translation=(sx, 0.95, 2.58))
    save_glb(gb, "overturned_car.glb")

    # 9. Monster Core Crystal (0.720 x 1.040 x 0.624 with polished pale display facet — NEVER blooms whiteout!)
    gb = GLBBuilder("MonsterCore")
    m_core = gb.add_material("CoreOuter", (236, 168, 36), roughness=0.16, metallic=0.35, emissive255=(216, 138, 22), emissive_scale=0.62)
    m_facet = gb.add_material("CoreFacet", (255, 232, 164), roughness=0.06, metallic=0.68, emissive255=(245, 206, 112), emissive_scale=0.72)
    m_heart = gb.add_material("CoreHeart", (255, 240, 188), roughness=0.08, emissive255=(255, 224, 140), emissive_scale=0.80)
    root = gb.add_node("MonsterCore")
    gb.add_node("CrystalTop", parent=root, mesh_idx=gb.add_mesh("CTop", make_crown_spire(0.36, 0.52, segs=6), m_core), translation=(0.0, 0.26, 0.0))
    gb.add_node("CrystalBot", parent=root, mesh_idx=gb.add_mesh("CBot", make_crown_spire(0.36, 0.52, segs=6), m_core),
                translation=(0.0, -0.26, 0.0), rotation_euler=(math.pi, 0.0, 0.0))
    # Distinct flat pale display facet matching diagonal of patched buckle (Insert F & 14B!)
    gb.add_node("CoreFacet", parent=root, mesh_idx=gb.add_mesh("FacetG", make_beveled_box(0.28, 0.42, 0.06, 0.015, 2), m_facet),
                translation=(0.0, 0.14, 0.24), rotation_euler=(-0.38, 0.0, 0.34))
    gb.add_node("Heart", parent=root, mesh_idx=gb.add_mesh("HeartG", make_beveled_box(0.20, 0.20, 0.20, 0.06, 2), m_heart),
                rotation_euler=(0.785, 0.785, 0.0))
    save_glb(gb, "monster_core.glb")

    # 10. Smartphone Camera Prop (Scene 03A/03B)
    gb = GLBBuilder("PhoneCam")
    m_body = gb.add_material("PhBody", (24, 26, 32), roughness=0.26, metallic=0.72)
    m_scr = gb.add_material("PhScr", (180, 220, 255), roughness=0.10, emissive255=(140, 194, 245), emissive_scale=0.65)
    m_flash = gb.add_material("PhFlash", (255, 255, 255), roughness=0.05, emissive255=(255, 255, 255), emissive_scale=0.30)
    root = gb.add_node("PhoneCam")
    gb.add_node("Body", parent=root, mesh_idx=gb.add_mesh("PhG", make_beveled_box(0.34, 0.62, 0.06, 0.02, 2), m_body))
    gb.add_node("Screen", parent=root, mesh_idx=gb.add_mesh("ScrG", make_beveled_box(0.28, 0.52, 0.02, 0.005, 2), m_scr), translation=(0.0, 0.0, 0.032))
    gb.add_node("FlashLens", parent=root, mesh_idx=gb.add_mesh("FlG", make_cylinder(0.055, 0.055, 0.03, segs=12), m_flash),
                translation=(0.08, 0.18, -0.035), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    save_glb(gb, "phone_cam.glb")

    # 11. NEW Cave Meal Props (Scene 02A, 02B & Insert B · The missing share!)
    gb = GLBBuilder("CaveMealProps")
    m_bowl = gb.add_material("CeramicBowl", (198, 188, 170), roughness=0.48)
    m_chip = gb.add_material("BowlChip", (118, 108, 96), roughness=0.78)
    m_pot = gb.add_material("IronPot", (36, 38, 44), roughness=0.62, metallic=0.72)
    m_stew = gb.add_material("StewWarm", (156, 76, 34), roughness=0.30)
    m_pouch = gb.add_material("LeatherPouch", (86, 58, 38), roughness=0.84)
    m_cloth = gb.add_material("WipeCloth", (158, 148, 134), roughness=0.90)
    root = gb.add_node("CaveMealProps")
    # Chipped empty ceramic bowl
    bowl = gb.add_node("Meal_Bowl", parent=root)
    gb.add_node("BowlBody", parent=bowl, mesh_idx=gb.add_mesh("BowlG", make_cylinder(0.30, 0.18, 0.22, segs=18, bevel=0.02), m_bowl), translation=(0.0, 0.11, 0.0))
    gb.add_node("BowlChipMark", parent=bowl, mesh_idx=gb.add_mesh("BChipG", make_beveled_box(0.08, 0.06, 0.08, 0.01, 2), m_chip), translation=(0.24, 0.20, 0.10))
    # Squat dented serving pot
    pot = gb.add_node("Meal_Pot", parent=root)
    gb.add_node("PotBody", parent=pot, mesh_idx=gb.add_mesh("PotG", make_cylinder(0.46, 0.52, 0.52, segs=18, bevel=0.06), m_pot), translation=(0.0, 0.26, 0.0))
    gb.add_node("PotStew", parent=pot, mesh_idx=gb.add_mesh("StewG", make_cylinder(0.40, 0.40, 0.04, segs=16), m_stew), translation=(0.0, 0.50, 0.0))
    # Rough leather pouch (takes the empty bowl's place in Insert B!)
    pouch = gb.add_node("Meal_Pouch", parent=root)
    gb.add_node("PouchBody", parent=pouch, mesh_idx=gb.add_mesh("PouchG", make_beveled_box(0.46, 0.30, 0.34, 0.10, 2), m_pouch), translation=(0.0, 0.15, 0.0))
    # Blade wiping rag (Scene 02B!)
    cloth = gb.add_node("Meal_Cloth", parent=root)
    gb.add_node("ClothBody", parent=cloth, mesh_idx=gb.add_mesh("RagG", make_beveled_box(0.32, 0.08, 0.28, 0.03, 2), m_cloth), translation=(0.0, 0.04, 0.0))
    save_glb(gb, "cave_meal_props.glb")

    # 12. NEW Road Barrier & Dropped Street Brass Insignia (Insert E, Scene 13A, 14A!)
    gb = GLBBuilder("RoadBarrier")
    m_galv = gb.add_material("BarrierSteel", (134, 140, 148), roughness=0.42, metallic=0.78)
    m_rust = gb.add_material("BarrierPost", (86, 82, 78), roughness=0.74, metallic=0.58)
    m_brass = gb.add_material("StreetBrass", (222, 180, 68), roughness=0.20, metallic=0.90)
    m_brass_in = gb.add_material("StreetBrassDark", (142, 108, 32), roughness=0.32, metallic=0.80)
    root = gb.add_node("RoadBarrier")
    # Static left section + bending right post & buckled guardrail beam!
    gb.add_node("Post_Fixed", parent=root, mesh_idx=gb.add_mesh("PFixG", make_beveled_box(0.16, 1.25, 0.16, 0.02, 2), m_rust), translation=(-2.0, 0.625, 0.0))
    bend_piv = gb.add_node("Barrier_PostBend", parent=root, translation=(0.4, 0.0, 0.0))
    gb.add_node("Post_Bend", parent=bend_piv, mesh_idx=gb.add_mesh("PBendG", make_beveled_box(0.16, 1.25, 0.16, 0.02, 2), m_rust), translation=(0.0, 0.625, 0.0))
    gb.add_node("Rail_Left", parent=root, mesh_idx=gb.add_mesh("RLG", make_beveled_box(2.55, 0.38, 0.10, 0.03, 2), m_galv), translation=(-0.82, 0.92, 0.12))
    gb.add_node("Rail_Bent", parent=bend_piv, mesh_idx=gb.add_mesh("RBG", make_beveled_box(2.40, 0.38, 0.10, 0.03, 2), m_galv), translation=(1.15, 0.92, 0.12))
    # Dropped hunter brass insignia under overturned car (flashes at 105.067s in Insert E!)
    add_hunter_insignia(gb, "Street", root, m_brass, m_brass_in, pos=(0.0, 0.04, 1.20), scale=0.85)
    save_glb(gb, "road_barrier.glb")


if __name__ == "__main__":
    print("[1/2] Building 9 high-detail Elseworld 3D character GLBs...")
    build_hero_hunter()
    build_hero_martial()
    build_hunter_leader()
    build_hunter_bully()
    build_employer_boss()
    build_noble_guard()
    build_red_master()
    build_enemy_captain()
    build_towering_monster()
    print("[2/2] Building 12 articulated hero prop GLBs...")
    build_props()
    print("[DONE] All 21 GLBs built in", OUT_DIR)
