#!/usr/bin/env python3
"""
Blender 5.3.1 Headless Cycles PBR Cat-Science Hero Props Baker (v14)
====================================================================
Builds & Cycles-bakes 4 fresh hero storytelling PBR `.glb` assets for
`projects/cat-superpowers-trivia` (Royal Starlight Cat-Science Observatory):
  1. prop_cat_pedestal_v14.glb       - Ornate obsidian-gold circular cat display pedestal + velvet cushion
  2. prop_cat_whisker_gate_v14.glb   - Narrow carved timber arched gate (for liquid-cat / Briggs-stuck gag!)
  3. prop_cat_claw_anatomy_v14.glb   - Sculpted museum display of giant retractable sickle cat claw & paw pad
  4. prop_golden_fish_platter_v14.glb - Ornate royal gold platter piled w/ sculpted grilled salmon & herbs!

Every asset gets 1024x1024 Cycles-baked Albedo + packed ORM + Tangent Normal
(+ Emission where glowing), exact minY == 0.0000 grounding, and 4-panel QA sheets!

Run headless via GitHub Actions (`bake-blender-pbr.yml`):
  blender --background --factory-startup --python scripts/build_v14_cat_trivia_props.py -- --res 1024 --samples 16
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
    ap.add_argument("--samples", type=int, default=16)
    ap.add_argument("--out-dir", default=os.path.join(REPO_ROOT, "assets", "props"))
    ap.add_argument("--qc-dir", default=os.path.join(REPO_ROOT, "export", "qc"))
    return ap.parse_args(argv)


# =============================================================================
# 1. ORNATE OBSIDIAN-GOLD CAT PEDESTAL + VELVET ROYAL CUSHION (Y = 0 -> 1.18)
# =============================================================================

def bake_cat_pedestal(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_marble = make_stone_marble_mat("Ped_Obsidian", (34, 38, 56), roughness=0.26)
    m_gold = make_brushed_metal_mat("Ped_Gold", (248, 198, 56), roughness=0.22, metallic=0.92)
    m_velvet = make_fabric_mat("Ped_VelvetCrimson", (158, 28, 48), roughness=0.78)
    m_glow = make_procedural_pbr_mat(
        "Ped_RuneCyan", (82, 232, 255), (20, 96, 140), (210, 252, 255),
        roughness=0.18, metallic=0.10, noise_scale=12.0, bump_strength=0.04,
        emission_255=(68, 224, 255), emission_strength=0.90,
    )

    # 32-segment lathe marble column & stepped plinth (Z: 0 -> 1.04)
    prof = [
        (0.00, 0.00), (1.02, 0.00), (1.02, 0.14), (0.90, 0.22),
        (0.76, 0.28), (0.64, 0.36), (0.58, 0.54), (0.62, 0.74),
        (0.78, 0.88), (0.92, 0.96), (0.96, 1.04), (0.00, 1.04),
    ]
    parts.append(create_lathe_mesh("Ped_Body", prof, segments=32, mat=m_marble))

    # Gilded trim rings + glowing cyan equatorial rune band
    for rz, rr, rh, mt in ((0.18, 0.96, 0.05, m_gold), (0.54, 0.62, 0.07, m_glow), (0.96, 0.97, 0.06, m_gold)):
        parts.append(create_lathe_mesh(
            f"Ped_Ring_{rz:.2f}",
            [(rr - 0.04, 0.0), (rr, 0.0), (rr + 0.02, rh * 0.5), (rr, rh), (rr - 0.04, rh)],
            segments=32, mat=mt, loc=(0, 0, rz),
        ))

    # Plush royal velvet cat cushion resting squarely atop (Z: 1.04 -> 1.24)
    cush_prof = [
        (0.00, 1.04), (0.80, 1.04), (0.85, 1.10), (0.82, 1.18),
        (0.68, 1.23), (0.35, 1.25), (0.00, 1.24),
    ]
    parts.append(create_lathe_mesh("Ped_Cushion", cush_prof, segments=32, mat=m_velvet))
    # 4 Golden corner tassels on cushion
    for i in range(4):
        a = i * math.pi * 0.5 + math.pi * 0.25
        parts.append(create_lathe_mesh(
            f"Tassel_{i}", [(0.0, 0.0), (0.07, 0.03), (0.08, 0.08), (0.04, 0.13), (0.0, 0.14)],
            segments=16, mat=m_gold, loc=(math.cos(a) * 0.84, math.sin(a) * 0.84, 1.06),
        ))

    return join_and_bake_pbr_glb(
        parts, "Prop_Cat_Pedestal_v14",
        os.path.join(out_dir, "prop_cat_pedestal_v14.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_cat_pedestal_v14-qa.png"),
        bake_emission=True,
    )


# =============================================================================
# 2. NARROW ARCHED WHISKER GATE (LIQUID CAT vs STUCK KNIGHT GAG!)
# =============================================================================

def bake_whisker_gate(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_oak = make_wood_mat("Gate_Oak", (102, 62, 36), roughness=0.58)
    m_dk = make_wood_mat("Gate_DarkOak", (64, 38, 22), roughness=0.64)
    m_brass = make_brushed_metal_mat("Gate_Brass", (236, 184, 62), roughness=0.28, metallic=0.86)

    # Wide wooden base footplates + thick outer frame leaving a narrow 1.15m x 1.50m cat arch!
    for sx in (-1.15, 1.15):
        parts.append(create_beveled_prism(f"Foot_{sx:.1f}", (0.55, 0.95, 0.18), (sx, 0, 0.09), bevel_w=0.025, bevel_segs=2, mat=m_dk))
        parts.append(create_beveled_prism(f"Post_{sx:.1f}", (0.48, 0.42, 2.70), (sx, 0, 1.44), bevel_w=0.03, bevel_segs=2, mat=m_oak))
    # Thick upper timber lintel & arch cutout sides (leaving inner clear passage x in [-0.58, +0.58], z in [0, 1.55]!)
    parts.append(create_beveled_prism("Lintel_Main", (2.95, 0.48, 0.95), (0, 0, 2.38), bevel_w=0.03, bevel_segs=3, mat=m_oak))
    parts.append(create_beveled_prism("Crown_Cap", (3.20, 0.62, 0.20), (0, 0, 2.94), bevel_w=0.03, bevel_segs=2, mat=m_dk))
    # Inner jamb cheek plates narrowing passage cleanly to cat width
    for sx in (-0.76, 0.76):
        parts.append(create_beveled_prism(f"Cheek_{sx:.1f}", (0.34, 0.36, 1.78), (sx, 0, 1.00), bevel_w=0.025, bevel_segs=2, mat=m_dk))
    # Carved brass whisker-ruler markings along the inner arch!
    parts.append(create_beveled_prism("Ruler_Bar", (1.28, 0.06, 0.09), (0, -0.22, 1.98), bevel_w=0.012, bevel_segs=2, mat=m_brass))
    for rx in (-0.54, -0.27, 0.0, 0.27, 0.54):
        parts.append(create_beveled_prism(f"Tick_{rx:.2f}", (0.04, 0.07, 0.16), (rx, -0.23, 1.94), bevel_w=0.008, bevel_segs=1, mat=m_brass))

    return join_and_bake_pbr_glb(
        parts, "Prop_Cat_Whisker_Gate_v14",
        os.path.join(out_dir, "prop_cat_whisker_gate_v14.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_cat_whisker_gate_v14-qa.png"),
    )


# =============================================================================
# 3. RETRACTABLE CAT CLAW & PAW ANATOMY SCULPTURE (MUSEUM DISPLAY!)
# =============================================================================

def bake_claw_anatomy(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_base = make_stone_marble_mat("Claw_Base", (36, 42, 58), roughness=0.28)
    m_gold = make_brushed_metal_mat("Claw_Brass", (242, 192, 60), roughness=0.24, metallic=0.88)
    m_ivory = make_procedural_pbr_mat("Claw_Ivory", (246, 240, 224), (178, 162, 138), (255, 252, 244), roughness=0.22, noise_scale=16.0, bump_strength=0.08)
    m_fur = make_fabric_mat("Claw_OrangeFur", (226, 136, 56), roughness=0.76)
    m_pad = make_procedural_pbr_mat("Claw_PinkPad", (236, 148, 158), (178, 86, 98), (252, 192, 200), roughness=0.52, noise_scale=18.0, bump_strength=0.14)

    # Round museum stand
    parts.append(create_lathe_mesh("Stand", [(0.0, 0.0), (0.68, 0.0), (0.64, 0.16), (0.52, 0.22), (0.12, 0.24), (0.12, 0.56), (0.0, 0.56)], segments=28, mat=m_base))
    parts.append(create_lathe_mesh("StandRing", [(0.50, 0.0), (0.56, 0.0), (0.56, 0.05), (0.50, 0.05)], segments=28, mat=m_gold, loc=(0, 0, 0.20)))

    # Sculpted rounded cat toe/paw cushion + pink paw pad!
    parts.append(create_beveled_prism("Paw_Knuckle", (0.72, 0.84, 0.56), (0, 0.06, 0.84), bevel_w=0.18, bevel_segs=3, mat=m_fur))
    parts.append(create_beveled_prism("Paw_Pad", (0.52, 0.56, 0.16), (0, 0.08, 0.56), bevel_w=0.06, bevel_segs=2, mat=m_pad))

    # Sweeping razor-sharp ivory sickle claw curving dramatically forward out of the paw!
    claw_pts = [
        (0.0, 0.12, 0.90, 0.14),
        (0.0, -0.22, 1.06, 0.12),
        (0.0, -0.58, 1.02, 0.085),
        (0.0, -0.84, 0.82, 0.045),
        (0.0, -0.96, 0.58, 0.012),
    ]
    parts.append(create_tube_along_points("Retractable_Claw", claw_pts, ring_segs=24, mat=m_ivory, smooth_steps=6))

    # Golden mechanical pivot spring ring illustrating the retractable tendon!
    parts.append(create_lathe_mesh("Tendon_Pivot", [(0.0, 0.0), (0.14, 0.0), (0.14, 0.82), (0.0, 0.82)], segments=20, mat=m_gold, loc=(-0.41, 0.05, 0.86), rot=(0, math.radians(90), 0)))

    return join_and_bake_pbr_glb(
        parts, "Prop_Cat_Claw_Anatomy_v14",
        os.path.join(out_dir, "prop_cat_claw_anatomy_v14.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_cat_claw_anatomy_v14-qa.png"),
    )


# =============================================================================
# 4. ROYAL GOLDEN SALMON FEAST PLATTER (HILARIOUS CLIMAX PAYOFF PROP!)
# =============================================================================

def bake_golden_fish_platter(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_gold = make_brushed_metal_mat("Feast_Gold", (252, 204, 54), roughness=0.18, metallic=0.94)
    m_salmon = make_procedural_pbr_mat("Feast_Salmon", (242, 118, 76), (176, 66, 36), (255, 178, 134), roughness=0.32, noise_scale=18.0, bump_strength=0.14)
    m_skin = make_procedural_pbr_mat("Feast_FishSilver", (166, 186, 206), (92, 108, 128), (228, 238, 248), roughness=0.28, metallic=0.35, noise_scale=22.0, bump_strength=0.16)
    m_herb = make_fabric_mat("Feast_Herbs", (56, 162, 74), roughness=0.68)
    m_lemon = make_procedural_pbr_mat("Feast_Lemon", (252, 224, 62), (196, 164, 28), (255, 244, 148), roughness=0.42, noise_scale=20.0, bump_strength=0.12)

    # Ornate scalloped royal gold platter (Z: 0 -> 0.14)
    plat_prof = [(0.0, 0.0), (0.68, 0.0), (0.82, 0.06), (0.94, 0.14), (0.90, 0.16), (0.76, 0.09), (0.0, 0.08)]
    parts.append(create_lathe_mesh("GoldPlatter", plat_prof, segments=32, mat=m_gold))

    # 3 Sculpted Whole Royal Grilled Salmon resting on platter!
    fish_specs = [
        (0.0,  0.00, 0.22, 0.0, 1.05),
        (-0.18, 0.24, 0.20, 0.32, 0.88),
        ( 0.16, -0.24, 0.20, -0.28, 0.88),
    ]
    for fi, (fx, fy, fz, frot, sc) in enumerate(fish_specs):
        ca, sa = math.cos(frot), math.sin(frot)
        def _pt(lx, ly, lz, r):
            return (fx + lx * ca - ly * sa, fy + lx * sa + ly * ca, fz + lz, r * sc)
        body_pts = [
            _pt(-0.56 * sc, 0.0, 0.02, 0.04),
            _pt(-0.34 * sc, 0.0, 0.04, 0.14),
            _pt( 0.00,      0.0, 0.05, 0.18),
            _pt( 0.32 * sc, 0.0, 0.03, 0.12),
            _pt( 0.54 * sc, 0.0, 0.02, 0.04),
        ]
        parts.append(create_tube_along_points(f"Salmon_{fi}", body_pts, ring_segs=20, mat=m_salmon if fi == 0 else m_skin, smooth_steps=5))
        # Forked fish tail fin
        parts.append(create_beveled_prism(f"Tail_{fi}", (0.20 * sc, 0.04, 0.22 * sc), (fx + 0.62 * sc * ca, fy + 0.62 * sc * sa, fz + 0.04), rot=(0, 0, frot), bevel_w=0.012, bevel_segs=2, mat=m_gold))

    # Garnish herbs & golden lemon slices around rim!
    for i in range(6):
        a = (i / 6.0) * math.tau
        parts.append(create_beveled_prism(f"Herb_{i}", (0.14, 0.14, 0.08), (math.cos(a) * 0.56, math.sin(a) * 0.56, 0.13), rot=(0.2, 0.1, a), bevel_w=0.03, bevel_segs=2, mat=m_herb))
        if i % 2 == 0:
            parts.append(create_lathe_mesh(f"Lemon_{i}", [(0.0, 0.0), (0.11, 0.0), (0.11, 0.04), (0.0, 0.04)], segments=20, mat=m_lemon, loc=(math.cos(a + 0.35) * 0.48, math.sin(a + 0.35) * 0.48, 0.12)))

    return join_and_bake_pbr_glb(
        parts, "Prop_Golden_Fish_Platter_v14",
        os.path.join(out_dir, "prop_golden_fish_platter_v14.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_golden_fish_platter_v14-qa.png"),
    )


def main():
    args = parse_args()
    os.makedirs(args.out_dir, exist_ok=True)
    os.makedirs(args.qc_dir, exist_ok=True)

    bakers = [
        ("prop_cat_pedestal_v14", bake_cat_pedestal),
        ("prop_cat_whisker_gate_v14", bake_whisker_gate),
        ("prop_cat_claw_anatomy_v14", bake_claw_anatomy),
        ("prop_golden_fish_platter_v14", bake_golden_fish_platter),
    ]

    report = {}
    for key, fn in bakers:
        print(f"\n================ BAKING {key} ================", flush=True)
        report[key] = fn(args.res, args.samples, args.out_dir, args.qc_dir)

    report_path = os.path.join(args.qc_dir, "bake-report.json")
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    print(f"\n[DONE] All 4 Cat-Science Hero Props baked -> {report_path}", flush=True)


if __name__ == "__main__":
    main()
