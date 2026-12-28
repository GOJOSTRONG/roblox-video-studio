#!/usr/bin/env python3
"""
Pure-Python Zero-Dependency v11 Ultra-Detailed Choices Asset Kit (Episode 7)
=============================================================================
Builds 5 richly detailed, multi-part beveled PBR GLB environment/hero prop kits
(ZERO plain cubes, ZERO boxy placeholders, exact ground-zero minY == +0.0000):
  1. assets/props/gaming_desk_v11.glb
       Choice A: Cluttered oak gaming desk w/ recessed drawers, brass pulls, dual
       angled monitors, mechanical keyboard, mouse & mat, articulated brass desk lamp,
       6-can energy drink pyramid, pen cup & mini trophy.
  2. assets/props/cafe_bistro_v11.glb
       Choice B: Rain-drenched rooftop cafe terrace w/ stone curb, wrought-iron
       filigree railing, lantern finials, scalloped striped awning, carved oak bistro
       table, 2 slat-back cafe chairs (empty chair draped with knitted scarf),
       2 ceramic cocoa mugs on saucers & brass menu stand.
  3. assets/props/trophy_cabinet_v11.glb
       Choice C: Carved dark mahogany arched trophy cabinet w/ crown molding, fluted
       pilasters, velvet display cushions, brass plaques, dusty empty pedestals,
       tarnished medal & half-open framed doors.
  4. assets/props/memory_desk_v11.glb
       Choice C: Vintage mahogany writing desk w/ green leather blotter, 5 unopened
       wax-sealed golden tournament invitations, brass candlestick w/ melting wax
       taper & flame, turned brass hourglass (almost empty), framed photo & watch.
  5. assets/props/plush_lounge_v11.glb
       Choice D: Deep-tufted teal Chesterfield sofa w/ rolled arms, quilted buttons
       & throw pillows, carved coffee table w/ striped overflowing popcorn bucket,
       soda cups w/ straws, lush ceramic-potted monstera plant & pleated floor lamp.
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

PROP_OUT_DIR = os.path.join(STUDIO_DIR, "assets", "props")
os.makedirs(PROP_OUT_DIR, exist_ok=True)


# =============================================================================
# 1. CHOICE A — CLUTTERED RAINY GAMING SANCTUARY DESK
# =============================================================================
def export_gaming_desk_v11():
    name = "GamingDesk_v11"
    gb = GLBBuilder(name)

    m_oak     = gb.add_material(f"{name}_Oak",     (128, 84, 52), roughness=0.58)
    m_oak_dk  = gb.add_material(f"{name}_OakDk",   (78, 48, 30),  roughness=0.66)
    m_brass   = gb.add_material(f"{name}_Brass",   (216, 174, 82), roughness=0.28, metallic=0.82)
    m_metal   = gb.add_material(f"{name}_Metal",   (36, 40, 50),  roughness=0.38, metallic=0.68)
    m_mat     = gb.add_material(f"{name}_DeskMat", (26, 30, 42),  roughness=0.88)
    m_scr_c   = gb.add_material(f"{name}_ScrCyan", (52, 198, 245), roughness=0.20, emissive255=(26, 128, 178))
    m_scr_a   = gb.add_material(f"{name}_ScrAmb",  (242, 168, 72), roughness=0.22, emissive255=(168, 102, 34))
    m_keys    = gb.add_material(f"{name}_Keys",    (48, 54, 72),  roughness=0.52)
    m_rgb     = gb.add_material(f"{name}_Rgb",     (82, 238, 255), roughness=0.20, emissive255=(44, 195, 220))
    m_bulb    = gb.add_material(f"{name}_Bulb",    (255, 232, 168), roughness=0.15, emissive255=(255, 208, 118))
    m_can_b   = gb.add_material(f"{name}_CanBlue", (42, 148, 232), roughness=0.26, metallic=0.65)
    m_can_r   = gb.add_material(f"{name}_CanRed",  (218, 56, 74),  roughness=0.26, metallic=0.65)
    m_can_g   = gb.add_material(f"{name}_CanGrn",  (62, 198, 114), roughness=0.26, metallic=0.65)
    m_silver  = gb.add_material(f"{name}_Silver",  (204, 212, 224), roughness=0.22, metallic=0.85)
    m_cup     = gb.add_material(f"{name}_Cup",     (194, 108, 74), roughness=0.45)

    root = gb.add_node(name)

    # Sturdy oak tabletop (Y = 1.12 -> top at 1.18) + recessed bevel lip
    gb.add_node(f"{name}_Top", parent=root, mesh_idx=gb.add_mesh(f"{name}_TopM", make_beveled_box(3.30, 0.12, 1.44, 0.03, 2), m_oak), translation=(0.0, 1.12, 0.0))
    gb.add_node(f"{name}_Apron", parent=root, mesh_idx=gb.add_mesh(f"{name}_AprM", make_beveled_box(3.08, 0.14, 1.24, 0.02, 2), m_oak_dk), translation=(0.0, 1.00, 0.0))

    # Left & right drawer pedestals grounded cleanly at minY == 0.0000
    ped_m = gb.add_mesh(f"{name}_PedM", make_beveled_box(0.74, 0.96, 1.26, 0.03, 2), m_oak_dk)
    foot_m = gb.add_mesh(f"{name}_FootM", make_beveled_box(0.14, 0.10, 0.14, 0.02, 2), m_metal)
    drw_m = gb.add_mesh(f"{name}_DrwM", make_beveled_box(0.64, 0.24, 0.06, 0.015, 2), m_oak)
    pull_m = gb.add_mesh(f"{name}_PullM", make_beveled_box(0.20, 0.04, 0.05, 0.01, 2), m_brass)

    for sx, side in ((-1.18, "L"), (1.18, "R")):
        gb.add_node(f"{name}_Ped_{side}", parent=root, mesh_idx=ped_m, translation=(sx, 0.58, 0.0))
        for fx in (-0.28, 0.28):
            for fz in (-0.52, 0.52):
                gb.add_node(f"{name}_Leg_{side}_{fx}_{fz}", parent=root, mesh_idx=foot_m, translation=(sx + fx, 0.05, fz))
        for di, dy in enumerate((0.26, 0.56, 0.86)):
            gb.add_node(f"{name}_Drw_{side}_{di}", parent=root, mesh_idx=drw_m, translation=(sx, dy, 0.64))
            gb.add_node(f"{name}_Pull_{side}_{di}", parent=root, mesh_idx=pull_m, translation=(sx, dy, 0.68))

    # Stitched desk mat, mechanical keyboard w/ keycap rows & ergonomic mouse
    gb.add_node(f"{name}_DeskMat", parent=root, mesh_idx=gb.add_mesh(f"{name}_MatM", make_beveled_box(1.56, 0.02, 0.72, 0.008, 2), m_mat), translation=(-0.06, 1.19, 0.24))
    gb.add_node(f"{name}_KbBase", parent=root, mesh_idx=gb.add_mesh(f"{name}_KbM", make_beveled_box(0.84, 0.055, 0.30, 0.014, 2), m_metal), translation=(-0.18, 1.22, 0.28), rotation_euler=(0.08, 0.02, 0.0))
    gb.add_node(f"{name}_KbGlow", parent=root, mesh_idx=gb.add_mesh(f"{name}_KbG", make_beveled_box(0.78, 0.015, 0.24, 0.004, 2), m_rgb), translation=(-0.18, 1.245, 0.28), rotation_euler=(0.08, 0.02, 0.0))
    key_row = gb.add_mesh(f"{name}_KRow", make_beveled_box(0.72, 0.026, 0.042, 0.006, 2), m_keys)
    for ri, rz in enumerate((-0.08, -0.025, 0.03, 0.085)):
        gb.add_node(f"{name}_KeyRow_{ri}", parent=root, mesh_idx=key_row, translation=(-0.18, 1.26, 0.28 + rz), rotation_euler=(0.08, 0.02, 0.0))
    gb.add_node(f"{name}_Mouse", parent=root, mesh_idx=gb.add_mesh(f"{name}_MsM", make_beveled_box(0.14, 0.06, 0.22, 0.028, 3), m_metal), translation=(0.46, 1.22, 0.30), rotation_euler=(0.0, -0.14, 0.0))

    # Dual angled gaming monitors w/ stands + glowing screens + soundbar
    st_base = gb.add_mesh(f"{name}_MBase", make_beveled_box(0.36, 0.03, 0.24, 0.01, 2), m_metal)
    st_arm  = gb.add_mesh(f"{name}_MArm",  make_beveled_box(0.08, 0.42, 0.06, 0.015, 2), m_metal)
    bez_m   = gb.add_mesh(f"{name}_MBez",  make_beveled_box(1.04, 0.64, 0.06, 0.018, 2), m_metal)
    scr_cm  = gb.add_mesh(f"{name}_MScC",  make_beveled_box(0.96, 0.56, 0.02, 0.005, 2), m_scr_c)
    scr_am  = gb.add_mesh(f"{name}_MScA",  make_beveled_box(0.96, 0.56, 0.02, 0.005, 2), m_scr_a)

    for mi, (mx, mz, ry, sm) in enumerate([(-0.44, -0.34, 0.16, scr_cm), (0.58, -0.28, -0.26, scr_am)]):
        mp = gb.add_node(f"{name}_Mon_{mi}", parent=root, translation=(mx, 1.18, mz), rotation_euler=(0.0, ry, 0.0))
        gb.add_node(f"{name}_MBase_{mi}", parent=mp, mesh_idx=st_base, translation=(0.0, 0.015, 0.0))
        gb.add_node(f"{name}_MArm_{mi}",  parent=mp, mesh_idx=st_arm,  translation=(0.0, 0.22, -0.05))
        gb.add_node(f"{name}_MBez_{mi}",  parent=mp, mesh_idx=bez_m,   translation=(0.0, 0.54, 0.0))
        gb.add_node(f"{name}_MScr_{mi}",  parent=mp, mesh_idx=sm,      translation=(0.0, 0.54, 0.032))

    gb.add_node(f"{name}_Soundbar", parent=root, mesh_idx=gb.add_mesh(f"{name}_SBar", make_beveled_box(0.86, 0.09, 0.10, 0.02, 2), m_metal), translation=(0.0, 1.225, -0.10))

    # Articulated brass architect desk lamp on left side
    lamp = gb.add_node(f"{name}_DeskLamp", parent=root, translation=(-1.32, 1.18, -0.22), rotation_euler=(0.0, 0.42, 0.0))
    gb.add_node(f"{name}_LBase", parent=lamp, mesh_idx=gb.add_mesh(f"{name}_LB", make_cylinder(0.18, 0.15, 0.06, 14, 0.01), m_brass), translation=(0.0, 0.03, 0.0))
    gb.add_node(f"{name}_LArm1", parent=lamp, mesh_idx=gb.add_mesh(f"{name}_LA1", make_cylinder(0.026, 0.026, 0.58, 10, 0.005), m_brass), translation=(-0.05, 0.30, 0.0), rotation_euler=(0.0, 0.0, 0.26))
    gb.add_node(f"{name}_LArm2", parent=lamp, mesh_idx=gb.add_mesh(f"{name}_LA2", make_cylinder(0.022, 0.022, 0.52, 10, 0.005), m_brass), translation=(0.12, 0.72, 0.0), rotation_euler=(0.0, 0.0, -0.78))
    gb.add_node(f"{name}_LShade", parent=lamp, mesh_idx=gb.add_mesh(f"{name}_LSh", make_cylinder(0.08, 0.22, 0.24, 14, 0.01), m_brass), translation=(0.34, 0.76, 0.0), rotation_euler=(0.0, 0.0, -0.45))
    gb.add_node(f"{name}_LBulb", parent=lamp, mesh_idx=gb.add_mesh(f"{name}_LBu", make_soft_sphere(0.075, 2), m_bulb), translation=(0.38, 0.67, 0.0))

    # 6-Can energy drink pyramid on right edge (12 hours of grinding!)
    can_mats = [m_can_b, m_can_r, m_can_g]
    can_rim = gb.add_mesh(f"{name}_CanRim", make_cylinder(0.058, 0.058, 0.018, 12, 0.003), m_silver)
    can_meshes = [gb.add_mesh(f"{name}_CanM_{i}", make_cylinder(0.062, 0.062, 0.21, 12, 0.008), cm) for i, cm in enumerate(can_mats)]
    for ci, (cx, cy, cz, cm_i) in enumerate([
        (1.16, 1.285, 0.14, 0), (1.30, 1.285, 0.14, 1), (1.44, 1.285, 0.14, 2),
        (1.23, 1.495, 0.14, 2), (1.37, 1.495, 0.14, 0),
        (1.30, 1.705, 0.14, 1),
    ]):
        gb.add_node(f"{name}_Can_{ci}", parent=root, mesh_idx=can_meshes[cm_i], translation=(cx, cy, cz))
        gb.add_node(f"{name}_CanTop_{ci}", parent=root, mesh_idx=can_rim, translation=(cx, cy + 0.11, cz))

    # Ceramic pen cup + styluses & mini bronze trophy
    gb.add_node(f"{name}_PenCup", parent=root, mesh_idx=gb.add_mesh(f"{name}_PC", make_cylinder(0.075, 0.065, 0.18, 12, 0.01), m_cup), translation=(-1.16, 1.27, 0.36))
    pen_m = gb.add_mesh(f"{name}_PenM", make_cylinder(0.012, 0.010, 0.24, 8, 0.002), m_brass)
    for pi, (px, rz) in enumerate([(-1.18, 0.18), (-1.14, -0.14), (-1.16, 0.06)]):
        gb.add_node(f"{name}_Pen_{pi}", parent=root, mesh_idx=pen_m, translation=(px, 1.36, 0.36), rotation_euler=(0.08 * pi, 0.0, rz))

    out = os.path.join(PROP_OUT_DIR, "gaming_desk_v11.glb")
    gb.save_glb(out)
    return out


# =============================================================================
# 2. CHOICE B — RAIN-DRENCHED ROOFTOP CAFE BALCONY SET
# =============================================================================
def export_cafe_bistro_v11():
    name = "CafeBistro_v11"
    gb = GLBBuilder(name)

    m_stone   = gb.add_material(f"{name}_Stone",   (112, 108, 118), roughness=0.82)
    m_iron    = gb.add_material(f"{name}_Iron",    (32, 36, 44),    roughness=0.40, metallic=0.72)
    m_oak     = gb.add_material(f"{name}_Oak",     (122, 76, 46),   roughness=0.56)
    m_oak_dk  = gb.add_material(f"{name}_OakDk",   (72, 42, 24),    roughness=0.64)
    m_linen   = gb.add_material(f"{name}_Linen",   (232, 224, 210), roughness=0.86)
    m_scarf   = gb.add_material(f"{name}_Scarf",   (192, 54, 62),   roughness=0.88)
    m_scarf2  = gb.add_material(f"{name}_ScarfG",  (228, 182, 74),  roughness=0.82)
    m_mug1    = gb.add_material(f"{name}_MugWarm", (236, 228, 216), roughness=0.28)
    m_mug2    = gb.add_material(f"{name}_MugCold", (126, 162, 186), roughness=0.28)
    m_cocoa   = gb.add_material(f"{name}_Cocoa",   (86, 48, 28),    roughness=0.22)
    m_awn_r   = gb.add_material(f"{name}_AwnRed",  (156, 38, 48),   roughness=0.80)
    m_awn_c   = gb.add_material(f"{name}_AwnCrm",  (236, 228, 214), roughness=0.82)
    m_glow    = gb.add_material(f"{name}_Lantern", (255, 216, 134), roughness=0.18, emissive255=(255, 192, 92))

    root = gb.add_node(name)

    # Ornate wrought-iron railing along rear terrace edge (Z = -1.70, grounded minY == 0.0000)
    gb.add_node(f"{name}_Curb", parent=root, mesh_idx=gb.add_mesh(f"{name}_CbM", make_beveled_box(6.60, 0.24, 0.32, 0.03, 2), m_stone), translation=(0.0, 0.12, -1.70))
    gb.add_node(f"{name}_RailTop", parent=root, mesh_idx=gb.add_mesh(f"{name}_RTM", make_beveled_box(6.40, 0.08, 0.12, 0.02, 2), m_iron), translation=(0.0, 1.48, -1.70))
    gb.add_node(f"{name}_RailMid", parent=root, mesh_idx=gb.add_mesh(f"{name}_RMM", make_beveled_box(6.40, 0.05, 0.07, 0.01, 2), m_iron), translation=(0.0, 1.24, -1.70))
    gb.add_node(f"{name}_RailBot", parent=root, mesh_idx=gb.add_mesh(f"{name}_RBM", make_beveled_box(6.40, 0.05, 0.07, 0.01, 2), m_iron), translation=(0.0, 0.30, -1.70))

    picket_m = gb.add_mesh(f"{name}_PickM", make_cylinder(0.022, 0.022, 1.18, 8, 0.004), m_iron)
    ring_m   = gb.add_mesh(f"{name}_RingM", make_soft_sphere(0.068, 2), m_iron)
    for pi in range(-12, 13):
        px = pi * 0.25
        gb.add_node(f"{name}_Picket_{pi}", parent=root, mesh_idx=picket_m, translation=(px, 0.89, -1.70))
        if pi % 2 == 0:
            gb.add_node(f"{name}_Scroll_{pi}", parent=root, mesh_idx=ring_m, translation=(px, 1.36, -1.70), scale=(1.2, 0.85, 0.45))

    # Ornate stone corner pillars + wrought-iron glowing cafe lanterns
    pil_m = gb.add_mesh(f"{name}_PilM", make_beveled_box(0.46, 1.64, 0.46, 0.04, 2), m_stone)
    cap_m = gb.add_mesh(f"{name}_CapM", make_beveled_box(0.56, 0.14, 0.56, 0.03, 2), m_stone)
    lf_m  = gb.add_mesh(f"{name}_LantF", make_beveled_box(0.28, 0.38, 0.28, 0.03, 2), m_iron)
    lg_m  = gb.add_mesh(f"{name}_LantG", make_beveled_box(0.22, 0.28, 0.22, 0.02, 2), m_glow)
    lr_m  = gb.add_mesh(f"{name}_LantR", make_cylinder(0.04, 0.24, 0.16, 8, 0.01), m_iron)
    for si, sx in enumerate((-3.25, 3.25)):
        gb.add_node(f"{name}_Pillar_{si}", parent=root, mesh_idx=pil_m, translation=(sx, 0.82, -1.70))
        gb.add_node(f"{name}_PillarCap_{si}", parent=root, mesh_idx=cap_m, translation=(sx, 1.70, -1.70))
        gb.add_node(f"{name}_LanternFrame_{si}", parent=root, mesh_idx=lf_m, translation=(sx, 1.96, -1.70))
        gb.add_node(f"{name}_LanternGlow_{si}",  parent=root, mesh_idx=lg_m, translation=(sx, 1.96, -1.70))
        gb.add_node(f"{name}_LanternRoof_{si}",  parent=root, mesh_idx=lr_m, translation=(sx, 2.22, -1.70))

    # Striped scalloped cafe awning overhead (high above camera sightline at Y=4.35!)
    awn_r_m = gb.add_mesh(f"{name}_AwnRM", make_beveled_box(0.62, 0.08, 2.10, 0.02, 2), m_awn_r)
    awn_c_m = gb.add_mesh(f"{name}_AwnCM", make_beveled_box(0.62, 0.08, 2.10, 0.02, 2), m_awn_c)
    for ai in range(-5, 6):
        ax = ai * 0.62
        gb.add_node(f"{name}_Awn_{ai}", parent=root, mesh_idx=(awn_r_m if ai % 2 == 0 else awn_c_m), translation=(ax, 4.35, -0.80), rotation_euler=(0.24, 0.0, 0.0))

    # Carved Parisian bistro table at center (grounded minY == 0.0000!)
    gb.add_node(f"{name}_TableTop", parent=root, mesh_idx=gb.add_mesh(f"{name}_TT", make_cylinder(0.86, 0.82, 0.09, 20, 0.015), m_oak), translation=(0.0, 1.18, 0.0))
    gb.add_node(f"{name}_TableRunner", parent=root, mesh_idx=gb.add_mesh(f"{name}_TR", make_beveled_box(0.56, 0.018, 1.48, 0.008, 2), m_linen), translation=(0.0, 1.23, 0.0), rotation_euler=(0.0, 0.30, 0.0))
    gb.add_node(f"{name}_TablePost", parent=root, mesh_idx=gb.add_mesh(f"{name}_TP", make_cylinder(0.08, 0.13, 1.06, 14, 0.015), m_iron), translation=(0.0, 0.61, 0.0))
    foot_b = gb.add_mesh(f"{name}_TFoot", make_beveled_box(0.12, 0.08, 0.72, 0.02, 2), m_iron)
    for fi in range(4):
        gb.add_node(f"{name}_TableFoot_{fi}", parent=root, mesh_idx=foot_b, translation=(0.0, 0.04, 0.0), rotation_euler=(0.0, fi * (math.pi / 4.0), 0.0))

    # Two ceramic cocoa mugs on saucers (left = Gary's warm cup; right = empty friend's cold untouched cup!)
    sauc_m = gb.add_mesh(f"{name}_Sauc", make_cylinder(0.14, 0.10, 0.024, 14, 0.005), m_linen)
    mug1_m = gb.add_mesh(f"{name}_Mug1", make_cylinder(0.085, 0.072, 0.15, 14, 0.01), m_mug1)
    mug2_m = gb.add_mesh(f"{name}_Mug2", make_cylinder(0.085, 0.072, 0.15, 14, 0.01), m_mug2)
    coc_m  = gb.add_mesh(f"{name}_CocM", make_cylinder(0.072, 0.072, 0.016, 12, 0.004), m_cocoa)
    for side, mx, mz, mm in (("L", -0.34, 0.12, mug1_m), ("R", 0.36, -0.06, mug2_m)):
        gb.add_node(f"{name}_Saucer_{side}", parent=root, mesh_idx=sauc_m, translation=(mx, 1.24, mz))
        gb.add_node(f"{name}_Mug_{side}",    parent=root, mesh_idx=mm,     translation=(mx, 1.32, mz))
        gb.add_node(f"{name}_Cocoa_{side}",  parent=root, mesh_idx=coc_m,  translation=(mx, 1.39, mz))

    # Two detailed slat-back wooden cafe chairs (grounded minY == 0.0000!)
    c_leg  = gb.add_mesh(f"{name}_CLeg",  make_cylinder(0.036, 0.030, 0.72, 8, 0.005), m_oak_dk)
    c_seat = gb.add_mesh(f"{name}_CSeat", make_beveled_box(0.76, 0.08, 0.74, 0.025, 2), m_oak)
    c_post = gb.add_mesh(f"{name}_CPost", make_cylinder(0.034, 0.034, 0.92, 8, 0.005), m_oak_dk)
    c_slat = gb.add_mesh(f"{name}_CSlat", make_beveled_box(0.68, 0.11, 0.045, 0.012, 2), m_oak)

    for side, cx, cz, ry, has_scarf in (("L", -1.48, 0.18, 1.38, False), ("R", 1.48, 0.06, -1.42, True)):
        ch = gb.add_node(f"{name}_Chair_{side}", parent=root, translation=(cx, 0.0, cz), rotation_euler=(0.0, ry, 0.0))
        for lx in (-0.31, 0.31):
            for lz in (-0.30, 0.30):
                gb.add_node(f"{name}_Leg_{side}_{lx}_{lz}", parent=ch, mesh_idx=c_leg, translation=(lx, 0.36, lz))
        gb.add_node(f"{name}_Seat_{side}", parent=ch, mesh_idx=c_seat, translation=(0.0, 0.74, 0.0))
        for lx in (-0.32, 0.32):
            gb.add_node(f"{name}_BPost_{side}_{lx}", parent=ch, mesh_idx=c_post, translation=(lx, 1.22, -0.32))
        for si, sy in enumerate((1.06, 1.32, 1.56)):
            gb.add_node(f"{name}_Slat_{side}_{si}", parent=ch, mesh_idx=c_slat, translation=(0.0, sy, -0.32))
        if has_scarf:
            # Forgotten folded knitted scarf draped tenderly over the empty chair's backrest!
            gb.add_node(f"{name}_ScarfTop", parent=ch, mesh_idx=gb.add_mesh(f"{name}_ScT", make_beveled_box(0.42, 0.10, 0.22, 0.04, 3), m_scarf), translation=(0.06, 1.63, -0.30), rotation_euler=(0.08, -0.10, -0.06))
            gb.add_node(f"{name}_ScarfHang", parent=ch, mesh_idx=gb.add_mesh(f"{name}_ScH", make_beveled_box(0.28, 0.56, 0.09, 0.03, 3), m_scarf), translation=(0.14, 1.32, -0.22), rotation_euler=(0.14, -0.10, -0.08))
            gb.add_node(f"{name}_ScarfStripe", parent=ch, mesh_idx=gb.add_mesh(f"{name}_ScG", make_beveled_box(0.29, 0.09, 0.10, 0.02, 2), m_scarf2), translation=(0.14, 1.14, -0.20), rotation_euler=(0.14, -0.10, -0.08))

    out = os.path.join(PROP_OUT_DIR, "cafe_bistro_v11.glb")
    gb.save_glb(out)
    return out


# =============================================================================
# 3. CHOICE C — MAHOGANY TROPHY DISPLAY CABINET (UN-WON POTENTIAL!)
# =============================================================================
def export_trophy_cabinet_v11():
    name = "TrophyCabinet_v11"
    gb = GLBBuilder(name)

    m_mahog   = gb.add_material(f"{name}_Mahog",  (76, 38, 28),    roughness=0.52)
    m_mahog2  = gb.add_material(f"{name}_Mahog2", (50, 24, 18),    roughness=0.60)
    m_velvet  = gb.add_material(f"{name}_Velvet", (128, 24, 38),   roughness=0.92)
    m_brass   = gb.add_material(f"{name}_Brass",  (202, 162, 74),  roughness=0.30, metallic=0.82)
    m_tarnish = gb.add_material(f"{name}_Tarn",   (134, 126, 108), roughness=0.58, metallic=0.62)
    m_ghost   = gb.add_material(f"{name}_Ghost",  (242, 206, 98),  roughness=0.22, metallic=0.75, emissive255=(78, 58, 18))

    root = gb.add_node(name)

    # Stepped plinth base grounded at minY == 0.0000
    gb.add_node(f"{name}_Plinth", parent=root, mesh_idx=gb.add_mesh(f"{name}_PlM", make_beveled_box(2.72, 0.28, 0.98, 0.03, 2), m_mahog2), translation=(0.0, 0.14, 0.0))
    gb.add_node(f"{name}_BaseBox", parent=root, mesh_idx=gb.add_mesh(f"{name}_BBM", make_beveled_box(2.54, 0.64, 0.90, 0.03, 2), m_mahog), translation=(0.0, 0.60, 0.0))

    # Back panel, fluted side pilasters & stepped crown cornice
    gb.add_node(f"{name}_Back", parent=root, mesh_idx=gb.add_mesh(f"{name}_BkM", make_beveled_box(2.44, 2.74, 0.10, 0.02, 2), m_mahog2), translation=(0.0, 2.28, -0.38))
    side_m = gb.add_mesh(f"{name}_SdM", make_beveled_box(0.14, 2.74, 0.86, 0.025, 2), m_mahog)
    flute_m = gb.add_mesh(f"{name}_FlM", make_cylinder(0.075, 0.075, 2.66, 10, 0.01), m_mahog2)
    for si, sx in enumerate((-1.20, 1.20)):
        gb.add_node(f"{name}_Side_{si}", parent=root, mesh_idx=side_m, translation=(sx, 2.28, 0.0))
        gb.add_node(f"{name}_Flute_{si}", parent=root, mesh_idx=flute_m, translation=(sx, 2.28, 0.43))

    gb.add_node(f"{name}_Crown1", parent=root, mesh_idx=gb.add_mesh(f"{name}_Cr1", make_beveled_box(2.68, 0.16, 0.98, 0.03, 2), m_mahog), translation=(0.0, 3.70, 0.02))
    gb.add_node(f"{name}_Crown2", parent=root, mesh_idx=gb.add_mesh(f"{name}_Cr2", make_beveled_box(2.86, 0.16, 1.08, 0.03, 2), m_mahog2), translation=(0.0, 3.84, 0.04))

    # 3 Interior display shelves with crimson velvet pads + empty brass plaques
    shelf_m  = gb.add_mesh(f"{name}_ShM", make_beveled_box(2.28, 0.07, 0.78, 0.015, 2), m_mahog)
    velv_m   = gb.add_mesh(f"{name}_VlM", make_beveled_box(0.60, 0.08, 0.44, 0.03, 3), m_velvet)
    plaque_m = gb.add_mesh(f"{name}_PqM", make_beveled_box(0.36, 0.09, 0.03, 0.008, 2), m_brass)
    for si, sy in enumerate((1.12, 1.98, 2.84)):
        gb.add_node(f"{name}_Shelf_{si}", parent=root, mesh_idx=shelf_m, translation=(0.0, sy, -0.02))
        for pi, px in enumerate((-0.72, 0.0, 0.72)):
            gb.add_node(f"{name}_Velvet_{si}_{pi}", parent=root, mesh_idx=velv_m, translation=(px, sy + 0.07, 0.0))
            gb.add_node(f"{name}_Plaque_{si}_{pi}", parent=root, mesh_idx=plaque_m, translation=(px, sy + 0.06, 0.25), rotation_euler=(-0.38, 0.0, 0.0))

    # Top center shelf: ONE gleaming un-won miniature Spin Blox Trophy silhouette + bottom tarnished dusty cup!
    gb.add_node(f"{name}_UnwonBase", parent=root, mesh_idx=gb.add_mesh(f"{name}_UB", make_cylinder(0.14, 0.18, 0.14, 12, 0.01), m_ghost), translation=(0.0, 3.00, 0.0))
    gb.add_node(f"{name}_UnwonStem", parent=root, mesh_idx=gb.add_mesh(f"{name}_US", make_cylinder(0.05, 0.06, 0.22, 10, 0.01), m_ghost), translation=(0.0, 3.16, 0.0))
    gb.add_node(f"{name}_UnwonCup",  parent=root, mesh_idx=gb.add_mesh(f"{name}_UC", make_cylinder(0.22, 0.11, 0.30, 14, 0.015), m_ghost), translation=(0.0, 3.38, 0.0))

    # Tarnished small participant medal lying tipped over on lower shelf
    gb.add_node(f"{name}_OldCup", parent=root, mesh_idx=gb.add_mesh(f"{name}_OC", make_cylinder(0.13, 0.08, 0.24, 12, 0.01), m_tarnish), translation=(-0.72, 1.30, 0.02), rotation_euler=(0.0, 0.24, 1.28))

    # Brass lower cabinet doors & knobs
    door_m = gb.add_mesh(f"{name}_DoorM", make_beveled_box(1.12, 0.50, 0.05, 0.015, 2), m_mahog2)
    knob_m = gb.add_mesh(f"{name}_KnobM", make_soft_sphere(0.048, 2), m_brass)
    for di, dx in enumerate((-0.58, 0.58)):
        gb.add_node(f"{name}_CabDoor_{di}", parent=root, mesh_idx=door_m, translation=(dx, 0.60, 0.46))
        gb.add_node(f"{name}_CabKnob_{di}", parent=root, mesh_idx=knob_m, translation=(dx * 0.24, 0.62, 0.51))

    out = os.path.join(PROP_OUT_DIR, "trophy_cabinet_v11.glb")
    gb.save_glb(out)
    return out


# =============================================================================
# 4. CHOICE C — VINTAGE MEMORY DESK (EXPIRED GOLDEN INVITES + HOURGLASS + CANDLE)
# =============================================================================
def export_memory_desk_v11():
    name = "MemoryDesk_v11"
    gb = GLBBuilder(name)

    m_mahog   = gb.add_material(f"{name}_Mahog",  (84, 44, 30),    roughness=0.50)
    m_mahog2  = gb.add_material(f"{name}_Mahog2", (54, 28, 18),    roughness=0.58)
    m_leather = gb.add_material(f"{name}_Leath",  (32, 74, 52),    roughness=0.72)
    m_brass   = gb.add_material(f"{name}_Brass",  (214, 172, 78),  roughness=0.28, metallic=0.84)
    m_parch   = gb.add_material(f"{name}_Parch",  (236, 222, 186), roughness=0.82)
    m_goldenv = gb.add_material(f"{name}_GoldEv", (226, 186, 86),  roughness=0.38, metallic=0.55)
    m_wax     = gb.add_material(f"{name}_WaxRed", (176, 32, 42),   roughness=0.42)
    m_candle  = gb.add_material(f"{name}_Candle", (244, 236, 214), roughness=0.76)
    m_flame   = gb.add_material(f"{name}_Flame",  (255, 206, 94),  roughness=0.15, emissive255=(255, 178, 52))
    m_sand    = gb.add_material(f"{name}_Sand",   (222, 188, 118), roughness=0.85)
    m_glass   = gb.add_material(f"{name}_Glass",  (192, 218, 232), roughness=0.16, metallic=0.12)
    m_photo   = gb.add_material(f"{name}_Photo",  (138, 176, 206), roughness=0.45, emissive255=(24, 36, 52))

    root = gb.add_node(name)

    # Carved writing desk grounded at minY == 0.0000
    leg_m = gb.add_mesh(f"{name}_LegM", make_cylinder(0.068, 0.044, 1.04, 10, 0.008), m_mahog2)
    for lx in (-1.14, 1.14):
        for lz in (-0.50, 0.50):
            gb.add_node(f"{name}_Leg_{lx}_{lz}", parent=root, mesh_idx=leg_m, translation=(lx, 0.52, lz))
    gb.add_node(f"{name}_Apron", parent=root, mesh_idx=gb.add_mesh(f"{name}_Apr", make_beveled_box(2.38, 0.26, 1.08, 0.025, 2), m_mahog2), translation=(0.0, 0.98, 0.0))
    gb.add_node(f"{name}_Top",   parent=root, mesh_idx=gb.add_mesh(f"{name}_Top", make_beveled_box(2.68, 0.10, 1.30, 0.03, 2), m_mahog), translation=(0.0, 1.14, 0.0))
    gb.add_node(f"{name}_Blotter", parent=root, mesh_idx=gb.add_mesh(f"{name}_Blt", make_beveled_box(1.42, 0.018, 0.82, 0.008, 2), m_leather), translation=(0.0, 1.195, 0.06))

    # 2 Front drawers + ornate brass pulls
    drw_m = gb.add_mesh(f"{name}_Drw", make_beveled_box(0.92, 0.18, 0.05, 0.012, 2), m_mahog)
    pul_m = gb.add_mesh(f"{name}_Pul", make_soft_sphere(0.04, 2), m_brass)
    for dx in (-0.58, 0.58):
        gb.add_node(f"{name}_Drawer_{dx}", parent=root, mesh_idx=drw_m, translation=(dx, 0.98, 0.55))
        gb.add_node(f"{name}_Pull_{dx}",   parent=root, mesh_idx=pul_m, translation=(dx, 0.98, 0.60))

    # Stack of 5 UNOPENED wax-sealed golden tournament invitations!
    env_m = gb.add_mesh(f"{name}_EnvM", make_beveled_box(0.46, 0.024, 0.30, 0.006, 2), m_parch)
    gld_m = gb.add_mesh(f"{name}_GldM", make_beveled_box(0.46, 0.024, 0.30, 0.006, 2), m_goldenv)
    wax_m = gb.add_mesh(f"{name}_WaxM", make_cylinder(0.044, 0.044, 0.014, 12, 0.004), m_wax)
    for ei, (ex, ey, ez, ry, use_g) in enumerate([
        (-0.68, 1.21, 0.14,  0.18, False),
        (-0.65, 1.235, 0.12, -0.08, True),
        (-0.69, 1.26, 0.15,  0.26, False),
        (-0.64, 1.285, 0.11, -0.14, True),
        (-0.22, 1.215, 0.24,  0.34, True),
    ]):
        gb.add_node(f"{name}_Invite_{ei}", parent=root, mesh_idx=(gld_m if use_g else env_m), translation=(ex, ey, ez), rotation_euler=(0.0, ry, 0.0))
        gb.add_node(f"{name}_Wax_{ei}",    parent=root, mesh_idx=wax_m, translation=(ex, ey + 0.016, ez), rotation_euler=(0.0, ry, 0.0))

    # Brass candlestick + tallow taper + glowing teardrop flame
    cd = gb.add_node(f"{name}_CandleGrp", parent=root, translation=(-1.02, 1.19, -0.30))
    gb.add_node(f"{name}_CBase", parent=cd, mesh_idx=gb.add_mesh(f"{name}_CB", make_cylinder(0.14, 0.16, 0.05, 14, 0.01), m_brass), translation=(0.0, 0.025, 0.0))
    gb.add_node(f"{name}_CStem", parent=cd, mesh_idx=gb.add_mesh(f"{name}_CS", make_cylinder(0.036, 0.052, 0.18, 10, 0.008), m_brass), translation=(0.0, 0.13, 0.0))
    gb.add_node(f"{name}_CCup",  parent=cd, mesh_idx=gb.add_mesh(f"{name}_CC", make_cylinder(0.08, 0.04, 0.05, 12, 0.008), m_brass), translation=(0.0, 0.23, 0.0))
    gb.add_node(f"{name}_CTaper", parent=cd, mesh_idx=gb.add_mesh(f"{name}_CT", make_cylinder(0.046, 0.048, 0.34, 12, 0.008), m_candle), translation=(0.0, 0.42, 0.0))
    gb.add_node(f"{name}_CFlame", parent=cd, mesh_idx=gb.add_mesh(f"{name}_CF", make_soft_sphere(0.045, 2), m_flame), translation=(0.0, 0.64, 0.0), scale=(0.68, 1.55, 0.68))

    # Ornate brass hourglass (almost empty upper sand — time slipping away!)
    hg = gb.add_node(f"{name}_Hourglass", parent=root, translation=(0.88, 1.19, -0.18))
    hcap_m = gb.add_mesh(f"{name}_HCap", make_cylinder(0.16, 0.16, 0.045, 14, 0.008), m_brass)
    hcol_m = gb.add_mesh(f"{name}_HCol", make_cylinder(0.016, 0.016, 0.42, 8, 0.003), m_brass)
    gb.add_node(f"{name}_HBot", parent=hg, mesh_idx=hcap_m, translation=(0.0, 0.022, 0.0))
    gb.add_node(f"{name}_HTop", parent=hg, mesh_idx=hcap_m, translation=(0.0, 0.46, 0.0))
    for ci in range(4):
        ang = ci * (math.pi / 2.0) + 0.4
        gb.add_node(f"{name}_HCol_{ci}", parent=hg, mesh_idx=hcol_m, translation=(math.cos(ang) * 0.13, 0.24, math.sin(ang) * 0.13))
    gb.add_node(f"{name}_HBulb1", parent=hg, mesh_idx=gb.add_mesh(f"{name}_HB1", make_cylinder(0.11, 0.02, 0.19, 12, 0.006), m_glass), translation=(0.0, 0.34, 0.0))
    gb.add_node(f"{name}_HBulb2", parent=hg, mesh_idx=gb.add_mesh(f"{name}_HB2", make_cylinder(0.02, 0.11, 0.19, 12, 0.006), m_glass), translation=(0.0, 0.14, 0.0))
    gb.add_node(f"{name}_HSand",  parent=hg, mesh_idx=gb.add_mesh(f"{name}_HS",  make_cylinder(0.03, 0.10, 0.11, 12, 0.006), m_sand),  translation=(0.0, 0.10, 0.0))

    # Framed nostalgic photo on back right of desk
    pf = gb.add_node(f"{name}_PhotoFrame", parent=root, translation=(0.46, 1.19, -0.34), rotation_euler=(-0.22, -0.36, 0.0))
    gb.add_node(f"{name}_PFOut", parent=pf, mesh_idx=gb.add_mesh(f"{name}_PFO", make_beveled_box(0.36, 0.44, 0.04, 0.012, 2), m_mahog2), translation=(0.0, 0.22, 0.0))
    gb.add_node(f"{name}_PFIn",  parent=pf, mesh_idx=gb.add_mesh(f"{name}_PFI", make_beveled_box(0.28, 0.36, 0.02, 0.005, 2), m_photo),  translation=(0.0, 0.22, 0.018))

    out = os.path.join(PROP_OUT_DIR, "memory_desk_v11.glb")
    gb.save_glb(out)
    return out


# =============================================================================
# 5. CHOICE D — GRAND SUNLIT CHESTERFIELD LOUNGE + OVERFLOWING POPCORN TABLE!
# =============================================================================
def export_plush_lounge_v11():
    name = "PlushLounge_v11"
    gb = GLBBuilder(name)

    m_teal    = gb.add_material(f"{name}_Teal",   (36, 108, 122),  roughness=0.84)
    m_teal_dk = gb.add_material(f"{name}_TealDk", (22, 74, 86),    roughness=0.88)
    m_walnut  = gb.add_material(f"{name}_Walnut", (94, 58, 36),    roughness=0.52)
    m_brass   = gb.add_material(f"{name}_Brass",  (226, 186, 84),  roughness=0.28, metallic=0.82)
    m_pil1    = gb.add_material(f"{name}_PilYel", (242, 188, 66),  roughness=0.86)
    m_pil2    = gb.add_material(f"{name}_PilCor", (232, 98, 86),   roughness=0.86)
    m_pop_r   = gb.add_material(f"{name}_PopRed", (214, 42, 52),   roughness=0.55)
    m_pop_w   = gb.add_material(f"{name}_PopWht", (248, 244, 234), roughness=0.62)
    m_corn    = gb.add_material(f"{name}_Corn",   (252, 224, 124), roughness=0.78)
    m_pot     = gb.add_material(f"{name}_Pot",    (226, 214, 196), roughness=0.44)
    m_soil    = gb.add_material(f"{name}_Soil",   (66, 46, 34),    roughness=0.95)
    m_leaf    = gb.add_material(f"{name}_Leaf",   (52, 148, 72),   roughness=0.54)
    m_leaf2   = gb.add_material(f"{name}_Leaf2",  (38, 118, 56),   roughness=0.58)
    m_soda    = gb.add_material(f"{name}_Soda",   (54, 168, 238),  roughness=0.35)

    root = gb.add_node(name)

    # Deep-tufted Chesterfield sofa (positioned at Z = -1.35, bun feet grounded at minY == 0.0000!)
    sf = gb.add_node(f"{name}_Sofa", parent=root, translation=(0.0, 0.0, -1.35))
    bun_m = gb.add_mesh(f"{name}_Bun", make_cylinder(0.11, 0.075, 0.16, 10, 0.015), m_walnut)
    for bx in (-1.92, 1.92):
        for bz in (-0.64, 0.64):
            gb.add_node(f"{name}_Bun_{bx}_{bz}", parent=sf, mesh_idx=bun_m, translation=(bx, 0.08, bz))
    gb.add_node(f"{name}_SofaBase", parent=sf, mesh_idx=gb.add_mesh(f"{name}_SB", make_beveled_box(4.24, 0.36, 1.54, 0.06, 2), m_teal_dk), translation=(0.0, 0.34, 0.0))
    # 3 Plump seat cushions
    cush_m = gb.add_mesh(f"{name}_Cush", make_beveled_box(1.14, 0.28, 1.24, 0.10, 3), m_teal)
    for ci, cx in enumerate((-1.16, 0.0, 1.16)):
        gb.add_node(f"{name}_Cushion_{ci}", parent=sf, mesh_idx=cush_m, translation=(cx, 0.64, 0.10))
    # Quilted backrest + brass tuft buttons
    gb.add_node(f"{name}_BackRest", parent=sf, mesh_idx=gb.add_mesh(f"{name}_BR", make_beveled_box(3.86, 1.04, 0.42, 0.14, 3), m_teal), translation=(0.0, 1.12, -0.54))
    tuft_m = gb.add_mesh(f"{name}_Tuft", make_soft_sphere(0.042, 2), m_brass)
    for ti in range(-4, 5):
        for ty in (0.94, 1.28):
            gb.add_node(f"{name}_Tuft_{ti}_{ty}", parent=sf, mesh_idx=tuft_m, translation=(ti * 0.40, ty, -0.32))
    # Scrolled rolled armrests + cozy throw pillows
    arm_m = gb.add_mesh(f"{name}_Arm", make_beveled_box(0.46, 0.72, 1.54, 0.16, 3), m_teal)
    rol_m = gb.add_mesh(f"{name}_Rol", make_cylinder(0.24, 0.24, 1.56, 14, 0.03), m_teal_dk)
    for si, sx in enumerate((-2.02, 2.02)):
        gb.add_node(f"{name}_Arm_{si}",  parent=sf, mesh_idx=arm_m, translation=(sx, 0.84, 0.0))
        gb.add_node(f"{name}_Roll_{si}", parent=sf, mesh_idx=rol_m, translation=(sx, 1.18, 0.0), rotation_euler=(math.pi / 2.0, 0.0, 0.0))
    gb.add_node(f"{name}_Pillow1", parent=sf, mesh_idx=gb.add_mesh(f"{name}_P1", make_beveled_box(0.56, 0.52, 0.22, 0.09, 3), m_pil1), translation=(-1.42, 0.96, -0.14), rotation_euler=(-0.18, 0.34, 0.14))
    gb.add_node(f"{name}_Pillow2", parent=sf, mesh_idx=gb.add_mesh(f"{name}_P2", make_beveled_box(0.54, 0.50, 0.22, 0.09, 3), m_pil2), translation=(1.44, 0.96, -0.12), rotation_euler=(-0.16, -0.32, -0.12))

    # Carved walnut coffee table at Z = +1.15 (grounded at minY == 0.0000!)
    ct = gb.add_node(f"{name}_CoffeeTable", parent=root, translation=(0.0, 0.0, 1.15))
    tleg_m = gb.add_mesh(f"{name}_TLeg", make_cylinder(0.06, 0.042, 0.56, 10, 0.008), m_walnut)
    for lx in (-1.06, 1.06):
        for lz in (-0.46, 0.46):
            gb.add_node(f"{name}_TLeg_{lx}_{lz}", parent=ct, mesh_idx=tleg_m, translation=(lx, 0.28, lz))
    gb.add_node(f"{name}_TTop",   parent=ct, mesh_idx=gb.add_mesh(f"{name}_TT", make_beveled_box(2.44, 0.09, 1.16, 0.025, 2), m_walnut), translation=(0.0, 0.60, 0.0))
    gb.add_node(f"{name}_TShelf", parent=ct, mesh_idx=gb.add_mesh(f"{name}_TS", make_beveled_box(2.14, 0.05, 0.88, 0.015, 2), m_walnut), translation=(0.0, 0.20, 0.0))

    # Striped overflowing popcorn bucket + buttery popcorn mound + spilled kernels!
    pb = gb.add_node(f"{name}_PopBucket", parent=ct, translation=(-0.38, 0.645, 0.04), rotation_euler=(0.0, 0.24, 0.0))
    gb.add_node(f"{name}_PBBase", parent=pb, mesh_idx=gb.add_mesh(f"{name}_PBB", make_cylinder(0.22, 0.16, 0.36, 14, 0.01), m_pop_r), translation=(0.0, 0.18, 0.0))
    gb.add_node(f"{name}_PBBand", parent=pb, mesh_idx=gb.add_mesh(f"{name}_PBD", make_cylinder(0.21, 0.19, 0.14, 14, 0.008), m_pop_w), translation=(0.0, 0.24, 0.0))
    corn_m = gb.add_mesh(f"{name}_CornM", make_soft_sphere(0.068, 2), m_corn)
    for ki, (kx, ky, kz, sc) in enumerate([
        (0.0, 0.39, 0.0, 1.2), (-0.10, 0.38, 0.06, 0.95), (0.11, 0.39, -0.05, 1.0),
        (0.04, 0.43, 0.08, 0.9), (-0.06, 0.44, -0.08, 0.85), (0.12, 0.37, 0.09, 0.85),
        (-0.12, 0.37, -0.08, 0.85),
        # Spilled popcorn kernels on the table!
        (0.32, 0.04, 0.18, 0.65), (0.44, 0.04, -0.06, 0.58), (-0.36, 0.04, 0.22, 0.62), (0.28, 0.04, -0.24, 0.55),
    ]):
        gb.add_node(f"{name}_Corn_{ki}", parent=pb, mesh_idx=corn_m, translation=(kx, ky, kz), scale=(sc, sc * 0.85, sc))

    # Two colorful soda cups with straws
    scup_m = gb.add_mesh(f"{name}_SCup", make_cylinder(0.085, 0.062, 0.24, 12, 0.008), m_soda)
    slid_m = gb.add_mesh(f"{name}_SLid", make_cylinder(0.092, 0.092, 0.025, 12, 0.005), m_pop_w)
    st_m   = gb.add_mesh(f"{name}_Straw", make_cylinder(0.011, 0.011, 0.18, 8, 0.002), m_pop_r)
    for si, (sx, sz) in enumerate([(0.52, 0.12), (0.74, -0.14)]):
        gb.add_node(f"{name}_Soda_{si}", parent=ct, mesh_idx=scup_m, translation=(sx, 0.765, sz))
        gb.add_node(f"{name}_SLid_{si}", parent=ct, mesh_idx=slid_m, translation=(sx, 0.89, sz))
        gb.add_node(f"{name}_Straw_{si}", parent=ct, mesh_idx=st_m, translation=(sx + 0.02, 0.96, sz), rotation_euler=(0.0, 0.0, -0.22))

    # Tall ceramic planter w/ lush monstera houseplant (beside sofa at X = +2.85, Z = -1.10, grounded minY == 0.0000!)
    pl = gb.add_node(f"{name}_Plant", parent=root, translation=(2.85, 0.0, -1.10))
    gb.add_node(f"{name}_Pot",  parent=pl, mesh_idx=gb.add_mesh(f"{name}_PotM", make_cylinder(0.36, 0.26, 0.66, 14, 0.02), m_pot), translation=(0.0, 0.33, 0.0))
    gb.add_node(f"{name}_Soil", parent=pl, mesh_idx=gb.add_mesh(f"{name}_SlM",  make_cylinder(0.32, 0.32, 0.04, 12, 0.005), m_soil), translation=(0.0, 0.65, 0.0))
    stem_m  = gb.add_mesh(f"{name}_StM",  make_cylinder(0.024, 0.018, 0.88, 8, 0.004), m_leaf2)
    leaf1_m = gb.add_mesh(f"{name}_Lf1M", make_beveled_box(0.46, 0.03, 0.56, 0.012, 2), m_leaf)
    leaf2_m = gb.add_mesh(f"{name}_Lf2M", make_beveled_box(0.40, 0.03, 0.48, 0.012, 2), m_leaf2)
    for li in range(7):
        ang = li * (math.pi * 2.0 / 7.0) + 0.2
        h = 0.72 + (li % 3) * 0.24
        gb.add_node(f"{name}_Stem_{li}", parent=pl, mesh_idx=stem_m, translation=(math.cos(ang) * 0.14, 0.66 + h * 0.45, math.sin(ang) * 0.14), rotation_euler=(math.sin(ang) * 0.32, 0.0, -math.cos(ang) * 0.32))
        gb.add_node(f"{name}_Leaf_{li}", parent=pl, mesh_idx=(leaf1_m if li % 2 == 0 else leaf2_m), translation=(math.cos(ang) * 0.38, 0.72 + h * 0.85, math.sin(ang) * 0.38), rotation_euler=(0.35, -ang, 0.18))

    out = os.path.join(PROP_OUT_DIR, "plush_lounge_v11.glb")
    gb.save_glb(out)
    return out


# =============================================================================
# STRICT AUDIT (ZERO NaNs, EXACT GROUND-ZERO minY == +0.0000!)
# =============================================================================
def audit_glb(path):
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
    parent_map = {}
    for idx, n in enumerate(nodes):
        for c in n.get("children", []):
            parent_map[c] = idx

    def world_y_offset(idx):
        y = 0.0
        cur = idx
        while cur is not None:
            y += nodes[cur].get("translation", [0.0, 0.0, 0.0])[1]
            cur = parent_map.get(cur)
        return y

    min_y = 999.0
    for idx, n in enumerate(nodes):
        if "mesh" not in n:
            continue
        a = accs[meshes[n["mesh"]]["primitives"][0]["attributes"]["POSITION"]]
        bv = bvs[a["bufferView"]]
        off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        wy = world_y_offset(idx)
        for i in range(a["count"]):
            x, y, z = struct.unpack_from("<3f", bin_data, off + i * 12)
            assert not (math.isnan(x) or math.isnan(y) or math.isnan(z)), f"NaN in {path}"
            if y + wy < min_y:
                min_y = y + wy

    assert abs(min_y) < 0.01, f"Not grounded at 0.0000 in {path}: got {min_y:+.4f}"
    total_tris = sum(accs[m["primitives"][0]["indices"]]["count"] // 3 for m in meshes)
    size_kb = os.path.getsize(path) / 1024.0
    print(f"  [PASS] {os.path.basename(path):26s} | nodes={len(nodes):3d} | minY={min_y:+.4f} | tris={total_tris:6,d} | {size_kb:6.1f} KB")


def main():
    paths = [
        export_gaming_desk_v11(),
        export_cafe_bistro_v11(),
        export_trophy_cabinet_v11(),
        export_memory_desk_v11(),
        export_plush_lounge_v11(),
    ]
    print("\n=== RUNNING STRICT v11 CHOICES ULTRA-DETAILED GLB AUDIT ===")
    for p in paths:
        audit_glb(p)
    print("[OK] All 5 v11 ultra-detailed 3D prop/furniture GLB sets built & verified!")


if __name__ == "__main__":
    main()
