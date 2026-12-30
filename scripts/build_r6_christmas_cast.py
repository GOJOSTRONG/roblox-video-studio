#!/usr/bin/env python3
"""
Pure-Python Purrfect Squad Recurring Cast — Holiday Home R6-Pro Builder (v15)
==============================================================================
Builds 4 crisp painted-cloth classic 6-part blocky R6 holiday characters using
our exact recurring Purrfect Squad silhouettes, iconic hair, and accessories
(ZERO SkinnedMesh, ZERO torso cuts, ZERO elbow/knee cuts, soleMinY == 0.0000):
  1. `gary_xmas_r6pro.glb`  - Young Gary (golden-blond anime hair + ahoge, crimson-and-cream
                              Nordic winter knit sweater, dark corduroy pants, cream wool slippers!)
  2. `mira_xmas_r6pro.glb`  - Mom Mira (iconic auburn hair + side ponytail, soft slate-plum winter
                              bathrobe with waist tie over cream lounge tee, cozy slippers!)
  3. `tom_xmas_r6pro.glb`   - Dad Tom (iconic salt-and-pepper chestnut-silver hair from tom_v10,
                              charcoal-navy winter cardigan over pale shirt, warm reading glasses,
                              dark lounge trousers & loafers!)
  4. `pearl_xmas_r6pro.glb` - Grandma Pearl (iconic plum-violet bob with warm silver streaks,
                              signature pearl necklace, forest-green holiday knitted apron over
                              warm cream turtleneck, cozy winter boots!)
"""

import io
import math
import os
import sys

from PIL import Image, ImageDraw

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)

from build_v4_characters_glb import (
    GLBBuilder, OUT_DIR, TEX_PART3,
    make_beveled_box, make_cylinder, make_torus, clamp,
)
from build_v10_seamless_characters_glb import (
    make_anime_hair_texture, add_ribbon, _hshift,
)
from build_r6_layered_cast import (
    build_base_r6pro_humanoid,
    make_box_contoured_hair_liner,
    make_painted_cloth_texture,
    make_stitched_leather_texture,
    validate_r6pro_glb,
)


def make_nordic_sweater_texture(base_rgb=(172, 34, 44), fold_rgb=(112, 18, 26), cream_rgb=(244, 238, 224), pine_rgb=(42, 92, 62), seed=501, size=512):
    """Hand-painted cozy winter knit sweater with Nordic snowflake diamond band & ribbed hem!"""
    im = Image.new("RGB", (size, size), base_rgb)
    px = im.load()
    for y in range(size):
        v = y / float(size - 1)
        ao = 0.84 + 0.16 * min(1.0, v / 0.12)
        if v > 0.88:
            ao *= 0.84
        for x in range(size):
            u = x / float(size - 1)
            # Soft knit cable ribs + gentle organic cloth folds
            fold = math.sin(u * math.tau * 4.0 + v * 2.0 + seed) * 0.40 + math.sin(u * math.tau * 9.0 - v * 1.6) * 0.25
            ft = clamp(0.5 - fold * 0.35, 0.0, 1.0)
            knit = 1.0 + math.sin(x * 1.15) * 0.045 + math.cos(y * 1.35 + (x % 6) * 0.4) * 0.030
            r = int(base_rgb[0] + (fold_rgb[0] - base_rgb[0]) * ft * 0.55)
            g = int(base_rgb[1] + (fold_rgb[1] - base_rgb[1]) * ft * 0.55)
            b = int(base_rgb[2] + (fold_rgb[2] - base_rgb[2]) * ft * 0.55)

            # Classic cream Nordic chest stripe & diamond snowflake motif (v ~ 0.22..0.38)
            if 0.20 < v < 0.225 or 0.365 < v < 0.39:
                r, g, b = cream_rgb
            elif 0.225 <= v <= 0.365:
                r, g, b = pine_rgb
                du = abs(((u * 12.0) % 1.0) - 0.5)
                dv = abs(((v - 0.225) / 0.14) - 0.5)
                if du + dv < 0.34 or (du < 0.08 and dv < 0.44) or (dv < 0.08 and du < 0.44):
                    r, g, b = cream_rgb
            # Ribbed cream cuff/hem trim near bottom
            elif 0.875 < v < 0.905:
                r, g, b = cream_rgb

            m = ao * knit
            px[x, y] = (
                int(clamp(r * m, 0, 255)),
                int(clamp(g * m, 0, 255)),
                int(clamp(b * m, 0, 255)),
            )
    buf = io.BytesIO()
    im.save(buf, format="PNG", optimize=True)
    return buf.getvalue()


def export_gary_xmas():
    """Young Gary (age 7 — scaled uniformly to 0.76x in Three.js so proportions stay crisp!):
    Iconic golden-blond anime hair + ahoge, cozy crimson Nordic knit sweater, corduroy pants, wool slippers!"""
    name = "Gary_Xmas"
    gb = GLBBuilder(name)

    sw_png   = make_nordic_sweater_texture((176, 36, 46), (110, 18, 28), (246, 240, 224), (38, 86, 58), seed=501)
    slv_png  = make_painted_cloth_texture((174, 36, 46), (114, 20, 28), (246, 240, 224), seed=502)
    pnt_png  = make_painted_cloth_texture((54, 58, 72), (32, 34, 46), seed=503)
    crm_png  = make_painted_cloth_texture((244, 238, 224), (210, 202, 184), seed=504)

    m_sw     = gb.add_material(f"{name}_NordicSweater", roughness=0.84, tex_idx=gb.add_image_texture(f"{name}_SwTex", sw_png))
    m_slv    = gb.add_material(f"{name}_SweaterSleeve", roughness=0.84, tex_idx=gb.add_image_texture(f"{name}_SlvTex", slv_png))
    m_pants  = gb.add_material(f"{name}_CorduroyPants", roughness=0.84, tex_idx=gb.add_image_texture(f"{name}_PntTex", pnt_png))
    m_cream  = gb.add_material(f"{name}_WoolCream", roughness=0.82, tex_idx=gb.add_image_texture(f"{name}_CrmTex", crm_png))

    m_slp_up   = gb.add_material(f"{name}_WoolSlipper", (238, 232, 218), roughness=0.86)
    m_slp_sole = gb.add_material(f"{name}_SlipperSole", (92, 68, 52), roughness=0.76)
    m_slp_trim = gb.add_material(f"{name}_SlipperTrim", (176, 38, 48), roughness=0.78)

    hair_png = make_anime_hair_texture((184, 134, 58), (242, 200, 114), (255, 238, 178), (212, 162, 78), seed=10)
    m_hair = gb.add_material(f"{name}_HairMain", roughness=0.38, tex_idx=gb.add_image_texture(f"{name}_HairTex", hair_png, clamp_edge=True))
    hair_u = make_anime_hair_texture((156, 110, 46), (214, 168, 86), (242, 204, 126), (184, 136, 62), seed=11)
    m_hair_u = gb.add_material(f"{name}_HairUnder", roughness=0.44, tex_idx=gb.add_image_texture(f"{name}_HairUTex", hair_u, clamp_edge=True))
    m_liner = gb.add_material(f"{name}_HairLiner", (164, 118, 50), roughness=0.68)

    rig = build_base_r6pro_humanoid(
        gb, name, (246, 204, 168), os.path.join(TEX_PART3, "gary_blind_serene.png"),
        torso_mat=m_sw, sleeve_mat=m_slv, pants_mat=m_pants,
        shoe_style="sneaker",
        shoe_mats={"upper": m_slp_up, "sole": m_slp_sole, "accent": m_slp_trim, "trim": m_slp_up},
        tall=1.00, shoulder_w=0.96,
    )
    ut, lt, head = rig["upper_torso"], rig["lower_torso"], rig["head"]
    sh_l, sh_r = rig["arms"]["L"]["shoulder"], rig["arms"]["R"]["shoulder"]

    # Cozy cream ribbed sweater collar + ribbed sleeve cuffs + sweater hem!
    gb.add_node(f"{name}_KnitCollar", parent=ut, mesh_idx=gb.add_mesh(f"{name}_KCol", make_torus(0.50, 0.11, 22, 12), m_cream), translation=(0.0, 1.03, 0.02))
    cuff_g = gb.add_mesh(f"{name}_CuffG", make_beveled_box(0.90, 0.18, 0.90, 0.045, 2), m_cream)
    gb.add_node(f"{name}_Cuff_L", parent=sh_l, mesh_idx=cuff_g, translation=(0.0, -1.24, 0.0))
    gb.add_node(f"{name}_Cuff_R", parent=sh_r, mesh_idx=cuff_g, translation=(0.0, -1.24, 0.0))
    gb.add_node(f"{name}_SweaterHem", parent=lt, mesh_idx=gb.add_mesh(f"{name}_HemG", make_beveled_box(2.00, 0.16, 1.08, 0.04, 2), m_cream), translation=(0.0, 0.10, 0.0))

    # Iconic golden-blond Gary layered anime hair + ahoge!
    hair = gb.add_node(f"{name}_Hair", parent=head)
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=gb.add_mesh(f"{name}_CapG", make_box_contoured_hair_liner(), m_liner), translation=(0.0, 0.64, -0.02))
    part = (-0.16, 1.46, 0.06)
    for lname, pts, mat, tw, ws in [
        ("RF1", [(*part, 1.65), (0.14, 1.48, 0.34, 1.78), (0.48, 1.32, 0.52, 1.50), (0.72, 0.96, 0.56, 0.85), (0.74, 0.64, 0.52, 0.14)], m_hair, -0.14, 1.45),
        ("RF2", [(*part, 1.72), (0.24, 1.47, 0.16, 1.88), (0.64, 1.28, 0.22, 1.65), (0.82, 0.92, 0.16, 0.95), (0.80, 0.52, 0.08, 0.14)], m_hair, -0.18, 1.55),
        ("RM1", [(*part, 1.70), (0.22, 1.46, -0.06, 1.92), (0.66, 1.24, -0.14, 1.72), (0.84, 0.84, -0.22, 1.05), (0.80, 0.42, -0.24, 0.14)], m_hair, -0.16, 1.58),
        ("RB1", [(*part, 1.68), (0.18, 1.44, -0.28, 1.90), (0.58, 1.18, -0.48, 1.70), (0.72, 0.72, -0.60, 1.10), (0.66, 0.28, -0.58, 0.16)], m_hair_u, -0.10, 1.55),
        ("BC1", [(*part, 1.70), (-0.02, 1.45, -0.34, 1.95), (0.12, 1.18, -0.68, 1.80), (0.18, 0.68, -0.78, 1.20), (0.16, 0.20, -0.72, 0.18)], m_hair, -0.04, 1.62),
        ("BC2", [(*part, 1.70), (-0.22, 1.44, -0.32, 1.95), (-0.24, 1.16, -0.68, 1.80), (-0.26, 0.66, -0.78, 1.20), (-0.22, 0.20, -0.72, 0.18)], m_hair, 0.04, 1.62),
        ("LB1", [(*part, 1.66), (-0.42, 1.40, -0.24, 1.85), (-0.66, 1.14, -0.46, 1.65), (-0.76, 0.68, -0.56, 1.05), (-0.70, 0.26, -0.54, 0.16)], m_hair_u, 0.12, 1.55),
        ("LM1", [(*part, 1.66), (-0.46, 1.40, -0.02, 1.86), (-0.74, 1.18, -0.10, 1.62), (-0.84, 0.80, -0.16, 0.96), (-0.78, 0.40, -0.18, 0.14)], m_hair, 0.16, 1.55),
        ("LF1", [(*part, 1.62), (-0.44, 1.41, 0.22, 1.78), (-0.68, 1.22, 0.36, 1.52), (-0.78, 0.86, 0.38, 0.88), (-0.74, 0.50, 0.34, 0.14)], m_hair, 0.16, 1.45),
        ("BangC", [(-0.10, 1.46, 0.18, 1.48), (0.04, 1.32, 0.60, 1.36), (0.06, 1.02, 0.74, 0.90), (0.04, 0.78, 0.72, 0.12)], m_hair, -0.04, 1.28),
        ("BangR", [(0.02, 1.46, 0.18, 1.44), (0.30, 1.30, 0.60, 1.32), (0.40, 0.98, 0.73, 0.88), (0.42, 0.74, 0.71, 0.12)], m_hair, -0.12, 1.26),
        ("BangL", [(-0.20, 1.45, 0.18, 1.42), (-0.46, 1.28, 0.58, 1.30), (-0.54, 0.96, 0.72, 0.86), (-0.52, 0.72, 0.70, 0.12)], m_hair, 0.14, 1.24),
    ]:
        add_ribbon(gb, f"{name}_{lname}", _hshift(pts), mat, hair, twist_rad=tw, width_scale=ws, thick_scale=0.86)
    ahoge = gb.add_node(f"{name}_AhogePivot", parent=hair, translation=(-0.10, 1.42, 0.08))
    add_ribbon(gb, f"{name}_Ahoge", [(0.0, 0.0, 0.0, 0.65), (0.06, 0.24, 0.04, 0.52), (0.24, 0.34, 0.10, 0.28), (0.36, 0.24, 0.12, 0.06)], m_hair, ahoge, width_scale=0.95, thick_scale=0.82)

    out = os.path.join(OUT_DIR, "gary_xmas_r6pro.glb")
    gb.save_glb(out)
    return out


def export_mira_xmas():
    """Mom Mira: iconic auburn hair + soft side ponytail, cozy slate-plum winter bathrobe over cream lounge tee, soft slippers!"""
    name = "Mira_Xmas"
    gb = GLBBuilder(name)

    robe_png = make_painted_cloth_texture((96, 62, 86), (56, 34, 52), (226, 212, 204), seed=511)
    tee_png  = make_painted_cloth_texture((244, 238, 228), (214, 206, 194), seed=512)
    pnt_png  = make_painted_cloth_texture((56, 52, 68), (32, 28, 42), seed=513)

    m_robe   = gb.add_material(f"{name}_PlumRobe", roughness=0.84, tex_idx=gb.add_image_texture(f"{name}_RobeTex", robe_png))
    m_tee    = gb.add_material(f"{name}_CreamTee", roughness=0.78, tex_idx=gb.add_image_texture(f"{name}_TeeTex", tee_png))
    m_pants  = gb.add_material(f"{name}_LoungePants", roughness=0.84, tex_idx=gb.add_image_texture(f"{name}_PntTex", pnt_png))
    m_sash   = gb.add_material(f"{name}_RobeTie", (128, 86, 114), roughness=0.80)
    m_slp_up = gb.add_material(f"{name}_SlipperPlum", (118, 78, 102), roughness=0.82)
    m_slp_so = gb.add_material(f"{name}_SlipperSole", (52, 42, 48), roughness=0.74)
    m_cream  = gb.add_material(f"{name}_FleeceTrim", (242, 236, 228), roughness=0.86)
    m_tie    = gb.add_material(f"{name}_HairBand", (214, 152, 92), roughness=0.42)

    hair_png = make_anime_hair_texture((112, 46, 26), (176, 78, 42), (236, 144, 88), (132, 54, 28), seed=55)
    m_hair = gb.add_material(f"{name}_HairMain", roughness=0.36, tex_idx=gb.add_image_texture(f"{name}_HairTex", hair_png, clamp_edge=True))
    hair_u = make_anime_hair_texture((86, 34, 18), (144, 60, 32), (198, 108, 62), (104, 42, 22), seed=56)
    m_hair_u = gb.add_material(f"{name}_HairUnder", roughness=0.44, tex_idx=gb.add_image_texture(f"{name}_HairUTex", hair_u, clamp_edge=True))
    m_liner = gb.add_material(f"{name}_HairLiner", (98, 40, 22), roughness=0.66)

    rig = build_base_r6pro_humanoid(
        gb, name, (248, 212, 184), os.path.join(TEX_PART3, "gary_blind_serene.png"),
        torso_mat=m_robe, sleeve_mat=m_robe, pants_mat=m_pants,
        shoe_style="sneaker",
        shoe_mats={"upper": m_slp_up, "sole": m_slp_so, "accent": m_cream, "trim": m_cream},
        tall=1.00, shoulder_w=0.94,
    )
    ut, lt, head = rig["upper_torso"], rig["lower_torso"], rig["head"]
    sh_l, sh_r = rig["arms"]["L"]["shoulder"], rig["arms"]["R"]["shoulder"]

    # Cozy open bathrobe cream fleece lapels + soft waist tie belt + fleece cuffs!
    gb.add_node(f"{name}_InnerTee", parent=ut, mesh_idx=gb.add_mesh(f"{name}_ITee", make_beveled_box(0.64, 1.76, 0.08, 0.025, 2), m_tee), translation=(0.0, 0.16, 0.505))
    lap = gb.add_mesh(f"{name}_RobeLapel", make_beveled_box(0.22, 1.82, 0.12, 0.04, 2), m_cream)
    gb.add_node(f"{name}_LapL", parent=ut, mesh_idx=lap, translation=(-0.40, 0.14, 0.53))
    gb.add_node(f"{name}_LapR", parent=ut, mesh_idx=lap, translation=( 0.40, 0.14, 0.53))
    gb.add_node(f"{name}_RobeBelt", parent=lt, mesh_idx=gb.add_mesh(f"{name}_RBlt", make_beveled_box(2.00, 0.22, 1.14, 0.05, 2), m_sash), translation=(0.0, 0.30, 0.0))
    gb.add_node(f"{name}_RobeKnot", parent=lt, mesh_idx=gb.add_mesh(f"{name}_RKnt", make_beveled_box(0.30, 0.24, 0.16, 0.05, 2), m_sash), translation=(0.14, 0.30, 0.58))
    cuff_g = gb.add_mesh(f"{name}_FleeceCuff", make_beveled_box(0.90, 0.22, 0.90, 0.05, 2), m_cream)
    gb.add_node(f"{name}_Cuff_L", parent=sh_l, mesh_idx=cuff_g, translation=(0.0, -1.20, 0.0))
    gb.add_node(f"{name}_Cuff_R", parent=sh_r, mesh_idx=cuff_g, translation=(0.0, -1.20, 0.0))

    # Iconic Mira auburn layered bob + animated side ponytail (no steampunk goggles at home!)
    hair = gb.add_node(f"{name}_Hair", parent=head)
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=gb.add_mesh(f"{name}_CapG", make_box_contoured_hair_liner(), m_liner), translation=(0.0, 0.64, -0.02))
    for lname, pts, mat, tw, ws in [
        ("Top_L1", [(0.0, 1.48, 0.14, 1.72), (-0.42, 1.38, 0.24, 1.78), (-0.72, 1.10, 0.24, 1.54), (-0.78, 0.64, 0.20, 1.12), (-0.72, 0.24, 0.18, 0.18)], m_hair, 0.16, 1.55),
        ("Top_R1", [(0.0, 1.48, 0.14, 1.72), ( 0.42, 1.38, 0.24, 1.78), ( 0.72, 1.10, 0.24, 1.54), ( 0.78, 0.64, 0.20, 1.12), ( 0.72, 0.24, 0.18, 0.18)], m_hair, -0.16, 1.55),
        ("Top_L2", [(-0.18, 1.44, -0.12, 1.76), (-0.64, 1.16, -0.14, 1.66), (-0.80, 0.68, -0.22, 1.18), (-0.72, 0.20, -0.18, 0.18)], m_hair_u, 0.16, 1.55),
        ("Top_R2", [( 0.18, 1.44, -0.12, 1.76), ( 0.64, 1.16, -0.14, 1.66), ( 0.80, 0.68, -0.22, 1.18), ( 0.72, 0.20, -0.18, 0.18)], m_hair_u, -0.16, 1.55),
        ("Bang_L2", [(-0.22, 1.44, 0.20, 1.40), (-0.54, 1.22, 0.56, 1.32), (-0.66, 0.88, 0.68, 0.88), (-0.62, 0.48, 0.64, 0.12)], m_hair, 0.16, 1.24),
        ("Bang_L1", [(-0.12, 1.46, 0.18, 1.38), (-0.30, 1.26, 0.62, 1.28), (-0.34, 0.98, 0.74, 0.84), (-0.28, 0.74, 0.72, 0.10)], m_hair, 0.08, 1.20),
        ("Bang_C",  [( 0.02, 1.46, 0.18, 1.40), ( 0.06, 1.27, 0.64, 1.32), ( 0.10, 1.00, 0.75, 0.86), ( 0.16, 0.76, 0.73, 0.10)], m_hair, -0.04, 1.24),
        ("Bang_R1", [( 0.18, 1.45, 0.20, 1.38), ( 0.42, 1.24, 0.60, 1.30), ( 0.50, 0.96, 0.72, 0.84), ( 0.52, 0.68, 0.69, 0.11)], m_hair, -0.14, 1.22),
        ("Bang_R2", [( 0.28, 1.42, 0.22, 1.34), ( 0.58, 1.20, 0.52, 1.26), ( 0.68, 0.86, 0.65, 0.84), ( 0.64, 0.46, 0.62, 0.12)], m_hair_u, -0.18, 1.20),
    ]:
        add_ribbon(gb, f"{name}_{lname}", _hshift(pts), mat, hair, twist_rad=tw, width_scale=ws, thick_scale=0.86)
    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz = u * 0.66, -0.71 + abs(u) * 0.14
        pts = [(bx * 0.52, 1.28 - abs(u) * 0.08, -0.30, 1.62), (bx * 0.90, 0.88, bz - 0.06, 1.56), (bx * 0.94, 0.40, bz - 0.08, 1.18), (bx * 0.84, 0.02, bz + 0.02, 0.18)]
        add_ribbon(gb, f"{name}_Back_{i}", _hshift(pts), m_hair if i % 2 == 0 else m_hair_u, hair, width_scale=1.38, thick_scale=0.86)
    pony_piv = gb.add_node(f"{name}_AhogePivot", parent=hair, translation=(0.66, 1.12, -0.38))
    gb.add_node(f"{name}_HairTie", parent=pony_piv, mesh_idx=gb.add_mesh(f"{name}_TieG", make_torus(0.16, 0.055, 16, 8), m_tie), rotation_euler=(0.0, 0.5, 0.7))
    add_ribbon(gb, f"{name}_PonyMain", [(0.0, 0.0, 0.0, 1.20), (0.34, -0.12, -0.14, 1.38), (0.50, -0.58, -0.22, 1.12), (0.42, -1.04, -0.18, 0.16)], m_hair, pony_piv, width_scale=1.42, thick_scale=1.10)
    add_ribbon(gb, f"{name}_PonySub",  [(0.0, 0.0, 0.0, 0.95), (0.28, -0.18, -0.26, 1.12), (0.36, -0.64, -0.34, 0.88), (0.26, -0.96, -0.28, 0.14)], m_hair_u, pony_piv, width_scale=1.18, thick_scale=0.95)

    out = os.path.join(OUT_DIR, "mira_xmas_r6pro.glb")
    gb.save_glb(out)
    return out


def export_tom_xmas():
    """Dad Tom: iconic salt-and-pepper chestnut-silver anime hair from tom_v10, warm charcoal-navy winter cardigan over pale shirt, glasses, loafers!"""
    name = "Tom_Xmas"
    gb = GLBBuilder(name)

    card_png = make_painted_cloth_texture((44, 54, 76), (24, 30, 46), (176, 184, 202), seed=521)
    shrt_png = make_painted_cloth_texture((234, 230, 222), (202, 198, 188), seed=522)
    pnt_png  = make_painted_cloth_texture((54, 48, 44), (30, 26, 24), seed=523)
    lth_png  = make_stitched_leather_texture((74, 48, 32), (42, 26, 16), (192, 158, 108), seed=524)

    m_card   = gb.add_material(f"{name}_NavyCardigan", roughness=0.80, tex_idx=gb.add_image_texture(f"{name}_CrdTex", card_png))
    m_shirt  = gb.add_material(f"{name}_PaleShirt", roughness=0.72, tex_idx=gb.add_image_texture(f"{name}_ShrtTex", shrt_png))
    m_pants  = gb.add_material(f"{name}_Trousers", roughness=0.80, tex_idx=gb.add_image_texture(f"{name}_PntTex", pnt_png))
    m_belt   = gb.add_material(f"{name}_Belt", roughness=0.58, tex_idx=gb.add_image_texture(f"{name}_BltTex", lth_png))
    m_btn    = gb.add_material(f"{name}_WoodBtn", (134, 92, 56), roughness=0.54)
    m_spec   = gb.add_material(f"{name}_GlassesRim", (118, 86, 54), roughness=0.28, metallic=0.65)
    m_boot   = gb.add_material(f"{name}_LoaferLeather", (68, 44, 30), roughness=0.44)
    m_sole   = gb.add_material(f"{name}_LoaferSole", (30, 22, 18), roughness=0.68)
    m_brass  = gb.add_material(f"{name}_Brass", (218, 178, 76), roughness=0.28, metallic=0.84)

    # Signature Tom salt-and-pepper chestnut-silver hair!
    hair_png = make_anime_hair_texture((48, 36, 30), (82, 66, 56), (148, 134, 126), (62, 48, 40), silver_streaks=True, seed=40)
    m_hair = gb.add_material(f"{name}_HairMain", roughness=0.44, tex_idx=gb.add_image_texture(f"{name}_HairTex", hair_png, clamp_edge=True))
    m_liner = gb.add_material(f"{name}_HairLiner", (52, 40, 34), roughness=0.66)

    rig = build_base_r6pro_humanoid(
        gb, name, (238, 194, 158), os.path.join(TEX_PART3, "tom_proud.png"),
        torso_mat=m_card, sleeve_mat=m_card, pants_mat=m_pants,
        shoe_style="work_boot",
        shoe_mats={"upper": m_boot, "sole": m_sole, "accent": m_belt, "trim": m_brass},
        tall=1.03, shoulder_w=1.02,
    )
    ut, lt, head = rig["upper_torso"], rig["lower_torso"], rig["head"]
    sh_l, sh_r = rig["arms"]["L"]["shoulder"], rig["arms"]["R"]["shoulder"]

    # Cardigan V-shirt front, folded collar, 3 wooden cardigan buttons, leather belt & cuffs!
    gb.add_node(f"{name}_ShirtV", parent=ut, mesh_idx=gb.add_mesh(f"{name}_SV", make_beveled_box(0.56, 0.96, 0.08, 0.025, 2), m_shirt), translation=(0.0, 0.56, 0.505))
    col_g = gb.add_mesh(f"{name}_ColW", make_beveled_box(0.42, 0.22, 0.14, 0.03, 2), m_shirt)
    gb.add_node(f"{name}_ColL", parent=ut, mesh_idx=col_g, translation=(-0.28, 0.96, 0.50), rotation_euler=(0.0, 0.0, -0.22))
    gb.add_node(f"{name}_ColR", parent=ut, mesh_idx=col_g, translation=( 0.28, 0.96, 0.50), rotation_euler=(0.0, 0.0,  0.22))
    btn_g = gb.add_mesh(f"{name}_BtnG", make_cylinder(0.068, 0.068, 0.055, 14, 0.015), m_btn)
    for by in (0.12, -0.24, -0.58):
        gb.add_node(f"{name}_Btn_{by:.2f}", parent=ut, mesh_idx=btn_g, translation=(0.0, by, 0.54), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    gb.add_node(f"{name}_Belt", parent=lt, mesh_idx=gb.add_mesh(f"{name}_BG", make_beveled_box(2.10, 0.18, 1.12, 0.04, 2), m_belt), translation=(0.0, 0.18, 0.0))
    gb.add_node(f"{name}_Buckle", parent=lt, mesh_idx=gb.add_mesh(f"{name}_Bkl", make_beveled_box(0.28, 0.22, 0.10, 0.025, 2), m_brass), translation=(0.0, 0.18, 0.55))
    cuff_g = gb.add_mesh(f"{name}_CuffG", make_beveled_box(0.89, 0.16, 0.89, 0.04, 2), m_shirt)
    gb.add_node(f"{name}_Cuff_L", parent=sh_l, mesh_idx=cuff_g, translation=(0.0, -1.24, 0.0))
    gb.add_node(f"{name}_Cuff_R", parent=sh_r, mesh_idx=cuff_g, translation=(0.0, -1.24, 0.0))

    # Warm reading glasses catching laptop light (cleanly framing Tom's eyes!)
    rim_g = gb.add_mesh(f"{name}_SpecRim", make_torus(0.20, 0.024, 20, 10), m_spec)
    gb.add_node(f"{name}_SpecL", parent=head, mesh_idx=rim_g, translation=(-0.27, 0.66, 0.68), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    gb.add_node(f"{name}_SpecR", parent=head, mesh_idx=rim_g, translation=( 0.27, 0.66, 0.68), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    gb.add_node(f"{name}_SpecBridge", parent=head, mesh_idx=gb.add_mesh(f"{name}_Brdg", make_beveled_box(0.18, 0.04, 0.04, 0.01, 1), m_spec), translation=(0.0, 0.67, 0.68))

    # Iconic Tom hair canopy + box-contoured skull liner!
    hair = gb.add_node(f"{name}_Hair", parent=head)
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=gb.add_mesh(f"{name}_CapG", make_box_contoured_hair_liner(), m_liner), translation=(0.0, 0.64, -0.02))
    for lname, pts, tw, ws in [
        ("Crown_FL", [(-0.08, 1.44, 0.16, 1.72), (-0.46, 1.34, 0.36, 1.72), (-0.74, 1.06, 0.38, 1.42), (-0.76, 0.62, 0.34, 0.86), (-0.70, 0.30, 0.30, 0.14)], 0.18, 1.55),
        ("Crown_FR", [( 0.08, 1.44, 0.16, 1.72), ( 0.46, 1.34, 0.36, 1.72), ( 0.74, 1.06, 0.38, 1.42), ( 0.76, 0.62, 0.34, 0.86), ( 0.70, 0.30, 0.30, 0.14)], -0.18, 1.55),
        ("Crown_L",  [(-0.08, 1.44, -0.06, 1.78), (-0.48, 1.36, -0.04, 1.82), (-0.78, 1.08, -0.08, 1.58), (-0.80, 0.66, -0.12, 0.96), (-0.72, 0.28, -0.12, 0.16)], 0.14, 1.62),
        ("Crown_R",  [( 0.08, 1.44, -0.06, 1.78), ( 0.48, 1.36, -0.04, 1.82), ( 0.78, 1.08, -0.08, 1.58), ( 0.80, 0.66, -0.12, 0.96), ( 0.72, 0.28, -0.12, 0.16)], -0.14, 1.62),
        ("Bang_L2",  [(-0.26, 1.42, 0.20, 1.42), (-0.58, 1.20, 0.50, 1.34), (-0.68, 0.88, 0.62, 0.88), (-0.64, 0.56, 0.62, 0.12)], 0.18, 1.28),
        ("Bang_L1",  [(-0.18, 1.44, 0.18, 1.44), (-0.40, 1.24, 0.58, 1.36), (-0.46, 0.96, 0.72, 0.88), (-0.38, 0.76, 0.71, 0.12)], 0.12, 1.32),
        ("Bang_C",   [( 0.00, 1.44, 0.18, 1.40), ( 0.04, 1.25, 0.61, 1.32), ( 0.06, 0.98, 0.73, 0.84), ( 0.02, 0.78, 0.72, 0.10)], 0.0, 1.26),
        ("Bang_R1",  [( 0.18, 1.44, 0.18, 1.44), ( 0.40, 1.24, 0.58, 1.36), ( 0.46, 0.96, 0.72, 0.88), ( 0.38, 0.76, 0.71, 0.12)], -0.12, 1.32),
        ("Bang_R2",  [( 0.26, 1.42, 0.20, 1.42), ( 0.58, 1.20, 0.50, 1.34), ( 0.68, 0.88, 0.62, 0.88), ( 0.64, 0.56, 0.62, 0.12)], -0.18, 1.28),
    ]:
        add_ribbon(gb, f"{name}_{lname}", _hshift(pts), m_hair, hair, twist_rad=tw, width_scale=ws, thick_scale=0.88)
    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz = u * 0.66, -0.71 + abs(u) * 0.14
        pts = [(bx * 0.52, 1.28 - abs(u) * 0.08, -0.32, 1.60), (bx * 0.88, 0.90, bz - 0.06, 1.54), (bx * 0.94, 0.46, bz - 0.08, 1.10), (bx * 0.86, 0.08, bz + 0.02, 0.14)]
        add_ribbon(gb, f"{name}_Back_{i}", _hshift(pts), m_hair, hair, width_scale=1.36, thick_scale=0.86)

    out = os.path.join(OUT_DIR, "tom_xmas_r6pro.glb")
    gb.save_glb(out)
    return out


def export_pearl_xmas():
    """Grandma Pearl: iconic plum-violet bob with warm silver streaks, signature pearl necklace, forest-green holiday baking apron over warm cream turtleneck!"""
    name = "Pearl_Xmas"
    gb = GLBBuilder(name)

    crm_png  = make_painted_cloth_texture((242, 232, 214), (206, 192, 170), seed=531)
    apr_png  = make_painted_cloth_texture((44, 102, 72), (24, 64, 44), (238, 196, 86), seed=532, embroidered=True)
    skrt_png = make_painted_cloth_texture((54, 44, 62), (32, 24, 38), seed=533)

    m_cream  = gb.add_material(f"{name}_CreamKnit", roughness=0.80, tex_idx=gb.add_image_texture(f"{name}_CrmTex", crm_png))
    m_apron  = gb.add_material(f"{name}_HolidayApron", roughness=0.76, tex_idx=gb.add_image_texture(f"{name}_AprTex", apr_png))
    m_skirt  = gb.add_material(f"{name}_WarmSkirt", roughness=0.80, tex_idx=gb.add_image_texture(f"{name}_SktTex", skrt_png))
    m_pearl  = gb.add_material(f"{name}_Pearl", (248, 246, 252), roughness=0.20, metallic=0.28)
    m_gold   = gb.add_material(f"{name}_Gold", (238, 194, 78), roughness=0.24, metallic=0.86)
    m_boot   = gb.add_material(f"{name}_VelvetBoot", (52, 30, 62), roughness=0.46)
    m_sole   = gb.add_material(f"{name}_BootSole", (28, 20, 32), roughness=0.62)

    hair_png = make_anime_hair_texture((46, 28, 54), (86, 62, 98), (186, 172, 196), (64, 44, 76), silver_streaks=True, seed=30)
    m_hair = gb.add_material(f"{name}_HairMain", roughness=0.40, tex_idx=gb.add_image_texture(f"{name}_HairTex", hair_png, clamp_edge=True))
    m_liner = gb.add_material(f"{name}_HairLiner", (50, 32, 58), roughness=0.64)

    rig = build_base_r6pro_humanoid(
        gb, name, (245, 212, 188), os.path.join(TEX_PART3, "gary_blind_serene.png"),
        torso_mat=m_cream, sleeve_mat=m_cream, pants_mat=m_skirt,
        shoe_style="velvet_heel",
        shoe_mats={"upper": m_boot, "sole": m_sole, "accent": m_gold, "trim": m_pearl},
        tall=0.96, shoulder_w=0.94,
    )
    ut, lt, head = rig["upper_torso"], rig["lower_torso"], rig["head"]

    # Signature Pearl Necklace + cozy forest-green holiday baking apron bib & waist sash!
    gb.add_node(f"{name}_Necklace", parent=ut, mesh_idx=gb.add_mesh(f"{name}_Nkl", make_torus(0.54, 0.08, 24, 12), m_pearl), translation=(0.0, 1.02, 0.04))
    gb.add_node(f"{name}_ApronBib", parent=ut, mesh_idx=gb.add_mesh(f"{name}_ABib", make_beveled_box(1.24, 1.38, 0.10, 0.04, 2), m_apron), translation=(0.0, 0.12, 0.51))
    gb.add_node(f"{name}_ApronSash", parent=lt, mesh_idx=gb.add_mesh(f"{name}_ASash", make_beveled_box(1.98, 0.22, 1.12, 0.045, 2), m_apron), translation=(0.0, 0.26, 0.0))
    # Warm gold spectacles
    rim_g = gb.add_mesh(f"{name}_SpecRim", make_torus(0.19, 0.022, 20, 10), m_gold)
    gb.add_node(f"{name}_SpecL", parent=head, mesh_idx=rim_g, translation=(-0.27, 0.66, 0.68), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    gb.add_node(f"{name}_SpecR", parent=head, mesh_idx=rim_g, translation=( 0.27, 0.66, 0.68), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    gb.add_node(f"{name}_SpecBridge", parent=head, mesh_idx=gb.add_mesh(f"{name}_Brdg", make_beveled_box(0.18, 0.04, 0.04, 0.01, 1), m_gold), translation=(0.0, 0.67, 0.68))

    # Iconic Pearl plum-silver bob hair!
    hair = gb.add_node(f"{name}_Hair", parent=head)
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=gb.add_mesh(f"{name}_CapG", make_box_contoured_hair_liner(), m_liner), translation=(0.0, 0.64, -0.02))
    for lname, pts, tw, ws in [
        ("Bob_TopL", [(0.0, 1.46, 0.14, 1.72), (-0.42, 1.38, 0.22, 1.78), (-0.72, 1.12, 0.22, 1.56), (-0.78, 0.64, 0.16, 1.14), (-0.70, 0.18, 0.16, 0.20)], 0.16, 1.58),
        ("Bob_TopR", [(0.0, 1.46, 0.14, 1.72), ( 0.42, 1.38, 0.22, 1.78), ( 0.72, 1.12, 0.22, 1.56), ( 0.78, 0.64, 0.16, 1.14), ( 0.70, 0.18, 0.16, 0.20)], -0.16, 1.58),
        ("Bob_L1",   [(0.0, 1.44, 0.16, 1.62), (-0.42, 1.24, 0.56, 1.50), (-0.68, 0.86, 0.58, 1.16), (-0.74, 0.36, 0.44, 0.22)], 0.14, 1.44),
        ("Bob_R1",   [(0.0, 1.44, 0.16, 1.62), ( 0.42, 1.24, 0.56, 1.50), ( 0.68, 0.86, 0.58, 1.16), ( 0.74, 0.36, 0.44, 0.22)], -0.14, 1.44),
        ("Bob_SideL", [(-0.24, 1.40, -0.14, 1.68), (-0.68, 1.12, -0.14, 1.58), (-0.78, 0.64, -0.20, 1.22), (-0.70, 0.18, -0.16, 0.22)], 0.16, 1.52),
        ("Bob_SideR", [( 0.24, 1.40, -0.14, 1.68), ( 0.68, 1.12, -0.14, 1.58), ( 0.78, 0.64, -0.20, 1.22), ( 0.70, 0.18, -0.16, 0.22)], -0.16, 1.52),
    ]:
        add_ribbon(gb, f"{name}_{lname}", _hshift(pts), m_hair, hair, twist_rad=tw, width_scale=ws, thick_scale=0.88)
    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz = u * 0.66, -0.71 + abs(u) * 0.14
        pts = [(bx * 0.52, 1.28 - abs(u) * 0.08, -0.30, 1.62), (bx * 0.90, 0.88, bz - 0.06, 1.58), (bx * 0.94, 0.40, bz - 0.08, 1.22), (bx * 0.84, 0.02, bz + 0.02, 0.20)]
        add_ribbon(gb, f"{name}_Back_{i}", _hshift(pts), m_hair, hair, width_scale=1.38, thick_scale=0.86)

    out = os.path.join(OUT_DIR, "pearl_xmas_r6pro.glb")
    gb.save_glb(out)
    return out


def main():
    paths = [
        export_gary_xmas(),
        export_mira_xmas(),
        export_tom_xmas(),
        export_pearl_xmas(),
    ]
    print("\n=== RUNNING STRICT HOLIDAY R6-PRO PURE BLOCKY & GROUND-ZERO AUDIT ===")
    for p in paths:
        validate_r6pro_glb(p)
    print("[OK] All 4 Purrfect Squad Holiday R6-Pro characters (Gary, Mira, Tom, Grandma Pearl) ready!")


if __name__ == "__main__":
    main()
