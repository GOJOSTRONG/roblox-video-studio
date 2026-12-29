#!/usr/bin/env python3
"""
Pure-Python CahBoo-Grade Classic 6-Part Blocky R6 Layered-Gear Cast Builder
===========================================================================
Builds studio-grade classic 6-part blocky R6 characters (`gary_r6pro.glb`,
`mira_r6pro.glb`, `briggs_r6pro.glb`) following `r6-pro-layered-cast` and
`seamless-hidden-joints`:
  1. PURE 6-PART CLASSIC BLOCKY R6 (ZERO SkinnedMesh, ZERO torso cuts, ZERO elbow/knee cuts!):
     - 1-piece solid beveled Torso (`TorsoSolid`), straight 1-piece beveled `Arm_L/R`,
       straight 1-piece beveled `Leg_L/R` — crisp iconic Roblox R6 silhouette!
     - Recessed internal `HiddenHinge_Pelvis` & `HiddenHinge_Sh_L/R` (castShadow=false)
       prevent hollow socket gaps on dramatic cartoon poses & kneeling gags.
  2. CHUNKY 3D LAYERED SILHOUETTE GEAR (CahBoo Visual Density):
     - Gary: Apprentice mage robe coat w/ gold lapel trim, crimson adventurer neck scarf +
       animated tail, leather belt + brass buckle + spell pouch, sleeve cuffs, white/crimson
       sculpted 3D sneakers (`minY == 0.0000`).
     - Mira: Alchemist cream shirt + chunky 3D chestnut leather vest, utility belt with
       4 glowing glass potion vials + cork stoppers, shoulder satchel strap, rolled cuffs,
       3D copper steampunk goggles on forehead, animated side ponytail, chestnut boots.
     - Briggs: Armored guild rival tunic + 3D sculpted obsidian-gold chest breastplate +
       2-tier shoulder pauldrons mounted on arms + armored gauntlets + flowing crimson
       royal cape (`CapePivot`) + royal obsidian-gold boots.
  3. BOX-CONTOURED HAIR LINER + 12-POINT RIBBON LAYERED ANIME HAIR:
     - Superquadric rounded-box inner dark-root skull liner hugs all 4 beveled HeadMesh
       corners cleanly -> ZERO pale head-corner specks from ANY camera angle!
     - 26-34 smooth 12-point cambered crescent hair ribbons with 512x512 stylized anime
       angel-ring strand textures!

Usage:
  python3 scripts/build_r6_layered_cast.py
"""

import io
import json
import math
import os
import struct
import sys

from PIL import Image, ImageDraw, ImageFilter

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
sys.path.insert(0, SCRIPT_DIR)

from build_v4_characters_glb import (
    GLBBuilder, MeshData, OUT_DIR, TEX_MAIN, TEX_PART3,
    clamp, make_beveled_box, make_cylinder, make_torus,
    make_icosphere, make_cape_sheet, load_face_png_on_skin, load_resized_png,
)
from build_v10_seamless_characters_glb import (
    make_anime_hair_texture,
    make_two_tone_torso_texture,
    make_flush_blocky_segment,
    make_hidden_hinge_bridge,
    build_sculpted_shoe_assembly,
    add_ribbon,
    _hshift,
)


# =============================================================================
# 1. BOX-CONTOURED INNER HAIR LINER (ZERO HEAD-CORNER SPECKS FROM ANY ANGLE!)
# =============================================================================

def make_box_contoured_hair_liner(hx=0.725, hy_top=0.69, hy_bot=0.38, hz=0.685,
                                  face_z_limit=0.14, forehead_y=0.32, temple_z=0.44):
    """
    Superquadric rounded-box skull crown liner centered at HeadMesh center (0, 0.62, 0).
    Unlike an ellipsoid (which pinches inward at 45 deg cube diagonals and lets HeadMesh
    corners poke through on overhead views), this superquadric box shell expands smoothly
    into the 4 top/back beveled corners of HeadMesh (1.38x1.32x1.30) with ~0.035 clearance
    everywhere while stopping cleanly behind the front face plane!
    """
    verts, faces = make_icosphere(subdivisions=3)
    molded, uvs = [], []

    for vx, vy, vz in verts:
        # Blend sphere -> superquadric rounded-box (p=3.6 matches bevel=0.22 cube corners!)
        p = 3.6
        norm_p = (abs(vx) ** p + abs(vy) ** p + abs(vz) ** p) ** (1.0 / p)
        if norm_p > 1e-5:
            bx = vx / norm_p
            by = vy / norm_p
            bz = vz / norm_p
        else:
            bx, by, bz = vx, vy, vz

        # Smooth mix (82% rounded-box on crown/back/sides, soft curve on top)
        px = (bx * 0.84 + vx * 0.16) * hx
        py = (by * 0.78 + vy * 0.22) * (hy_top if vy >= 0.0 else hy_bot)
        pz = (bz * 0.84 + vz * 0.16) * hz

        # Keep front face completely open below forehead line, wrapping cleanly over temples
        ax_norm = clamp((abs(px) - 0.44) / 0.26, 0.0, 1.0)
        t_side = ax_norm * ax_norm * (3.0 - 2.0 * ax_norm)
        max_z = face_z_limit + (temple_z - face_z_limit) * t_side
        if pz > max_z and py < forehead_y:
            bl = clamp((forehead_y - py) / 0.18, 0.0, 1.0)
            pz = pz * (1.0 - bl) + max_z * bl

        # Lift bottom slightly at front/sides so jawline stays clean
        if py < -0.18 and pz > -0.10:
            py = -0.18

        molded.append((px, py, pz))
        uvs.append((0.5 + 0.5 * vx, 0.08))

    indices = [idx for tri in faces for idx in tri]
    md = MeshData(molded, [(0, 1, 0)] * len(molded), uvs, indices)
    md.recompute_smooth_normals()
    return md


def _mix_c(a, b, t):
    t = clamp(t, 0.0, 1.0)
    return (
        int(clamp(a[0] + (b[0] - a[0]) * t, 0, 255)),
        int(clamp(a[1] + (b[1] - a[1]) * t, 0, 255)),
        int(clamp(a[2] + (b[2] - a[2]) * t, 0, 255)),
    )


def make_painted_cloth_texture(base_rgb, fold_rgb, trim_rgb=None, seed=7, size=512, embroidered=False):
    """Hand-painted fantasy cloth texture: woven linen, soft vertical cloth folds, waist/hem AO, optional gold trim!"""
    im = Image.new("RGB", (size, size), base_rgb)
    px = im.load()
    for y in range(size):
        v = y / float(size - 1)
        # Soft vertical AO (darker under collar, around waist belt v~0.76, and hem!)
        ao = 1.0
        if v < 0.10:
            ao *= 0.80 + 2.0 * v
        if 0.68 < v < 0.86:
            ao *= 0.86 + 0.14 * abs(v - 0.77) / 0.09
        if v > 0.90:
            ao *= 0.82
        for x in range(size):
            u = x / float(size - 1)
            # Painted organic fabric drape folds
            fold = (
                math.sin(u * math.tau * 4.0 + v * 1.8 + seed) * 0.45
                + math.sin(u * math.tau * 9.0 - v * 2.4 + seed * 1.7) * 0.30
                + math.sin(v * math.tau * 3.0 + math.sin(u * math.tau * 2.0) * 1.4) * 0.25
            )
            fold_t = clamp(0.5 - fold * 0.42, 0.0, 1.0)
            weave = 1.0 + (math.sin(x * 0.85) * math.sin(y * 0.85)) * 0.032 + (math.sin((x + y) * 0.42) * 0.018)
            c = _mix_c(base_rgb, fold_rgb, fold_t * 0.55)
            # Embroidered gold hem border + diamond pattern near bottom!
            if trim_rgb and (0.875 < v < 0.915 or 0.935 < v < 0.955):
                c = trim_rgb
            elif embroidered and trim_rgb and 0.835 < v < 0.870:
                diag = abs(((u * 16.0) % 1.0) - 0.5) + abs(((v - 0.835) / 0.035) - 0.5)
                if diag < 0.36:
                    c = trim_rgb
            m = ao * weave
            px[x, y] = (
                int(clamp(c[0] * m, 0, 255)),
                int(clamp(c[1] * m, 0, 255)),
                int(clamp(c[2] * m, 0, 255)),
            )
    im = im.filter(ImageFilter.GaussianBlur(radius=0.35))
    buf = io.BytesIO()
    im.save(buf, format="PNG", optimize=True)
    return buf.getvalue()


def make_stitched_leather_texture(base_rgb=(116, 68, 38), dark_rgb=(64, 34, 18), stitch_rgb=(218, 178, 118), seed=21, size=512):
    """Weathered fantasy leather texture: mottled hide grain, worn lighter edges, dark crevice AO & saddle stitching!"""
    im = Image.new("RGB", (size, size), base_rgb)
    px = im.load()
    hi_rgb = (min(255, base_rgb[0] + 34), min(255, base_rgb[1] + 24), min(255, base_rgb[2] + 18))
    for y in range(size):
        v = y / float(size - 1)
        edge_v = min(v, 1.0 - v)
        for x in range(size):
            u = x / float(size - 1)
            edge_u = min(u, 1.0 - u)
            edge_d = min(edge_u, edge_v)
            # Mottled organic leather grain patina
            n1 = math.sin(u * 29.0 + math.sin(v * 17.0 + seed) * 1.6) * math.cos(v * 23.0 + seed)
            n2 = math.sin(u * 71.0 + v * 53.0) * 0.45
            patina = clamp(0.5 + n1 * 0.32 + n2 * 0.20, 0.0, 1.0)
            c = _mix_c(dark_rgb, base_rgb, 0.48 + patina * 0.52)
            # Subtle lighter worn leather highlight near panel bevels!
            if 0.025 < edge_d < 0.085:
                c = _mix_c(c, hi_rgb, 0.35)
            elif edge_d <= 0.025:
                c = _mix_c(c, dark_rgb, 0.55)
            px[x, y] = c

    draw = ImageDraw.Draw(im)
    # Crisp hand-stitched saddle seams inset around panel edges!
    m = 22
    for i in range(m, size - m, 18):
        draw.line([(i, m), (i + 9, m)], fill=stitch_rgb, width=3)
        draw.line([(i, size - m), (i + 9, size - m)], fill=stitch_rgb, width=3)
        draw.line([(m, i), (m, i + 9)], fill=stitch_rgb, width=3)
        draw.line([(size - m, i), (size - m, i + 9)], fill=stitch_rgb, width=3)
    # Subtle scuff scratches across leather
    for k in range(18):
        sx = int(((k * 137 + seed * 31) % (size - 80)) + 40)
        sy = int(((k * 211 + seed * 19) % (size - 80)) + 40)
        draw.line([(sx, sy), (sx + 26, sy + ((k % 3) - 1) * 14)], fill=hi_rgb, width=2)

    buf = io.BytesIO()
    im.save(buf, format="PNG", optimize=True)
    return buf.getvalue()


def make_weathered_armor_texture(base_rgb=(46, 46, 66), edge_rgb=(132, 138, 168), gold_rgb=(242, 194, 58), seed=33, size=512):
    """Weathered obsidian-steel knight armor texture: brushed grain, worn metallic bevels, battle scratches & gold filigree!"""
    im = Image.new("RGB", (size, size), base_rgb)
    px = im.load()
    dark_rgb = (max(0, base_rgb[0] - 22), max(0, base_rgb[1] - 22), max(0, base_rgb[2] - 24))
    for y in range(size):
        v = y / float(size - 1)
        edge_v = min(v, 1.0 - v)
        for x in range(size):
            u = x / float(size - 1)
            edge_u = min(u, 1.0 - u)
            edge_d = min(edge_u, edge_v)
            brush = math.sin(y * 0.9 + math.sin(x * 0.08 + seed) * 2.0) * 0.5 + 0.5
            mottle = math.sin(u * 19.0 + seed) * math.cos(v * 15.0 + seed) * 0.5 + 0.5
            c = _mix_c(dark_rgb, base_rgb, 0.45 + brush * 0.30 + mottle * 0.25)
            # Subtle metallic wear shine along beveled perimeter!
            if 0.020 < edge_d < 0.065:
                c = _mix_c(c, edge_rgb, 0.48)
            elif edge_d <= 0.020:
                c = _mix_c(c, dark_rgb, 0.60)
            px[x, y] = c

    draw = ImageDraw.Draw(im)
    # Recessed gold filigree trim line
    draw.rectangle([24, 24, size - 24, size - 24], outline=gold_rgb, width=4)
    # Fine metallic battle scratches
    for k in range(24):
        sx = int(((k * 173 + seed * 29) % (size - 90)) + 45)
        sy = int(((k * 97 + seed * 43) % (size - 90)) + 45)
        ln = 18 + (k % 4) * 10
        draw.line([(sx, sy), (sx + ln, sy + int(ln * 0.55))], fill=edge_rgb, width=2)

    buf = io.BytesIO()
    im.save(buf, format="PNG", optimize=True)
    return buf.getvalue()


# =============================================================================
# 2. BASE PURE 6-PART CLASSIC BLOCKY R6 RIG (ZERO ELBOW/KNEE/TORSO CUTS!)
# =============================================================================

def build_base_r6pro_humanoid(
    gb, name, skin_255, face_path,
    torso_mat, sleeve_mat, pants_mat, shoe_style, shoe_mats,
    tall=1.0, shoulder_w=1.0, glove_mat=None,
):
    """
    Pure 6-part classic blocky R6 rig (`CahBoo` standard):
      - `Pelvis` (Y=2.00) -> `LowerTorso` -> 1-piece solid beveled `TorsoSolid` (ZERO cuts!)
      - `UpperTorso` locked offset anchor (`0, +0.90, 0`) for neck, shoulders, capes, vests.
      - `Shoulder_L/R` -> straight 1-piece crisp blocky `Arm_L/R` + `HandSocket_L/R` (ZERO elbow cut!).
      - `Hip_L/R` -> straight 1-piece crisp blocky `Leg_L/R` (ZERO knee cut!) -> `Ankle_L/R`
        -> sculpted blocky-stylized 3D shoe (`Sole_L/R` exact ground-zero `minY == 0.0000`!).
      - Recessed `HiddenHinge_Pelvis` & `HiddenHinge_Sh_L/R` tucked inside torso/sockets so
        big cartoon poses & kneeling tilts NEVER show hollow armpit or groin holes!
    """
    m_skin = gb.add_material(f"{name}_Skin", skin_255, roughness=0.45)
    m_hand = glove_mat if glove_mat is not None else m_skin
    face_png = load_face_png_on_skin(face_path, skin_255, size=512)
    face_tex = gb.add_image_texture(f"{name}_FaceTex", face_png, clamp_edge=True)
    m_face = gb.add_material(f"{name}_HeadFace", roughness=0.42, tex_idx=face_tex)

    root = gb.add_node(name, scale=(1.0, tall, 1.0) if abs(tall - 1.0) > 1e-4 else None)

    # --- PELVIS -> 1-PIECE SOLID BLOCKY TORSO ---
    pelvis = gb.add_node(f"{name}_Pelvis", parent=root, translation=(0.0, 2.00, 0.0))
    lower_torso = gb.add_node(f"{name}_LowerTorso", parent=pelvis, translation=(0.0, 0.02, 0.0))

    solid_torso_md = make_beveled_box(2.00 * shoulder_w, 2.02, 1.04, bevel=0.11, segs=3, box_uv=True)
    solid_torso_m = gb.add_mesh(f"{name}_TorsoSolidGeo", solid_torso_md, torso_mat)
    gb.add_node(f"{name}_TorsoSolid", parent=lower_torso, mesh_idx=solid_torso_m, translation=(0.0, 1.01, 0.0))

    hip_core = gb.add_mesh(
        f"{name}_HiddenHinge_PelvisGeo",
        make_beveled_box(1.76 * shoulder_w, 0.36, 0.88, bevel=0.12, segs=2, box_uv=True),
        pants_mat,
    )
    gb.add_node(f"{name}_HiddenHinge_Pelvis", parent=pelvis, mesh_idx=hip_core, translation=(0.0, -0.04, 0.0))

    upper_torso = gb.add_node(f"{name}_UpperTorso", parent=lower_torso, translation=(0.0, 0.90, 0.0))

    # --- NECK -> HEAD ---
    neck = gb.add_node(f"{name}_Neck", parent=upper_torso, translation=(0.0, 1.10, 0.0))
    neck_mesh = gb.add_mesh(f"{name}_NeckGeo", make_cylinder(0.30, 0.32, 0.34, segs=20, bevel=0.04), m_skin)
    gb.add_node(f"{name}_NeckMesh", parent=neck, mesh_idx=neck_mesh, translation=(0.0, 0.07, 0.0))

    head = gb.add_node(f"{name}_Head", parent=neck, translation=(0.0, 0.10, 0.0))
    head_mesh = gb.add_mesh(f"{name}_HeadGeo", make_beveled_box(1.38, 1.32, 1.30, bevel=0.22, segs=4, front_face_uv=True), m_face)
    gb.add_node(f"{name}_HeadMesh", parent=head, mesh_idx=head_mesh, translation=(0.0, 0.62, 0.0))
    gb.add_node(f"{name}_CrownSocket", parent=head, translation=(0.0, 1.24, 0.0))

    # --- PURE 1-PIECE STRAIGHT BLOCKY R6 ARMS (ZERO ELBOW CUT!) ---
    # Arm sleeve runs y=+0.34 down to y=-1.36 (height=1.70, center=-0.51), hand block beneath y=-1.36..-1.76
    arm_geo = gb.add_mesh(
        f"{name}_ArmR6Geo",
        make_flush_blocky_segment(0.84, 1.68, 0.84, bevel_side=0.10, bevel_top=0.10, bevel_bot=0.06, v_uv_top=0.0, v_uv_bot=1.0),
        sleeve_mat,
    )
    sh_hinge = gb.add_mesh(f"{name}_HiddenHinge_ShGeo", make_hidden_hinge_bridge(0.36, 0.56), sleeve_mat)
    hand_geo = gb.add_mesh(f"{name}_HandR6Geo", make_beveled_box(0.76, 0.42, 0.76, bevel=0.10, segs=3), m_hand)

    arms = {}
    sh_x = 1.00 * shoulder_w + 0.44
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        sh = gb.add_node(f"{name}_Shoulder_{sname}", parent=upper_torso, translation=(side * sh_x, 0.84, 0.0))
        gb.add_node(f"{name}_HiddenHinge_Sh_{sname}", parent=sh, mesh_idx=sh_hinge, translation=(-side * 0.22, 0.0, 0.0))
        gb.add_node(f"{name}_Arm_{sname}", parent=sh, mesh_idx=arm_geo, translation=(0.0, -0.50, 0.0))
        gb.add_node(f"{name}_Hand_{sname}", parent=sh, mesh_idx=hand_geo, translation=(0.0, -1.52, 0.0))
        hs = gb.add_node(f"{name}_HandSocket_{sname}", parent=sh, translation=(0.0, -1.58, 0.22))
        arms[sname] = {"shoulder": sh, "socket": hs}

    # --- PURE 1-PIECE STRAIGHT BLOCKY R6 LEGS (ZERO KNEE CUT!) + SCULPTED 3D SHOES ---
    # Pelvis at Y=2.00; Ankle at Y=-1.72 from Hip (world Y=0.28); Sole y_bot=-0.28 => exact world minY=0.0000!
    # Leg block spans Hip local y=+0.12 down to y=-1.56 (height=1.68, center=-0.72), cleanly meeting shoe collar!
    leg_geo = gb.add_mesh(
        f"{name}_LegR6Geo",
        make_flush_blocky_segment(0.88, 1.68, 0.88, bevel_side=0.10, bevel_top=0.08, bevel_bot=0.06, v_uv_top=0.0, v_uv_bot=1.0),
        pants_mat,
    )

    legs = {}
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        hip = gb.add_node(f"{name}_Hip_{sname}", parent=pelvis, translation=(side * 0.48, 0.0, 0.0))
        gb.add_node(f"{name}_Leg_{sname}", parent=hip, mesh_idx=leg_geo, translation=(0.0, -0.72, 0.0))
        ank = gb.add_node(f"{name}_Ankle_{sname}", parent=hip, translation=(0.0, -1.72, 0.0))
        build_sculpted_shoe_assembly(gb, name, ank, sname, shoe_style, shoe_mats)
        legs[sname] = {"hip": hip, "ankle": ank}

    return {
        "root": root, "pelvis": pelvis, "lower_torso": lower_torso, "upper_torso": upper_torso,
        "neck": neck, "head": head, "arms": arms, "legs": legs, "m_skin": m_skin,
    }


# =============================================================================
# 3. GARY R6-PRO (APPRENTICE MAGE WITH LAYERED COAT, SCARF, BELT & SNEAKERS)
# =============================================================================

def export_gary_r6pro():
    name = "Gary_R6Pro"
    gb = GLBBuilder(name)

    robe_png = make_painted_cloth_texture((38, 56, 106), (18, 28, 58), (232, 184, 62), seed=12, embroidered=True)
    slv_png  = make_painted_cloth_texture((44, 64, 118), (22, 34, 68), (226, 178, 60), seed=15)
    pnt_png  = make_painted_cloth_texture((34, 40, 56), (16, 20, 32), seed=18)
    shrt_png = make_painted_cloth_texture((242, 238, 228), (208, 198, 182), seed=19)
    lth_png  = make_stitched_leather_texture((92, 54, 32), (48, 26, 14), (218, 176, 108), seed=22)
    scrf_png = make_painted_cloth_texture((208, 36, 48), (132, 18, 28), (242, 194, 68), seed=25)

    m_robe    = gb.add_material(f"{name}_MageRobe", roughness=0.72, tex_idx=gb.add_image_texture(f"{name}_RobeTex", robe_png))
    m_sleeve  = gb.add_material(f"{name}_MageSleeve", roughness=0.72, tex_idx=gb.add_image_texture(f"{name}_SlvTex", slv_png))
    m_pants   = gb.add_material(f"{name}_Pants", roughness=0.80, tex_idx=gb.add_image_texture(f"{name}_PntTex", pnt_png))
    m_white   = gb.add_material(f"{name}_ShirtWhite", roughness=0.68, tex_idx=gb.add_image_texture(f"{name}_ShrtTex", shrt_png))
    m_scarf   = gb.add_material(f"{name}_RedScarf", roughness=0.72, tex_idx=gb.add_image_texture(f"{name}_ScrfTex", scrf_png))
    m_leather = gb.add_material(f"{name}_Leather", roughness=0.58, tex_idx=gb.add_image_texture(f"{name}_LthTex", lth_png))
    m_gold    = gb.add_material(f"{name}_GoldTrim", (244, 194, 54), roughness=0.26, metallic=0.86)
    m_cyan    = gb.add_material(f"{name}_ManaGem", (72, 224, 255), roughness=0.18, emissive255=(38, 184, 242))

    m_snk_up   = gb.add_material(f"{name}_SneakerWhite", (246, 247, 252), roughness=0.38)
    m_snk_sole = gb.add_material(f"{name}_SneakerCrimson", (214, 42, 54), roughness=0.52)
    m_snk_lace = gb.add_material(f"{name}_SneakerLace", (216, 222, 234), roughness=0.56)

    hair_png = make_anime_hair_texture((184, 134, 58), (242, 200, 114), (255, 238, 178), (212, 162, 78), seed=10)
    m_hair_main = gb.add_material(f"{name}_HairMain", roughness=0.38, tex_idx=gb.add_image_texture(f"{name}_HairTex", hair_png, clamp_edge=True))
    hair_under_png = make_anime_hair_texture((156, 110, 46), (214, 168, 86), (242, 204, 126), (184, 136, 62), seed=11)
    m_hair_under = gb.add_material(f"{name}_HairUnder", roughness=0.44, tex_idx=gb.add_image_texture(f"{name}_HairUnderTex", hair_under_png, clamp_edge=True))
    m_hair_liner = gb.add_material(f"{name}_HairRootLiner", (164, 118, 50), roughness=0.68)

    rig = build_base_r6pro_humanoid(
        gb, name, (246, 204, 168), os.path.join(TEX_PART3, "gary_blind_serene.png"),
        torso_mat=m_robe, sleeve_mat=m_sleeve, pants_mat=m_pants,
        shoe_style="sneaker",
        shoe_mats={"upper": m_snk_up, "sole": m_snk_sole, "accent": m_snk_sole, "trim": m_snk_lace},
        tall=1.00, shoulder_w=1.00,
    )
    ut, lt, head = rig["upper_torso"], rig["lower_torso"], rig["head"]
    sh_l, sh_r = rig["arms"]["L"]["shoulder"], rig["arms"]["R"]["shoulder"]

    # Chunky 3D Layered Apprentice Mage Gear!
    # 1. White under-shirt front panel + Gold robe lapel trims
    gb.add_node(f"{name}_ShirtPanel", parent=ut, mesh_idx=gb.add_mesh(f"{name}_SP", make_beveled_box(0.56, 1.56, 0.08, 0.025, 2), m_white), translation=(0.0, 0.22, 0.51))
    lapel = gb.add_mesh(f"{name}_LapelGeo", make_beveled_box(0.14, 1.72, 0.10, 0.025, 2), m_gold)
    gb.add_node(f"{name}_Lapel_L", parent=ut, mesh_idx=lapel, translation=(-0.34, 0.18, 0.525))
    gb.add_node(f"{name}_Lapel_R", parent=ut, mesh_idx=lapel, translation=( 0.34, 0.18, 0.525))

    # 2. Chunky Leather Waist Belt + Brass Buckle + Hanging Mana Pouch + Glowing Blue Charm
    gb.add_node(f"{name}_Belt", parent=lt, mesh_idx=gb.add_mesh(f"{name}_BeltG", make_beveled_box(2.12, 0.22, 1.14, 0.045, 2), m_leather), translation=(0.0, 0.34, 0.0))
    gb.add_node(f"{name}_Buckle", parent=lt, mesh_idx=gb.add_mesh(f"{name}_BklG", make_beveled_box(0.36, 0.26, 0.12, 0.03, 2), m_gold), translation=(0.0, 0.34, 0.56))
    gb.add_node(f"{name}_SpellPouch", parent=lt, mesh_idx=gb.add_mesh(f"{name}_PouchG", make_beveled_box(0.34, 0.42, 0.28, 0.05, 2), m_leather), translation=(0.92, 0.22, 0.32), rotation_euler=(0.0, 0.0, -0.08))
    gb.add_node(f"{name}_PouchClasp", parent=lt, mesh_idx=gb.add_mesh(f"{name}_ClaspG", make_beveled_box(0.12, 0.12, 0.06, 0.02, 2), m_gold), translation=(0.94, 0.28, 0.46))
    gb.add_node(f"{name}_ManaVial", parent=lt, mesh_idx=gb.add_mesh(f"{name}_VialG", make_cylinder(0.10, 0.10, 0.30, 14, 0.02), m_cyan), translation=(-0.82, 0.24, 0.52))

    # 3. Chunky 3D Crimson Adventurer Collar Scarf + Animated ScarfTailPivot!
    gb.add_node(f"{name}_ScarfCollar", parent=ut, mesh_idx=gb.add_mesh(f"{name}_ScarfColG", make_torus(0.62, 0.17, 24, 12, squash_y=0.78), m_scarf), translation=(0.0, 1.06, 0.02))
    scarf_piv = gb.add_node(f"{name}_ScarfTailPivot", parent=ut, translation=(-0.22, 0.96, -0.56))
    gb.add_node(f"{name}_ScarfTail", parent=scarf_piv, mesh_idx=gb.add_mesh(f"{name}_ScarfTailG", make_beveled_box(0.34, 1.08, 0.10, 0.035, 2), m_scarf), translation=(0.0, -0.50, -0.08), rotation_euler=(0.24, 0.0, 0.08))

    # 4. Gold-Trimmed Sleeve Cuffs + Left Crimson Wrist Scarf
    cuff_g = gb.add_mesh(f"{name}_CuffGeo", make_beveled_box(0.92, 0.20, 0.92, 0.045, 2), m_gold)
    gb.add_node(f"{name}_Cuff_L", parent=sh_l, mesh_idx=cuff_g, translation=(0.0, -1.24, 0.0))
    gb.add_node(f"{name}_Cuff_R", parent=sh_r, mesh_idx=cuff_g, translation=(0.0, -1.24, 0.0))
    gb.add_node(f"{name}_WristScarf", parent=sh_l, mesh_idx=gb.add_mesh(f"{name}_WScarfG", make_beveled_box(0.94, 0.16, 0.94, 0.04, 2), m_scarf), translation=(0.0, -1.08, 0.0))

    # 5. Box-Contoured Hair Liner + Reshaped 3-Layer Golden Anime Hair!
    hair = gb.add_node(f"{name}_Hair", parent=head)
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=gb.add_mesh(f"{name}_ScalpCapGeo", make_box_contoured_hair_liner(), m_hair_liner), translation=(0.0, 0.64, -0.02))

    part = (-0.16, 1.46, 0.06)
    canopy_strands = [
        ("Canopy_RF1", [(*part, 1.65), (0.14, 1.48, 0.34, 1.78), (0.48, 1.32, 0.52, 1.50), (0.72, 0.96, 0.56, 0.85), (0.74, 0.64, 0.52, 0.14)], m_hair_main, -0.14, 1.45),
        ("Canopy_RF2", [(*part, 1.72), (0.24, 1.47, 0.16, 1.88), (0.64, 1.28, 0.22, 1.65), (0.82, 0.92, 0.16, 0.95), (0.80, 0.52, 0.08, 0.14)], m_hair_main, -0.18, 1.55),
        ("Canopy_RM1", [(*part, 1.70), (0.22, 1.46, -0.06, 1.92), (0.66, 1.24, -0.14, 1.72), (0.84, 0.84, -0.22, 1.05), (0.80, 0.42, -0.24, 0.14)], m_hair_main, -0.16, 1.58),
        ("Canopy_RB1", [(*part, 1.68), (0.18, 1.44, -0.28, 1.90), (0.58, 1.18, -0.48, 1.70), (0.72, 0.72, -0.60, 1.10), (0.66, 0.28, -0.58, 0.16)], m_hair_under, -0.10, 1.55),
        ("Canopy_BC1", [(*part, 1.70), (-0.02, 1.45, -0.34, 1.95), (0.12, 1.18, -0.68, 1.80), (0.18, 0.68, -0.78, 1.20), (0.16, 0.20, -0.72, 0.18)], m_hair_main, -0.04, 1.62),
        ("Canopy_BC2", [(*part, 1.70), (-0.22, 1.44, -0.32, 1.95), (-0.24, 1.16, -0.68, 1.80), (-0.26, 0.66, -0.78, 1.20), (-0.22, 0.20, -0.72, 0.18)], m_hair_main, 0.04, 1.62),
        ("Canopy_LB1", [(*part, 1.66), (-0.42, 1.40, -0.24, 1.85), (-0.66, 1.14, -0.46, 1.65), (-0.76, 0.68, -0.56, 1.05), (-0.70, 0.26, -0.54, 0.16)], m_hair_under, 0.12, 1.55),
        ("Canopy_LM1", [(*part, 1.66), (-0.46, 1.40, -0.02, 1.86), (-0.74, 1.18, -0.10, 1.62), (-0.84, 0.80, -0.16, 0.96), (-0.78, 0.40, -0.18, 0.14)], m_hair_main, 0.16, 1.55),
        ("Canopy_LF1", [(*part, 1.62), (-0.44, 1.41, 0.22, 1.78), (-0.68, 1.22, 0.36, 1.52), (-0.78, 0.86, 0.38, 0.88), (-0.74, 0.50, 0.34, 0.14)], m_hair_main, 0.16, 1.45),
    ]
    for lname, pts, mat, tw, ws in canopy_strands:
        add_ribbon(gb, f"{name}_{lname}", _hshift(pts), mat, hair, twist_rad=tw, width_scale=ws, thick_scale=0.92)

    front_bangs = [
        ("Bang_L3", [(-0.28, 1.44, 0.20, 1.38), (-0.58, 1.22, 0.54, 1.30), (-0.69, 0.90, 0.68, 0.88), (-0.64, 0.56, 0.68, 0.12)], m_hair_under, 0.18, 1.22),
        ("Bang_L2", [(-0.22, 1.46, 0.18, 1.42), (-0.44, 1.26, 0.60, 1.35), (-0.50, 0.98, 0.72, 0.88), (-0.44, 0.74, 0.71, 0.10)], m_hair_main, 0.12, 1.25),
        ("Bang_L1", [(-0.18, 1.47, 0.16, 1.32), (-0.28, 1.28, 0.62, 1.24), (-0.30, 1.00, 0.74, 0.78), (-0.22, 0.78, 0.73, 0.09)], m_hair_main, 0.06, 1.12),
        ("Bang_C1", [(-0.14, 1.47, 0.16, 1.45), (-0.06, 1.30, 0.64, 1.36), (-0.04, 1.02, 0.75, 0.88), (0.04, 0.77, 0.74, 0.10)], m_hair_main, -0.04, 1.28),
        ("Bang_C2", [(-0.08, 1.47, 0.18, 1.34), (0.12, 1.29, 0.64, 1.28), (0.18, 1.01, 0.75, 0.82), (0.24, 0.78, 0.73, 0.09)], m_hair_main, -0.08, 1.18),
        ("Bang_R1", [(0.02, 1.46, 0.20, 1.40), (0.28, 1.27, 0.61, 1.32), (0.36, 0.99, 0.73, 0.86), (0.42, 0.76, 0.71, 0.10)], m_hair_main, -0.12, 1.24),
        ("Bang_R2", [(0.16, 1.44, 0.22, 1.38), (0.48, 1.24, 0.56, 1.30), (0.56, 0.95, 0.70, 0.86), (0.58, 0.68, 0.68, 0.11)], m_hair_main, -0.16, 1.22),
        ("Bang_R3", [(0.30, 1.41, 0.22, 1.34), (0.60, 1.20, 0.48, 1.26), (0.70, 0.88, 0.64, 0.84), (0.66, 0.54, 0.65, 0.12)], m_hair_under, -0.20, 1.18),
    ]
    for lname, pts, mat, tw, ws in front_bangs:
        add_ribbon(gb, f"{name}_{lname}", _hshift(pts), mat, hair, twist_rad=tw, width_scale=ws, thick_scale=0.82)

    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz = u * 0.66, -0.71 + abs(u) * 0.14
        pts = [(bx * 0.52, 1.26 - abs(u) * 0.08, -0.34, 1.58), (bx * 0.88, 0.90, bz - 0.06, 1.52), (bx * 0.94, 0.46, bz - 0.08, 1.10), (bx * 0.86, 0.08, bz + 0.02, 0.14)]
        add_ribbon(gb, f"{name}_Back_{i}", _hshift(pts), m_hair_main if i % 2 == 0 else m_hair_under, hair, width_scale=1.35, thick_scale=0.85)

    ahoge_piv = gb.add_node(f"{name}_AhogePivot", parent=hair, translation=(-0.10, 1.40, 0.06))
    add_ribbon(gb, f"{name}_Ahoge", [(0.0, 0.0, 0.0, 0.76), (0.05, 0.20, 0.04, 0.66), (0.20, 0.29, 0.08, 0.44), (0.34, 0.19, 0.10, 0.07)], m_hair_main, ahoge_piv, width_scale=0.85, thick_scale=0.72)

    out = os.path.join(OUT_DIR, "gary_r6pro.glb")
    gb.save_glb(out)
    return out


# =============================================================================
# 4. MIRA R6-PRO (ALCHEMIST PARTNER — COPPER GOGGLES, LEATHER VEST, POTION BELT!)
# =============================================================================

def export_mira_r6pro():
    name = "Mira_R6Pro"
    gb = GLBBuilder(name)

    bls_png  = make_painted_cloth_texture((242, 228, 206), (204, 184, 156), seed=41)
    vst_png  = make_stitched_leather_texture((118, 68, 38), (62, 32, 18), (228, 186, 122), seed=42)
    vdk_png  = make_stitched_leather_texture((78, 44, 24), (42, 22, 12), (196, 154, 96), seed=43)
    sag_png  = make_painted_cloth_texture((54, 74, 64), (28, 42, 36), seed=44)

    m_blouse  = gb.add_material(f"{name}_CreamBlouse", roughness=0.72, tex_idx=gb.add_image_texture(f"{name}_BlsTex", bls_png))
    m_vest    = gb.add_material(f"{name}_LeatherVest", roughness=0.58, tex_idx=gb.add_image_texture(f"{name}_VstTex", vst_png))
    m_vest_dk = gb.add_material(f"{name}_LeatherDark", roughness=0.62, tex_idx=gb.add_image_texture(f"{name}_VdkTex", vdk_png))
    m_pants   = gb.add_material(f"{name}_SagePants", roughness=0.78, tex_idx=gb.add_image_texture(f"{name}_SagTex", sag_png))
    m_copper  = gb.add_material(f"{name}_Copper", (214, 138, 68), roughness=0.26, metallic=0.84)
    m_lens    = gb.add_material(f"{name}_GoggleLens", (114, 232, 255), roughness=0.14, metallic=0.20, emissive255=(30, 124, 158))
    m_vial_c  = gb.add_material(f"{name}_VialCyan", (64, 224, 255), roughness=0.16, emissive255=(36, 166, 224))
    m_vial_g  = gb.add_material(f"{name}_VialEmerald", (68, 236, 136), roughness=0.16, emissive255=(30, 158, 72))
    m_vial_a  = gb.add_material(f"{name}_VialAmber", (255, 192, 54), roughness=0.16, emissive255=(188, 118, 20))
    m_cork    = gb.add_material(f"{name}_Cork", (176, 132, 84), roughness=0.78)
    m_glove   = gb.add_material(f"{name}_AlchGlove", roughness=0.60, tex_idx=gb.add_image_texture(f"{name}_GlvTex", vdk_png))

    m_boot_up   = gb.add_material(f"{name}_BootBrown", (98, 58, 36), roughness=0.46)
    m_boot_sole = gb.add_material(f"{name}_BootSole", (38, 24, 18), roughness=0.68)
    m_boot_col  = gb.add_material(f"{name}_BootCollar", (166, 122, 82), roughness=0.62)

    hair_png = make_anime_hair_texture((112, 46, 26), (176, 78, 42), (236, 144, 88), (132, 54, 28), seed=55)
    m_hair_main = gb.add_material(f"{name}_HairMain", roughness=0.36, tex_idx=gb.add_image_texture(f"{name}_HairTex", hair_png, clamp_edge=True))
    hair_under_png = make_anime_hair_texture((86, 34, 18), (144, 60, 32), (198, 108, 62), (104, 42, 22), seed=56)
    m_hair_under = gb.add_material(f"{name}_HairUnder", roughness=0.44, tex_idx=gb.add_image_texture(f"{name}_HairUnderTex", hair_under_png, clamp_edge=True))
    m_hair_liner = gb.add_material(f"{name}_HairRootLiner", (98, 40, 22), roughness=0.66)

    rig = build_base_r6pro_humanoid(
        gb, name, (248, 212, 184), os.path.join(TEX_PART3, "gary_blind_serene.png"),
        torso_mat=m_blouse, sleeve_mat=m_blouse, pants_mat=m_pants,
        shoe_style="work_boot",
        shoe_mats={"upper": m_boot_up, "sole": m_boot_sole, "accent": m_boot_col, "trim": m_copper},
        tall=0.96, shoulder_w=0.94, glove_mat=m_glove,
    )
    ut, lt, head = rig["upper_torso"], rig["lower_torso"], rig["head"]
    sh_l, sh_r = rig["arms"]["L"]["shoulder"], rig["arms"]["R"]["shoulder"]

    # Chunky 3D Layered Leather Alchemist Vest!
    vest_side = gb.add_mesh(f"{name}_VestFrontG", make_beveled_box(0.68, 1.72, 0.14, 0.04, 2), m_vest)
    gb.add_node(f"{name}_VestFront_L", parent=ut, mesh_idx=vest_side, translation=(-0.60, 0.18, 0.50))
    gb.add_node(f"{name}_VestFront_R", parent=ut, mesh_idx=vest_side, translation=( 0.60, 0.18, 0.50))
    gb.add_node(f"{name}_VestBack", parent=ut, mesh_idx=gb.add_mesh(f"{name}_VestBackG", make_beveled_box(1.94, 1.76, 0.14, 0.04, 2), m_vest), translation=(0.0, 0.18, -0.50))
    vest_sh = gb.add_mesh(f"{name}_VestShG", make_beveled_box(0.62, 0.14, 1.12, 0.04, 2), m_vest)
    gb.add_node(f"{name}_VestSh_L", parent=ut, mesh_idx=vest_sh, translation=(-0.62, 1.06, 0.0))
    gb.add_node(f"{name}_VestSh_R", parent=ut, mesh_idx=vest_sh, translation=( 0.62, 1.06, 0.0))
    # Cross-chest leather satchel strap (clean outer clearance over leather vest -> zero z-fighting!)
    gb.add_node(f"{name}_SatchelStrap", parent=ut, mesh_idx=gb.add_mesh(f"{name}_StrapG", make_beveled_box(0.20, 2.04, 1.28, 0.03, 2), m_vest_dk), translation=(0.0, 0.14, 0.02), rotation_euler=(0.0, 0.0, 0.52))
    # Brass vest buttons
    b_geo = gb.add_mesh(f"{name}_BrassBtnG", make_cylinder(0.06, 0.06, 0.06, 12, 0.014), m_copper)
    for bi, by in enumerate((0.68, 0.34, 0.00)):
        gb.add_node(f"{name}_VBtnL_{bi}", parent=ut, mesh_idx=b_geo, translation=(-0.34, by, 0.57), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
        gb.add_node(f"{name}_VBtnR_{bi}", parent=ut, mesh_idx=b_geo, translation=( 0.34, by, 0.57), rotation_euler=(math.pi * 0.5, 0.0, 0.0))

    # Utility Belt + 4 Glowing Glass Potion Vials + Cork Stoppers!
    gb.add_node(f"{name}_Belt", parent=lt, mesh_idx=gb.add_mesh(f"{name}_BeltG", make_beveled_box(2.02, 0.24, 1.16, 0.045, 2), m_vest_dk), translation=(0.0, 0.36, 0.0))
    gb.add_node(f"{name}_Buckle", parent=lt, mesh_idx=gb.add_mesh(f"{name}_BklG", make_beveled_box(0.32, 0.26, 0.12, 0.03, 2), m_copper), translation=(0.0, 0.36, 0.58))
    vial_cork = gb.add_mesh(f"{name}_CorkG", make_cylinder(0.075, 0.065, 0.09, 12, 0.015), m_cork)
    vial_specs = [
        ("V1", -0.68, 0.54, m_vial_c),
        ("V2", -0.42, 0.56, m_vial_g),
        ("V3",  0.42, 0.56, m_vial_a),
        ("V4",  0.68, 0.54, m_vial_c),
    ]
    for vid, vx, vz, vmat in vial_specs:
        vg = gb.add_mesh(f"{name}_Vial_{vid}G", make_cylinder(0.095, 0.095, 0.34, 14, 0.02), vmat)
        gb.add_node(f"{name}_Vial_{vid}", parent=lt, mesh_idx=vg, translation=(vx, 0.26, vz))
        gb.add_node(f"{name}_Cork_{vid}", parent=lt, mesh_idx=vial_cork, translation=(vx, 0.45, vz))

    # Rolled leather sleeve cuffs + arm bracers
    cuff_g = gb.add_mesh(f"{name}_BracerG", make_beveled_box(0.92, 0.44, 0.92, 0.05, 2), m_vest)
    gb.add_node(f"{name}_Bracer_L", parent=sh_l, mesh_idx=cuff_g, translation=(0.0, -1.08, 0.0))
    gb.add_node(f"{name}_Bracer_R", parent=sh_r, mesh_idx=cuff_g, translation=(0.0, -1.08, 0.0))

    # Hair (Box-Contoured Liner + Auburn Layered Bob + Side Ponytail + Copper Goggles!)
    hair = gb.add_node(f"{name}_Hair", parent=head)
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=gb.add_mesh(f"{name}_ScalpCapGeo", make_box_contoured_hair_liner(), m_hair_liner), translation=(0.0, 0.64, -0.02))

    for lname, pts, mat, tw, ws in [
        ("Top_L1", [(0.0, 1.48, 0.14, 1.72), (-0.42, 1.38, 0.24, 1.78), (-0.72, 1.10, 0.24, 1.54), (-0.78, 0.64, 0.20, 1.12), (-0.72, 0.24, 0.18, 0.18)], m_hair_main, 0.16, 1.55),
        ("Top_R1", [(0.0, 1.48, 0.14, 1.72), ( 0.42, 1.38, 0.24, 1.78), ( 0.72, 1.10, 0.24, 1.54), ( 0.78, 0.64, 0.20, 1.12), ( 0.72, 0.24, 0.18, 0.18)], m_hair_main, -0.16, 1.55),
        ("Top_L2", [(-0.18, 1.44, -0.12, 1.76), (-0.64, 1.16, -0.14, 1.66), (-0.80, 0.68, -0.22, 1.18), (-0.72, 0.20, -0.18, 0.18)], m_hair_under, 0.16, 1.55),
        ("Top_R2", [( 0.18, 1.44, -0.12, 1.76), ( 0.64, 1.16, -0.14, 1.66), ( 0.80, 0.68, -0.22, 1.18), ( 0.72, 0.20, -0.18, 0.18)], m_hair_under, -0.16, 1.55),
        ("Bang_L2", [(-0.22, 1.44, 0.20, 1.40), (-0.54, 1.22, 0.56, 1.32), (-0.66, 0.88, 0.68, 0.88), (-0.62, 0.48, 0.64, 0.12)], m_hair_main, 0.16, 1.24),
        ("Bang_L1", [(-0.12, 1.46, 0.18, 1.38), (-0.30, 1.26, 0.62, 1.28), (-0.34, 0.98, 0.74, 0.84), (-0.28, 0.74, 0.72, 0.10)], m_hair_main, 0.08, 1.20),
        ("Bang_C",  [( 0.02, 1.46, 0.18, 1.40), ( 0.06, 1.27, 0.64, 1.32), ( 0.10, 1.00, 0.75, 0.86), ( 0.16, 0.76, 0.73, 0.10)], m_hair_main, -0.04, 1.24),
        ("Bang_R1", [( 0.18, 1.45, 0.20, 1.38), ( 0.42, 1.24, 0.60, 1.30), ( 0.50, 0.96, 0.72, 0.84), ( 0.52, 0.68, 0.69, 0.11)], m_hair_main, -0.14, 1.22),
        ("Bang_R2", [( 0.28, 1.42, 0.22, 1.34), ( 0.58, 1.20, 0.52, 1.26), ( 0.68, 0.86, 0.65, 0.84), ( 0.64, 0.46, 0.62, 0.12)], m_hair_under, -0.18, 1.20),
    ]:
        add_ribbon(gb, f"{name}_{lname}", _hshift(pts), mat, hair, twist_rad=tw, width_scale=ws, thick_scale=0.86)

    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz = u * 0.66, -0.71 + abs(u) * 0.14
        pts = [(bx * 0.52, 1.28 - abs(u) * 0.08, -0.30, 1.62), (bx * 0.90, 0.88, bz - 0.06, 1.56), (bx * 0.94, 0.40, bz - 0.08, 1.18), (bx * 0.84, 0.02, bz + 0.02, 0.18)]
        add_ribbon(gb, f"{name}_Back_{i}", _hshift(pts), m_hair_main if i % 2 == 0 else m_hair_under, hair, width_scale=1.38, thick_scale=0.86)

    # Animated Side Ponytail (reuses ScarfTailPivot convention + AhogePivot for dynamic swing!)
    pony_piv = gb.add_node(f"{name}_AhogePivot", parent=hair, translation=(0.66, 1.12, -0.38))
    gb.add_node(f"{name}_HairTie", parent=pony_piv, mesh_idx=gb.add_mesh(f"{name}_TieG", make_torus(0.16, 0.055, 16, 8), m_copper), rotation_euler=(0.0, 0.5, 0.7))
    add_ribbon(gb, f"{name}_PonyMain", [(0.0, 0.0, 0.0, 1.20), (0.34, -0.12, -0.14, 1.38), (0.50, -0.58, -0.22, 1.12), (0.42, -1.04, -0.18, 0.16)], m_hair_main, pony_piv, width_scale=1.42, thick_scale=1.10)
    add_ribbon(gb, f"{name}_PonySub",  [(0.0, 0.0, 0.0, 0.95), (0.28, -0.18, -0.26, 1.12), (0.36, -0.64, -0.34, 0.88), (0.26, -0.96, -0.28, 0.14)], m_hair_under, pony_piv, width_scale=1.18, thick_scale=0.95)

    # Iconic 3D Copper Steampunk Goggles Resting on Forehead!
    goggle_grp = gb.add_node(f"{name}_Goggles", parent=head, translation=(0.0, 1.12, 0.0))
    gb.add_node(f"{name}_GoggleBand", parent=goggle_grp, mesh_idx=gb.add_mesh(f"{name}_GBandG", make_beveled_box(1.58, 0.18, 1.48, 0.06, 2), m_vest_dk), translation=(0.0, 0.04, -0.02))
    ring_g = gb.add_mesh(f"{name}_GRingG", make_cylinder(0.29, 0.29, 0.18, 22, 0.03), m_copper)
    lens_g = gb.add_mesh(f"{name}_GLensG", make_cylinder(0.22, 0.22, 0.20, 20, 0.02), m_lens)
    for sx, sid in ((-0.36, "L"), (0.36, "R")):
        gb.add_node(f"{name}_GoggleFrame_{sid}", parent=goggle_grp, mesh_idx=ring_g, translation=(sx, 0.06, 0.72), rotation_euler=(math.pi * 0.5 - 0.18, 0.0, 0.0))
        gb.add_node(f"{name}_GoggleLens_{sid}", parent=goggle_grp, mesh_idx=lens_g, translation=(sx, 0.06, 0.72), rotation_euler=(math.pi * 0.5 - 0.18, 0.0, 0.0))
    gb.add_node(f"{name}_GoggleBridge", parent=goggle_grp, mesh_idx=gb.add_mesh(f"{name}_GBridgeG", make_beveled_box(0.26, 0.09, 0.10, 0.02, 2), m_copper), translation=(0.0, 0.08, 0.75))

    out = os.path.join(OUT_DIR, "mira_r6pro.glb")
    gb.save_glb(out)
    return out


# =============================================================================
# 5. BRIGGS R6-PRO (ARMORED GUILD RIVAL — PAULDRONS, BREASTPLATE, CAPE, BOOTS!)
# =============================================================================

def export_briggs_r6pro():
    name = "Briggs_R6Pro"
    gb = GLBBuilder(name)

    tun_png  = make_painted_cloth_texture((86, 36, 148), (44, 16, 82), (242, 194, 58), seed=61, embroidered=True)
    arm_png  = make_weathered_armor_texture((44, 44, 62), (138, 146, 178), (244, 196, 56), seed=62)
    cap_png  = make_painted_cloth_texture((148, 22, 44), (82, 10, 22), (236, 188, 56), seed=63, embroidered=True)
    bpnt_png = make_painted_cloth_texture((32, 30, 48), (16, 14, 26), seed=64)

    m_tunic   = gb.add_material(f"{name}_Tunic", roughness=0.64, tex_idx=gb.add_image_texture(f"{name}_TunTex", tun_png))
    m_armor   = gb.add_material(f"{name}_ObsidianArmor", roughness=0.32, metallic=0.72, tex_idx=gb.add_image_texture(f"{name}_ArmTex", arm_png))
    m_cape    = gb.add_material(f"{name}_RoyalCape", roughness=0.68, tex_idx=gb.add_image_texture(f"{name}_CapTex", cap_png))
    m_pants   = gb.add_material(f"{name}_Pants", roughness=0.74, tex_idx=gb.add_image_texture(f"{name}_BPntTex", bpnt_png))
    m_gold    = gb.add_material(f"{name}_Gold", (252, 204, 46), roughness=0.22, metallic=0.90)
    m_gem     = gb.add_material(f"{name}_CrimsonGem", (255, 64, 96), roughness=0.14, emissive255=(210, 26, 56))
    m_gaunt   = gb.add_material(f"{name}_Gauntlet", roughness=0.30, metallic=0.76, tex_idx=gb.add_image_texture(f"{name}_GntTex", arm_png))

    m_boot_up   = gb.add_material(f"{name}_BootObsidian", (24, 22, 34), roughness=0.28, metallic=0.18)
    m_boot_sole = gb.add_material(f"{name}_BootGoldSole", (236, 188, 46), roughness=0.32, metallic=0.72)
    m_boot_str  = gb.add_material(f"{name}_BootStrap", (46, 36, 62), roughness=0.36)

    hair_png = make_anime_hair_texture((16, 12, 26), (34, 28, 52), (76, 64, 114), (20, 16, 32), seed=20)
    m_hair = gb.add_material(f"{name}_HairMain", roughness=0.36, tex_idx=gb.add_image_texture(f"{name}_HairTex", hair_png, clamp_edge=True))
    m_liner = gb.add_material(f"{name}_HairLiner", (18, 14, 28), roughness=0.64)

    rig = build_base_r6pro_humanoid(
        gb, name, (240, 196, 160), os.path.join(TEX_PART3, "briggs_angry.png"),
        torso_mat=m_tunic, sleeve_mat=m_tunic, pants_mat=m_pants,
        shoe_style="royal_boot",
        shoe_mats={"upper": m_boot_up, "sole": m_boot_sole, "accent": m_gold, "trim": m_boot_str},
        tall=1.06, shoulder_w=1.06, glove_mat=m_gaunt,
    )
    ut, lt, head = rig["upper_torso"], rig["lower_torso"], rig["head"]
    sh_l, sh_r = rig["arms"]["L"]["shoulder"], rig["arms"]["R"]["shoulder"]

    # Sculpted 3D Knight-Mage Chest Breastplate + Gold Trim + Glowing Crest Gem!
    gb.add_node(f"{name}_ChestPlate", parent=ut, mesh_idx=gb.add_mesh(f"{name}_PlateG", make_beveled_box(1.92, 1.18, 0.22, 0.06, 2), m_armor), translation=(0.0, 0.44, 0.48))
    gb.add_node(f"{name}_ChestTrim", parent=ut, mesh_idx=gb.add_mesh(f"{name}_TrimG", make_beveled_box(1.76, 0.14, 0.24, 0.03, 2), m_gold), translation=(0.0, 0.94, 0.49))
    gb.add_node(f"{name}_Medallion", parent=ut, mesh_idx=gb.add_mesh(f"{name}_MedG", make_cylinder(0.24, 0.24, 0.10, 22, 0.025), m_gold), translation=(0.0, 0.46, 0.59), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    gb.add_node(f"{name}_CrestGem", parent=ut, mesh_idx=gb.add_mesh(f"{name}_GemG", make_cylinder(0.14, 0.14, 0.12, 16, 0.02), m_gem), translation=(0.0, 0.46, 0.60), rotation_euler=(math.pi * 0.5, 0.0, 0.0))

    # Heavy Belt + Royal Gold Buckle
    gb.add_node(f"{name}_BeltBand", parent=lt, mesh_idx=gb.add_mesh(f"{name}_BeltG", make_beveled_box(2.24, 0.24, 1.16, 0.045, 2), m_armor), translation=(0.0, 0.28, 0.0))
    gb.add_node(f"{name}_Buckle", parent=lt, mesh_idx=gb.add_mesh(f"{name}_BklG", make_beveled_box(0.42, 0.28, 0.14, 0.035, 2), m_gold), translation=(0.0, 0.28, 0.58))

    # Chunky 2-Tier Shoulder Pauldrons & Armored Forearm Gauntlets (mounted cleanly on Shoulder_L/R!)
    p_top = gb.add_mesh(f"{name}_PauldronTopG", make_beveled_box(1.06, 0.34, 1.08, 0.08, 2), m_armor)
    p_rim = gb.add_mesh(f"{name}_PauldronRimG", make_beveled_box(1.10, 0.10, 1.12, 0.03, 2), m_gold)
    gnt_g = gb.add_mesh(f"{name}_GauntCuffG", make_beveled_box(0.94, 0.56, 0.94, 0.06, 2), m_armor)
    gnt_r = gb.add_mesh(f"{name}_GauntTrimG", make_beveled_box(0.98, 0.10, 0.98, 0.03, 2), m_gold)
    for side, sname, sh_n in ((-1.0, "L", sh_l), (1.0, "R", sh_r)):
        gb.add_node(f"{name}_Pauldron_{sname}", parent=sh_n, mesh_idx=p_top, translation=(side * 0.06, 0.28, 0.0), rotation_euler=(0.0, 0.0, -side * 0.16))
        gb.add_node(f"{name}_PauldronRim_{sname}", parent=sh_n, mesh_idx=p_rim, translation=(side * 0.08, 0.12, 0.0), rotation_euler=(0.0, 0.0, -side * 0.16))
        gb.add_node(f"{name}_Gauntlet_{sname}", parent=sh_n, mesh_idx=gnt_g, translation=(0.0, -1.06, 0.0))
        gb.add_node(f"{name}_GauntTrim_{sname}", parent=sh_n, mesh_idx=gnt_r, translation=(0.0, -0.82, 0.0))

    # Flowing Royal Crimson Cape
    cape_piv = gb.add_node(f"{name}_CapePivot", parent=ut, translation=(0.0, 1.02, -0.54))
    gb.add_node(f"{name}_CapeMesh", parent=cape_piv, mesh_idx=gb.add_mesh(f"{name}_CapeGeo", make_cape_sheet(2.04, 2.38, 2.70, depth_curve=0.30, thickness=0.10), m_cape))

    # Hair with Box-Contoured Liner (ZERO pale head-corner specks!)
    hair = gb.add_node(f"{name}_Hair", parent=head)
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=gb.add_mesh(f"{name}_Cap", make_box_contoured_hair_liner(hx=0.735, hy_top=0.70, hz=0.695), m_liner), translation=(0.0, 0.64, -0.02))
    part = (0.18, 1.46, 0.08)
    for lname, pts, tw, ws in [
        ("Crown_C0", [(0.08, 1.48, 0.14, 1.65), (0.04, 1.44, 0.36, 1.56), (-0.06, 1.24, 0.56, 1.28), (-0.12, 0.96, 0.68, 0.45)], 0.04, 1.45),
        ("Crown_L1", [(*part, 1.72), (-0.22, 1.47, 0.24, 1.84), (-0.62, 1.28, 0.30, 1.58), (-0.78, 0.88, 0.28, 0.90), (-0.74, 0.48, 0.22, 0.14)], 0.16, 1.55),
        ("Crown_L2", [(*part, 1.72), (-0.26, 1.46, -0.08, 1.90), (-0.68, 1.22, -0.18, 1.66), (-0.82, 0.78, -0.26, 0.98), (-0.76, 0.34, -0.24, 0.14)], 0.14, 1.58),
        ("Crown_R1", [(*part, 1.66), (0.48, 1.42, 0.20, 1.78), (0.72, 1.20, 0.28, 1.52), (0.80, 0.82, 0.24, 0.88), (0.74, 0.44, 0.18, 0.14)], -0.16, 1.50),
        ("Crown_R2", [(*part, 1.68), (0.46, 1.42, -0.12, 1.86), (0.72, 1.18, -0.24, 1.62), (0.80, 0.74, -0.32, 0.95), (0.74, 0.32, -0.30, 0.14)], -0.14, 1.55),
        ("Crown_BC1", [(*part, 1.70), (0.04, 1.46, -0.32, 1.95), (0.04, 1.16, -0.68, 1.80), (0.04, 0.66, -0.78, 1.18), (0.04, 0.18, -0.70, 0.16)], 0.0, 1.68),
        ("Bang_Crest", [(0.14, 1.46, 0.16, 1.56), (0.20, 1.56, 0.52, 1.42), (0.34, 1.40, 0.74, 0.96), (0.48, 1.10, 0.72, 0.14)], -0.12, 1.32),
        ("Bang_L1", [(0.10, 1.46, 0.18, 1.44), (-0.18, 1.30, 0.62, 1.34), (-0.30, 1.00, 0.74, 0.88), (-0.34, 0.78, 0.72, 0.10)], 0.10, 1.28),
        ("Bang_L2", [(-0.14, 1.44, 0.18, 1.38), (-0.46, 1.24, 0.58, 1.30), (-0.54, 0.94, 0.70, 0.86), (-0.52, 0.68, 0.68, 0.12)], 0.16, 1.24),
        ("Bang_L3", [(-0.34, 1.40, 0.18, 1.32), (-0.64, 1.16, 0.48, 1.24), (-0.72, 0.84, 0.62, 0.84), (-0.66, 0.52, 0.62, 0.12)], 0.20, 1.18),
        ("Bang_R1", [(0.24, 1.44, 0.18, 1.38), (0.50, 1.22, 0.56, 1.28), (0.58, 0.94, 0.70, 0.84), (0.54, 0.68, 0.68, 0.12)], -0.14, 1.24),
        ("Bang_R2", [(0.38, 1.39, 0.18, 1.32), (0.64, 1.16, 0.48, 1.24), (0.72, 0.84, 0.62, 0.82), (0.66, 0.52, 0.62, 0.12)], -0.20, 1.18),
    ]:
        add_ribbon(gb, f"{name}_{lname}", _hshift(pts), m_hair, hair, twist_rad=tw, width_scale=ws, thick_scale=0.86)
    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz = u * 0.66, -0.71 + abs(u) * 0.14
        pts = [(bx * 0.52, 1.28 - abs(u) * 0.08, -0.32, 1.60), (bx * 0.88, 0.90, bz - 0.06, 1.54), (bx * 0.94, 0.46, bz - 0.08, 1.10), (bx * 0.86, 0.08, bz + 0.02, 0.14)]
        add_ribbon(gb, f"{name}_Back_{i}", _hshift(pts), m_hair, hair, width_scale=1.36, thick_scale=0.86)

    out = os.path.join(OUT_DIR, "briggs_r6pro.glb")
    gb.save_glb(out)
    return out


# =============================================================================
# 6. STRICT R6-PRO GROUND-ZERO & ZERO-CUT VALIDATOR
# =============================================================================

def validate_r6pro_glb(path):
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
    assert not gltf.get("skins"), f"Unexpected SkinnedMesh in R6-Pro GLB: {path}!"

    names = {n["name"] for n in nodes}
    root_name = nodes[gltf["scenes"][0]["nodes"][0]]["name"]
    req = (
        "Pelvis", "LowerTorso", "UpperTorso", "TorsoSolid", "Neck", "Head", "HeadMesh", "Hair",
        "Shoulder_L", "Arm_L", "HandSocket_L",
        "Shoulder_R", "Arm_R", "HandSocket_R",
        "Hip_L", "Leg_L", "Ankle_L", "Sole_L",
        "Hip_R", "Leg_R", "Ankle_R", "Sole_R",
    )
    for r in req:
        assert f"{root_name}_{r}" in names, f"Missing required node {root_name}_{r} in {path}!"
    for forbidden in ("Elbow_L", "Knee_L", "LowerTorsoMesh", "UpperTorsoMesh", "ShCap_L"):
        assert f"{root_name}_{forbidden}" not in names, f"Forbidden cut node {root_name}_{forbidden} found in pure R6 {path}!"

    node_map = {n["name"]: n for n in nodes}
    def read_pos(acc_idx):
        a = accs[acc_idx]
        bv = bvs[a["bufferView"]]
        off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        pts = [struct.unpack_from("<3f", bin_data, off + i * 12) for i in range(a["count"])]
        for x, y, z in pts:
            assert not (math.isnan(x) or math.isnan(y) or math.isnan(z)), "NaN vertex!"
        return pts

    root_sy = nodes[0].get("scale", [1, 1, 1])[1]
    chain_y = sum(node_map[f"{root_name}_{k}"].get("translation", [0, 0, 0])[1] for k in ("Pelvis", "Hip_L", "Ankle_L", "Sole_L"))
    sole_pts = read_pos(meshes[node_map[f"{root_name}_Sole_L"]["mesh"]]["primitives"][0]["attributes"]["POSITION"])
    sole_min_y = (min(p[1] for p in sole_pts) + chain_y) * root_sy
    assert abs(sole_min_y) < 0.004, f"Sole not grounded at 0.0000 in {path}: got {sole_min_y:+.4f}"

    total_tris = sum(accs[m["primitives"][0]["indices"]]["count"] // 3 for m in meshes)
    print(f"  [PASS] {os.path.basename(path):18s} | pure R6 6-part + 3D gear | soleMinY={sole_min_y:+.4f} | tris={total_tris:,}")


def main():
    paths = [
        export_gary_r6pro(),
        export_mira_r6pro(),
        export_briggs_r6pro(),
    ]
    print("\n=== RUNNING STRICT R6-PRO PURE BLOCKY & GROUND-ZERO AUDIT ===")
    for p in paths:
        validate_r6pro_glb(p)
    print("[OK] All 3 CahBoo-grade R6-Pro layered-gear characters built cleanly!")


if __name__ == "__main__":
    main()
