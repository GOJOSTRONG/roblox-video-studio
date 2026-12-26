#!/usr/bin/env python3
"""
3D Mouth-Watering Food & Comedy Prop GLB Builder for BlockSpin Buffet
=====================================================================
Builds pure-Python zero-dependency 3D GLBs into projects/blockspin-buffet/assets/models/:
  1. sad_cracker_plate.glb   — Giant white dinner plate with ONE tiny sad dry cracker!
  2. baby_carrot.glb         — Tiny lone orange baby carrot w/ leafy green tuft!
  3. strawberry_cake.glb     — 3-tier frosted vanilla & strawberry cream cake w/ berries!
  4. golden_apple_pie.glb    — Warm golden lattice-crust pie in fluted baking tin!
  5. starfruit_slice.glb     — Glowing golden-starfruit slice of cake (Chef Cat's secret clue!)
"""
import json
import math
import os
import struct
import sys

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
sys.path.insert(0, os.path.join(REPO_ROOT, "scripts"))

from build_v4_characters_glb import (
    GLBBuilder, MeshData, make_beveled_box, make_cylinder, make_icosphere, euler_xyz_to_quat,
)


def validate_glb(path):
    with open(path, "rb") as f:
        magic, ver, _ = struct.unpack("<4sII", f.read(12))
        assert magic == b"glTF" and ver == 2, f"Bad GLB header: {path}"
        jlen, jtype = struct.unpack("<I4s", f.read(8))
        assert jtype == b"JSON"
        gltf = json.loads(f.read(jlen))
    assert len(gltf.get("meshes", [])) > 0, f"Zero meshes in {path}"
    print(f"  [PASS] Prop GLB {os.path.basename(path)} ({os.path.getsize(path)//1024} KB | nodes={len(gltf['nodes'])} | meshes={len(gltf['meshes'])})")

OUT_DIR = os.path.join(PROJ_DIR, "assets", "models")
os.makedirs(OUT_DIR, exist_ok=True)


def hex255(h):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def box(gb, name, p, sz, pos, mat, bev=0.015, quat=None):
    mi = gb.add_mesh(name, make_beveled_box(sz[0], sz[1], sz[2], bevel=bev, segs=2), mat)
    idx = gb.add_node(name, parent=p, translation=list(pos), mesh_idx=mi)
    if quat is not None:
        gb.nodes[idx]["rotation"] = [float(v) for v in quat]
    return idx


def cyl(gb, name, p, rb, rt, h, pos, mat, segs=20, quat=None):
    mi = gb.add_mesh(name, make_cylinder(rb, rt, h, segs=segs, bevel=0.012), mat)
    idx = gb.add_node(name, parent=p, translation=list(pos), mesh_idx=mi)
    if quat is not None:
        gb.nodes[idx]["rotation"] = [float(v) for v in quat]
    return idx


def sph(gb, name, p, r, pos, mat, sc=None):
    verts, faces = make_icosphere(2)
    md = MeshData(verts, verts, [(0.5, 0.5)] * len(verts), [i for t in faces for i in t])
    mi = gb.add_mesh(name, md, mat)
    return gb.add_node(name, parent=p, translation=list(pos), scale=list(sc or (r, r, r)), mesh_idx=mi)


def export_sad_cracker_plate():
    gb = GLBBuilder("SadCrackerPlate")
    m_plate = gb.add_material("PlateWht", hex255("#f7f8fc"), roughness=0.22)
    m_rim   = gb.add_material("PlateRim", hex255("#d8e0ec"), roughness=0.28)
    m_crk   = gb.add_material("Cracker",  hex255("#e2be78"), roughness=0.78)
    m_dot   = gb.add_material("CrkHole",  hex255("#a88242"), roughness=0.85)
    root = gb.add_node("SadCrackerPlate")
    cyl(gb, "PlateBase", root, 0.72, 0.88, 0.08, (0, 0.04, 0), m_plate, 28)
    cyl(gb, "PlateIn",   root, 0.56, 0.56, 0.02, (0, 0.082, 0), m_rim, 24)
    # Comically tiny square dry cracker in middle of giant plate!
    box(gb, "CrackerSq", root, (0.34, 0.055, 0.34), (0.0, 0.12, 0.0), m_crk, 0.012)
    for dx in (-0.09, 0.0, 0.09):
        for dz in (-0.09, 0.0, 0.09):
            cyl(gb, f"Dot_{dx}_{dz}", root, 0.018, 0.018, 0.02, (dx, 0.148, dz), m_dot, 8)
    out = os.path.join(OUT_DIR, "sad_cracker_plate.glb")
    gb.save_glb(out); validate_glb(out)


def export_baby_carrot():
    gb = GLBBuilder("BabyCarrot")
    m_org = gb.add_material("CarrotOrg", hex255("#f57e22"), roughness=0.52)
    m_grn = gb.add_material("LeafGrn",   hex255("#3ab548"), roughness=0.58)
    root = gb.add_node("BabyCarrot")
    cyl(gb, "CarrotBody", root, 0.08, 0.19, 0.68, (0, 0.34, 0), m_org, 16)
    for ang in (-0.45, 0.0, 0.45):
        box(gb, f"Leaf_{ang}", root, (0.08, 0.24, 0.06), (ang * 0.18, 0.76, 0), m_grn, 0.015, quat=euler_xyz_to_quat(0, 0, -ang))
    out = os.path.join(OUT_DIR, "baby_carrot.glb")
    gb.save_glb(out); validate_glb(out)


def export_strawberry_cake():
    gb = GLBBuilder("StrawberryCake")
    m_sponge = gb.add_material("CakeSponge", hex255("#ffe09c"), roughness=0.62)
    m_cream  = gb.add_material("CakeCream",  hex255("#fff9f2"), roughness=0.40)
    m_pink   = gb.add_material("CakeFrost",  hex255("#ff88ae"), roughness=0.38)
    m_berry  = gb.add_material("BerryRed",   hex255("#e8243c"), roughness=0.32)
    m_leaf   = gb.add_material("BerryGrn",   hex255("#32a846"), roughness=0.52)
    m_gold   = gb.add_material("CakePlate",  hex255("#f2c842"), roughness=0.26, metallic=0.65)
    root = gb.add_node("StrawberryCake")
    cyl(gb, "CakeStand", root, 0.86, 0.90, 0.08, (0, 0.04, 0), m_gold, 24)
    # Tier 1
    cyl(gb, "T1_Sponge", root, 0.76, 0.76, 0.46, (0, 0.31, 0), m_sponge, 24)
    cyl(gb, "T1_Cream",  root, 0.78, 0.78, 0.14, (0, 0.56, 0), m_cream, 24)
    cyl(gb, "T1_Pink",   root, 0.79, 0.79, 0.08, (0, 0.32, 0), m_pink, 24)
    # Tier 2
    cyl(gb, "T2_Sponge", root, 0.54, 0.54, 0.40, (0, 0.82, 0), m_cream, 24)
    cyl(gb, "T2_Frost",  root, 0.56, 0.56, 0.12, (0, 1.04, 0), m_pink, 24)
    # Ring of plump strawberries + whipped cream puffs!
    for i in range(6):
        a = (i / 6.0) * math.pi * 2.0
        sph(gb, f"Berry_{i}", root, 0.12, (math.cos(a) * 0.36, 1.18, math.sin(a) * 0.36), m_berry, (0.11, 0.14, 0.11))
        sph(gb, f"Puff_{i}",  root, 0.09, (math.cos(a + 0.52) * 0.62, 0.66, math.sin(a + 0.52) * 0.62), m_cream)
    # Crown center strawberry
    sph(gb, "TopBerry", root, 0.16, (0, 1.24, 0), m_berry, (0.15, 0.18, 0.15))
    cyl(gb, "TopLeaf",  root, 0.12, 0.04, 0.06, (0, 1.40, 0), m_leaf, 8)
    out = os.path.join(OUT_DIR, "strawberry_cake.glb")
    gb.save_glb(out); validate_glb(out)


def export_golden_apple_pie():
    gb = GLBBuilder("GoldenApplePie")
    m_tin   = gb.add_material("PieTin",   hex255("#ced8e4"), roughness=0.28, metallic=0.72)
    m_crust = gb.add_material("PieCrust", hex255("#df9b42"), roughness=0.64)
    m_fill  = gb.add_material("PieFill",  hex255("#b84c1c"), roughness=0.42)
    root = gb.add_node("GoldenApplePie")
    cyl(gb, "TinBase", root, 0.68, 0.82, 0.24, (0, 0.12, 0), m_tin, 24)
    cyl(gb, "Fill",    root, 0.72, 0.74, 0.12, (0, 0.24, 0), m_fill, 24)
    cyl(gb, "Rim",     root, 0.78, 0.84, 0.12, (0, 0.28, 0), m_crust, 24)
    for d in (-0.34, 0.0, 0.34):
        box(gb, f"LatA_{d}", root, (1.28, 0.07, 0.13), (0, 0.32, d), m_crust, 0.015)
        box(gb, f"LatB_{d}", root, (0.13, 0.07, 1.28), (d, 0.34, 0), m_crust, 0.015)
    out = os.path.join(OUT_DIR, "golden_apple_pie.glb")
    gb.save_glb(out); validate_glb(out)


def export_starfruit_slice():
    """Glowing Golden Starfruit Cake Slice — Chef Cat's secret clue that cures Gary's hangry hands!"""
    gb = GLBBuilder("StarfruitSlice")
    m_plate = gb.add_material("SlPlate", hex255("#fffdf8"), roughness=0.22)
    m_gold  = gb.add_material("SlGold",  hex255("#ffd842"), roughness=0.28, emissive255=(145, 110, 12))
    m_cream = gb.add_material("SlCream", hex255("#fff8ea"), roughness=0.38)
    m_star  = gb.add_material("SlStar",  hex255("#ffef64"), roughness=0.20, emissive255=(195, 165, 22))
    root = gb.add_node("StarfruitSlice")
    cyl(gb, "MiniPlate", root, 0.42, 0.50, 0.05, (0, 0.025, 0), m_plate, 20)
    box(gb, "LayerBot",  root, (0.46, 0.16, 0.36), (0, 0.13, 0), m_gold, 0.018)
    box(gb, "LayerMid",  root, (0.48, 0.10, 0.38), (0, 0.25, 0), m_cream, 0.015)
    box(gb, "LayerTop",  root, (0.46, 0.14, 0.36), (0, 0.36, 0), m_gold, 0.018)
    sph(gb, "StarGem",   root, 0.13, (0, 0.50, 0), m_star)
    out = os.path.join(OUT_DIR, "starfruit_slice.glb")
    gb.save_glb(out); validate_glb(out)


def main():
    print("[Props] Building 5 mouth-watering 3D food & comedy props...")
    export_sad_cracker_plate()
    export_baby_carrot()
    export_strawberry_cake()
    export_golden_apple_pie()
    export_starfruit_slice()
    print("[DONE] All 5 3D food props ready!")


if __name__ == "__main__":
    main()
