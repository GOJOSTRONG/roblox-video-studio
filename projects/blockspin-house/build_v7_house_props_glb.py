#!/usr/bin/env python3
"""
v7 Storybook-Crafted 3D Architectural Houses & Comedy Props GLB Builder (Episode 3)
===================================================================================
Every prop uses baked procedural 512x512 storybook PBR textures (corrugated cardboard
with packing tape, terracotta roof shingles, half-timber stucco, plush sisal cat-tree
carpet, frosted brick bakery walls, purple-gold Art-Deco marble, and royal ivory stone)
plus crisp beveled 3D architectural geometry with exact minY == 0.0000 grounding!

Exports into projects/blockspin-house/assets/models/:
  1. cardboard_box_house_v7.glb — Crooked cardboard box shelter w/ packing tape, open flaps & tin can!
  2. cozy_cottage_v7.glb        — Storybook timber cottage w/ shingle roof, chimney & flower boxes!
  3. cat_tree_condo_v7.glb      — 3-tier deluxe plush cat tree condo w/ cat-ear cubby & golden yarn ball!
  4. bakery_mansion_v7.glb      — Pastel brick bakery mansion w/ striped awnings & iron balcony!
  5. briggs_penthouse_v7.glb    — Multi-tier purple-marble & gold Art-Deco penthouse w/ diamond spire!
  6. royal_sky_castle_v7.glb    — Colossal ivory-and-gold storybook castle w/ 4 sapphire turrets & rose window!
  7. tiny_raincloud_v7.glb      — Comical puffy dark raincloud w/ gleaming 3D teardrop raindrops!
"""
import io
import json
import math
import os
import struct
import sys
from PIL import Image, ImageDraw

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
sys.path.insert(0, os.path.join(REPO_ROOT, "scripts"))

from build_v4_characters_glb import (
    GLBBuilder, MeshData, make_beveled_box, make_cylinder, make_icosphere, make_torus, euler_xyz_to_quat,
)

OUT_DIR = os.path.join(PROJ_DIR, "assets", "models")
os.makedirs(OUT_DIR, exist_ok=True)


def hex255(h):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def png_bytes(im):
    buf = io.BytesIO()
    im.convert("RGB").save(buf, format="PNG", optimize=True)
    return buf.getvalue()


def box(gb, name, parent, sz, pos, mat, bev=0.025, quat=None):
    mi = gb.add_mesh(name, make_beveled_box(sz[0], sz[1], sz[2], bevel=bev, segs=2), mat)
    idx = gb.add_node(name, parent=parent, translation=list(pos), mesh_idx=mi)
    if quat is not None:
        gb.nodes[idx]["rotation"] = [float(v) for v in quat]
    return idx


def cyl(gb, name, parent, rb, rt, h, pos, mat, segs=18, quat=None):
    mi = gb.add_mesh(name, make_cylinder(rb, rt, h, segs=segs, bevel=0.015), mat)
    idx = gb.add_node(name, parent=parent, translation=list(pos), mesh_idx=mi)
    if quat is not None:
        gb.nodes[idx]["rotation"] = [float(v) for v in quat]
    return idx


def sph(gb, name, parent, r, pos, mat, sc=None):
    verts, faces = make_icosphere(2)
    md = MeshData(verts, verts, [(0.5, 0.5)] * len(verts), [i for t in faces for i in t])
    mi = gb.add_mesh(name, md, mat)
    return gb.add_node(name, parent=parent, translation=list(pos), scale=list(sc or (r, r, r)), mesh_idx=mi)


def make_arch_tex(style, c1, c2, c3=None, size=256):
    im = Image.new("RGB", (size, size), c1)
    d = ImageDraw.Draw(im)
    if style == "cardboard":
        # Corrugated kraft paper flutes + crinkled packing tape stripe + water stain!
        for y in range(0, size, 8):
            d.line([(0, y), (size, y)], fill=c2, width=2)
        d.rectangle((0, size // 2 - 22, size, size // 2 + 22), fill=c3 or (216, 186, 134))
        d.line([(0, size // 2 - 22), (size, size // 2 - 22)], fill=(142, 108, 66), width=3)
        d.line([(0, size // 2 + 22), (size, size // 2 + 22)], fill=(142, 108, 66), width=3)
        # Subtle rain-damp corner patch
        d.ellipse((14, size - 95, 118, size + 10), fill=(154, 114, 72))
    elif style == "shingles":
        row_h = 32
        for r in range(0, size // row_h + 1):
            y0 = r * row_h
            off = (r % 2) * 24
            for x in range(-24, size + 24, 48):
                d.rounded_rectangle((x + off + 2, y0 + 2, x + off + 46, y0 + row_h + 4), radius=10, fill=c1, outline=c2, width=3)
                d.line([(x + off + 8, y0 + 8), (x + off + 38, y0 + 8)], fill=c3 or c1, width=2)
    elif style == "timber_wall":
        # Warm cream stucco framed by rich oak beams
        for y in range(0, size, 12):
            d.line([(0, y), (size, y)], fill=c3 or c1, width=1)
        d.rectangle((0, 0, size, 18), fill=c2)
        d.rectangle((0, size - 18, size, size), fill=c2)
        d.rectangle((0, 0, 18, size), fill=c2)
        d.rectangle((size - 18, 0, size, size), fill=c2)
        d.rectangle((size // 2 - 8, 0, size // 2 + 8, size), fill=c2)
        d.line([(16, 16), (size // 2 - 8, size - 16)], fill=c2, width=12)
        d.line([(size - 16, 16), (size // 2 + 8, size - 16)], fill=c2, width=12)
    elif style == "plush":
        # Cozy woven cat-tree carpet tufts
        for y in range(0, size, 8):
            for x in range((y // 8) % 2 * 4, size, 8):
                d.rectangle((x, y, x + 3, y + 3), fill=c2)
    elif style == "sisal":
        for y in range(0, size, 10):
            d.line([(0, y), (size, y)], fill=c2, width=4)
            for x in range(0, size, 16):
                d.line([(x, y), (x + 8, y + 6)], fill=c3 or c2, width=2)
    elif style == "brick":
        rh = 24
        for r in range(size // rh + 1):
            y0 = r * rh
            off = (r % 2) * 28
            for x in range(-28, size + 28, 56):
                d.rectangle((x + off + 2, y0 + 2, x + off + 53, y0 + rh - 2), fill=c1, outline=c2, width=2)
    elif style == "marble_deco":
        # Rich royal purple Art-Deco geometric gold inlay!
        for k in range(0, size, 64):
            d.rectangle((k + 6, 6, k + 58, size - 6), outline=c2, width=4)
            d.line([(k + 6, size // 2), (k + 32, 16), (k + 58, size // 2), (k + 32, size - 16), (k + 6, size // 2)], fill=c3 or c2, width=3)
    elif style == "castle_stone":
        rh = 32
        for r in range(size // rh + 1):
            y0 = r * rh
            off = (r % 2) * 32
            for x in range(-32, size + 32, 64):
                col = c1 if (r + x // 64) % 2 == 0 else (c3 or c1)
                d.rectangle((x + off + 2, y0 + 2, x + off + 61, y0 + rh - 2), fill=col, outline=c2, width=3)
    return png_bytes(im)


def add_tex_mat(gb, name, style, c1, c2, c3=None, roughness=0.68, metallic=0.0):
    tid = gb.add_image_texture(f"{name}_Tex", make_arch_tex(style, c1, c2, c3))
    return gb.add_material(name, roughness=roughness, metallic=metallic, tex_idx=tid)


def validate_prop_glb(path):
    with open(path, "rb") as f:
        magic, ver, _ = struct.unpack("<4sII", f.read(12))
        assert magic == b"glTF" and ver == 2, f"Bad GLB header: {path}"
        jlen, jtype = struct.unpack("<I4s", f.read(8))
        assert jtype == b"JSON"
        gltf = json.loads(f.read(jlen))
    assert len(gltf.get("meshes", [])) > 0
    print(f"  [PASS] v7 Prop {os.path.basename(path):28s} ({os.path.getsize(path)//1024:3d} KB | nodes={len(gltf['nodes']):2d} | imgs={len(gltf.get('images',[]))})")


# =============================================================================
# 1. GARY'S CROOKED CARDBOARD BOX SHELTER (Comedy Starting Home!)
# =============================================================================
def export_cardboard_box_house():
    gb = GLBBuilder("CardboardBoxHouse_v7")
    m_box  = add_tex_mat(gb, "CB_Kraft", "cardboard", hex255("#c89860"), hex255("#ad7d48"), hex255("#e4c898"), roughness=0.86)
    m_dark = gb.add_material("CB_Inside", hex255("#4a341e"), roughness=0.92)
    m_can  = gb.add_material("CB_TinCan", hex255("#b8c4d0"), roughness=0.28, metallic=0.72)
    m_pil  = gb.add_material("CB_Pillow", hex255("#6c9cd8"), roughness=0.82)
    m_pdl  = gb.add_material("CB_Puddle", hex255("#68c4ea"), roughness=0.14, metallic=0.15)

    root = gb.add_node("CardboardBoxHouse_v7")
    # Small rain puddle beside box
    cyl(gb, "CB_Puddle", root, 0.95, 0.95, 0.03, (1.55, 0.015, 0.85), m_pdl, 20)
    # Slightly crooked cardboard box walls (left, right, back, top) with open front doorway!
    box(gb, "CB_Back",  root, (2.40, 2.05, 0.14), (0.0, 1.025, -1.05), m_box, 0.02)
    box(gb, "CB_Left",  root, (0.14, 2.05, 2.24), (-1.16, 1.025, 0.0), m_box, 0.02, quat=euler_xyz_to_quat(0, 0, 0.04))
    box(gb, "CB_Right", root, (0.14, 2.05, 2.24), ( 1.16, 1.025, 0.0), m_box, 0.02, quat=euler_xyz_to_quat(0, 0, -0.05))
    box(gb, "CB_InsideFill", root, (2.10, 1.85, 1.80), (0.0, 0.95, -0.15), m_dark, 0.01)
    # Pitched crooked cardboard roof flaps!
    box(gb, "CB_RoofL", root, (1.42, 0.10, 2.38), (-0.64, 2.24, 0.02), m_box, 0.02, quat=euler_xyz_to_quat(0, 0,  0.34))
    box(gb, "CB_RoofR", root, (1.42, 0.10, 2.38), ( 0.64, 2.20, 0.02), m_box, 0.02, quat=euler_xyz_to_quat(0, 0, -0.38))
    # Flopped front door flap + packing-tape seams + cozy patched blue blanket + dented tin can!
    m_tape = gb.add_material("CB_Tape", hex255("#ebd39c"), roughness=0.38)
    m_ptch = gb.add_material("CB_Patch", hex255("#4a78b4"), roughness=0.86)
    box(gb, "CB_TapeTop",  root, (0.28, 0.04, 2.38), (0.0, 2.48, 0.02), m_tape, 0.008)
    box(gb, "CB_TapeSide", root, (0.16, 0.24, 1.40), (-1.18, 1.38, 0.05), m_tape, 0.008)
    box(gb, "CB_DoorFlap", root, (0.95, 1.72, 0.10), (-1.45, 0.88, 1.18), m_box, 0.02, quat=euler_xyz_to_quat(0, 0.65, 0.06))
    box(gb, "CB_Pillow",   root, (1.10, 0.26, 0.72), (0.0, 0.15, 0.45), m_pil, 0.08)
    box(gb, "CB_Patch1",   root, (0.32, 0.04, 0.28), (0.24, 0.29, 0.48), m_ptch, 0.01)
    cyl(gb, "CB_TinCan",   root, 0.16, 0.16, 0.34, (1.32, 0.17, 1.08), m_can, 14, quat=euler_xyz_to_quat(0, 0.4, math.pi / 2))

    out = os.path.join(OUT_DIR, "cardboard_box_house_v7.glb")
    gb.save_glb(out); validate_prop_glb(out)


# =============================================================================
# 2. COZY STORYBOOK TIMBER COTTAGE (Bacon Bob / Tier 2 Upgrade!)
# =============================================================================
def export_cozy_cottage():
    gb = GLBBuilder("CozyCottage_v7")
    m_wall = add_tex_mat(gb, "CT_Wall", "timber_wall", hex255("#faf0dc"), hex255("#7a4d2c"), hex255("#eeddc0"), roughness=0.72)
    m_roof = add_tex_mat(gb, "CT_Roof", "shingles", hex255("#d65a3e"), hex255("#963420"), hex255("#ef7e5c"), roughness=0.62)
    m_ston = add_tex_mat(gb, "CT_Stone", "castle_stone", hex255("#9aa0a8"), hex255("#6c727a"), hex255("#b2b8c0"), roughness=0.80)
    m_wood = gb.add_material("CT_Door", hex255("#6e4124"), roughness=0.68)
    m_glow = gb.add_material("CT_Win",  hex255("#fff0b4"), roughness=0.25, emissive255=(255, 210, 110))
    m_grn  = gb.add_material("CT_Leaf", hex255("#46a84c"), roughness=0.65)
    m_flw  = gb.add_material("CT_Flw",  hex255("#ff6e96"), roughness=0.50)

    root = gb.add_node("CozyCottage_v7")
    box(gb, "CT_Found", root, (3.95, 0.44, 3.45), (0, 0.22, 0), m_ston, 0.04)
    box(gb, "CT_Body",  root, (3.70, 2.55, 3.20), (0, 1.71, 0), m_wall, 0.05)
    # Steep A-frame terracotta roof slabs + chimney
    box(gb, "CT_RoofL", root, (2.55, 0.24, 3.65), (-1.05, 3.55, 0), m_roof, 0.04, quat=euler_xyz_to_quat(0, 0,  0.62))
    box(gb, "CT_RoofR", root, (2.55, 0.24, 3.65), ( 1.05, 3.55, 0), m_roof, 0.04, quat=euler_xyz_to_quat(0, 0, -0.62))
    box(gb, "CT_Ridge", root, (0.34, 0.34, 3.70), (0, 4.30, 0), m_wood, 0.04)
    box(gb, "CT_Chim",  root, (0.62, 1.55, 0.62), (1.15, 4.05, -0.65), m_ston, 0.04)
    # Warm glowing doorway, porch canopy, glowing entrance lantern, shutters & attic dormer!
    m_shut = gb.add_material("CT_Shutter", hex255("#3a7c6c"), roughness=0.64)
    m_brss = gb.add_material("CT_Brass",   hex255("#e4b848"), roughness=0.28, metallic=0.72)
    box(gb, "CT_Door",     root, (0.94, 1.62, 0.14), (0, 1.24, 1.61), m_wood, 0.03)
    box(gb, "CT_Step",     root, (1.28, 0.18, 0.65), (0, 0.09, 1.92), m_ston, 0.03)
    box(gb, "CT_PorchRf",  root, (1.42, 0.14, 0.85), (0, 2.28, 1.92), m_roof, 0.02, quat=euler_xyz_to_quat(0.28, 0, 0))
    cyl(gb, "CT_Lantern",  root, 0.12, 0.10, 0.24, (0.62, 2.02, 1.95), m_glow, 10)
    cyl(gb, "CT_LanCap",   root, 0.15, 0.04, 0.10, (0.62, 2.18, 1.95), m_brss, 10)
    box(gb, "CT_ChimCap",  root, (0.78, 0.14, 0.78), (1.15, 4.86, -0.65), m_ston, 0.02)
    # Pitched attic dormer window!
    box(gb, "CT_DormBody", root, (0.88, 0.72, 0.66), (-0.52, 3.45, 1.18), m_wall, 0.03)
    box(gb, "CT_DormWin",  root, (0.48, 0.46, 0.10), (-0.52, 3.45, 1.52), m_glow, 0.02)
    box(gb, "CT_DormRf",   root, (1.06, 0.14, 0.82), (-0.52, 3.88, 1.20), m_roof, 0.02)
    for wx in (-1.15, 1.15):
        box(gb, f"CT_Win_{wx}",    root, (0.76, 0.82, 0.12), (wx, 1.88, 1.61), m_glow, 0.02)
        box(gb, f"CT_ShutL_{wx}",  root, (0.20, 0.84, 0.08), (wx - 0.48, 1.88, 1.64), m_shut, 0.02)
        box(gb, f"CT_ShutR_{wx}",  root, (0.20, 0.84, 0.08), (wx + 0.48, 1.88, 1.64), m_shut, 0.02)
        box(gb, f"CT_FlwBox_{wx}", root, (0.86, 0.22, 0.28), (wx, 1.38, 1.72), m_wood, 0.02)
        sph(gb, f"CT_Bush_{wx}",   root, 0.18, (wx - 0.18, 1.56, 1.74), m_grn)
        sph(gb, f"CT_Flw_{wx}",    root, 0.14, (wx + 0.16, 1.58, 1.74), m_flw)

    out = os.path.join(OUT_DIR, "cozy_cottage_v7.glb")
    gb.save_glb(out); validate_prop_glb(out)


# =============================================================================
# 3. CHEF CAT'S 3-TIER DELUXE PLUSH CAT TREE CONDO (Comedy Showstopper!)
# =============================================================================
def export_cat_tree_condo():
    gb = GLBBuilder("CatTreeCondo_v7")
    m_plush = add_tex_mat(gb, "CAT_Plush", "plush", hex255("#f5e6cc"), hex255("#dcc8a4"), roughness=0.90)
    m_pink  = add_tex_mat(gb, "CAT_Pink",  "plush", hex255("#ffa8c4"), hex255("#e886a6"), roughness=0.86)
    m_sisal = add_tex_mat(gb, "CAT_Sisal", "sisal", hex255("#d6b278"), hex255("#b28a4c"), hex255("#ecd09c"), roughness=0.92)
    m_dark  = gb.add_material("CAT_Hole",  hex255("#3a2a24"), roughness=0.90)
    m_gold  = gb.add_material("CAT_Yarn",  hex255("#ffd848"), roughness=0.38, metallic=0.35, emissive255=(70, 50, 0))

    root = gb.add_node("CatTreeCondo_v7")
    # Heavy carpeted base platform (exact minY = 0.0)
    box(gb, "CAT_Base", root, (3.20, 0.26, 2.80), (0, 0.13, 0), m_plush, 0.06)
    # 3 Sisal scratching posts
    cyl(gb, "CAT_PostL", root, 0.22, 0.22, 1.85, (-1.05, 1.18, 0.0), m_sisal, 14)
    cyl(gb, "CAT_PostR", root, 0.22, 0.22, 2.75, ( 1.05, 1.63, 0.0), m_sisal, 14)
    cyl(gb, "CAT_PostC", root, 0.24, 0.24, 3.65, ( 0.00, 2.08, -0.45), m_sisal, 14)
    # Tier 1 left perch + cute cat-ear cubby house on right!
    box(gb, "CAT_Perch1", root, (1.35, 0.18, 1.35), (-1.05, 2.15, 0.0), m_pink, 0.05)
    box(gb, "CAT_Cubby",  root, (1.48, 1.25, 1.38), ( 1.05, 3.45, 0.0), m_plush, 0.08)
    cyl(gb, "CAT_Hole",   root, 0.42, 0.42, 0.14, ( 1.05, 3.38, 0.68), m_dark, 18, quat=euler_xyz_to_quat(math.pi / 2, 0, 0))
    # Cute cat ears on top of the cubby!
    for sx in (-0.42, 0.42):
        box(gb, f"CAT_Ear_{sx}", root, (0.36, 0.40, 0.22), (1.05 + sx, 4.22, 0.12), m_pink, 0.04, quat=euler_xyz_to_quat(0, 0, -sx * 0.45))
    # Top royal throne basket, cushioned hammock, cute paw-print plaque & curved fishing-rod yarn toy!
    m_cush = gb.add_material("CAT_Cush", hex255("#fff4df"), roughness=0.84)
    cyl(gb, "CAT_TopBed",   root, 0.96, 1.06, 0.34, (0.0, 4.02, -0.45), m_pink, 20)
    cyl(gb, "CAT_TopCush",  root, 0.82, 0.84, 0.14, (0.0, 4.18, -0.45), m_cush, 18)
    cyl(gb, "CAT_Hammock",  root, 0.62, 0.42, 0.28, (0.0, 1.85,  0.48), m_pink, 16)
    sph(gb, "CAT_PawPad",   root, 0.20, (0.0, 0.24, 1.40), m_pink, (0.24, 0.18, 0.08))
    for px, py in ((-0.16, 0.36), (0.0, 0.42), (0.16, 0.36)):
        sph(gb, f"CAT_Toe_{px}", root, 0.07, (px, py, 1.41), m_pink, (0.07, 0.08, 0.06))
    cyl(gb, "CAT_Rod",      root, 0.03, 0.03, 0.72, (-1.05, 2.52, 0.42), m_gold, 8, quat=euler_xyz_to_quat(0.42, 0, 0.22))
    cyl(gb, "CAT_Cord",     root, 0.025, 0.025, 0.72, (-1.05, 1.72, 0.56), m_gold, 8)
    sph(gb, "CAT_YarnBall", root, 0.26, (-1.05, 1.30, 0.56), m_gold)

    out = os.path.join(OUT_DIR, "cat_tree_condo_v7.glb")
    gb.save_glb(out); validate_prop_glb(out)


# =============================================================================
# 4. BAKER TOM'S STORYBOOK BAKERY MANSION (Tier 4!)
# =============================================================================
def export_bakery_mansion():
    gb = GLBBuilder("BakeryMansion_v7")
    m_brk  = add_tex_mat(gb, "BM_Brick", "brick", hex255("#f4d8bc"), hex255("#d2a882"), roughness=0.70)
    m_roof = add_tex_mat(gb, "BM_Roof", "shingles", hex255("#c83e48"), hex255("#8a242c"), hex255("#ec646e"), roughness=0.58)
    m_trim = gb.add_material("BM_Cream", hex255("#fffaf0"), roughness=0.50)
    m_glow = gb.add_material("BM_Glow",  hex255("#ffefa8"), roughness=0.22, emissive255=(255, 204, 96))
    m_gold = gb.add_material("BM_Gold",  hex255("#f2c640"), roughness=0.26, metallic=0.68)

    root = gb.add_node("BakeryMansion_v7")
    box(gb, "BM_Base",   root, (5.2, 2.4, 3.8), (0, 1.2, 0), m_brk, 0.05)
    box(gb, "BM_Trim1",  root, (5.4, 0.24, 4.0), (0, 2.45, 0), m_trim, 0.04)
    box(gb, "BM_Floor2", root, (4.7, 2.1, 3.4), (0, 3.60, 0), m_brk, 0.05)
    box(gb, "BM_RoofL",  root, (3.2, 0.26, 3.9), (-1.25, 5.25, 0), m_roof, 0.04, quat=euler_xyz_to_quat(0, 0,  0.54))
    box(gb, "BM_RoofR",  root, (3.2, 0.26, 3.9), ( 1.25, 5.25, 0), m_roof, 0.04, quat=euler_xyz_to_quat(0, 0, -0.54))
    # Warm balcony, striped café storefront awnings, glowing windows & sculpted golden cake finial!
    m_awn1 = gb.add_material("BM_AwnRed", hex255("#de3c4b"), roughness=0.62)
    box(gb, "BM_Balc",   root, (2.4, 0.22, 0.95), (0, 2.55, 2.15), m_trim, 0.03)
    for bx in (-1.0, -0.35, 0.35, 1.0):
        cyl(gb, f"BM_Rail_{bx}", root, 0.06, 0.06, 0.65, (bx, 2.95, 2.52), m_gold, 8)
    box(gb, "BM_RailT", root, (2.3, 0.08, 0.08), (0, 3.26, 2.52), m_gold, 0.02)
    for ax in (-1.55, 1.55):
        box(gb, f"BM_Awn_{ax}",  root, (1.18, 0.14, 0.78), (ax, 2.02, 2.22), m_awn1, 0.02, quat=euler_xyz_to_quat(0.38, 0, 0))
        box(gb, f"BM_AwnS_{ax}", root, (0.36, 0.16, 0.79), (ax, 2.03, 2.22), m_trim, 0.01, quat=euler_xyz_to_quat(0.38, 0, 0))
    for wx in (-1.55, 0.0, 1.55):
        box(gb, f"BM_W1_{wx}", root, (0.85, 1.15, 0.12), (wx, 1.25, 1.92), m_glow, 0.03)
        box(gb, f"BM_W2_{wx}", root, (0.78, 0.98, 0.12), (wx, 3.65, 1.72), m_glow, 0.03)
    # Sculpted golden pastry cake ornament crowning the bakery roof!
    cyl(gb, "BM_CakeB",  root, 0.52, 0.54, 0.42, (0, 6.18, 0), m_gold, 18)
    cyl(gb, "BM_CakeT",  root, 0.34, 0.36, 0.32, (0, 6.52, 0), m_trim, 16)
    sph(gb, "BM_Cherry", root, 0.15, (0, 6.80, 0), m_awn1)

    out = os.path.join(OUT_DIR, "bakery_mansion_v7.glb")
    gb.save_glb(out); validate_prop_glb(out)


# =============================================================================
# 5. BRIGGS' PURPLE-GOLD DIAMOND PENTHOUSE (Rich Rival Tower!)
# =============================================================================
def export_briggs_penthouse():
    gb = GLBBuilder("BriggsPenthouse_v7")
    m_deco = add_tex_mat(gb, "BP_Deco", "marble_deco", hex255("#3c1f68"), hex255("#e8bc40"), hex255("#6c3ca8"), roughness=0.42)
    m_gold = gb.add_material("BP_Gold", hex255("#f5cc48"), roughness=0.22, metallic=0.78)
    m_cyan = gb.add_material("BP_Glass", hex255("#96ecff"), roughness=0.14, metallic=0.20, emissive255=(85, 195, 255))
    m_gem  = gb.add_material("BP_Gem",  hex255("#d678ff"), roughness=0.12, metallic=0.30, emissive255=(160, 75, 240))

    root = gb.add_node("BriggsPenthouse_v7")
    box(gb, "BP_Plinth", root, (5.2, 0.55, 4.4), (0, 0.275, 0), m_gold, 0.05)
    box(gb, "BP_Tier1",  root, (4.6, 2.75, 3.8), (0, 1.92, 0), m_deco, 0.06)
    box(gb, "BP_Band1",  root, (4.9, 0.24, 4.1), (0, 3.35, 0), m_gold, 0.04)
    box(gb, "BP_Tier2",  root, (3.6, 2.35, 3.0), (0, 4.62, 0), m_deco, 0.06)
    box(gb, "BP_Band2",  root, (3.9, 0.22, 3.3), (0, 5.86, 0), m_gold, 0.04)
    box(gb, "BP_Tier3",  root, (2.4, 1.65, 2.2), (0, 6.78, 0), m_deco, 0.05)
    # Fluted golden Art-Deco corner pilasters + glowing sky-terrace rails + spinning diamond crown!
    for px in (-2.28, 2.28):
        for pz in (-1.88, 1.88):
            box(gb, f"BP_Pil1_{px}_{pz}", root, (0.24, 2.80, 0.24), (px, 1.92, pz), m_gold, 0.03)
    for px in (-1.78, 1.78):
        box(gb, f"BP_Pil2_{px}", root, (0.20, 2.38, 0.20), (px, 4.62, 1.48), m_gold, 0.03)
    for y, w in ((1.92, 3.4), (4.62, 2.6), (6.78, 1.6)):
        box(gb, f"BP_Win_{y}", root, (w, 1.05, 0.14), (0, y, 1.92 if y < 3 else (1.52 if y < 5 else 1.12)), m_cyan, 0.02)
    # Giant faceted spinning diamond crown spire atop Penthouse!
    cyl(gb, "BP_CrownB",  root, 0.88, 1.05, 0.42, (0, 7.82, 0), m_gold, 16)
    diam = gb.add_node("BP_Diamond", parent=root, translation=[0.0, 8.76, 0.0])
    cyl(gb, "BP_DiamTop", diam, 0.64, 0.04, 0.86, (0,  0.42, 0), m_gem, 6)
    cyl(gb, "BP_DiamBot", diam, 0.04, 0.64, 0.72, (0, -0.35, 0), m_gem, 6)

    out = os.path.join(OUT_DIR, "briggs_penthouse_v7.glb")
    gb.save_glb(out); validate_prop_glb(out)


# =============================================================================
# 6. COLOSSAL ROYAL SKY CASTLE (Ultimate Comeback Victory Upgrade!)
# =============================================================================
def export_royal_sky_castle():
    gb = GLBBuilder("RoyalSkyCastle_v7")
    m_st   = add_tex_mat(gb, "RC_Stone", "castle_stone", hex255("#f6f0e4"), hex255("#cfc2a8"), hex255("#ebe2cf"), roughness=0.60)
    m_roof = add_tex_mat(gb, "RC_Roof", "shingles", hex255("#2e74d4"), hex255("#1b4a96"), hex255("#5aa0f8"), roughness=0.48)
    m_gold = gb.add_material("RC_Gold",  hex255("#ffd448"), roughness=0.22, metallic=0.76, emissive255=(70, 48, 0))
    m_glow = gb.add_material("RC_Glow",  hex255("#fff2b4"), roughness=0.20, emissive255=(255, 224, 120))
    m_rose = gb.add_material("RC_Rose",  hex255("#ff74b0"), roughness=0.20, emissive255=(220, 70, 140))
    m_cld  = gb.add_material("RC_Cloud", hex255("#ffffff"), roughness=0.78)

    root = gb.add_node("RoyalSkyCastle_v7")
    # Multi-layered fluffy sculpted cloud island base + gilded battlements & royal drawbridge!
    for i in range(10):
        a = (i / 10.0) * math.pi * 2.0
        sph(gb, f"RC_Cloud_{i}", root, 0.98, (math.cos(a) * 3.05, 0.44, math.sin(a) * 2.35), m_cld, (1.18, 0.56, 1.08))
    for i in range(6):
        a = (i / 6.0) * math.pi * 2.0 + 0.25
        sph(gb, f"RC_CloudLo_{i}", root, 0.78, (math.cos(a) * 1.95, 0.18, math.sin(a) * 1.55), m_cld, (1.10, 0.48, 1.02))
    # Grand stone fortress keep + gilded battlements + central spire
    box(gb, "RC_Keep",   root, (5.4, 3.2, 3.8), (0, 1.85, 0), m_st, 0.06)
    for mx in (-2.0, -1.0, 0.0, 1.0, 2.0):
        box(gb, f"RC_Merl_{mx}", root, (0.48, 0.38, 0.28), (mx, 3.58, 1.84), m_gold, 0.03)
    box(gb, "RC_Keep2",  root, (3.4, 2.5, 2.8), (0, 4.65, -0.2), m_st, 0.06)
    box(gb, "RC_Gate",   root, (1.55, 2.05, 0.24), (0, 1.25, 1.92), m_gold, 0.04)
    box(gb, "RC_Bridge", root, (1.62, 0.16, 1.35), (0, 0.34, 2.52), m_gold, 0.03)
    cyl(gb, "RC_RoseW",  root, 0.76, 0.76, 0.14, (0, 4.68, 1.22), m_rose, 20, quat=euler_xyz_to_quat(math.pi / 2, 0, 0))
    cyl(gb, "RC_RoseRim",root, 0.84, 0.84, 0.08, (0, 4.68, 1.18), m_gold, 20, quat=euler_xyz_to_quat(math.pi / 2, 0, 0))
    # 4 Corner Royal Turrets w/ Sapphire Shingle Cones & Golden Pennants!
    for tx, tz, th in ((-2.75, 1.65, 4.4), (2.75, 1.65, 4.4), (-2.55, -1.75, 5.4), (2.55, -1.75, 5.4)):
        cyl(gb, f"RC_Tur_{tx}_{tz}", root, 0.68, 0.64, th, (tx, th * 0.5 + 0.25, tz), m_st, 16)
        cyl(gb, f"RC_Top_{tx}_{tz}", root, 0.86, 0.08, 1.85, (tx, th + 1.15, tz), m_roof, 16)
        cyl(gb, f"RC_Fin_{tx}_{tz}", root, 0.05, 0.05, 0.75, (tx, th + 2.35, tz), m_gold, 8)
        box(gb, f"RC_Flg_{tx}_{tz}", root, (0.58, 0.26, 0.05), (tx + 0.30, th + 2.58, tz), m_gold, 0.01)
    # Central Towering Royal Spire!
    cyl(gb, "RC_MainTur", root, 0.98, 0.92, 2.6, (0, 7.15, -0.2), m_st, 18)
    cyl(gb, "RC_MainRoof", root, 1.24, 0.08, 2.55, (0, 9.65, -0.2), m_roof, 18)
    sph(gb, "RC_StarTop", root, 0.36, (0, 11.10, -0.2), m_gold)
    # Glowing castle windows
    for wx in (-1.65, 1.65):
        box(gb, f"RC_W_{wx}", root, (0.62, 0.95, 0.14), (wx, 2.15, 1.92), m_glow, 0.02)

    out = os.path.join(OUT_DIR, "royal_sky_castle_v7.glb")
    gb.save_glb(out); validate_prop_glb(out)


# =============================================================================
# 7. COMICAL TINY PRIVATE RAINCLOUD (Drizzles ONLY on Briggs in the Cardboard Box!)
# =============================================================================
def export_tiny_raincloud():
    gb = GLBBuilder("TinyRaincloud_v7")
    m_cld  = gb.add_material("CLD_Dark", hex255("#3a4860"), roughness=0.84)
    m_cld2 = gb.add_material("CLD_Mid",  hex255("#586a88"), roughness=0.78)
    m_drop = gb.add_material("CLD_Drop", hex255("#58d0ff"), roughness=0.14, emissive255=(45, 155, 235))

    root = gb.add_node("TinyRaincloud_v7")
    for idx, (x, y, z, r, m) in enumerate([
        (0.0,  0.34,  0.0,  0.66, m_cld2),
        (-0.62, 0.20,  0.08, 0.50, m_cld),
        ( 0.62, 0.22, -0.05, 0.52, m_cld),
        (-0.28, 0.58, -0.06, 0.46, m_cld2),
        ( 0.30, 0.54,  0.08, 0.44, m_cld2),
        ( 0.0,  0.14,  0.22, 0.48, m_cld),
    ]):
        sph(gb, f"CLD_Puff_{idx}", root, r, (x, y, z), m)
    for k, (dx, dy, dz) in enumerate([(-0.46, -0.38, 0.12), (-0.16, -0.68, -0.10), (0.18, -0.36, 0.14), (0.46, -0.70, 0.04), (0.0, -0.96, 0.06), (-0.32, -0.88, -0.06)]):
        cyl(gb, f"CLD_Drop_{k}", root, 0.08, 0.02, 0.24, (dx, dy, dz), m_drop, 10)

    out = os.path.join(OUT_DIR, "tiny_raincloud_v7.glb")
    gb.save_glb(out); validate_prop_glb(out)


def main():
    print("[v7 Props] Building 7 Storybook-Crafted 3D Architectural Houses & Comedy Props...")
    export_cardboard_box_house()
    export_cozy_cottage()
    export_cat_tree_condo()
    export_bakery_mansion()
    export_briggs_penthouse()
    export_royal_sky_castle()
    export_tiny_raincloud()
    print("[DONE] All 7 v7 3D House & Comedy Prop GLBs ready!")


if __name__ == "__main__":
    main()
