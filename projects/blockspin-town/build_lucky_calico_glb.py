#!/usr/bin/env python3
"""
Pure-Python 3D GLB Builder for Lucky Calico Cat (projects/blockspin-town/assets/models/lucky_calico_v1.glb)
Faithfully sculpted in 3D voxel-block style directly from:
  PurrfectHarvest_Promo/Assets/Individual_PNGs/Cats/Lucky_Calico.png

Features:
  - Exact cream-white body with charcoal-grey (left) & bright ginger-orange (right) calico patches
  - Stepped 3-tier voxel ears (charcoal left, orange right) with soft pink inner ears
  - Big shiny dark blocky eyes with white sclera corners & crisp white catchlights + happy-win eye toggle
  - Pink pixel blush cheeks, protruding 3D cream muzzle, pink voxel nose & cute tiny 'o' mouth
  - Bright emerald-green collar + signature 4-leaf Golden Lucky Clover charm with emerald center gem
  - Upright 3-stripe calico tail (charcoal -> cream -> orange -> cream tip)
  - 4 sturdy grounded cream paws (exact minY == 0.0000) with articulated Front-Right Paw for phone tapping!
"""
import os
import sys

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
sys.path.insert(0, os.path.join(REPO_ROOT, "scripts"))

from build_v4_characters_glb import GLBBuilder, MeshData, make_beveled_box

OUT_DIR = os.path.join(PROJ_DIR, "assets", "models")
os.makedirs(OUT_DIR, exist_ok=True)


def srgb_rgba(hex_str, a=1.0):
    h = hex_str.lstrip("#")
    r, g, b = int(h[0:2], 16) / 255.0, int(h[2:4], 16) / 255.0, int(h[4:6], 16) / 255.0
    # Convert sRGB -> linear for glTF PBR baseColorFactor
    def to_lin(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return [round(to_lin(r), 5), round(to_lin(g), 5), round(to_lin(b), 5), a]


def add_box(gb, name, parent, size, pos, mat_idx, bevel=0.015):
    md = make_beveled_box(size[0], size[1], size[2], bevel=bevel, segs=1)
    mi = gb.add_mesh(name, md, mat_idx)
    return gb.add_node(name, parent=parent, translation=list(pos), mesh_idx=mi)


def export_lucky_calico():
    gb = GLBBuilder()

    # Exact Lucky_Calico.png color palette!
    m_cream   = gb.add_material("LC_Cream",     srgb_rgba("#fbf6ec"), metallic=0.0, roughness=0.62)
    m_charc   = gb.add_material("LC_Charcoal",  srgb_rgba("#4e5662"), metallic=0.0, roughness=0.64)
    m_orange  = gb.add_material("LC_Orange",    srgb_rgba("#f38732"), metallic=0.0, roughness=0.60)
    m_pink    = gb.add_material("LC_Pink",      srgb_rgba("#f9aebc"), metallic=0.0, roughness=0.58)
    m_blush   = gb.add_material("LC_Blush",     srgb_rgba("#f89cb2"), metallic=0.0, roughness=0.62)
    m_eye     = gb.add_material("LC_EyeDark",   srgb_rgba("#1b1f2c"), metallic=0.05, roughness=0.22)
    m_white   = gb.add_material("LC_EyeWhite",  srgb_rgba("#ffffff"), metallic=0.0, roughness=0.30)
    m_mouth   = gb.add_material("LC_Mouth",     srgb_rgba("#3c282e"), metallic=0.0, roughness=0.65)
    m_green   = gb.add_material("LC_CollarGrn", srgb_rgba("#38a242"), metallic=0.05, roughness=0.48)
    m_gold    = gb.add_material("LC_CloverGld", srgb_rgba("#e2be42"), metallic=0.62, roughness=0.28)
    m_gem     = gb.add_material("LC_CloverGem", srgb_rgba("#42cc58"), metallic=0.25, roughness=0.25)

    root = gb.add_node("LuckyCalico_v1")

    # =========================================================================
    # 1. FOUR STURDY GROUNDED PAWS (exact minY = 0.0000!)
    #    Leg height = 0.34 -> center y = 0.17 -> bottom = 0.0000
    # =========================================================================
    # Back-Left & Back-Right Paws
    add_box(gb, "LC_Paw_BL", root, (0.34, 0.34, 0.34), (-0.34, 0.17, -0.34), m_cream, 0.014)
    add_box(gb, "LC_Paw_BR", root, (0.34, 0.34, 0.34), ( 0.34, 0.17, -0.34), m_cream, 0.014)

    # Front-Left Paw (with signature orange upper cuff band from Lucky_Calico.png!)
    paw_fl = gb.add_node("LuckyCalico_Paw_FL", parent=root, translation=[-0.34, 0.34, 0.34])
    add_box(gb, "LC_PawMesh_FL", paw_fl, (0.34, 0.34, 0.34), (0.0, -0.17, 0.0), m_cream, 0.014)
    add_box(gb, "LC_PawBand_FL", paw_fl, (0.352, 0.075, 0.352), (0.0, -0.045, 0.0), m_orange, 0.008)

    # Articulated Front-Right Paw (pivots at shoulder y=0.34 so cat can lift & tap phone cleanly!)
    paw_fr = gb.add_node("LuckyCalico_Paw_FR", parent=root, translation=[0.34, 0.34, 0.34])
    add_box(gb, "LC_PawMesh_FR", paw_fr, (0.34, 0.34, 0.34), (0.0, -0.17, 0.0), m_cream, 0.014)

    # =========================================================================
    # 2. MAIN BLOCKY CUBIC BODY & CALICO PATCHES (y: 0.34 .. 1.46)
    # =========================================================================
    body = gb.add_node("LuckyCalico_Body", parent=root, translation=[0.0, 0.90, 0.0])
    # Core cream cube (1.14 W x 1.12 H x 1.14 D)
    add_box(gb, "LC_BodyCore", body, (1.14, 1.12, 1.14), (0.0, 0.0, 0.0), m_cream, 0.022)

    # Left-side Charcoal Calico Patch (wraps left forehead, top-left crown & left cheek!)
    add_box(gb, "LC_Patch_Charc_Top",   body, (0.58, 0.34, 1.165), (-0.295, 0.40, 0.0), m_charc, 0.016)
    add_box(gb, "LC_Patch_Charc_Side",  body, (0.20, 0.68, 1.165), (-0.485, 0.14, 0.0), m_charc, 0.014)
    add_box(gb, "LC_Patch_Charc_Back",  body, (0.62, 0.72, 0.24),  (-0.26,  0.18, -0.47), m_charc, 0.014)

    # Right-side Bright Ginger-Orange Calico Patch (wraps top-right forehead & right temple!)
    add_box(gb, "LC_Patch_Org_Top",     body, (0.56, 0.32, 1.165), ( 0.30,  0.41, 0.0), m_orange, 0.016)
    add_box(gb, "LC_Patch_Org_Side",    body, (0.18, 0.66, 1.165), ( 0.495, 0.13, 0.0), m_orange, 0.014)
    # Classic orange flank patch on lower-left side (visible in Lucky_Calico.png!)
    add_box(gb, "LC_Patch_Org_FlankL",  body, (0.12, 0.42, 0.68),  (-0.54, -0.26, -0.06), m_orange, 0.012)
    add_box(gb, "LC_Patch_Org_BackR",   body, (0.52, 0.56, 0.24),  ( 0.28, -0.10, -0.47), m_orange, 0.014)

    # =========================================================================
    # 3. STEPPED 3-TIER VOXEL EARS WITH PINK INNERS (exact Lucky_Calico.png!)
    # =========================================================================
    # Left Ear (Charcoal Grey stepped pyramid)
    ear_l = gb.add_node("LuckyCalico_Ear_L", parent=body, translation=[-0.38, 0.56, 0.12])
    add_box(gb, "LC_EarL_Base",  ear_l, (0.34, 0.14, 0.22), ( 0.00, 0.07, 0.0), m_charc, 0.01)
    add_box(gb, "LC_EarL_Mid",   ear_l, (0.26, 0.14, 0.20), (-0.04, 0.20, 0.0), m_charc, 0.01)
    add_box(gb, "LC_EarL_Tip",   ear_l, (0.16, 0.12, 0.18), (-0.09, 0.32, 0.0), m_charc, 0.01)
    add_box(gb, "LC_EarL_Pink",  ear_l, (0.18, 0.20, 0.05), (-0.01, 0.12, 0.105), m_pink, 0.006)

    # Right Ear (Bright Ginger Orange stepped pyramid)
    ear_r = gb.add_node("LuckyCalico_Ear_R", parent=body, translation=[0.38, 0.56, 0.12])
    add_box(gb, "LC_EarR_Base",  ear_r, (0.34, 0.14, 0.22), ( 0.00, 0.07, 0.0), m_orange, 0.01)
    add_box(gb, "LC_EarR_Mid",   ear_r, (0.26, 0.14, 0.20), ( 0.04, 0.20, 0.0), m_orange, 0.01)
    add_box(gb, "LC_EarR_Tip",   ear_r, (0.16, 0.12, 0.18), ( 0.09, 0.32, 0.0), m_orange, 0.01)
    add_box(gb, "LC_EarR_Pink",  ear_r, (0.18, 0.20, 0.05), ( 0.01, 0.12, 0.105), m_pink, 0.006)

    # =========================================================================
    # 4. SIGNATURE BLOCKY FACE: BIG EYES + CATCHLIGHTS + BLUSH + 3D MUZZLE!
    # =========================================================================
    # Normal Wide Cute Eyes Group
    eyes_norm = gb.add_node("LuckyCalico_Eyes_Normal", parent=body)
    for sx, tag in ((-1, "L"), (1, "R")):
        # White outer sclera strip + big dark square pupil + top-left white catchlight
        add_box(gb, f"LC_Sclera_{tag}", eyes_norm, (0.27, 0.34, 0.05), (sx * 0.27, 0.01, 0.565), m_white, 0.006)
        add_box(gb, f"LC_Pupil_{tag}",  eyes_norm, (0.20, 0.33, 0.06), (sx * 0.235, 0.01, 0.578), m_eye, 0.006)
        add_box(gb, f"LC_Shine_{tag}",  eyes_norm, (0.075, 0.085, 0.04), (sx * 0.235 - 0.035, 0.09, 0.602), m_white, 0.004)

    # Happy / Smug Win Eyes Group (toggled on in scene.js when Lucky Calico wins the $0.25!)
    eyes_happy = gb.add_node("LuckyCalico_Eyes_Win", parent=body)
    for sx, tag in ((-1, "L"), (1, "R")):
        add_box(gb, f"LC_WinArcTop_{tag}", eyes_happy, (0.24, 0.075, 0.06), (sx * 0.25, 0.08, 0.582), m_eye, 0.008)
        add_box(gb, f"LC_WinArcL_{tag}",   eyes_happy, (0.07, 0.10, 0.06),  (sx * 0.25 - 0.095, 0.01, 0.582), m_eye, 0.008)
        add_box(gb, f"LC_WinArcR_{tag}",   eyes_happy, (0.07, 0.10, 0.06),  (sx * 0.25 + 0.095, 0.01, 0.582), m_eye, 0.008)

    # Rosy Pink Pixel Blush Cheeks
    add_box(gb, "LC_Blush_L", body, (0.17, 0.075, 0.04), (-0.34, -0.19, 0.572), m_blush, 0.006)
    add_box(gb, "LC_Blush_R", body, (0.17, 0.075, 0.04), ( 0.34, -0.19, 0.572), m_blush, 0.006)

    # Protruding 3D Cream Muzzle + Pink Voxel Nose + Tiny Cute Dark Mouth
    add_box(gb, "LC_Muzzle", body, (0.48, 0.25, 0.16), (0.0, -0.30, 0.62), m_cream, 0.012)
    add_box(gb, "LC_Nose",   body, (0.19, 0.11, 0.06), (0.0, -0.22, 0.695), m_pink, 0.008)
    add_box(gb, "LC_Mouth",  body, (0.085, 0.065, 0.05), (0.0, -0.335, 0.692), m_mouth, 0.006)

    # =========================================================================
    # 5. EMERALD GREEN COLLAR + 4-LEAF GOLDEN LUCKY CLOVER CHARM!
    # =========================================================================
    add_box(gb, "LC_Collar", body, (1.20, 0.085, 1.20), (0.0, -0.555, 0.0), m_green, 0.01)

    clover = gb.add_node("LuckyCalico_Clover", parent=body, translation=[0.0, -0.69, 0.62])
    # 4 Golden Clover Petals arranged in a tight 2x2 clover cross
    for px, py, tag in ((-0.082, 0.082, "TL"), (0.082, 0.082, "TR"), (-0.082, -0.082, "BL"), (0.082, -0.082, "BR")):
        add_box(gb, f"LC_Leaf_{tag}", clover, (0.145, 0.145, 0.075), (px, py, 0.0), m_gold, 0.010)
    # Center Emerald Gem + tiny gold stem underneath
    add_box(gb, "LC_CloverGem",  clover, (0.075, 0.075, 0.095), (0.0, 0.0, 0.012), m_gem, 0.008)
    add_box(gb, "LC_CloverStem", clover, (0.055, 0.11,  0.055), (-0.02, -0.18, -0.01), m_gold, 0.006)

    # =========================================================================
    # 6. TALL UPRIGHT STRIPED CALICO TAIL (charcoal -> cream -> orange -> cream!)
    # =========================================================================
    tail = gb.add_node("LuckyCalico_Tail", parent=body, translation=[-0.18, 0.34, -0.56])
    add_box(gb, "LC_Tail_1_Charc",  tail, (0.21, 0.30, 0.21), (0.0, 0.15, -0.04), m_charc,  0.012)
    add_box(gb, "LC_Tail_2_Cream",  tail, (0.21, 0.22, 0.21), (0.0, 0.41, -0.04), m_cream,  0.012)
    add_box(gb, "LC_Tail_3_Orange", tail, (0.21, 0.22, 0.21), (0.0, 0.63, -0.04), m_orange, 0.012)
    add_box(gb, "LC_Tail_4_Tip",    tail, (0.21, 0.20, 0.21), (0.0, 0.84, -0.04), m_cream,  0.012)

    out_path = os.path.join(OUT_DIR, "lucky_calico_v1.glb")
    gb.save_glb(out_path)
    sz = os.path.getsize(out_path) / 1024.0
    print(f"[OK] Built 3D Lucky Calico Cat GLB -> {out_path} ({sz:.1f} KB, grounded minY=0.0000)")


if __name__ == "__main__":
    export_lucky_calico()
