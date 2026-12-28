#!/usr/bin/env python3
"""
First v12 Cycles PBR-Baked Studio Hero Prop:
  spinblox_championship_trophy_v12.glb
=============================================================================
Demonstrates our new `blender-headless-pbr-baker` skill end-to-end:
  - 32-segment lathe-turned gilded Championship Chalice with fluted pedestal
  - Twin swept S-curve scroll handles (parallel-transport tubes, 20-seg rings)
  - Tiered dark mahogany wood + polished obsidian marble base + brass plaque
  - Crowned with 3 beveled Spin Blox tetromino gems (cyan I-bar, gold O-cube, violet T-block)
  - 1024x1024 Cycles-baked Albedo + packed ORM (AO/Roughness/Metallic) + Normal maps!
  - Automated 4-panel Cycles turnaround & PBR map QA sheet!

Run headless:
  blender --background --factory-startup --python scripts/demo_bake_trophy_v12.py -- --res 1024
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


def build_championship_trophy_v12(bake_res=1024, bake_samples=16, out_dir=None, qc_dir=None):
    clear_scene()
    parts = []

    # Rich Cycles Procedural Materials (each bakes AO crevices + Pointiness edge wear + grain + bump!)
    m_gold = make_brushed_metal_mat("Trophy_Gold", (250, 198, 56), roughness=0.20, metallic=0.94)
    m_brass = make_brushed_metal_mat("Trophy_BrassPlaque", (226, 174, 72), roughness=0.28, metallic=0.88)
    m_marble = make_stone_marble_mat("Trophy_Marble", (34, 40, 54), roughness=0.24)
    m_mahogany = make_wood_mat("Trophy_Mahogany", (102, 52, 32), roughness=0.48)
    m_cyan_gem = make_procedural_pbr_mat(
        "Trophy_CyanBlock", (48, 224, 255), (14, 96, 140), (195, 250, 255),
        roughness=0.14, rough_var=0.06, metallic=0.15, noise_scale=16.0, bump_strength=0.08,
        emission_255=(42, 218, 255), emission_strength=0.65,
    )
    m_violet_gem = make_procedural_pbr_mat(
        "Trophy_VioletBlock", (178, 74, 255), (68, 22, 128), (235, 190, 255),
        roughness=0.16, rough_var=0.06, metallic=0.15, noise_scale=16.0, bump_strength=0.08,
        emission_255=(168, 62, 255), emission_strength=0.55,
    )
    m_coral_gem = make_procedural_pbr_mat(
        "Trophy_CoralBlock", (255, 86, 118), (120, 22, 46), (255, 200, 212),
        roughness=0.16, rough_var=0.06, metallic=0.15, noise_scale=16.0, bump_strength=0.08,
        emission_255=(255, 76, 112), emission_strength=0.55,
    )

    # 1. Stepped Dark Mahogany & Obsidian Marble Pedestal (Z: 0.00 -> 0.56)
    parts.append(create_beveled_prism("Base_MahoganyBottom", (1.28, 1.28, 0.16), (0, 0, 0.08), bevel_w=0.025, bevel_segs=3, mat=m_mahogany))
    parts.append(create_beveled_prism("Base_GoldTrimLower", (1.16, 1.16, 0.05), (0, 0, 0.18), bevel_w=0.012, bevel_segs=2, mat=m_gold))
    parts.append(create_beveled_prism("Base_MarblePlinth", (1.06, 1.06, 0.30), (0, 0, 0.35), bevel_w=0.025, bevel_segs=3, mat=m_marble))
    parts.append(create_beveled_prism("Base_GoldTrimUpper", (1.12, 1.12, 0.06), (0, 0, 0.52), bevel_w=0.014, bevel_segs=2, mat=m_gold))

    # Front engraved brass championship nameplate + 4 corner rivets
    parts.append(create_beveled_prism("Base_Plaque", (0.70, 0.05, 0.19), (0, -0.535, 0.35), bevel_w=0.010, bevel_segs=2, mat=m_brass))
    for sx in (-0.30, 0.30):
        for sz in (0.285, 0.415):
            parts.append(create_lathe_mesh(
                f"Plaque_Rivet_{sx:.1f}_{sz:.1f}",
                [(0.0, 0.0), (0.018, 0.0), (0.018, 0.016), (0.008, 0.024), (0.0, 0.025)],
                segments=16, mat=m_gold, loc=(sx, -0.56, sz), rot=(math.radians(90), 0, 0),
            ))

    # 2. 32-Segment Lathe-Turned Gilded Championship Chalice (Z: 0.54 -> 2.15)
    chalice_profile = [
        (0.00, 0.54),
        (0.46, 0.54),
        (0.46, 0.60),
        (0.40, 0.65),
        (0.30, 0.72),
        (0.18, 0.80),
        (0.14, 0.92),
        (0.21, 1.02),  # decorative stem knop ring
        (0.23, 1.06),
        (0.20, 1.10),
        (0.13, 1.18),
        (0.16, 1.28),
        (0.28, 1.38),  # chalice belly begins
        (0.44, 1.52),
        (0.55, 1.72),
        (0.60, 1.94),
        (0.65, 2.08),  # rolled crown lip
        (0.66, 2.13),
        (0.62, 2.16),
        (0.56, 2.14),  # inner hollow rim!
        (0.51, 1.96),
        (0.42, 1.66),
        (0.24, 1.44),
        (0.00, 1.38),
    ]
    parts.append(create_lathe_mesh("Chalice_Body", chalice_profile, segments=32, mat=m_gold, cap_ends=False))

    # 12 Fluted Gold Ribs hugging the lower chalice belly for rich AO crevices!
    for i in range(12):
        ang = (2.0 * math.pi * i) / 12.0
        ca, sa = math.cos(ang), math.sin(ang)
        rib_pts = [
            (ca * 0.25, sa * 0.25, 1.36, 0.024),
            (ca * 0.37, sa * 0.37, 1.46, 0.030),
            (ca * 0.47, sa * 0.47, 1.58, 0.028),
            (ca * 0.54, sa * 0.54, 1.72, 0.020),
        ]
        parts.append(create_tube_along_points(f"Chalice_Rib_{i}", rib_pts, ring_segs=14, mat=m_gold))

    # 3. Twin Swept S-Curve Scroll Handles (left & right, smooth 20-segment rings)
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        handle_pts = [
            (side * 0.56, 0.0, 2.02, 0.044),
            (side * 0.80, 0.0, 2.06, 0.046),
            (side * 0.96, 0.0, 1.92, 0.042),
            (side * 0.94, 0.0, 1.68, 0.038),
            (side * 0.78, 0.0, 1.46, 0.035),
            (side * 0.56, 0.0, 1.38, 0.036),
            (side * 0.34, 0.0, 1.40, 0.038),
        ]
        parts.append(create_tube_along_points(f"Handle_{sname}", handle_pts, ring_segs=20, mat=m_gold))
        # Handle accent bead
        parts.append(create_lathe_mesh(
            f"Handle_Curl_{sname}",
            [(0.0, -0.055), (0.048, -0.032), (0.060, 0.0), (0.048, 0.032), (0.0, 0.055)],
            segments=18, mat=m_brass, loc=(side * 0.97, 0.0, 1.88),
        ))

    # 4. Crown of Iconic Beveled Spin Blox Tetromino Gems rising boldly above the cup rim!
    # Center-back Violet T-piece (4 beveled cubes crowning the center)
    t_coords = [(-0.155, 0.04, 2.22), (0.0, 0.04, 2.22), (0.155, 0.04, 2.22), (0.0, 0.04, 2.375)]
    for idx, (tx, ty, tz) in enumerate(t_coords):
        parts.append(create_beveled_prism(f"Gem_T_{idx}", (0.15, 0.15, 0.15), (tx, ty, tz), rot=(0.06, -0.05, 0.12), bevel_w=0.022, bevel_segs=3, mat=m_violet_gem))

    # Diagonal Cyan I-bar rising heroically on the right
    for idx in range(4):
        z = 2.08 + idx * 0.148
        x = 0.24 + idx * 0.048
        parts.append(create_beveled_prism(f"Gem_I_{idx}", (0.14, 0.14, 0.14), (x, -0.08, z), rot=(-0.08, -0.24, 0.16), bevel_w=0.020, bevel_segs=3, mat=m_cyan_gem))

    # Front-left Coral L-cluster emerging prominently on the left
    l_coords = [(-0.26, -0.10, 2.12), (-0.26, -0.10, 2.265), (-0.115, -0.12, 2.12)]
    for idx, (lx, ly, lz) in enumerate(l_coords):
        parts.append(create_beveled_prism(f"Gem_L_{idx}", (0.14, 0.14, 0.14), (lx, ly, lz), rot=(0.10, 0.20, -0.14), bevel_w=0.020, bevel_segs=3, mat=m_coral_gem))

    out_glb = os.path.join(out_dir, "spinblox_championship_trophy_v12.glb")
    qa_png = os.path.join(qc_dir, "trophy-v12-pbr-qa.png")

    stats = join_and_bake_pbr_glb(
        objects=parts,
        asset_name="SpinBlox_Championship_Trophy_v12",
        out_glb_path=out_glb,
        bake_res=bake_res,
        bake_samples=bake_samples,
        center_xy=True,
        qa_sheet_path=qa_png,
        bake_emission=True,
    )

    report_path = os.path.join(qc_dir, "bake-report.json")
    os.makedirs(qc_dir, exist_ok=True)
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(stats, f, indent=2)
    print(f"[Done] Report written -> {report_path}")


if __name__ == "__main__":
    args = parse_args()
    build_championship_trophy_v12(
        bake_res=args.res,
        bake_samples=args.samples,
        out_dir=args.out_dir,
        qc_dir=args.qc_dir,
    )
