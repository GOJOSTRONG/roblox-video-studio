#!/usr/bin/env python3
"""
NoahRants Anime-Roblox Power-Style 3D Character GLB Builder (v5)
=================================================================
Upgrades the pure-Python zero-dependency R6 GLB pipeline to match the viral
"In This Town" Anime-Roblox Power aesthetic (ref: dJiDdRuP96g):
  1. Crisp Classic Roblox R6 Proportions & Sharp Chamfers (bevel=0.035..0.05)
     with sleek vertical rounded Roblox Head (1.18 x 1.24 x 1.18, NOT boxy!).
  2. 3D Sculpted Open Long Battle/Academy Trench Coats with razor-thin GLOWING
     NEON EMISSIVE PIPING along hems, lapels, standing collars & cuffs!
  3. 3-Tier Stacked Metallic Shoulder Pauldrons (hq2.jpg Commander signature!).
  4. Glowing 3D Hexagonal Chest Rank Emblem + Glowing Neon Sleeve Rank Stripes
     (thumb_max.jpg & hq3.jpg exact visual signatures!).
  5. Dynamic Multi-Directional Layered Spiky Anime Hair 100% merged inside
     <Name>_Head -> <Name>_Hair with zero temple gaps & zero daylight pinholes!
  6. Exact Ground-Zero Soles: minY == +0.0000 in model space!

Exports 5 production v5 .glb models into assets/characters/:
  - king_gary_v5.glb        (Awakened SS Cat-Summoner Trench Coat + Crimson/Cyan Neon + Gold Crown)
  - valley_tom_v5.glb       (Commander Steel-Gold Long Coat + 3-Tier Gold Pauldrons + Swept Silver Wave Hair)
  - briggs_prince_v5.glb    (Elite Obsidian-Violet Coat + Crimson Neon Piping + Spiky Rival Hair)
  - stepmom_queen_v5.glb    (Sovereign Obsidian-Plum Royal Trench Gown + Flared Gold Pauldrons + Ruby Crown)
  - academy_student_v5.glb  (Dark Neon-Trimmed Academy Crowd Student with Glowing Sleeve Bars)

Usage:
    python3 scripts/build_v5_anime_faces.py
    python3 scripts/build_v5_noahrants_glb.py
"""

import math
import os
import struct
import json
import sys

# Reuse proven pure-Python glTF 2.0 packager & geometry primitives from v4!
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_v4_characters_glb import (
    GLBBuilder,
    MeshData,
    make_beveled_box,
    make_cylinder,
    make_torus,
    make_molded_scalp_dome,
    make_diamond_hair_lock,
    make_crown_spire,
    load_face_png_on_skin,
)

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_DIR = os.path.join(REPO_ROOT, "assets", "characters")
TEX_V5 = os.path.join(REPO_ROOT, "assets", "characters", "textures", "v5")


def make_roblox_head_mesh():
    """
    Sleek Classic Roblox R6 Rounded-Cylinder/Chamfered Head (1.18 x 1.24 x 1.18)
    with front-only face UV projection (single primitive -> 100% setFace() drop-in!).
    Much closer to authentic Roblox Studio R6 head ratio than chunky wide cubes!
    """
    mesh = make_beveled_box(1.18, 1.24, 1.18, bevel=0.25, segs=4, front_face_uv=False)
    # Recompute exact tight front-only face UV calibrated to 1.18 x 1.24 front face
    uvs = []
    for (vx, vy, vz), (nx, ny, nz) in zip(mesh.positions, mesh.normals):
        if nz > 0.44:
            u = max(0.01, min(0.99, 0.5 + vx / 1.12))
            v = max(0.01, min(0.99, 0.5 - vy / 1.16))
            uvs.append((u, v))
        else:
            uvs.append((0.01, 0.01))
    mesh.uvs = uvs
    return mesh


def build_base_r6_v5(
    gb, name, skin_255, face_path,
    torso_mat, sleeve_mat, pants_mat, shoe_mat, sole_mat,
    tall=1.0, shoulder_w=1.0,
):
    """
    Crisp Classic Roblox R6 Rig (v5) with sharp authentic R6 chamfers (bevel=0.04),
    sleek classic Roblox head (1.18 x 1.24 x 1.18), exact minY == 0.0000 soles,
    and rigid HandSocket_L/R + CrownSocket.
    """
    m_skin = gb.add_material(f"{name}_Skin", skin_255, roughness=0.46)
    face_png = load_face_png_on_skin(face_path, skin_255, size=512)
    face_tex = gb.add_image_texture(f"{name}_FaceTex", face_png, clamp_edge=True)
    m_face = gb.add_material(f"{name}_HeadFace", roughness=0.40, tex_idx=face_tex)

    root = gb.add_node(name, scale=(1.0, tall, 1.0) if abs(tall - 1.0) > 1e-4 else None)

    # --- CRISP CLASSIC R6 LEGS (pivot Y=2.00; Sole minY = exact 0.0000!) ---
    pants_geo = gb.add_mesh(f"{name}_PantsGeo", make_beveled_box(0.96, 1.58, 0.96, bevel=0.042, segs=2, box_uv=True), pants_mat)
    shoe_geo = gb.add_mesh(f"{name}_ShoeGeo", make_beveled_box(0.99, 0.31, 1.08, bevel=0.040, segs=2), shoe_mat)
    sole_geo = gb.add_mesh(f"{name}_SoleGeo", make_beveled_box(1.01, 0.13, 1.12, bevel=0.025, segs=2), sole_mat)

    legs = {}
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        leg = gb.add_node(f"{name}_Leg_{sname}", parent=root, translation=(side * 0.50, 2.00, 0.0))
        gb.add_node(f"{name}_Pants_{sname}", parent=leg, mesh_idx=pants_geo, translation=(0.0, -0.79, 0.0))
        gb.add_node(f"{name}_Shoe_{sname}", parent=leg, mesh_idx=shoe_geo, translation=(0.0, -1.725, 0.05))
        gb.add_node(f"{name}_Sole_{sname}", parent=leg, mesh_idx=sole_geo, translation=(0.0, -1.935, 0.05))
        legs[sname] = leg

    # --- CRISP CLASSIC R6 TORSO (pivot Y=2.00; 2.00 x 2.00 x 1.02) ---
    torso = gb.add_node(f"{name}_Torso", parent=root, translation=(0.0, 2.00, 0.0))
    tw = 2.00 * shoulder_w
    torso_geo = gb.add_mesh(f"{name}_TorsoMeshGeo", make_beveled_box(tw, 2.00, 1.02, bevel=0.045, segs=2, box_uv=True), torso_mat)
    gb.add_node(f"{name}_TorsoMesh", parent=torso, mesh_idx=torso_geo, translation=(0.0, 1.00, 0.0))

    # --- CRISP CLASSIC R6 ARMS (pivot X=±1.49, Y=1.72) ---
    sleeve_geo = gb.add_mesh(f"{name}_SleeveGeo", make_beveled_box(0.96, 1.54, 0.96, bevel=0.042, segs=2, box_uv=True), sleeve_mat)
    hand_geo = gb.add_mesh(f"{name}_HandGeo", make_beveled_box(0.90, 0.44, 0.90, bevel=0.055, segs=2), m_skin)

    arms = {}
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        arm = gb.add_node(f"{name}_Arm_{sname}", parent=torso, translation=(side * (1.00 * shoulder_w + 0.49), 1.72, 0.0))
        gb.add_node(f"{name}_Sleeve_{sname}", parent=arm, mesh_idx=sleeve_geo, translation=(0.0, -0.49, 0.0))
        gb.add_node(f"{name}_Hand_{sname}", parent=arm, mesh_idx=hand_geo, translation=(0.0, -1.46, 0.0))
        gb.add_node(f"{name}_HandSocket_{sname}", parent=arm, translation=(0.0, -1.46, 0.06))
        arms[sname] = arm

    # --- SLEEK CLASSIC ROBLOX R6 HEAD (pivot Y=2.02; HeadMesh 1.18 x 1.24 x 1.18!) ---
    head = gb.add_node(f"{name}_Head", parent=torso, translation=(0.0, 2.02, 0.0))
    neck_geo = gb.add_mesh(f"{name}_NeckGeo", make_cylinder(0.32, 0.31, 0.28, segs=18, bevel=0.02), m_skin)
    gb.add_node(f"{name}_Neck", parent=head, mesh_idx=neck_geo, translation=(0.0, 0.06, 0.0))

    head_geo = gb.add_mesh(f"{name}_HeadMeshGeo", make_roblox_head_mesh(), m_face)
    gb.add_node(f"{name}_HeadMesh", parent=head, mesh_idx=head_geo, translation=(0.0, 0.64, 0.0))
    gb.add_node(f"{name}_CrownSocket", parent=head, translation=(0.0, 1.24, 0.0))

    return {
        "root": root, "torso": torso, "head": head,
        "arm_l": arms["L"], "arm_r": arms["R"],
        "leg_l": legs["L"], "leg_r": legs["R"],
        "m_skin": m_skin,
    }


def add_lock(gb, name, pts_xyzr, mat_idx, parent, twist_rad=0.0, width_scale=1.0, thick_scale=1.0):
    mesh = make_diamond_hair_lock(pts_xyzr, twist_rad=twist_rad, segs_per_span=5, width_scale=width_scale, thick_scale=thick_scale)
    mid = gb.add_mesh(name, mesh, mat_idx)
    return gb.add_node(name, parent=parent, mesh_idx=mid)


def add_neon_trench_coat(gb, name, torso, arm_l, arm_r, m_coat, m_trim, m_trim2=None, long_skirts=True, collar_h=0.34):
    """
    Signature NoahRants 3D Open Battle/Academy Trench Coat (hq3.jpg & hq2.jpg):
      - Left & right sculpted coat lapels/panels + glowing vertical neon piping
      - Crisp standing battle collar framing neck with glowing rim
      - Long draped lower coat skirts extending smoothly past the hips/knees
      - Glowing neon wrist cuff rings + glowing neon sleeve rank bars!
    """
    m_acc = m_trim2 if m_trim2 is not None else m_trim

    # Standing split battle collar framing neck back & sides cleanly
    col_back = gb.add_mesh(f"{name}_ColBack", make_beveled_box(1.56, collar_h, 0.14, 0.03, 2), m_coat)
    gb.add_node(f"{name}_ColBack", parent=torso, mesh_idx=col_back, translation=(0.0, 2.02 + collar_h * 0.35, -0.46), rotation_euler=(-0.18, 0.0, 0.0))
    col_rim = gb.add_mesh(f"{name}_ColRim", make_beveled_box(1.58, 0.06, 0.16, 0.015, 2), m_trim)
    gb.add_node(f"{name}_ColRim", parent=torso, mesh_idx=col_rim, translation=(0.0, 2.02 + collar_h * 0.85, -0.49), rotation_euler=(-0.18, 0.0, 0.0))

    for side, sname in ((-1.0, "L"), (1.0, "R")):
        # Front coat lapel panel flanking center undershirt
        panel = gb.add_mesh(f"{name}_CoatPanel_{sname}", make_beveled_box(0.76, 1.98, 0.14, 0.03, 2), m_coat)
        gb.add_node(f"{name}_CoatPanel_{sname}", parent=torso, mesh_idx=panel, translation=(side * 0.64, 0.99, 0.50))
        # Razor-thin glowing vertical neon lapel piping!
        pipe = gb.add_mesh(f"{name}_CoatPipe_{sname}", make_beveled_box(0.065, 1.96, 0.07, 0.015, 2), m_trim)
        gb.add_node(f"{name}_CoatPipe_{sname}", parent=torso, mesh_idx=pipe, translation=(side * 0.27, 0.99, 0.56))
        # Collar side wing
        cwing = gb.add_mesh(f"{name}_ColWing_{sname}", make_beveled_box(0.14, collar_h, 0.72, 0.03, 2), m_coat)
        gb.add_node(f"{name}_ColWing_{sname}", parent=torso, mesh_idx=cwing, translation=(side * 0.74, 2.02 + collar_h * 0.35, -0.14))

        if long_skirts:
            # Lower trench coat side/front skirt flaps draping past knees with neon vertical edge!
            skirt_f = gb.add_mesh(f"{name}_SkirtF_{sname}", make_beveled_box(0.76, 1.52, 0.14, 0.03, 2), m_coat)
            gb.add_node(f"{name}_SkirtF_{sname}", parent=torso, mesh_idx=skirt_f, translation=(side * 0.68, -0.74, 0.50))
            spipe = gb.add_mesh(f"{name}_SkirtPipe_{sname}", make_beveled_box(0.065, 1.52, 0.07, 0.015, 2), m_trim)
            gb.add_node(f"{name}_SkirtPipe_{sname}", parent=torso, mesh_idx=spipe, translation=(side * 0.31, -0.74, 0.56))
            skirt_s = gb.add_mesh(f"{name}_SkirtS_{sname}", make_beveled_box(0.14, 1.52, 1.08, 0.03, 2), m_coat)
            gb.add_node(f"{name}_SkirtS_{sname}", parent=torso, mesh_idx=skirt_s, translation=(side * 1.02, -0.74, 0.0))

    # Solid back coat skirt panel (seamless back drape!)
    if long_skirts:
        back_sk = gb.add_mesh(f"{name}_BackSkirt", make_beveled_box(2.12, 1.54, 0.14, 0.035, 2), m_coat)
        gb.add_node(f"{name}_BackSkirt", parent=torso, mesh_idx=back_sk, translation=(0.0, -0.75, -0.50))
        back_hem = gb.add_mesh(f"{name}_BackHem", make_beveled_box(2.14, 0.07, 0.16, 0.015, 2), m_acc)
        gb.add_node(f"{name}_BackHem", parent=torso, mesh_idx=back_hem, translation=(0.0, -1.49, -0.50))

    # Glowing neon horizontal stripe + cuff rings on both sleeves (exact hq3.jpg detail!)
    cuff_geo = gb.add_mesh(f"{name}_NeonCuff", make_beveled_box(1.01, 0.09, 1.01, 0.02, 2), m_trim)
    cuff2_geo = gb.add_mesh(f"{name}_NeonBand", make_beveled_box(1.01, 0.06, 1.01, 0.015, 2), m_acc)
    for arm, sname in ((arm_l, "L"), (arm_r, "R")):
        gb.add_node(f"{name}_Cuff_{sname}", parent=arm, mesh_idx=cuff_geo, translation=(0.0, -1.16, 0.0))
        gb.add_node(f"{name}_Band_{sname}", parent=arm, mesh_idx=cuff2_geo, translation=(0.0, -0.96, 0.0))


def add_tiered_pauldrons(gb, name, torso, m_plate, m_accent, tiers=3, both_sides=True):
    """
    Signature NoahRants Commander 3-Tier Stacked Metallic Shoulder Pauldrons (hq2.jpg!).
    Cleanly embedded onto the upper outer shoulder contour.
    """
    sides = ((-1.0, "L"), (1.0, "R")) if both_sides else ((-1.0, "L"),)
    for side, sname in sides:
        grp = gb.add_node(f"{name}_Pauldron_{sname}", parent=torso, translation=(side * 1.18, 2.02, 0.0))
        for k in range(tiers):
            w = 0.88 - k * 0.09
            d = 1.08 - k * 0.06
            plate = gb.add_mesh(f"{name}_PPlate_{sname}_{k}", make_beveled_box(w, 0.13, d, 0.03, 2), m_plate)
            gb.add_node(
                f"{name}_PPlate_{sname}_{k}", parent=grp, mesh_idx=plate,
                translation=(side * (0.04 + k * 0.07), -k * 0.145, 0.0),
                rotation_euler=(0.0, 0.0, -side * (0.14 + k * 0.08)),
            )
            trim = gb.add_mesh(f"{name}_PTrim_{sname}_{k}", make_beveled_box(w + 0.03, 0.035, d + 0.03, 0.01, 2), m_accent)
            gb.add_node(
                f"{name}_PTrim_{sname}_{k}", parent=grp, mesh_idx=trim,
                translation=(side * (0.04 + k * 0.07), -k * 0.145 - 0.055, 0.0),
                rotation_euler=(0.0, 0.0, -side * (0.14 + k * 0.08)),
            )


def add_hex_rank_badge(gb, name, torso, m_glow, m_core, pos=(0.58, 1.44, 0.62), scale=0.96):
    """
    Signature NoahRants Glowing 3D Hexagonal Chest Rank Emblem (thumb_max.jpg, hq2.jpg, hq3.jpg!).
    Positioned cleanly clear of the coat lapel piping (z=+0.62, x=+0.58) so ALL 6 hexagon edges glow unobstructed!
    """
    badge = gb.add_node(f"{name}_RankBadge", parent=torso, translation=pos, scale=(scale, scale, scale))
    # Outer glowing hexagon ring (6-sided cylinder rotated facing +Z!)
    outer = gb.add_mesh(f"{name}_HexOuter", make_cylinder(0.28, 0.28, 0.08, segs=6, bevel=0.015), m_glow)
    gb.add_node(f"{name}_HexOuter", parent=badge, mesh_idx=outer, rotation_euler=(math.pi * 0.5, 0.0, math.pi / 6.0))
    # Dark metallic hex inner plate
    inner = gb.add_mesh(f"{name}_HexInner", make_cylinder(0.20, 0.20, 0.10, segs=6, bevel=0.01), m_core)
    gb.add_node(f"{name}_HexInner", parent=badge, mesh_idx=inner, rotation_euler=(math.pi * 0.5, 0.0, math.pi / 6.0))
    # Bright glowing center rank bar/sigil!
    sigil = gb.add_mesh(f"{name}_HexSigil", make_beveled_box(0.15, 0.075, 0.12, 0.02, 2), m_glow)
    gb.add_node(f"{name}_HexSigil", parent=badge, mesh_idx=sigil, translation=(0.0, 0.0, 0.01))


def add_sleeve_rank_bars(gb, name, arm_l, arm_r, m_glow, count=3):
    """Signature glowing diagonal neon rank stripes on upper sleeves (hq3.jpg!)."""
    bar_geo = gb.add_mesh(f"{name}_RankBar", make_beveled_box(0.06, 0.08, 0.44, 0.015, 2), m_glow)
    for arm, side, sname in ((arm_l, -1.0, "L"), (arm_r, 1.0, "R")):
        for k in range(count):
            gb.add_node(
                f"{name}_RBar_{sname}_{k}", parent=arm, mesh_idx=bar_geo,
                translation=(side * 0.49, -0.04 - k * 0.16, 0.0),
                rotation_euler=(0.24, 0.0, 0.0),
            )


def add_embedded_crown_v5(gb, name, head, y_base=1.32, radius=0.49, m_gold=0, m_gem=1, points=5, spire_h=0.34):
    """Sharp royal crown calibrated to sleek v5 Roblox head (zero floating gap!)."""
    crown = gb.add_node(name, parent=head, translation=(0.0, y_base, -0.04))
    band = gb.add_mesh(f"{name}_Band", make_cylinder(radius * 0.98, radius * 1.04, 0.20, segs=24, bevel=0.02), m_gold)
    gb.add_node(f"{name}_Band", parent=crown, mesh_idx=band, translation=(0.0, 0.05, 0.0))
    spire_geo = gb.add_mesh(f"{name}_Spire", make_crown_spire(0.095, spire_h, segs=4), m_gold)
    gem_geo = gb.add_mesh(f"{name}_Gem", make_beveled_box(0.11, 0.14, 0.09, 0.03, 2), m_gem)
    for i in range(points):
        ang = (i / float(points)) * math.tau
        sx, sz = math.sin(ang) * radius * 0.98, math.cos(ang) * radius * 0.98
        hs = 1.28 if i == 0 else (1.02 if i in (1, points - 1) else 0.88)
        gb.add_node(f"{name}_Spire_{i}", parent=crown, mesh_idx=spire_geo,
                    translation=(sx, 0.14 + 0.5 * spire_h * hs - 0.04, sz),
                    rotation_euler=(0.0, ang, 0.0), scale=(1.0, hs, 1.0))
        if i in (0, 1, points - 1):
            gb.add_node(f"{name}_Gem_{i}", parent=crown, mesh_idx=gem_geo,
                        translation=(math.sin(ang) * radius * 1.05, 0.06, math.cos(ang) * radius * 1.05),
                        rotation_euler=(0.0, ang, 0.0))


# =============================================================================
# 1. KING GARY (v5) — AWAKENED SS CAT-SUMMONER HERO (thumb_max + hq3 style!)
# =============================================================================

def export_king_gary_v5():
    name = "KingGary_v5"
    gb = GLBBuilder(name)

    m_coat = gb.add_material(f"{name}_Coat", (22, 24, 34), roughness=0.52)
    m_inner = gb.add_material(f"{name}_Inner", (34, 42, 68), roughness=0.58)
    m_pants = gb.add_material(f"{name}_Pants", (26, 30, 44), roughness=0.62)
    m_shoe = gb.add_material(f"{name}_Shoe", (20, 22, 30), roughness=0.38)
    m_crimson = gb.add_material(f"{name}_NeonCrimson", (255, 42, 74), roughness=0.18, emissive255=(255, 36, 70), emissive_scale=1.0)
    m_cyan = gb.add_material(f"{name}_NeonCyan", (52, 224, 255), roughness=0.16, emissive255=(48, 220, 255), emissive_scale=1.0)
    m_gold = gb.add_material(f"{name}_Gold", (252, 206, 48), roughness=0.20, metallic=0.90)
    m_core = gb.add_material(f"{name}_BadgeCore", (26, 16, 34), roughness=0.35, metallic=0.5)
    m_belt = gb.add_material(f"{name}_Belt", (38, 34, 42), roughness=0.45)

    m_hair = gb.add_material(f"{name}_HairMain", (245, 204, 118), roughness=0.38)
    m_hair_hi = gb.add_material(f"{name}_HairHi", (255, 228, 158), roughness=0.34)
    m_hair_sh = gb.add_material(f"{name}_HairSh", (208, 160, 78), roughness=0.44)

    rig = build_base_r6_v5(
        gb, name, skin_255=(246, 206, 170),
        face_path=os.path.join(TEX_V5, "gary_v5_awakened.png"),
        torso_mat=m_inner, sleeve_mat=m_coat, pants_mat=m_pants,
        shoe_mat=m_shoe, sole_mat=m_crimson, tall=1.00,
    )
    torso, head, arm_l, arm_r = rig["torso"], rig["head"], rig["arm_l"], rig["arm_r"]

    # Open Obsidian-Crimson/Cyan Neon Trench Coat + Glowing Hex Chest Rank Badge + Sleeve Stripes!
    add_neon_trench_coat(gb, name, torso, arm_l, arm_r, m_coat, m_crimson, m_cyan, long_skirts=True, collar_h=0.36)
    add_hex_rank_badge(gb, name, torso, m_crimson, m_core, pos=(0.60, 1.42, 0.62), scale=0.98)
    add_sleeve_rank_bars(gb, name, arm_l, arm_r, m_cyan, count=3)

    # Diagonal glowing cross-chest sash + belt buckle
    belt = gb.add_mesh(f"{name}_Belt", make_beveled_box(2.08, 0.18, 1.10, 0.03, 2), m_belt)
    gb.add_node(f"{name}_Belt", parent=torso, mesh_idx=belt, translation=(0.0, 0.18, 0.0))
    buckle = gb.add_mesh(f"{name}_Buckle", make_beveled_box(0.28, 0.22, 0.12, 0.02, 2), m_gold)
    gb.add_node(f"{name}_Buckle", parent=torso, mesh_idx=buckle, translation=(0.0, 0.18, 0.56))

    # Signature Crimson Scarf Cuff flush on Left Wrist!
    scarf = gb.add_mesh(f"{name}_RedWrist", make_beveled_box(1.03, 0.22, 1.03, 0.04, 2), m_crimson)
    gb.add_node(f"{name}_RedWrist", parent=arm_l, mesh_idx=scarf, translation=(0.0, -1.18, 0.0))

    # --- DYNAMIC LAYERED SPIKY ANIME HAIR (100% ATTACHED TO SLEEK 1.18 HEAD!) ---
    hair = gb.add_node(f"{name}_Hair", parent=head)
    cap_geo = gb.add_mesh(
        f"{name}_ScalpCapGeo",
        make_molded_scalp_dome(rx=0.73, ry=0.62, rz=0.73, face_clamp_z=0.14, face_clamp_y=0.28, temple_wrap=0.46),
        m_hair_sh,
    )
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=cap_geo, translation=(0.0, 0.90, -0.06))

    # 7 Sharp Layered Spiky Anime Front Bangs (fanning dynamically over brow!)
    bangs = [
        ("Bang_L3", [(-0.36, 1.32, 0.16, 1.38), (-0.56, 1.10, 0.44, 1.24), (-0.64, 0.80, 0.60, 0.82), (-0.62, 0.52, 0.62, 0.12)], m_hair_sh, 0.24),
        ("Bang_L2", [(-0.22, 1.38, 0.15, 1.46), (-0.38, 1.18, 0.52, 1.32), (-0.44, 0.92, 0.68, 0.84), (-0.36, 0.72, 0.69, 0.10)], m_hair, 0.12),
        ("Bang_L1", [(-0.08, 1.40, 0.14, 1.48), (-0.16, 1.22, 0.54, 1.28), (-0.20, 0.96, 0.70, 0.80), (-0.12, 0.74, 0.70, 0.09)], m_hair_hi, 0.04),
        ("Bang_C0", [(0.02, 1.42, 0.14, 1.52), (0.04, 1.24, 0.56, 1.34), (0.06, 0.96, 0.72, 0.86), (-0.02, 0.72, 0.71, 0.09)], m_hair_hi, 0.0),
        ("Bang_R1", [(0.14, 1.39, 0.14, 1.46), (0.26, 1.20, 0.54, 1.28), (0.28, 0.94, 0.69, 0.80), (0.18, 0.74, 0.69, 0.09)], m_hair, -0.08),
        ("Bang_R2", [(0.26, 1.37, 0.15, 1.46), (0.44, 1.16, 0.52, 1.30), (0.48, 0.90, 0.67, 0.82), (0.40, 0.70, 0.68, 0.10)], m_hair, -0.14),
        ("Bang_R3", [(0.38, 1.32, 0.16, 1.38), (0.58, 1.10, 0.44, 1.24), (0.65, 0.80, 0.60, 0.82), (0.62, 0.52, 0.62, 0.12)], m_hair_sh, -0.24),
    ]
    for ln, pts, mat, tw in bangs:
        add_lock(gb, f"{name}_{ln}", pts, mat, hair, twist_rad=tw, width_scale=1.08)

    # Dynamic Crown Spikes + Flared Side Spikes (exact NoahRants anime energy silhouette!)
    spikes = [
        ("Spike_TopL", [(-0.14, 1.32, 0.02, 1.32), (-0.36, 1.48, 0.06, 1.06), (-0.56, 1.46, 0.04, 0.56), (-0.70, 1.38, 0.02, 0.08)], m_hair_hi),
        ("Spike_TopR", [(0.14, 1.32, 0.02, 1.32), (0.38, 1.50, 0.04, 1.08), (0.60, 1.48, 0.00, 0.58), (0.74, 1.38, -0.04, 0.08)], m_hair_hi),
        ("Spike_Ahoge", [(0.00, 1.36, 0.00, 0.92), (0.06, 1.58, 0.08, 0.74), (0.24, 1.66, 0.12, 0.46), (0.38, 1.54, 0.14, 0.08)], m_hair_hi),
    ]
    for ln, pts, mat in spikes:
        add_lock(gb, f"{name}_{ln}", pts, mat, hair, width_scale=1.06)

    for side, sname in ((-1.0, "L"), (1.0, "R")):
        sl = [
            (f"SideUp_{sname}", [(side * 0.38, 1.26, -0.02, 1.42), (side * 0.66, 1.12, 0.04, 1.26), (side * 0.78, 0.94, -0.04, 0.76), (side * 0.86, 0.80, -0.10, 0.10)], m_hair_hi),
            (f"SideMid_{sname}", [(side * 0.42, 1.14, -0.14, 1.46), (side * 0.70, 0.88, -0.18, 1.32), (side * 0.76, 0.58, -0.24, 0.82), (side * 0.76, 0.38, -0.28, 0.10)], m_hair),
            (f"SideBurn_{sname}", [(side * 0.44, 1.16, 0.14, 1.34), (side * 0.64, 0.86, 0.28, 1.18), (side * 0.66, 0.54, 0.30, 0.74), (side * 0.60, 0.34, 0.28, 0.10)], m_hair_sh),
        ]
        for ln, pts, mat in sl:
            add_lock(gb, f"{name}_{ln}", pts, mat, hair, twist_rad=side * 0.22, width_scale=1.10)

    # Full 9-Lock Back Spiky Curtain
    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz = u * 0.60, -0.64 + abs(u) * 0.12
        mat = m_hair if i % 2 == 0 else m_hair_sh
        pts = [
            (bx * 0.55, 1.28 - abs(u) * 0.06, -0.18, 1.78),
            (bx * 0.92, 0.90, bz - 0.08, 1.66),
            (bx * 1.00, 0.44, bz - 0.12, 1.12),
            (bx * 0.92, 0.10, bz - 0.06, 0.14),
        ]
        add_lock(gb, f"{name}_Back_{i}", pts, mat, hair, width_scale=1.12)

    add_embedded_crown_v5(gb, f"{name}_Crown", head, y_base=1.32, radius=0.49, m_gold=m_gold, m_gem=m_cyan, points=5, spire_h=0.34)
    gb.save_glb(os.path.join(OUT_DIR, "king_gary_v5.glb"))


# =============================================================================
# 2. VALLEY TOM (v5) — COMMANDER SILVER-WAVE + 3-TIER GOLD PAULDRONS (hq2.jpg!)
# =============================================================================

def export_valley_tom_v5():
    name = "ValleyTom_v5"
    gb = GLBBuilder(name)

    m_coat = gb.add_material(f"{name}_Coat", (102, 118, 134), roughness=0.46, metallic=0.14)
    m_inner = gb.add_material(f"{name}_Inner", (34, 44, 58), roughness=0.58)
    m_pants = gb.add_material(f"{name}_Pants", (42, 52, 66), roughness=0.62)
    m_boot = gb.add_material(f"{name}_Boot", (30, 34, 42), roughness=0.40)
    m_gold = gb.add_material(f"{name}_Gold", (252, 198, 42), roughness=0.22, metallic=0.88)
    m_gold_glow = gb.add_material(f"{name}_GoldGlow", (255, 224, 96), roughness=0.16, emissive255=(255, 206, 64), emissive_scale=0.95)
    m_core = gb.add_material(f"{name}_BadgeCore", (40, 32, 16), roughness=0.35, metallic=0.5)

    m_hair = gb.add_material(f"{name}_HairSilver", (196, 212, 228), roughness=0.36)
    m_hair_hi = gb.add_material(f"{name}_HairHi", (234, 244, 255), roughness=0.30)
    m_hair_sh = gb.add_material(f"{name}_HairSh", (128, 146, 168), roughness=0.42)

    rig = build_base_r6_v5(
        gb, name, skin_255=(228, 188, 158),
        face_path=os.path.join(TEX_V5, "tom_v5_commander.png"),
        torso_mat=m_inner, sleeve_mat=m_coat, pants_mat=m_pants,
        shoe_mat=m_boot, sole_mat=m_gold, tall=1.05, shoulder_w=1.04,
    )
    torso, head, arm_l, arm_r = rig["torso"], rig["head"], rig["arm_l"], rig["arm_r"]

    # Commander Long Steel-Gold Coat + 3-Tier Stacked Gold Shoulder Pauldrons + Glowing Gold Hex Emblem (exact hq2.jpg!)
    add_neon_trench_coat(gb, name, torso, arm_l, arm_r, m_coat, m_gold, m_gold_glow, long_skirts=True, collar_h=0.40)
    add_tiered_pauldrons(gb, name, torso, m_gold, m_gold_glow, tiers=3, both_sides=True)
    add_hex_rank_badge(gb, name, torso, m_gold_glow, m_core, pos=(0.62, 1.38, 0.62), scale=1.08)

    # Gold military chest frog-clasps
    clasp_geo = gb.add_mesh(f"{name}_Clasp", make_beveled_box(0.24, 0.07, 0.08, 0.015, 2), m_gold)
    for by in (1.56, 1.24, 0.92, 0.60):
        gb.add_node(f"{name}_ClaspL_{by}", parent=torso, mesh_idx=clasp_geo, translation=(-0.38, by, 0.56))

    # --- SWEPT SILVER ANIME COMMANDER WAVE HAIR (exact hq2.jpg swept crest!) ---
    hair = gb.add_node(f"{name}_Hair", parent=head)
    cap_geo = gb.add_mesh(
        f"{name}_ScalpCapGeo",
        make_molded_scalp_dome(rx=0.74, ry=0.63, rz=0.74, face_clamp_z=0.14, face_clamp_y=0.28, temple_wrap=0.46),
        m_hair,
    )
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=cap_geo, translation=(0.0, 0.91, -0.06))

    # Dramatic swept-right silver pompadour wave locks (exact hq2.jpg iconic hair!)
    wave_locks = [
        ("Wave_Main1", [(-0.46, 1.24, 0.24, 1.55), (-0.16, 1.48, 0.54, 1.52), (0.34, 1.54, 0.48, 1.18), (0.72, 1.40, 0.24, 0.16)], m_hair_hi, -0.18),
        ("Wave_Main2", [(-0.36, 1.32, 0.06, 1.58), (0.04, 1.56, 0.34, 1.50), (0.50, 1.58, 0.26, 1.10), (0.82, 1.42, 0.06, 0.14)], m_hair_hi, -0.14),
        ("Wave_Front", [(-0.52, 1.12, 0.34, 1.52), (-0.28, 1.22, 0.64, 1.38), (0.12, 1.24, 0.66, 0.98), (0.48, 1.16, 0.56, 0.14)], m_hair, -0.12),
        ("Wave_TopBack", [(-0.24, 1.36, -0.14, 1.54), (0.14, 1.54, -0.04, 1.36), (0.54, 1.48, -0.12, 0.88), (0.78, 1.32, -0.26, 0.14)], m_hair, -0.10),
        ("Wave_TempleL", [(-0.48, 1.22, 0.18, 1.42), (-0.66, 0.96, 0.34, 1.26), (-0.68, 0.64, 0.34, 0.80), (-0.62, 0.42, 0.30, 0.12)], m_hair_sh, 0.20),
        ("Wave_TempleR", [(0.48, 1.24, 0.18, 1.42), (0.66, 0.96, 0.34, 1.26), (0.68, 0.64, 0.34, 0.80), (0.62, 0.42, 0.30, 0.12)], m_hair_sh, -0.20),
    ]
    for ln, pts, mat, tw in wave_locks:
        add_lock(gb, f"{name}_{ln}", pts, mat, hair, twist_rad=tw, width_scale=1.18, thick_scale=1.14)

    for side, sname in ((-1.0, "L"), (1.0, "R")):
        sl = [
            (f"SideMid_{sname}", [(side * 0.44, 1.18, -0.12, 1.50), (side * 0.70, 0.90, -0.18, 1.34), (side * 0.74, 0.56, -0.24, 0.86), (side * 0.68, 0.34, -0.28, 0.14)], m_hair),
            (f"SideLow_{sname}", [(side * 0.42, 0.98, -0.26, 1.44), (side * 0.66, 0.64, -0.34, 1.24), (side * 0.68, 0.34, -0.36, 0.76), (side * 0.62, 0.16, -0.34, 0.14)], m_hair_sh),
        ]
        for ln, pts, mat in sl:
            add_lock(gb, f"{name}_{ln}", pts, mat, hair, twist_rad=side * 0.20, width_scale=1.14)

    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz = u * 0.60, -0.65 + abs(u) * 0.12
        mat = m_hair if i % 2 == 0 else m_hair_sh
        pts = [
            (bx * 0.55, 1.28 - abs(u) * 0.06, -0.18, 1.80),
            (bx * 0.92, 0.90, bz - 0.08, 1.68),
            (bx * 1.00, 0.46, bz - 0.12, 1.14),
            (bx * 0.90, 0.14, bz - 0.06, 0.14),
        ]
        add_lock(gb, f"{name}_Back_{i}", pts, mat, hair, width_scale=1.14)

    gb.save_glb(os.path.join(OUT_DIR, "valley_tom_v5.glb"))


# =============================================================================
# 3. PRINCE BRIGGS (v5) — RIVAL OBSIDIAN-VIOLET & CRIMSON-NEON ELITE
# =============================================================================

def export_briggs_prince_v5():
    name = "BriggsPrince_v5"
    gb = GLBBuilder(name)

    m_coat = gb.add_material(f"{name}_Coat", (28, 20, 44), roughness=0.46)
    m_inner = gb.add_material(f"{name}_Inner", (76, 30, 128), roughness=0.52)
    m_pants = gb.add_material(f"{name}_Pants", (22, 18, 32), roughness=0.60)
    m_shoe = gb.add_material(f"{name}_Shoe", (18, 16, 26), roughness=0.36)
    m_magenta = gb.add_material(f"{name}_NeonMag", (236, 48, 255), roughness=0.16, emissive255=(224, 42, 255), emissive_scale=1.0)
    m_gold = gb.add_material(f"{name}_Gold", (250, 198, 44), roughness=0.22, metallic=0.88)
    m_core = gb.add_material(f"{name}_BadgeCore", (26, 14, 34), roughness=0.35, metallic=0.5)

    m_hair = gb.add_material(f"{name}_HairMain", (26, 20, 38), roughness=0.38)
    m_hair_hi = gb.add_material(f"{name}_HairHi", (56, 42, 86), roughness=0.32)
    m_hair_sh = gb.add_material(f"{name}_HairSh", (16, 12, 24), roughness=0.44)

    rig = build_base_r6_v5(
        gb, name, skin_255=(240, 196, 160),
        face_path=os.path.join(TEX_V5, "briggs_v5_fierce.png"),
        torso_mat=m_inner, sleeve_mat=m_coat, pants_mat=m_pants,
        shoe_mat=m_shoe, sole_mat=m_magenta, tall=1.04, shoulder_w=1.04,
    )
    torso, head, arm_l, arm_r = rig["torso"], rig["head"], rig["arm_l"], rig["arm_r"]

    add_neon_trench_coat(gb, name, torso, arm_l, arm_r, m_coat, m_magenta, m_gold, long_skirts=True, collar_h=0.42)
    add_tiered_pauldrons(gb, name, torso, m_coat, m_gold, tiers=2, both_sides=True)
    add_hex_rank_badge(gb, name, torso, m_magenta, m_core, pos=(0.62, 1.42, 0.62), scale=1.00)
    add_sleeve_rank_bars(gb, name, arm_l, arm_r, m_gold, count=4)

    # Chunky Gold Medallion over inner royal violet tunic
    med = gb.add_mesh(f"{name}_Medallion", make_cylinder(0.20, 0.20, 0.08, 18, 0.02), m_gold)
    gb.add_node(f"{name}_Medallion", parent=torso, mesh_idx=med, translation=(0.0, 1.32, 0.55), rotation_euler=(math.pi * 0.5, 0.0, 0.0))

    # --- FIERCE SWEPT-UP RIVAL ANIME SPIKY HAIR ---
    hair = gb.add_node(f"{name}_Hair", parent=head)
    cap_geo = gb.add_mesh(
        f"{name}_ScalpCapGeo",
        make_molded_scalp_dome(rx=0.73, ry=0.63, rz=0.73, face_clamp_z=0.14, face_clamp_y=0.28, temple_wrap=0.46),
        m_hair,
    )
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=cap_geo, translation=(0.0, 0.90, -0.06))

    bangs = [
        ("Bang_L3", [(-0.36, 1.32, 0.16, 1.40), (-0.56, 1.12, 0.44, 1.26), (-0.64, 0.80, 0.58, 0.84), (-0.60, 0.52, 0.60, 0.12)], m_hair_sh, 0.22),
        ("Bang_L2", [(-0.22, 1.38, 0.15, 1.48), (-0.38, 1.20, 0.52, 1.34), (-0.42, 0.94, 0.67, 0.84), (-0.32, 0.76, 0.68, 0.10)], m_hair, 0.12),
        ("Bang_Crest", [(0.04, 1.38, 0.14, 1.56), (0.12, 1.50, 0.46, 1.36), (0.28, 1.42, 0.66, 0.88), (0.44, 1.18, 0.66, 0.14)], m_hair_hi, -0.10),
        ("Bang_L1", [(-0.08, 1.40, 0.14, 1.48), (-0.14, 1.28, 0.54, 1.28), (-0.18, 1.02, 0.69, 0.78), (-0.08, 0.84, 0.68, 0.10)], m_hair_hi, 0.04),
        ("Bang_R2", [(0.24, 1.36, 0.15, 1.46), (0.42, 1.18, 0.52, 1.32), (0.46, 0.92, 0.66, 0.82), (0.38, 0.74, 0.66, 0.10)], m_hair, -0.14),
        ("Bang_R3", [(0.38, 1.32, 0.16, 1.40), (0.58, 1.10, 0.44, 1.26), (0.64, 0.80, 0.58, 0.84), (0.60, 0.52, 0.60, 0.12)], m_hair_sh, -0.22),
    ]
    for ln, pts, mat, tw in bangs:
        add_lock(gb, f"{name}_{ln}", pts, mat, hair, twist_rad=tw, width_scale=1.10)

    crown = [
        ("Crown_C", [(0.02, 1.36, 0.04, 1.48), (0.04, 1.62, 0.16, 1.22), (0.10, 1.66, -0.14, 0.72), (0.14, 1.54, -0.44, 0.12)], m_hair_hi),
        ("Crown_L", [(-0.18, 1.34, 0.02, 1.42), (-0.40, 1.52, 0.06, 1.16), (-0.58, 1.48, -0.14, 0.62), (-0.70, 1.34, -0.30, 0.10)], m_hair),
        ("Crown_R", [(0.20, 1.34, 0.02, 1.42), (0.42, 1.52, 0.06, 1.16), (0.60, 1.48, -0.14, 0.62), (0.72, 1.34, -0.30, 0.10)], m_hair),
    ]
    for ln, pts, mat in crown:
        add_lock(gb, f"{name}_{ln}", pts, mat, hair, width_scale=1.12)

    for side, sname in ((-1.0, "L"), (1.0, "R")):
        sl = [
            (f"SideBurn_{sname}", [(side * 0.44, 1.18, 0.14, 1.38), (side * 0.64, 0.88, 0.28, 1.22), (side * 0.66, 0.54, 0.30, 0.78), (side * 0.60, 0.32, 0.28, 0.12)], m_hair),
            (f"SideMid_{sname}", [(side * 0.42, 1.18, -0.10, 1.48), (side * 0.70, 0.90, -0.14, 1.34), (side * 0.74, 0.58, -0.24, 0.86), (side * 0.68, 0.34, -0.28, 0.12)], m_hair_hi),
            (f"SideLow_{sname}", [(side * 0.40, 1.00, -0.26, 1.42), (side * 0.66, 0.64, -0.34, 1.24), (side * 0.68, 0.34, -0.36, 0.76), (side * 0.62, 0.14, -0.34, 0.12)], m_hair_sh),
        ]
        for ln, pts, mat in sl:
            add_lock(gb, f"{name}_{ln}", pts, mat, hair, twist_rad=side * 0.22, width_scale=1.12)

    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz = u * 0.60, -0.65 + abs(u) * 0.12
        mat = m_hair if i % 2 == 0 else m_hair_sh
        pts = [
            (bx * 0.55, 1.28 - abs(u) * 0.06, -0.18, 1.78),
            (bx * 0.92, 0.90, bz - 0.08, 1.66),
            (bx * 1.00, 0.46, bz - 0.12, 1.12),
            (bx * 0.90, 0.12, bz - 0.06, 0.14),
        ]
        add_lock(gb, f"{name}_Back_{i}", pts, mat, hair, width_scale=1.12)

    gb.save_glb(os.path.join(OUT_DIR, "briggs_prince_v5.glb"))


# =============================================================================
# 4. QUEEN EVELYN (v5) — SOVEREIGN OBSIDIAN-PLUM & RUBY-GOLD TRENCH GOWN
# =============================================================================

def export_stepmom_queen_v5():
    name = "StepmomQueen_v5"
    gb = GLBBuilder(name)

    m_coat = gb.add_material(f"{name}_Coat", (54, 16, 78), roughness=0.44)
    m_inner = gb.add_material(f"{name}_Inner", (28, 12, 42), roughness=0.52)
    m_pants = gb.add_material(f"{name}_Pants", (36, 12, 54), roughness=0.54)
    m_shoe = gb.add_material(f"{name}_Shoe", (26, 10, 38), roughness=0.34)
    m_gold = gb.add_material(f"{name}_Gold", (252, 202, 48), roughness=0.20, metallic=0.90)
    m_ruby = gb.add_material(f"{name}_RubyGlow", (255, 28, 72), roughness=0.14, emissive255=(255, 24, 68), emissive_scale=0.95)
    m_core = gb.add_material(f"{name}_BadgeCore", (36, 10, 26), roughness=0.35, metallic=0.5)

    m_hair = gb.add_material(f"{name}_HairMain", (56, 20, 76), roughness=0.34)
    m_hair_hi = gb.add_material(f"{name}_HairHi", (96, 40, 126), roughness=0.30)
    m_hair_sh = gb.add_material(f"{name}_HairSh", (34, 10, 48), roughness=0.40)

    rig = build_base_r6_v5(
        gb, name, skin_255=(244, 208, 182),
        face_path=os.path.join(TEX_V5, "stepmom_v5_sovereign.png"),
        torso_mat=m_inner, sleeve_mat=m_coat, pants_mat=m_pants,
        shoe_mat=m_shoe, sole_mat=m_gold, tall=1.02,
    )
    torso, head, arm_l, arm_r = rig["torso"], rig["head"], rig["arm_l"], rig["arm_r"]

    add_neon_trench_coat(gb, name, torso, arm_l, arm_r, m_coat, m_gold, m_ruby, long_skirts=True, collar_h=0.44)
    add_tiered_pauldrons(gb, name, torso, m_gold, m_ruby, tiers=2, both_sides=True)
    add_hex_rank_badge(gb, name, torso, m_ruby, m_core, pos=(0.60, 1.42, 0.62), scale=0.98)

    # --- SLEEK SOVEREIGN SIDE-PARTED ANIME WAVES + HIGH CHIGNON BUN + EMBEDDED CROWN ---
    hair = gb.add_node(f"{name}_Hair", parent=head)
    cap_geo = gb.add_mesh(
        f"{name}_ScalpCapGeo",
        make_molded_scalp_dome(rx=0.74, ry=0.63, rz=0.74, face_clamp_z=0.14, face_clamp_y=0.28, temple_wrap=0.46),
        m_hair,
    )
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=cap_geo, translation=(0.0, 0.90, -0.06))

    front_locks = [
        ("Bang_Sweep1", [(0.20, 1.38, 0.16, 1.44), (-0.08, 1.24, 0.56, 1.34), (-0.38, 1.04, 0.64, 1.12), (-0.60, 0.78, 0.56, 0.78), (-0.66, 0.44, 0.42, 0.14)], m_hair_hi, 0.16),
        ("Bang_Sweep2", [(0.16, 1.36, 0.22, 1.38), (-0.18, 1.16, 0.60, 1.24), (-0.48, 0.94, 0.62, 0.94), (-0.62, 0.62, 0.50, 0.16)], m_hair, 0.18),
        ("Bang_Center", [(0.10, 1.38, 0.14, 1.34), (0.04, 1.20, 0.60, 1.14), (-0.10, 1.00, 0.65, 0.76), (-0.22, 0.86, 0.63, 0.12)], m_hair_hi, 0.06),
        ("Bang_R1", [(0.24, 1.37, 0.16, 1.40), (0.44, 1.20, 0.54, 1.28), (0.60, 0.92, 0.58, 0.96), (0.66, 0.54, 0.48, 0.16)], m_hair_hi, -0.18),
        ("Bang_R2", [(0.30, 1.32, 0.10, 1.38), (0.54, 1.10, 0.44, 1.28), (0.66, 0.76, 0.46, 1.00), (0.68, 0.36, 0.38, 0.18)], m_hair, -0.22),
        ("Bang_L_Out", [(-0.28, 1.32, 0.10, 1.40), (-0.54, 1.10, 0.44, 1.28), (-0.66, 0.74, 0.44, 1.02), (-0.68, 0.30, 0.36, 0.18)], m_hair, 0.22),
    ]
    for ln, pts, mat, tw in front_locks:
        add_lock(gb, f"{name}_{ln}", pts, mat, hair, twist_rad=tw, width_scale=1.12)

    for side, sname in ((-1.0, "L"), (1.0, "R")):
        sw = [
            (f"SideFront_{sname}", [(side * 0.42, 1.24, 0.06, 1.48), (side * 0.68, 0.90, 0.20, 1.42), (side * 0.72, 0.44, 0.18, 1.20), (side * 0.64, -0.06, 0.14, 0.38), (side * 0.58, -0.28, 0.10, 0.14)], m_hair),
            (f"SideMid_{sname}", [(side * 0.44, 1.20, -0.12, 1.52), (side * 0.72, 0.80, -0.12, 1.44), (side * 0.74, 0.32, -0.14, 1.22), (side * 0.66, -0.18, -0.16, 0.34)], m_hair_sh),
        ]
        for ln, pts, mat in sw:
            add_lock(gb, f"{name}_{ln}", pts, mat, hair, twist_rad=side * 0.18, width_scale=1.18)

    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz = u * 0.60, -0.66 + abs(u) * 0.12
        mat = m_hair if i % 2 == 0 else m_hair_sh
        pts = [
            (bx * 0.56, 1.26 - abs(u) * 0.06, -0.18, 1.82),
            (bx * 0.92, 0.86, bz - 0.08, 1.74),
            (bx * 1.00, 0.32, bz - 0.12, 1.42),
            (bx * 0.92, -0.22, bz - 0.08, 0.34),
        ]
        add_lock(gb, f"{name}_Back_{i}", pts, mat, hair, width_scale=1.18)

    # High Chignon Bun + Gold Band + 5-Point Ruby Crown
    bun = gb.add_mesh(f"{name}_BunGeo", make_torus(0.24, 0.19, 22, 12, squash_y=1.12), m_hair_hi)
    gb.add_node(f"{name}_ChignonBun", parent=hair, mesh_idx=bun, translation=(0.0, 1.22, -0.60), rotation_euler=(0.72, 0.0, 0.0))
    bband = gb.add_mesh(f"{name}_BunBand", make_torus(0.32, 0.04, 20, 10), m_gold)
    gb.add_node(f"{name}_BunGoldBand", parent=hair, mesh_idx=bband, translation=(0.0, 1.16, -0.52), rotation_euler=(0.72, 0.0, 0.0))
    add_embedded_crown_v5(gb, f"{name}_Crown", head, y_base=1.32, radius=0.49, m_gold=m_gold, m_gem=m_ruby, points=5, spire_h=0.38)

    gb.save_glb(os.path.join(OUT_DIR, "stepmom_queen_v5.glb"))


# =============================================================================
# 5. ACADEMY STUDENT / GUARD (v5) — REUSABLE CROWD CHARACTER (hq3.jpg!)
# =============================================================================

def export_academy_student_v5():
    name = "AcademyStudent_v5"
    gb = GLBBuilder(name)

    m_coat = gb.add_material(f"{name}_Coat", (22, 24, 30), roughness=0.54)
    m_inner = gb.add_material(f"{name}_Inner", (34, 36, 46), roughness=0.60)
    m_pants = gb.add_material(f"{name}_Pants", (24, 26, 34), roughness=0.64)
    m_shoe = gb.add_material(f"{name}_Shoe", (18, 20, 26), roughness=0.40)
    m_yellow = gb.add_material(f"{name}_NeonYel", (255, 226, 54), roughness=0.18, emissive255=(255, 218, 42), emissive_scale=0.95)
    m_core = gb.add_material(f"{name}_BadgeCore", (24, 24, 30), roughness=0.40)

    m_hair = gb.add_material(f"{name}_Hair", (44, 34, 28), roughness=0.44)
    m_hair_hi = gb.add_material(f"{name}_HairHi", (72, 56, 46), roughness=0.38)

    rig = build_base_r6_v5(
        gb, name, skin_255=(242, 202, 168),
        face_path=os.path.join(TEX_V5, "crowd_v5_shock.png"),
        torso_mat=m_inner, sleeve_mat=m_coat, pants_mat=m_pants,
        shoe_mat=m_shoe, sole_mat=m_yellow, tall=0.98,
    )
    torso, head, arm_l, arm_r = rig["torso"], rig["head"], rig["arm_l"], rig["arm_r"]

    add_neon_trench_coat(gb, name, torso, arm_l, arm_r, m_coat, m_yellow, m_yellow, long_skirts=False, collar_h=0.28)
    add_sleeve_rank_bars(gb, name, arm_l, arm_r, m_yellow, count=3)

    hair = gb.add_node(f"{name}_Hair", parent=head)
    cap_geo = gb.add_mesh(
        f"{name}_ScalpCapGeo",
        make_molded_scalp_dome(rx=0.73, ry=0.62, rz=0.73, face_clamp_z=0.14, face_clamp_y=0.28, temple_wrap=0.46),
        m_hair,
    )
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=cap_geo, translation=(0.0, 0.90, -0.06))
    for i in range(6):
        u = (i / 5.0) * 2.0 - 1.0
        pts = [
            (u * 0.34, 1.36, 0.16, 1.38),
            (u * 0.46, 1.16, 0.50, 1.24),
            (u * 0.48, 0.88, 0.65, 0.78),
            (u * 0.42, 0.68, 0.65, 0.12),
        ]
        add_lock(gb, f"{name}_Bang_{i}", pts, m_hair_hi if i % 2 == 0 else m_hair, hair)
    for i in range(7):
        u = (i / 6.0) * 2.0 - 1.0
        bx, bz = u * 0.58, -0.64 + abs(u) * 0.12
        pts = [(bx * 0.55, 1.26, -0.18, 1.75), (bx * 0.92, 0.86, bz - 0.08, 1.62), (bx * 0.96, 0.40, bz - 0.10, 1.00), (bx * 0.88, 0.12, bz - 0.04, 0.14)]
        add_lock(gb, f"{name}_Back_{i}", pts, m_hair, hair)

    gb.save_glb(os.path.join(OUT_DIR, "academy_student_v5.glb"))


def validate_v5_glb(path):
    with open(path, "rb") as f:
        magic, ver, _ = struct.unpack("<4sII", f.read(12))
        assert magic == b"glTF" and ver == 2
        jlen, _ = struct.unpack("<I4s", f.read(8))
        gltf = json.loads(f.read(jlen))
        blen, _ = struct.unpack("<I4s", f.read(8))
        bin_data = f.read(blen)

    nodes, meshes, accs, bvs = gltf["nodes"], gltf["meshes"], gltf["accessors"], gltf["bufferViews"]
    root_name = nodes[gltf["scenes"][0]["nodes"][0]]["name"]

    def read_pos(acc_idx):
        a = accs[acc_idx]
        bv = bvs[a["bufferView"]]
        off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        return [struct.unpack_from("<3f", bin_data, off + i * 12) for i in range(a["count"])]

    sy = nodes[0].get("scale", [1, 1, 1])[1]
    leg_l = next(n for n in nodes if n["name"] == f"{root_name}_Leg_L")
    sole_l = next(n for n in nodes if n["name"] == f"{root_name}_Sole_L")
    spts = read_pos(meshes[sole_l["mesh"]]["primitives"][0]["attributes"]["POSITION"])
    min_y = (min(p[1] for p in spts) + sole_l.get("translation", [0, 0, 0])[1] + leg_l.get("translation", [0, 0, 0])[1]) * sy

    hm = next(n for n in nodes if n["name"] == f"{root_name}_HeadMesh")
    cap = next(n for n in nodes if n["name"] == f"{root_name}_ScalpCap")
    hm_x = max(p[0] for p in read_pos(meshes[hm["mesh"]]["primitives"][0]["attributes"]["POSITION"]))
    cap_x = max(p[0] for p in read_pos(meshes[cap["mesh"]]["primitives"][0]["attributes"]["POSITION"]))
    assert abs(min_y) < 0.005, f"Not grounded: {min_y}"
    assert cap_x > hm_x + 0.08, f"ScalpCap too narrow: {cap_x} vs {hm_x}"
    tris = sum(accs[m["primitives"][0]["indices"]]["count"] // 3 for m in meshes)
    print(f"  [PASS v5] {os.path.basename(path):24s} | soleMinY={min_y:+.4f} | scalpX=±{cap_x:.2f} (> head ±{hm_x:.2f}) | tris={tris:,}")


def main():
    export_king_gary_v5()
    export_valley_tom_v5()
    export_briggs_prince_v5()
    export_stepmom_queen_v5()
    export_academy_student_v5()
    print("\n=== RUNNING STRICT GLB v5 ANIME-ROBLOX GEOMETRY AUDIT ===")
    for fn in ("king_gary_v5.glb", "valley_tom_v5.glb", "briggs_prince_v5.glb", "stepmom_queen_v5.glb", "academy_student_v5.glb"):
        validate_v5_glb(os.path.join(OUT_DIR, fn))
    print("[OK] All 5 NoahRants-style v5 Anime-Roblox GLBs generated and validated!")


if __name__ == "__main__":
    main()
