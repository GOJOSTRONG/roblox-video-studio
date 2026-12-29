#!/usr/bin/env python3
"""
Blender 5.3.1 Headless Cycles PBR Cozy Attic Magic Workshop Set Baker (v13)
===========================================================================
Builds & Cycles-bakes 7 high-craft architectural & storytelling PBR `.glb`
assets for our `CahBoo`-style Cozy Attic Magic Workshop (`projects/cahboo-poc-30s`):
  1. env_attic_bookshelf_v13.glb       - Packed oak bookcase w/ 30+ colorful angled spellbooks
  2. env_gothic_window_frame_v13.glb   - Arched gothic attic window frame w/ timber mullions & sill
  3. prop_alchemist_desk_v13.glb       - Heavy timber workbench w/ glowing potion flasks, books & scrolls
  4. prop_chalkboard_easel_v13.glb     - Wooden studio easel frame + chalk ledge (swappable CanvasTexture slate)
  5. prop_broken_twig_v13.glb          - Humble splintered wooden stick w/ hidden glowing cyan mana core
  6. prop_knight_greatsword_v13.glb    - Beveled royal steel & gold broadsword w/ crimson pommel gem
  7. prop_workshop_barrel_candles_v13.glb - Iron-banded oak barrel topped w/ melted candles & scrolls

Every asset gets 1024x1024 Cycles-baked Albedo + packed ORM (AO/Roughness/Metallic)
+ Tangent Normal (+ Emission where glowing), exact minY == 0.0000 grounding, and
its own 4-panel Cycles turnaround + PBR map QA sheet!

Run headless via GitHub Actions (`bake-blender-pbr.yml`):
  blender --background --factory-startup --python scripts/build_v13_magic_workshop_set.py -- --res 1024 --samples 16
"""

import argparse
import json
import math
import os
import random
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


def _make_glow_mat(name, base_255, em_255, em_str=0.85, roughness=0.16):
    return make_procedural_pbr_mat(
        name,
        base_255=base_255,
        crevice_255=(int(base_255[0] * 0.45), int(base_255[1] * 0.45), int(base_255[2] * 0.45)),
        edge_255=(min(255, base_255[0] + 60), min(255, base_255[1] + 60), min(255, base_255[2] + 60)),
        roughness=roughness,
        rough_var=0.05,
        metallic=0.10,
        noise_scale=12.0,
        bump_strength=0.05,
        emission_255=em_255,
        emission_strength=em_str,
    )


# =============================================================================
# 1. PACKED ATTIC BOOKSHELF (30+ ANGLED SPELLBOOKS & SCROLLS)
# =============================================================================

def bake_attic_bookshelf(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []
    rng = random.Random(101)

    m_oak = make_wood_mat("Shelf_DarkOak", (96, 58, 34), roughness=0.56)
    m_oak_dk = make_wood_mat("Shelf_DeepOak", (68, 40, 24), roughness=0.62)
    m_gold = make_brushed_metal_mat("Shelf_Gold", (236, 186, 62), roughness=0.26, metallic=0.86)
    m_paper = make_procedural_pbr_mat("Shelf_Parchment", (234, 218, 182), (168, 146, 112), (248, 238, 214), roughness=0.78, noise_scale=22.0, bump_strength=0.14)

    book_mats = [
        make_fabric_mat("Book_Crimson", (166, 36, 46), roughness=0.68),
        make_fabric_mat("Book_RoyalBlue", (42, 74, 148), roughness=0.68),
        make_fabric_mat("Book_Emerald", (38, 114, 72), roughness=0.68),
        make_fabric_mat("Book_Plum", (104, 46, 134), roughness=0.68),
        make_fabric_mat("Book_Amber", (184, 116, 36), roughness=0.66),
        make_fabric_mat("Book_Teal", (34, 112, 126), roughness=0.68),
        make_wood_mat("Book_Leather", (118, 66, 38), roughness=0.58),
    ]

    w, d, h = 2.80, 0.72, 4.10
    # Backboard, side stiles, crown cornice, bottom plinth
    parts.append(create_beveled_prism("BackPanel", (w - 0.14, 0.08, h - 0.14), (0, d * 0.5 - 0.05, h * 0.5), bevel_w=0.012, bevel_segs=2, mat=m_oak_dk))
    for sx in (-w * 0.5 + 0.09, w * 0.5 - 0.09):
        parts.append(create_beveled_prism(f"Side_{sx:.2f}", (0.18, d, h - 0.16), (sx, 0, h * 0.5), bevel_w=0.02, bevel_segs=2, mat=m_oak))
    parts.append(create_beveled_prism("BasePlinth", (w + 0.12, d + 0.08, 0.24), (0, -0.02, 0.12), bevel_w=0.025, bevel_segs=2, mat=m_oak_dk))
    parts.append(create_beveled_prism("CrownLower", (w + 0.14, d + 0.10, 0.16), (0, -0.03, h - 0.14), bevel_w=0.02, bevel_segs=2, mat=m_oak))
    parts.append(create_beveled_prism("CrownTop", (w + 0.28, d + 0.20, 0.16), (0, -0.06, h), bevel_w=0.028, bevel_segs=3, mat=m_oak_dk))

    # 5 horizontal shelves populated densely with upright, tilted & stacked spellbooks!
    shelf_zs = [0.28, 1.02, 1.76, 2.50, 3.24]
    for si, sz in enumerate(shelf_zs):
        parts.append(create_beveled_prism(f"Shelf_{si}", (w - 0.22, d - 0.06, 0.10), (0, 0.01, sz), bevel_w=0.015, bevel_segs=2, mat=m_oak))
        cur_x = -w * 0.5 + 0.24
        b_idx = 0
        while cur_x < w * 0.5 - 0.34:
            # Occasional horizontal stack or scroll bundle for cozy lived-in variety!
            if b_idx == 4 and si in (1, 3):
                for st in range(3):
                    bw = rng.uniform(0.36, 0.44)
                    bh = 0.095
                    bm = rng.choice(book_mats)
                    parts.append(create_beveled_prism(
                        f"Stack_{si}_{st}", (bw, 0.44, bh),
                        (cur_x + bw * 0.5, -0.02, sz + 0.05 + bh * 0.5 + st * bh),
                        rot=(0, 0, rng.uniform(-0.10, 0.10)), bevel_w=0.012, bevel_segs=2, mat=bm,
                    ))
                cur_x += 0.50
                b_idx += 1
                continue

            thick = rng.uniform(0.11, 0.18)
            bh = rng.uniform(0.42, 0.60)
            bd = rng.uniform(0.42, 0.54)
            tilt = rng.uniform(-0.20, 0.20) if (b_idx in (2, 7)) else rng.uniform(-0.04, 0.04)
            bm = book_mats[(si * 5 + b_idx) % len(book_mats)]
            bx = cur_x + thick * 0.5 + abs(tilt) * 0.18
            if bx + thick > w * 0.5 - 0.22:
                break
            parts.append(create_beveled_prism(
                f"Book_{si}_{b_idx}", (thick, bd, bh),
                (bx, -0.04 + rng.uniform(-0.04, 0.04), sz + 0.05 + bh * 0.5),
                rot=(0.0, tilt, rng.uniform(-0.04, 0.04)), bevel_w=0.014, bevel_segs=2, mat=bm,
            ))
            # Gold spine accent on every 3rd spellbook
            if b_idx % 3 == 0:
                parts.append(create_beveled_prism(
                    f"Spine_{si}_{b_idx}", (thick + 0.01, 0.025, 0.05),
                    (bx, -0.04 - bd * 0.5, sz + 0.05 + bh * 0.72),
                    rot=(0.0, tilt, 0.0), bevel_w=0.005, bevel_segs=1, mat=m_gold,
                ))
            cur_x = bx + thick * 0.5 + 0.02 + abs(tilt) * 0.18
            b_idx += 1

    # Add rolled scrolls on top shelf right corner
    for ri in range(3):
        parts.append(create_lathe_mesh(
            f"TopScroll_{ri}", [(0.0, 0.0), (0.055, 0.0), (0.055, 0.52), (0.0, 0.52)],
            segments=18, mat=m_paper,
            loc=(0.82 + ri * 0.12, -0.18, 3.35 + (0.08 if ri == 2 else 0.0)),
            rot=(math.radians(90), 0, rng.uniform(-0.14, 0.14)),
        ))

    return join_and_bake_pbr_glb(
        parts, "Env_Attic_Bookshelf_v13",
        os.path.join(out_dir, "env_attic_bookshelf_v13.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "env_attic_bookshelf_v13-qa.png"),
    )


# =============================================================================
# 2. ARCHED GOTHIC ATTIC WINDOW FRAME (OPEN FOR CASTLE SKYLINE + GOD RAYS!)
# =============================================================================

def bake_gothic_window_frame(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_stone = make_stone_marble_mat("Win_TrimStone", (156, 146, 134), roughness=0.66)
    m_wood = make_wood_mat("Win_Timber", (88, 54, 34), roughness=0.58)
    m_iron = make_brushed_metal_mat("Win_Iron", (52, 54, 64), roughness=0.42, metallic=0.82)

    w = 3.20
    h_rect = 2.75
    arch_r = w * 0.5

    # Chunky stone window sill at bottom (Z = 0..0.28)
    parts.append(create_beveled_prism("Sill_Base", (w + 0.68, 0.68, 0.24), (0, 0.0, 0.12), bevel_w=0.03, bevel_segs=3, mat=m_stone))
    parts.append(create_beveled_prism("Sill_WoodCap", (w + 0.44, 0.54, 0.10), (0, -0.02, 0.28), bevel_w=0.018, bevel_segs=2, mat=m_wood))

    # Left & right jamb pillars
    for sx in (-arch_r, arch_r):
        parts.append(create_beveled_prism(f"Jamb_{sx:.1f}", (0.34, 0.48, h_rect), (sx, 0, 0.26 + h_rect * 0.5), bevel_w=0.03, bevel_segs=3, mat=m_stone))
        parts.append(create_beveled_prism(f"InnerJamb_{sx:.1f}", (0.14, 0.34, h_rect), (sx * 0.89, 0, 0.26 + h_rect * 0.5), bevel_w=0.015, bevel_segs=2, mat=m_wood))

    # Swept Gothic Pointed Arch (smooth 24-seg tube along left & right curves meeting at peak!)
    arch_z0 = 0.26 + h_rect
    arch_pts = []
    steps = 14
    for i in range(steps + 1):
        ang = math.pi * (i / float(steps))
        ax = -math.cos(ang) * arch_r
        az = arch_z0 + math.sin(ang) * (arch_r * 0.96) + (math.sin(ang) ** 3) * 0.22
        arch_pts.append((ax, 0.0, az, 0.20))
    parts.append(create_tube_along_points("StoneArchOuter", arch_pts, ring_segs=22, mat=m_stone, smooth_steps=3))

    inner_arch_pts = [(x * 0.89, 0.0, arch_z0 + (z - arch_z0) * 0.89, 0.10) for (x, _, z, _) in arch_pts]
    parts.append(create_tube_along_points("WoodArchInner", inner_arch_pts, ring_segs=18, mat=m_wood, smooth_steps=3))

    # Keystone crest at top of gothic arch
    parts.append(create_beveled_prism("Arch_Keystone", (0.36, 0.52, 0.48), (0, 0, arch_z0 + arch_r * 1.18), bevel_w=0.03, bevel_segs=2, mat=m_stone))

    # Crisp dark timber & iron mullions (keeps huge open glass bays for castle skyline!)
    parts.append(create_beveled_prism("Mullion_CenterV", (0.11, 0.20, h_rect + arch_r * 1.04), (0, 0, 0.26 + (h_rect + arch_r * 1.04) * 0.5), bevel_w=0.012, bevel_segs=2, mat=m_wood))
    for mx in (-arch_r * 0.46, arch_r * 0.46):
        parts.append(create_beveled_prism(f"Mullion_SubV_{mx:.1f}", (0.075, 0.16, h_rect + arch_r * 0.72), (mx, 0, 0.26 + (h_rect + arch_r * 0.72) * 0.5), bevel_w=0.01, bevel_segs=2, mat=m_iron))
    for mz in (1.24, 2.24, arch_z0 + 0.02):
        parts.append(create_beveled_prism(f"Mullion_H_{mz:.1f}", (w - 0.14, 0.18, 0.10), (0, 0, mz), bevel_w=0.012, bevel_segs=2, mat=m_wood))

    return join_and_bake_pbr_glb(
        parts, "Env_Gothic_Window_Frame_v13",
        os.path.join(out_dir, "env_gothic_window_frame_v13.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "env_gothic_window_frame_v13-qa.png"),
    )


# =============================================================================
# 3. ALCHEMIST DESK (WOOD BENCH + GLOWING POTIONS + OPEN BOOK + CANDLES)
# =============================================================================

def bake_alchemist_desk(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_oak = make_wood_mat("Desk_Oak", (112, 68, 38), roughness=0.52)
    m_oak_dk = make_wood_mat("Desk_Frame", (76, 46, 28), roughness=0.60)
    m_iron = make_brushed_metal_mat("Desk_Iron", (56, 58, 68), roughness=0.38, metallic=0.84)
    m_brass = make_brushed_metal_mat("Desk_Brass", (236, 184, 62), roughness=0.24, metallic=0.88)
    m_cork = make_wood_mat("Desk_Cork", (174, 132, 82), roughness=0.82)
    m_paper = make_procedural_pbr_mat("Desk_Pages", (242, 230, 202), (186, 168, 134), (255, 248, 232), roughness=0.76, noise_scale=18.0, bump_strength=0.10)
    m_book_cov = make_fabric_mat("Desk_BookCover", (142, 34, 48), roughness=0.64)
    m_wax = make_procedural_pbr_mat("Desk_Wax", (244, 232, 206), (196, 178, 148), (255, 248, 236), roughness=0.44, noise_scale=10.0, bump_strength=0.10)

    m_cyan = _make_glow_mat("Potion_Cyan", (72, 228, 255), (54, 214, 255), 0.90)
    m_emerald = _make_glow_mat("Potion_Emerald", (68, 236, 134), (48, 218, 110), 0.85)
    m_amber = _make_glow_mat("Potion_Amber", (255, 186, 54), (255, 166, 36), 0.90)
    m_violet = _make_glow_mat("Potion_Violet", (196, 86, 255), (176, 66, 255), 0.85)
    m_flame = _make_glow_mat("Candle_Flame", (255, 212, 88), (255, 188, 52), 1.40, roughness=0.10)

    # Heavy table top & 4 chamfered legs + lower stretcher shelf
    top_z = 1.24
    parts.append(create_beveled_prism("DeskTop", (2.40, 1.18, 0.14), (0, 0, top_z), bevel_w=0.025, bevel_segs=3, mat=m_oak))
    parts.append(create_beveled_prism("DeskApron", (2.10, 0.96, 0.22), (0, 0, top_z - 0.16), bevel_w=0.018, bevel_segs=2, mat=m_oak_dk))
    for sx in (-1.02, 1.02):
        for sy in (-0.44, 0.44):
            parts.append(create_beveled_prism(f"Leg_{sx:.1f}_{sy:.1f}", (0.16, 0.16, top_z - 0.06), (sx, sy, (top_z - 0.06) * 0.5), bevel_w=0.02, bevel_segs=2, mat=m_oak_dk))
            parts.append(create_beveled_prism(f"CornerIron_{sx:.1f}_{sy:.1f}", (0.20, 0.20, 0.16), (sx * 1.10, sy * 1.20, top_z), bevel_w=0.012, bevel_segs=2, mat=m_iron))
    parts.append(create_beveled_prism("LowerShelf", (2.06, 0.84, 0.08), (0, 0, 0.34), bevel_w=0.014, bevel_segs=2, mat=m_oak))
    # Front drawer + brass ring handle
    parts.append(create_beveled_prism("Drawer", (0.82, 0.08, 0.16), (0, -0.50, top_z - 0.17), bevel_w=0.012, bevel_segs=2, mat=m_oak))
    parts.append(create_lathe_mesh("DrawerKnob", [(0.0, 0.0), (0.045, 0.02), (0.045, 0.05), (0.0, 0.06)], segments=18, mat=m_brass, loc=(0, -0.55, top_z - 0.17), rot=(math.radians(90), 0, 0)))

    # 4 Sculpted Lathe-Turned Glowing Alchemist Potion Flasks on Desk Left!
    flask_prof = [(0.0, 0.0), (0.12, 0.0), (0.15, 0.06), (0.15, 0.16), (0.065, 0.25), (0.055, 0.34), (0.072, 0.37), (0.05, 0.38), (0.0, 0.38)]
    potion_specs = [
        ("Flask_Cyan", (-0.82, -0.14, top_z + 0.07), 1.05, m_cyan),
        ("Flask_Emerald", (-0.54, 0.16, top_z + 0.07), 0.92, m_emerald),
        ("Flask_Amber", (-0.98, 0.20, top_z + 0.07), 0.84, m_amber),
        ("Flask_Violet", (-0.42, -0.26, top_z + 0.07), 0.78, m_violet),
    ]
    for pname, (px, py, pz), sc, pmat in potion_specs:
        prof_s = [(r * sc, z * sc) for (r, z) in flask_prof]
        parts.append(create_lathe_mesh(pname, prof_s, segments=24, mat=pmat, loc=(px, py, pz)))
        parts.append(create_lathe_mesh(
            f"{pname}_Cork", [(0.0, 0.0), (0.048 * sc, 0.0), (0.054 * sc, 0.08 * sc), (0.0, 0.08 * sc)],
            segments=16, mat=m_cork, loc=(px, py, pz + 0.36 * sc),
        ))

    # Open Spellbook Center-Front!
    parts.append(create_beveled_prism("OpenBook_CoverL", (0.36, 0.48, 0.03), (-0.18, -0.06, top_z + 0.09), rot=(0, -0.08, 0.08), bevel_w=0.008, bevel_segs=2, mat=m_book_cov))
    parts.append(create_beveled_prism("OpenBook_CoverR", (0.36, 0.48, 0.03), ( 0.18, -0.04, top_z + 0.09), rot=(0,  0.08, 0.08), bevel_w=0.008, bevel_segs=2, mat=m_book_cov))
    parts.append(create_beveled_prism("OpenBook_PagesL", (0.33, 0.44, 0.05), (-0.17, -0.06, top_z + 0.125), rot=(0, -0.10, 0.08), bevel_w=0.010, bevel_segs=2, mat=m_paper))
    parts.append(create_beveled_prism("OpenBook_PagesR", (0.33, 0.44, 0.05), ( 0.17, -0.04, top_z + 0.125), rot=(0,  0.10, 0.08), bevel_w=0.010, bevel_segs=2, mat=m_paper))

    # Stacked Books + Brass Candlestick w/ Glowing Flame on Desk Right!
    parts.append(create_beveled_prism("SideBook1", (0.44, 0.52, 0.11), (0.78, 0.16, top_z + 0.125), rot=(0, 0, -0.18), bevel_w=0.014, bevel_segs=2, mat=m_book_cov))
    parts.append(create_beveled_prism("SideBook2", (0.40, 0.46, 0.09), (0.76, 0.18, top_z + 0.225), rot=(0, 0, 0.12), bevel_w=0.014, bevel_segs=2, mat=m_oak_dk))
    c_x, c_y, c_z = 0.88, -0.26, top_z + 0.07
    parts.append(create_lathe_mesh("CandleDish", [(0.0, 0.0), (0.14, 0.0), (0.15, 0.03), (0.06, 0.05), (0.05, 0.12), (0.09, 0.14), (0.0, 0.14)], segments=22, mat=m_brass, loc=(c_x, c_y, c_z)))
    parts.append(create_lathe_mesh("CandleWax", [(0.0, 0.0), (0.065, 0.0), (0.068, 0.22), (0.058, 0.30), (0.0, 0.28)], segments=20, mat=m_wax, loc=(c_x, c_y, c_z + 0.13)))
    parts.append(create_lathe_mesh("CandleFlame", [(0.0, 0.0), (0.032, 0.03), (0.024, 0.08), (0.0, 0.13)], segments=16, mat=m_flame, loc=(c_x, c_y, c_z + 0.42)))

    return join_and_bake_pbr_glb(
        parts, "Prop_Alchemist_Desk_v13",
        os.path.join(out_dir, "prop_alchemist_desk_v13.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_alchemist_desk_v13-qa.png"),
        bake_emission=True,
    )


# =============================================================================
# 4. READABLE CHALKBOARD EASEL (WOODEN A-FRAME + CHALK TRAY)
# =============================================================================

def bake_chalkboard_easel(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_oak = make_wood_mat("Easel_Oak", (128, 82, 46), roughness=0.52)
    m_slate = make_stone_marble_mat("Easel_Slate", (34, 52, 44), roughness=0.78)
    m_chalk_w = make_procedural_pbr_mat("Chalk_W", (246, 246, 242), (205, 205, 200), (255, 255, 255), roughness=0.88, bump_strength=0.08)
    m_chalk_c = make_procedural_pbr_mat("Chalk_C", (112, 224, 255), (68, 162, 194), (190, 246, 255), roughness=0.88, bump_strength=0.08)

    # 3 Tripod Easel Legs (two front legs tilted slightly back, one rear strut)
    for sx in (-0.72, 0.72):
        parts.append(create_beveled_prism(f"FrontLeg_{sx:.1f}", (0.12, 0.12, 3.00), (sx * 0.88, -0.14, 1.48), rot=(-0.11, -sx * 0.08, 0.0), bevel_w=0.015, bevel_segs=2, mat=m_oak))
    parts.append(create_beveled_prism("BackStrut", (0.12, 0.12, 2.86), (0.0, 0.56, 1.38), rot=(0.34, 0.0, 0.0), bevel_w=0.015, bevel_segs=2, mat=m_oak))
    parts.append(create_beveled_prism("CrossBar", (1.66, 0.10, 0.12), (0.0, -0.22, 0.78), bevel_w=0.014, bevel_segs=2, mat=m_oak))

    # Beveled Chalkboard Frame & Dark Green Slate Backing (tilted -0.11 rad to match easel!)
    bz, by = 1.92, -0.18
    bw, bh = 1.96, 1.44
    parts.append(create_beveled_prism("SlateBoard", (bw - 0.16, 0.07, bh - 0.16), (0, by, bz), rot=(-0.11, 0, 0), bevel_w=0.010, bevel_segs=2, mat=m_slate))
    # 4 Frame Rails
    parts.append(create_beveled_prism("Frame_Top", (bw, 0.13, 0.12), (0, by + 0.07, bz + bh * 0.5 - 0.04), rot=(-0.11, 0, 0), bevel_w=0.018, bevel_segs=2, mat=m_oak))
    parts.append(create_beveled_prism("Frame_Bot", (bw + 0.16, 0.24, 0.14), (0, by - 0.12, bz - bh * 0.5 + 0.04), rot=(-0.11, 0, 0), bevel_w=0.020, bevel_segs=2, mat=m_oak))
    for sx in (-bw * 0.5 + 0.06, bw * 0.5 - 0.06):
        parts.append(create_beveled_prism(f"Frame_S_{sx:.1f}", (0.12, 0.13, bh), (sx, by, bz), rot=(-0.11, 0, 0), bevel_w=0.018, bevel_segs=2, mat=m_oak))

    # Resting chalk sticks on ledge
    parts.append(create_lathe_mesh("ChalkStick1", [(0.0, 0.0), (0.024, 0.0), (0.024, 0.22), (0.0, 0.22)], segments=14, mat=m_chalk_w, loc=(-0.45, by - 0.19, bz - bh * 0.5 + 0.12), rot=(0, math.radians(90), 0.12)))
    parts.append(create_lathe_mesh("ChalkStick2", [(0.0, 0.0), (0.024, 0.0), (0.024, 0.18), (0.0, 0.18)], segments=14, mat=m_chalk_c, loc=( 0.28, by - 0.19, bz - bh * 0.5 + 0.12), rot=(0, math.radians(90), -0.18)))

    return join_and_bake_pbr_glb(
        parts, "Prop_Chalkboard_Easel_v13",
        os.path.join(out_dir, "prop_chalkboard_easel_v13.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_chalkboard_easel_v13-qa.png"),
    )


# =============================================================================
# 5. HUMBLE BROKEN WOODEN MAGIC STICK (WITH HIDDEN GLOWING CYAN MANA CORE!)
# =============================================================================

def bake_broken_twig(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_bark = make_wood_mat("Twig_Bark", (104, 66, 38), roughness=0.72)
    m_wrap = make_fabric_mat("Twig_ClothWrap", (196, 44, 54), roughness=0.74)
    m_core = _make_glow_mat("Twig_ManaCore", (92, 236, 255), (72, 224, 255), 1.35, roughness=0.14)
    m_gold = make_brushed_metal_mat("Twig_BrassBand", (242, 192, 62), roughness=0.26, metallic=0.88)

    # Crooked gnarled wooden wand/stick (2.1m tall so it reads boldly in 9:16 R6 hands!)
    stick_pts = [
        (0.00, 0.00, 0.00, 0.075),
        (0.02, 0.01, 0.48, 0.068),
        (-0.04, 0.02, 0.96, 0.064),
        (0.05, -0.02, 1.44, 0.058),
        (-0.02, 0.02, 1.86, 0.046),
        (0.06, 0.00, 2.12, 0.024),
    ]
    parts.append(create_tube_along_points("Twig_MainShaft", stick_pts, ring_segs=20, mat=m_bark, smooth_steps=5))

    # Small side splinter branch & crooked notch (why Briggs laughs at it!)
    branch_pts = [
        (0.04, -0.01, 1.38, 0.042),
        (0.18, 0.02, 1.56, 0.032),
        (0.28, 0.04, 1.72, 0.014),
    ]
    parts.append(create_tube_along_points("Twig_Branch", branch_pts, ring_segs=14, mat=m_bark, smooth_steps=4))

    # Red cloth grip wrap near handle + tiny tarnished brass ring
    for wi in range(5):
        parts.append(create_lathe_mesh(
            f"GripWrap_{wi}", [(0.0, 0.0), (0.088, 0.0), (0.092, 0.055), (0.086, 0.075), (0.0, 0.075)],
            segments=20, mat=m_wrap, loc=(0.01, 0.0, 0.34 + wi * 0.072), rot=(0.04, -0.05, 0.0),
        ))
    parts.append(create_lathe_mesh("BrassCollar", [(0.0, 0.0), (0.082, 0.0), (0.086, 0.04), (0.082, 0.08), (0.0, 0.08)], segments=20, mat=m_gold, loc=(0.02, -0.01, 1.24)))

    # Glowing faceted cyan mana crystal peeking out of the crooked top fork!
    parts.append(create_beveled_prism("ManaCrystal", (0.14, 0.14, 0.24), (0.08, 0.01, 1.66), rot=(0.24, -0.32, 0.45), bevel_w=0.032, bevel_segs=2, mat=m_core))

    return join_and_bake_pbr_glb(
        parts, "Prop_Broken_Twig_v13",
        os.path.join(out_dir, "prop_broken_twig_v13.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_broken_twig_v13-qa.png"),
        bake_emission=True,
    )


# =============================================================================
# 6. ROYAL KNIGHT GREATSWORD (FOR BRIGGS' DRAMATIC SLASH!)
# =============================================================================

def bake_knight_greatsword(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_steel = make_brushed_metal_mat("Sword_Steel", (214, 224, 238), roughness=0.18, metallic=0.95)
    m_dark_steel = make_brushed_metal_mat("Sword_Fuller", (92, 98, 118), roughness=0.28, metallic=0.88)
    m_gold = make_brushed_metal_mat("Sword_Gold", (250, 200, 56), roughness=0.20, metallic=0.94)
    m_leather = make_fabric_mat("Sword_Grip", (64, 34, 48), roughness=0.68)
    m_gem = _make_glow_mat("Sword_RubyGem", (255, 62, 94), (255, 42, 78), 1.15, roughness=0.12)

    # Pommel + leather hilt
    parts.append(create_lathe_mesh("Pommel", [(0.0, 0.0), (0.09, 0.05), (0.12, 0.12), (0.08, 0.20), (0.0, 0.22)], segments=24, mat=m_gold))
    parts.append(create_lathe_mesh("Grip", [(0.0, 0.20), (0.068, 0.20), (0.072, 0.48), (0.068, 0.78), (0.0, 0.78)], segments=22, mat=m_leather))
    # Sculpted winged crossguard + glowing ruby core
    parts.append(create_beveled_prism("CrossGuard_Center", (0.86, 0.18, 0.18), (0, 0, 0.84), bevel_w=0.032, bevel_segs=3, mat=m_gold))
    for sx in (-0.48, 0.48):
        parts.append(create_beveled_prism(f"GuardWing_{sx:.1f}", (0.28, 0.15, 0.15), (sx, 0, 0.90), rot=(0, -sx * 0.65, 0), bevel_w=0.025, bevel_segs=2, mat=m_gold))
    parts.append(create_beveled_prism("GuardGem", (0.14, 0.22, 0.14), (0, 0, 0.84), rot=(0, 0.785, 0), bevel_w=0.022, bevel_segs=2, mat=m_gem))

    # Broad beveled blade + central dark fuller + tapered sword tip (Z: 0.92 -> 3.40)
    parts.append(create_beveled_prism("Blade_Main", (0.30, 0.085, 2.02), (0, 0, 1.93), bevel_w=0.028, bevel_segs=2, mat=m_steel))
    parts.append(create_beveled_prism("Blade_Fuller", (0.10, 0.095, 1.62), (0, 0, 1.78), bevel_w=0.014, bevel_segs=2, mat=m_dark_steel))
    parts.append(create_beveled_prism("Blade_Tip", (0.21, 0.070, 0.44), (0, 0, 3.06), rot=(0, 0.0, 0), bevel_w=0.022, bevel_segs=2, mat=m_steel))
    parts.append(create_lathe_mesh("Blade_Point", [(0.0, 0.0), (0.12, 0.0), (0.04, 0.28), (0.0, 0.42)], segments=4, mat=m_steel, loc=(0, 0, 3.16), rot=(0, 0, math.radians(45))))

    return join_and_bake_pbr_glb(
        parts, "Prop_Knight_Greatsword_v13",
        os.path.join(out_dir, "prop_knight_greatsword_v13.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_knight_greatsword_v13-qa.png"),
        bake_emission=True,
    )


# =============================================================================
# 7. OAK STORAGE BARREL + MELTED CANDLES & SCROLLS (FOREGROUND/MIDGROUND CLUTTER)
# =============================================================================

def bake_barrel_candles(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_oak = make_wood_mat("Barrel_Oak", (116, 74, 42), roughness=0.58)
    m_iron = make_brushed_metal_mat("Barrel_Iron", (52, 56, 66), roughness=0.40, metallic=0.84)
    m_wax = make_procedural_pbr_mat("Barrel_Wax", (246, 234, 206), (194, 174, 142), (255, 248, 236), roughness=0.42, noise_scale=12.0, bump_strength=0.12)
    m_flame = _make_glow_mat("Barrel_Flame", (255, 214, 92), (255, 184, 48), 1.45, roughness=0.10)
    m_paper = make_procedural_pbr_mat("Barrel_Scroll", (238, 222, 186), (174, 152, 118), (250, 240, 218), roughness=0.76, noise_scale=18.0, bump_strength=0.12)

    # Bulged oak barrel (32-segment lathe, Z: 0.0 -> 1.32)
    barrel_prof = [
        (0.0, 0.0), (0.48, 0.0), (0.52, 0.16), (0.58, 0.44), (0.60, 0.66),
        (0.58, 0.88), (0.52, 1.16), (0.48, 1.32), (0.44, 1.32), (0.44, 1.26), (0.0, 1.26),
    ]
    parts.append(create_lathe_mesh("BarrelBody", barrel_prof, segments=32, mat=m_oak, cap_ends=False))
    # 3 Iron barrel hoops
    for hz, hr in ((0.18, 0.545), (0.66, 0.618), (1.14, 0.545)):
        parts.append(create_lathe_mesh(f"Hoop_{hz:.2f}", [(hr - 0.015, 0.0), (hr, 0.0), (hr, 0.085), (hr - 0.015, 0.085)], segments=32, mat=m_iron, loc=(0, 0, hz - 0.04)))

    # Trio of chunky melted wax candles + flames on top of barrel!
    for ci, (cx, cy, ch) in enumerate(((-0.14, -0.06, 0.42), (0.08, -0.14, 0.30), (0.02, 0.12, 0.24))):
        parts.append(create_lathe_mesh(f"Wax_{ci}", [(0.0, 0.0), (0.08, 0.0), (0.084, ch * 0.72), (0.072, ch), (0.0, ch - 0.02)], segments=20, mat=m_wax, loc=(cx, cy, 1.26)))
        parts.append(create_lathe_mesh(f"Flame_{ci}", [(0.0, 0.0), (0.036, 0.04), (0.026, 0.09), (0.0, 0.15)], segments=16, mat=m_flame, loc=(cx, cy, 1.26 + ch - 0.01)))

    # Rolled scroll leaning against barrel side
    parts.append(create_lathe_mesh("Scroll", [(0.0, 0.0), (0.06, 0.0), (0.06, 0.62), (0.0, 0.62)], segments=18, mat=m_paper, loc=(-0.22, 0.22, 1.28), rot=(0.0, math.radians(82), 0.48)))

    return join_and_bake_pbr_glb(
        parts, "Prop_Workshop_Barrel_Candles_v13",
        os.path.join(out_dir, "prop_workshop_barrel_candles_v13.glb"),
        bake_res=bake_res, bake_samples=bake_samples,
        qa_sheet_path=os.path.join(qc_dir, "prop_workshop_barrel_candles_v13-qa.png"),
        bake_emission=True,
    )


def main():
    args = parse_args()
    os.makedirs(args.out_dir, exist_ok=True)
    os.makedirs(args.qc_dir, exist_ok=True)

    bakers = [
        ("env_attic_bookshelf_v13", bake_attic_bookshelf),
        ("env_gothic_window_frame_v13", bake_gothic_window_frame),
        ("prop_alchemist_desk_v13", bake_alchemist_desk),
        ("prop_chalkboard_easel_v13", bake_chalkboard_easel),
        ("prop_broken_twig_v13", bake_broken_twig),
        ("prop_knight_greatsword_v13", bake_knight_greatsword),
        ("prop_workshop_barrel_candles_v13", bake_barrel_candles),
    ]

    report = {}
    for key, fn in bakers:
        print(f"\n================ BAKING {key} ================", flush=True)
        report[key] = fn(args.res, args.samples, args.out_dir, args.qc_dir)

    report_path = os.path.join(args.qc_dir, "bake-report.json")
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    print(f"\n[DONE] All 7 Cozy Attic Magic Workshop PBR GLBs baked -> {report_path}", flush=True)


if __name__ == "__main__":
    main()
