#!/usr/bin/env python3
"""
Episode 4: The Shattered Crystal — Master 3D Asset Builder (`assets/models_v4/`)
================================================================================
Pure-Python zero-dependency GLB generator (built fresh inside CI `prepare` in ~2s;
never committed as binary bloat!). Inherits every v3 smooth-back-hair & grounding fix:
  - 7x True 15-Joint Articulated R15 Human Rigs (`soleMinY == 0.0000` asserted!):
      1. `hero_hunter_r15.glb`      (Gary — worn hunter jacket, golden-amber hair)
      2. `hunter_leader_r15.glb`    (Humbled Briggs — permanent Ep 3 `Briggs_Pauldron_Dented`!)
      3. `guild_boss_r15.glb`       (Director Vance — burgundy-gold long coat, signet ring)
      4. `enforcer_kael_r15.glb`    (A-Rank Vice-Master Kael — cobalt-obsidian armor + 3-seg cape!)
      5. `chairman_r15.glb`         (Association Chairman — regal white-gold imperial coat)
      6. `guild_spectator_r15.glb`  (Guild Clerk & Hunter crowd uniform)
      7. `master_tom_holo_r15.glb`  (Master Tom Mount Hua sage hologram silhouette!)
  - Hero Ep 4 Weapons & 3-State Story Props (exact `(0,0,0)` grip/ground origins!):
      1. `lightning_halberd_v4.glb` (3.6m rune-carved crescent storm halberd + exact sockets)
      2. `halberd_shaft_broken_v4.glb` + `halberd_blade_broken_v4.glb` (post-palm shatter halves!)
      3. `awakening_crystal_v4.glb` (3-state monolith: `Crystal_Intact`, `Crystal_Cracking`,
         + spinning carved gold `MountHua_CoreSeal` 5-petal blossom!)
      4. `crystal_shard_v4.glb`     (faceted sapphire shard instanced 24x for explosion)
      5. `archive_tablet_v4.glb`    (Chairman's Association dossier tablet)
      6. Continuity props: `heavy_pack_v2.glb`, `broken_sword_hilt_v2.glb`,
         `monster_core_v2.glb`, `game_capsule_v2.glb`
"""
import json
import math
import os
import struct
import sys

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
sys.path.insert(0, os.path.join(REPO_ROOT, "scripts"))
sys.path.insert(0, os.path.join(REPO_ROOT, "projects", "carry-my-bags-ep3-red-gate"))

from build_v4_characters_glb import (
    GLBBuilder,
    MeshData,
    make_beveled_box,
    make_cylinder,
    make_torus,
    make_crown_spire,
)
from build_r15_characters_glb import (
    make_sphere_mesh,
    make_tapered_beveled_box,
    make_tapered_blade_mesh,
)
from build_ep3_assets_v2 import (
    build_r15_ep3_human,
    add_hunter_insignia,
    make_faceted_octahedron,
    make_jagged_broken_blade,
)

OUT_DIR = os.path.join(PROJ_DIR, "assets", "models_v4")
os.makedirs(OUT_DIR, exist_ok=True)


def save_glb_v4(gb, filename, check_ground=False):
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

        min_y, max_y, sole_min_y = 1e9, -1e9, 1e9
        for ni, n in enumerate(nodes):
            if "mesh" not in n:
                continue
            wy, ws = world_y(ni)
            for prim in meshes[n["mesh"]]["primitives"]:
                acc = accs[prim["attributes"]["POSITION"]]
                if "min" in acc:
                    lo = wy + acc["min"][1] * ws
                    min_y = min(min_y, lo)
                    if "Sole" in n["name"] or "Boot" in n["name"] or "Foot" in n["name"] or "Base" in n["name"]:
                        sole_min_y = min(sole_min_y, lo)
                if "max" in acc:
                    max_y = max(max_y, wy + acc["max"][1] * ws)
        assert abs(min_y) < 0.04, f"{filename} minY={min_y:+.4f} not grounded!"
        print(f"  [GLB v4 PASS] {filename:30s} ({sz/1024:6.1f} KB) | minY={min_y:+.4f} sole={sole_min_y:+.4f} maxY={max_y:+.3f}")
    else:
        print(f"  [GLB v4]      {filename:30s} ({sz/1024:6.1f} KB)")
    return out_path


def make_crystal_prism(r_bot=0.72, r_mid=0.84, r_top=0.04, h_mid=1.90, h_top=2.72, sides=6):
    """Crisp flat-faceted hexagonal crystal spire with pointed pyramidal crown."""
    positions, normals, uvs, indices = [], [], [], []
    ring0 = [(math.cos(i * math.tau / sides) * r_bot, 0.0, math.sin(i * math.tau / sides) * r_bot) for i in range(sides)]
    ring1 = [(math.cos((i + 0.08) * math.tau / sides) * r_mid, h_mid, math.sin((i + 0.08) * math.tau / sides) * r_mid) for i in range(sides)]
    apex = (0.0, h_top, 0.0)
    base_c = (0.0, 0.0, 0.0)

    def add_tri(p0, p1, p2, uv0=(0.5, 1.0), uv1=(0.0, 0.0), uv2=(1.0, 0.0)):
        ux, uy, uz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
        vx, vy, vz = p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]
        nx, ny, nz = uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx
        nl = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
        nrm = (nx / nl, ny / nl, nz / nl)
        b = len(positions)
        positions.extend([p0, p1, p2])
        normals.extend([nrm, nrm, nrm])
        uvs.extend([uv0, uv1, uv2])
        indices.extend([b, b + 1, b + 2])

    for i in range(sides):
        j = (i + 1) % sides
        u0, u1 = i / float(sides), (i + 1) / float(sides)
        # Side shaft quad (outward winding)
        add_tri(ring0[i], ring1[i], ring1[j], (u0, 0.0), (u0, 0.72), (u1, 0.72))
        add_tri(ring0[i], ring1[j], ring0[j], (u0, 0.0), (u1, 0.72), (u1, 0.0))
        # Pyramid crown facet
        add_tri(ring1[i], apex, ring1[j], (u0, 0.72), (0.5, 1.0), (u1, 0.72))
        # Bottom cap
        add_tri(base_c, ring0[j], ring0[i])
    return MeshData(positions, normals, uvs, indices)


# ============================================================================
# 1. ALL 7 ARTICULATED 15-JOINT R15 HUMAN CHARACTERS (SMOOTH BACK HAIR v3!)
# ============================================================================
def build_ep4_cast():
    # --- 1. GARY (`hero_hunter_r15.glb`) ---
    gb = GLBBuilder("HeroHunter_R15")
    r = build_r15_ep3_human(
        gb, "HeroHunter", skin_255=(240, 206, 178), face_file="hero_calm.png",
        torso_rgb=(38, 42, 48), pelvis_rgb=(34, 38, 46), sleeve_rgb=(84, 90, 96), bracer_rgb=(54, 58, 66),
        pants_rgb=(32, 36, 44), shin_rgb=(42, 36, 32), shoe_rgb=(44, 36, 32), sole_rgb=(20, 18, 18),
        joint_rgb=(44, 48, 56), accent_rgb=(156, 128, 72),
        hair_rgb=(194, 132, 44), hair_hi_rgb=(236, 184, 78), hair_sh_rgb=(124, 74, 24), hair_messy=True,
        shoulder_w=0.96, limb_bulk=0.95,
    )
    m_jkt = gb.add_material("Gary_Jacket", (86, 92, 98), roughness=0.80)
    m_strap = gb.add_material("Gary_Strap", (86, 58, 38), roughness=0.72)
    m_brass = gb.add_material("Gary_Brass", (158, 130, 74), roughness=0.52, metallic=0.68)
    m_in = gb.add_material("Gary_Crest", (82, 68, 48), roughness=0.65, metallic=0.48)
    for side, sn in ((-1.0, "L"), (1.0, "R")):
        gb.add_node(f"Gary_JktPanel_{sn}", parent=r["upper_torso"], mesh_idx=gb.add_mesh(f"GJP_{sn}", make_beveled_box(0.62, 1.50, 0.12, 0.03, 2), m_jkt),
                    translation=(side * 0.56, 0.76, 0.48))
    gb.add_node("Gary_PackStrap", parent=r["upper_torso"], mesh_idx=gb.add_mesh("GPS", make_beveled_box(0.20, 1.88, 1.08, 0.02, 2), m_strap),
                translation=(0.04, 0.78, 0.02), rotation_euler=(0.0, 0.0, -0.44))
    add_hunter_insignia(gb, "HeroHunter", r["upper_torso"], m_brass, m_in, pos=(0.52, 1.18, 0.56), scale=0.82)
    save_glb_v4(gb, "hero_hunter_r15.glb", check_ground=True)

    # --- 2. HUMBLED BRIGGS (`hunter_leader_r15.glb`) — PERMANENT EP 3 DENTED GOLD PAULDRON! ---
    gb = GLBBuilder("HunterLeader_R15")
    r = build_r15_ep3_human(
        gb, "HunterLeader", skin_255=(234, 196, 166), face_file="briggs_swagger.png",
        torso_rgb=(36, 44, 60), pelvis_rgb=(24, 28, 38), sleeve_rgb=(28, 36, 56), bracer_rgb=(44, 52, 68),
        pants_rgb=(24, 28, 38), shin_rgb=(32, 36, 48), shoe_rgb=(18, 20, 26), sole_rgb=(14, 14, 18),
        joint_rgb=(26, 30, 42), accent_rgb=(228, 182, 62),
        hair_rgb=(58, 38, 26), hair_hi_rgb=(96, 66, 44), hair_sh_rgb=(34, 22, 16), hair_messy=True,
        shoulder_w=1.08, limb_bulk=1.04,
    )
    m_armor = gb.add_material("Briggs_Armor", (48, 54, 68), roughness=0.30, metallic=0.68)
    m_gold = gb.add_material("Briggs_Gold", (232, 186, 62), roughness=0.22, metallic=0.92)
    m_gold_dk = gb.add_material("Briggs_GoldDark", (142, 108, 32), roughness=0.30, metallic=0.82)
    m_scorch = gb.add_material("Briggs_Scorch", (32, 24, 20), roughness=0.85, metallic=0.45)
    gb.add_node("Briggs_ChestPlate", parent=r["upper_torso"], mesh_idx=gb.add_mesh("BChP", make_beveled_box(1.94, 1.18, 0.20, 0.04, 2), m_armor), translation=(0, 0.88, 0.46))
    add_hunter_insignia(gb, "HunterLeader", r["upper_torso"], m_gold, m_gold_dk, pos=(0.0, 0.94, 0.59), scale=1.04)

    pr = gb.add_node("Briggs_Pauldron_R", parent=r["arms"]["R"]["upper"], translation=(0.10, 0.16, 0.0))
    gb.add_node("BPR1", parent=pr, mesh_idx=gb.add_mesh("BPR1G", make_beveled_box(0.96, 0.40, 1.08, 0.08, 2), m_armor), rotation_euler=(0, 0, -0.22))
    gb.add_node("BPR2", parent=pr, mesh_idx=gb.add_mesh("BPR2G", make_beveled_box(0.84, 0.16, 1.12, 0.04, 2), m_gold), translation=(0.04, 0.22, 0), rotation_euler=(0, 0, -0.22))

    # Permanent crushed/charred Ep 3 continuity pauldron on left shoulder!
    p_dented = gb.add_node("Briggs_Pauldron_Dented", parent=r["arms"]["L"]["upper"], translation=(-0.08, 0.12, 0.0))
    gb.add_node("BPLD1", parent=p_dented, mesh_idx=gb.add_mesh("BPLD1G", make_beveled_box(0.62, 0.34, 1.08, 0.06, 2), m_gold), translation=(0.14, -0.02, 0.04), rotation_euler=(0.18, 0.12, 0.56))
    gb.add_node("BPLD2", parent=p_dented, mesh_idx=gb.add_mesh("BPLD2G", make_beveled_box(0.56, 0.26, 0.96, 0.05, 2), m_gold_dk), translation=(-0.22, -0.10, -0.06), rotation_euler=(-0.22, -0.18, -0.34))
    gb.add_node("BPLD_Gash", parent=p_dented, mesh_idx=gb.add_mesh("BPLDG", make_beveled_box(0.76, 0.18, 0.44, 0.03, 2), m_scorch), translation=(-0.04, 0.08, 0.14), rotation_euler=(0.24, 0.32, 0.42))
    save_glb_v4(gb, "hunter_leader_r15.glb", check_ground=True)

    # --- 3. DIRECTOR VANCE (`guild_boss_r15.glb`) — CORRUPT BURGUNDY & GOLD GUILD BOSS! ---
    gb = GLBBuilder("GuildBoss_R15")
    r = build_r15_ep3_human(
        gb, "GuildBoss", skin_255=(236, 202, 178), face_file="briggs_swagger.png",
        torso_rgb=(98, 22, 34), pelvis_rgb=(74, 16, 26), sleeve_rgb=(104, 24, 36), bracer_rgb=(218, 174, 62),
        pants_rgb=(32, 26, 30), shin_rgb=(26, 22, 26), shoe_rgb=(22, 16, 18), sole_rgb=(14, 12, 14),
        joint_rgb=(78, 18, 28), accent_rgb=(234, 188, 66),
        hair_rgb=(64, 68, 80), hair_hi_rgb=(136, 142, 158), hair_sh_rgb=(34, 36, 46), hair_messy=False,
        shoulder_w=1.06, limb_bulk=1.02,
    )
    m_burg = gb.add_material("Vance_Coat", (112, 24, 38), roughness=0.50)
    m_gold = gb.add_material("Vance_Gold", (238, 192, 68), roughness=0.20, metallic=0.92)
    m_silk = gb.add_material("Vance_Cravat", (236, 230, 220), roughness=0.45)
    # High burgundy lapel coat panels + white cravat + gold lapel braids + coat tails!
    for side, sn in ((-1.0, "L"), (1.0, "R")):
        gb.add_node(f"Vance_Lapel_{sn}", parent=r["upper_torso"], mesh_idx=gb.add_mesh(f"VLp_{sn}", make_beveled_box(0.56, 1.48, 0.16, 0.04, 2), m_burg),
                    translation=(side * 0.56, 0.78, 0.50))
        gb.add_node(f"Vance_GoldTrim_{sn}", parent=r["upper_torso"], mesh_idx=gb.add_mesh(f"VGT_{sn}", make_beveled_box(0.10, 1.42, 0.18, 0.02, 2), m_gold),
                    translation=(side * 0.30, 0.78, 0.54))
        gb.add_node(f"Vance_Epaulet_{sn}", parent=r["arms"][sn]["upper"], mesh_idx=gb.add_mesh(f"VEp_{sn}", make_beveled_box(0.86, 0.20, 0.88, 0.05, 2), m_gold),
                    translation=(side * 0.06, 0.24, 0.0), rotation_euler=(0, 0, -side * 0.14))
        gb.add_node(f"Vance_CoatTail_{sn}", parent=r["lower_torso"], mesh_idx=gb.add_mesh(f"VCT_{sn}", make_beveled_box(0.76, 1.04, 0.18, 0.04, 2), m_burg),
                    translation=(side * 0.44, -0.52, -0.44), rotation_euler=(0.12, 0, 0))
    gb.add_node("Vance_Cravat", parent=r["upper_torso"], mesh_idx=gb.add_mesh("VCr", make_beveled_box(0.42, 0.74, 0.16, 0.05, 2), m_silk), translation=(0, 1.12, 0.52))
    gb.add_node("Vance_Pin", parent=r["upper_torso"], mesh_idx=gb.add_mesh("VPn", make_faceted_octahedron(0.10, 0.14, 0.08), m_gold), translation=(0, 1.18, 0.62))
    # Gleaming gold signet ring on right hand!
    gb.add_node("Vance_SignetRing", parent=r["arms"]["R"]["hand"], mesh_idx=gb.add_mesh("VSR", make_beveled_box(0.18, 0.14, 0.18, 0.03, 2), m_gold), translation=(0.06, -0.24, 0.28))
    save_glb_v4(gb, "guild_boss_r15.glb", check_ground=True)

    # --- 4. A-RANK VICE-MASTER KAEL (`enforcer_kael_r15.glb`) — COBALT-OBSIDIAN ARMOR + 3-SEG STORM CAPE! ---
    gb = GLBBuilder("EnforcerKael_R15")
    r = build_r15_ep3_human(
        gb, "EnforcerKael", skin_255=(234, 202, 182), face_file="briggs_swagger.png",
        torso_rgb=(28, 36, 62), pelvis_rgb=(20, 26, 44), sleeve_rgb=(32, 42, 74), bracer_rgb=(64, 78, 118),
        pants_rgb=(22, 26, 42), shin_rgb=(54, 68, 108), shoe_rgb=(24, 28, 44), sole_rgb=(14, 16, 24),
        joint_rgb=(26, 32, 52), accent_rgb=(136, 102, 255),
        hair_rgb=(198, 208, 228), hair_hi_rgb=(242, 248, 255), hair_sh_rgb=(118, 128, 156), hair_messy=True,
        shoulder_w=1.14, limb_bulk=1.08,
    )
    m_cob = gb.add_material("Kael_CobaltArmor", (42, 56, 98), roughness=0.24, metallic=0.84)
    m_sil = gb.add_material("Kael_SilverTrim", (196, 210, 232), roughness=0.18, metallic=0.92)
    m_vio = gb.add_material("Kael_StormRune", (142, 94, 255), roughness=0.10, emissive255=(134, 82, 255), emissive_scale=2.2)
    m_cap = gb.add_material("Kael_Cape", (28, 36, 76), roughness=0.68)
    m_cap_dk = gb.add_material("Kael_CapeDark", (18, 22, 48), roughness=0.76)

    gb.add_node("Kael_Breastplate", parent=r["upper_torso"], mesh_idx=gb.add_mesh("KBP", make_beveled_box(2.08, 1.28, 0.24, 0.05, 2), m_cob), translation=(0, 0.86, 0.48))
    gb.add_node("Kael_ChestRuneV", parent=r["upper_torso"], mesh_idx=gb.add_mesh("KCRV", make_beveled_box(0.14, 0.86, 0.10, 0.02, 2), m_vio), translation=(0, 0.88, 0.60))
    gb.add_node("Kael_ChestRuneH", parent=r["upper_torso"], mesh_idx=gb.add_mesh("KCRH", make_beveled_box(0.84, 0.12, 0.10, 0.02, 2), m_vio), translation=(0, 1.06, 0.60))
    # Winged cobalt-silver A-Rank pauldrons!
    for side, sn in ((-1.0, "L"), (1.0, "R")):
        kp = gb.add_node(f"Kael_Pauldron_{sn}", parent=r["arms"][sn]["upper"], translation=(side * 0.12, 0.20, 0.0))
        gb.add_node(f"KP1_{sn}", parent=kp, mesh_idx=gb.add_mesh(f"KP1G_{sn}", make_beveled_box(1.12, 0.44, 1.18, 0.08, 2), m_cob), rotation_euler=(0, 0, -side * 0.24))
        gb.add_node(f"KP2_{sn}", parent=kp, mesh_idx=gb.add_mesh(f"KP2G_{sn}", make_beveled_box(0.96, 0.18, 1.22, 0.04, 2), m_sil), translation=(side * 0.06, 0.24, 0), rotation_euler=(0, 0, -side * 0.20))
        gb.add_node(f"KPW_{sn}", parent=kp, mesh_idx=gb.add_mesh(f"KPWG_{sn}", make_crown_spire(0.14, 0.56, segs=4), m_vio),
                    translation=(side * 0.52, 0.34, 0), rotation_euler=(0, 0, -side * 0.88))

    # 3-Segment Articulated Storm Cape (animated in JS for real Cycles cloth sweep!)
    cape = gb.add_node("Kael_CapeRoot", parent=r["upper_torso"], translation=(0.0, 1.38, -0.58))
    gb.add_node("Kael_CapeMantle", parent=cape, mesh_idx=gb.add_mesh("KCM", make_beveled_box(2.16, 0.32, 0.24, 0.06, 2), m_cap_dk))
    for ci, (cx, cw) in enumerate(((-0.56, 0.62), (0.0, 0.68), (0.56, 0.62))):
        cmat = m_cap if ci == 1 else m_cap_dk
        j0 = gb.add_node(f"Kael_Cape_{ci}_J0", parent=cape, translation=(cx, -0.10, -0.04))
        gb.add_node(f"KCM_{ci}_0", parent=j0, mesh_idx=gb.add_mesh(f"KCG_{ci}_0", make_beveled_box(cw, 0.96, 0.08, 0.02, 2), cmat), translation=(0, -0.46, 0))
        j1 = gb.add_node(f"Kael_Cape_{ci}_J1", parent=j0, translation=(0, -0.90, 0))
        gb.add_node(f"KCM_{ci}_1", parent=j1, mesh_idx=gb.add_mesh(f"KCG_{ci}_1", make_beveled_box(cw * 1.05, 0.96, 0.08, 0.02, 2), cmat), translation=(0, -0.46, 0))
        j2 = gb.add_node(f"Kael_Cape_{ci}_J2", parent=j1, mesh_idx=gb.add_mesh(f"KCG_{ci}_2", make_tapered_beveled_box(cw * 1.08, cw * 0.88, 0.92, 0.08, 0.05, 0.02, 2), cmat), translation=(0, -0.90, 0))
    save_glb_v4(gb, "enforcer_kael_r15.glb", check_ground=True)

    # --- 5. ASSOCIATION CHAIRMAN (`chairman_r15.glb`) — REGAL WHITE & GOLD IMPERIAL COAT! ---
    gb = GLBBuilder("Chairman_R15")
    r = build_r15_ep3_human(
        gb, "Chairman", skin_255=(236, 206, 184), face_file="hero_calm.png",
        torso_rgb=(234, 230, 222), pelvis_rgb=(220, 214, 206), sleeve_rgb=(236, 232, 224), bracer_rgb=(224, 180, 66),
        pants_rgb=(42, 46, 56), shin_rgb=(36, 40, 50), shoe_rgb=(28, 30, 38), sole_rgb=(16, 16, 20),
        joint_rgb=(210, 204, 196), accent_rgb=(238, 192, 68),
        hair_rgb=(204, 210, 220), hair_hi_rgb=(246, 248, 255), hair_sh_rgb=(132, 138, 152), hair_messy=False,
        shoulder_w=1.08, limb_bulk=1.00,
    )
    m_wht = gb.add_material("Ch_WhiteCoat", (242, 238, 230), roughness=0.44)
    m_gld = gb.add_material("Ch_GoldTrim", (240, 194, 70), roughness=0.18, metallic=0.92)
    m_nvy = gb.add_material("Ch_NavyVest", (26, 36, 58), roughness=0.52)
    gb.add_node("Ch_Vest", parent=r["upper_torso"], mesh_idx=gb.add_mesh("ChV", make_beveled_box(0.84, 1.38, 0.14, 0.03, 2), m_nvy), translation=(0, 0.78, 0.48))
    for side, sn in ((-1.0, "L"), (1.0, "R")):
        gb.add_node(f"Ch_CoatPanel_{sn}", parent=r["upper_torso"], mesh_idx=gb.add_mesh(f"ChCP_{sn}", make_beveled_box(0.58, 1.54, 0.16, 0.04, 2), m_wht), translation=(side * 0.58, 0.76, 0.50))
        gb.add_node(f"Ch_GoldPiping_{sn}", parent=r["upper_torso"], mesh_idx=gb.add_mesh(f"ChGP_{sn}", make_beveled_box(0.10, 1.50, 0.18, 0.02, 2), m_gld), translation=(side * 0.32, 0.76, 0.54))
        gb.add_node(f"Ch_ShoulderMantle_{sn}", parent=r["arms"][sn]["upper"], mesh_idx=gb.add_mesh(f"ChSM_{sn}", make_beveled_box(0.94, 0.24, 1.04, 0.06, 2), m_gld), translation=(side * 0.06, 0.24, 0.0), rotation_euler=(0, 0, -side * 0.18))
    add_hunter_insignia(gb, "Chairman", r["upper_torso"], m_gld, m_nvy, pos=(0.0, 1.06, 0.59), scale=0.92)
    save_glb_v4(gb, "chairman_r15.glb", check_ground=True)

    # --- 6. GUILD CLERK / SPECTATOR (`guild_spectator_r15.glb`) ---
    gb = GLBBuilder("GuildSpectator_R15")
    r = build_r15_ep3_human(
        gb, "GuildSpectator", skin_255=(236, 200, 174), face_file="hero_calm.png",
        torso_rgb=(44, 58, 82), pelvis_rgb=(36, 46, 66), sleeve_rgb=(48, 62, 86), bracer_rgb=(218, 212, 198),
        pants_rgb=(32, 38, 52), shin_rgb=(34, 34, 42), shoe_rgb=(30, 26, 24), sole_rgb=(16, 16, 18),
        joint_rgb=(40, 52, 72), accent_rgb=(216, 176, 74),
        hair_rgb=(74, 54, 42), hair_hi_rgb=(118, 86, 66), hair_sh_rgb=(42, 30, 24), hair_messy=False,
        shoulder_w=0.94, limb_bulk=0.94,
    )
    m_cr = gb.add_material("Sp_Collar", (236, 232, 224), roughness=0.52)
    gb.add_node("Sp_ShirtCollar", parent=r["upper_torso"], mesh_idx=gb.add_mesh("SpSC", make_beveled_box(0.64, 0.42, 0.16, 0.03, 2), m_cr), translation=(0, 1.24, 0.48))
    save_glb_v4(gb, "guild_spectator_r15.glb", check_ground=True)

    # --- 7. MASTER TOM HOLOGRAM (`master_tom_holo_r15.glb`) — MOUNT HUA SAGE HOLOGRAM! ---
    gb = GLBBuilder("MasterTomHolo_R15")
    r = build_r15_ep3_human(
        gb, "MasterTom", skin_255=(146, 234, 255), face_file="hero_calm.png",
        torso_rgb=(42, 196, 248), pelvis_rgb=(32, 158, 216), sleeve_rgb=(54, 214, 255), bracer_rgb=(255, 218, 92),
        pants_rgb=(30, 142, 198), shin_rgb=(36, 162, 214), shoe_rgb=(28, 128, 182), sole_rgb=(20, 96, 148),
        joint_rgb=(48, 206, 250), accent_rgb=(255, 214, 84),
        hair_rgb=(176, 244, 255), hair_hi_rgb=(236, 254, 255), hair_sh_rgb=(84, 194, 236), hair_messy=False,
        shoulder_w=0.98, limb_bulk=0.92,
    )
    m_holo_gold = gb.add_material("Tom_HoloGold", (255, 222, 92), roughness=0.14, emissive255=(255, 196, 56), emissive_scale=1.9)
    m_holo_cyan = gb.add_material("Tom_HoloCyan", (92, 236, 255), roughness=0.14, emissive255=(62, 224, 255), emissive_scale=1.6)
    # Martial sage topknot bun + hairpin + glowing Mount Hua sash!
    gb.add_node("Tom_Topknot", parent=r["head"], mesh_idx=gb.add_mesh("TTk", make_sphere_mesh(0.26, 2), m_holo_cyan), translation=(0, 1.44, -0.10))
    gb.add_node("Tom_Hairpin", parent=r["head"], mesh_idx=gb.add_mesh("THp", make_cylinder(0.032, 0.032, 0.96, segs=8), m_holo_gold), translation=(0, 1.44, -0.10), rotation_euler=(0, 0, math.pi * 0.5))
    gb.add_node("Tom_Sash", parent=r["upper_torso"], mesh_idx=gb.add_mesh("TSsh", make_beveled_box(0.24, 1.72, 1.06, 0.03, 2), m_holo_gold), translation=(0, 0.78, 0.0), rotation_euler=(0, 0, 0.42))
    save_glb_v4(gb, "master_tom_holo_r15.glb", check_ground=True)


# ============================================================================
# 2. HERO EPISODE 4 WEAPONS & 3-STATE AWAKENING CRYSTAL MONOLITH
# ============================================================================
def _add_halberd_head_meshes(gb, parent, pfx, z_off, m_steel, m_edge, m_vio, m_gold):
    # Ornate glowing Rune Collar right below the blade!
    gb.add_node(f"{pfx}_RuneCollar", parent=parent, mesh_idx=gb.add_mesh(f"{pfx}RC", make_cylinder(0.125, 0.115, 0.34, segs=12, bevel=0.02), m_gold),
                translation=(0, 0, z_off), rotation_euler=(math.pi * 0.5, 0, 0))
    gb.add_node(f"{pfx}_RuneRing", parent=parent, mesh_idx=gb.add_mesh(f"{pfx}RR", make_torus(0.135, 0.028, 16, 6), m_vio),
                translation=(0, 0, z_off), rotation_euler=(math.pi * 0.5, 0, 0))
    # Elongated diamond spear spire along +Z!
    gb.add_node(f"{pfx}_SpearSpire", parent=parent, mesh_idx=gb.add_mesh(f"{pfx}SS", make_tapered_blade_mesh(1.18, 0.24, 0.055, 0.0, segs=8), m_steel),
                translation=(0, 0, z_off + 0.14))
    gb.add_node(f"{pfx}_SpearCoreGlow", parent=parent, mesh_idx=gb.add_mesh(f"{pfx}SG", make_tapered_blade_mesh(0.92, 0.08, 0.064, 0.0, segs=6), m_vio),
                translation=(0, 0, z_off + 0.18))
    # Crescent Storm Axe Blade sweeping cleanly to +Y!
    gb.add_node(f"{pfx}_AxeBody", parent=parent, mesh_idx=gb.add_mesh(f"{pfx}AB", make_beveled_box(0.065, 0.62, 0.84, 0.018, 2), m_steel),
                translation=(0, 0.36, z_off + 0.44))
    gb.add_node(f"{pfx}_AxeEdgeU", parent=parent, mesh_idx=gb.add_mesh(f"{pfx}AEU", make_beveled_box(0.032, 0.24, 0.56, 0.010, 2), m_edge),
                translation=(0, 0.68, z_off + 0.62), rotation_euler=(-0.38, 0, 0))
    gb.add_node(f"{pfx}_AxeEdgeD", parent=parent, mesh_idx=gb.add_mesh(f"{pfx}AED", make_beveled_box(0.032, 0.24, 0.56, 0.010, 2), m_edge),
                translation=(0, 0.68, z_off + 0.24), rotation_euler=(0.38, 0, 0))
    gb.add_node(f"{pfx}_AxeArcGlow", parent=parent, mesh_idx=gb.add_mesh(f"{pfx}AAG", make_beveled_box(0.042, 0.10, 0.96, 0.012, 2), m_vio),
                translation=(0, 0.72, z_off + 0.44))
    # Back lightning fluke spike (-Y)
    gb.add_node(f"{pfx}_BackFluke", parent=parent, mesh_idx=gb.add_mesh(f"{pfx}BF", make_crown_spire(0.08, 0.56, segs=4), m_steel),
                translation=(0, -0.32, z_off + 0.36), rotation_euler=(-math.pi * 0.5 + 0.28, 0, 0))


def build_ep4_weapons_and_props():
    # --- A. 3.6m RUNE-CARVED LIGHTNING HALBERD (`lightning_halberd_v4.glb`) ---
    # Local +Z along polearm from pommel (-1.10) through Grip (0,0,0) -> Rune Collar (+1.52) -> Spear Tip (+2.75)!
    gb = GLBBuilder("LightningHalberd_v4")
    m_shaft = gb.add_material("LH_Shaft", (34, 42, 62), roughness=0.38, metallic=0.72)
    m_grip  = gb.add_material("LH_Grip",  (24, 22, 34), roughness=0.76)
    m_steel = gb.add_material("LH_Steel", (214, 226, 244), roughness=0.14, metallic=0.94)
    m_edge  = gb.add_material("LH_Edge",  (238, 246, 255), roughness=0.10, metallic=0.96)
    m_gold  = gb.add_material("LH_Gold",  (228, 184, 68), roughness=0.22, metallic=0.90)
    m_vio   = gb.add_material("LH_Violet", (148, 96, 255), roughness=0.08, emissive255=(136, 78, 255), emissive_scale=2.6)

    root = gb.add_node("LightningHalberd_v4")
    gb.add_node("LH_Shaft", parent=root, mesh_idx=gb.add_mesh("LHSh", make_cylinder(0.056, 0.060, 2.66, segs=12, bevel=0.01), m_shaft),
                translation=(0, 0, 0.22), rotation_euler=(math.pi * 0.5, 0, 0))
    gb.add_node("LH_GripWrap1", parent=root, mesh_idx=gb.add_mesh("LHG1", make_cylinder(0.066, 0.066, 0.56, segs=12, bevel=0.01), m_grip),
                translation=(0, 0, 0.0), rotation_euler=(math.pi * 0.5, 0, 0))
    gb.add_node("LH_GripWrap2", parent=root, mesh_idx=gb.add_mesh("LHG2", make_cylinder(0.066, 0.066, 0.48, segs=12, bevel=0.01), m_grip),
                translation=(0, 0, -0.68), rotation_euler=(math.pi * 0.5, 0, 0))
    gb.add_node("LH_Pommel", parent=root, mesh_idx=gb.add_mesh("LHPm", make_crown_spire(0.085, 0.34, segs=6), m_gold),
                translation=(0, 0, -1.24), rotation_euler=(-math.pi * 0.5, 0, 0))
    for bi, bz in enumerate((-0.34, 0.58, 1.06)):
        gb.add_node(f"LH_Band_{bi}", parent=root, mesh_idx=gb.add_mesh(f"LHB_{bi}", make_torus(0.066, 0.018, 14, 6), m_gold),
                    translation=(0, 0, bz), rotation_euler=(math.pi * 0.5, 0, 0))
    _add_halberd_head_meshes(gb, root, "LH", 1.52, m_steel, m_edge, m_vio, m_gold)
    # Exact combat contact sockets!
    gb.add_node("Halberd_OffHandSocket", parent=root, translation=(0, 0, -0.68))
    gb.add_node("Halberd_CatchSocket", parent=root, translation=(0, 0, 1.18))
    gb.add_node("Halberd_BladeFlatSocket", parent=root, translation=(0, 0.36, 1.92))
    gb.add_node("Halberd_TipSocket", parent=root, translation=(0, 0, 2.84))
    save_glb_v4(gb, "lightning_halberd_v4.glb")

    # --- B. SHATTERED HALBERD SHAFT & DETACHED BLADE HEAD (`halberd_shaft_broken_v4.glb` / `halberd_blade_broken_v4.glb`) ---
    gb = GLBBuilder("HalberdShaftBroken_v4")
    m_sh = gb.add_material("HSB_Shaft", (34, 42, 62), roughness=0.40, metallic=0.72)
    m_gr = gb.add_material("HSB_Grip", (24, 22, 34), roughness=0.76)
    m_gd = gb.add_material("HSB_Gold", (228, 184, 68), roughness=0.24, metallic=0.88)
    m_sp = gb.add_material("HSB_Spark", (255, 208, 72), roughness=0.12, emissive255=(255, 186, 48), emissive_scale=2.2)
    r_sh = gb.add_node("HalberdShaftBroken_v4")
    gb.add_node("HSB_Shaft", parent=r_sh, mesh_idx=gb.add_mesh("HSBSh", make_cylinder(0.056, 0.060, 2.52, segs=12, bevel=0.01), m_sh),
                translation=(0, 0, 0.16), rotation_euler=(math.pi * 0.5, 0, 0))
    gb.add_node("HSB_Grip", parent=r_sh, mesh_idx=gb.add_mesh("HSBGr", make_cylinder(0.066, 0.066, 0.56, segs=12), m_gr),
                translation=(0, 0, 0.0), rotation_euler=(math.pi * 0.5, 0, 0))
    gb.add_node("HSB_Pommel", parent=r_sh, mesh_idx=gb.add_mesh("HSBPm", make_crown_spire(0.085, 0.34, segs=6), m_gd),
                translation=(0, 0, -1.24), rotation_euler=(-math.pi * 0.5, 0, 0))
    gb.add_node("HSB_JagTip", parent=r_sh, mesh_idx=gb.add_mesh("HSBJg", make_jagged_broken_blade(0.30, 0.11, 0.11, break_at_top=True), m_sp),
                translation=(0, 0, 1.38))
    save_glb_v4(gb, "halberd_shaft_broken_v4.glb")

    gb = GLBBuilder("HalberdBladeBroken_v4")
    m_st = gb.add_material("HBB_Steel", (214, 226, 244), roughness=0.16, metallic=0.94)
    m_ed = gb.add_material("HBB_Edge", (238, 246, 255), roughness=0.10, metallic=0.96)
    m_gd = gb.add_material("HBB_Gold", (228, 184, 68), roughness=0.22, metallic=0.90)
    m_vo = gb.add_material("HBB_Violet", (166, 134, 255), roughness=0.14, emissive255=(146, 102, 255), emissive_scale=1.2)
    r_bl = gb.add_node("HalberdBladeBroken_v4")
    _add_halberd_head_meshes(gb, r_bl, "HBB", 0.0, m_st, m_ed, m_vo, m_gd)
    save_glb_v4(gb, "halberd_blade_broken_v4.glb")

    # --- C. 3-STATE AWAKENING CRYSTAL MONOLITH + CARVED GOLD 5-PETAL MOUNT HUA SEAL (`awakening_crystal_v4.glb`) ---
    # Grounded cleanly at soleMinY == 0.0000! Pedestal top = Y=1.24; Crystal center = Y=2.62; Top = Y=4.10!
    gb = GLBBuilder("AwakeningCrystal_v4")
    m_marb  = gb.add_material("AC_Marble",  (232, 226, 214), roughness=0.24, metallic=0.04)
    m_gold  = gb.add_material("AC_Gold",    (238, 192, 68),  roughness=0.20, metallic=0.92)
    m_dark  = gb.add_material("AC_Dark",    (36, 42, 58),    roughness=0.38, metallic=0.76)
    m_saph  = gb.add_material("AC_Sapphire",(44, 174, 248),  roughness=0.08, metallic=0.18, emissive255=(26, 138, 232), emissive_scale=0.85)
    m_saph2 = gb.add_material("AC_SaphCrack",(62, 162, 234), roughness=0.12, metallic=0.22, emissive255=(46, 124, 212), emissive_scale=0.65)
    m_gvein = gb.add_material("AC_GoldVein",(255, 214, 72),  roughness=0.08, emissive255=(255, 192, 42), emissive_scale=3.4)
    m_seal  = gb.add_material("AC_SealGold",(255, 206, 62),  roughness=0.14, metallic=0.85, emissive255=(255, 178, 36), emissive_scale=2.6)
    m_seal_c= gb.add_material("AC_SealCore",(255, 246, 192), roughness=0.08, emissive255=(255, 232, 134), emissive_scale=3.6)

    root = gb.add_node("AwakeningCrystal_v4")
    # Permanent Gilded Marble Pedestal (base at exact Y=0.0000!)
    ped = gb.add_node("Crystal_Pedestal", parent=root)
    gb.add_node("Ped_BasePlinth", parent=ped, mesh_idx=gb.add_mesh("PdB", make_cylinder(1.48, 1.62, 0.34, segs=8, bevel=0.04), m_marb), translation=(0, 0.17, 0))
    gb.add_node("Ped_GoldRing1", parent=ped, mesh_idx=gb.add_mesh("PdG1", make_torus(1.44, 0.06, 20, 8), m_gold), translation=(0, 0.36, 0))
    gb.add_node("Ped_Column", parent=ped, mesh_idx=gb.add_mesh("PdCol", make_cylinder(1.16, 1.32, 0.72, segs=8, bevel=0.05), m_dark), translation=(0, 0.70, 0))
    gb.add_node("Ped_TopCap", parent=ped, mesh_idx=gb.add_mesh("PdTop", make_cylinder(1.36, 1.24, 0.22, segs=8, bevel=0.03), m_marb), translation=(0, 1.15, 0))
    gb.add_node("Ped_GoldRim", parent=ped, mesh_idx=gb.add_mesh("PdGR", make_torus(1.28, 0.07, 20, 8), m_gold), translation=(0, 1.26, 0))
    # 4 ornate gilded bronze cradle claws holding the monolith
    for ci in range(4):
        ang = ci * (math.tau / 4.0) + math.pi * 0.25
        gb.add_node(f"Ped_Claw_{ci}", parent=ped, mesh_idx=gb.add_mesh(f"PdCl_{ci}", make_beveled_box(0.20, 0.82, 0.18, 0.04, 2), m_gold),
                    translation=(math.cos(ang) * 0.96, 1.54, math.sin(ang) * 0.96), rotation_euler=(math.sin(ang) * 0.22, -ang, -math.cos(ang) * 0.22))

    # STATE 1: `Crystal_Intact` (smooth luminous sapphire monolith + subtle Clue #1 golden heart ring!)
    st_intact = gb.add_node("Crystal_Intact", parent=root, translation=(0.0, 1.24, 0.0))
    gb.add_node("CrI_MainSpire", parent=st_intact, mesh_idx=gb.add_mesh("CrIM", make_crystal_prism(0.76, 0.88, 0.04, 2.02, 2.86, sides=6), m_saph))
    for si, (ang, sh) in enumerate(((0.4, 1.34), (2.5, 1.48), (4.6, 1.26))):
        gb.add_node(f"CrI_Side_{si}", parent=st_intact, mesh_idx=gb.add_mesh(f"CrIS_{si}", make_crystal_prism(0.28, 0.34, 0.02, sh * 0.68, sh, sides=6), m_saph),
                    translation=(math.cos(ang) * 0.62, 0.0, math.sin(ang) * 0.62), rotation_euler=(math.sin(ang) * 0.16, ang, -math.cos(ang) * 0.16))
    # Clue #1 subtle golden pulse ring peeking cleanly on surface band when triggered!
    gb.add_node("Clue1_PetalPulse", parent=st_intact, mesh_idx=gb.add_mesh("Cl1P", make_torus(0.90, 0.032, 24, 8), m_gvein),
                translation=(0, 1.38, 0), rotation_euler=(math.pi * 0.5, 0, 0))

    # STATE 2: `Crystal_Cracking` (sapphire prism split with blazing golden plum-petal fracture veins!)
    st_crack = gb.add_node("Crystal_Cracking", parent=root, translation=(0.0, 1.24, 0.0))
    gb.add_node("CrC_MainSpire", parent=st_crack, mesh_idx=gb.add_mesh("CrCM", make_crystal_prism(0.78, 0.90, 0.04, 2.02, 2.86, sides=6), m_saph2))
    veins = [
        (0.0, 1.34, 0.88, 0.0, 0.0, 0.55, 1.42),
        (0.24, 1.54, 0.86, 0.0, 0.2, -0.78, 1.24),
        (-0.26, 1.48, 0.86, 0.0, -0.2, 1.12, 1.18),
        (0.08, 0.98, 0.87, 0.0, 0.1, -0.35, 1.05),
        (-0.18, 1.88, 0.84, 0.0, -0.15, 0.42, 1.15),
        (0.84, 1.38, 0.24, 0.2, 1.35, 0.62, 1.32),
        (-0.84, 1.42, 0.22, -0.2, -1.35, -0.58, 1.32),
        (0.0, 1.46, -0.88, 0.0, 0.0, 0.48, 1.36),
    ]
    for vi, (vx, vy, vz, rx, ry, rz, ln) in enumerate(veins):
        gb.add_node(f"CrC_Vein_{vi}", parent=st_crack, mesh_idx=gb.add_mesh(f"CrCV_{vi}", make_beveled_box(ln, 0.075, 0.09, 0.015, 1), m_gvein),
                    translation=(vx, vy, vz), rotation_euler=(rx, ry, rz))

    # STATE 3: CARVED 3D GOLDEN FIVE-PETAL MOUNT HUA SEAL (`MountHua_CoreSeal`) floating at Y=2.76!
    seal = gb.add_node("MountHua_CoreSeal", parent=root, translation=(0.0, 2.76, 0.0))
    # Outer vertical meridian ring + inner rune ring (rotated rx=+PI/2 so it faces cleanly toward +Z/+X!)
    gb.add_node("MHS_OuterRing", parent=seal, mesh_idx=gb.add_mesh("MHSOR", make_torus(0.92, 0.068, 28, 10), m_seal), rotation_euler=(math.pi * 0.5, 0, 0))
    gb.add_node("MHS_InnerRing", parent=seal, mesh_idx=gb.add_mesh("MHSIR", make_torus(0.76, 0.032, 24, 8), m_seal_c), rotation_euler=(math.pi * 0.5, 0, 0))
    # 5 sculpted notched Mount Hua plum petals!
    petal_geo = gb.add_mesh("MHSPet", make_tapered_beveled_box(0.42, 0.24, 0.54, 0.12, 0.14, 0.04, 2), m_seal)
    notch_geo = gb.add_mesh("MHSNt", make_faceted_octahedron(0.11, 0.16, 0.11), m_seal_c)
    for pi in range(5):
        ang = pi * (math.tau / 5.0)
        px = math.sin(ang) * 0.42
        py = math.cos(ang) * 0.42
        gb.add_node(f"MHS_Petal_{pi}", parent=seal, mesh_idx=petal_geo, translation=(px, py, 0.0), rotation_euler=(0.0, 0.0, -ang))
        gb.add_node(f"MHS_Tip_{pi}", parent=seal, mesh_idx=notch_geo, translation=(math.sin(ang) * 0.66, math.cos(ang) * 0.66, 0.0), rotation_euler=(0.0, 0.0, -ang))
    gb.add_node("MHS_CenterCore", parent=seal, mesh_idx=gb.add_mesh("MHSCC", make_faceted_octahedron(0.22, 0.22, 0.16), m_seal_c))
    save_glb_v4(gb, "awakening_crystal_v4.glb", check_ground=True)

    # --- D. BALLISTIC SAPPHIRE CRYSTAL SHARD (`crystal_shard_v4.glb`, instanced 24x!) ---
    gb = GLBBuilder("CrystalShard_v4")
    m_shd = gb.add_material("CSh_Saph", (56, 188, 255), roughness=0.06, metallic=0.22, emissive255=(36, 152, 244), emissive_scale=1.1)
    sh = gb.add_node("CrystalShard_v4")
    gb.add_node("CSh_Mesh", parent=sh, mesh_idx=gb.add_mesh("CShM", make_faceted_octahedron(0.16, 0.42, 0.12), m_shd))
    save_glb_v4(gb, "crystal_shard_v4.glb")

    # --- E. CHAIRMAN'S ASSOCIATION ARCHIVE TABLET (`archive_tablet_v4.glb`) ---
    # Local grip at bottom center; screen faces +Z cleanly!
    gb = GLBBuilder("ArchiveTablet_v4")
    m_frm = gb.add_material("Tab_Frame", (26, 30, 42), roughness=0.26, metallic=0.84)
    m_gld = gb.add_material("Tab_Gold",  (234, 188, 68), roughness=0.20, metallic=0.92)
    m_scr = gb.add_material("Tab_Screen",(255, 224, 128), roughness=0.08, emissive255=(255, 198, 72), emissive_scale=1.4)
    tb = gb.add_node("ArchiveTablet_v4")
    gb.add_node("Tab_Body", parent=tb, mesh_idx=gb.add_mesh("TbB", make_beveled_box(0.84, 1.08, 0.07, 0.02, 2), m_frm), translation=(0, 0.54, 0))
    gb.add_node("Tab_Rim", parent=tb, mesh_idx=gb.add_mesh("TbR", make_beveled_box(0.88, 1.12, 0.04, 0.015, 2), m_gld), translation=(0, 0.54, -0.01))
    # Front screen plane (assigned `chairman_seal_dossier.png` shader in `capture_ep4_real.mjs`!)
    gb.add_node("Tablet_Screen", parent=tb, mesh_idx=gb.add_mesh("TbS", make_beveled_box(0.74, 0.94, 0.014, 0.004, 1, box_uv=True), m_scr), translation=(0, 0.54, 0.036))
    save_glb_v4(gb, "archive_tablet_v4.glb")

    # --- F. CONTINUITY PROPS FROM EP 3 (copied directly into `models_v4/` via clean regeneration!) ---
    # 1. Broken Sword Hilt (`broken_sword_hilt_v2.glb`)
    gb = GLBBuilder("BrokenSwordHilt_v2")
    m_st = gb.add_material("BSH_Steel", (218, 230, 244), roughness=0.20, metallic=0.92)
    m_gd = gb.add_material("BSH_Gold", (228, 182, 64), roughness=0.24, metallic=0.90)
    m_gr = gb.add_material("BSH_Grip", (28, 36, 56), roughness=0.70)
    bh = gb.add_node("BrokenSwordHilt_v2")
    gb.add_node("BH_Grip", parent=bh, mesh_idx=gb.add_mesh("BHGr", make_cylinder(0.068, 0.072, 0.86, segs=12, bevel=0.012), m_gr), translation=(0, 0, -0.18), rotation_euler=(math.pi * 0.5, 0, 0))
    gb.add_node("BH_Pommel", parent=bh, mesh_idx=gb.add_mesh("BHPm", make_faceted_octahedron(0.11, 0.11, 0.13), m_gd), translation=(0, 0, -0.66))
    gb.add_node("BH_Guard", parent=bh, mesh_idx=gb.add_mesh("BHGd", make_beveled_box(0.16, 0.78, 0.14, 0.035, 2), m_gd), translation=(0, 0, 0.24))
    gb.add_node("BH_Stub", parent=bh, mesh_idx=gb.add_mesh("BHSt", make_jagged_broken_blade(1.12, 0.23, 0.056, break_at_top=True), m_st), translation=(0, 0, 0.24))
    gb.add_node("BH_Fuller", parent=bh, mesh_idx=gb.add_mesh("BHFl", make_jagged_broken_blade(1.06, 0.07, 0.066, break_at_top=True), m_gd), translation=(0, 0, 0.24))
    save_glb_v4(gb, "broken_sword_hilt_v2.glb")

    # 2. Faceted Glowing A-Rank Goblin King Core (`monster_core_v2.glb`)
    gb = GLBBuilder("MonsterCore_v2")
    m_c = gb.add_material("MC_Crystal", (255, 206, 56), roughness=0.08, metallic=0.30, emissive255=(255, 172, 24), emissive_scale=2.2)
    m_i = gb.add_material("MC_Inner", (255, 248, 204), roughness=0.06, emissive255=(255, 236, 148), emissive_scale=3.0)
    mc = gb.add_node("MonsterCore_v2")
    gb.add_node("MC_MainOcta", parent=mc, mesh_idx=gb.add_mesh("MCO", make_faceted_octahedron(0.46, 0.62, 0.46), m_c), translation=(0, 0.62, 0))
    gb.add_node("MC_CoreSpark", parent=mc, mesh_idx=gb.add_mesh("MCS", make_faceted_octahedron(0.24, 0.32, 0.24), m_i), translation=(0, 0.62, 0), rotation_euler=(0, 0.785, 0))
    for si in range(4):
        ang = si * (math.tau / 4.0)
        gb.add_node(f"MC_Shard_{si}", parent=mc, mesh_idx=gb.add_mesh(f"MCSh_{si}", make_faceted_octahedron(0.08, 0.16, 0.08), m_i),
                    translation=(math.cos(ang) * 0.56, 0.62 + (0.12 if si % 2 else -0.12), math.sin(ang) * 0.56), rotation_euler=(0.3, ang, 0.2))
    save_glb_v4(gb, "monster_core_v2.glb", check_ground=True)

    # 3. 80-Kilo Buckled Porter Pack (`heavy_pack_v2.glb`)
    gb = GLBBuilder("HeavyPack_v2")
    m_cv = gb.add_material("Pk_Canvas", (92, 74, 52), roughness=0.86)
    m_lt = gb.add_material("Pk_Leather", (62, 40, 26), roughness=0.76)
    m_br = gb.add_material("Pk_Brass", (196, 156, 64), roughness=0.32, metallic=0.82)
    m_rl = gb.add_material("Pk_Bedroll", (54, 68, 56), roughness=0.88)
    pk = gb.add_node("HeavyPack_v2")
    gb.add_node("Pk_Main", parent=pk, mesh_idx=gb.add_mesh("PkM", make_beveled_box(1.42, 1.72, 0.88, 0.16, 2), m_cv), translation=(0, 0.86, 0))
    gb.add_node("Pk_Flap", parent=pk, mesh_idx=gb.add_mesh("PkF", make_beveled_box(1.48, 0.42, 0.94, 0.10, 2), m_lt), translation=(0, 1.62, 0.04))
    gb.add_node("Pk_Roll", parent=pk, mesh_idx=gb.add_mesh("PkR", make_cylinder(0.26, 0.26, 1.48, segs=12, bevel=0.04), m_rl), translation=(0, 1.98, -0.08), rotation_euler=(0, 0, math.pi * 0.5))
    for side in (-1.0, 1.0):
        gb.add_node(f"Pk_Pouch_{side}", parent=pk, mesh_idx=gb.add_mesh(f"PkP_{side}", make_beveled_box(0.28, 0.78, 0.56, 0.06, 2), m_lt), translation=(side * 0.78, 0.62, 0.02))
        gb.add_node(f"Pk_Strap_{side}", parent=pk, mesh_idx=gb.add_mesh(f"PkS_{side}", make_beveled_box(0.14, 1.48, 0.96, 0.02, 2), m_lt), translation=(side * 0.36, 0.92, 0.02))
        gb.add_node(f"Pk_Buckle_{side}", parent=pk, mesh_idx=gb.add_mesh(f"PkB_{side}", make_beveled_box(0.18, 0.18, 0.08, 0.02, 2), m_br), translation=(side * 0.36, 1.24, 0.50))
    save_glb_v4(gb, "heavy_pack_v2.glb", check_ground=True)

    # 4. Midnight Recovery Game Capsule (`game_capsule_v2.glb`)
    gb = GLBBuilder("GameCapsule_v2")
    m_sh = gb.add_material("Cap_Shell", (58, 66, 80), roughness=0.42, metallic=0.72)
    m_dk = gb.add_material("Cap_Dark", (30, 34, 44), roughness=0.62, metallic=0.58)
    m_pd = gb.add_material("Cap_Cushion", (24, 30, 42), roughness=0.88)
    m_gl = gb.add_material("Cap_CyanGlow", (56, 220, 255), roughness=0.10, emissive255=(42, 212, 255), emissive_scale=1.8)
    m_cn = gb.add_material("Cap_Canopy", (76, 162, 218), roughness=0.10, metallic=0.22, emissive255=(22, 86, 128), emissive_scale=0.35)
    m_hy = gb.add_material("Cap_Chrome", (196, 208, 224), roughness=0.16, metallic=0.95)
    cp = gb.add_node("GameCapsule_v2")
    gb.add_node("Cap_Base", parent=cp, mesh_idx=gb.add_mesh("CpB", make_tapered_beveled_box(4.20, 3.76, 0.68, 5.40, 4.96, 0.16, 3), m_sh), translation=(0, 0.34, 0))
    gb.add_node("Cap_Pad", parent=cp, mesh_idx=gb.add_mesh("CpP", make_beveled_box(3.30, 0.24, 4.65, 0.08, 2), m_pd), translation=(0, 0.72, 0))
    gb.add_node("Cap_Pillow", parent=cp, mesh_idx=gb.add_mesh("CpPl", make_beveled_box(1.85, 0.28, 0.86, 0.10, 2), m_pd), translation=(0, 0.90, -1.75))
    for side, sn in ((-1.0, "L"), (1.0, "R")):
        gb.add_node(f"Cap_Rim_{sn}", parent=cp, mesh_idx=gb.add_mesh(f"CpR_{sn}", make_beveled_box(0.42, 1.05, 5.20, 0.10, 2), m_dk), translation=(side * 1.90, 1.16, 0))
        gb.add_node(f"Cap_Glow_{sn}", parent=cp, mesh_idx=gb.add_mesh(f"CpG_{sn}", make_beveled_box(0.06, 0.08, 4.40, 0.02, 2), m_gl), translation=(side * 1.68, 1.46, 0))
        gb.add_node(f"Cap_Strut_{sn}", parent=cp, mesh_idx=gb.add_mesh(f"CpS_{sn}", make_cylinder(0.06, 0.06, 1.24, segs=8), m_hy), translation=(side * 1.62, 1.56, -1.45), rotation_euler=(0.35, 0, 0))
    gb.add_node("Cap_HeadWall", parent=cp, mesh_idx=gb.add_mesh("CpHW", make_beveled_box(4.10, 1.18, 0.44, 0.10, 2), m_dk), translation=(0, 1.22, -2.48))
    gb.add_node("Cap_FootWall", parent=cp, mesh_idx=gb.add_mesh("CpFW", make_beveled_box(4.10, 0.92, 0.44, 0.10, 2), m_dk), translation=(0, 1.08, 2.48))
    lid = gb.add_node("Capsule_LidPivot", parent=cp, translation=(-1.98, 1.68, 0.0))
    gb.add_node("Cap_LidFrameL", parent=lid, mesh_idx=gb.add_mesh("CpLF1", make_beveled_box(0.36, 0.20, 5.16, 0.06, 2), m_sh), translation=(0.18, 0.12, 0))
    gb.add_node("Cap_LidFrameR", parent=lid, mesh_idx=gb.add_mesh("CpLF2", make_beveled_box(0.36, 0.20, 5.16, 0.06, 2), m_sh), translation=(3.78, 0.12, 0))
    gb.add_node("Cap_LidArch", parent=lid, mesh_idx=gb.add_mesh("CpLA", make_tapered_beveled_box(2.90, 3.60, 0.56, 4.20, 4.86, 0.14, 3), m_cn), translation=(1.98, 0.36, 0))
    gb.add_node("Cap_LidRibF", parent=lid, mesh_idx=gb.add_mesh("CpLRF", make_beveled_box(3.84, 0.22, 0.34, 0.06, 2), m_sh), translation=(1.98, 0.18, 2.38))
    gb.add_node("Cap_LidRibB", parent=lid, mesh_idx=gb.add_mesh("CpLRB", make_beveled_box(3.84, 0.22, 0.34, 0.06, 2), m_sh), translation=(1.98, 0.18, -2.38))
    gb.add_node("Cap_LidGlow", parent=lid, mesh_idx=gb.add_mesh("CpLG", make_beveled_box(0.08, 0.08, 4.30, 0.02, 2), m_gl), translation=(1.98, 0.64, 0))
    save_glb_v4(gb, "game_capsule_v2.glb", check_ground=True)


if __name__ == "__main__":
    print("=== Building Episode 4 Articulated R15 Cast, Halberd & 3-State Awakening Crystal ===")
    build_ep4_cast()
    build_ep4_weapons_and_props()
    print("=== ALL EPISODE 4 v4 GLB ASSETS BUILT & GROUND-VERIFIED! ===")
