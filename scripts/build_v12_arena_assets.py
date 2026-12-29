#!/usr/bin/env python3
"""
Episode 8 v12 Cycles PBR-Baked Grand Arena Hero Sets
=============================================================================
Builds & Cycles-bakes 3 ultra-detailed v12 hero architectural/prop GLB sets
for Episode 8 ("Whoever Holds the Golden Trophy Writes the Rules"):

  1. arena_grand_podium_v12.glb
       - Tiered white & obsidian marble championship stage (exact deck Z = 0.45)
       - Crimson velvet stair carpet + inlaid golden octagonal floor crest
       - Twin battle podiums (Gary left, Briggs right with glowing Rule Button!)
       - 4 fluted marble stadium columns with gilded lathe capitals
  2. arena_scoreboard_arch_v12.glb
       - Towering Art-Deco gilded bronze & dark obsidian triumphal stadium arch
       - Smooth Catmull-Rom laurel ribs + twin glowing cyan/gold crystal pylons
       - Overhead brass stage spotlight housings + recessed live rule-display bezel
  3. vault_security_pedestal_v12.glb
       - Obsidian marble & brushed-brass Trophy Altar (exact top Z = 1.28)
       - Front-right lower velvet cushion perch for 3D Chef Cat (exact top Z = 0.34)
       - Front beveled brass inscription bezel ("HOLD = LAW")
       - 4 gilded stanchions + Catmull-Rom draped crimson velvet ropes
       - Ornate mahogany Rule-Signing Lectern + parchment scroll

Every GLB is Cycles-baked at 1024x1024 (Albedo sRGB + packed ORM [AO/Roughness/Metallic]
+ Tangent Normal + Emission), grounded to exact minY == 0.0000 in glTF Y-up, and verified
with a 4-panel Cycles turnaround & PBR maps QA sheet!
"""

import argparse
import json
import math
import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
sys.path.insert(0, SCRIPT_DIR)

from blender_pbr_baker import (
    clear_scene,
    make_brushed_metal_mat,
    make_wood_mat,
    make_stone_marble_mat,
    make_fabric_mat,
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
    ap.add_argument("--samples", type=int, default=14)
    ap.add_argument("--out-dir", default=os.path.join(REPO_ROOT, "assets", "props"))
    ap.add_argument("--qc-dir", default=os.path.join(REPO_ROOT, "export", "qc"))
    return ap.parse_args(argv)


# =============================================================================
# SET 1: arena_grand_podium_v12.glb
# Exact stage deck top = Z 0.45 (Three.js Y = 0.45)
# =============================================================================

def build_arena_grand_podium(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_white_marble = make_stone_marble_mat("Arena_WhiteMarble", (228, 224, 214), roughness=0.26)
    m_obsidian = make_stone_marble_mat("Arena_Obsidian", (30, 36, 48), roughness=0.24)
    m_gold = make_brushed_metal_mat("Arena_Gold", (246, 194, 58), roughness=0.22, metallic=0.92)
    m_bronze = make_brushed_metal_mat("Arena_Bronze", (176, 128, 58), roughness=0.30, metallic=0.86)
    m_velvet = make_fabric_mat("Arena_VelvetRed", (174, 26, 44), roughness=0.80)
    m_cyan_glow = make_procedural_pbr_mat(
        "Arena_CyanStrip", (56, 226, 255), (16, 94, 136), (195, 250, 255),
        roughness=0.18, metallic=0.10, bump_strength=0.04,
        emission_255=(46, 220, 255), emission_strength=0.90,
    )
    m_red_btn = make_procedural_pbr_mat(
        "Arena_RuleButton", (255, 58, 72), (120, 14, 24), (255, 195, 200),
        roughness=0.14, metallic=0.12, bump_strength=0.05,
        emission_255=(255, 48, 66), emission_strength=1.15,
    )

    # 1. Tiered Marble Championship Stage (Z: 0.00 -> 0.45)
    parts.append(create_beveled_prism("Stage_BasePlinth", (11.6, 8.2, 0.22), (0, 0, 0.11), bevel_w=0.04, bevel_segs=2, mat=m_obsidian))
    parts.append(create_beveled_prism("Stage_GoldMidTrim", (11.35, 7.95, 0.05), (0, 0, 0.235), bevel_w=0.015, bevel_segs=2, mat=m_gold))
    parts.append(create_beveled_prism("Stage_UpperDeck", (11.0, 7.6, 0.20), (0, 0, 0.35), bevel_w=0.035, bevel_segs=2, mat=m_white_marble))

    # 3 Wide Grand Front Marble Steps (-Y is front in Blender -> +Z in Three.js)
    parts.append(create_beveled_prism("Step_1", (4.6, 1.35, 0.14), (0, -4.45, 0.07), bevel_w=0.025, bevel_segs=2, mat=m_white_marble))
    parts.append(create_beveled_prism("Step_2", (4.2, 0.90, 0.15), (0, -4.15, 0.215), bevel_w=0.025, bevel_segs=2, mat=m_white_marble))
    parts.append(create_beveled_prism("Step_3", (3.8, 0.48, 0.15), (0, -3.90, 0.365), bevel_w=0.025, bevel_segs=2, mat=m_white_marble))

    # Crimson Velvet Carpet Runner over stairs & center stage aisle
    parts.append(create_beveled_prism("Carpet_Step1", (2.4, 1.38, 0.025), (0, -4.46, 0.152), bevel_w=0.008, bevel_segs=2, mat=m_velvet))
    parts.append(create_beveled_prism("Carpet_Step2", (2.4, 0.92, 0.025), (0, -4.16, 0.302), bevel_w=0.008, bevel_segs=2, mat=m_velvet))
    parts.append(create_beveled_prism("Carpet_Main", (2.4, 7.2, 0.024), (0, -0.35, 0.462), bevel_w=0.008, bevel_segs=2, mat=m_velvet))
    # Gold border trim strips flanking the red runner
    for sx in (-1.24, 1.24):
        parts.append(create_beveled_prism(f"Carpet_GoldTrim_{sx:.1f}", (0.09, 7.2, 0.028), (sx, -0.35, 0.464), bevel_w=0.006, bevel_segs=2, mat=m_gold))

    # Center Inlaid Golden Medallion Ring (recessed floor emblem)
    medallion_prof = [
        (0.0, 0.45), (1.32, 0.45), (1.32, 0.478), (1.18, 0.482),
        (1.12, 0.466), (0.0, 0.466),
    ]
    parts.append(create_lathe_mesh("Center_GoldCrest", medallion_prof, segments=28, mat=m_gold, loc=(0, 0.25, 0.0)))

    # 2. Twin Player Duel Podiums (Gary Left X=-2.85, Briggs Right X=+2.85)
    for side, sname in ((-1.0, "GaryL"), (1.0, "BriggsR")):
        px, py = side * 2.85, -1.15
        parts.append(create_beveled_prism(f"Pod_Base_{sname}", (1.65, 1.35, 0.18), (px, py, 0.54), bevel_w=0.028, bevel_segs=2, mat=m_obsidian))
        parts.append(create_beveled_prism(f"Pod_Body_{sname}", (1.32, 1.02, 0.72), (px, py, 0.98), bevel_w=0.024, bevel_segs=2, mat=m_obsidian))
        parts.append(create_beveled_prism(f"Pod_GoldCollar_{sname}", (1.46, 1.16, 0.08), (px, py, 1.36), bevel_w=0.018, bevel_segs=2, mat=m_gold))
        parts.append(create_beveled_prism(f"Pod_TopDesk_{sname}", (1.52, 1.18, 0.07), (px, py, 1.43), bevel_w=0.018, bevel_segs=2, mat=m_white_marble))
        # Front glowing vertical accent strip
        parts.append(create_beveled_prism(f"Pod_Glow_{sname}", (0.14, 0.05, 0.56), (px, py - 0.52, 0.98), bevel_w=0.01, bevel_segs=2, mat=m_cyan_glow))

    # Briggs' sneaky glowing Golden/Crimson Panic Rule Button on Right Podium!
    parts.append(create_beveled_prism("Briggs_BtnHousing", (0.38, 0.34, 0.08), (3.18, -1.32, 1.50), bevel_w=0.014, bevel_segs=2, mat=m_gold))
    btn_prof = [(0.0, 0.0), (0.125, 0.0), (0.125, 0.075), (0.10, 0.105), (0.0, 0.115)]
    parts.append(create_lathe_mesh("Briggs_PanicButton", btn_prof, segments=24, mat=m_red_btn, loc=(3.18, -1.32, 1.53)))

    # 3. 4 Grand Fluted Marble Arena Columns with Lathe Bases & Gilded Capitals
    col_coords = [(-4.75, -2.75), (4.75, -2.75), (-4.75, 2.75), (4.75, 2.75)]
    col_profile = [
        (0.0, 0.45), (0.62, 0.45), (0.62, 0.62), (0.52, 0.72), (0.44, 0.85),
        (0.40, 0.96), (0.37, 2.90), (0.35, 5.20), (0.42, 5.36), (0.56, 5.56),
        (0.64, 5.72), (0.64, 5.92), (0.0, 5.92),
    ]
    for idx, (cx, cy) in enumerate(col_coords):
        parts.append(create_lathe_mesh(f"Column_Shaft_{idx}", col_profile, segments=24, mat=m_white_marble, loc=(cx, cy, 0.0)))
        # Gilded capital & base rings
        parts.append(create_lathe_mesh(
            f"Column_GoldBase_{idx}",
            [(0.0, 0.60), (0.58, 0.60), (0.58, 0.74), (0.46, 0.80), (0.0, 0.80)],
            segments=24, mat=m_gold, loc=(cx, cy, 0.0),
        ))
        parts.append(create_lathe_mesh(
            f"Column_GoldCap_{idx}",
            [(0.0, 5.45), (0.54, 5.45), (0.66, 5.65), (0.68, 5.84), (0.0, 5.84)],
            segments=24, mat=m_gold, loc=(cx, cy, 0.0),
        ))
        # Subtle glowing vertical bronze trim sconce facing arena center
        sx_in = -0.44 if cx > 0 else 0.44
        parts.append(create_beveled_prism(f"Column_Sconce_{idx}", (0.10, 0.16, 1.35), (cx + sx_in, cy, 3.15), bevel_w=0.018, bevel_segs=2, mat=m_bronze))
        parts.append(create_beveled_prism(f"Column_Glow_{idx}", (0.05, 0.09, 1.05), (cx + sx_in * 1.08, cy, 3.15), bevel_w=0.01, bevel_segs=2, mat=m_cyan_glow))

    out_glb = os.path.join(out_dir, "arena_grand_podium_v12.glb")
    qa_png = os.path.join(qc_dir, "arena-grand-podium-v12-pbr-qa.png")
    return join_and_bake_pbr_glb(
        objects=parts,
        asset_name="Arena_Grand_Podium_v12",
        out_glb_path=out_glb,
        bake_res=bake_res,
        bake_samples=bake_samples,
        center_xy=True,
        qa_sheet_path=qa_png,
        bake_emission=True,
    )


# =============================================================================
# SET 2: arena_scoreboard_arch_v12.glb
# Center screen opening sits cleanly at Z = 4.65 (Three.js Y = 4.65), W=5.4, H=1.8
# =============================================================================

def build_arena_scoreboard_arch(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_obsidian = make_stone_marble_mat("Arch_Obsidian", (28, 34, 46), roughness=0.26)
    m_gold = make_brushed_metal_mat("Arch_Gold", (248, 198, 58), roughness=0.20, metallic=0.93)
    m_bronze = make_brushed_metal_mat("Arch_Bronze", (164, 118, 54), roughness=0.32, metallic=0.85)
    m_marble = make_stone_marble_mat("Arch_LightMarble", (212, 208, 198), roughness=0.30)
    m_cyan = make_procedural_pbr_mat(
        "Arch_CyanCrystal", (54, 228, 255), (14, 96, 138), (200, 250, 255),
        roughness=0.14, metallic=0.15, bump_strength=0.06,
        emission_255=(44, 224, 255), emission_strength=1.05,
    )
    m_warm_lamp = make_procedural_pbr_mat(
        "Arch_SpotlightLens", (255, 236, 178), (180, 140, 68), (255, 252, 235),
        roughness=0.12, metallic=0.05, bump_strength=0.03,
        emission_255=(255, 224, 148), emission_strength=1.35,
    )

    # 1. Twin Monumental Art-Deco Support Piers (X = ±4.25, Z: 0.00 -> 6.10)
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        px = side * 4.25
        parts.append(create_beveled_prism(f"Pier_Foot_{sname}", (1.55, 1.35, 0.55), (px, 0, 0.275), bevel_w=0.035, bevel_segs=2, mat=m_obsidian))
        parts.append(create_beveled_prism(f"Pier_TrimLow_{sname}", (1.42, 1.22, 0.12), (px, 0, 0.60), bevel_w=0.02, bevel_segs=2, mat=m_gold))
        parts.append(create_beveled_prism(f"Pier_Shaft_{sname}", (1.18, 0.98, 4.75), (px, 0, 3.02), bevel_w=0.035, bevel_segs=2, mat=m_obsidian))
        parts.append(create_beveled_prism(f"Pier_MarbleInlay_{sname}", (0.64, 1.04, 4.20), (px, 0, 3.02), bevel_w=0.02, bevel_segs=2, mat=m_marble))
        parts.append(create_beveled_prism(f"Pier_Cap_{sname}", (1.48, 1.24, 0.34), (px, 0, 5.56), bevel_w=0.03, bevel_segs=2, mat=m_gold))

        # Flanking glowing Cyan Energy Crystal Pylon perched atop each pier!
        pylon_prof = [(0.0, 5.72), (0.34, 5.72), (0.42, 6.08), (0.28, 6.72), (0.0, 7.18)]
        parts.append(create_lathe_mesh(f"Pylon_Crystal_{sname}", pylon_prof, segments=8, mat=m_cyan, loc=(px, 0, 0.0)))
        parts.append(create_lathe_mesh(
            f"Pylon_Collar_{sname}",
            [(0.0, 5.68), (0.48, 5.68), (0.44, 5.92), (0.0, 5.92)],
            segments=24, mat=m_bronze, loc=(px, 0, 0.0),
        ))

    # 2. Recessed Art-Deco Scoreboard / Town Law Display Frame (Z: 3.70 -> 5.85)
    parts.append(create_beveled_prism("Frame_BackPlate", (7.50, 0.42, 2.25), (0, 0.16, 4.75), bevel_w=0.03, bevel_segs=2, mat=m_obsidian))
    # Top & Bottom Gilded Lintels
    parts.append(create_beveled_prism("Frame_TopBeam", (8.10, 0.78, 0.34), (0, 0.0, 5.92), bevel_w=0.035, bevel_segs=2, mat=m_gold))
    parts.append(create_beveled_prism("Frame_BotBeam", (7.80, 0.68, 0.28), (0, 0.0, 3.58), bevel_w=0.03, bevel_segs=2, mat=m_gold))
    # Left & Right Bronze Inner Trim Borders
    for sx in (-3.45, 3.45):
        parts.append(create_beveled_prism(f"Frame_SideTrim_{sx:.1f}", (0.26, 0.62, 2.18), (sx, -0.02, 4.75), bevel_w=0.025, bevel_segs=2, mat=m_bronze))

    # 3. Sweeping Catmull-Rom Golden Triumphal Arch Crown Rib & Medallion Crest!
    arch_pts = [
        (-4.10, -0.10, 5.75, 0.14),
        (-2.80, -0.12, 6.55, 0.16),
        (-1.20, -0.14, 7.05, 0.18),
        (0.00,  -0.14, 7.22, 0.20),
        (1.20,  -0.14, 7.05, 0.18),
        (2.80,  -0.12, 6.55, 0.16),
        (4.10,  -0.10, 5.75, 0.14),
    ]
    parts.append(create_tube_along_points("Arch_GoldCrownRib", arch_pts, ring_segs=20, mat=m_gold, smooth_steps=4))

    # Center Trophy Crest Medallion perched at arch apex (Z = 6.95)
    crest_prof = [(0.0, -0.14), (0.64, -0.14), (0.72, 0.0), (0.64, 0.14), (0.0, 0.14)]
    parts.append(create_lathe_mesh("Arch_ApexCrest", crest_prof, segments=28, mat=m_gold, loc=(0, -0.18, 6.85), rot=(math.radians(90), 0, 0)))
    parts.append(create_lathe_mesh(
        "Arch_ApexGem",
        [(0.0, -0.12), (0.34, -0.08), (0.38, 0.06), (0.0, 0.14)],
        segments=20, mat=m_cyan, loc=(0, -0.24, 6.85), rot=(math.radians(90), 0, 0),
    ))

    # 4. 4 Angled Brass Stage Spotlight Housings mounted along top beam
    for sx in (-2.4, -0.85, 0.85, 2.4):
        spot_prof = [(0.0, 0.0), (0.16, 0.0), (0.20, 0.28), (0.25, 0.44), (0.0, 0.44)]
        parts.append(create_lathe_mesh(f"Spot_Can_{sx:.1f}", spot_prof, segments=20, mat=m_bronze, loc=(sx, -0.34, 6.18), rot=(math.radians(122), 0, 0)))
        lens_prof = [(0.0, 0.42), (0.21, 0.42), (0.18, 0.48), (0.0, 0.48)]
        parts.append(create_lathe_mesh(f"Spot_Lens_{sx:.1f}", lens_prof, segments=20, mat=m_warm_lamp, loc=(sx, -0.34, 6.18), rot=(math.radians(122), 0, 0)))

    out_glb = os.path.join(out_dir, "arena_scoreboard_arch_v12.glb")
    qa_png = os.path.join(qc_dir, "arena-scoreboard-arch-v12-pbr-qa.png")
    return join_and_bake_pbr_glb(
        objects=parts,
        asset_name="Arena_Scoreboard_Arch_v12",
        out_glb_path=out_glb,
        bake_res=bake_res,
        bake_samples=bake_samples,
        center_xy=True,
        qa_sheet_path=qa_png,
        bake_emission=True,
    )


# =============================================================================
# SET 3: vault_security_pedestal_v12.glb
# Altar top Z = 1.28 (exact Trophy rest!), Chef Cat cushion top Z = 0.34
# =============================================================================

def build_vault_security_pedestal(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_obsidian = make_stone_marble_mat("Vault_Obsidian", (32, 38, 52), roughness=0.22)
    m_white_marble = make_stone_marble_mat("Vault_WhiteMarble", (226, 222, 212), roughness=0.26)
    m_gold = make_brushed_metal_mat("Vault_Gold", (250, 200, 58), roughness=0.20, metallic=0.94)
    m_brass = make_brushed_metal_mat("Vault_Brass", (212, 160, 68), roughness=0.28, metallic=0.88)
    m_mahogany = make_wood_mat("Vault_Mahogany", (104, 54, 34), roughness=0.46)
    m_velvet = make_fabric_mat("Vault_VelvetCrimson", (176, 26, 46), roughness=0.82)
    m_parchment = make_fabric_mat("Vault_Parchment", (236, 224, 192), roughness=0.76)

    # 1. Stepped Marble & Brass Central Trophy Altar (Z: 0.00 -> 1.28)
    parts.append(create_beveled_prism("Altar_BaseStep", (2.60, 2.20, 0.18), (0, 0, 0.09), bevel_w=0.03, bevel_segs=2, mat=m_white_marble))
    parts.append(create_beveled_prism("Altar_MidStep", (2.10, 1.75, 0.16), (0, 0, 0.26), bevel_w=0.025, bevel_segs=2, mat=m_obsidian))
    parts.append(create_beveled_prism("Altar_PillarCore", (1.26, 1.26, 0.78), (0, 0, 0.72), bevel_w=0.032, bevel_segs=3, mat=m_obsidian))
    parts.append(create_beveled_prism("Altar_GoldCollar", (1.44, 1.44, 0.08), (0, 0, 1.14), bevel_w=0.02, bevel_segs=2, mat=m_gold))
    parts.append(create_beveled_prism("Altar_TopSlab", (1.50, 1.50, 0.09), (0, 0, 1.225), bevel_w=0.02, bevel_segs=2, mat=m_white_marble))
    # Plush crimson velvet cushion pad atop altar (top Z = 1.285)
    parts.append(create_beveled_prism("Altar_VelvetPad", (1.26, 1.26, 0.03), (0, 0, 1.275), bevel_w=0.012, bevel_segs=2, mat=m_velvet))

    # Front Beveled Brass Inscription Plaque Bezel ("HOLD = LAW" Clue #1 focus!)
    parts.append(create_beveled_prism("Altar_PlaqueFrame", (0.86, 0.06, 0.30), (0, -0.64, 0.76), bevel_w=0.014, bevel_segs=2, mat=m_gold))
    parts.append(create_beveled_prism("Altar_PlaquePlate", (0.76, 0.05, 0.22), (0, -0.665, 0.76), bevel_w=0.008, bevel_segs=2, mat=m_brass))

    # 2. Front-Right Plush Velvet Step Cushion (Chef Cat's Clue #1 Perch! Z top = 0.34)
    parts.append(create_beveled_prism("Cat_PerchPad", (0.72, 0.68, 0.08), (0.88, -0.78, 0.22), bevel_w=0.025, bevel_segs=2, mat=m_velvet))
    parts.append(create_beveled_prism("Cat_PerchTrim", (0.76, 0.72, 0.04), (0.88, -0.78, 0.19), bevel_w=0.012, bevel_segs=2, mat=m_gold))

    # 3. 4 Gilded Brass Velvet-Rope Stanchion Posts + Draped Catmull-Rom Crimson Cords
    post_xy = [(-1.38, -1.16), (1.38, -1.16), (-1.38, 1.16), (1.38, 1.16)]
    post_prof = [
        (0.0, 0.0), (0.16, 0.0), (0.16, 0.04), (0.11, 0.07), (0.04, 0.11),
        (0.036, 0.86), (0.055, 0.90), (0.072, 0.96), (0.055, 1.02), (0.0, 1.05),
    ]
    for idx, (sx, sy) in enumerate(post_xy):
        parts.append(create_lathe_mesh(f"Stanchion_{idx}", post_prof, segments=20, mat=m_gold, loc=(sx, sy, 0.0)))

    # Draped crimson velvet ropes along Left, Right, and Back edges (front stays open for unobstructed camera!)
    rope_pairs = [
        ((-1.38, -1.16), (-1.38, 1.16), "Rope_L"),
        ((1.38, -1.16),  (1.38, 1.16),  "Rope_R"),
        ((-1.38, 1.16),  (1.38, 1.16),  "Rope_Back"),
    ]
    for (x0, y0), (x1, y1), rname in rope_pairs:
        mx, my = (x0 + x1) * 0.5, (y0 + y1) * 0.5
        q1x, q1y = x0 * 0.75 + x1 * 0.25, y0 * 0.75 + y1 * 0.25
        q3x, q3y = x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75
        rope_pts = [
            (x0, y0, 0.88, 0.026),
            (q1x, q1y, 0.70, 0.028),
            (mx, my, 0.62, 0.030),
            (q3x, q3y, 0.70, 0.028),
            (x1, y1, 0.88, 0.026),
        ]
        parts.append(create_tube_along_points(rname, rope_pts, ring_segs=14, mat=m_velvet, smooth_steps=4))

    # 4. Ornate Mahogany Rule-Signing Lectern beside Left Corner (X=-1.18, Y=-0.10)
    parts.append(create_beveled_prism("Lectern_Base", (0.58, 0.54, 0.12), (-1.18, -0.05, 0.24), bevel_w=0.018, bevel_segs=2, mat=m_mahogany))
    parts.append(create_beveled_prism("Lectern_Post", (0.20, 0.20, 0.82), (-1.18, -0.05, 0.70), bevel_w=0.02, bevel_segs=2, mat=m_mahogany))
    parts.append(create_beveled_prism("Lectern_Desk", (0.64, 0.48, 0.06), (-1.18, -0.08, 1.14), rot=(math.radians(22), 0, 0), bevel_w=0.014, bevel_segs=2, mat=m_mahogany))
    # Rulebook scroll sheet resting on slanted lectern
    parts.append(create_beveled_prism("Lectern_Scroll", (0.48, 0.36, 0.025), (-1.18, -0.09, 1.185), rot=(math.radians(22), 0, 0), bevel_w=0.008, bevel_segs=2, mat=m_parchment))

    out_glb = os.path.join(out_dir, "vault_security_pedestal_v12.glb")
    qa_png = os.path.join(qc_dir, "vault-security-pedestal-v12-pbr-qa.png")
    return join_and_bake_pbr_glb(
        objects=parts,
        asset_name="Vault_Security_Pedestal_v12",
        out_glb_path=out_glb,
        bake_res=bake_res,
        bake_samples=bake_samples,
        center_xy=True,
        qa_sheet_path=qa_png,
        bake_emission=False,
    )


def main():
    args = parse_args()
    os.makedirs(args.out_dir, exist_ok=True)
    os.makedirs(args.qc_dir, exist_ok=True)

    results = {}
    results["arena_grand_podium_v12"] = build_arena_grand_podium(args.res, args.samples, args.out_dir, args.qc_dir)
    results["arena_scoreboard_arch_v12"] = build_arena_scoreboard_arch(args.res, args.samples, args.out_dir, args.qc_dir)
    results["vault_security_pedestal_v12"] = build_vault_security_pedestal(args.res, args.samples, args.out_dir, args.qc_dir)

    report_path = os.path.join(args.qc_dir, "bake-report.json")
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)
    print(f"[ALL DONE] Baked 3 v12 Grand Arena sets -> {report_path}", flush=True)


if __name__ == "__main__":
    main()
