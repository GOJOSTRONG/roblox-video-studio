#!/usr/bin/env python3
"""
Episode 9 (Orange Cat Genetics — Zack D. Films Style) Cycles PBR Asset Suite (v12)
==================================================================================
Builds & Cycles-bakes 9 hero 3D assets combining the iconic Purrfect Harvest voxel
cat cast (Marmalade Chonk, Lucky Calico, Snowball) with smooth glossy Zack D. Films
biological & studio-diorama 3D explainer props:

  1. cat_marmalade_male_v12.glb    (Marmalade Chonk orange tabby + sky-blue collar)
  2. cat_marmalade_female_v12.glb  (Rare Female orange tabby + ruby ear bow + gold star)
  3. cat_lucky_calico_v12.glb      (Lucky Calico: charcoal/orange/cream + 4-leaf clover)
  4. cat_snowball_blank_v12.glb    (Snowball blank white cat for cutaway color-morph)
  5. bio_chromosome_x_orange_v12.glb (Smooth sculpted glowing Orange X Chromosome)
  6. bio_chromosome_x_black_v12.glb  (Smooth sculpted glossy Obsidian Charcoal X)
  7. bio_chromosome_y_stub_v12.glb   (Compact metallic Sky-Blue stubby Y Chromosome)
  8. bio_hair_follicle_tunnel_v12.glb (Macro shingled golden-orange fur fly-through tube)
  9. bio_genetics_pedestal_v12.glb   (Zack-style white/chrome studio turntable + twin lock rings)

Run headless on GitHub Actions via bake-blender-pbr.yml:
  blender --background --factory-startup \
    --python scripts/build_v12_orange_cat_genetics.py -- --res 1024 --samples 14
"""

import argparse
import json
import math
import os
import sys

import bpy
import bmesh
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
sys.path.insert(0, SCRIPT_DIR)

from blender_pbr_baker import (
    clear_scene,
    set_smooth_weighted,
    make_brushed_metal_mat,
    make_procedural_pbr_mat,
    make_fabric_mat,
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


def create_uv_sphere(name, radius=0.1, loc=(0, 0, 0), scale=(1, 1, 1), segments=22, rings=14, mat=None):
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


def make_plush_voxel_mat(name, base_255, roughness=0.58, bump=0.14):
    """Tactile Zack-meets-Purrfect-Harvest soft satin-plush material for voxel cats."""
    return make_procedural_pbr_mat(
        name,
        base_255=base_255,
        crevice_255=(int(base_255[0] * 0.62), int(base_255[1] * 0.58), int(base_255[2] * 0.56)),
        edge_255=(min(255, int(base_255[0] * 1.12 + 12)), min(255, int(base_255[1] * 1.12 + 12)), min(255, int(base_255[2] * 1.12 + 12))),
        roughness=roughness,
        rough_var=0.08,
        metallic=0.0,
        noise_scale=28.0,
        bump_strength=bump,
        ao_dist=0.28,
        ao_strength=0.45,
        edge_strength=0.24,
    )


# =============================================================================
# SHARED PURRFECT HARVEST VOXEL CAT BUILDER (Blender Z-up, -Y = Front!)
# Matches Marmalade_Chonk.png, Lucky_Calico.png & Snowball_Cat.png faithfully!
# =============================================================================

def _build_purrfect_cat_parts(variant="male_orange"):
    """
    Construct a faithfully proportioned Purrfect Harvest cubic voxel cat
    (Blender coords: -Y faces front camera -> +Z front in glTF Y-up, minZ = 0.0).
    """
    parts = []

    # Shared facial & accent materials
    m_orange   = make_plush_voxel_mat("Cat_Orange",   (244, 146, 56), roughness=0.56)
    m_or_dark  = make_plush_voxel_mat("Cat_OrStripe", (196, 88, 26),  roughness=0.60)
    m_charcoal = make_plush_voxel_mat("Cat_Charcoal", (62, 69, 82),   roughness=0.58)
    m_cream    = make_plush_voxel_mat("Cat_Cream",    (250, 245, 232), roughness=0.56)
    m_white    = make_plush_voxel_mat("Cat_PureWhite",(246, 248, 252), roughness=0.52)
    m_sclera   = make_procedural_pbr_mat(
        "Cat_EyeWhite", (255, 255, 255), (218, 224, 234), (255, 255, 255),
        roughness=0.18, rough_var=0.02, metallic=0.0, bump_strength=0.01,
        emission_255=(240, 244, 252), emission_strength=0.18,
    )
    m_pupil    = make_procedural_pbr_mat(
        "Cat_Pupil", (22, 26, 38), (10, 12, 18), (62, 70, 92),
        roughness=0.10, rough_var=0.02, metallic=0.05, bump_strength=0.01,
    )
    m_pink     = make_plush_voxel_mat("Cat_PinkNose", (248, 152, 174), roughness=0.50, bump=0.08)
    m_ear_in   = make_plush_voxel_mat("Cat_EarPeach", (250, 182, 154), roughness=0.58, bump=0.08)
    m_blush    = make_plush_voxel_mat("Cat_Blush",    (246, 134, 162), roughness=0.62, bump=0.06)
    m_mouth    = make_plush_voxel_mat("Cat_Mouth",    (56, 38, 44),    roughness=0.62, bump=0.04)
    m_gold     = make_procedural_pbr_mat(
        "Cat_GoldCharm", (255, 206, 62), (130, 92, 18), (255, 244, 172),
        roughness=0.18, rough_var=0.04, metallic=0.96, bump_strength=0.05,
    )
    m_silver   = make_brushed_metal_mat("Cat_SilverBell", (214, 224, 238), roughness=0.18, metallic=0.94)
    m_blue_col = make_fabric_mat("Cat_BlueCollar", (44, 152, 248), roughness=0.54)
    m_ruby_bow = make_fabric_mat("Cat_RubyBow", (244, 52, 118), roughness=0.52)
    m_green_cl = make_fabric_mat("Cat_GreenCollar", (54, 168, 72), roughness=0.56)
    m_red_col  = make_fabric_mat("Cat_RedCollar", (228, 52, 64), roughness=0.56)

    is_orange = variant in ("male_orange", "female_orange")
    is_calico = variant == "lucky_calico"
    is_blank  = variant == "snowball_blank"

    body_main = m_orange if is_orange else (m_cream if is_calico else m_white)

    # 1. Four Chunky Grounded Paws (Z: 0.00 -> 0.34, exact minZ == 0.0!)
    paw_coords = [(-0.34, -0.34, "FL"), (0.34, -0.34, "FR"), (-0.34, 0.34, "BL"), (0.34, 0.34, "BR")]
    for px, py, tag in paw_coords:
        sock_mat = m_cream if not is_blank else m_white
        upper_mat = m_orange if is_orange else (m_cream if is_calico else m_white)
        parts.append(create_beveled_prism(f"PawSock_{tag}", (0.34, 0.34, 0.12), (px, py, 0.06), bevel_w=0.014, bevel_segs=2, mat=sock_mat))
        parts.append(create_beveled_prism(f"PawLeg_{tag}",  (0.32, 0.32, 0.24), (px, py, 0.23), bevel_w=0.014, bevel_segs=2, mat=upper_mat))
        if is_calico and tag == "FL":
            # Orange accent band on Lucky Calico's front-left leg!
            parts.append(create_beveled_prism("Calico_LegPatch", (0.335, 0.335, 0.07), (px, py, 0.28), bevel_w=0.008, bevel_segs=2, mat=m_orange))

    # 2. Iconic Cubic Body Core (Z: 0.34 -> 1.46, center Z = 0.90)
    parts.append(create_beveled_prism("Cat_BodyCore", (1.14, 1.14, 1.12), (0.0, 0.0, 0.90), bevel_w=0.024, bevel_segs=2, mat=body_main))

    if is_orange:
        # Forehead tabby "M" stripes + crown stripe + back tiger bars + fluffy side cheek tufts!
        parts.append(create_beveled_prism("M_BarTop",  (0.62, 0.05, 0.11), (0.0, -0.568, 1.32), bevel_w=0.008, bevel_segs=2, mat=m_or_dark))
        for sx, sh, sz in ((-0.25, 0.22, 1.24), (0.0, 0.28, 1.21), (0.25, 0.22, 1.24)):
            parts.append(create_beveled_prism(f"M_Leg_{sx:.2f}", (0.12, 0.055, sh), (sx, -0.570, sz), bevel_w=0.008, bevel_segs=2, mat=m_or_dark))
        # Crown & dorsal back stripes
        parts.append(create_beveled_prism("Crown_Stripe", (0.16, 0.34, 0.06), (0.0, -0.18, 1.46), bevel_w=0.010, bevel_segs=2, mat=m_or_dark))
        for idx, by in enumerate((-0.05, 0.24, 0.46)):
            parts.append(create_beveled_prism(f"Back_Stripe_{idx}", (1.16, 0.12, 0.10), (0.0, by, 1.42), bevel_w=0.008, bevel_segs=2, mat=m_or_dark))
        # Chunky side cheek fluff tufts (iconic Marmalade Chonk silhouette!)
        for side, stag in ((-1.0, "L"), (1.0, "R")):
            parts.append(create_beveled_prism(f"CheekTuftA_{stag}", (0.10, 0.72, 0.46), (side * 0.59, 0.06, 0.80), bevel_w=0.014, bevel_segs=2, mat=m_orange))
            parts.append(create_beveled_prism(f"CheekTuftB_{stag}", (0.10, 0.48, 0.24), (side * 0.63, 0.12, 0.76), bevel_w=0.012, bevel_segs=2, mat=m_orange))
            parts.append(create_beveled_prism(f"SideStripe_{stag}", (0.12, 0.16, 0.12), (side * 0.61, -0.08, 0.94), bevel_w=0.008, bevel_segs=2, mat=m_or_dark))

    elif is_calico:
        # Lucky Calico iconic asymmetric face/head/flank patches (Charcoal Left -X, Orange Right +X)!
        # Left Charcoal patch covering upper-left face, top-left crown & left flank
        parts.append(create_beveled_prism("Calico_CharFaceL",  (0.56, 0.12, 0.54), (-0.30, -0.53, 1.20), bevel_w=0.014, bevel_segs=2, mat=m_charcoal))
        parts.append(create_beveled_prism("Calico_CharSideL",  (0.12, 0.88, 0.66), (-0.54, -0.06, 1.14), bevel_w=0.014, bevel_segs=2, mat=m_charcoal))
        parts.append(create_beveled_prism("Calico_CharTopL",   (0.58, 0.96, 0.08), (-0.29, -0.02, 1.44), bevel_w=0.012, bevel_segs=2, mat=m_charcoal))
        # Right Orange patch covering upper-right face, right flank & rear-left orange spot!
        parts.append(create_beveled_prism("Calico_OrFaceR",    (0.50, 0.12, 0.52), (+0.33, -0.53, 1.21), bevel_w=0.014, bevel_segs=2, mat=m_orange))
        parts.append(create_beveled_prism("Calico_OrSideR",    (0.12, 0.92, 0.72), (+0.54,  0.02, 1.11), bevel_w=0.014, bevel_segs=2, mat=m_orange))
        parts.append(create_beveled_prism("Calico_OrTopR",     (0.50, 0.86, 0.08), (+0.33,  0.06, 1.44), bevel_w=0.012, bevel_segs=2, mat=m_orange))
        parts.append(create_beveled_prism("Calico_OrBackSpot", (0.58, 0.12, 0.56), (-0.22, +0.53, 0.88), bevel_w=0.014, bevel_segs=2, mat=m_orange))

    # 3. Stepped Voxel Ears with Peach-Pink Inners (Z: 1.46 -> 1.84)
    for side, stag in ((-1.0, "L"), (1.0, "R")):
        ex = side * 0.40
        if is_calico:
            emat = m_charcoal if side < 0 else m_orange
        else:
            emat = body_main
        parts.append(create_beveled_prism(f"EarBase_{stag}", (0.30, 0.22, 0.14), (ex, -0.14, 1.52), bevel_w=0.012, bevel_segs=2, mat=emat))
        parts.append(create_beveled_prism(f"EarMid_{stag}",  (0.22, 0.20, 0.14), (ex + side * 0.04, -0.14, 1.65), bevel_w=0.012, bevel_segs=2, mat=emat))
        parts.append(create_beveled_prism(f"EarTip_{stag}",  (0.14, 0.18, 0.12), (ex + side * 0.08, -0.14, 1.77), bevel_w=0.010, bevel_segs=2, mat=emat))
        parts.append(create_beveled_prism(f"EarIn_{stag}",   (0.16, 0.06, 0.20), (ex + side * 0.02, -0.24, 1.60), bevel_w=0.008, bevel_segs=2, mat=m_ear_in))

    # Female Orange Cat Exclusive: Cute Sculpted Ruby-Pink Ribbon Bow at Left Ear Base!
    if variant == "female_orange":
        bx, by, bz = -0.32, -0.32, 1.54
        parts.append(create_beveled_prism("Bow_WingL", (0.20, 0.09, 0.15), (bx - 0.12, by, bz + 0.02), rot=(0.0, -0.25, 0.12), bevel_w=0.024, bevel_segs=2, mat=m_ruby_bow))
        parts.append(create_beveled_prism("Bow_WingR", (0.20, 0.09, 0.15), (bx + 0.12, by, bz + 0.02), rot=(0.0, +0.25, -0.12), bevel_w=0.024, bevel_segs=2, mat=m_ruby_bow))
        parts.append(create_uv_sphere("Bow_Knot", radius=0.068, loc=(bx, by - 0.02, bz + 0.02), scale=(1.0, 0.8, 1.0), segments=16, rings=12, mat=m_gold))

    # 4. Big Iconic Purrfect Harvest Eyes, Pink Blush, Cream Muzzle, Pink Nose & Tiny Mouth!
    for side, stag in ((-1.0, "L"), (1.0, "R")):
        parts.append(create_beveled_prism(f"EyeSclera_{stag}", (0.28, 0.05, 0.35), (side * 0.27, -0.594, 0.92), bevel_w=0.006, bevel_segs=2, mat=m_sclera))
        parts.append(create_beveled_prism(f"EyePupil_{stag}",  (0.21, 0.06, 0.33), (side * 0.24, -0.608, 0.92), bevel_w=0.006, bevel_segs=2, mat=m_pupil))
        parts.append(create_beveled_prism(f"EyeShine_{stag}",  (0.08, 0.04, 0.09), (side * 0.24 + 0.03, -0.630, 1.01), bevel_w=0.004, bevel_segs=2, mat=m_sclera))
        if variant == "female_orange":
            # Extra lower sparkle dot + cute subtle eyelash flicks on rare orange girl!
            parts.append(create_beveled_prism(f"EyeSpark_{stag}", (0.045, 0.04, 0.045), (side * 0.24 - 0.04, -0.630, 0.84), bevel_w=0.004, bevel_segs=2, mat=m_sclera))
            parts.append(create_beveled_prism(f"EyeLash_{stag}",  (0.11, 0.05, 0.045), (side * 0.41, -0.602, 1.06), rot=(0, side * 0.28, 0), bevel_w=0.006, bevel_segs=2, mat=m_pupil))

    parts.append(create_beveled_prism("Blush_L", (0.17, 0.045, 0.075), (-0.36, -0.598, 0.72), bevel_w=0.006, bevel_segs=2, mat=m_blush))
    parts.append(create_beveled_prism("Blush_R", (0.17, 0.045, 0.075), (+0.36, -0.598, 0.72), bevel_w=0.006, bevel_segs=2, mat=m_blush))
    parts.append(create_beveled_prism("Muzzle",  (0.50, 0.16, 0.25),   (0.0,  -0.638, 0.62), bevel_w=0.014, bevel_segs=2, mat=m_cream if not is_blank else m_white))
    parts.append(create_beveled_prism("Nose",    (0.19, 0.065, 0.11),  (0.0,  -0.712, 0.70), bevel_w=0.010, bevel_segs=2, mat=m_pink))
    parts.append(create_beveled_prism("Mouth",   (0.09, 0.055, 0.065), (0.0,  -0.708, 0.58), bevel_w=0.006, bevel_segs=2, mat=m_mouth))

    # 5. Signature Collars & Charms!
    if variant == "male_orange":
        parts.append(create_beveled_prism("Collar_Blue", (1.20, 1.20, 0.09), (0.0, 0.0, 0.42), bevel_w=0.012, bevel_segs=2, mat=m_blue_col))
        parts.append(create_uv_sphere("Bell_Silver", radius=0.095, loc=(0.0, -0.62, 0.36), segments=18, rings=12, mat=m_silver))
    elif variant == "female_orange":
        parts.append(create_beveled_prism("Collar_Gold", (1.20, 1.20, 0.09), (0.0, 0.0, 0.42), bevel_w=0.012, bevel_segs=2, mat=m_ruby_bow))
        # Gleaming Symmetric 6-Point 3D Golden Star Charm!
        for ang in (0.0, math.pi / 3.0, 2.0 * math.pi / 3.0):
            parts.append(create_beveled_prism(f"Star_Ray_{ang:.2f}", (0.21, 0.06, 0.075), (0.0, -0.635, 0.35), rot=(0, ang, 0), bevel_w=0.010, bevel_segs=2, mat=m_gold))
    elif is_calico:
        parts.append(create_beveled_prism("Collar_Green", (1.20, 1.20, 0.085), (0.0, 0.0, 0.42), bevel_w=0.010, bevel_segs=2, mat=m_green_cl))
        # Lucky Calico's 4-Leaf Golden Clover Charm!
        for cx, cz in ((-0.07, 0.40), (0.07, 0.40), (-0.07, 0.27), (0.07, 0.27)):
            parts.append(create_beveled_prism(f"Clover_{cx:.2f}_{cz:.2f}", (0.11, 0.06, 0.11), (cx, -0.63, cz), bevel_w=0.014, bevel_segs=2, mat=m_gold))
        parts.append(create_beveled_prism("Clover_Gem", (0.065, 0.075, 0.065), (0.0, -0.635, 0.335), bevel_w=0.008, bevel_segs=2, mat=m_green_cl))
    else:
        parts.append(create_beveled_prism("Collar_Red", (1.20, 1.20, 0.085), (0.0, 0.0, 0.42), bevel_w=0.010, bevel_segs=2, mat=m_red_col))
        parts.append(create_beveled_prism("Tag_White",  (0.14, 0.06, 0.14), (0.0, -0.62, 0.36), bevel_w=0.010, bevel_segs=2, mat=m_red_col))

    # 6. Upright Banded Voxel Tail rising cheerfully behind back! (Z: 1.25 -> 2.18)
    tx, ty = -0.16, 0.46
    if is_orange:
        tail_bands = [(1.42, 0.26, m_orange), (1.64, 0.18, m_or_dark), (1.84, 0.22, m_orange), (2.02, 0.16, m_or_dark), (2.16, 0.16, m_orange)]
    elif is_calico:
        tail_bands = [(1.44, 0.30, m_charcoal), (1.70, 0.22, m_cream), (1.92, 0.22, m_orange), (2.14, 0.22, m_cream)]
    else:
        tail_bands = [(1.46, 0.34, m_white), (1.78, 0.30, m_white), (2.08, 0.30, m_white)]
    for idx, (tz, th, tmat) in enumerate(tail_bands):
        parts.append(create_beveled_prism(f"Tail_{idx}", (0.21, 0.21, th), (tx, ty, tz), bevel_w=0.012, bevel_segs=2, mat=tmat))

    return parts


def build_cat_asset(variant, asset_name, glb_name, qa_name, bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = _build_purrfect_cat_parts(variant=variant)
    return join_and_bake_pbr_glb(
        objects=parts,
        asset_name=asset_name,
        out_glb_path=os.path.join(out_dir, glb_name),
        bake_res=bake_res,
        bake_samples=bake_samples,
        center_xy=True,
        qa_sheet_path=os.path.join(qc_dir, qa_name),
        bake_emission=True,
    )


# =============================================================================
# 5, 6, 7. ZACK D. FILMS 3D GLOSSY BIOLOGICAL CHROMOSOMES (Orange X, Black X, Blue Y)
# =============================================================================

def build_chromosome_x(variant, bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    if variant == "orange":
        m_arm = make_procedural_pbr_mat(
            "Chrom_OrangeBody", (255, 138, 32), (168, 56, 8), (255, 224, 134),
            roughness=0.16, rough_var=0.04, metallic=0.14, noise_scale=22.0,
            bump_strength=0.06, ao_dist=0.35, ao_strength=0.45, edge_strength=0.38,
            wave_scale=14.0, wave_dir="Z",
            emission_255=(255, 126, 22), emission_strength=0.62,
        )
        m_band = make_procedural_pbr_mat(
            "Chrom_OrangeGeneLocus", (255, 232, 118), (218, 132, 18), (255, 252, 212),
            roughness=0.10, rough_var=0.02, metallic=0.30, bump_strength=0.03,
            emission_255=(255, 218, 86), emission_strength=1.20,
        )
        m_belt = make_procedural_pbr_mat(
            "Chrom_GoldBelt", (255, 206, 62), (124, 86, 16), (255, 246, 178),
            roughness=0.16, rough_var=0.03, metallic=0.98, bump_strength=0.04,
        )
        glb_name = "bio_chromosome_x_orange_v12.glb"
        qa_name = "05-chromosome-x-orange-v12-pbr-qa.png"
        asset_name = "Bio_Chromosome_X_Orange_v12"
    else:
        m_arm = make_procedural_pbr_mat(
            "Chrom_BlackBody", (44, 50, 68), (16, 18, 28), (128, 144, 184),
            roughness=0.16, rough_var=0.04, metallic=0.32, noise_scale=22.0,
            bump_strength=0.06, ao_dist=0.35, ao_strength=0.52, edge_strength=0.44,
            wave_scale=14.0, wave_dir="Z",
            emission_255=(64, 78, 122), emission_strength=0.18,
        )
        m_band = make_procedural_pbr_mat(
            "Chrom_DarkGeneLocus", (152, 136, 255), (56, 42, 128), (222, 214, 255),
            roughness=0.14, rough_var=0.03, metallic=0.25, bump_strength=0.03,
            emission_255=(132, 108, 255), emission_strength=0.85,
        )
        m_belt = make_brushed_metal_mat("Chrom_SilverBelt", (212, 224, 242), roughness=0.16, metallic=0.96)
        glb_name = "bio_chromosome_x_black_v12.glb"
        qa_name = "06-chromosome-x-black-v12-pbr-qa.png"
        asset_name = "Bio_Chromosome_X_Black_v12"

    # Two smooth sculptural chromatid arms bowed cleanly into an unmistakable X! (Z: 0.0 -> 1.62)
    for side, stag in ((-1.0, "L"), (1.0, "R")):
        pts = [
            (side * 0.44, 0.0, 0.14, 0.145),
            (side * 0.34, 0.0, 0.42, 0.160),
            (side * 0.18, 0.0, 0.72, 0.145),
            (side * 0.13, 0.0, 0.90, 0.128),  # constricted centromere waist!
            (side * 0.22, 0.0, 1.12, 0.150),
            (side * 0.38, 0.0, 1.44, 0.155),
        ]
        parts.append(create_tube_along_points(f"Chromatid_{stag}", pts, ring_segs=26, mat=m_arm, smooth_steps=5))
        # Rounded glossy telomere bulb caps at top & bottom of each chromatid!
        parts.append(create_uv_sphere(f"CapBot_{stag}", radius=0.146, loc=(side * 0.44, 0.0, 0.14), segments=22, rings=14, mat=m_arm))
        parts.append(create_uv_sphere(f"CapTop_{stag}", radius=0.156, loc=(side * 0.38, 0.0, 1.44), segments=22, rings=14, mat=m_arm))

        # Highlighted glowing gene locus band on the upper p-arm (shows exact fur-color gene site!)
        band_pts = [
            (side * 0.27, 0.0, 1.22, 0.168),
            (side * 0.31, 0.0, 1.30, 0.172),
            (side * 0.34, 0.0, 1.36, 0.168),
        ]
        parts.append(create_tube_along_points(f"GeneLocus_{stag}", band_pts, ring_segs=24, mat=m_band, smooth_steps=3))

    # Sculpted Centromere Waist Belt cinching the two chromatids together
    belt_prof = [(0.0, 0.78), (0.28, 0.79), (0.31, 0.90), (0.28, 1.01), (0.0, 1.02)]
    parts.append(create_lathe_mesh("Centromere_Belt", belt_prof, segments=28, mat=m_belt, loc=(0, 0, 0)))

    return join_and_bake_pbr_glb(
        objects=parts,
        asset_name=asset_name,
        out_glb_path=os.path.join(out_dir, glb_name),
        bake_res=bake_res,
        bake_samples=bake_samples,
        center_xy=True,
        qa_sheet_path=os.path.join(qc_dir, qa_name),
        bake_emission=True,
    )


def build_chromosome_y(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_blue = make_procedural_pbr_mat(
        "Chrom_YBlue", (62, 168, 255), (18, 66, 138), (188, 234, 255),
        roughness=0.16, rough_var=0.04, metallic=0.22, noise_scale=22.0,
        bump_strength=0.06, ao_dist=0.30, ao_strength=0.45, edge_strength=0.40,
        wave_scale=12.0, wave_dir="Z",
        emission_255=(44, 152, 255), emission_strength=0.52,
    )
    m_silver = make_brushed_metal_mat("Chrom_YSilver", (216, 228, 244), roughness=0.16, metallic=0.95)

    # Compact, noticeably stubby Y chromosome (~0.88m tall — clearly smaller than 1.62m X!)
    stem_pts = [
        (0.0, 0.0, 0.14, 0.145),
        (0.0, 0.0, 0.34, 0.148),
        (0.0, 0.0, 0.52, 0.135),
    ]
    parts.append(create_tube_along_points("Y_Stem", stem_pts, ring_segs=26, mat=m_blue, smooth_steps=4))
    parts.append(create_uv_sphere("Y_StemCap", radius=0.146, loc=(0.0, 0.0, 0.14), segments=20, rings=14, mat=m_blue))

    for side, stag in ((-1.0, "L"), (1.0, "R")):
        arm_pts = [
            (side * 0.05, 0.0, 0.48, 0.128),
            (side * 0.18, 0.0, 0.64, 0.134),
            (side * 0.31, 0.0, 0.80, 0.136),
        ]
        parts.append(create_tube_along_points(f"Y_Arm_{stag}", arm_pts, ring_segs=24, mat=m_blue, smooth_steps=4))
        parts.append(create_uv_sphere(f"Y_ArmCap_{stag}", radius=0.137, loc=(side * 0.31, 0.0, 0.80), segments=20, rings=14, mat=m_blue))

    # Silver collar ring at Y fork
    belt_prof = [(0.0, 0.44), (0.185, 0.45), (0.20, 0.51), (0.185, 0.57), (0.0, 0.58)]
    parts.append(create_lathe_mesh("Y_ForkRing", belt_prof, segments=26, mat=m_silver, loc=(0, 0, 0)))

    return join_and_bake_pbr_glb(
        objects=parts,
        asset_name="Bio_Chromosome_Y_Stub_v12",
        out_glb_path=os.path.join(out_dir, "bio_chromosome_y_stub_v12.glb"),
        bake_res=bake_res,
        bake_samples=bake_samples,
        center_xy=True,
        qa_sheet_path=os.path.join(qc_dir, "07-chromosome-y-stub-v12-pbr-qa.png"),
        bake_emission=True,
    )


# =============================================================================
# 8. MACRO HAIR-FOLLICLE FLY-THROUGH TUNNEL (bio_hair_follicle_tunnel_v12.glb)
# Hollow golden-orange keratin shingle rings for Zack D. Films microscope dive!
# =============================================================================

def build_hair_follicle_tunnel(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_keratin = make_procedural_pbr_mat(
        "Hair_GoldenKeratin", (244, 142, 42), (146, 56, 12), (255, 214, 118),
        roughness=0.28, rough_var=0.08, metallic=0.18, noise_scale=16.0,
        bump_strength=0.16, ao_dist=0.55, ao_strength=0.52, edge_strength=0.38,
        wave_scale=10.0, wave_dir="Y",
        emission_255=(224, 108, 18), emission_strength=0.24,
    )
    m_glow_vein = make_procedural_pbr_mat(
        "Hair_LuminousRing", (255, 206, 84), (196, 108, 16), (255, 246, 192),
        roughness=0.14, rough_var=0.04, metallic=0.25, bump_strength=0.04,
        emission_255=(255, 186, 54), emission_strength=0.95,
    )

    # 9 overlapping hollow shingled keratin rings stacked along Y (camera flies along -Y -> +Y / Z axis!)
    # Each ring is a closed torus-like cross section revolved around Z then rotated 90 deg around X!
    for i in range(9):
        y_pos = -3.2 + i * 0.80
        r_in = 1.65 + 0.14 * math.sin(i * 0.85)
        r_out = r_in + 0.28
        ring_prof = [
            (r_in, -0.36),
            (r_out, -0.26),
            (r_out + 0.08, 0.28),
            (r_in + 0.06, 0.36),
            (r_in, -0.36),
        ]
        parts.append(create_lathe_mesh(
            f"Keratin_Shingle_{i}", ring_prof, segments=28, mat=m_keratin,
            loc=(0, y_pos, 2.05), rot=(math.radians(90), i * 0.35, 0), cap_ends=False,
        ))
        # Subtle glowing inner pigment rib ring every 2nd shingle for crisp speed-motion parallax!
        if i % 2 == 1:
            rib_prof = [
                (r_in - 0.06, -0.06), (r_in + 0.04, -0.06),
                (r_in + 0.04, +0.06), (r_in - 0.06, +0.06), (r_in - 0.06, -0.06),
            ]
            parts.append(create_lathe_mesh(
                f"Keratin_GlowRib_{i}", rib_prof, segments=28, mat=m_glow_vein,
                loc=(0, y_pos, 2.05), rot=(math.radians(90), 0, 0), cap_ends=False,
            ))

    return join_and_bake_pbr_glb(
        objects=parts,
        asset_name="Bio_Hair_Follicle_Tunnel_v12",
        out_glb_path=os.path.join(out_dir, "bio_hair_follicle_tunnel_v12.glb"),
        bake_res=bake_res,
        bake_samples=bake_samples,
        center_xy=True,
        qa_sheet_path=os.path.join(qc_dir, "08-hair-follicle-tunnel-v12-pbr-qa.png"),
        bake_emission=True,
    )


# =============================================================================
# 9. ZACK D. FILMS STUDIO TURNTABLE & TWIN CHROMOSOME LOCK SOCKETS
# (bio_genetics_pedestal_v12.glb)
# Turntable top Z = 0.36; Twin floating socket halos at X = +/-0.92, Z = 2.05!
# =============================================================================

def build_genetics_pedestal(bake_res, bake_samples, out_dir, qc_dir):
    clear_scene()
    parts = []

    m_white = make_procedural_pbr_mat(
        "Lab_SatinWhite", (240, 244, 250), (176, 188, 206), (255, 255, 255),
        roughness=0.18, rough_var=0.04, metallic=0.06, noise_scale=12.0,
        bump_strength=0.02, ao_dist=0.35, ao_strength=0.40, edge_strength=0.32,
    )
    m_slate = make_procedural_pbr_mat(
        "Lab_DarkSlate", (42, 48, 62), (18, 22, 32), (96, 108, 132),
        roughness=0.28, rough_var=0.06, metallic=0.28, noise_scale=18.0, bump_strength=0.05,
    )
    m_chrome = make_brushed_metal_mat("Lab_Chrome", (218, 228, 242), roughness=0.16, metallic=0.95)
    m_gold   = make_brushed_metal_mat("Lab_GoldAccent", (250, 198, 58), roughness=0.20, metallic=0.94)
    m_cyan   = make_procedural_pbr_mat(
        "Lab_CyanHalo", (54, 218, 255), (16, 86, 132), (205, 250, 255),
        roughness=0.12, rough_var=0.02, metallic=0.10, bump_strength=0.02,
        emission_255=(46, 212, 255), emission_strength=1.15,
    )

    # 1. Clean Circular Studio Turntable Base (Z: 0.00 -> 0.36)
    base_prof = [
        (0.0, 0.0), (1.38, 0.0), (1.42, 0.08), (1.36, 0.14),
        (1.24, 0.18), (1.28, 0.32), (1.22, 0.36), (0.0, 0.36),
    ]
    parts.append(create_lathe_mesh("Lab_Turntable", base_prof, segments=36, mat=m_white))
    # Sleek recessed glowing cyan perimeter ring around the turntable!
    halo_prof = [(1.24, 0.16), (1.30, 0.16), (1.30, 0.21), (1.24, 0.21), (1.24, 0.16)]
    parts.append(create_lathe_mesh("Lab_HaloRing", halo_prof, segments=36, mat=m_cyan, cap_ends=False))
    # Flush gold inlay ring atop turntable framing where the cat stands
    top_ring = [(0.92, 0.355), (0.98, 0.355), (0.98, 0.370), (0.92, 0.370), (0.92, 0.355)]
    parts.append(create_lathe_mesh("Lab_TopGoldRing", top_ring, segments=36, mat=m_gold, cap_ends=False))

    # 2. Sleek Curved Rear Chrome Arms supporting Twin Overhead Lock Socket Halos (X = +/-0.92, Y = +0.52, Z = 2.02)
    for side, stag in ((-1.0, "L"), (1.0, "R")):
        arm_pts = [
            (side * 0.45, 0.88, 0.18, 0.055),
            (side * 0.92, 0.96, 0.85, 0.048),
            (side * 1.04, 0.82, 1.56, 0.044),
            (side * 0.92, 0.56, 1.98, 0.040),
        ]
        parts.append(create_tube_along_points(f"LockArm_{stag}", arm_pts, ring_segs=18, mat=m_chrome, smooth_steps=4))
        # Circular sleek dark-slate + gold-rimmed chromosome lock socket bay facing -Y front!
        sock_prof = [
            (0.36, -0.06), (0.44, -0.06), (0.46, 0.0), (0.44, 0.06),
            (0.36, 0.06), (0.34, 0.0), (0.36, -0.06),
        ]
        parts.append(create_lathe_mesh(
            f"LockRing_{stag}", sock_prof, segments=28, mat=m_gold,
            loc=(side * 0.92, 0.48, 2.02), rot=(math.radians(90), 0, 0), cap_ends=False,
        ))
        parts.append(create_lathe_mesh(
            f"LockBackplate_{stag}",
            [(0.0, -0.08), (0.37, -0.08), (0.37, -0.02), (0.0, -0.02)],
            segments=28, mat=m_slate,
            loc=(side * 0.92, 0.48, 2.02), rot=(math.radians(90), 0, 0),
        ))

    return join_and_bake_pbr_glb(
        objects=parts,
        asset_name="Bio_Genetics_Pedestal_v12",
        out_glb_path=os.path.join(out_dir, "bio_genetics_pedestal_v12.glb"),
        bake_res=bake_res,
        bake_samples=bake_samples,
        center_xy=False,  # Keep turntable centered at X=0, Y=0 exact!
        qa_sheet_path=os.path.join(qc_dir, "09-genetics-pedestal-v12-pbr-qa.png"),
        bake_emission=True,
    )


def main():
    args = parse_args()
    os.makedirs(args.out_dir, exist_ok=True)
    os.makedirs(args.qc_dir, exist_ok=True)

    results = {}
    results["cat_marmalade_male_v12"]     = build_cat_asset("male_orange",    "Cat_Marmalade_Male_v12",   "cat_marmalade_male_v12.glb",   "01-cat-marmalade-male-v12-pbr-qa.png",   args.res, args.samples, args.out_dir, args.qc_dir)
    results["cat_marmalade_female_v12"]   = build_cat_asset("female_orange",  "Cat_Marmalade_Female_v12", "cat_marmalade_female_v12.glb", "02-cat-marmalade-female-v12-pbr-qa.png", args.res, args.samples, args.out_dir, args.qc_dir)
    results["cat_lucky_calico_v12"]       = build_cat_asset("lucky_calico",   "Cat_Lucky_Calico_v12",     "cat_lucky_calico_v12.glb",     "03-cat-lucky-calico-v12-pbr-qa.png",     args.res, args.samples, args.out_dir, args.qc_dir)
    results["cat_snowball_blank_v12"]     = build_cat_asset("snowball_blank", "Cat_Snowball_Blank_v12",   "cat_snowball_blank_v12.glb",   "04-cat-snowball-blank-v12-pbr-qa.png",   args.res, args.samples, args.out_dir, args.qc_dir)
    results["bio_chromosome_x_orange_v12"] = build_chromosome_x("orange", args.res, args.samples, args.out_dir, args.qc_dir)
    results["bio_chromosome_x_black_v12"]  = build_chromosome_x("black",  args.res, args.samples, args.out_dir, args.qc_dir)
    results["bio_chromosome_y_stub_v12"]   = build_chromosome_y(args.res, args.samples, args.out_dir, args.qc_dir)
    results["bio_hair_follicle_tunnel_v12"] = build_hair_follicle_tunnel(args.res, args.samples, args.out_dir, args.qc_dir)
    results["bio_genetics_pedestal_v12"]    = build_genetics_pedestal(args.res, args.samples, args.out_dir, args.qc_dir)

    report_path = os.path.join(args.qc_dir, "bake-report.json")
    with open(report_path, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)
    print(f"[ALL DONE] Baked all 9 Ep9 Purrfect Harvest x Zack D. Films v12 assets -> {report_path}", flush=True)


if __name__ == "__main__":
    main()
