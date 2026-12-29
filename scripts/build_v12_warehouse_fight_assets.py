#!/usr/bin/env python3
"""
Episode 10 (Gary vs Briggs Warehouse Sakuga Fight) Cycles PBR Asset Suite (v12)
===============================================================================
Builds & Cycles-bakes 11 hero warehouse & destructible 3D assets (1024x1024
Albedo + packed ORM [AO/Roughness/Metallic] + Tangent Normal) for the 40-VM
Ultra 60 FPS fight inspired by Super Cube (Wang vs Mushan):

   1. env_warehouse_pillar_bay_v12.glb     (Concrete column + plinth + corbel + conduit)
   2. prop_cracked_wall_rubble_v12.glb     (Broken bricks, concrete blocks & bent rebar)
   3. prop_wooden_pallet_v12.glb           (Weathered slatted timber shipping pallet)
   4. prop_warehouse_chair_v12.glb         (Blocky timber warehouse chair)
   5. prop_paint_bucket_v12.glb            (Galvanized steel bucket + glossy white paint)
   6. prop_metal_folding_table_v12.glb     (Industrial gray-steel folding table)
   7. prop_aluminum_stepladder_v12.glb     (Iconic brushed-aluminum A-frame step-ladder)
   8. prop_soda_bottle_green_v12.glb       (Emerald glass bottle + gold cap + label)
   9. prop_briggs_oni_puppet_v12.glb       (Horned Shadow-Cat Oni martial puppet)
  10. prop_briggs_medallion_shatter_v12.glb (Gold & jade crest medallion on braided cord)
  11. prop_oil_drum_dented_v12.glb         (Ribbed dark-steel 55-gallon industrial drum)

Run headless on GitHub Actions via bake-blender-pbr.yml:
  blender --background --factory-startup \
    --python scripts/build_v12_warehouse_fight_assets.py -- --res 1024 --samples 12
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
    make_wood_mat,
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
    ap.add_argument("--samples", type=int, default=12)
    ap.add_argument("--out-dir", default=os.path.join(REPO_ROOT, "assets", "props"))
    ap.add_argument("--qc-dir", default=os.path.join(REPO_ROOT, "export", "qc"))
    return ap.parse_args(argv)


def make_tube(name, pts_xyz, radius=0.02, ring_segs=10, mat=None, cap_ends=True):
    """Wrapper converting (x, y, z) points into 4-tuple (x, y, z, r) for create_tube_along_points."""
    pts4 = [(p[0], p[1], p[2], radius) for p in pts_xyz]
    return create_tube_along_points(name, pts4, ring_segs=ring_segs, mat=mat, cap_ends=cap_ends)


def create_uv_sphere(name, radius=0.1, loc=(0, 0, 0), scale=(1, 1, 1), segments=24, rings=14, mat=None):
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


def make_concrete_mat(name="Concrete_Weathered", base_255=(164, 148, 132), roughness=0.84):
    return make_procedural_pbr_mat(
        name,
        base_255=base_255,
        crevice_255=(int(base_255[0] * 0.56), int(base_255[1] * 0.54), int(base_255[2] * 0.52)),
        edge_255=(min(255, int(base_255[0] * 1.16 + 10)), min(255, int(base_255[1] * 1.15 + 8)), min(255, int(base_255[2] * 1.12 + 6))),
        roughness=roughness,
        rough_var=0.14,
        metallic=0.0,
        noise_scale=18.0,
        bump_strength=0.28,
        ao_dist=0.55,
        ao_strength=0.62,
        edge_strength=0.30,
    )


def make_rust_steel_mat(name="Rust_Steel", base_255=(84, 72, 66), roughness=0.46, metallic=0.82):
    return make_procedural_pbr_mat(
        name,
        base_255=base_255,
        crevice_255=(46, 32, 26),
        edge_255=(158, 148, 140),
        roughness=roughness,
        rough_var=0.16,
        metallic=metallic,
        noise_scale=22.0,
        bump_strength=0.18,
        ao_dist=0.38,
        ao_strength=0.55,
        edge_strength=0.34,
    )


# =============================================================================
# 1. env_warehouse_pillar_bay_v12.glb (Concrete Column + Plinth + Corbel + Conduit)
# =============================================================================

def build_warehouse_pillar_bay(out_dir, qc_dir, res, samples):
    clear_scene()
    parts = []
    m_conc = make_concrete_mat("Pillar_Concrete", (166, 148, 130), roughness=0.84)
    m_dark_c = make_concrete_mat("Pillar_Plinth", (132, 118, 104), roughness=0.88)
    m_conduit = make_rust_steel_mat("Pillar_Conduit", (92, 82, 76), roughness=0.42, metallic=0.85)
    m_clamp = make_brushed_metal_mat("Pillar_Clamp", (142, 136, 128), roughness=0.36, metallic=0.90)

    # Reinforced concrete plinth base
    parts.append(create_beveled_prism("PlinthBase", (0.94, 0.94, 0.42), loc=(0, 0, 0.21), bevel_w=0.032, mat=m_dark_c))
    # Main poured concrete square column shaft (segmented formwork bands for crisp AO lines)
    for idx in range(4):
        z0 = 0.42 + idx * 1.12
        parts.append(create_beveled_prism(f"ShaftBand_{idx}", (0.76, 0.76, 1.10), loc=(0, 0, z0 + 0.55), bevel_w=0.026, mat=m_conc))
    # Upper concrete corbel capital & transverse beam stub
    parts.append(create_beveled_prism("CorbelNeck", (0.96, 0.96, 0.28), loc=(0, 0, 5.04), bevel_w=0.028, mat=m_dark_c))
    parts.append(create_beveled_prism("CorbelCap", (1.28, 0.88, 0.36), loc=(0, 0, 5.36), bevel_w=0.026, mat=m_conc))

    # Vertical steel electrical conduit pipe + junction box + 4 pipe straps on +X face
    pipe_pts = [(0.42, 0.14, 0.18), (0.42, 0.14, 1.6), (0.42, 0.14, 3.3), (0.42, 0.14, 5.10)]
    parts.append(make_tube("ConduitPipe", pipe_pts, radius=0.032, ring_segs=12, mat=m_conduit))
    parts.append(create_beveled_prism("JunctionBox", (0.12, 0.22, 0.26), loc=(0.43, 0.14, 1.48), bevel_w=0.012, mat=m_conduit))
    for zc in (0.72, 2.15, 3.55, 4.68):
        parts.append(create_beveled_prism(f"Strap_{zc:.2f}", (0.09, 0.12, 0.045), loc=(0.41, 0.14, zc), bevel_w=0.006, mat=m_clamp))

    # Tie-rod formwork recesses (dark recessed metal plugs)
    for zt in (1.15, 2.35, 3.55, 4.55):
        for sy in (-0.22, 0.22):
            parts.append(create_beveled_prism(f"TiePlugF_{zt}_{sy}", (0.05, 0.05, 0.05), loc=(sy, -0.37, zt), bevel_w=0.008, mat=m_conduit))
            parts.append(create_beveled_prism(f"TiePlugB_{zt}_{sy}", (0.05, 0.05, 0.05), loc=(sy, 0.37, zt), bevel_w=0.008, mat=m_conduit))

    return join_and_bake_pbr_glb(
        parts,
        asset_name="env_warehouse_pillar_bay_v12",
        out_glb_path=os.path.join(out_dir, "env_warehouse_pillar_bay_v12.glb"),
        bake_res=res,
        bake_samples=samples,
        qa_sheet_path=os.path.join(qc_dir, "01-warehouse-pillar-bay-v12-pbr-qa.png"),
    )


# =============================================================================
# 2. prop_cracked_wall_rubble_v12.glb (Shattered Concrete + Bricks + Bent Rebar)
# =============================================================================

def build_cracked_wall_rubble(out_dir, qc_dir, res, samples):
    clear_scene()
    parts = []
    m_conc = make_concrete_mat("Rubble_Concrete", (162, 144, 128), roughness=0.88)
    m_conc_in = make_concrete_mat("Rubble_Inner", (138, 124, 112), roughness=0.92)
    m_brick = make_concrete_mat("Rubble_RedBrick", (158, 86, 62), roughness=0.84)
    m_rebar = make_rust_steel_mat("Rubble_Rebar", (112, 68, 46), roughness=0.58, metallic=0.78)

    # Stacked angular broken concrete slabs & cinderblocks
    slabs = [
        ("Slab_Main",  (1.24, 0.78, 0.30), (0.00,  0.00, 0.15), (0.04, -0.06, 0.12), m_conc),
        ("Slab_Left",  (0.76, 0.62, 0.34), (-0.54, 0.12, 0.24), (0.18,  0.22, -0.35), m_conc_in),
        ("Slab_Right", (0.82, 0.58, 0.28), (0.58, -0.10, 0.20), (-0.14, -0.24, 0.42), m_conc),
        ("Slab_Top",   (0.74, 0.52, 0.26), (-0.08, 0.06, 0.44), (0.24, -0.18, 0.28), m_conc),
        ("Cinder_A",   (0.42, 0.24, 0.22), (0.36,  0.26, 0.36), (0.12,  0.32, 0.58), m_conc_in),
        ("Cinder_B",   (0.38, 0.22, 0.20), (-0.42, -0.28, 0.14), (-0.08, 0.15, -0.62), m_conc),
    ]
    for name, sz, loc, rot, mat in slabs:
        parts.append(create_beveled_prism(name, sz, loc=loc, rot=rot, bevel_w=0.024, mat=mat))

    # Scattered red bricks around mound
    bricks = [
        ((-0.78, -0.34, 0.06), (0.02, 0.05, 0.45)),
        ((0.76,  0.32, 0.06), (0.00, -0.06, -0.82)),
        ((0.12, -0.44, 0.07), (0.12, 0.08, 0.18)),
        ((-0.24, 0.38, 0.32), (0.35, -0.22, 1.05)),
        ((0.28, -0.16, 0.56), (-0.25, 0.28, -0.42)),
        ((-0.62, 0.36, 0.08), (0.05, -0.10, 1.24)),
    ]
    for i, (loc, rot) in enumerate(bricks):
        parts.append(create_beveled_prism(f"Brick_{i}", (0.24, 0.12, 0.085), loc=loc, rot=rot, bevel_w=0.012, mat=m_brick))

    # 3 protruding bent steel rebar rods
    rebar_paths = [
        [(-0.18, 0.04, 0.32), (-0.06, -0.06, 0.62), (0.10, -0.14, 0.86), (0.24, -0.18, 0.94)],
        [(0.22, 0.12, 0.28), (0.36, 0.20, 0.54), (0.56, 0.26, 0.68)],
        [(-0.46, 0.08, 0.26), (-0.64, 0.02, 0.48), (-0.78, -0.08, 0.58)],
    ]
    for i, pts in enumerate(rebar_paths):
        parts.append(make_tube(f"Rebar_{i}", pts, radius=0.014, ring_segs=10, mat=m_rebar))

    return join_and_bake_pbr_glb(
        parts,
        asset_name="prop_cracked_wall_rubble_v12",
        out_glb_path=os.path.join(out_dir, "prop_cracked_wall_rubble_v12.glb"),
        bake_res=res,
        bake_samples=samples,
        qa_sheet_path=os.path.join(qc_dir, "02-cracked-wall-rubble-v12-pbr-qa.png"),
    )


# =============================================================================
# 3. prop_wooden_pallet_v12.glb (Weathered Slatted Timber Shipping Pallet)
# =============================================================================

def build_wooden_pallet(out_dir, qc_dir, res, samples):
    clear_scene()
    parts = []
    m_wood = make_wood_mat("Pallet_Timber", (164, 122, 82), roughness=0.76)
    m_wood_b = make_wood_mat("Pallet_Stringer", (138, 102, 68), roughness=0.82)
    m_nail = make_rust_steel_mat("Pallet_Nail", (66, 60, 56), roughness=0.45, metallic=0.88)

    # 3 heavy stringer beams
    for ix, sx in enumerate((-0.56, 0.0, 0.56)):
        parts.append(create_beveled_prism(f"Stringer_{ix}", (0.095, 1.08, 0.115), loc=(sx, 0.0, 0.080), bevel_w=0.009, mat=m_wood_b))
    # 7 top deck boards
    for iy in range(7):
        y = -0.46 + iy * (0.92 / 6.0)
        parts.append(create_beveled_prism(f"TopBoard_{iy}", (1.28, 0.125, 0.026), loc=(0.0, y, 0.150), bevel_w=0.005, mat=m_wood))
        # Subtle recessed iron nail heads at beam crossings
        for sx in (-0.56, 0.0, 0.56):
            parts.append(create_beveled_prism(f"Nail_{iy}_{sx}", (0.016, 0.016, 0.008), loc=(sx, y, 0.164), bevel_w=0.002, mat=m_nail))
    # 3 bottom deck boards
    for iy, y in enumerate((-0.44, 0.0, 0.44)):
        parts.append(create_beveled_prism(f"BotBoard_{iy}", (1.28, 0.135, 0.024), loc=(0.0, y, 0.012), bevel_w=0.005, mat=m_wood_b))

    return join_and_bake_pbr_glb(
        parts,
        asset_name="prop_wooden_pallet_v12",
        out_glb_path=os.path.join(out_dir, "prop_wooden_pallet_v12.glb"),
        bake_res=res,
        bake_samples=samples,
        qa_sheet_path=os.path.join(qc_dir, "03-wooden-pallet-v12-pbr-qa.png"),
    )


# =============================================================================
# 4. prop_warehouse_chair_v12.glb (Sturdy Blocky Timber Warehouse Chair)
# =============================================================================

def build_warehouse_chair(out_dir, qc_dir, res, samples):
    clear_scene()
    parts = []
    m_wood = make_wood_mat("Chair_Oak", (142, 98, 64), roughness=0.68)
    m_wood_d = make_wood_mat("Chair_Frame", (112, 76, 48), roughness=0.72)

    # 4 legs (back legs rise all the way up into backrest stiles!)
    for sx in (-0.23, 0.23):
        parts.append(create_beveled_prism(f"FrontLeg_{sx}", (0.056, 0.056, 0.48), loc=(sx, -0.22, 0.24), bevel_w=0.008, mat=m_wood_d))
        parts.append(create_beveled_prism(f"BackStile_{sx}", (0.058, 0.062, 0.98), loc=(sx, 0.22, 0.49), rot=(0.04, 0, 0), bevel_w=0.008, mat=m_wood_d))
    # Lower leg stretchers (front, back, left, right)
    parts.append(create_beveled_prism("StretcherL", (0.036, 0.44, 0.040), loc=(-0.23, 0.0, 0.16), bevel_w=0.006, mat=m_wood_d))
    parts.append(create_beveled_prism("StretcherR", (0.036, 0.44, 0.040), loc=(0.23, 0.0, 0.16), bevel_w=0.006, mat=m_wood_d))
    parts.append(create_beveled_prism("StretcherF", (0.46, 0.036, 0.040), loc=(0.0, -0.22, 0.18), bevel_w=0.006, mat=m_wood_d))
    parts.append(create_beveled_prism("StretcherB", (0.46, 0.036, 0.040), loc=(0.0, 0.22, 0.18), bevel_w=0.006, mat=m_wood_d))
    # Seat apron & 3-plank timber seat
    parts.append(create_beveled_prism("SeatApron", (0.48, 0.46, 0.065), loc=(0.0, 0.0, 0.445), bevel_w=0.008, mat=m_wood_d))
    for i, sy in enumerate((-0.16, 0.0, 0.16)):
        parts.append(create_beveled_prism(f"SeatPlank_{i}", (0.54, 0.155, 0.036), loc=(0.0, sy, 0.492), bevel_w=0.007, mat=m_wood))
    # Backrest top crest rail & 2 horizontal slats
    parts.append(create_beveled_prism("BackCrest", (0.52, 0.042, 0.105), loc=(0.0, 0.238, 0.90), rot=(0.04, 0, 0), bevel_w=0.008, mat=m_wood))
    parts.append(create_beveled_prism("BackSlat1", (0.46, 0.032, 0.075), loc=(0.0, 0.230, 0.74), rot=(0.04, 0, 0), bevel_w=0.006, mat=m_wood))
    parts.append(create_beveled_prism("BackSlat2", (0.46, 0.032, 0.075), loc=(0.0, 0.224, 0.61), rot=(0.04, 0, 0), bevel_w=0.006, mat=m_wood))

    return join_and_bake_pbr_glb(
        parts,
        asset_name="prop_warehouse_chair_v12",
        out_glb_path=os.path.join(out_dir, "prop_warehouse_chair_v12.glb"),
        bake_res=res,
        bake_samples=samples,
        qa_sheet_path=os.path.join(qc_dir, "04-warehouse-chair-v12-pbr-qa.png"),
    )


# =============================================================================
# 5. prop_paint_bucket_v12.glb (Galvanized Paint Bucket + Glossy White Paint)
# =============================================================================

def build_paint_bucket(out_dir, qc_dir, res, samples):
    clear_scene()
    parts = []
    m_galv = make_brushed_metal_mat("Bucket_Steel", (184, 188, 194), roughness=0.34, metallic=0.86)
    m_paint = make_procedural_pbr_mat(
        "Bucket_WhitePaint", (246, 246, 248), (208, 212, 220), (255, 255, 255),
        roughness=0.14, rough_var=0.04, metallic=0.0, bump_strength=0.03,
    )
    m_grip = make_wood_mat("Bucket_HandleGrip", (148, 108, 72), roughness=0.65)

    # Smooth 32-seg tapered bucket body with rolled top lip & ribs
    bucket_prof = [
        (0.0,   0.000),
        (0.155, 0.000),
        (0.160, 0.014),
        (0.168, 0.120),
        (0.176, 0.130),
        (0.170, 0.142),
        (0.180, 0.275),
        (0.190, 0.285),
        (0.184, 0.298),
        (0.194, 0.365),
        (0.204, 0.376),
        (0.202, 0.392),
        (0.186, 0.392),
        (0.182, 0.340),
    ]
    parts.append(create_lathe_mesh("BucketShell", bucket_prof, segments=32, mat=m_galv, cap_ends=False))

    # Glossy white paint surface inside bucket + thick paint drip over front rim
    paint_prof = [(0.0, 0.345), (0.183, 0.345), (0.183, 0.352), (0.0, 0.352)]
    parts.append(create_lathe_mesh("WhitePaintFill", paint_prof, segments=28, mat=m_paint, cap_ends=False))
    parts.append(create_uv_sphere("PaintDrip1", radius=0.038, loc=(0.04, -0.196, 0.365), scale=(1.4, 0.45, 1.3), mat=m_paint))
    parts.append(create_uv_sphere("PaintDrip2", radius=0.024, loc=(0.05, -0.193, 0.300), scale=(0.8, 0.42, 2.2), mat=m_paint))

    # Side bail ears + curved arched wire handle
    for sx in (-0.202, 0.202):
        parts.append(create_beveled_prism(f"BailEar_{sx}", (0.022, 0.044, 0.048), loc=(sx, 0.0, 0.355), bevel_w=0.005, mat=m_galv))
    wire_pts = []
    for i in range(13):
        ang = math.pi * (i / 12.0)
        wire_pts.append((math.cos(ang) * 0.212, -0.02, 0.355 + math.sin(ang) * 0.195))
    parts.append(make_tube("BailWire", wire_pts, radius=0.007, ring_segs=8, mat=m_galv))
    parts.append(create_beveled_prism("BailGrip", (0.11, 0.028, 0.028), loc=(0.0, -0.02, 0.550), bevel_w=0.008, mat=m_grip))

    return join_and_bake_pbr_glb(
        parts,
        asset_name="prop_paint_bucket_v12",
        out_glb_path=os.path.join(out_dir, "prop_paint_bucket_v12.glb"),
        bake_res=res,
        bake_samples=samples,
        qa_sheet_path=os.path.join(qc_dir, "05-paint-bucket-v12-pbr-qa.png"),
    )


# =============================================================================
# 6. prop_metal_folding_table_v12.glb (Industrial Folding Steel Table)
# =============================================================================

def build_metal_folding_table(out_dir, qc_dir, res, samples):
    clear_scene()
    parts = []
    m_top = make_procedural_pbr_mat(
        "Table_TopSlate", (118, 122, 128), (64, 68, 74), (176, 182, 190),
        roughness=0.46, rough_var=0.12, metallic=0.68, noise_scale=24.0, bump_strength=0.10,
    )
    m_steel = make_brushed_metal_mat("Table_Legs", (94, 98, 106), roughness=0.36, metallic=0.88)
    m_foot = make_procedural_pbr_mat("Table_Rubber", (34, 36, 40), (16, 18, 22), (62, 64, 70), roughness=0.84, metallic=0.0)

    # Main flat steel tabletop with folded rim lip & center seam crease
    parts.append(create_beveled_prism("TableTop", (1.84, 0.86, 0.056), loc=(0, 0, 0.765), bevel_w=0.012, mat=m_top))
    parts.append(create_beveled_prism("UnderFrameL", (1.72, 0.042, 0.048), loc=(0, -0.36, 0.722), bevel_w=0.006, mat=m_steel))
    parts.append(create_beveled_prism("UnderFrameR", (1.72, 0.042, 0.048), loc=(0, 0.36, 0.722), bevel_w=0.006, mat=m_steel))
    parts.append(create_beveled_prism("CenterHinge", (0.045, 0.78, 0.044), loc=(0, 0, 0.720), bevel_w=0.005, mat=m_steel))

    # 4 splayed tubular steel folding legs + diagonal struts + cross-bars + rubber feet
    for sx in (-1, 1):
        for sy in (-1, 1):
            pts = [(sx * 0.74, sy * 0.32, 0.73), (sx * 0.82, sy * 0.34, 0.03)]
            parts.append(make_tube(f"Leg_{sx}_{sy}", pts, radius=0.022, ring_segs=10, mat=m_steel))
            parts.append(create_beveled_prism(f"Foot_{sx}_{sy}", (0.06, 0.06, 0.042), loc=(sx * 0.82, sy * 0.34, 0.021), bevel_w=0.008, mat=m_foot))
        # Side crossbar + diagonal folding brace
        parts.append(make_tube(f"LegBar_{sx}", [(sx * 0.79, -0.34, 0.28), (sx * 0.79, 0.34, 0.28)], radius=0.016, ring_segs=8, mat=m_steel))
        parts.append(make_tube(f"Brace_{sx}", [(sx * 0.78, 0.0, 0.30), (sx * 0.42, 0.0, 0.72)], radius=0.014, ring_segs=8, mat=m_steel))

    return join_and_bake_pbr_glb(
        parts,
        asset_name="prop_metal_folding_table_v12",
        out_glb_path=os.path.join(out_dir, "prop_metal_folding_table_v12.glb"),
        bake_res=res,
        bake_samples=samples,
        qa_sheet_path=os.path.join(qc_dir, "06-metal-folding-table-v12-pbr-qa.png"),
    )


# =============================================================================
# 7. prop_aluminum_stepladder_v12.glb (Iconic Industrial A-Frame Step-Ladder)
# =============================================================================

def build_aluminum_stepladder(out_dir, qc_dir, res, samples):
    clear_scene()
    parts = []
    m_alu = make_brushed_metal_mat("Ladder_Aluminum", (196, 202, 210), roughness=0.32, metallic=0.88)
    m_dark = make_brushed_metal_mat("Ladder_Hinge", (88, 94, 102), roughness=0.40, metallic=0.85)
    m_cap = make_procedural_pbr_mat("Ladder_TopCap", (52, 56, 62), (26, 28, 32), (96, 102, 110), roughness=0.68, metallic=0.10)

    H = 2.12
    # Front climbing rails (-Y side tilted inward) & Rear support rails (+Y side tilted inward)
    for sx in (-1, 1):
        # Front rail
        f_pts = [(sx * 0.34, -0.58, 0.02), (sx * 0.25, -0.09, H)]
        parts.append(make_tube(f"FrontRail_{sx}", f_pts, radius=0.026, ring_segs=8, mat=m_alu))
        # Back rail
        b_pts = [(sx * 0.34, 0.58, 0.02), (sx * 0.25, 0.09, H)]
        parts.append(make_tube(f"BackRail_{sx}", b_pts, radius=0.022, ring_segs=8, mat=m_alu))
        # Hinged metal spreader bar mid-height
        sp_pts = [(sx * 0.30, -0.34, 1.04), (sx * 0.30, 0.0, 1.08), (sx * 0.30, 0.34, 1.04)]
        parts.append(make_tube(f"Spreader_{sx}", sp_pts, radius=0.011, ring_segs=8, mat=m_dark))
        # Rubber feet
        parts.append(create_beveled_prism(f"FootF_{sx}", (0.068, 0.072, 0.044), loc=(sx * 0.34, -0.58, 0.022), bevel_w=0.008, mat=m_cap))
        parts.append(create_beveled_prism(f"FootB_{sx}", (0.064, 0.068, 0.044), loc=(sx * 0.34, 0.58, 0.022), bevel_w=0.008, mat=m_cap))

    # 6 flat ribbed front climbing steps
    for i in range(6):
        u = (i + 1) / 7.0
        z = u * H
        y = -0.58 + u * (0.58 - 0.09)
        w = 2.0 * (0.34 - u * 0.09)
        parts.append(create_beveled_prism(f"Step_{i}", (w, 0.115, 0.032), loc=(0.0, y, z), bevel_w=0.005, mat=m_alu))
    # 3 rear horizontal bracing struts + diagonal X brace
    for i, u in enumerate((0.24, 0.54, 0.80)):
        z = u * H
        y = 0.58 - u * (0.58 - 0.09)
        w = 2.0 * (0.34 - u * 0.09)
        parts.append(create_beveled_prism(f"RearBrace_{i}", (w, 0.034, 0.034), loc=(0.0, y, z), bevel_w=0.005, mat=m_alu))

    # Top molded platform cap
    parts.append(create_beveled_prism("TopPlatform", (0.54, 0.24, 0.056), loc=(0.0, 0.0, H + 0.024), bevel_w=0.012, mat=m_cap))

    return join_and_bake_pbr_glb(
        parts,
        asset_name="prop_aluminum_stepladder_v12",
        out_glb_path=os.path.join(out_dir, "prop_aluminum_stepladder_v12.glb"),
        bake_res=res,
        bake_samples=samples,
        qa_sheet_path=os.path.join(qc_dir, "07-aluminum-stepladder-v12-pbr-qa.png"),
    )


# =============================================================================
# 8. prop_soda_bottle_green_v12.glb (Glossy Emerald Glass Bottle + Gold Cap)
# =============================================================================

def build_soda_bottle_green(out_dir, qc_dir, res, samples):
    clear_scene()
    parts = []
    m_glass = make_procedural_pbr_mat(
        "Bottle_EmeraldGlass", (36, 178, 92), (14, 72, 34), (148, 252, 186),
        roughness=0.10, rough_var=0.03, metallic=0.12, noise_scale=18.0, bump_strength=0.03,
        emission_255=(22, 118, 58), emission_strength=0.16,
    )
    m_label = make_procedural_pbr_mat(
        "Bottle_Label", (236, 224, 186), (178, 162, 128), (255, 248, 228),
        roughness=0.62, rough_var=0.06, metallic=0.0, bump_strength=0.06,
    )
    m_cap = make_brushed_metal_mat("Bottle_GoldCap", (238, 192, 68), roughness=0.22, metallic=0.95)

    # Smooth 32-segment revolved classic bottle silhouette (hero height ~0.42m for crisp readability)
    bottle_prof = [
        (0.0,    0.000),
        (0.062,  0.000),
        (0.070,  0.012),
        (0.072,  0.190),
        (0.068,  0.225),
        (0.052,  0.268),
        (0.032,  0.312),
        (0.026,  0.358),
        (0.025,  0.398),
        (0.031,  0.405),
        (0.028,  0.415),
        (0.0,    0.415),
    ]
    parts.append(create_lathe_mesh("BottleBody", bottle_prof, segments=32, mat=m_glass, cap_ends=False))

    # Raised paper wrap label band around torso
    label_prof = [(0.0745, 0.075), (0.0745, 0.168), (0.073, 0.168), (0.073, 0.075), (0.0745, 0.075)]
    parts.append(create_lathe_mesh("BottleLabel", label_prof, segments=32, mat=m_label, cap_ends=False))

    # Crimped gold bottle cap on top
    cap_prof = [(0.031, 0.406), (0.033, 0.414), (0.032, 0.426), (0.028, 0.432), (0.0, 0.432)]
    parts.append(create_lathe_mesh("BottleCap", cap_prof, segments=28, mat=m_cap, cap_ends=False))

    return join_and_bake_pbr_glb(
        parts,
        asset_name="prop_soda_bottle_green_v12",
        out_glb_path=os.path.join(out_dir, "prop_soda_bottle_green_v12.glb"),
        bake_res=res,
        bake_samples=samples,
        qa_sheet_path=os.path.join(qc_dir, "08-soda-bottle-green-v12-pbr-qa.png"),
        bake_emission=True,
    )


# =============================================================================
# 9. prop_briggs_oni_puppet_v12.glb (Horned Shadow-Cat Oni Martial Puppet)
# =============================================================================

def build_briggs_oni_puppet(out_dir, qc_dir, res, samples):
    clear_scene()
    parts = []
    # Matches Super Cube's iconic crimson-tethered horned martial puppet adapted to Purrfect Squad!
    m_mask   = make_procedural_pbr_mat("Oni_Mask", (240, 232, 222), (176, 164, 152), (255, 250, 242), roughness=0.42, metallic=0.05)
    m_crimson= make_fabric_mat("Oni_Haori", (184, 34, 52), roughness=0.62)
    m_trim   = make_fabric_mat("Oni_Trim", (236, 224, 198), roughness=0.58)
    m_hakama = make_fabric_mat("Oni_Hakama", (52, 56, 68), roughness=0.68)
    m_hair   = make_procedural_pbr_mat("Oni_Hair", (98, 66, 44), (48, 30, 18), (168, 124, 86), roughness=0.54, metallic=0.05)
    m_horn   = make_procedural_pbr_mat("Oni_Horn", (242, 226, 186), (168, 138, 92), (255, 248, 224), roughness=0.34, metallic=0.08)
    m_eye    = make_procedural_pbr_mat(
        "Oni_EmeraldEye", (52, 255, 172), (18, 164, 96), (192, 255, 228),
        roughness=0.14, metallic=0.0, emission_255=(58, 255, 176), emission_strength=1.4,
    )
    m_ink    = make_procedural_pbr_mat("Oni_Ink", (24, 22, 28), (10, 10, 14), (62, 58, 70), roughness=0.45, metallic=0.05)
    m_gold   = make_brushed_metal_mat("Oni_GoldBell", (248, 198, 56), roughness=0.20, metallic=0.96)

    # Flared dark hakama skirt base + 2 grounded wooden geta boots
    skirt_prof = [(0.0, 0.14), (0.31, 0.14), (0.28, 0.34), (0.22, 0.48), (0.0, 0.48)]
    parts.append(create_lathe_mesh("OniHakama", skirt_prof, segments=24, mat=m_hakama, cap_ends=False))
    for sx in (-0.11, 0.11):
        parts.append(create_beveled_prism(f"OniBoot_{sx}", (0.12, 0.20, 0.14), loc=(sx, -0.04, 0.07), bevel_w=0.018, mat=m_ink))

    # Crimson haori martial torso + white lapel collar + golden waist belt & bell
    parts.append(create_beveled_prism("OniTorso", (0.44, 0.30, 0.34), loc=(0, 0, 0.62), bevel_w=0.042, mat=m_crimson))
    parts.append(create_beveled_prism("OniCollarL", (0.11, 0.08, 0.28), loc=(-0.10, -0.14, 0.63), rot=(0, -0.34, 0), bevel_w=0.016, mat=m_trim))
    parts.append(create_beveled_prism("OniCollarR", (0.11, 0.08, 0.28), loc=(0.10, -0.14, 0.63), rot=(0, 0.34, 0), bevel_w=0.016, mat=m_trim))
    belt_prof = [(0.245, 0.44), (0.245, 0.50), (0.22, 0.50), (0.22, 0.44), (0.245, 0.44)]
    parts.append(create_lathe_mesh("OniBelt", belt_prof, segments=24, mat=m_trim, cap_ends=False))
    parts.append(create_uv_sphere("OniBell", radius=0.055, loc=(0, -0.24, 0.46), mat=m_gold))

    # Dynamic raised martial slashing sleeves/arms
    parts.append(create_beveled_prism("OniArmL", (0.15, 0.30, 0.16), loc=(-0.32, -0.12, 0.66), rot=(0.24, 0.35, 0.42), bevel_w=0.028, mat=m_crimson))
    parts.append(create_beveled_prism("OniArmR", (0.15, 0.34, 0.16), loc=(0.34, -0.18, 0.72), rot=(-0.28, -0.30, -0.45), bevel_w=0.028, mat=m_crimson))
    parts.append(create_uv_sphere("OniClawL", radius=0.068, loc=(-0.44, -0.24, 0.60), mat=m_mask))
    parts.append(create_uv_sphere("OniClawR", radius=0.068, loc=(0.46, -0.32, 0.78), mat=m_mask))

    # Big expressive chunky Oni-Cat Head (-Y faces front!)
    parts.append(create_uv_sphere("OniHead", radius=0.28, loc=(0, 0, 1.04), scale=(1.04, 0.94, 0.98), segments=28, rings=18, mat=m_mask))
    # Fierce crimson cheek markings + glowing emerald slanted eyes + bold fanged Oni battle mouth
    for sx in (-1, 1):
        parts.append(create_beveled_prism(f"OniBrow_{sx}", (0.11, 0.04, 0.036), loc=(sx * 0.10, -0.245, 1.12), rot=(0, 0, sx * 0.32), bevel_w=0.008, mat=m_crimson))
        parts.append(create_uv_sphere(f"OniEye_{sx}", radius=0.048, loc=(sx * 0.10, -0.245, 1.05), scale=(1.25, 0.55, 0.82), mat=m_eye))
        # Curved twin Oni horns rising from forehead!
        h_pts = [(sx * 0.13, -0.06, 1.24), (sx * 0.19, -0.11, 1.38), (sx * 0.15, -0.15, 1.50)]
        parts.append(make_tube(f"OniHorn_{sx}", h_pts, radius=0.032, ring_segs=10, mat=m_horn))
    parts.append(create_beveled_prism("OniMouth", (0.18, 0.05, 0.09), loc=(0, -0.245, 0.93), bevel_w=0.014, mat=m_ink))
    for sx in (-0.06, 0.06):
        parts.append(create_beveled_prism(f"OniFang_{sx}", (0.028, 0.032, 0.042), loc=(sx, -0.260, 0.96), bevel_w=0.004, mat=m_horn))

    # Sweeping spiked mane hair flowing behind head (+Y back)
    for i, ang in enumerate((-0.45, -0.20, 0.0, 0.20, 0.45)):
        pts = [
            (math.sin(ang) * 0.18, 0.14, 1.14),
            (math.sin(ang) * 0.30, 0.34, 0.94),
            (math.sin(ang) * 0.38, 0.46, 0.68),
        ]
        parts.append(make_tube(f"OniMane_{i}", pts, radius=0.058, ring_segs=8, mat=m_hair))

    return join_and_bake_pbr_glb(
        parts,
        asset_name="prop_briggs_oni_puppet_v12",
        out_glb_path=os.path.join(out_dir, "prop_briggs_oni_puppet_v12.glb"),
        bake_res=res,
        bake_samples=samples,
        qa_sheet_path=os.path.join(qc_dir, "09-briggs-oni-puppet-v12-pbr-qa.png"),
        bake_emission=True,
    )


# =============================================================================
# 10. prop_briggs_medallion_shatter_v12.glb (Gold & Jade Crest Medallion)
# =============================================================================

def build_briggs_medallion(out_dir, qc_dir, res, samples):
    clear_scene()
    parts = []
    m_gold = make_procedural_pbr_mat(
        "Medallion_Gold", (255, 206, 62), (138, 94, 18), (255, 246, 178),
        roughness=0.18, rough_var=0.04, metallic=0.96, noise_scale=20.0, bump_strength=0.06,
    )
    m_jade = make_procedural_pbr_mat(
        "Medallion_JadeCore", (44, 214, 142), (14, 88, 56), (176, 255, 220),
        roughness=0.12, rough_var=0.03, metallic=0.14, noise_scale=24.0, bump_strength=0.04,
        emission_255=(32, 188, 122), emission_strength=0.45,
    )
    m_cord = make_fabric_mat("Medallion_Cord", (54, 42, 36), roughness=0.78)

    # Ornate beveled gold coin bezel standing upright (-Y faces front)
    bezel = create_lathe_mesh(
        "MedallionBezel",
        [(0.18, -0.028), (0.24, -0.028), (0.26, -0.012), (0.26, 0.012), (0.24, 0.028), (0.18, 0.028), (0.18, -0.028)],
        segments=32, mat=m_gold, loc=(0, 0, 0.28), rot=(math.radians(90), 0, 0), cap_ends=False,
    )
    parts.append(bezel)
    # Recessed gold backing plate + faceted emerald-jade inner octagon jewel
    parts.append(create_lathe_mesh(
        "MedallionCore",
        [(0.0, -0.018), (0.185, -0.018), (0.185, 0.018), (0.0, 0.018)],
        segments=8, mat=m_jade, loc=(0, 0, 0.28), rot=(math.radians(90), 0, 0), cap_ends=False,
    ))
    # 4 raised gold crest prongs framing the jade gem
    for ang_deg in (0, 90, 180, 270):
        a = math.radians(ang_deg)
        parts.append(create_beveled_prism(
            f"Prong_{ang_deg}", (0.056, 0.072, 0.078),
            loc=(math.cos(a) * 0.20, 0.0, 0.28 + math.sin(a) * 0.20),
            rot=(0, -a, 0), bevel_w=0.010, mat=m_gold,
        ))
    # Top bail loop + trailing leather necklace cord loop
    bail_pts = [(0.0, 0.0, 0.52), (0.045, 0.0, 0.57), (0.0, 0.0, 0.63), (-0.045, 0.0, 0.57), (0.0, 0.0, 0.52)]
    parts.append(make_tube("BailLoop", bail_pts, radius=0.016, ring_segs=10, mat=m_gold))
    cord_pts = [
        (-0.02, 0.0, 0.62), (-0.16, 0.04, 0.80), (-0.22, 0.06, 1.02),
        (0.0, 0.08, 1.14), (0.22, 0.06, 1.02), (0.16, 0.04, 0.80), (0.02, 0.0, 0.62),
    ]
    parts.append(make_tube("NeckCord", cord_pts, radius=0.013, ring_segs=8, mat=m_cord))

    return join_and_bake_pbr_glb(
        parts,
        asset_name="prop_briggs_medallion_shatter_v12",
        out_glb_path=os.path.join(out_dir, "prop_briggs_medallion_shatter_v12.glb"),
        bake_res=res,
        bake_samples=samples,
        qa_sheet_path=os.path.join(qc_dir, "10-briggs-medallion-v12-pbr-qa.png"),
        bake_emission=True,
    )


# =============================================================================
# 11. prop_oil_drum_dented_v12.glb (Ribbed Dark-Steel 55-Gallon Oil Drum)
# =============================================================================

def build_oil_drum(out_dir, qc_dir, res, samples):
    clear_scene()
    parts = []
    m_drum = make_procedural_pbr_mat(
        "OilDrum_Steel", (62, 72, 82), (28, 30, 34), (144, 152, 160),
        roughness=0.44, rough_var=0.16, metallic=0.82, noise_scale=18.0, bump_strength=0.14,
        ao_dist=0.42, ao_strength=0.58, edge_strength=0.38,
    )
    m_band = make_rust_steel_mat("OilDrum_RustRim", (116, 74, 54), roughness=0.54, metallic=0.76)
    m_bung = make_brushed_metal_mat("OilDrum_Cap", (166, 172, 180), roughness=0.30, metallic=0.92)

    # Classic 55-gallon steel drum with crimped chimes + twin rolling hoops
    drum_prof = [
        (0.0,   0.008),
        (0.305, 0.008),
        (0.312, 0.000),
        (0.324, 0.012),
        (0.314, 0.028),
        (0.314, 0.285),
        (0.332, 0.305),
        (0.332, 0.325),
        (0.314, 0.345),
        (0.314, 0.595),
        (0.332, 0.615),
        (0.332, 0.635),
        (0.314, 0.655),
        (0.314, 0.912),
        (0.324, 0.928),
        (0.312, 0.942),
        (0.300, 0.924),
        (0.0,   0.924),
    ]
    parts.append(create_lathe_mesh("OilDrumBody", drum_prof, segments=32, mat=m_drum, cap_ends=False))
    # Subtle weathered center stripe ring for strong 3D tumble readability in Act 5 KO!
    stripe_prof = [(0.317, 0.42), (0.317, 0.52), (0.315, 0.52), (0.315, 0.42), (0.317, 0.42)]
    parts.append(create_lathe_mesh("OilDrumBand", stripe_prof, segments=32, mat=m_band, cap_ends=False))
    # Top 2" & 3/4" steel bung caps on recessed lid
    parts.append(create_lathe_mesh("BungLarge", [(0.0, 0.924), (0.042, 0.924), (0.042, 0.944), (0.0, 0.944)], segments=16, mat=m_bung, loc=(0.14, -0.06, 0.0), cap_ends=False))
    parts.append(create_lathe_mesh("BungSmall", [(0.0, 0.924), (0.026, 0.924), (0.026, 0.942), (0.0, 0.942)], segments=16, mat=m_bung, loc=(-0.15, 0.08, 0.0), cap_ends=False))

    return join_and_bake_pbr_glb(
        parts,
        asset_name="prop_oil_drum_dented_v12",
        out_glb_path=os.path.join(out_dir, "prop_oil_drum_dented_v12.glb"),
        bake_res=res,
        bake_samples=samples,
        qa_sheet_path=os.path.join(qc_dir, "11-oil-drum-dented-v12-pbr-qa.png"),
    )


def main():
    args = parse_args()
    os.makedirs(args.out_dir, exist_ok=True)
    os.makedirs(args.qc_dir, exist_ok=True)

    builders = [
        build_warehouse_pillar_bay,
        build_cracked_wall_rubble,
        build_wooden_pallet,
        build_warehouse_chair,
        build_paint_bucket,
        build_metal_folding_table,
        build_aluminum_stepladder,
        build_soda_bottle_green,
        build_briggs_oni_puppet,
        build_briggs_medallion,
        build_oil_drum,
    ]

    report = []
    for fn in builders:
        info = fn(args.out_dir, args.qc_dir, args.res, args.samples)
        report.append(info)
        print(f"BAKED OK: {info.get('file')} ({info.get('triangles')} tris, minY={info.get('minY', 0):.4f}, size={info.get('bytes', 0) // 1024} KB)")

    rep_path = os.path.join(args.qc_dir, "bake-report.json")
    with open(rep_path, "w", encoding="utf-8") as f:
        json.dump(report, f, indent=2)
    print(f"ALL {len(report)} WAREHOUSE FIGHT PBR ASSETS BAKED CLEANLY -> {rep_path}")


if __name__ == "__main__":
    main()
