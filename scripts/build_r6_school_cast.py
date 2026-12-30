#!/usr/bin/env python3
"""
Pure-Python CahBoo-Grade School-Uniform R6-Pro Cast Builder (`v14`)
===================================================================
Builds 4 crisp painted-cloth classic 6-part blocky R6 school characters
for `projects/always-answer-c` (ZERO magic gear, ZERO SkinnedMesh, ZERO joint cuts!):
  1. `gary_school_r6pro.glb`   - You (white collared shirt, navy sweater-vest, red tie, sneakers)
  2. `mermer_school_r6pro.glb` - Best friend Mermer (open teal-navy blazer, striped orange tie, sneakers, spiky chestnut hair!)
  3. `briggs_school_r6pro.glb` - Honor-roll rival Briggs (buttoned burgundy prefect blazer, gold crest, glasses, loafers!)
  4. `clara_school_r6pro.glb`  - Kind teacher Ms. Clara (warm sage cardigan, cream blouse, boots, auburn bun/ponytail!)

Every character guarantees `soleMinY == 0.0000`, `BLOCKY_SEAMLESS_OK`, and box-contoured hair liner!
"""

import math
import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, SCRIPT_DIR)

from build_v4_characters_glb import (
    GLBBuilder, OUT_DIR, TEX_PART3,
    make_beveled_box, make_cylinder, make_torus,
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


def _add_collar_and_tie(gb, name, ut, m_white, m_tie, tie_skew=0.0):
    # Crisp folded white shirt collar + 3D knotted school tie!
    col_g = gb.add_mesh(f"{name}_CollarWingG", make_beveled_box(0.42, 0.22, 0.14, 0.03, 2), m_white)
    gb.add_node(f"{name}_Collar_L", parent=ut, mesh_idx=col_g, translation=(-0.28, 0.96, 0.50), rotation_euler=(0.0, 0.0, -0.22))
    gb.add_node(f"{name}_Collar_R", parent=ut, mesh_idx=col_g, translation=( 0.28, 0.96, 0.50), rotation_euler=(0.0, 0.0,  0.22))
    gb.add_node(f"{name}_TieKnot", parent=ut, mesh_idx=gb.add_mesh(f"{name}_TieKnotG", make_beveled_box(0.22, 0.20, 0.12, 0.03, 2), m_tie), translation=(0.0, 0.88, 0.54))
    gb.add_node(f"{name}_TieBlade", parent=ut, mesh_idx=gb.add_mesh(f"{name}_TieBladeG", make_beveled_box(0.20, 1.12, 0.08, 0.025, 2), m_tie), translation=(tie_skew * 0.4, 0.28, 0.54), rotation_euler=(0.0, 0.0, tie_skew))


def export_gary_school():
    name = "Gary_School"
    gb = GLBBuilder(name)

    vest_png = make_painted_cloth_texture((34, 52, 92), (18, 28, 56), (228, 224, 212), seed=101)
    shrt_png = make_painted_cloth_texture((244, 242, 236), (212, 206, 196), seed=102)
    pnt_png  = make_painted_cloth_texture((42, 48, 62), (22, 26, 36), seed=103)
    tie_png  = make_painted_cloth_texture((202, 38, 48), (132, 18, 28), (242, 198, 72), seed=104)
    lth_png  = make_stitched_leather_texture((66, 42, 28), (36, 20, 12), (192, 160, 108), seed=105)

    m_vest   = gb.add_material(f"{name}_NavyVest", roughness=0.76, tex_idx=gb.add_image_texture(f"{name}_VestTex", vest_png))
    m_shirt  = gb.add_material(f"{name}_WhiteShirt", roughness=0.66, tex_idx=gb.add_image_texture(f"{name}_ShrtTex", shrt_png))
    m_pants  = gb.add_material(f"{name}_SchoolPants", roughness=0.80, tex_idx=gb.add_image_texture(f"{name}_PntTex", pnt_png))
    m_tie    = gb.add_material(f"{name}_RedTie", roughness=0.62, tex_idx=gb.add_image_texture(f"{name}_TieTex", tie_png))
    m_belt   = gb.add_material(f"{name}_Belt", roughness=0.58, tex_idx=gb.add_image_texture(f"{name}_BltTex", lth_png))
    m_gold   = gb.add_material(f"{name}_Brass", (236, 190, 66), roughness=0.28, metallic=0.84)

    m_snk_up   = gb.add_material(f"{name}_SnkWhite", (246, 247, 252), roughness=0.40)
    m_snk_sole = gb.add_material(f"{name}_SnkNavy", (36, 54, 96), roughness=0.54)
    m_snk_lace = gb.add_material(f"{name}_SnkTrim", (212, 46, 56), roughness=0.50)

    hair_png = make_anime_hair_texture((184, 134, 58), (242, 200, 114), (255, 238, 178), (212, 162, 78), seed=10)
    m_hair = gb.add_material(f"{name}_HairMain", roughness=0.38, tex_idx=gb.add_image_texture(f"{name}_HairTex", hair_png, clamp_edge=True))
    hair_u = make_anime_hair_texture((156, 110, 46), (214, 168, 86), (242, 204, 126), (184, 136, 62), seed=11)
    m_hair_u = gb.add_material(f"{name}_HairUnder", roughness=0.44, tex_idx=gb.add_image_texture(f"{name}_HairUTex", hair_u, clamp_edge=True))
    m_liner = gb.add_material(f"{name}_HairLiner", (164, 118, 50), roughness=0.68)

    rig = build_base_r6pro_humanoid(
        gb, name, (246, 204, 168), os.path.join(TEX_PART3, "gary_blind_serene.png"),
        torso_mat=m_vest, sleeve_mat=m_shirt, pants_mat=m_pants,
        shoe_style="sneaker",
        shoe_mats={"upper": m_snk_up, "sole": m_snk_sole, "accent": m_snk_lace, "trim": m_snk_up},
        tall=1.00, shoulder_w=1.00,
    )
    ut, lt, head = rig["upper_torso"], rig["lower_torso"], rig["head"]
    sh_l, sh_r = rig["arms"]["L"]["shoulder"], rig["arms"]["R"]["shoulder"]

    # Crisp white shirt V-front & school tie + waist belt + rolled shirt cuffs!
    gb.add_node(f"{name}_ShirtV", parent=ut, mesh_idx=gb.add_mesh(f"{name}_SV", make_beveled_box(0.54, 0.86, 0.08, 0.02, 2), m_shirt), translation=(0.0, 0.62, 0.505))
    _add_collar_and_tie(gb, name, ut, m_shirt, m_tie, tie_skew=0.0)
    gb.add_node(f"{name}_SchoolCrest", parent=ut, mesh_idx=gb.add_mesh(f"{name}_Cr", make_beveled_box(0.24, 0.28, 0.06, 0.02, 2), m_gold), translation=(-0.56, 0.44, 0.525))
    gb.add_node(f"{name}_Belt", parent=lt, mesh_idx=gb.add_mesh(f"{name}_BG", make_beveled_box(2.08, 0.18, 1.10, 0.04, 2), m_belt), translation=(0.0, 0.16, 0.0))
    gb.add_node(f"{name}_Buckle", parent=lt, mesh_idx=gb.add_mesh(f"{name}_Bkl", make_beveled_box(0.30, 0.22, 0.10, 0.025, 2), m_gold), translation=(0.0, 0.16, 0.54))
    cuff_g = gb.add_mesh(f"{name}_CuffG", make_beveled_box(0.89, 0.16, 0.89, 0.04, 2), m_shirt)
    gb.add_node(f"{name}_Cuff_L", parent=sh_l, mesh_idx=cuff_g, translation=(0.0, -1.24, 0.0))
    gb.add_node(f"{name}_Cuff_R", parent=sh_r, mesh_idx=cuff_g, translation=(0.0, -1.24, 0.0))

    # Golden layered anime hair w/ box-contoured skull liner!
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

    out = os.path.join(OUT_DIR, "gary_school_r6pro.glb")
    gb.save_glb(out)
    return out


def export_mermer_school():
    """Best friend Mermer: casual open teal-slate school blazer, slightly crooked orange tie, spiky warm-chestnut hair!"""
    name = "Mermer_School"
    gb = GLBBuilder(name)

    blz_png  = make_painted_cloth_texture((32, 82, 88), (18, 46, 52), (236, 194, 72), seed=201)
    shrt_png = make_painted_cloth_texture((248, 244, 232), (214, 206, 190), seed=202)
    pnt_png  = make_painted_cloth_texture((48, 46, 56), (26, 24, 34), seed=203)
    tie_png  = make_painted_cloth_texture((234, 126, 36), (168, 76, 18), (255, 224, 120), seed=204)

    m_blazer = gb.add_material(f"{name}_TealBlazer", roughness=0.72, tex_idx=gb.add_image_texture(f"{name}_BlzTex", blz_png))
    m_shirt  = gb.add_material(f"{name}_CreamShirt", roughness=0.66, tex_idx=gb.add_image_texture(f"{name}_ShrtTex", shrt_png))
    m_pants  = gb.add_material(f"{name}_Pants", roughness=0.80, tex_idx=gb.add_image_texture(f"{name}_PntTex", pnt_png))
    m_tie    = gb.add_material(f"{name}_OrangeTie", roughness=0.60, tex_idx=gb.add_image_texture(f"{name}_TieTex", tie_png))
    m_gold   = gb.add_material(f"{name}_Button", (240, 194, 64), roughness=0.28, metallic=0.82)

    m_snk_up   = gb.add_material(f"{name}_SnkWhite", (246, 246, 250), roughness=0.40)
    m_snk_sole = gb.add_material(f"{name}_SnkOrange", (226, 112, 34), roughness=0.52)
    m_snk_trim = gb.add_material(f"{name}_SnkTeal", (34, 86, 92), roughness=0.50)

    hair_png = make_anime_hair_texture((72, 40, 24), (118, 68, 38), (178, 114, 72), (88, 50, 28), seed=44)
    m_hair = gb.add_material(f"{name}_HairMain", roughness=0.38, tex_idx=gb.add_image_texture(f"{name}_HairTex", hair_png, clamp_edge=True))
    m_liner = gb.add_material(f"{name}_HairLiner", (68, 38, 22), roughness=0.66)

    rig = build_base_r6pro_humanoid(
        gb, name, (242, 196, 160), os.path.join(TEX_PART3, "gary_blind_serene.png"),
        torso_mat=m_blazer, sleeve_mat=m_blazer, pants_mat=m_pants,
        shoe_style="sneaker",
        shoe_mats={"upper": m_snk_up, "sole": m_snk_sole, "accent": m_snk_trim, "trim": m_snk_up},
        tall=0.98, shoulder_w=0.98,
    )
    ut, lt, head = rig["upper_torso"], rig["lower_torso"], rig["head"]
    sh_l, sh_r = rig["arms"]["L"]["shoulder"], rig["arms"]["R"]["shoulder"]

    # Open casual school blazer front revealing untucked cream shirt + slightly skewed playful tie!
    gb.add_node(f"{name}_OpenShirt", parent=ut, mesh_idx=gb.add_mesh(f"{name}_OS", make_beveled_box(0.76, 1.82, 0.09, 0.025, 2), m_shirt), translation=(0.0, 0.12, 0.505))
    lapel = gb.add_mesh(f"{name}_Lapel", make_beveled_box(0.18, 1.78, 0.11, 0.03, 2), m_blazer)
    gb.add_node(f"{name}_LapL", parent=ut, mesh_idx=lapel, translation=(-0.44, 0.12, 0.525))
    gb.add_node(f"{name}_LapR", parent=ut, mesh_idx=lapel, translation=( 0.44, 0.12, 0.525))
    _add_collar_and_tie(gb, name, ut, m_shirt, m_tie, tie_skew=0.14)
    # Pocket w/ spare gold pencil badge & casual white cuffs
    gb.add_node(f"{name}_Pocket", parent=ut, mesh_idx=gb.add_mesh(f"{name}_Pkt", make_beveled_box(0.32, 0.28, 0.06, 0.02, 2), m_gold), translation=(0.64, 0.40, 0.525))
    cuff_g = gb.add_mesh(f"{name}_CuffG", make_beveled_box(0.90, 0.16, 0.90, 0.04, 2), m_shirt)
    gb.add_node(f"{name}_Cuff_L", parent=sh_l, mesh_idx=cuff_g, translation=(0.0, -1.24, 0.0))
    gb.add_node(f"{name}_Cuff_R", parent=sh_r, mesh_idx=cuff_g, translation=(0.0, -1.24, 0.0))

    # Tousled spiky chestnut anime hair + playful double ahoge!
    hair = gb.add_node(f"{name}_Hair", parent=head)
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=gb.add_mesh(f"{name}_CapG", make_box_contoured_hair_liner(), m_liner), translation=(0.0, 0.64, -0.02))
    part = (0.10, 1.48, 0.04)
    for lname, pts, tw, ws in [
        ("RF1", [(*part, 1.66), (0.36, 1.46, 0.26, 1.76), (0.68, 1.24, 0.34, 1.48), (0.80, 0.86, 0.32, 0.86), (0.76, 0.54, 0.26, 0.14)], -0.16, 1.48),
        ("RM1", [(*part, 1.70), (0.38, 1.44, -0.06, 1.88), (0.74, 1.20, -0.14, 1.66), (0.84, 0.78, -0.22, 0.98), (0.78, 0.38, -0.24, 0.14)], -0.14, 1.56),
        ("LF1", [(*part, 1.66), (-0.34, 1.46, 0.26, 1.78), (-0.68, 1.24, 0.34, 1.50), (-0.80, 0.86, 0.32, 0.86), (-0.76, 0.52, 0.26, 0.14)], 0.16, 1.48),
        ("LM1", [(*part, 1.70), (-0.38, 1.44, -0.06, 1.88), (-0.74, 1.20, -0.14, 1.66), (-0.84, 0.78, -0.22, 0.98), (-0.78, 0.38, -0.24, 0.14)], 0.14, 1.56),
        ("BC1", [(*part, 1.72), (0.14, 1.44, -0.34, 1.94), (0.20, 1.16, -0.68, 1.78), (0.22, 0.66, -0.78, 1.18), (0.18, 0.20, -0.72, 0.16)], -0.04, 1.62),
        ("BC2", [(*part, 1.72), (-0.18, 1.44, -0.34, 1.94), (-0.24, 1.16, -0.68, 1.78), (-0.26, 0.66, -0.78, 1.18), (-0.20, 0.20, -0.72, 0.16)], 0.04, 1.62),
        ("SpikeL", [(-0.08, 1.46, 0.16, 1.46), (-0.38, 1.34, 0.58, 1.32), (-0.54, 1.06, 0.74, 0.86), (-0.60, 0.84, 0.72, 0.12)], 0.16, 1.26),
        ("SpikeC", [(0.06, 1.48, 0.16, 1.50), (0.04, 1.34, 0.62, 1.36), (-0.02, 1.04, 0.76, 0.88), (-0.06, 0.82, 0.74, 0.10)], 0.04, 1.30),
        ("SpikeR", [(0.18, 1.46, 0.16, 1.46), (0.44, 1.32, 0.58, 1.30), (0.58, 1.04, 0.74, 0.84), (0.62, 0.80, 0.70, 0.12)], -0.16, 1.26),
    ]:
        add_ribbon(gb, f"{name}_{lname}", _hshift(pts), m_hair, hair, twist_rad=tw, width_scale=ws, thick_scale=0.86)
    ahoge = gb.add_node(f"{name}_AhogePivot", parent=hair, translation=(0.12, 1.44, 0.06))
    add_ribbon(gb, f"{name}_Ahoge1", [(0.0, 0.0, 0.0, 0.68), (-0.08, 0.28, 0.06, 0.54), (-0.28, 0.38, 0.12, 0.28), (-0.42, 0.26, 0.14, 0.06)], m_hair, ahoge, width_scale=0.98, thick_scale=0.82)

    out = os.path.join(OUT_DIR, "mermer_school_r6pro.glb")
    gb.save_glb(out)
    return out


def export_briggs_school():
    """Honor-roll rival Briggs: neat deep-burgundy prefect blazer, gold crest, round academic spectacles, dark loafers!"""
    name = "Briggs_School"
    gb = GLBBuilder(name)

    blz_png  = make_painted_cloth_texture((78, 28, 48), (42, 14, 26), (238, 192, 62), seed=301)
    shrt_png = make_painted_cloth_texture((246, 246, 248), (216, 216, 224), seed=302)
    pnt_png  = make_painted_cloth_texture((32, 32, 44), (16, 16, 24), seed=303)
    tie_png  = make_painted_cloth_texture((36, 46, 98), (18, 24, 58), (242, 194, 58), seed=304)

    m_blazer = gb.add_material(f"{name}_PrefectBlazer", roughness=0.68, tex_idx=gb.add_image_texture(f"{name}_BlzTex", blz_png))
    m_shirt  = gb.add_material(f"{name}_CrispShirt", roughness=0.62, tex_idx=gb.add_image_texture(f"{name}_ShrtTex", shrt_png))
    m_pants  = gb.add_material(f"{name}_Pants", roughness=0.76, tex_idx=gb.add_image_texture(f"{name}_PntTex", pnt_png))
    m_tie    = gb.add_material(f"{name}_NavyTie", roughness=0.58, tex_idx=gb.add_image_texture(f"{name}_TieTex", tie_png))
    m_gold   = gb.add_material(f"{name}_Gold", (246, 200, 56), roughness=0.22, metallic=0.88)
    m_boot   = gb.add_material(f"{name}_LoaferDark", (26, 22, 30), roughness=0.28)
    m_sole   = gb.add_material(f"{name}_LoaferSole", (52, 42, 38), roughness=0.52)

    hair_png = make_anime_hair_texture((16, 12, 26), (34, 28, 52), (76, 64, 114), (20, 16, 32), seed=20)
    m_hair = gb.add_material(f"{name}_HairMain", roughness=0.36, tex_idx=gb.add_image_texture(f"{name}_HairTex", hair_png, clamp_edge=True))
    m_liner = gb.add_material(f"{name}_HairLiner", (18, 14, 28), roughness=0.64)

    rig = build_base_r6pro_humanoid(
        gb, name, (240, 196, 160), os.path.join(TEX_PART3, "briggs_angry.png"),
        torso_mat=m_blazer, sleeve_mat=m_blazer, pants_mat=m_pants,
        shoe_style="royal_boot",
        shoe_mats={"upper": m_boot, "sole": m_sole, "accent": m_gold, "trim": m_boot},
        tall=1.02, shoulder_w=1.00,
    )
    ut, lt, head = rig["upper_torso"], rig["lower_torso"], rig["head"]

    # Crisp buttoned honor-roll blazer V-shirt, gold trim buttons, prefect crest!
    gb.add_node(f"{name}_ShirtV", parent=ut, mesh_idx=gb.add_mesh(f"{name}_SV", make_beveled_box(0.52, 0.92, 0.08, 0.02, 2), m_shirt), translation=(0.0, 0.58, 0.505))
    _add_collar_and_tie(gb, name, ut, m_shirt, m_tie, tie_skew=0.0)
    gb.add_node(f"{name}_HonorCrest", parent=ut, mesh_idx=gb.add_mesh(f"{name}_HCr", make_beveled_box(0.28, 0.34, 0.06, 0.02, 2), m_gold), translation=(-0.56, 0.44, 0.53))
    btn_g = gb.add_mesh(f"{name}_Btn", make_cylinder(0.065, 0.065, 0.06, 14, 0.015), m_gold)
    for by in (0.04, -0.34):
        gb.add_node(f"{name}_Btn_{by:.2f}", parent=ut, mesh_idx=btn_g, translation=(0.0, by, 0.54), rotation_euler=(math.pi * 0.5, 0.0, 0.0))

    # Crisp gold-rimmed academic spectacles neatly framing eyes (never blocking face!)
    rim_g = gb.add_mesh(f"{name}_SpecRim", make_torus(0.20, 0.024, 20, 10), m_gold)
    gb.add_node(f"{name}_SpecL", parent=head, mesh_idx=rim_g, translation=(-0.27, 0.66, 0.68), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    gb.add_node(f"{name}_SpecR", parent=head, mesh_idx=rim_g, translation=( 0.27, 0.66, 0.68), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    gb.add_node(f"{name}_SpecBridge", parent=head, mesh_idx=gb.add_mesh(f"{name}_Brdg", make_beveled_box(0.18, 0.04, 0.04, 0.01, 1), m_gold), translation=(0.0, 0.67, 0.68))

    # Neat dark side-part anime hair w/ clean contoured scalp liner tucked seamlessly under ribbons!
    hair = gb.add_node(f"{name}_Hair", parent=head)
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=gb.add_mesh(f"{name}_CapG", make_box_contoured_hair_liner(hx=0.745, hy_top=0.68, hz=0.695), m_liner), translation=(0.0, 0.68, -0.04))
    part = (0.14, 1.46, 0.08)
    for lname, pts, tw, ws in [
        ("L1", [(*part, 1.74), (-0.22, 1.47, 0.26, 1.88), (-0.62, 1.28, 0.34, 1.62), (-0.78, 0.88, 0.30, 0.92), (-0.74, 0.48, 0.22, 0.14)], 0.16, 1.58),
        ("L2", [(*part, 1.74), (-0.26, 1.46, -0.08, 1.92), (-0.68, 1.22, -0.18, 1.68), (-0.82, 0.78, -0.26, 0.98), (-0.76, 0.34, -0.24, 0.14)], 0.14, 1.58),
        ("R1", [(*part, 1.70), (0.48, 1.44, 0.24, 1.82), (0.72, 1.22, 0.32, 1.56), (0.80, 0.82, 0.28, 0.90), (0.74, 0.44, 0.20, 0.14)], -0.16, 1.54),
        ("R2", [(*part, 1.70), (0.46, 1.42, -0.12, 1.88), (0.72, 1.18, -0.24, 1.64), (0.80, 0.74, -0.32, 0.95), (0.74, 0.32, -0.30, 0.14)], -0.14, 1.56),
        ("BC", [(*part, 1.72), (0.04, 1.46, -0.32, 1.96), (0.04, 1.16, -0.68, 1.82), (0.04, 0.66, -0.78, 1.18), (0.04, 0.18, -0.70, 0.16)], 0.0, 1.68),
        ("BL1", [(0.08, 1.46, 0.18, 1.52), (-0.18, 1.32, 0.62, 1.42), (-0.30, 1.00, 0.74, 0.92), (-0.34, 0.78, 0.72, 0.10)], 0.10, 1.36),
        ("BL2", [(-0.10, 1.45, 0.18, 1.48), (-0.48, 1.30, 0.60, 1.38), (-0.60, 0.96, 0.70, 0.88), (-0.58, 0.70, 0.68, 0.12)], 0.14, 1.32),
        ("BR1", [(0.20, 1.45, 0.18, 1.48), (0.48, 1.26, 0.58, 1.38), (0.58, 0.96, 0.71, 0.88), (0.56, 0.70, 0.69, 0.12)], -0.14, 1.34),
    ]:
        add_ribbon(gb, f"{name}_{lname}", _hshift(pts), m_hair, hair, twist_rad=tw, width_scale=ws, thick_scale=0.86)

    out = os.path.join(OUT_DIR, "briggs_school_r6pro.glb")
    gb.save_glb(out)
    return out


def export_clara_school():
    """Kind teacher Ms. Clara: warm sage-green cardigan over cream blouse, neat auburn teacher hair & bun!"""
    name = "Clara_School"
    gb = GLBBuilder(name)

    card_png = make_painted_cloth_texture((72, 114, 92), (42, 72, 56), (236, 224, 198), seed=401)
    bls_png  = make_painted_cloth_texture((248, 240, 226), (218, 206, 188), seed=402)
    skrt_png = make_painted_cloth_texture((54, 48, 62), (30, 26, 38), seed=403)
    lth_png  = make_stitched_leather_texture((112, 66, 38), (62, 34, 18), (214, 178, 120), seed=404)

    m_card   = gb.add_material(f"{name}_SageCardigan", roughness=0.76, tex_idx=gb.add_image_texture(f"{name}_CrdTex", card_png))
    m_blouse = gb.add_material(f"{name}_CreamBlouse", roughness=0.66, tex_idx=gb.add_image_texture(f"{name}_BlsTex", bls_png))
    m_pants  = gb.add_material(f"{name}_Trousers", roughness=0.78, tex_idx=gb.add_image_texture(f"{name}_PntTex", skrt_png))
    m_belt   = gb.add_material(f"{name}_Belt", roughness=0.58, tex_idx=gb.add_image_texture(f"{name}_BltTex", lth_png))
    m_gold   = gb.add_material(f"{name}_Brass", (236, 192, 68), roughness=0.28, metallic=0.84)
    m_boot   = gb.add_material(f"{name}_BootBrown", (98, 56, 32), roughness=0.44)
    m_sole   = gb.add_material(f"{name}_BootSole", (44, 26, 18), roughness=0.60)

    hair_png = make_anime_hair_texture((122, 42, 22), (178, 68, 34), (236, 128, 72), (144, 52, 26), seed=30)
    m_hair = gb.add_material(f"{name}_HairMain", roughness=0.38, tex_idx=gb.add_image_texture(f"{name}_HairTex", hair_png, clamp_edge=True))
    m_liner = gb.add_material(f"{name}_HairLiner", (112, 38, 20), roughness=0.64)

    rig = build_base_r6pro_humanoid(
        gb, name, (248, 212, 184), os.path.join(TEX_PART3, "gary_blind_serene.png"),
        torso_mat=m_card, sleeve_mat=m_card, pants_mat=m_pants,
        shoe_style="boot",
        shoe_mats={"upper": m_boot, "sole": m_sole, "accent": m_gold, "trim": m_boot},
        tall=1.02, shoulder_w=0.94,
    )
    ut, lt, head = rig["upper_torso"], rig["lower_torso"], rig["head"]

    # Open teacher cardigan revealing cream blouse + neat pearl/brass brooch + leather belt!
    gb.add_node(f"{name}_BlousePanel", parent=ut, mesh_idx=gb.add_mesh(f"{name}_BP", make_beveled_box(0.68, 1.84, 0.08, 0.025, 2), m_blouse), translation=(0.0, 0.14, 0.505))
    gb.add_node(f"{name}_Brooch", parent=ut, mesh_idx=gb.add_mesh(f"{name}_Br", make_cylinder(0.11, 0.11, 0.06, 16, 0.02), m_gold), translation=(0.0, 0.84, 0.54), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    gb.add_node(f"{name}_Belt", parent=lt, mesh_idx=gb.add_mesh(f"{name}_BG", make_beveled_box(2.00, 0.18, 1.10, 0.04, 2), m_belt), translation=(0.0, 0.18, 0.0))

    # Auburn teacher hair + neat rear bun + box-contoured liner!
    hair = gb.add_node(f"{name}_Hair", parent=head)
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=gb.add_mesh(f"{name}_CapG", make_box_contoured_hair_liner(), m_liner), translation=(0.0, 0.64, -0.02))
    gb.add_node(f"{name}_HairBun", parent=hair, mesh_idx=gb.add_mesh(f"{name}_BunG", make_beveled_box(0.56, 0.52, 0.44, 0.18, 3), m_hair), translation=(0.0, 0.88, -0.78))
    part = (0.0, 1.46, 0.06)
    for lname, pts, tw, ws in [
        ("RF1", [(*part, 1.66), (0.34, 1.46, 0.26, 1.78), (0.68, 1.24, 0.34, 1.50), (0.80, 0.82, 0.30, 0.88), (0.76, 0.42, 0.22, 0.14)], -0.16, 1.48),
        ("RM1", [(*part, 1.70), (0.36, 1.44, -0.08, 1.88), (0.72, 1.18, -0.18, 1.66), (0.82, 0.72, -0.26, 0.98), (0.76, 0.28, -0.28, 0.14)], -0.14, 1.56),
        ("LF1", [(*part, 1.66), (-0.34, 1.46, 0.26, 1.78), (-0.68, 1.24, 0.34, 1.50), (-0.80, 0.82, 0.30, 0.88), (-0.76, 0.42, 0.22, 0.14)], 0.16, 1.48),
        ("LM1", [(*part, 1.70), (-0.36, 1.44, -0.08, 1.88), (-0.72, 1.18, -0.18, 1.66), (-0.82, 0.72, -0.26, 0.98), (-0.76, 0.28, -0.28, 0.14)], 0.14, 1.56),
        ("BC",  [(*part, 1.72), (0.0, 1.44, -0.34, 1.96), (0.0, 1.14, -0.68, 1.80), (0.0, 0.64, -0.78, 1.18), (0.0, 0.18, -0.72, 0.16)], 0.0, 1.68),
        ("BangL", [(-0.08, 1.46, 0.18, 1.46), (-0.36, 1.30, 0.60, 1.32), (-0.48, 0.98, 0.73, 0.86), (-0.50, 0.74, 0.70, 0.12)], 0.14, 1.26),
        ("BangR", [(0.08, 1.46, 0.18, 1.46), (0.36, 1.30, 0.60, 1.32), (0.48, 0.98, 0.73, 0.86), (0.50, 0.74, 0.70, 0.12)], -0.14, 1.26),
    ]:
        add_ribbon(gb, f"{name}_{lname}", _hshift(pts), m_hair, hair, twist_rad=tw, width_scale=ws, thick_scale=0.86)

    out = os.path.join(OUT_DIR, "clara_school_r6pro.glb")
    gb.save_glb(out)
    return out


def main():
    paths = [
        export_gary_school(),
        export_mermer_school(),
        export_briggs_school(),
        export_clara_school(),
    ]
    print("\n=== RUNNING STRICT SCHOOL R6-PRO PURE BLOCKY & GROUND-ZERO AUDIT ===")
    for p in paths:
        validate_r6pro_glb(p)
    print("[OK] All 4 School-Uniform R6-Pro characters (Gary, Mermer, Briggs, Ms. Clara) ready!")


if __name__ == "__main__":
    main()
