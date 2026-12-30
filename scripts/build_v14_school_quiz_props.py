#!/usr/bin/env python3
"""
Blender 5.3.1 Headless Cycles PBR School Classroom Props Baker (v14)
====================================================================
Builds & Cycles-bakes 7 physically exact classroom hero props for
`projects/always-answer-c` (ZERO magic, ZERO float, ZERO clipping!):
  1. prop_school_desk_v14.glb           - Exact DeskUndersideY=2.080, DeskTopY=2.240, 2.70m inner leg clearance!
  2. prop_school_chair_v14.glb          - Exact ChairSeatTopY=1.040 (matches seated R6 thighs!), backrest Z=-0.68!
  3. prop_pink_eraser_v14.glb           - Chunky beveled pink rubber block eraser w/ paper sleeve (minY=0.0000)!
  4. prop_yellow_pencil_v14.glb         - Sculpted hexagonal #2 yellow cedar pencil w/ brass ferrule & graphite tip!
  5. prop_school_textbook_v14.glb       - Cloth-bound royal-blue hardcover textbook w/ cream pages & gold spine!
  6. prop_school_backpack_v14.glb       - Chunky canvas school backpack w/ pockets & straps (FloorY=0.0000)!
  7. prop_teacher_podium_globe_v14.glb  - Oak teacher lectern (PodiumTopY=2.600) + brass-mounted Earth globe + red apple!

Every asset gets 1024x1024 Cycles-baked Albedo + packed ORM + Tangent Normal,
exact minY == 0.0000 grounding, and 4-panel Cycles turnaround QA sheets!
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
    make_fabric_mat,
    make_procedural_pbr_mat,
    create_lathe_mesh,
    create_beveled_prism,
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
# 1. SCHOOL DESK — EXACT DeskUndersideY = 2.080, DeskTopY = 2.240 (minZ = 0.000)
# =============================================================================

def bake_school_desk(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_oak = make_wood_mat("Desk_VarnishedOak", (184, 132, 78), roughness=0.38)
    m_steel = make_brushed_metal_mat("Desk_SlateSteel", (72, 78, 92), roughness=0.36, metallic=0.78)
    m_rubber = make_procedural_pbr_mat("Desk_RubberFoot", (34, 36, 42), (18, 20, 24), (62, 66, 76), roughness=0.72)
    m_brass = make_brushed_metal_mat("Desk_HookBrass", (228, 182, 62), roughness=0.28, metallic=0.88)

    # 4 Tubular steel legs at X=±1.44 (2.70m wide inner clearance for seated R6 student!), Y=±0.62
    for sx in (-1.44, 1.44):
        for sy in (-0.62, 0.62):
            # Rubber floor cap (Z: 0.00 -> 0.08) + steel leg post (Z: 0.08 -> 2.08)
            parts.append(create_lathe_mesh(
                f"Foot_{sx:.1f}_{sy:.1f}",
                [(0.0, 0.0), (0.085, 0.0), (0.085, 0.08), (0.068, 0.09), (0.0, 0.09)],
                segments=20, mat=m_rubber, loc=(sx, sy, 0.0),
            ))
            parts.append(create_lathe_mesh(
                f"Leg_{sx:.1f}_{sy:.1f}",
                [(0.0, 0.08), (0.065, 0.08), (0.065, 2.08), (0.0, 2.08)],
                segments=20, mat=m_steel, loc=(sx, sy, 0.0),
            ))
        # Side floor stabilizer rail & upper frame rail (strictly at X=±1.44, zero knee obstruction!)
        parts.append(create_beveled_prism(f"SideLow_{sx:.1f}", (0.09, 1.24, 0.09), (sx, 0.0, 0.36), bevel_w=0.015, bevel_segs=2, mat=m_steel))
        parts.append(create_beveled_prism(f"SideTop_{sx:.1f}", (0.10, 1.32, 0.10), (sx, 0.0, 2.03), bevel_w=0.015, bevel_segs=2, mat=m_steel))

    # Rear steel modesty crossbar near front edge of desk (Y = -0.62 in Blender -> +Z front in Three.js, high at Z=1.96, clear of knees!)
    parts.append(create_beveled_prism("FrontCrossbar", (2.88, 0.08, 0.12), (0.0, -0.62, 1.98), bevel_w=0.015, bevel_segs=2, mat=m_steel))
    # Brass side backpack hook on left leg
    parts.append(create_beveled_prism("BagHook", (0.14, 0.06, 0.16), (-1.53, 0.0, 1.72), bevel_w=0.015, bevel_segs=2, mat=m_brass))

    # Solid beveled varnished oak tabletop slab: EXACT Z = 2.080 -> 2.240 (height=0.160, center=2.160!)
    # Width X = 3.10 (-1.55..+1.55), Depth Y = 1.56 (-0.78..+0.78)
    parts.append(create_beveled_prism("Desktop_Oak", (3.10, 1.56, 0.16), (0.0, 0.0, 2.16), bevel_w=0.028, bevel_segs=3, mat=m_oak))

    return join_and_bake_pbr_glb(
        parts, "Prop_School_Desk_v14",
        os.path.join(out_dir, "prop_school_desk_v14.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_school_desk_v14-qa.png"),
        center_xy=False,
    )


# =============================================================================
# 2. SCHOOL CHAIR — EXACT ChairSeatTopY = 1.040, Backrest at Three.js Z = -0.68
# =============================================================================

def bake_school_chair(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_birch = make_wood_mat("Chair_Birch", (196, 146, 92), roughness=0.42)
    m_steel = make_brushed_metal_mat("Chair_Steel", (68, 74, 88), roughness=0.36, metallic=0.80)
    m_rubber = make_procedural_pbr_mat("Chair_Rubber", (32, 34, 40), (16, 18, 22), (58, 62, 70), roughness=0.72)

    # 4 Steel chair legs (Z: 0.00 -> 0.94)
    for sx in (-0.86, 0.86):
        for sy in (-0.52, 0.56):
            parts.append(create_lathe_mesh(
                f"CFoot_{sx:.1f}_{sy:.1f}",
                [(0.0, 0.0), (0.075, 0.0), (0.075, 0.07), (0.058, 0.08), (0.0, 0.08)],
                segments=18, mat=m_rubber, loc=(sx, sy, 0.0),
            ))
            parts.append(create_lathe_mesh(
                f"CLeg_{sx:.1f}_{sy:.1f}",
                [(0.0, 0.07), (0.055, 0.07), (0.055, 0.95), (0.0, 0.95)],
                segments=18, mat=m_steel, loc=(sx, sy, 0.0),
            ))
        # Side brace + backrest steel upright at Blender Y = +0.72 (-> Three.js Z = -0.72, clear behind student torso at Z=-0.52!)
        parts.append(create_beveled_prism(f"CBrace_{sx:.1f}", (0.07, 1.08, 0.07), (sx, 0.02, 0.42), bevel_w=0.012, bevel_segs=2, mat=m_steel))
        parts.append(create_beveled_prism(f"CBackPost_{sx:.1f}", (0.08, 0.08, 1.98), (sx, 0.72, 1.92), bevel_w=0.014, bevel_segs=2, mat=m_steel))

    # Birch plywood seat slab: EXACT Z = 0.940 -> 1.040 (center=0.990, height=0.100!)
    parts.append(create_beveled_prism("Chair_Seat", (1.96, 1.24, 0.10), (0.0, 0.02, 0.99), bevel_w=0.024, bevel_segs=3, mat=m_birch))
    # Contoured birch backrest slat: front surface at Blender Y = +0.68 (-> Three.js Z = -0.68, 0.16m clear of torso!)
    parts.append(create_beveled_prism("Chair_Backrest", (1.94, 0.10, 0.88), (0.0, 0.73, 2.50), bevel_w=0.024, bevel_segs=3, mat=m_birch))

    return join_and_bake_pbr_glb(
        parts, "Prop_School_Chair_v14",
        os.path.join(out_dir, "prop_school_chair_v14.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_school_chair_v14-qa.png"),
        center_xy=False,
    )


# =============================================================================
# 3. CHUNKY PINK BLOCK ERASER W/ PAPER SLEEVE (KEY TWIST PROP, minY = 0.0000!)
# =============================================================================

def bake_pink_eraser(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_pink = make_procedural_pbr_mat("Eraser_PinkRubber", (246, 134, 158), (198, 76, 108), (255, 186, 202), roughness=0.68, noise_scale=28.0, bump_strength=0.10)
    m_sleeve = make_procedural_pbr_mat("Eraser_SleeveBlue", (52, 114, 198), (32, 74, 142), (108, 166, 238), roughness=0.46, noise_scale=14.0, bump_strength=0.05)
    m_band = make_procedural_pbr_mat("Eraser_WhiteBand", (246, 246, 244), (212, 212, 208), (255, 255, 255), roughness=0.48)

    # Classic school pink rubber block resting flat (Z: 0.00 -> 0.14)
    parts.append(create_beveled_prism("Eraser_Rubber", (0.42, 0.22, 0.14), (0.0, 0.0, 0.07), bevel_w=0.022, bevel_segs=3, mat=m_pink))
    # Cardboard sleeve wrapping middle section (Z: 0.00 -> 0.146)
    parts.append(create_beveled_prism("Eraser_Sleeve", (0.24, 0.236, 0.146), (0.02, 0.0, 0.073), bevel_w=0.012, bevel_segs=2, mat=m_sleeve))
    parts.append(create_beveled_prism("Eraser_Stripe", (0.12, 0.242, 0.150), (0.02, 0.0, 0.075), bevel_w=0.008, bevel_segs=2, mat=m_band))

    return join_and_bake_pbr_glb(
        parts, "Prop_Pink_Eraser_v14",
        os.path.join(out_dir, "prop_pink_eraser_v14.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_pink_eraser_v14-qa.png"),
    )


# =============================================================================
# 4. HEXAGONAL #2 YELLOW CEDAR PENCIL (SCULPTED GRAPHITE TIP + BRASS FERRULE!)
# =============================================================================

def bake_yellow_pencil(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_yellow = make_procedural_pbr_mat("Pencil_YellowLacquer", (246, 192, 34), (198, 140, 14), (255, 224, 96), roughness=0.28, noise_scale=12.0, bump_strength=0.04)
    m_wood = make_wood_mat("Pencil_CedarCone", (218, 174, 128), roughness=0.58)
    m_lead = make_procedural_pbr_mat("Pencil_Graphite", (36, 38, 44), (18, 20, 24), (82, 86, 98), roughness=0.26, metallic=0.45)
    m_brass = make_brushed_metal_mat("Pencil_Ferrule", (226, 186, 72), roughness=0.24, metallic=0.90)
    m_pink = make_procedural_pbr_mat("Pencil_TipEraser", (244, 132, 152), (196, 82, 106), (255, 182, 196), roughness=0.68)

    # Built vertically along Z: tip at Z = 0.0000 (graphite point!), body up to Z = 1.12!
    # That makes gripping & touching exact paper surface Y = 2.244 effortless!
    parts.append(create_lathe_mesh("GraphiteTip", [(0.0, 0.0), (0.018, 0.065), (0.0, 0.065)], segments=16, mat=m_lead))
    parts.append(create_lathe_mesh("WoodCone", [(0.0, 0.065), (0.018, 0.065), (0.048, 0.22), (0.0, 0.22)], segments=18, mat=m_wood))
    parts.append(create_lathe_mesh("HexShaft", [(0.0, 0.22), (0.048, 0.22), (0.048, 0.94), (0.0, 0.94)], segments=6, mat=m_yellow))
    parts.append(create_lathe_mesh("BrassFerrule", [(0.0, 0.94), (0.050, 0.94), (0.050, 1.04), (0.0, 1.04)], segments=24, mat=m_brass))
    parts.append(create_lathe_mesh("TipEraser", [(0.0, 1.04), (0.047, 1.04), (0.047, 1.11), (0.036, 1.13), (0.0, 1.13)], segments=20, mat=m_pink))

    return join_and_bake_pbr_glb(
        parts, "Prop_Yellow_Pencil_v14",
        os.path.join(out_dir, "prop_yellow_pencil_v14.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_yellow_pencil_v14-qa.png"),
    )


# =============================================================================
# 5. HARDCOVER SCHOOL TEXTBOOK (FLAT OR PROPPED UPRIGHT SHIELD, minY = 0.0000!)
# =============================================================================

def bake_school_textbook(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_cover = make_fabric_mat("Book_RoyalCloth", (36, 74, 146), roughness=0.62)
    m_gold = make_brushed_metal_mat("Book_GoldFoil", (244, 198, 62), roughness=0.24, metallic=0.88)
    m_pages = make_procedural_pbr_mat("Book_CreamPages", (242, 234, 212), (202, 188, 158), (255, 250, 238), roughness=0.72, noise_scale=24.0, bump_strength=0.14)

    # Thick hardcover schoolbook resting flat (Z: 0.00 -> 0.20, X: 0.86, Y: 1.08)
    parts.append(create_beveled_prism("Cover_Bot", (0.86, 1.08, 0.035), (0.0, 0.0, 0.018), bevel_w=0.008, bevel_segs=2, mat=m_cover))
    parts.append(create_beveled_prism("PageBlock", (0.78, 1.00, 0.135), (0.02, 0.0, 0.100), bevel_w=0.006, bevel_segs=2, mat=m_pages))
    parts.append(create_beveled_prism("Cover_Top", (0.86, 1.08, 0.035), (0.0, 0.0, 0.182), bevel_w=0.008, bevel_segs=2, mat=m_cover))
    parts.append(create_beveled_prism("Spine", (0.06, 1.08, 0.20), (-0.42, 0.0, 0.10), bevel_w=0.018, bevel_segs=3, mat=m_cover))
    # Gold title emblem on front cover & spine ribs
    parts.append(create_beveled_prism("GoldEmblem", (0.48, 0.18, 0.012), (0.04, 0.22, 0.202), bevel_w=0.004, bevel_segs=1, mat=m_gold))
    parts.append(create_beveled_prism("GoldBorder", (0.62, 0.04, 0.010), (0.04, -0.26, 0.202), bevel_w=0.003, bevel_segs=1, mat=m_gold))

    return join_and_bake_pbr_glb(
        parts, "Prop_School_Textbook_v14",
        os.path.join(out_dir, "prop_school_textbook_v14.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_school_textbook_v14-qa.png"),
    )


# =============================================================================
# 6. CHUNKY CANVAS SCHOOL BACKPACK (GROUNDED AT FloorY = 0.0000!)
# =============================================================================

def bake_school_backpack(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_canvas = make_fabric_mat("Bag_CrimsonCanvas", (176, 46, 56), roughness=0.76)
    m_trim = make_fabric_mat("Bag_LeatherBase", (96, 58, 34), roughness=0.62)
    m_zip = make_brushed_metal_mat("Bag_BrassZip", (236, 192, 66), roughness=0.28, metallic=0.86)

    # Reinforced leather base + chunky rounded main bag + front zipper pouch + top handle!
    parts.append(create_beveled_prism("Bag_Base", (0.98, 0.62, 0.24), (0.0, 0.0, 0.12), bevel_w=0.06, bevel_segs=3, mat=m_trim))
    parts.append(create_beveled_prism("Bag_Main", (0.96, 0.58, 1.16), (0.0, 0.0, 0.78), bevel_w=0.14, bevel_segs=3, mat=m_canvas))
    parts.append(create_beveled_prism("Bag_Pocket", (0.72, 0.24, 0.56), (0.0, -0.34, 0.44), bevel_w=0.06, bevel_segs=3, mat=m_canvas))
    parts.append(create_beveled_prism("Bag_Zipper", (0.62, 0.04, 0.05), (0.0, -0.45, 0.64), bevel_w=0.01, bevel_segs=1, mat=m_zip))
    parts.append(create_beveled_prism("Bag_Handle", (0.34, 0.10, 0.18), (0.0, 0.04, 1.42), bevel_w=0.03, bevel_segs=2, mat=m_trim))

    return join_and_bake_pbr_glb(
        parts, "Prop_School_Backpack_v14",
        os.path.join(out_dir, "prop_school_backpack_v14.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_school_backpack_v14-qa.png"),
    )


# =============================================================================
# 7. TEACHER OAK LECTERN + BRASS EARTH GLOBE + RED APPLE (minY = 0.0000!)
# =============================================================================

def bake_teacher_podium(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_oak = make_wood_mat("Pod_WarmOak", (138, 86, 48), roughness=0.52)
    m_dk = make_wood_mat("Pod_DarkTrim", (86, 52, 28), roughness=0.58)
    m_brass = make_brushed_metal_mat("Pod_Brass", (236, 188, 60), roughness=0.24, metallic=0.88)
    m_ocean = make_procedural_pbr_mat("Pod_GlobeOcean", (46, 134, 206), (56, 162, 82), (126, 204, 246), roughness=0.34, noise_scale=6.0, bump_strength=0.08)
    m_apple = make_procedural_pbr_mat("Pod_RedApple", (214, 34, 42), (146, 18, 24), (252, 108, 92), roughness=0.22, noise_scale=16.0, bump_strength=0.04)

    # Oak base + column + flat desktop surface at Z = 2.600!
    parts.append(create_beveled_prism("Pod_Base", (1.68, 1.18, 0.18), (0.0, 0.0, 0.09), bevel_w=0.03, bevel_segs=2, mat=m_dk))
    parts.append(create_beveled_prism("Pod_Body", (1.36, 0.90, 2.28), (0.0, 0.0, 1.32), bevel_w=0.04, bevel_segs=2, mat=m_oak))
    parts.append(create_beveled_prism("Pod_Top", (1.84, 1.28, 0.14), (0.0, 0.0, 2.53), bevel_w=0.03, bevel_segs=3, mat=m_dk))

    # Classic classroom Earth globe mounted firmly on right corner of podium (Z: 2.60 -> 3.48)!
    parts.append(create_lathe_mesh("GlobeBase", [(0.0, 0.0), (0.24, 0.0), (0.20, 0.08), (0.06, 0.12), (0.05, 0.28), (0.0, 0.28)], segments=24, mat=m_brass, loc=(0.50, 0.0, 2.60)))
    globe_prof = [(math.sin(i * math.pi / 16) * 0.34, 0.34 - math.cos(i * math.pi / 16) * 0.34) for i in range(17)]
    parts.append(create_lathe_mesh("GlobeSphere", globe_prof, segments=28, mat=m_ocean, loc=(0.50, 0.0, 2.86)))

    # Shiny red teacher's apple resting squarely on left corner (Z: 2.60 -> 2.84)!
    apple_prof = [(0.0, 0.0), (0.08, 0.02), (0.12, 0.09), (0.11, 0.18), (0.05, 0.22), (0.0, 0.20)]
    parts.append(create_lathe_mesh("RedApple", apple_prof, segments=22, mat=m_apple, loc=(-0.56, -0.24, 2.60)))

    return join_and_bake_pbr_glb(
        parts, "Prop_Teacher_Podium_Globe_v14",
        os.path.join(out_dir, "prop_teacher_podium_globe_v14.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_teacher_podium_globe_v14-qa.png"),
    )


def main():
    args = parse_args()
    os.makedirs(args.out_dir, exist_ok=True)
    os.makedirs(args.qc_dir, exist_ok=True)

    bakers = [
        ("prop_school_desk_v14", bake_school_desk),
        ("prop_school_chair_v14", bake_school_chair),
        ("prop_pink_eraser_v14", bake_pink_eraser),
        ("prop_yellow_pencil_v14", bake_yellow_pencil),
        ("prop_school_textbook_v14", bake_school_textbook),
        ("prop_school_backpack_v14", bake_school_backpack),
        ("prop_teacher_podium_globe_v14", bake_teacher_podium),
    ]

    report = {}
    for key, fn in bakers:
        print(f"\n================ BAKING {key} ================", flush=True)
        report[key] = fn(args.res, args.samples, args.out_dir, args.qc_dir)

    report_path = os.path.join(args.qc_dir, "bake-report.json")
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    print(f"\n[DONE] All 7 School Classroom Hero Props baked -> {report_path}", flush=True)


if __name__ == "__main__":
    main()
