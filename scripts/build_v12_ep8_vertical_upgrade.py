#!/usr/bin/env python3
"""
Episode 8 Vertical 9:16 Upgrade — Blender 5.3.1 Cycles PBR Asset Suite (v12b)
=============================================================================
Builds & Cycles-bakes all upgraded hero architectural sets, hero props, town
depth silhouettes, micro-story props, and a 20-shard Voronoi-fractured 3D
RULE #43 shatter plaque tailored specifically for fast-paced 9:16 phone framing:

  1. arena_scoreboard_arch_v12b.glb
       - Narrower, taller 9:16 Stadium Arch (piers pulled in to X = +/-2.42!)
       - Thick elevated golden top beam + towering Catmull-Rom crown arch
       - Tall vertical-friendly recessed screen bezel (W=3.70 x H=2.55) so
         stacked text ("HOLD = LAW", "RULE 42", "RULE 43") never crops!
  2. spinblox_championship_trophy_v12b.glb
       - Upgraded anchor Trophy with extra-chunky S-scroll handles for instant
         silhouette readability under Briggs' arm or in Chef Cat's paws
       - High-metallic gold (Metallic=1.0, Roughness=0.15-0.21) + crisp bevels
  3. vault_marble_stand_button_v12b.glb
       - Waist-high (Z=1.06) glossy reflective marble Trophy stand (rough 0.09)
       - Front beveled brass "HOLD = LAW" bezel + Chef Cat velvet step cushion
       - Adjacent oversized glowing RED Rule Button pedestal right beside the
         stand (X=+0.96) so cup drop + button smash fit in ONE 9:16 frame!
  4. town_bakery_fence_v12b.glb
       - Background Town Depth A: Baker Tom's bakery facade with red-and-cream
         striped awning, glowing bakery window & rustic wooden town fence
  5. town_bleachers_v12b.glb
       - Background Town Depth B: 3-tier wooden & stone town arena spectator
         bleachers with railings & warm brass lantern posts
  6. prop_baker_pie_v12b.glb
       - Micro-Prop: Baker Tom's golden crimped lattice pie in ceramic pie dish
  7. prop_vip_chair_v12b.glb
       - Micro-Prop: Madam Pearl's velvet-red VIP throne chair with sculpted
         3D golden crown crest mounted on the backrest
  8. prop_dish_pile_v12b.glb
       - Micro-Prop: Towering glossy white porcelain plate stack in a sudsy
         ceramic wash basin + yellow sponge + iridescent soap-bubble cluster
  9. prop_white_apron_v12b.glb
       - Micro-Prop: Clean white cloth dish-washing apron with neck loop, waist
         ties & front pocket (ready to parent onto Briggs' torso!)
 10. prop_rule43_shatter_v12b.glb
       - True 20-piece 3D Voronoi-fractured "RULE #43: BRIGGS WINS!" plaque!
         Each shard is an independent named glTF node (Shard_00..Shard_19) with
         centroid pivot, seamless front UV text, and glowing golden fracture rims!

Run headless on GitHub Actions via bake-blender-pbr.yml:
  blender --background --factory-startup \
    --python scripts/build_v12_ep8_vertical_upgrade.py -- --res 1024 --samples 14
"""

import argparse
import json
import math
import os
import sys
import tempfile

import bpy
import bmesh
from mathutils import Euler, Vector
from PIL import Image, ImageDraw, ImageFont

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
sys.path.insert(0, SCRIPT_DIR)

from blender_pbr_baker import (
    clear_scene,
    col_srgb,
    set_smooth_weighted,
    add_bevel_weighted,
    make_brushed_metal_mat,
    make_wood_mat,
    make_stone_marble_mat,
    make_fabric_mat,
    make_procedural_pbr_mat,
    create_lathe_mesh,
    create_beveled_prism,
    create_tube_along_points,
    join_and_bake_pbr_glb,
    inspect_glb_stats,
)


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--res", type=int, default=1024)
    ap.add_argument("--samples", type=int, default=14)
    ap.add_argument("--out-dir", default=os.path.join(REPO_ROOT, "assets", "props"))
    ap.add_argument("--qc-dir", default=os.path.join(REPO_ROOT, "export", "qc"))
    return ap.parse_args(argv)


def create_uv_sphere(name, radius=0.1, loc=(0, 0, 0), scale=(1, 1, 1), segments=20, rings=14, mat=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segments, v_segments=rings, radius=radius)
    bmesh.ops.scale(bm, vec=Vector(scale), verts=bm.verts)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(f"{name}_Mesh")
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    if mat:
        obj.data.materials.append(mat)
    set_smooth_weighted(obj)
    return obj


# =============================================================================
# 1. NARROWER, TALLER 9:16 STADIUM ARCH (arena_scoreboard_arch_v12b.glb)
# Piers pulled inward to X = +/-2.42; tall screen opening W=3.70 x H=2.55
# Center screen sits at Z = 5.325 (Three.js Y = 5.325)
# =============================================================================

def build_vertical_stadium_arch(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_obsidian = make_stone_marble_mat("VArch_Obsidian", (26, 32, 46), roughness=0.26)
    m_gold = make_procedural_pbr_mat(
        "VArch_Gold", (252, 204, 62), (108, 82, 24), (255, 238, 152),
        roughness=0.19, rough_var=0.05, metallic=0.96, noise_scale=26.0,
        bump_strength=0.08, ao_dist=0.45, ao_strength=0.60, edge_strength=0.42,
        wave_scale=16.0, wave_dir="Z",
    )
    m_bronze = make_brushed_metal_mat("VArch_Bronze", (172, 124, 56), roughness=0.28, metallic=0.88)
    m_marble = make_stone_marble_mat("VArch_LightMarble", (222, 218, 208), roughness=0.28)
    m_cyan = make_procedural_pbr_mat(
        "VArch_CyanCrystal", (54, 228, 255), (14, 96, 138), (205, 252, 255),
        roughness=0.14, metallic=0.15, bump_strength=0.06,
        emission_255=(46, 224, 255), emission_strength=1.10,
    )
    m_warm_lamp = make_procedural_pbr_mat(
        "VArch_SpotLens", (255, 238, 184), (185, 146, 72), (255, 252, 236),
        roughness=0.10, metallic=0.05, bump_strength=0.02,
        emission_255=(255, 226, 152), emission_strength=1.40,
    )

    # 1. Closer, Taller Monumental Piers (X = +/-2.42, Z: 0.00 -> 6.95)
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        px = side * 2.42
        parts.append(create_beveled_prism(f"Pier_Foot_{sname}", (1.18, 1.15, 0.56), (px, 0, 0.28), bevel_w=0.032, bevel_segs=2, mat=m_obsidian))
        parts.append(create_beveled_prism(f"Pier_TrimLow_{sname}", (1.06, 1.04, 0.14), (px, 0, 0.63), bevel_w=0.02, bevel_segs=2, mat=m_gold))
        parts.append(create_beveled_prism(f"Pier_Shaft_{sname}", (0.88, 0.86, 5.60), (px, 0, 3.50), bevel_w=0.032, bevel_segs=2, mat=m_obsidian))
        # Tall white marble fluted inlay strip on front face
        parts.append(create_beveled_prism(f"Pier_MarbleInlay_{sname}", (0.46, 0.92, 5.05), (px, 0, 3.50), bevel_w=0.018, bevel_segs=2, mat=m_marble))
        # Vertical gold trim piping along outer edge
        parts.append(create_beveled_prism(f"Pier_GoldStripe_{sname}", (0.12, 0.94, 5.30), (px + side * 0.36, 0, 3.50), bevel_w=0.014, bevel_segs=2, mat=m_gold))
        # Heavy gilded capital
        parts.append(create_beveled_prism(f"Pier_Cap_{sname}", (1.16, 1.10, 0.36), (px, 0, 6.48), bevel_w=0.028, bevel_segs=2, mat=m_gold))
        parts.append(create_beveled_prism(f"Pier_CapUpper_{sname}", (1.28, 1.18, 0.26), (px, 0, 6.79), bevel_w=0.025, bevel_segs=2, mat=m_obsidian))

        # Flanking Glowing Cyan Crystal Finial atop each pier (Z: 6.92 -> 8.10)
        parts.append(create_lathe_mesh(
            f"Pylon_Collar_{sname}",
            [(0.0, 6.90), (0.38, 6.90), (0.34, 7.12), (0.0, 7.12)],
            segments=24, mat=m_bronze, loc=(px, 0, 0.0),
        ))
        pylon_prof = [(0.0, 7.06), (0.26, 7.06), (0.33, 7.36), (0.22, 7.82), (0.0, 8.15)]
        parts.append(create_lathe_mesh(f"Pylon_Crystal_{sname}", pylon_prof, segments=8, mat=m_cyan, loc=(px, 0, 0.0)))

    # 2. Tall Vertical-Friendly Recessed Law Screen Frame (W=3.70, H=2.55, Z: 4.05 -> 6.60)
    parts.append(create_beveled_prism("Frame_BackPlate", (4.15, 0.42, 2.75), (0, 0.18, 5.325), bevel_w=0.028, bevel_segs=2, mat=m_obsidian))
    # Thicker, higher gilded Top Beam (Z: 6.64 -> 7.22!)
    parts.append(create_beveled_prism("Frame_TopBeamCore", (5.55, 0.96, 0.56), (0, -0.02, 6.94), bevel_w=0.042, bevel_segs=3, mat=m_gold))
    parts.append(create_beveled_prism("Frame_TopBeamInlay", (4.65, 1.02, 0.22), (0, -0.02, 6.94), bevel_w=0.018, bevel_segs=2, mat=m_obsidian))
    # Sturdy gilded Bottom Lintel (Z: 3.74 -> 4.08)
    parts.append(create_beveled_prism("Frame_BotBeam", (4.55, 0.78, 0.34), (0, -0.02, 3.91), bevel_w=0.032, bevel_segs=2, mat=m_gold))
    # Inner bronze vertical framing rails around the 3.70m screen opening
    for sx in (-1.92, 1.92):
        parts.append(create_beveled_prism(f"Frame_InnerRail_{sx:.1f}", (0.20, 0.62, 2.58), (sx, -0.02, 5.325), bevel_w=0.022, bevel_segs=2, mat=m_bronze))

    # 3. Sweeping Tall Golden Stadium Arch Crown Rib & Apex Crest (Z apex = 8.48)
    arch_pts = [
        (-2.36, -0.08, 7.05, 0.14),
        (-1.68, -0.10, 7.82, 0.17),
        (-0.82, -0.12, 8.32, 0.19),
        (0.00,  -0.12, 8.48, 0.21),
        (0.82,  -0.12, 8.32, 0.19),
        (1.68,  -0.10, 7.82, 0.17),
        (2.36,  -0.08, 7.05, 0.14),
    ]
    parts.append(create_tube_along_points("Arch_GoldCrownRib", arch_pts, ring_segs=22, mat=m_gold, smooth_steps=5))

    # Secondary inner decorative bronze arch rib
    inner_pts = [
        (-2.05, -0.06, 7.12, 0.075),
        (-1.25, -0.08, 7.72, 0.085),
        (0.00,  -0.09, 7.98, 0.095),
        (1.25,  -0.08, 7.72, 0.085),
        (2.05,  -0.06, 7.12, 0.075),
    ]
    parts.append(create_tube_along_points("Arch_BronzeSubRib", inner_pts, ring_segs=16, mat=m_bronze, smooth_steps=4))

    # Apex Trophy Medallion Crest & Cyan Gem
    crest_prof = [(0.0, -0.14), (0.56, -0.14), (0.64, 0.0), (0.56, 0.14), (0.0, 0.14)]
    parts.append(create_lathe_mesh("Arch_ApexCrest", crest_prof, segments=28, mat=m_gold, loc=(0, -0.16, 8.20), rot=(math.radians(90), 0, 0)))
    parts.append(create_lathe_mesh(
        "Arch_ApexGem",
        [(0.0, -0.12), (0.30, -0.08), (0.34, 0.06), (0.0, 0.14)],
        segments=20, mat=m_cyan, loc=(0, -0.22, 8.20), rot=(math.radians(90), 0, 0),
    ))

    # 4. 3 Overhead Brass Stage Spotlight Housings (Center Trophy Spot + Left/Right Rim Spots!)
    for sx in (-1.38, 0.0, 1.38):
        spot_prof = [(0.0, 0.0), (0.15, 0.0), (0.19, 0.28), (0.24, 0.44), (0.0, 0.44)]
        parts.append(create_lathe_mesh(f"Spot_Can_{sx:.1f}", spot_prof, segments=20, mat=m_bronze, loc=(sx, -0.38, 7.22), rot=(math.radians(124), 0, 0)))
        lens_prof = [(0.0, 0.42), (0.20, 0.42), (0.17, 0.48), (0.0, 0.48)]
        parts.append(create_lathe_mesh(f"Spot_Lens_{sx:.1f}", lens_prof, segments=20, mat=m_warm_lamp, loc=(sx, -0.38, 7.22), rot=(math.radians(124), 0, 0)))

    out_glb = os.path.join(out_dir, "arena_scoreboard_arch_v12b.glb")
    qa_png = os.path.join(qc_dir, "01-vertical-stadium-arch-v12b-pbr-qa.png")
    return join_and_bake_pbr_glb(
        objects=parts,
        asset_name="Arena_Vertical_Arch_v12b",
        out_glb_path=out_glb,
        bake_res=bake_res,
        bake_samples=bake_samples,
        center_xy=True,
        qa_sheet_path=qa_png,
        bake_emission=True,
    )


# =============================================================================
# 2. UPGRADED GOLDEN TROPHY — CHUNKY HANDLES + METALLIC 1.0 GOLD
# (spinblox_championship_trophy_v12b.glb)
# =============================================================================

def build_upgraded_golden_trophy(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    # High-metallic mirror-spec gold (Metallic: 1.0, Roughness: 0.15-0.21!)
    m_gold = make_procedural_pbr_mat(
        "TrophyB_PureGold", (255, 208, 64), (138, 96, 18), (255, 244, 178),
        roughness=0.18, rough_var=0.03, metallic=1.0, noise_scale=30.0,
        bump_strength=0.06, ao_dist=0.38, ao_strength=0.52, edge_strength=0.45,
        wave_scale=20.0, wave_dir="Z",
    )
    m_brass = make_procedural_pbr_mat(
        "TrophyB_BrassPlaque", (236, 182, 74), (112, 76, 22), (255, 232, 152),
        roughness=0.22, rough_var=0.04, metallic=0.95, noise_scale=22.0,
        bump_strength=0.08, ao_dist=0.30, ao_strength=0.55, edge_strength=0.38,
    )
    m_marble = make_stone_marble_mat("TrophyB_Obsidian", (28, 34, 48), roughness=0.16)
    m_mahogany = make_wood_mat("TrophyB_Mahogany", (102, 50, 30), roughness=0.42)
    m_cyan_gem = make_procedural_pbr_mat(
        "TrophyB_CyanGem", (52, 228, 255), (14, 98, 146), (205, 252, 255),
        roughness=0.12, rough_var=0.04, metallic=0.12, noise_scale=16.0, bump_strength=0.06,
        emission_255=(46, 222, 255), emission_strength=0.75,
    )
    m_violet_gem = make_procedural_pbr_mat(
        "TrophyB_VioletGem", (184, 78, 255), (72, 24, 132), (240, 200, 255),
        roughness=0.14, rough_var=0.04, metallic=0.12, noise_scale=16.0, bump_strength=0.06,
        emission_255=(172, 66, 255), emission_strength=0.65,
    )
    m_coral_gem = make_procedural_pbr_mat(
        "TrophyB_CoralGem", (255, 88, 120), (124, 24, 48), (255, 205, 218),
        roughness=0.14, rough_var=0.04, metallic=0.12, noise_scale=16.0, bump_strength=0.06,
        emission_255=(255, 78, 114), emission_strength=0.65,
    )

    # 1. Beveled Mahogany & Glossy Obsidian Pedestal Base (Z: 0.00 -> 0.56)
    parts.append(create_beveled_prism("Base_Mahogany", (1.28, 1.28, 0.16), (0, 0, 0.08), bevel_w=0.030, bevel_segs=3, mat=m_mahogany))
    parts.append(create_beveled_prism("Base_GoldTrimLow", (1.18, 1.18, 0.06), (0, 0, 0.185), bevel_w=0.015, bevel_segs=3, mat=m_gold))
    parts.append(create_beveled_prism("Base_MarblePlinth", (1.06, 1.06, 0.28), (0, 0, 0.35), bevel_w=0.028, bevel_segs=3, mat=m_marble))
    parts.append(create_beveled_prism("Base_GoldTrimTop", (1.14, 1.14, 0.07), (0, 0, 0.525), bevel_w=0.016, bevel_segs=3, mat=m_gold))

    # Front engraved brass championship plaque + 4 corner rivets
    parts.append(create_beveled_prism("Base_Plaque", (0.72, 0.055, 0.19), (0, -0.535, 0.35), bevel_w=0.012, bevel_segs=2, mat=m_brass))
    for sx in (-0.31, 0.31):
        for sz in (0.285, 0.415):
            parts.append(create_lathe_mesh(
                f"Plaque_Rivet_{sx:.1f}_{sz:.1f}",
                [(0.0, 0.0), (0.020, 0.0), (0.020, 0.018), (0.010, 0.026), (0.0, 0.028)],
                segments=16, mat=m_gold, loc=(sx, -0.562, sz), rot=(math.radians(90), 0, 0),
            ))

    # 2. 32-Segment Lathe Gilded Chalice with bolder beveled lip & stem ring (Z: 0.55 -> 2.18)
    chalice_profile = [
        (0.00, 0.55),
        (0.48, 0.55),
        (0.48, 0.62),
        (0.41, 0.67),
        (0.30, 0.74),
        (0.19, 0.82),
        (0.16, 0.94),
        (0.24, 1.03),
        (0.26, 1.08),
        (0.23, 1.13),
        (0.15, 1.21),
        (0.19, 1.30),
        (0.31, 1.40),
        (0.47, 1.54),
        (0.58, 1.74),
        (0.63, 1.96),
        (0.69, 2.10),  # wide specular rim bevel!
        (0.70, 2.16),
        (0.65, 2.20),
        (0.58, 2.17),
        (0.52, 1.97),
        (0.43, 1.66),
        (0.25, 1.44),
        (0.00, 1.38),
    ]
    parts.append(create_lathe_mesh("Chalice_Body", chalice_profile, segments=32, mat=m_gold, cap_ends=False))

    # 12 Fluted Gold Ribs along lower belly
    for i in range(12):
        ang = (2.0 * math.pi * i) / 12.0
        ca, sa = math.cos(ang), math.sin(ang)
        rib_pts = [
            (ca * 0.28, sa * 0.28, 1.38, 0.028),
            (ca * 0.40, sa * 0.40, 1.49, 0.034),
            (ca * 0.50, sa * 0.50, 1.62, 0.032),
            (ca * 0.57, sa * 0.57, 1.76, 0.024),
        ]
        parts.append(create_tube_along_points(f"Chalice_Rib_{i}", rib_pts, ring_segs=14, mat=m_gold))

    # 3. EXTRA-CHUNKY Readable S-Scroll Handles (bold phone silhouette!)
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        handle_pts = [
            (side * 0.58, 0.0, 2.04, 0.078),
            (side * 0.88, 0.0, 2.09, 0.086),
            (side * 1.08, 0.0, 1.94, 0.082),
            (side * 1.06, 0.0, 1.64, 0.076),
            (side * 0.88, 0.0, 1.40, 0.070),
            (side * 0.60, 0.0, 1.32, 0.068),
            (side * 0.36, 0.0, 1.35, 0.070),
        ]
        parts.append(create_tube_along_points(f"ChunkyHandle_{sname}", handle_pts, ring_segs=22, mat=m_gold, smooth_steps=5))
        # Chunky sculpted grip boss & knuckle collar on outer handle curve
        parts.append(create_lathe_mesh(
            f"Handle_Boss_{sname}",
            [(0.0, -0.095), (0.090, -0.055), (0.112, 0.0), (0.090, 0.055), (0.0, 0.095)],
            segments=20, mat=m_gold, loc=(side * 1.09, 0.0, 1.84),
        ))
        # Top & bottom handle attachment collars hugging the cup wall
        parts.append(create_lathe_mesh(
            f"Handle_CollarTop_{sname}",
            [(0.0, -0.05), (0.105, -0.04), (0.112, 0.0), (0.105, 0.04), (0.0, 0.05)],
            segments=18, mat=m_brass, loc=(side * 0.66, 0.0, 2.05), rot=(0, math.radians(90), 0),
        ))

    # 4. Crown of Beveled Spin Blox Tetromino Gems rising cleanly above cup lip
    t_coords = [(-0.16, 0.04, 2.25), (0.0, 0.04, 2.25), (0.16, 0.04, 2.25), (0.0, 0.04, 2.41)]
    for idx, (tx, ty, tz) in enumerate(t_coords):
        parts.append(create_beveled_prism(f"Gem_T_{idx}", (0.155, 0.155, 0.155), (tx, ty, tz), rot=(0.06, -0.05, 0.12), bevel_w=0.024, bevel_segs=3, mat=m_violet_gem))

    for idx in range(4):
        z = 2.10 + idx * 0.152
        x = 0.25 + idx * 0.048
        parts.append(create_beveled_prism(f"Gem_I_{idx}", (0.145, 0.145, 0.145), (x, -0.08, z), rot=(-0.08, -0.24, 0.16), bevel_w=0.022, bevel_segs=3, mat=m_cyan_gem))

    l_coords = [(-0.27, -0.10, 2.15), (-0.27, -0.10, 2.30), (-0.12, -0.12, 2.15)]
    for idx, (lx, ly, lz) in enumerate(l_coords):
        parts.append(create_beveled_prism(f"Gem_L_{idx}", (0.145, 0.145, 0.145), (lx, ly, lz), rot=(0.10, 0.20, -0.14), bevel_w=0.022, bevel_segs=3, mat=m_coral_gem))

    out_glb = os.path.join(out_dir, "spinblox_championship_trophy_v12b.glb")
    qa_png = os.path.join(qc_dir, "02-golden-trophy-chunky-v12b-pbr-qa.png")
    return join_and_bake_pbr_glb(
        objects=parts,
        asset_name="SpinBlox_Trophy_Chunky_v12b",
        out_glb_path=out_glb,
        bake_res=bake_res,
        bake_samples=bake_samples,
        center_xy=True,
        qa_sheet_path=qa_png,
        bake_emission=True,
    )


# =============================================================================
# 3. WAIST-HIGH GLOSSY MARBLE STAND + ADJACENT OVERSIZED RED RULE BUTTON
# (vault_marble_stand_button_v12b.glb)
# Stand top Z = 1.06 (glossy marble!), Red Button right beside it at X = +0.96!
# =============================================================================

def build_marble_stand_and_red_button(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    # Glossy reflective white marble top slab (Roughness ~0.09 so Trophy reflects!)
    m_gloss_marble = make_procedural_pbr_mat(
        "Stand_GlossMarble", (236, 234, 228), (150, 152, 162), (255, 255, 255),
        roughness=0.09, rough_var=0.03, metallic=0.06, noise_scale=7.0,
        bump_strength=0.025, ao_dist=0.35, ao_strength=0.35, edge_strength=0.32,
        wave_scale=3.8, wave_dir="DIAGONAL",
    )
    m_obsidian = make_stone_marble_mat("Stand_Obsidian", (28, 34, 48), roughness=0.20)
    m_gold = make_procedural_pbr_mat(
        "Stand_Gold", (252, 204, 62), (112, 82, 22), (255, 240, 160),
        roughness=0.18, rough_var=0.04, metallic=0.96, noise_scale=24.0,
        bump_strength=0.07, ao_dist=0.35, ao_strength=0.58, edge_strength=0.40,
    )
    m_brass = make_brushed_metal_mat("Stand_Brass", (218, 166, 68), roughness=0.25, metallic=0.90)
    m_velvet = make_fabric_mat("Stand_Velvet", (178, 24, 46), roughness=0.82)
    m_red_dome = make_procedural_pbr_mat(
        "Stand_RedRuleButton", (255, 36, 52), (130, 8, 18), (255, 198, 204),
        roughness=0.09, rough_var=0.03, metallic=0.08, noise_scale=18.0,
        bump_strength=0.02, ao_dist=0.25, ao_strength=0.35, edge_strength=0.35,
        emission_255=(255, 38, 56), emission_strength=1.55,
    )
    m_hazard_dark = make_stone_marble_mat("Stand_BtnDark", (34, 38, 48), roughness=0.28)

    # Shared low marble platform tying Cat Cushion, Glossy Stand & Red Button cleanly together
    parts.append(create_beveled_prism("Shared_BasePlinth", (2.98, 1.62, 0.14), (0.04, 0.0, 0.07), bevel_w=0.028, bevel_segs=2, mat=m_obsidian))
    parts.append(create_beveled_prism("Shared_GoldRim", (2.86, 1.50, 0.04), (0.04, 0.0, 0.155), bevel_w=0.012, bevel_segs=2, mat=m_gold))

    # A. WAIST-HIGH GLOSSY MARBLE TROPHY STAND (centered around X = -0.14, top Z = 1.06!)
    sx = -0.14
    parts.append(create_beveled_prism("Altar_LowerStep", (1.36, 1.24, 0.12), (sx, 0, 0.22), bevel_w=0.024, bevel_segs=2, mat=m_gloss_marble))
    parts.append(create_beveled_prism("Altar_CorePillar", (1.02, 1.02, 0.60), (sx, 0, 0.58), bevel_w=0.030, bevel_segs=3, mat=m_obsidian))
    parts.append(create_beveled_prism("Altar_GoldCollar", (1.16, 1.16, 0.07), (sx, 0, 0.915), bevel_w=0.018, bevel_segs=2, mat=m_gold))
    # Glossy polished white marble top slab (top Z = 1.06!)
    parts.append(create_beveled_prism("Altar_GlossyTop", (1.26, 1.22, 0.11), (sx, 0, 1.005), bevel_w=0.022, bevel_segs=3, mat=m_gloss_marble))
    # Hollow inlaid gold ring flush with glossy marble top (keeps glossy marble center 100% open!)
    parts.append(create_lathe_mesh(
        "Altar_TopGoldRing",
        [(0.40, 1.054), (0.47, 1.054), (0.47, 1.068), (0.40, 1.068), (0.40, 1.054)],
        segments=32, mat=m_gold, loc=(sx, 0, 0.0), cap_ends=False,
    ))

    # Front Beveled Brass Plaque Frame ("HOLD = LAW" overlay mounts cleanly here!)
    parts.append(create_beveled_prism("Altar_PlaqueFrame", (0.76, 0.055, 0.26), (sx, -0.52, 0.58), bevel_w=0.012, bevel_segs=2, mat=m_gold))
    parts.append(create_beveled_prism("Altar_PlaquePlate", (0.68, 0.045, 0.19), (sx, -0.542, 0.58), bevel_w=0.008, bevel_segs=2, mat=m_brass))

    # Chef Cat's plush front-left velvet step cushion (fully supported on Shared_BasePlinth, top Z = 0.28!)
    parts.append(create_beveled_prism("Cat_CushionTrim", (0.58, 0.56, 0.06), (-1.10, -0.44, 0.18), bevel_w=0.015, bevel_segs=2, mat=m_gold))
    parts.append(create_beveled_prism("Cat_CushionPad", (0.52, 0.50, 0.08), (-1.10, -0.44, 0.24), bevel_w=0.024, bevel_segs=2, mat=m_velvet))

    # B. ADJACENT OVERSIZED GLOWING RED RULE BUTTON PEDESTAL (X = +0.96, right next to stand!)
    bx, by = 0.96, -0.06
    parts.append(create_beveled_prism("BtnPed_Foot", (0.64, 0.64, 0.12), (bx, by, 0.22), bevel_w=0.020, bevel_segs=2, mat=m_hazard_dark))
    parts.append(create_beveled_prism("BtnPed_Shaft", (0.46, 0.46, 0.56), (bx, by, 0.56), bevel_w=0.024, bevel_segs=2, mat=m_obsidian))
    parts.append(create_beveled_prism("BtnPed_GoldCollar", (0.58, 0.58, 0.08), (bx, by, 0.87), bevel_w=0.018, bevel_segs=2, mat=m_gold))
    parts.append(create_beveled_prism("BtnPed_ConsoleTop", (0.62, 0.62, 0.08), (bx, by, 0.95), bevel_w=0.020, bevel_segs=2, mat=m_hazard_dark))

    # Chunky gilded circular housing ring + OVERSIZED glowing red mushroom button dome!
    housing_prof = [(0.0, 0.98), (0.26, 0.98), (0.27, 1.03), (0.23, 1.06), (0.0, 1.06)]
    parts.append(create_lathe_mesh("RuleBtn_GoldBezel", housing_prof, segments=28, mat=m_gold, loc=(bx, by, 0.0)))
    dome_prof = [
        (0.0, 1.03), (0.205, 1.03), (0.215, 1.09), (0.208, 1.15),
        (0.175, 1.20), (0.115, 1.235), (0.045, 1.248), (0.0, 1.25),
    ]
    parts.append(create_lathe_mesh("RuleBtn_GlowingDome", dome_prof, segments=28, mat=m_red_dome, loc=(bx, by, 0.0)))

    # 2 Rear Brass Stanchions + Draped Crimson Velvet Rope behind Stand (front 100% open!)
    post_prof = [
        (0.0, 0.14), (0.12, 0.14), (0.12, 0.18), (0.08, 0.21), (0.032, 0.24),
        (0.030, 0.86), (0.048, 0.90), (0.064, 0.95), (0.048, 1.00), (0.0, 1.03),
    ]
    for idx, rx in enumerate((-1.18, 1.32)):
        parts.append(create_lathe_mesh(f"RearPost_{idx}", post_prof, segments=18, mat=m_gold, loc=(rx, 0.64, 0.0)))
    rope_pts = [
        (-1.18, 0.64, 0.88, 0.024),
        (-0.55, 0.64, 0.72, 0.026),
        (0.07,  0.64, 0.66, 0.028),
        (0.70,  0.64, 0.72, 0.026),
        (1.32,  0.64, 0.88, 0.024),
    ]
    parts.append(create_tube_along_points("RearVelvetRope", rope_pts, ring_segs=14, mat=m_velvet, smooth_steps=4))

    out_glb = os.path.join(out_dir, "vault_marble_stand_button_v12b.glb")
    qa_png = os.path.join(qc_dir, "03-marble-stand-red-button-v12b-pbr-qa.png")
    return join_and_bake_pbr_glb(
        objects=parts,
        asset_name="Vault_MarbleStand_Button_v12b",
        out_glb_path=out_glb,
        bake_res=bake_res,
        bake_samples=bake_samples,
        center_xy=False,  # Keep Altar at X=-0.18 & Red Button at X=+0.96 exact!
        qa_sheet_path=qa_png,
        bake_emission=True,
    )


# =============================================================================
# 4. TOWN DEPTH A: BAKER TOM'S BAKERY AWNING + WOODEN TOWN FENCE
# (town_bakery_fence_v12b.glb)
# =============================================================================

def build_town_bakery_and_fence(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_plaster = make_stone_marble_mat("Town_CreamPlaster", (226, 212, 186), roughness=0.72)
    m_timber = make_wood_mat("Town_DarkTimber", (94, 58, 36), roughness=0.62)
    m_fence_wood = make_wood_mat("Town_FenceWood", (142, 94, 54), roughness=0.66)
    m_roof = make_stone_marble_mat("Town_SlateRoof", (54, 62, 82), roughness=0.58)
    m_awning_red = make_fabric_mat("Town_AwningRed", (196, 38, 48), roughness=0.76)
    m_awning_cream = make_fabric_mat("Town_AwningCream", (242, 232, 206), roughness=0.76)
    m_warm_win = make_procedural_pbr_mat(
        "Town_WarmWindow", (255, 224, 148), (195, 138, 56), (255, 248, 218),
        roughness=0.14, metallic=0.05, bump_strength=0.02,
        emission_255=(255, 198, 96), emission_strength=1.25,
    )
    m_gold_pie_sign = make_brushed_metal_mat("Town_PieSignGold", (236, 182, 62), roughness=0.30, metallic=0.82)

    # 1. Baker Tom's Cozy Stylized Low-Poly Bakery Storefront (centered at X = -1.2)
    bx = -1.2
    parts.append(create_beveled_prism("Bakery_StoneBase", (4.10, 2.60, 0.45), (bx, 0, 0.225), bevel_w=0.03, bevel_segs=2, mat=m_roof))
    parts.append(create_beveled_prism("Bakery_MainWall", (3.85, 2.35, 3.20), (bx, 0, 2.05), bevel_w=0.03, bevel_segs=2, mat=m_plaster))
    # Exposed dark timber corner posts & cross-beam (strong silhouette!)
    for tx in (bx - 1.90, bx + 1.90):
        for ty in (-1.15, 1.15):
            parts.append(create_beveled_prism(f"TimberPost_{tx:.1f}_{ty:.1f}", (0.24, 0.24, 3.30), (tx, ty, 2.08), bevel_w=0.02, bevel_segs=2, mat=m_timber))
    parts.append(create_beveled_prism("Timber_TopBeam", (4.15, 2.55, 0.24), (bx, 0, 3.68), bevel_w=0.02, bevel_segs=2, mat=m_timber))

    # Pitched Sloped Slate Roof + Brick Bakery Chimney
    parts.append(create_beveled_prism("Roof_SlopeF", (4.45, 1.75, 0.22), (bx, -0.76, 4.30), rot=(math.radians(26), 0, 0), bevel_w=0.025, bevel_segs=2, mat=m_roof))
    parts.append(create_beveled_prism("Roof_SlopeB", (4.45, 1.75, 0.22), (bx, +0.76, 4.30), rot=(math.radians(-26), 0, 0), bevel_w=0.025, bevel_segs=2, mat=m_roof))
    parts.append(create_beveled_prism("Roof_Ridge", (4.50, 0.28, 0.26), (bx, 0, 4.72), bevel_w=0.02, bevel_segs=2, mat=m_timber))
    parts.append(create_beveled_prism("Bakery_Chimney", (0.62, 0.62, 1.45), (bx + 1.15, 0.45, 4.85), bevel_w=0.025, bevel_segs=2, mat=m_roof))

    # Glowing Warm Bakery Display Window + Mullion Bars + Wooden Counter Ledge
    parts.append(create_beveled_prism("Bakery_WinFrame", (2.30, 0.16, 1.38), (bx, -1.20, 1.72), bevel_w=0.02, bevel_segs=2, mat=m_timber))
    parts.append(create_beveled_prism("Bakery_WinGlass", (2.06, 0.10, 1.14), (bx, -1.23, 1.72), bevel_w=0.01, bevel_segs=2, mat=m_warm_win))
    parts.append(create_beveled_prism("Bakery_Counter", (2.50, 0.46, 0.14), (bx, -1.38, 1.02), bevel_w=0.02, bevel_segs=2, mat=m_fence_wood))

    # ICONIC RED & CREAM STRIPED BAKERY AWNING (7 alternating scalloped stripes!)
    num_stripes = 7
    stripe_w = 0.46
    start_x = bx - (num_stripes - 1) * stripe_w * 0.5
    for i in range(num_stripes):
        sx = start_x + i * stripe_w
        mat_s = m_awning_red if i % 2 == 0 else m_awning_cream
        # Slanted canopy stripe
        parts.append(create_beveled_prism(f"Awning_Slope_{i}", (stripe_w - 0.01, 1.28, 0.10), (sx, -1.72, 2.74), rot=(math.radians(24), 0, 0), bevel_w=0.016, bevel_segs=2, mat=mat_s))
        # Front vertical scallop valence flap
        parts.append(create_beveled_prism(f"Awning_Flap_{i}", (stripe_w - 0.02, 0.09, 0.34), (sx, -2.30, 2.34), bevel_w=0.022, bevel_segs=2, mat=mat_s))

    # Cute Hanging Golden Pie Emblem Sign above the Awning!
    parts.append(create_beveled_prism("Sign_Bracket", (0.12, 0.85, 0.12), (bx + 1.85, -1.55, 3.25), bevel_w=0.015, bevel_segs=2, mat=m_timber))
    parts.append(create_lathe_mesh(
        "Sign_PieMedallion",
        [(0.0, -0.06), (0.34, -0.06), (0.38, 0.0), (0.34, 0.06), (0.0, 0.06)],
        segments=20, mat=m_gold_pie_sign, loc=(bx + 1.85, -1.85, 2.86), rot=(math.radians(90), 0, 0),
    ))

    # 2. Rustic Wooden Town Fence extending cleanly to the Right (X = +1.0 -> +4.4)
    for px in (1.25, 2.75, 4.25):
        parts.append(create_beveled_prism(f"Fence_Post_{px:.1f}", (0.20, 0.20, 1.48), (px, -0.65, 0.74), bevel_w=0.02, bevel_segs=2, mat=m_timber))
    # Horizontal fence rails
    for rz in (0.42, 1.06):
        parts.append(create_beveled_prism(f"Fence_Rail_{rz:.1f}", (3.45, 0.10, 0.14), (2.75, -0.65, rz), bevel_w=0.014, bevel_segs=2, mat=m_fence_wood))
    # Vertical wooden picket slats
    for i in range(11):
        sx = 1.02 + i * 0.34
        parts.append(create_beveled_prism(f"Fence_Picket_{i}", (0.18, 0.06, 1.24 + (i % 2) * 0.06), (sx, -0.72, 0.66), bevel_w=0.014, bevel_segs=2, mat=m_fence_wood))

    out_glb = os.path.join(out_dir, "town_bakery_fence_v12b.glb")
    qa_png = os.path.join(qc_dir, "04-town-bakery-fence-v12b-pbr-qa.png")
    return join_and_bake_pbr_glb(
        objects=parts,
        asset_name="Town_Bakery_Fence_v12b",
        out_glb_path=out_glb,
        bake_res=bake_res,
        bake_samples=bake_samples,
        center_xy=True,
        qa_sheet_path=qa_png,
        bake_emission=True,
    )


# =============================================================================
# 5. TOWN DEPTH B: 3-TIER SPECTATOR BLEACHERS + WARM TOWN LAMPS
# (town_bleachers_v12b.glb)
# =============================================================================

def build_town_bleachers(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_stone = make_stone_marble_mat("Bleach_Stone", (74, 82, 98), roughness=0.58)
    m_wood = make_wood_mat("Bleach_PlankWood", (148, 98, 56), roughness=0.56)
    m_iron = make_brushed_metal_mat("Bleach_DarkIron", (52, 58, 72), roughness=0.38, metallic=0.82)
    m_brass = make_brushed_metal_mat("Bleach_Brass", (222, 174, 68), roughness=0.28, metallic=0.88)
    m_lantern = make_procedural_pbr_mat(
        "Bleach_LanternGlow", (255, 236, 174), (186, 136, 54), (255, 250, 224),
        roughness=0.14, metallic=0.05, bump_strength=0.02,
        emission_255=(255, 212, 118), emission_strength=1.45,
    )

    # 3 Stepped Stone & Timber Bleacher Tiers (W = 5.4m, rising toward +Y back)
    tier_specs = [
        (0.55, -0.95, 0.90),
        (1.25,  0.00, 0.95),
        (1.95, +0.95, 1.00),
    ]
    for idx, (tz, ty, td) in enumerate(tier_specs):
        # Solid stepped stone riser block
        parts.append(create_beveled_prism(f"Tier_Riser_{idx}", (5.20, td, tz), (0, ty, tz * 0.5), bevel_w=0.03, bevel_segs=2, mat=m_stone))
        # Warm timber bench plank atop riser
        parts.append(create_beveled_prism(f"Tier_Bench_{idx}", (5.36, 0.54, 0.12), (0, ty - 0.16, tz + 0.08), bevel_w=0.018, bevel_segs=2, mat=m_wood))

    # Rear safety parapet wall + dark iron handrails
    parts.append(create_beveled_prism("Bleach_BackWall", (5.36, 0.22, 0.95), (0, 1.48, 2.38), bevel_w=0.025, bevel_segs=2, mat=m_stone))
    parts.append(create_beveled_prism("Bleach_TopRail", (5.44, 0.14, 0.10), (0, 1.48, 2.92), bevel_w=0.018, bevel_segs=2, mat=m_iron))

    # Side iron railings following the bleacher stair angle
    for sx in (-2.64, +2.64):
        for py, pz in ((-1.15, 0.98), (0.0, 1.68), (1.35, 2.42)):
            parts.append(create_beveled_prism(f"RailPost_{sx:.1f}_{py:.1f}", (0.10, 0.10, 0.92), (sx, py, pz), bevel_w=0.012, bevel_segs=2, mat=m_iron))
        parts.append(create_beveled_prism(f"RailSlope_{sx:.1f}", (0.10, 2.95, 0.10), (sx, 0.10, 2.15), rot=(math.radians(30), 0, 0), bevel_w=0.014, bevel_segs=2, mat=m_iron))

    # Twin Tall Town Arena Brass Lamp Posts flanking the rear corners!
    pole_prof = [(0.0, 2.85), (0.14, 2.85), (0.10, 3.05), (0.06, 3.15), (0.055, 4.30), (0.12, 4.38), (0.0, 4.42)]
    for idx, lx in enumerate((-2.45, +2.45)):
        parts.append(create_lathe_mesh(f"Lamp_Pole_{idx}", pole_prof, segments=16, mat=m_iron, loc=(lx, 1.46, 0.0)))
        parts.append(create_uv_sphere(f"Lamp_Globe_{idx}", radius=0.22, loc=(lx, 1.46, 4.62), segments=18, rings=12, mat=m_lantern))
        parts.append(create_lathe_mesh(
            f"Lamp_Cap_{idx}",
            [(0.0, 4.80), (0.24, 4.80), (0.16, 4.92), (0.0, 5.00)],
            segments=16, mat=m_brass, loc=(lx, 1.46, 0.0),
        ))

    out_glb = os.path.join(out_dir, "town_bleachers_v12b.glb")
    qa_png = os.path.join(qc_dir, "05-town-bleachers-v12b-pbr-qa.png")
    return join_and_bake_pbr_glb(
        objects=parts,
        asset_name="Town_Bleachers_v12b",
        out_glb_path=out_glb,
        bake_res=bake_res,
        bake_samples=bake_samples,
        center_xy=True,
        qa_sheet_path=qa_png,
        bake_emission=True,
    )


# =============================================================================
# 6. MICRO-PROP: BAKER TOM'S WARM GOLDEN PIE (prop_baker_pie_v12b.glb)
# =============================================================================

def build_baker_pie(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_tin = make_procedural_pbr_mat(
        "Pie_CeramicDish", (236, 238, 244), (156, 166, 184), (255, 255, 255),
        roughness=0.14, rough_var=0.04, metallic=0.05, noise_scale=12.0,
        bump_strength=0.03, ao_dist=0.25, ao_strength=0.45, edge_strength=0.35,
    )
    m_crust = make_procedural_pbr_mat(
        "Pie_GoldenCrust", (228, 158, 66), (134, 72, 22), (255, 212, 128),
        roughness=0.58, rough_var=0.14, metallic=0.0, noise_scale=22.0,
        bump_strength=0.24, ao_dist=0.25, ao_strength=0.62, edge_strength=0.35,
    )
    m_filling = make_procedural_pbr_mat(
        "Pie_WarmFilling", (214, 74, 34), (108, 22, 10), (255, 162, 74),
        roughness=0.20, rough_var=0.06, metallic=0.0, noise_scale=18.0,
        bump_strength=0.16, ao_dist=0.20, ao_strength=0.55, edge_strength=0.25,
        emission_255=(224, 92, 28), emission_strength=0.22,
    )

    # Ceramic flared pie pan (Z: 0.0 -> 0.24)
    tin_prof = [
        (0.0, 0.0), (0.38, 0.0), (0.48, 0.18), (0.55, 0.21),
        (0.55, 0.24), (0.46, 0.24), (0.37, 0.06), (0.0, 0.06),
    ]
    parts.append(create_lathe_mesh("Pie_Dish", tin_prof, segments=28, mat=m_tin, cap_ends=False))

    # Glossy warm fruit pie filling dome
    fill_prof = [(0.0, 0.06), (0.44, 0.06), (0.46, 0.21), (0.34, 0.26), (0.16, 0.285), (0.0, 0.29)]
    parts.append(create_lathe_mesh("Pie_Filling", fill_prof, segments=28, mat=m_filling))

    # Chunky scalloped golden crust rim beads around circumference (18 crimped knuckles!)
    for i in range(18):
        ang = (2.0 * math.pi * i) / 18.0
        parts.append(create_uv_sphere(
            f"Crust_Crimp_{i}", radius=0.078,
            loc=(math.cos(ang) * 0.455, math.sin(ang) * 0.455, 0.255),
            scale=(1.0, 1.0, 0.72), segments=14, rings=10, mat=m_crust,
        ))

    # Woven golden lattice crust strips arched across the top!
    for idx, off in enumerate((-0.24, -0.08, +0.08, +0.24)):
        span = math.sqrt(max(0.04, 0.44 * 0.44 - off * off))
        pts_x = [
            (-span, off, 0.255, 0.036),
            (-span * 0.5, off, 0.305, 0.038),
            (0.0, off, 0.322, 0.038),
            (span * 0.5, off, 0.305, 0.038),
            (span, off, 0.255, 0.036),
        ]
        parts.append(create_tube_along_points(f"Lattice_X_{idx}", pts_x, ring_segs=12, mat=m_crust, smooth_steps=3))

        pts_y = [
            (off, -span, 0.260, 0.036),
            (off, -span * 0.5, 0.312, 0.038),
            (off, 0.0, 0.330, 0.038),
            (off, span * 0.5, 0.312, 0.038),
            (off, span, 0.260, 0.036),
        ]
        parts.append(create_tube_along_points(f"Lattice_Y_{idx}", pts_y, ring_segs=12, mat=m_crust, smooth_steps=3))

    out_glb = os.path.join(out_dir, "prop_baker_pie_v12b.glb")
    qa_png = os.path.join(qc_dir, "06-baker-tom-pie-v12b-pbr-qa.png")
    return join_and_bake_pbr_glb(
        objects=parts,
        asset_name="Prop_Baker_Pie_v12b",
        out_glb_path=out_glb,
        bake_res=bake_res,
        bake_samples=bake_samples,
        center_xy=True,
        qa_sheet_path=qa_png,
        bake_emission=True,
    )


# =============================================================================
# 7. MICRO-PROP: MADAM PEARL'S VELVET-RED VIP SEAT WITH GOLD CROWN
# (prop_vip_chair_v12b.glb)
# =============================================================================

def build_vip_chair(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_velvet = make_fabric_mat("VIP_VelvetRed", (184, 22, 46), roughness=0.80)
    m_gold = make_procedural_pbr_mat(
        "VIP_GoldFrame", (252, 204, 62), (118, 84, 20), (255, 242, 168),
        roughness=0.18, rough_var=0.04, metallic=0.98, noise_scale=24.0,
        bump_strength=0.06, ao_dist=0.30, ao_strength=0.55, edge_strength=0.42,
    )
    m_wood = make_wood_mat("VIP_Mahogany", (96, 44, 28), roughness=0.44)

    # 4 Lathe-turned mahogany & gold-capped royal chair legs (Z: 0.0 -> 0.56)
    leg_prof = [
        (0.0, 0.0), (0.045, 0.0), (0.055, 0.08), (0.042, 0.24),
        (0.060, 0.42), (0.052, 0.56), (0.0, 0.56),
    ]
    for lx in (-0.42, 0.42):
        for ly in (-0.38, 0.38):
            parts.append(create_lathe_mesh(f"Chair_Leg_{lx:.1f}_{ly:.1f}", leg_prof, segments=18, mat=m_wood, loc=(lx, ly, 0.0)))
            parts.append(create_lathe_mesh(
                f"Chair_FootCap_{lx:.1f}_{ly:.1f}",
                [(0.0, 0.0), (0.052, 0.0), (0.058, 0.09), (0.0, 0.09)],
                segments=18, mat=m_gold, loc=(lx, ly, 0.0),
            ))

    # Gilded seat rail apron + plush velvet cushion
    parts.append(create_beveled_prism("Chair_SeatFrame", (0.98, 0.90, 0.14), (0, 0, 0.58), bevel_w=0.022, bevel_segs=2, mat=m_gold))
    parts.append(create_beveled_prism("Chair_SeatCushion", (0.90, 0.84, 0.18), (0, -0.02, 0.72), bevel_w=0.055, bevel_segs=3, mat=m_velvet))

    # Curved gilded & padded armrests
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        parts.append(create_beveled_prism(f"Arm_PostF_{sname}", (0.10, 0.10, 0.36), (side * 0.46, -0.34, 0.82), bevel_w=0.018, bevel_segs=2, mat=m_gold))
        parts.append(create_beveled_prism(f"Arm_Bar_{sname}", (0.14, 0.82, 0.10), (side * 0.48, 0.02, 1.02), bevel_w=0.025, bevel_segs=2, mat=m_gold))
        parts.append(create_beveled_prism(f"Arm_Pad_{sname}", (0.13, 0.56, 0.07), (side * 0.48, -0.04, 1.09), bevel_w=0.024, bevel_segs=2, mat=m_velvet))

    # Tall Royal Velvet Backrest with ornate gold surround frame (Z: 0.70 -> 1.88)
    parts.append(create_beveled_prism("Back_GoldFrame", (1.02, 0.16, 1.18), (0, 0.40, 1.28), bevel_w=0.032, bevel_segs=3, mat=m_gold))
    parts.append(create_beveled_prism("Back_VelvetPad", (0.86, 0.18, 1.02), (0, 0.36, 1.28), bevel_w=0.048, bevel_segs=3, mat=m_velvet))
    # Crown arch molding at top of backrest
    parts.append(create_beveled_prism("Back_TopCrest", (0.72, 0.18, 0.18), (0, 0.40, 1.90), bevel_w=0.030, bevel_segs=2, mat=m_gold))

    # SCULPTED 3D GOLD CROWN EMBLEM right on the front velvet backrest!
    parts.append(create_beveled_prism("Crown_Band", (0.40, 0.05, 0.10), (0, 0.255, 1.38), bevel_w=0.012, bevel_segs=2, mat=m_gold))
    for cx, cz, ch, rz in ((-0.15, 1.50, 0.18, 0.18), (0.0, 1.53, 0.24, 0.0), (0.15, 1.50, 0.18, -0.18)):
        parts.append(create_beveled_prism(f"Crown_Spike_{cx:.2f}", (0.075, 0.048, ch), (cx, 0.252, cz), rot=(0, rz, 0), bevel_w=0.010, bevel_segs=2, mat=m_gold))
        parts.append(create_uv_sphere(f"Crown_Pearl_{cx:.2f}", radius=0.036, loc=(cx * 1.12, 0.245, cz + ch * 0.56), segments=14, rings=10, mat=m_gold))

    out_glb = os.path.join(out_dir, "prop_vip_chair_v12b.glb")
    qa_png = os.path.join(qc_dir, "07-madam-pearl-vip-chair-v12b-pbr-qa.png")
    return join_and_bake_pbr_glb(
        objects=parts,
        asset_name="Prop_VIP_Chair_v12b",
        out_glb_path=out_glb,
        bake_res=bake_res,
        bake_samples=bake_samples,
        center_xy=True,
        qa_sheet_path=qa_png,
        bake_emission=False,
    )


# =============================================================================
# 8. MICRO-PROP: GLOSSY WHITE DISH PILE + SOAPY BASIN + BUBBLES
# (prop_dish_pile_v12b.glb)
# =============================================================================

def build_dish_pile(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    # Glossy white porcelain plates (Roughness 0.08!)
    m_porcelain = make_procedural_pbr_mat(
        "Dish_GlossPorcelain", (246, 248, 252), (186, 198, 214), (255, 255, 255),
        roughness=0.08, rough_var=0.02, metallic=0.04, noise_scale=16.0,
        bump_strength=0.015, ao_dist=0.22, ao_strength=0.42, edge_strength=0.35,
    )
    m_porcelain_trim = make_procedural_pbr_mat(
        "Dish_BlueRim", (68, 152, 232), (28, 78, 146), (176, 222, 255),
        roughness=0.10, rough_var=0.03, metallic=0.06, noise_scale=14.0, bump_strength=0.02,
    )
    m_basin = make_procedural_pbr_mat(
        "Dish_WashTub", (88, 178, 222), (38, 92, 128), (188, 234, 255),
        roughness=0.26, rough_var=0.06, metallic=0.05, noise_scale=12.0, bump_strength=0.05,
    )
    m_sponge = make_procedural_pbr_mat(
        "Dish_YellowSponge", (255, 222, 52), (178, 134, 16), (255, 246, 156),
        roughness=0.88, rough_var=0.08, metallic=0.0, noise_scale=46.0, bump_strength=0.30,
    )
    m_suds = make_procedural_pbr_mat(
        "Dish_SoapBubbles", (218, 246, 255), (144, 212, 244), (255, 255, 255),
        roughness=0.06, rough_var=0.02, metallic=0.12, noise_scale=14.0,
        bump_strength=0.02, emission_255=(164, 232, 255), emission_strength=0.32,
    )

    # Wide blue plastic/ceramic dishwashing tub base (Z: 0.0 -> 0.28)
    parts.append(create_beveled_prism("WashTub_Base", (1.28, 0.96, 0.24), (0, 0, 0.12), bevel_w=0.035, bevel_segs=2, mat=m_basin))
    parts.append(create_beveled_prism("WashTub_Rim", (1.36, 1.04, 0.06), (0, 0, 0.25), bevel_w=0.020, bevel_segs=2, mat=m_basin))

    # Towering comical stack of 9 glossy white plates (slight playful wobble!)
    plate_prof = [
        (0.0, 0.0), (0.24, 0.0), (0.34, 0.042), (0.36, 0.058),
        (0.34, 0.066), (0.22, 0.028), (0.0, 0.024),
    ]
    wobbles = [
        (-0.18, 0.02, 0.0, 0.0),
        (-0.16, 0.03, 0.03, -0.02),
        (-0.20, 0.01, -0.04, 0.03),
        (-0.17, 0.04, 0.05, 0.02),
        (-0.19, 0.00, -0.03, -0.04),
        (-0.15, 0.03, 0.06, 0.03),
        (-0.18, 0.02, -0.05, 0.02),
        (-0.14, 0.04, 0.04, -0.05),
        (-0.17, 0.01, -0.06, 0.04),
    ]
    for idx, (px, py, rx, ry) in enumerate(wobbles):
        pz = 0.26 + idx * 0.068
        parts.append(create_lathe_mesh(f"Plate_{idx}", plate_prof, segments=26, mat=m_porcelain, loc=(px, py, pz), rot=(rx, ry, idx * 0.35)))
        # Crisp hollow blue rim stripe on every 3rd plate (keeps glossy white center exposed!)
        if idx % 3 == 0:
            parts.append(create_lathe_mesh(
                f"PlateRim_{idx}",
                [(0.32, 0.052), (0.362, 0.058), (0.345, 0.067), (0.31, 0.058), (0.32, 0.052)],
                segments=26, mat=m_porcelain_trim, loc=(px, py, pz), rot=(rx, ry, idx * 0.35), cap_ends=False,
            ))

    # Secondary shorter plate stack + bright yellow dish sponge on right side of tub
    for idx in range(4):
        pz = 0.26 + idx * 0.066
        parts.append(create_lathe_mesh(f"SidePlate_{idx}", plate_prof, segments=24, mat=m_porcelain, loc=(0.34, -0.06, pz), rot=(0.03 * (idx % 2), -0.04, idx * 0.4)))
    parts.append(create_beveled_prism("Dish_Sponge", (0.24, 0.16, 0.09), (0.36, -0.22, 0.56), rot=(0.12, -0.18, 0.35), bevel_w=0.022, bevel_segs=2, mat=m_sponge))

    # Sculpted cluster of glossy soap-bubble spheres around the tub & stack!
    bubble_specs = [
        (-0.46, -0.26, 0.34, 0.11), (-0.34, -0.34, 0.42, 0.085), (0.08, -0.32, 0.36, 0.10),
        (0.48,  0.22, 0.38, 0.095), (-0.02, 0.26, 0.44, 0.09), (-0.36, 0.18, 0.68, 0.08),
        (0.14,  0.14, 0.78, 0.075), (-0.18, -0.16, 0.96, 0.095), (0.04, -0.12, 1.06, 0.07),
    ]
    for i, (bx, by, bz, br) in enumerate(bubble_specs):
        parts.append(create_uv_sphere(f"SoapBubble_{i}", radius=br, loc=(bx, by, bz), segments=16, rings=12, mat=m_suds))

    out_glb = os.path.join(out_dir, "prop_dish_pile_v12b.glb")
    qa_png = os.path.join(qc_dir, "08-glossy-dish-pile-v12b-pbr-qa.png")
    return join_and_bake_pbr_glb(
        objects=parts,
        asset_name="Prop_Dish_Pile_v12b",
        out_glb_path=out_glb,
        bake_res=bake_res,
        bake_samples=bake_samples,
        center_xy=True,
        qa_sheet_path=qa_png,
        bake_emission=True,
    )


# =============================================================================
# 9. MICRO-PROP: BRIGGS' WHITE DISH-WASHING APRON (prop_white_apron_v12b.glb)
# Sized to parent cleanly onto Briggs' Roblox torso!
# =============================================================================

def build_white_apron(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_white_cloth = make_fabric_mat("Apron_CrispWhite", (242, 245, 250), roughness=0.72)
    m_trim_blue = make_fabric_mat("Apron_SkyTrim", (82, 174, 242), roughness=0.70)
    m_sponge = make_procedural_pbr_mat(
        "Apron_Sponge", (255, 224, 54), (180, 136, 18), (255, 248, 162),
        roughness=0.88, rough_var=0.08, metallic=0.0, noise_scale=44.0, bump_strength=0.28,
    )

    # Lower skirt & upper chest bib of clean white dish apron
    parts.append(create_beveled_prism("Apron_Skirt", (1.02, 0.07, 0.62), (0, 0, 0.31), bevel_w=0.022, bevel_segs=2, mat=m_white_cloth))
    parts.append(create_beveled_prism("Apron_Bib", (0.64, 0.07, 0.44), (0, 0, 0.80), bevel_w=0.022, bevel_segs=2, mat=m_white_cloth))
    # Sky-blue stitched waist belt & hem border for pop against purple coat
    parts.append(create_beveled_prism("Apron_WaistBand", (1.08, 0.09, 0.09), (0, -0.01, 0.60), bevel_w=0.018, bevel_segs=2, mat=m_trim_blue))
    parts.append(create_beveled_prism("Apron_BottomHem", (1.04, 0.08, 0.06), (0, -0.005, 0.04), bevel_w=0.014, bevel_segs=2, mat=m_trim_blue))
    # Front utility pocket with bright yellow sponge peeking out!
    parts.append(create_beveled_prism("Apron_Pocket", (0.48, 0.06, 0.28), (0, -0.055, 0.34), bevel_w=0.018, bevel_segs=2, mat=m_white_cloth))
    parts.append(create_beveled_prism("Apron_PocketTrim", (0.50, 0.07, 0.045), (0, -0.060, 0.47), bevel_w=0.010, bevel_segs=2, mat=m_trim_blue))
    parts.append(create_beveled_prism("Apron_PocketSponge", (0.20, 0.07, 0.14), (0.09, -0.065, 0.50), rot=(0, -0.22, 0), bevel_w=0.018, bevel_segs=2, mat=m_sponge))

    # Neck strap loop curving cleanly behind top bib
    neck_pts = [
        (-0.24, 0.02, 1.00, 0.028),
        (-0.22, 0.18, 1.18, 0.028),
        (0.00,  0.28, 1.24, 0.028),
        (0.22,  0.18, 1.18, 0.028),
        (0.24,  0.02, 1.00, 0.028),
    ]
    parts.append(create_tube_along_points("Apron_NeckStrap", neck_pts, ring_segs=14, mat=m_trim_blue, smooth_steps=4))

    # Side waist wrap-around tie straps
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        tie_pts = [
            (side * 0.52, 0.00, 0.60, 0.026),
            (side * 0.56, 0.28, 0.59, 0.026),
            (side * 0.42, 0.54, 0.58, 0.026),
        ]
        parts.append(create_tube_along_points(f"Apron_WaistTie_{sname}", tie_pts, ring_segs=12, mat=m_trim_blue, smooth_steps=3))

    out_glb = os.path.join(out_dir, "prop_white_apron_v12b.glb")
    qa_png = os.path.join(qc_dir, "09-white-dish-apron-v12b-pbr-qa.png")
    return join_and_bake_pbr_glb(
        objects=parts,
        asset_name="Prop_White_Apron_v12b",
        out_glb_path=out_glb,
        bake_res=bake_res,
        bake_samples=bake_samples,
        center_xy=True,
        qa_sheet_path=qa_png,
        bake_emission=False,
    )


# =============================================================================
# 10. 20-SHARD 3D VORONOI-FRACTURED "RULE #43: BRIGGS WINS!" PLAQUE
# (prop_rule43_shatter_v12b.glb)
# True independent shard nodes (Shard_00..Shard_19) with centroid pivots,
# seamless planar front UV mapping, and glowing golden interior fracture edges!
# =============================================================================

def _clip_polygon_halfplane(poly, px, pz, nx, nz):
    """Clip 2D polygon [(x, z), ...] to keep points where (p - P) . N <= 0."""
    if not poly:
        return []
    out = []
    n = len(poly)
    for i in range(n):
        a = poly[i]
        b = poly[(i + 1) % n]
        da = (a[0] - px) * nx + (a[1] - pz) * nz
        db = (b[0] - px) * nx + (b[1] - pz) * nz
        if da <= 1e-7:
            out.append(a)
            if db > 1e-7:
                t = da / (da - db)
                out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
        elif db <= 1e-7:
            t = da / (da - db)
            out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return out


def _make_rule43_face_png(out_png):
    """Generate crisp 1024x384 crimson-and-gold 'RULE 43: BRIGGS WINS' plaque texture."""
    w, h = 1024, 384
    im = Image.new("RGB", (w, h), (42, 8, 18))
    dr = ImageDraw.Draw(im)
    for y in range(h):
        u = y / float(h)
        r = int(68 * (1 - u) + 28 * u)
        g = int(10 * (1 - u) + 5 * u)
        b = int(24 * (1 - u) + 12 * u)
        dr.line([(0, y), (w, y)], fill=(r, g, b))
    # Thick golden beveled border frame
    dr.rectangle((10, 10, w - 11, h - 11), outline=(255, 198, 64), width=14)
    dr.rectangle((28, 28, w - 29, h - 29), outline=(255, 72, 98), width=4)

    font_path = os.path.join(REPO_ROOT, "assets", "fonts", "LilitaOne-Regular.ttf")
    f_big = ImageFont.truetype(font_path, 118) if os.path.exists(font_path) else ImageFont.load_default()
    f_sub = ImageFont.truetype(font_path, 76) if os.path.exists(font_path) else ImageFont.load_default()

    # Centered bold text with crisp dark drop-shadow
    for dx, dy, col in ((5, 6, (10, 4, 8)), (0, 0, (255, 224, 92))):
        dr.text((w // 2 + dx, 122 + dy), "RULE 43:", font=f_big, fill=col, anchor="mm")
    for dx, dy, col in ((4, 5, (10, 4, 8)), (0, 0, (255, 114, 134))):
        dr.text((w // 2 + dx, 266 + dy), "BRIGGS WINS!", font=f_sub, fill=col, anchor="mm")

    im.save(out_png)
    return out_png


def build_rule43_shatter_plaque(out_dir, qc_dir):
    clear_scene()
    W_PLQ, H_PLQ, D_PLQ = 2.60, 0.98, 0.11

    tmp_dir = tempfile.mkdtemp(prefix="rule43_shatter_")
    face_png = _make_rule43_face_png(os.path.join(tmp_dir, "rule43_face.png"))

    # Material 0: Crisp textured glowing front plaque face
    mat_face = bpy.data.materials.new("Rule43_FrontFace")
    mat_face.use_nodes = True
    nt = mat_face.node_tree
    nt.nodes.clear()
    out_n = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    nt.links.new(bsdf.outputs["BSDF"], out_n.inputs["Surface"])
    img = bpy.data.images.load(face_png, check_existing=False)
    img.colorspace_settings.name = "sRGB"
    img.pack()
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if "Emission Color" in bsdf.inputs:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = 0.72
    bsdf.inputs["Roughness"].default_value = 0.22
    bsdf.inputs["Metallic"].default_value = 0.25

    # Material 1: Blazing Molten-Gold Shatter Rim / Interior Fracture Edge!
    mat_crack = bpy.data.materials.new("Rule43_GoldFractureRim")
    mat_crack.use_nodes = True
    nt2 = mat_crack.node_tree
    nt2.nodes.clear()
    out2 = nt2.nodes.new("ShaderNodeOutputMaterial")
    bsdf2 = nt2.nodes.new("ShaderNodeBsdfPrincipled")
    nt2.links.new(bsdf2.outputs["BSDF"], out2.inputs["Surface"])
    bsdf2.inputs["Base Color"].default_value = col_srgb(255, 204, 64)
    bsdf2.inputs["Metallic"].default_value = 0.92
    bsdf2.inputs["Roughness"].default_value = 0.18
    if "Emission Color" in bsdf2.inputs:
        bsdf2.inputs["Emission Color"].default_value = col_srgb(255, 174, 38)
        bsdf2.inputs["Emission Strength"].default_value = 1.65

    # 20 Deterministic Jittered Voronoi Sites across [-W/2..W/2] x [0..H]
    sites = []
    cols, rows = 5, 4
    for r in range(rows):
        for c in range(cols):
            idx = r * cols + c
            jx = math.sin(idx * 17.3 + 1.1) * 0.16
            jz = math.cos(idx * 23.7 + 0.5) * 0.08
            sx = -W_PLQ * 0.5 + (c + 0.5) * (W_PLQ / cols) + jx
            sz = (r + 0.5) * (H_PLQ / rows) + jz
            sites.append((sx, sz))

    base_rect = [
        (-W_PLQ * 0.5, 0.0),
        (W_PLQ * 0.5, 0.0),
        (W_PLQ * 0.5, H_PLQ),
        (-W_PLQ * 0.5, H_PLQ),
    ]

    shard_objs = []
    shard_meta = []
    for i, (sx, sz) in enumerate(sites):
        poly = list(base_rect)
        for j, (ox, oz) in enumerate(sites):
            if i == j:
                continue
            mx, mz = (sx + ox) * 0.5, (sz + oz) * 0.5
            nx, nz = ox - sx, oz - sz
            poly = _clip_polygon_halfplane(poly, mx, mz, nx, nz)
        if len(poly) < 3:
            continue

        # Compute exact 2D centroid so every shard rotates cleanly around its center!
        cx = sum(p[0] for p in poly) / len(poly)
        cz = sum(p[1] for p in poly) / len(poly)

        bm = bmesh.new()
        uv_layer = bm.loops.layers.uv.new("UVMap")
        y_front = -D_PLQ * 0.5
        y_back = +D_PLQ * 0.5

        f_verts = [bm.verts.new((p[0] - cx, y_front, p[1] - cz)) for p in poly]
        b_verts = [bm.verts.new((p[0] - cx, y_back, p[1] - cz)) for p in poly]

        # Front face (Material 0 with exact seamless plaque UVs!)
        ff = bm.faces.new(f_verts)
        ff.material_index = 0
        for loop, p in zip(ff.loops, poly):
            u = (p[0] + W_PLQ * 0.5) / W_PLQ
            v = p[1] / H_PLQ
            loop[uv_layer].uv = (u, v)

        # Back face (Material 0 reversed, unmirrored U so tumbling shards stay readable!)
        bf = bm.faces.new(list(reversed(b_verts)))
        bf.material_index = 0
        for loop, p in zip(bf.loops, reversed(poly)):
            u = 1.0 - (p[0] + W_PLQ * 0.5) / W_PLQ
            v = p[1] / H_PLQ
            loop[uv_layer].uv = (u, v)

        # Interior fractured rim walls (Material 1: Blazing Molten Gold!)
        n = len(poly)
        for k in range(n):
            kn = (k + 1) % n
            sf = bm.faces.new((f_verts[kn], f_verts[k], b_verts[k], b_verts[kn]))
            sf.material_index = 1
            for loop in sf.loops:
                loop[uv_layer].uv = (0.5, 0.5)

        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        # Subtle crisp bevel on shard edges
        try:
            bmesh.ops.bevel(bm, geom=list(bm.edges), offset=0.004, segments=1, affect="EDGES", clamp_overlap=True)
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        except Exception:
            pass

        mesh = bpy.data.meshes.new(f"Shard_{i:02d}_Mesh")
        bm.to_mesh(mesh)
        bm.free()

        obj = bpy.data.objects.new(f"Shard_{i:02d}", mesh)
        bpy.context.collection.objects.link(obj)
        obj.location = (cx, 0.0, cz)
        obj.data.materials.append(mat_face)
        obj.data.materials.append(mat_crack)
        shard_objs.append(obj)
        shard_meta.append({"name": obj.name, "cx": round(cx, 4), "cz": round(cz, 4)})

    # Export all 20 independent shard nodes into one clean GLB!
    out_glb = os.path.join(out_dir, "prop_rule43_shatter_v12b.glb")
    os.makedirs(os.path.dirname(os.path.abspath(out_glb)), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for o in shard_objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = shard_objs[0]
    bpy.ops.export_scene.gltf(
        filepath=out_glb,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="AUTO",
    )

    # Render custom 4-panel Cycles Shatter QA Sheet (Intact, 25% Burst, 75% Explosion, Back/Rim Detail)!
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 24
    scene.cycles.use_denoising = True
    try:
        scene.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        pass
    world = bpy.data.worlds.new("ShatterQA_World")
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = col_srgb(16, 20, 32)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.55

    def add_area(lname, loc, target, energy, color_255, size):
        ld = bpy.data.lights.new(lname, type="AREA")
        ld.energy = energy
        ld.color = col_srgb(*color_255)[:3]
        ld.size = size
        lo = bpy.data.objects.new(lname, ld)
        bpy.context.collection.objects.link(lo)
        lo.location = loc
        lo.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        return lo

    center = Vector((0.0, 0.0, H_PLQ * 0.5))
    add_area("Key", Vector((2.2, -3.4, 2.4)), center, 160.0, (255, 240, 215), 2.0)
    add_area("Rim", Vector((-2.4, 2.8, 2.0)), center, 180.0, (255, 198, 96), 1.8)

    res = 640
    def shoot(path, loc, target, lens=44.0):
        cd = bpy.data.cameras.new("QACam")
        cd.lens = lens
        co = bpy.data.objects.new("QACam", cd)
        bpy.context.collection.objects.link(co)
        co.location = loc
        co.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        scene.camera = co
        scene.render.resolution_x = res
        scene.render.resolution_y = res
        scene.render.image_settings.file_format = "PNG"
        scene.render.filepath = path
        bpy.ops.render.render(write_still=True)
        bpy.data.objects.remove(co, do_unlink=True)

    orig_locs = [o.location.copy() for o in shard_objs]

    def set_explode(amount):
        for idx, (o, loc0) in enumerate(zip(shard_objs, orig_locs)):
            dvec = Vector((loc0.x, -0.35 + math.sin(idx * 3.1) * 0.45, loc0.z - H_PLQ * 0.5))
            if dvec.length < 0.05:
                dvec = Vector((0.0, -0.5, 0.2))
            o.location = loc0 + dvec * amount
            o.rotation_euler = Euler((
                math.sin(idx * 5.3) * amount * 1.3,
                math.cos(idx * 7.1) * amount * 1.1,
                math.sin(idx * 3.7) * amount * 1.4,
            ), "XYZ")

    p1 = os.path.join(tmp_dir, "s1_intact.png")
    p2 = os.path.join(tmp_dir, "s2_crack.png")
    p3 = os.path.join(tmp_dir, "s3_burst.png")
    p4 = os.path.join(tmp_dir, "s4_edge.png")

    set_explode(0.0)
    shoot(p1, Vector((0.25, -3.55, H_PLQ * 0.5 + 0.15)), center, lens=44.0)
    set_explode(0.32)
    shoot(p2, Vector((0.45, -3.95, H_PLQ * 0.5 + 0.25)), center, lens=40.0)
    set_explode(0.95)
    shoot(p3, Vector((-0.65, -4.55, H_PLQ * 0.5 + 0.35)), center, lens=36.0)
    set_explode(0.45)
    shoot(p4, Vector((1.75, -2.15, H_PLQ * 0.5 + 0.32)), center, lens=52.0)

    sheet = Image.new("RGB", (res * 2, res * 2), (14, 18, 28))
    sheet.paste(Image.open(p1).convert("RGB"), (0, 0))
    sheet.paste(Image.open(p2).convert("RGB"), (res, 0))
    sheet.paste(Image.open(p3).convert("RGB"), (0, res))
    sheet.paste(Image.open(p4).convert("RGB"), (res, res))

    draw = ImageDraw.Draw(sheet)
    font_path = os.path.join(REPO_ROOT, "assets", "fonts", "LilitaOne-Regular.ttf")
    font = ImageFont.truetype(font_path, 24) if os.path.exists(font_path) else ImageFont.load_default()
    for txt, ox, oy in [
        ("1. INTACT RULE 43 (20 SEAMLESS SHARDS)", 0, 0),
        ("2. FRACTURE SNAP (32% EXPLODE)", res, 0),
        ("3. FULL 3D SHATTER BLAST (95% EXPLODE)", 0, res),
        ("4. GLOWING GOLD FRACTURE RIM DETAIL", res, res),
    ]:
        draw.rounded_rectangle((ox + 12, oy + 12, ox + res - 12, oy + 52), radius=8, fill=(12, 16, 26))
        draw.text((ox + 22, oy + 20), txt, font=font, fill=(255, 224, 92))

    qa_png = os.path.join(qc_dir, "10-rule43-shatter-20shards-v12b-qa.png")
    os.makedirs(os.path.dirname(os.path.abspath(qa_png)), exist_ok=True)
    sheet.save(qa_png)

    stats = inspect_glb_stats(out_glb)
    stats["shard_count"] = len(shard_objs)
    stats["shards"] = shard_meta
    print(f"[GLB] Exported 20-shard Shatter Plaque -> {json.dumps({k: v for k, v in stats.items() if k != 'shards'})}", flush=True)
    return stats


def main():
    args = parse_args()
    os.makedirs(args.out_dir, exist_ok=True)
    os.makedirs(args.qc_dir, exist_ok=True)

    results = {}
    results["arena_scoreboard_arch_v12b"] = build_vertical_stadium_arch(args.res, args.samples, args.out_dir, args.qc_dir)
    results["spinblox_championship_trophy_v12b"] = build_upgraded_golden_trophy(args.res, args.samples, args.out_dir, args.qc_dir)
    results["vault_marble_stand_button_v12b"] = build_marble_stand_and_red_button(args.res, args.samples, args.out_dir, args.qc_dir)
    results["town_bakery_fence_v12b"] = build_town_bakery_and_fence(args.res, args.samples, args.out_dir, args.qc_dir)
    results["town_bleachers_v12b"] = build_town_bleachers(args.res, args.samples, args.out_dir, args.qc_dir)
    results["prop_baker_pie_v12b"] = build_baker_pie(args.res, args.samples, args.out_dir, args.qc_dir)
    results["prop_vip_chair_v12b"] = build_vip_chair(args.res, args.samples, args.out_dir, args.qc_dir)
    results["prop_dish_pile_v12b"] = build_dish_pile(args.res, args.samples, args.out_dir, args.qc_dir)
    results["prop_white_apron_v12b"] = build_white_apron(args.res, args.samples, args.out_dir, args.qc_dir)
    results["prop_rule43_shatter_v12b"] = build_rule43_shatter_plaque(args.out_dir, args.qc_dir)

    report_path = os.path.join(args.qc_dir, "bake-report.json")
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)
    print(f"[ALL DONE] Baked & QA-rendered all 10 Ep8 v12b Vertical Upgrade assets -> {report_path}", flush=True)


if __name__ == "__main__":
    main()
