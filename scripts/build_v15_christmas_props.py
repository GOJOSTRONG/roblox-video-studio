#!/usr/bin/env python3
"""
Blender 5.3.1 Headless Cycles PBR Christmas Home & Bedroom Props Baker (v15)
=============================================================================
Builds & Cycles-bakes 10 physically exact holiday home props for
`projects/the-quietest-christmas` (ZERO float, ZERO clipping, minY == 0.0000):
  1. prop_xmas_white_tree_v15.glb     - Sleek modern artificial snowy-white tiered Christmas tree (H=5.9m) + silver star
  2. prop_xmas_modern_sofa_v15.glb    - Plush charcoal-linen 3-seat modern sofa (SeatTopY=1.040!) + cozy pillows
  3. prop_xmas_dining_table_v15.glb   - Walnut dining table (UndersideY=2.080, TopY=2.240, wide seated clearance!)
  4. prop_xmas_dining_chair_v15.glb   - Walnut dining chair (SeatTopY=1.040, backrest clear behind torso!)
  5. prop_xmas_laptop_v15.glb         - Brushed-aluminum open laptop (108 deg hinge, aligned screen recess!)
  6. prop_xmas_tablet_gift_v15.glb    - Matte-silver luxury gift box + mirror-black glass tablet + beveled lid
  7. prop_xmas_delivery_boxes_v15.glb - Stacked midnight cardboard shipping boxes w/ tape & shipping labels
  8. prop_xmas_fireplace_mantel_v15.glb - Modern dark-slate & walnut hearth mantel + 3 knit stockings + brass frame
  9. prop_xmas_child_bed_v15.glb      - Cozy oak child's bed (MattressTopY=1.120!) w/ pillow & folded navy-star quilt
 10. prop_xmas_vintage_bulbs_v15.glb  - Sculpted tangled coil of Grandma Pearl's vintage C7 bulbs + green cord + 2-prong plug!

Every asset gets 1024x1024 Cycles-baked Albedo + packed ORM + Tangent Normal,
exact minY == 0.0000 grounding, and 4-panel Cycles turnaround QA sheets!
"""

import argparse
import json
import math
import os
import sys

import bpy

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
sys.path.insert(0, SCRIPT_DIR)

from blender_pbr_baker import (
    clear_scene,
    make_brushed_metal_mat,
    make_wood_mat,
    make_fabric_mat,
    make_stone_marble_mat,
    make_procedural_pbr_mat,
    create_lathe_mesh,
    create_beveled_prism,
    create_tube_along_points,
    join_and_bake_pbr_glb,
)


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--res", type=int, default=1024)
    ap.add_argument("--samples", type=int, default=16)
    ap.add_argument("--out-dir", default=os.path.join(REPO_ROOT, "assets", "props"))
    ap.add_argument("--qc-dir", default=os.path.join(REPO_ROOT, "export", "qc"))
    return ap.parse_args(argv)


# =============================================================================
# 1. SLEEK MODERN ARTIFICIAL WHITE CHRISTMAS TREE (H = 5.90m, minY = 0.0000)
# =============================================================================

def bake_white_tree(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_white = make_procedural_pbr_mat(
        "Tree_FrostWhite", (236, 242, 250), (192, 206, 224), (255, 255, 255),
        roughness=0.66, noise_scale=28.0, bump_strength=0.22,
    )
    m_chrome = make_brushed_metal_mat("Tree_Chrome", (214, 222, 234), roughness=0.22, metallic=0.92)
    m_silver = make_brushed_metal_mat("Tree_SilverOrn", (196, 212, 232), roughness=0.18, metallic=0.94)
    m_ice = make_brushed_metal_mat("Tree_IceBlueOrn", (134, 182, 228), roughness=0.20, metallic=0.88)
    m_skirt = make_fabric_mat("Tree_WhiteSkirt", (232, 236, 244), roughness=0.84)

    # Circular white faux-fur tree skirt (Z: 0.00 -> 0.09) + chrome cross stand
    parts.append(create_lathe_mesh(
        "TreeSkirt",
        [(0.0, 0.0), (1.72, 0.0), (1.68, 0.05), (1.42, 0.085), (0.35, 0.095), (0.0, 0.095)],
        segments=32, mat=m_skirt, loc=(0.0, 0.0, 0.0),
    ))
    parts.append(create_lathe_mesh(
        "TreePole",
        [(0.0, 0.06), (0.14, 0.06), (0.12, 0.72), (0.08, 5.20), (0.0, 5.20)],
        segments=20, mat=m_chrome, loc=(0.0, 0.0, 0.0),
    ))

    # 6 sculpted fluted artificial white bough tiers (Z: 0.72 -> 5.45)
    tiers = [
        (0.72, 1.80, 1.62, 0.56),
        (1.52, 2.58, 1.38, 0.44),
        (2.30, 3.30, 1.14, 0.34),
        (3.04, 3.98, 0.90, 0.25),
        (3.76, 4.62, 0.66, 0.16),
        (4.42, 5.38, 0.42, 0.04),
    ]
    for ti, (z0, z1, r_bot, r_top) in enumerate(tiers):
        zm = z0 + (z1 - z0) * 0.28
        prof = [
            (0.0, z0 + 0.08),
            (r_bot * 0.88, z0 + 0.03),
            (r_bot, z0 + 0.10),
            (r_bot * 0.92, zm),
            (r_top * 1.18 if r_top > 0.06 else 0.18, z1 - 0.18),
            (r_top, z1),
            (0.0, z1),
        ]
        parts.append(create_lathe_mesh(f"Tier_{ti}", prof, segments=28, mat=m_white))

        # Minimalist brushed silver & ice-blue spherical ornaments around each tier
        n_orn = max(4, 10 - ti)
        for oi in range(n_orn):
            ang = (oi / float(n_orn)) * math.tau + ti * 0.55
            rr = r_bot * 0.86
            ox, oy, oz = math.cos(ang) * rr, math.sin(ang) * rr, z0 + 0.16 + (oi % 2) * 0.12
            omat = m_silver if (oi + ti) % 2 == 0 else m_ice
            parts.append(create_lathe_mesh(
                f"Orn_{ti}_{oi}",
                [(0.0, -0.10), (0.068, -0.078), (0.10, 0.0), (0.068, 0.078), (0.0, 0.10)],
                segments=14, mat=omat, loc=(ox, oy, oz),
            ))

    # Minimalist geometric silver 4-point topper star (Z: 5.35 -> 5.92)
    parts.append(create_beveled_prism("StarV", (0.14, 0.10, 0.54), (0.0, 0.0, 5.64), bevel_w=0.025, bevel_segs=2, mat=m_chrome))
    parts.append(create_beveled_prism("StarH", (0.48, 0.10, 0.14), (0.0, 0.0, 5.64), bevel_w=0.025, bevel_segs=2, mat=m_chrome))
    parts.append(create_beveled_prism("StarD1", (0.34, 0.09, 0.12), (0.0, 0.0, 5.64), rot=(0.0, math.pi * 0.25, 0.0), bevel_w=0.02, bevel_segs=2, mat=m_chrome))
    parts.append(create_beveled_prism("StarD2", (0.34, 0.09, 0.12), (0.0, 0.0, 5.64), rot=(0.0, -math.pi * 0.25, 0.0), bevel_w=0.02, bevel_segs=2, mat=m_chrome))

    return join_and_bake_pbr_glb(
        parts, "Prop_Xmas_White_Tree_v15",
        os.path.join(out_dir, "prop_xmas_white_tree_v15.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_xmas_white_tree_v15-qa.png"),
    )


# =============================================================================
# 2. MODERN CHARCOAL-LINEN 3-SEAT SOFA (EXACT SeatTopY = 1.040!)
# =============================================================================

def bake_modern_sofa(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_linen = make_fabric_mat("Sofa_CharcoalLinen", (58, 64, 78), roughness=0.88)
    m_cush = make_fabric_mat("Sofa_SlateCushion", (70, 78, 94), roughness=0.86)
    m_pillow_a = make_fabric_mat("Sofa_PillowCream", (222, 218, 210), roughness=0.86)
    m_pillow_b = make_fabric_mat("Sofa_PillowPlum", (112, 68, 86), roughness=0.86)
    m_walnut = make_wood_mat("Sofa_WalnutLeg", (72, 46, 28), roughness=0.42)

    # 4 Tapered walnut legs (Z: 0.00 -> 0.34)
    for sx in (-2.55, 2.55):
        for sy in (-0.82, 0.82):
            parts.append(create_lathe_mesh(
                f"SofaLeg_{sx:.1f}_{sy:.1f}",
                [(0.0, 0.0), (0.075, 0.0), (0.115, 0.36), (0.0, 0.36)],
                segments=18, mat=m_walnut, loc=(sx, sy, 0.0),
            ))

    # Lower upholstered sofa deck (Z: 0.34 -> 0.68)
    parts.append(create_beveled_prism("SofaBase", (5.60, 2.02, 0.34), (0.0, 0.0, 0.51), bevel_w=0.045, bevel_segs=3, mat=m_linen))
    # 3 Plush seat cushions: EXACT Z = 0.680 -> 1.040 (SeatTopY = 1.040!)
    for idx, cx in enumerate((-1.62, 0.0, 1.62)):
        parts.append(create_beveled_prism(f"SeatCush_{idx}", (1.58, 1.62, 0.36), (cx, -0.14, 0.86), bevel_w=0.075, bevel_segs=3, mat=m_cush))
    # High modern backrest frame (Blender +Y -> Three.js -Z rear!)
    parts.append(create_beveled_prism("SofaBackFrame", (5.60, 0.36, 1.98), (0.0, 0.83, 1.67), bevel_w=0.055, bevel_segs=3, mat=m_linen))
    # 3 Plush back cushions
    for idx, cx in enumerate((-1.62, 0.0, 1.62)):
        parts.append(create_beveled_prism(f"BackCush_{idx}", (1.56, 0.34, 1.32), (cx, 0.54, 1.72), rot=(0.10, 0.0, 0.0), bevel_w=0.085, bevel_segs=3, mat=m_cush))
    # Wide sculpted side armrests
    for sx in (-2.62, 2.62):
        parts.append(create_beveled_prism(f"Armrest_{sx:.1f}", (0.38, 1.98, 1.34), (sx, 0.0, 1.35), bevel_w=0.06, bevel_segs=3, mat=m_linen))
    # Cozy throw pillows at sofa ends
    parts.append(create_beveled_prism("ThrowPillowL", (0.76, 0.28, 0.72), (-2.12, 0.24, 1.42), rot=(0.18, 0.14, 0.42), bevel_w=0.09, bevel_segs=3, mat=m_pillow_a))
    parts.append(create_beveled_prism("ThrowPillowR", (0.74, 0.28, 0.70), (2.10, 0.26, 1.40), rot=(0.18, -0.16, -0.38), bevel_w=0.09, bevel_segs=3, mat=m_pillow_b))

    return join_and_bake_pbr_glb(
        parts, "Prop_Xmas_Modern_Sofa_v15",
        os.path.join(out_dir, "prop_xmas_modern_sofa_v15.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_xmas_modern_sofa_v15-qa.png"),
        center_xy=False,
    )


# =============================================================================
# 3. WALNUT DINING TABLE (EXACT UndersideY = 2.080, TopY = 2.240!)
# =============================================================================

def bake_dining_table(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_walnut = make_wood_mat("Table_DarkWalnut", (94, 62, 38), roughness=0.34)
    m_brass = make_brushed_metal_mat("Table_BrassFoot", (212, 174, 82), roughness=0.28, metallic=0.88)

    # 4 Tapered walnut legs at X=±1.88 (3.56m wide inner knee clearance!), Y=±0.86
    for sx in (-1.88, 1.88):
        for sy in (-0.86, 0.86):
            parts.append(create_lathe_mesh(
                f"TFoot_{sx:.1f}_{sy:.1f}",
                [(0.0, 0.0), (0.085, 0.0), (0.095, 0.20), (0.0, 0.20)],
                segments=20, mat=m_brass, loc=(sx, sy, 0.0),
            ))
            parts.append(create_lathe_mesh(
                f"TLeg_{sx:.1f}_{sy:.1f}",
                [(0.0, 0.19), (0.094, 0.19), (0.125, 2.08), (0.0, 2.08)],
                segments=20, mat=m_walnut, loc=(sx, sy, 0.0),
            ))

    # Recessed high apron rails strictly at Z = 1.96 -> 2.08 (100% clear of seated knees!)
    parts.append(create_beveled_prism("ApronFront", (3.76, 0.08, 0.12), (0.0, -0.84, 2.02), bevel_w=0.015, bevel_segs=2, mat=m_walnut))
    parts.append(create_beveled_prism("ApronBack",  (3.76, 0.08, 0.12), (0.0,  0.84, 2.02), bevel_w=0.015, bevel_segs=2, mat=m_walnut))
    parts.append(create_beveled_prism("ApronL",     (0.08, 1.72, 0.12), (-1.86, 0.0, 2.02), bevel_w=0.015, bevel_segs=2, mat=m_walnut))
    parts.append(create_beveled_prism("ApronR",     (0.08, 1.72, 0.12), ( 1.86, 0.0, 2.02), bevel_w=0.015, bevel_segs=2, mat=m_walnut))

    # Solid dark walnut slab: EXACT Z = 2.080 -> 2.240 (TopY = 2.240!)
    parts.append(create_beveled_prism("TableTop", (4.30, 2.10, 0.16), (0.0, 0.0, 2.16), bevel_w=0.032, bevel_segs=3, mat=m_walnut))

    return join_and_bake_pbr_glb(
        parts, "Prop_Xmas_Dining_Table_v15",
        os.path.join(out_dir, "prop_xmas_dining_table_v15.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_xmas_dining_table_v15-qa.png"),
        center_xy=False,
    )


# =============================================================================
# 4. WALNUT DINING CHAIR (EXACT SeatTopY = 1.040, Backrest Z=-0.72)
# =============================================================================

def bake_dining_chair(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_walnut = make_wood_mat("DChair_Walnut", (98, 66, 40), roughness=0.38)
    m_pad = make_fabric_mat("DChair_PadCream", (214, 208, 198), roughness=0.84)

    for sx in (-0.86, 0.86):
        for sy in (-0.54, 0.58):
            parts.append(create_lathe_mesh(
                f"DCLeg_{sx:.1f}_{sy:.1f}",
                [(0.0, 0.0), (0.068, 0.0), (0.088, 0.94), (0.0, 0.94)],
                segments=18, mat=m_walnut, loc=(sx, sy, 0.0),
            ))
        parts.append(create_beveled_prism(f"DCBrace_{sx:.1f}", (0.075, 1.12, 0.075), (sx, 0.02, 0.38), bevel_w=0.015, bevel_segs=2, mat=m_walnut))
        parts.append(create_beveled_prism(f"DCBackPost_{sx:.1f}", (0.10, 0.10, 2.10), (sx, 0.72, 1.98), bevel_w=0.02, bevel_segs=2, mat=m_walnut))

    parts.append(create_beveled_prism("DCSeatBase", (1.96, 1.28, 0.08), (0.0, 0.02, 0.94), bevel_w=0.02, bevel_segs=2, mat=m_walnut))
    parts.append(create_beveled_prism("DCSeatPad",  (1.86, 1.18, 0.08), (0.0, 0.00, 1.00), bevel_w=0.032, bevel_segs=3, mat=m_pad))
    for bz in (2.10, 2.86):
        parts.append(create_beveled_prism(f"DCBackSlat_{bz:.1f}", (1.84, 0.09, 0.28), (0.0, 0.72, bz), bevel_w=0.022, bevel_segs=2, mat=m_walnut))

    return join_and_bake_pbr_glb(
        parts, "Prop_Xmas_Dining_Chair_v15",
        os.path.join(out_dir, "prop_xmas_dining_chair_v15.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_xmas_dining_chair_v15-qa.png"),
        center_xy=False,
    )


# =============================================================================
# 5. BRUSHED-ALUMINUM OPEN LAPTOP (DAD TOM'S URGENT WORK EMAILS!)
# =============================================================================

def bake_laptop(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_alu = make_brushed_metal_mat("Lap_SilverAlu", (198, 204, 214), roughness=0.26, metallic=0.88)
    m_keys = make_procedural_pbr_mat("Lap_KeysDark", (26, 28, 34), (14, 16, 20), (54, 58, 66), roughness=0.56)
    m_bezel = make_procedural_pbr_mat("Lap_Bezel", (18, 20, 26), (10, 12, 16), (42, 46, 54), roughness=0.22)

    # Slim aluminum base chassis (Z: 0.00 -> 0.055)
    parts.append(create_beveled_prism("LapBase", (1.06, 0.74, 0.055), (0.0, 0.0, 0.0275), bevel_w=0.012, bevel_segs=2, mat=m_alu))
    # Recessed keyboard deck & trackpad
    parts.append(create_beveled_prism("LapKeys", (0.92, 0.34, 0.015), (0.0, 0.08, 0.058), bevel_w=0.004, bevel_segs=1, mat=m_keys))
    parts.append(create_beveled_prism("LapPad",  (0.32, 0.20, 0.008), (0.0, -0.22, 0.056), bevel_w=0.003, bevel_segs=1, mat=m_bezel))
    # Hinge cylinder along rear (+Y in Blender -> -Z in Three.js)
    parts.append(create_lathe_mesh(
        "LapHinge",
        [(0.0, -0.44), (0.024, -0.44), (0.024, 0.44), (0.0, 0.44)],
        segments=16, mat=m_keys, loc=(0.0, 0.35, 0.055), rot=(0.0, math.pi * 0.5, 0.0),
    ))
    # Open lid tilted 108 deg back (tilted toward +Y in Blender -> -Z in Three.js; screen faces -Y -> +Z!)
    parts.append(create_beveled_prism("LapLid",   (1.06, 0.032, 0.70), (0.0, 0.46, 0.38), rot=(-0.30, 0.0, 0.0), bevel_w=0.010, bevel_segs=2, mat=m_alu))
    parts.append(create_beveled_prism("LapBezel", (1.01, 0.014, 0.65), (0.0, 0.442, 0.38), rot=(-0.30, 0.0, 0.0), bevel_w=0.005, bevel_segs=1, mat=m_bezel))

    return join_and_bake_pbr_glb(
        parts, "Prop_Xmas_Laptop_v15",
        os.path.join(out_dir, "prop_xmas_laptop_v15.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_xmas_laptop_v15-qa.png"),
        center_xy=False,
    )


# =============================================================================
# 6. UNOPENED SILVER LUXURY GIFT BOX + MIRROR-BLACK TABLET
# =============================================================================

def bake_tablet_gift(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_silver = make_brushed_metal_mat("Gift_SilverBox", (218, 224, 234), roughness=0.28, metallic=0.72)
    m_ribbon = make_procedural_pbr_mat("Gift_IceRibbon", (162, 198, 236), (112, 152, 198), (222, 238, 255), roughness=0.34, metallic=0.25)
    m_glass = make_procedural_pbr_mat("Tab_MirrorBlack", (14, 18, 26), (8, 10, 16), (62, 74, 96), roughness=0.08, metallic=0.35)
    m_alu = make_brushed_metal_mat("Tab_FrameAlu", (174, 182, 196), roughness=0.22, metallic=0.90)
    m_paper = make_procedural_pbr_mat("Gift_ReceiptWhite", (244, 242, 236), (212, 208, 200), (255, 255, 255), roughness=0.72)

    # Lower matte-silver tray box (Z: 0.00 -> 0.14)
    parts.append(create_beveled_prism("BoxTray", (0.94, 0.70, 0.14), (0.0, 0.0, 0.07), bevel_w=0.016, bevel_segs=2, mat=m_silver))
    # Mirror-black sleek tablet resting cleanly inside box top (Z: 0.12 -> 0.165)
    parts.append(create_beveled_prism("TabletBody",  (0.84, 0.60, 0.036), (0.0, 0.0, 0.145), bevel_w=0.012, bevel_segs=2, mat=m_alu))
    parts.append(create_beveled_prism("TabletGlass", (0.79, 0.55, 0.012), (0.0, 0.0, 0.162), bevel_w=0.004, bevel_segs=1, mat=m_glass))
    # Neatly rested lid propped slightly off to rear side + crisp silver ribbon accent + printed receipt slip!
    parts.append(create_beveled_prism("BoxLidRest", (0.96, 0.72, 0.075), (0.0, 0.66, 0.24), rot=(-0.68, 0.0, 0.0), bevel_w=0.014, bevel_segs=2, mat=m_silver))
    parts.append(create_beveled_prism("LidRibbonX", (0.97, 0.08, 0.082), (0.0, 0.66, 0.24), rot=(-0.68, 0.0, 0.0), bevel_w=0.006, bevel_segs=1, mat=m_ribbon))
    parts.append(create_beveled_prism("ReceiptSlip", (0.28, 0.18, 0.008), (0.36, -0.30, 0.152), rot=(0.0, 0.0, 0.22), bevel_w=0.002, bevel_segs=1, mat=m_paper))

    return join_and_bake_pbr_glb(
        parts, "Prop_Xmas_Tablet_Gift_v15",
        os.path.join(out_dir, "prop_xmas_tablet_gift_v15.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_xmas_tablet_gift_v15-qa.png"),
    )


# =============================================================================
# 7. STACKED MIDNIGHT CARDBOARD DELIVERY BOXES (PACKING TAPE & LABELS!)
# =============================================================================

def bake_delivery_boxes(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_card = make_procedural_pbr_mat("Box_KraftCardboard", (156, 118, 78), (112, 82, 50), (192, 152, 108), roughness=0.84, noise_scale=22.0, bump_strength=0.14)
    m_tape = make_procedural_pbr_mat("Box_PackingTape", (196, 166, 118), (164, 134, 88), (228, 204, 156), roughness=0.32)
    m_lbl  = make_procedural_pbr_mat("Box_ShippingLabel", (242, 242, 238), (206, 206, 202), (255, 255, 255), roughness=0.68)

    # Bottom wide delivery carton (Z: 0.00 -> 0.68)
    parts.append(create_beveled_prism("Box1", (1.28, 0.96, 0.68), (0.0, 0.0, 0.34), bevel_w=0.022, bevel_segs=2, mat=m_card))
    parts.append(create_beveled_prism("Tape1", (1.30, 0.14, 0.69), (0.0, 0.0, 0.345), bevel_w=0.006, bevel_segs=1, mat=m_tape))
    parts.append(create_beveled_prism("Label1", (0.34, 0.014, 0.24), (-0.28, -0.482, 0.42), bevel_w=0.002, bevel_segs=1, mat=m_lbl))
    # Stacked second parcel slightly rotated (Z: 0.68 -> 1.22)
    parts.append(create_beveled_prism("Box2", (0.94, 0.76, 0.54), (-0.06, 0.04, 0.95), rot=(0.0, 0.0, 0.16), bevel_w=0.020, bevel_segs=2, mat=m_card))
    parts.append(create_beveled_prism("Tape2", (0.96, 0.12, 0.55), (-0.06, 0.04, 0.955), rot=(0.0, 0.0, 0.16), bevel_w=0.006, bevel_segs=1, mat=m_tape))
    # Small third side parcel resting flat on floor (Z: 0.00 -> 0.44)
    parts.append(create_beveled_prism("Box3", (0.72, 0.66, 0.44), (1.06, -0.14, 0.22), rot=(0.0, 0.0, -0.24), bevel_w=0.018, bevel_segs=2, mat=m_card))
    parts.append(create_beveled_prism("Label3", (0.28, 0.20, 0.010), (1.04, -0.14, 0.444), rot=(0.0, 0.0, -0.24), bevel_w=0.002, bevel_segs=1, mat=m_lbl))

    return join_and_bake_pbr_glb(
        parts, "Prop_Xmas_Delivery_Boxes_v15",
        os.path.join(out_dir, "prop_xmas_delivery_boxes_v15.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_xmas_delivery_boxes_v15-qa.png"),
    )


# =============================================================================
# 8. MODERN DARK-SLATE FIREPLACE MANTEL + 3 KNIT STOCKINGS + GRANDMA FRAME!
# =============================================================================

def bake_fireplace_mantel(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_slate = make_stone_marble_mat("FP_DarkSlate", (46, 52, 64), (24, 28, 36), roughness=0.54)
    m_hearth = make_stone_marble_mat("FP_Hearth", (62, 68, 82), (34, 38, 48), roughness=0.46)
    m_walnut = make_wood_mat("FP_WalnutShelf", (88, 56, 34), roughness=0.38)
    m_inside = make_procedural_pbr_mat("FP_DarkBox", (16, 18, 22), (8, 10, 12), (32, 34, 40), roughness=0.90)
    m_sock_r = make_fabric_mat("FP_SockRed", (178, 44, 52), roughness=0.88)
    m_sock_g = make_fabric_mat("FP_SockGreen", (44, 106, 72), roughness=0.88)
    m_sock_c = make_fabric_mat("FP_SockCream", (236, 230, 216), roughness=0.88)
    m_brass = make_brushed_metal_mat("FP_PhotoBrass", (224, 184, 78), roughness=0.26, metallic=0.88)

    # Raised hearth base (Z: 0.00 -> 0.24)
    parts.append(create_beveled_prism("HearthBase", (5.40, 1.48, 0.24), (0.0, 0.0, 0.12), bevel_w=0.03, bevel_segs=2, mat=m_hearth))
    # Slate chimney surround columns + upper lintel + dark unlit cold firebox!
    parts.append(create_beveled_prism("ColL", (1.12, 1.08, 3.00), (-1.94, 0.14, 1.74), bevel_w=0.03, bevel_segs=2, mat=m_slate))
    parts.append(create_beveled_prism("ColR", (1.12, 1.08, 3.00), ( 1.94, 0.14, 1.74), bevel_w=0.03, bevel_segs=2, mat=m_slate))
    parts.append(create_beveled_prism("Lintel", (5.00, 1.08, 0.96), (0.0, 0.14, 2.76), bevel_w=0.03, bevel_segs=2, mat=m_slate))
    parts.append(create_beveled_prism("FireboxBack", (2.78, 0.42, 2.10), (0.0, 0.42, 1.28), bevel_w=0.02, bevel_segs=1, mat=m_inside))
    # Heavy walnut mantel shelf (Z: 3.24 -> 3.48)
    parts.append(create_beveled_prism("MantelShelf", (5.60, 1.26, 0.24), (0.0, 0.06, 3.36), bevel_w=0.032, bevel_segs=3, mat=m_walnut))
    # 3 Knit Christmas stockings hanging from mantel shelf (Tom, Mira, Young Gary!)
    for idx, (sx, smat) in enumerate([(-1.25, m_sock_g), (0.0, m_sock_r), (1.25, m_sock_r)]):
        parts.append(create_beveled_prism(f"SockCuff_{idx}", (0.42, 0.18, 0.20), (sx, -0.58, 3.10), bevel_w=0.04, bevel_segs=2, mat=m_sock_c))
        parts.append(create_beveled_prism(f"SockLeg_{idx}",  (0.36, 0.16, 0.68), (sx, -0.58, 2.68), bevel_w=0.05, bevel_segs=2, mat=smat))
        parts.append(create_beveled_prism(f"SockToe_{idx}",  (0.52, 0.16, 0.26), (sx + 0.10, -0.58, 2.38), bevel_w=0.06, bevel_segs=2, mat=smat))
    # Brass portrait frame perched on mantel shelf (Grandma Pearl's memory portrait!)
    parts.append(create_beveled_prism("FrameOuter", (0.84, 0.08, 1.04), (1.58, -0.10, 4.00), rot=(-0.12, 0.0, -0.22), bevel_w=0.02, bevel_segs=2, mat=m_brass))
    parts.append(create_beveled_prism("FrameStand", (0.20, 0.42, 0.56), (1.64,  0.14, 3.76), rot=( 0.35, 0.0, -0.22), bevel_w=0.015, bevel_segs=2, mat=m_walnut))

    return join_and_bake_pbr_glb(
        parts, "Prop_Xmas_Fireplace_Mantel_v15",
        os.path.join(out_dir, "prop_xmas_fireplace_mantel_v15.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_xmas_fireplace_mantel_v15-qa.png"),
    )


# =============================================================================
# 9. COZY OAK CHILD'S BED (EXACT MattressTopY = 1.120, Navy-Star Quilt & Pillow!)
# =============================================================================

def bake_child_bed(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_oak = make_wood_mat("Bed_WarmOak", (152, 108, 66), roughness=0.44)
    m_sheet = make_fabric_mat("Bed_SheetCream", (236, 232, 224), roughness=0.86)
    m_quilt = make_fabric_mat("Bed_NavyQuilt", (38, 56, 94), roughness=0.88)
    m_trim = make_fabric_mat("Bed_RedStripe", (166, 48, 56), roughness=0.88)
    m_pillow = make_fabric_mat("Bed_WhitePillow", (244, 244, 248), roughness=0.86)

    # 4 Solid oak corner posts (Headboard posts taller at Blender +Y -> Three.js -Z!)
    for sx in (-1.62, 1.62):
        parts.append(create_beveled_prism(f"PostHead_{sx:.1f}", (0.20, 0.20, 2.52), (sx,  2.26, 1.26), bevel_w=0.03, bevel_segs=2, mat=m_oak))
        parts.append(create_beveled_prism(f"PostFoot_{sx:.1f}", (0.20, 0.20, 1.54), (sx, -2.26, 0.77), bevel_w=0.03, bevel_segs=2, mat=m_oak))
    # Headboard & footboard oak panels + side rails
    parts.append(create_beveled_prism("HeadPanel", (3.10, 0.14, 1.48), (0.0,  2.26, 1.58), bevel_w=0.03, bevel_segs=2, mat=m_oak))
    parts.append(create_beveled_prism("FootPanel", (3.10, 0.14, 0.76), (0.0, -2.26, 0.94), bevel_w=0.03, bevel_segs=2, mat=m_oak))
    for sx in (-1.60, 1.60):
        parts.append(create_beveled_prism(f"SideRail_{sx:.1f}", (0.14, 4.44, 0.42), (sx, 0.0, 0.64), bevel_w=0.025, bevel_segs=2, mat=m_oak))

    # Mattress slab: EXACT Z = 0.680 -> 1.120 (MattressTopY = 1.120!)
    parts.append(create_beveled_prism("Mattress", (3.04, 4.32, 0.44), (0.0, 0.0, 0.90), bevel_w=0.08, bevel_segs=3, mat=m_sheet))
    # Plump white pillow near headboard (Blender +Y = +1.56 -> Three.js Z = -1.56!)
    parts.append(create_beveled_prism("Pillow", (2.10, 1.02, 0.34), (0.0, 1.56, 1.26), bevel_w=0.14, bevel_segs=3, mat=m_pillow))
    # Cozy navy quilt folded cleanly over lower 2/3 of bed (Z: 1.12 -> 1.28)
    parts.append(create_beveled_prism("QuiltMain", (3.16, 2.92, 0.22), (0.0, -0.70, 1.18), bevel_w=0.09, bevel_segs=3, mat=m_quilt))
    parts.append(create_beveled_prism("QuiltFold", (3.18, 0.36, 0.26), (0.0,  0.64, 1.21), bevel_w=0.09, bevel_segs=3, mat=m_trim))

    return join_and_bake_pbr_glb(
        parts, "Prop_Xmas_Child_Bed_v15",
        os.path.join(out_dir, "prop_xmas_child_bed_v15.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_xmas_child_bed_v15-qa.png"),
        center_xy=False,
    )


# =============================================================================
# 10. GRANDMA PEARL'S TANGLED VINTAGE C7 YELLOW BULBS + UNPLUGGED 2-PRONG PLUG!
# =============================================================================

def bake_vintage_bulbs(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_wire = make_procedural_pbr_mat("Bulb_GreenWire", (28, 62, 38), (14, 34, 20), (54, 96, 62), roughness=0.58)
    m_sock = make_procedural_pbr_mat("Bulb_SocketDark", (24, 48, 30), (12, 26, 16), (48, 76, 54), roughness=0.50)
    m_glass = make_procedural_pbr_mat("Bulb_WarmGlass", (246, 198, 78), (186, 128, 28), (255, 240, 168), roughness=0.14, metallic=0.10)
    m_prong = make_brushed_metal_mat("Bulb_BrassProng", (222, 186, 86), roughness=0.26, metallic=0.92)

    # Organic tangled figure-8 wire coil swept along smooth Catmull-Rom curve
    coil_pts = []
    n_pts = 34
    for i in range(n_pts):
        u = (i / float(n_pts - 1)) * math.tau * 2.2
        rx = 0.44 + 0.14 * math.sin(u * 1.7)
        ry = 0.34 + 0.12 * math.cos(u * 1.3)
        x = math.cos(u) * rx
        y = math.sin(u) * ry
        z = 0.055 + 0.07 * (0.5 + 0.5 * math.sin(u * 2.3))
        coil_pts.append((x, y, z, 0.018))
    # Trailing tail leading directly to the unplugged 2-prong wall plug!
    coil_pts.extend([
        (0.56, -0.26, 0.05, 0.018),
        (0.76, -0.34, 0.04, 0.018),
        (0.92, -0.38, 0.04, 0.020),
    ])
    parts.append(create_tube_along_points("TangledWire", coil_pts, ring_segs=14, mat=m_wire, smooth_steps=3))

    # 12 Classic faceted teardrop C7 vintage bulbs clipped along the wire coil
    bulb_prof = [
        (0.0, 0.0), (0.028, 0.0), (0.032, 0.045),
        (0.046, 0.095), (0.052, 0.145), (0.038, 0.195), (0.016, 0.228), (0.0, 0.242),
    ]
    for bi in range(12):
        idx = 2 + bi * 2
        bx, by, bz, _ = coil_pts[min(len(coil_pts) - 5, idx)]
        ang_z = bi * 0.95
        tilt_x = 0.65 + (bi % 3) * 0.28
        parts.append(create_lathe_mesh(
            f"Sock_{bi}",
            [(0.0, -0.02), (0.030, -0.02), (0.032, 0.048), (0.0, 0.048)],
            segments=12, mat=m_sock, loc=(bx, by, bz), rot=(tilt_x, 0.0, ang_z),
        ))
        parts.append(create_lathe_mesh(
            f"Bulb_{bi}",
            bulb_prof, segments=16, mat=m_glass, loc=(bx, by, bz), rot=(tilt_x, 0.0, ang_z),
        ))

    # Unmistakable UNPLUGGED 2-prong wall plug resting loose at end of tail!
    parts.append(create_beveled_prism("PlugBody", (0.14, 0.09, 0.06), (0.98, -0.39, 0.045), rot=(0.0, 0.0, -0.22), bevel_w=0.012, bevel_segs=2, mat=m_sock))
    parts.append(create_beveled_prism("Prong1", (0.085, 0.010, 0.030), (1.08, -0.39, 0.045), rot=(0.0, 0.0, -0.22), bevel_w=0.002, bevel_segs=1, mat=m_prong))
    parts.append(create_beveled_prism("Prong2", (0.085, 0.010, 0.030), (1.07, -0.43, 0.045), rot=(0.0, 0.0, -0.22), bevel_w=0.002, bevel_segs=1, mat=m_prong))

    return join_and_bake_pbr_glb(
        parts, "Prop_Xmas_Vintage_Bulbs_v15",
        os.path.join(out_dir, "prop_xmas_vintage_bulbs_v15.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_xmas_vintage_bulbs_v15-qa.png"),
        center_xy=False,
    )


def main():
    args = parse_args()
    os.makedirs(args.out_dir, exist_ok=True)
    os.makedirs(args.qc_dir, exist_ok=True)

    report = []
    for fn in (
        bake_white_tree,
        bake_modern_sofa,
        bake_dining_table,
        bake_dining_chair,
        bake_laptop,
        bake_tablet_gift,
        bake_delivery_boxes,
        bake_fireplace_mantel,
        bake_child_bed,
        bake_vintage_bulbs,
    ):
        info = fn(args.res, args.samples, args.out_dir, args.qc_dir)
        report.append(info)

    rep_path = os.path.join(args.qc_dir, "bake-report.json")
    with open(rep_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    print(f"\n[OK] Baked {len(report)} Christmas v15 Cycles PBR props -> {args.out_dir}", flush=True)


if __name__ == "__main__":
    main()
