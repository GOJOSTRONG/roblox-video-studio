#!/usr/bin/env python3
"""
v6 "Storybook-Crafted" Stylized 3D Character GLB Builder for BlockSpin Buffet
=============================================================================
Builds 7 richly detailed, art-styled, zero-dependency 3D GLB characters directly
matching PurrfectHarvest_Promo/Assets/Individual_PNGs/ designs with:
  - Embedded 512x512 procedural woven stitched-fabric / gingham / damask PNG textures
  - Raised LEGO-style shoulder studs, brass jacket buttons, lapels, belts & gold buckles
  - Character-specific sculpted 3D gear (pirate hook & eyepatch, 3 belt potion vials,
    puffy chef toque, pearl necklace & flower boater hat, paw overalls, dishwashing penalty!)
  - Seamless molded scalp + sculpted hair locks (zero temple gaps!)
  - Exact ground-zero soles (minY == 0.0000)

Exports into projects/blockspin-buffet/assets/models/:
  1. captain_hooks_v6.glb
  2. alchemist_zara_v6.glb
  3. baker_tom_v6.glb
  4. madam_pearl_v6.glb
  5. bacon_bob_v6.glb
  6. briggs_critic_v6.glb   (includes toggleable Briggs_DishPenalty apron/gloves/sponge!)
  7. chef_cat_v1.glb        (3D voxel Chef Cat sculpted directly from Chef_Cat.png!)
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
    GLBBuilder,
    MeshData,
    make_beveled_box,
    make_cylinder,
    make_icosphere,
    make_molded_scalp_dome,
    make_torus,
    euler_xyz_to_quat,
    build_base_r6_v4,
    add_lock,
    validate_glb,
)

OUT_DIR = os.path.join(PROJ_DIR, "assets", "models")
os.makedirs(OUT_DIR, exist_ok=True)


def validate_custom_glb(path):
    with open(path, "rb") as f:
        magic, ver, _ = struct.unpack("<4sII", f.read(12))
        assert magic == b"glTF" and ver == 2, f"Bad GLB header: {path}"
        jlen, jtype = struct.unpack("<I4s", f.read(8))
        assert jtype == b"JSON"
        gltf = json.loads(f.read(jlen))
    assert len(gltf.get("meshes", [])) > 0, f"Zero meshes in {path}"
    print(f"  [PASS] Custom GLB {os.path.basename(path)} ({os.path.getsize(path)//1024} KB | nodes={len(gltf['nodes'])} | meshes={len(gltf['meshes'])})")


def hex255(h):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def png_bytes(im):
    buf = io.BytesIO()
    im.save(buf, format="PNG", optimize=True)
    return buf.getvalue()


def make_stitched_fabric_tex(base_rgb, stitch_rgb=(245, 240, 232), style="coat",
                             accent_rgb=None, trim_rgb=None, size=256):
    """Generates a handcrafted Storybook-Voxel woven fabric texture with dashed white stitching."""
    im = Image.new("RGB", (size, size), base_rgb)
    d = ImageDraw.Draw(im)
    br, bg, bb = base_rgb

    # Subtle woven diagonal twill grain + warm top-to-bottom soft AO gradient
    for y in range(0, size, 4):
        shade = 1.04 - 0.12 * (y / size)
        c = (
            max(0, min(255, int(br * shade))),
            max(0, min(255, int(bg * shade))),
            max(0, min(255, int(bb * shade))),
        )
        d.line([(0, y), (size, y)], fill=c, width=2)
    weave = (max(0, br - 14), max(0, bg - 14), max(0, bb - 14))
    for i in range(0, size, 8):
        d.line([(i, 0), (i, size)], fill=weave, width=1)

    if style == "gingham":
        ac = accent_rgb or (max(0, br - 28), max(0, bg - 26), max(0, bb - 24))
        mid = ((br + ac[0]) // 2, (bg + ac[1]) // 2, (bb + ac[2]) // 2)
        step = 32
        for y in range(0, size, step):
            for x in range(0, size, step):
                even_x, even_y = (x // step) % 2 == 0, (y // step) % 2 == 0
                if even_x and even_y:
                    d.rectangle((x, y, x + step - 1, y + step - 1), fill=ac)
                elif even_x or even_y:
                    d.rectangle((x, y, x + step - 1, y + step - 1), fill=mid)
    elif style == "damask":
        ac = accent_rgb or (min(255, br + 24), min(255, bg + 14), min(255, bb + 32))
        for y in range(16, size, 32):
            for x in range(16, size, 32):
                d.polygon([(x, y - 9), (x + 9, y), (x, y + 9), (x - 9, y)], outline=ac, width=2)
    elif style == "overalls":
        # Center denim bib + crisp white paw emblem!
        bib_c = (max(0, br - 18), max(0, bg - 16), max(0, bb - 10))
        d.rounded_rectangle((56, 72, 200, 212), radius=12, fill=bib_c, outline=stitch_rgb, width=3)
        # Cute paw print in center of pocket!
        d.ellipse((106, 134, 150, 174), fill=(246, 244, 240))
        for px, py in ((98, 122), (118, 110), (138, 110), (158, 122)):
            d.ellipse((px - 8, py - 10, px + 8, py + 10), fill=(246, 244, 240))
    elif style == "pants":
        # Knee patch + pocket stitch just like PurrfectHarvest NPCs!
        pc = (min(255, br + 16), min(255, bg + 16), min(255, bb + 16))
        d.rectangle((56, 140, 200, 204), fill=pc, outline=stitch_rgb, width=2)

    # Signature crisp dashed seam stitching along outer edges!
    for y in range(12, size - 12, 14):
        d.line([(12, y), (12, y + 7)], fill=stitch_rgb, width=3)
        d.line([(size - 12, y), (size - 12, y + 7)], fill=stitch_rgb, width=3)
    for x in range(12, size - 12, 14):
        d.line([(x, 12), (x + 7, 12)], fill=stitch_rgb, width=3)
        d.line([(x, size - 12), (x + 7, size - 12)], fill=stitch_rgb, width=3)

    if trim_rgb:
        d.rectangle((0, size - 22, size, size - 8), fill=trim_rgb)

    return png_bytes(im)


def add_fabric_mat(gb, name, base_rgb, stitch_rgb=(245, 240, 232), style="coat",
                   accent_rgb=None, trim_rgb=None, roughness=0.62):
    raw = make_stitched_fabric_tex(base_rgb, stitch_rgb, style, accent_rgb, trim_rgb)
    tid = gb.add_image_texture(f"{name}_Tex", raw)
    return gb.add_material(name, roughness=roughness, tex_idx=tid)


def box(gb, name, parent, size, pos, mat, bevel=0.02, quat=None):
    md = make_beveled_box(size[0], size[1], size[2], bevel=bevel, segs=2)
    mi = gb.add_mesh(name, md, mat)
    idx = gb.add_node(name, parent=parent, translation=list(pos), mesh_idx=mi)
    if quat is not None:
        gb.nodes[idx]["rotation"] = [float(v) for v in quat]
    return idx


def cyl(gb, name, parent, r_bot, r_top, h, pos, mat, segs=16, quat=None):
    md = make_cylinder(r_bot, r_top, h, segs=segs, bevel=0.015)
    mi = gb.add_mesh(name, md, mat)
    idx = gb.add_node(name, parent=parent, translation=list(pos), mesh_idx=mi)
    if quat is not None:
        gb.nodes[idx]["rotation"] = [float(v) for v in quat]
    return idx


def sph(gb, name, parent, r, pos, mat, scale=None):
    verts, faces = make_icosphere(2)
    md = MeshData(verts, verts, [(0.5, 0.5)] * len(verts), [i for t in faces for i in t])
    mi = gb.add_mesh(name, md, mat)
    sc = scale if scale else (r, r, r)
    return gb.add_node(name, parent=parent, translation=list(pos), scale=list(sc), mesh_idx=mi)


def add_crafted_basics(gb, name, bones, m_shirt, m_belt, m_gold, m_cuff, m_stud,
                       buttons=True, bow_mat=None, studs=True, satchel_mat=None, boot_buckle_mat=None):
    """Adds shared PurrfectHarvest storybook hardware: shirt placket, 6 brass buttons, belt+buckle, studs, cuffs."""
    torso = bones["torso"]
    # Center crisp shirt front inset
    box(gb, f"{name}_ShirtFront", torso, (0.72, 1.88, 0.08), (0.0, 1.02, 0.51), m_shirt, 0.015)
    # Angled coat lapels
    box(gb, f"{name}_LapelL", torso, (0.34, 0.92, 0.10), (-0.42, 1.54, 0.53), m_stud, 0.02, quat=euler_xyz_to_quat(0, 0, -0.26))
    box(gb, f"{name}_LapelR", torso, (0.34, 0.92, 0.10), ( 0.42, 1.54, 0.53), m_stud, 0.02, quat=euler_xyz_to_quat(0, 0,  0.26))

    if buttons:
        for row_y in (1.28, 0.94, 0.60):
            for sx in (-0.48, 0.48):
                sph(gb, f"{name}_Btn_{sx}_{row_y}", torso, 0.075, (sx, row_y, 0.555), m_gold)

    # Chunky waist belt + gleaming 3D gold buckle!
    box(gb, f"{name}_Belt", torso, (2.10, 0.24, 1.14), (0.0, 0.16, 0.0), m_belt, 0.025)
    box(gb, f"{name}_Buckle", torso, (0.42, 0.32, 0.10), (0.0, 0.16, 0.56), m_gold, 0.02)
    box(gb, f"{name}_BuckleIn", torso, (0.20, 0.14, 0.12), (0.0, 0.16, 0.57), m_belt, 0.01)

    if bow_mat is not None:
        box(gb, f"{name}_BowL", torso, (0.28, 0.22, 0.10), (-0.18, 1.76, 0.57), bow_mat, 0.025, quat=euler_xyz_to_quat(0, 0,  0.22))
        box(gb, f"{name}_BowR", torso, (0.28, 0.22, 0.10), ( 0.18, 1.76, 0.57), bow_mat, 0.025, quat=euler_xyz_to_quat(0, 0, -0.22))
        box(gb, f"{name}_BowC", torso, (0.14, 0.14, 0.13), ( 0.00, 1.76, 0.58), bow_mat, 0.02)

    # Raised LEGO-style shoulder studs + cuff bands & gold cuff studs on both arms!
    for side_k in ("arm_l", "arm_r"):
        arm = bones[side_k]
        if studs:
            for dx in (-0.22, 0.22):
                for dz in (-0.22, 0.22):
                    cyl(gb, f"{name}_Stud_{side_k}_{dx}_{dz}", arm, 0.13, 0.13, 0.07, (dx, 0.30, dz), m_stud, segs=12)
        box(gb, f"{name}_Cuff_{side_k}", arm, (0.99, 0.16, 0.99), (0.0, -1.12, 0.0), m_cuff, 0.02)
        sph(gb, f"{name}_CuffBtn_{side_k}", arm, 0.06, (0.0, -1.12, 0.51), m_gold)

    # Optional diagonal crossbody leather satchel bag!
    if satchel_mat is not None:
        box(gb, f"{name}_StrapF", torso, (0.16, 2.35, 0.08), (0.02, 1.02, 0.56), satchel_mat, 0.015, quat=euler_xyz_to_quat(0, 0, 0.68))
        box(gb, f"{name}_StrapB", torso, (0.16, 2.35, 0.08), (0.02, 1.02, -0.56), satchel_mat, 0.015, quat=euler_xyz_to_quat(0, 0, -0.68))
        box(gb, f"{name}_Satchel", torso, (0.64, 0.54, 0.32), (0.86, 0.14, 0.44), satchel_mat, 0.03)
        box(gb, f"{name}_SatchelFlap", torso, (0.66, 0.24, 0.35), (0.86, 0.30, 0.46), satchel_mat, 0.025)
        sph(gb, f"{name}_SatchelBtn", torso, 0.065, (0.86, 0.20, 0.64), m_gold)

    # Gold boot buckles on both legs!
    if boot_buckle_mat is not None:
        for side_k in ("leg_l", "leg_r"):
            box(gb, f"{name}_BootBkl_{side_k}", bones[side_k], (0.22, 0.12, 0.08), (-0.24 if side_k == "leg_l" else 0.24, -1.58, 0.68), boot_buckle_mat, 0.015)


def add_sculpted_hair_base(gb, name, head, m_hair, bang_style="spiky"):
    """Molded temple-wrapped scalp + LUSH full anime-Roblox front bangs (r=1.45..1.62, zero thin strands!)."""
    hair = gb.add_node(f"{name}_Hair", parent=head)
    scalp_geo = gb.add_mesh(f"{name}_ScalpGeo", make_molded_scalp_dome(rx=0.81, ry=0.62, rz=0.79, face_clamp_z=0.14, face_clamp_y=0.28, temple_wrap=0.44), m_hair)
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=scalp_geo, translation=(0.0, 0.96, -0.07))

    if bang_style == "spiky":
        bangs = [
            ("Bang_L3", [(-0.42, 1.38, 0.16, 1.48), (-0.64, 1.18, 0.50, 1.36), (-0.70, 0.88, 0.65, 0.90), (-0.64, 0.66, 0.67, 0.14)],  0.20),
            ("Bang_L2", [(-0.26, 1.44, 0.16, 1.56), (-0.42, 1.26, 0.58, 1.44), (-0.46, 1.00, 0.72, 0.92), (-0.36, 0.84, 0.72, 0.14)],  0.10),
            ("Bang_C",  [( 0.00, 1.46, 0.15, 1.62), ( 0.00, 1.32, 0.62, 1.46), (-0.06, 1.08, 0.74, 0.90), ( 0.02, 0.92, 0.74, 0.14)],  0.00),
            ("Bang_R2", [( 0.26, 1.44, 0.16, 1.56), ( 0.44, 1.24, 0.58, 1.42), ( 0.48, 0.98, 0.72, 0.90), ( 0.40, 0.82, 0.72, 0.14)], -0.10),
            ("Bang_R3", [( 0.42, 1.38, 0.16, 1.48), ( 0.64, 1.16, 0.50, 1.36), ( 0.70, 0.86, 0.64, 0.90), ( 0.64, 0.64, 0.66, 0.14)], -0.20),
        ]
        for lname, pts, tw in bangs:
            add_lock(gb, f"{name}_{lname}", pts, m_hair, hair, twist_rad=tw, width_scale=1.16)
    elif bang_style == "long_purple":
        bangs = [
            ("Bang_L2", [(-0.34, 1.42, 0.16, 1.56), (-0.50, 1.24, 0.58, 1.44), (-0.52, 0.96, 0.72, 0.92), (-0.42, 0.82, 0.72, 0.14)],  0.14),
            ("Bang_L1", [(-0.10, 1.46, 0.15, 1.60), (-0.16, 1.30, 0.62, 1.46), (-0.20, 1.04, 0.74, 0.90), (-0.12, 0.90, 0.74, 0.14)],  0.04),
            ("Bang_R1", [( 0.14, 1.46, 0.15, 1.60), ( 0.22, 1.28, 0.62, 1.46), ( 0.26, 1.02, 0.74, 0.90), ( 0.18, 0.88, 0.74, 0.14)], -0.06),
            ("Bang_R2", [( 0.36, 1.42, 0.16, 1.56), ( 0.52, 1.22, 0.58, 1.42), ( 0.54, 0.94, 0.72, 0.90), ( 0.44, 0.80, 0.72, 0.14)], -0.16),
        ]
        for lname, pts, tw in bangs:
            add_lock(gb, f"{name}_{lname}", pts, m_hair, hair, twist_rad=tw, width_scale=1.18)
        for sx in (-1.0, 1.0):
            for idx_z, dz in enumerate((-0.08, 0.20)):
                add_lock(gb, f"{name}_Side_{sx}_{idx_z}", [
                    (sx * 0.66, 1.20, dz, 1.46),
                    (sx * 0.82, 0.62, dz + 0.08, 1.34),
                    (sx * 0.88, 0.10, dz + 0.10, 0.96),
                    (sx * 0.84, -0.22, dz + 0.08, 0.16),
                ], m_hair, hair, twist_rad=sx * 0.18, width_scale=1.20)
    else:
        bangs = [
            ("Bang_L2", [(-0.38, 1.40, 0.16, 1.54), (-0.58, 1.22, 0.56, 1.42), (-0.64, 0.92, 0.68, 0.92), (-0.56, 0.72, 0.68, 0.14)],  0.18),
            ("Bang_L1", [(-0.14, 1.44, 0.16, 1.58), (-0.22, 1.28, 0.60, 1.44), (-0.24, 1.02, 0.73, 0.90), (-0.16, 0.88, 0.73, 0.14)],  0.06),
            ("Bang_R1", [( 0.14, 1.44, 0.16, 1.58), ( 0.22, 1.28, 0.60, 1.44), ( 0.24, 1.02, 0.73, 0.90), ( 0.16, 0.88, 0.73, 0.14)], -0.06),
            ("Bang_R2", [( 0.38, 1.40, 0.16, 1.54), ( 0.58, 1.22, 0.56, 1.42), ( 0.64, 0.92, 0.68, 0.92), ( 0.56, 0.72, 0.68, 0.14)], -0.18),
        ]
        for lname, pts, tw in bangs:
            add_lock(gb, f"{name}_{lname}", pts, m_hair, hair, twist_rad=tw, width_scale=1.18)

    for i in range(7):
        ang = -1.15 + (i / 6.0) * 2.30
        bx, bz = math.sin(ang) * 0.72, -math.cos(ang) * 0.72
        add_lock(gb, f"{name}_Back_{i}", [
            (bx * 0.78, 1.20, bz * 0.78, 1.48),
            (bx * 1.02, 0.72, bz * 1.02, 1.38),
            (bx * 1.06, 0.20, bz * 1.06, 0.96),
            (bx * 1.00, -0.06, bz * 1.00, 0.18),
        ], m_hair, hair, width_scale=1.22)
    return hair


# =============================================================================
# 1. CAPTAIN HOOKS v6 (Tricorn Hat + Eyepatch + Beard + Gold Epaulettes + METAL HOOK HAND!)
# =============================================================================
def export_captain_hooks_v6():
    gb = GLBBuilder("CaptainHooks_v6")
    name = "CaptainHooks_v6"
    m_navy   = add_fabric_mat(gb, "CH_Coat", hex255("#1f3b6e"), (140, 175, 225), "coat", trim_rgb=hex255("#f0c43c"))
    m_pants  = add_fabric_mat(gb, "CH_Pants", hex255("#1b2944"), (120, 145, 190), "pants")
    m_shirt  = gb.add_material("CH_Shirt", hex255("#eef0f5"), roughness=0.65)
    m_red    = gb.add_material("CH_Red", hex255("#d93644"), roughness=0.52)
    m_gold   = gb.add_material("CH_Gold", hex255("#f2c842"), roughness=0.28, metallic=0.65)
    m_brown  = gb.add_material("CH_Leather", hex255("#5e361e"), roughness=0.68)
    m_sole   = gb.add_material("CH_Sole", hex255("#2b180e"), roughness=0.80)
    m_hair   = gb.add_material("CH_Hair", hex255("#2a1e18"), roughness=0.64)
    m_silver = gb.add_material("CH_HookMetal", hex255("#d4e2f0"), roughness=0.20, metallic=0.88)
    m_white  = gb.add_material("CH_White", hex255("#ffffff"), roughness=0.50)

    bones = build_base_r6_v4(gb, name, hex255("#e8bc94"), "", m_navy, m_navy, m_pants, m_brown, m_sole, tall=1.02)
    add_crafted_basics(gb, name, bones, m_shirt, m_red, m_gold, m_gold, m_navy, buttons=True, bow_mat=m_red, studs=False, boot_buckle_mat=m_gold)

    # Gold-fringed naval shoulder epaulettes!
    for sk in ("arm_l", "arm_r"):
        box(gb, f"CH_EpBase_{sk}", bones[sk], (1.06, 0.16, 1.06), (0.0, 0.34, 0.0), m_gold, 0.02)
        for fi in (-0.34, -0.17, 0.0, 0.17, 0.34):
            box(gb, f"CH_Fringe_{sk}_{fi}", bones[sk], (0.10, 0.24, 0.12), (fi, 0.16, 0.52), m_gold, 0.015)

    # Signature 3D Silver Pirate Hook mounted on Arm_R (covers palm with brown leather cuff + curved metal hook!)
    arm_r = bones["arm_r"]
    box(gb, "CH_HookCuff", arm_r, (0.94, 0.56, 0.94), (0.0, -1.43, 0.0), m_brown, 0.04)
    cyl(gb, "CH_HookStem", arm_r, 0.10, 0.09, 0.36, (0.0, -1.82, 0.02), m_silver, 14)
    hook_t = gb.add_mesh("CH_HookCurveGeo", make_torus(0.28, 0.085, 22, 12), m_silver)
    gb.add_node("CH_HookCurve", parent=arm_r, mesh_idx=hook_t, translation=(0.12, -2.08, 0.02))

    # Hair + Blocky Pirate Beard + 3D Eyepatch + Navy Tricorn Hat w/ White Paw Crest!
    head = bones["head"]
    add_sculpted_hair_base(gb, name, head, m_hair, "spiky")
    # Blocky chin beard wrapping jaw cleanly
    box(gb, "CH_BeardB", head, (1.10, 0.24, 0.24), (0.0, 0.06, 0.62), m_hair, 0.025)
    box(gb, "CH_BeardL", head, (0.28, 0.38, 0.26), (-0.54, 0.20, 0.56), m_hair, 0.025)
    box(gb, "CH_BeardR", head, (0.28, 0.38, 0.26), ( 0.54, 0.20, 0.56), m_hair, 0.025)
    # 3D Eyepatch over left eye!
    box(gb, "CH_EyePatch", head, (0.44, 0.34, 0.08), (-0.28, 0.72, 0.67), m_hair, 0.025)
    box(gb, "CH_PatchStrap", head, (1.46, 0.08, 0.08), (0.0, 0.84, 0.64), m_hair, 0.01, quat=euler_xyz_to_quat(0, 0, 0.28))

    # Tricorn Pirate Hat
    hat = gb.add_node("CH_TricornHat", parent=head, translation=(0.0, 1.38, 0.0))
    box(gb, "CH_HatCrown", hat, (1.36, 0.44, 1.32), (0.0, 0.20, -0.02), m_navy, 0.04)
    box(gb, "CH_HatBrimF", hat, (1.92, 0.56, 0.24), (0.0, 0.22, 0.64), m_navy, 0.03)
    box(gb, "CH_HatGoldTrim", hat, (1.96, 0.10, 0.28), (0.0, 0.50, 0.64), m_gold, 0.02)
    box(gb, "CH_HatBrimL", hat, (0.26, 0.48, 1.56), (-0.86, 0.18, -0.04), m_navy, 0.03)
    box(gb, "CH_HatBrimR", hat, (0.26, 0.48, 1.56), ( 0.86, 0.18, -0.04), m_navy, 0.03)
    # Cute white paw badge on tricorn front!
    sph(gb, "CH_PawPad", hat, 0.13, (0.0, 0.18, 0.78), m_white, (0.14, 0.11, 0.06))
    for px, py in ((-0.15, 0.30), (-0.05, 0.35), (0.05, 0.35), (0.15, 0.30)):
        sph(gb, f"CH_PawToe_{px}", hat, 0.055, (px, py, 0.78), m_white)

    out = os.path.join(OUT_DIR, "captain_hooks_v6.glb")
    gb.save_glb(out); validate_glb(out)


# =============================================================================
# 2. ALCHEMIST ZARA v6 (Bent Star Witch Hat + Purple Curtains + 3 Glowing Belt Potions!)
# =============================================================================
def export_alchemist_zara_v6():
    gb = GLBBuilder("AlchemistZara_v6")
    name = "AlchemistZara_v6"
    m_coat   = add_fabric_mat(gb, "AZ_Coat", hex255("#52268a"), (180, 145, 240), "coat", trim_rgb=hex255("#3ef2e0"))
    m_pants  = add_fabric_mat(gb, "AZ_Pants", hex255("#3a1b66"), (150, 120, 210), "pants")
    m_shirt  = gb.add_material("AZ_Shirt", hex255("#7038b8"), roughness=0.58)
    m_cyan   = gb.add_material("AZ_Cyan", hex255("#3ef2e0"), roughness=0.25, emissive255=(24, 145, 138))
    m_gold   = gb.add_material("AZ_Gold", hex255("#f5cc48"), roughness=0.26, metallic=0.62)
    m_belt   = gb.add_material("AZ_Belt", hex255("#7a4622"), roughness=0.68)
    m_boot   = gb.add_material("AZ_Boot", hex255("#2e1848"), roughness=0.60)
    m_sole   = gb.add_material("AZ_Sole", hex255("#1a0e2c"), roughness=0.80)
    m_hair   = gb.add_material("AZ_Hair", hex255("#6c2ec4"), roughness=0.50)
    m_hat    = gb.add_material("AZ_Hat", hex255("#4a2082"), roughness=0.55)
    m_band   = gb.add_material("AZ_HatBand", hex255("#9d66f0"), roughness=0.48)
    m_p1     = gb.add_material("AZ_PotMint", hex255("#30f5b8"), roughness=0.18, emissive255=(22, 140, 100))
    m_p2     = gb.add_material("AZ_PotRose", hex255("#ff7ab8"), roughness=0.18, emissive255=(145, 42, 90))
    m_p3     = gb.add_material("AZ_PotSky",  hex255("#52c8ff"), roughness=0.18, emissive255=(32, 95, 145))

    bones = build_base_r6_v4(gb, name, hex255("#fce0d2"), "", m_coat, m_coat, m_pants, m_boot, m_sole, tall=0.98)
    add_crafted_basics(gb, name, bones, m_shirt, m_belt, m_gold, m_cyan, m_coat, buttons=True, studs=True, boot_buckle_mat=m_gold)

    # Golden Cyan-Diamond Chest Brooch!
    torso = bones["torso"]
    box(gb, "AZ_BroochRim", torso, (0.36, 0.36, 0.10), (0.0, 1.56, 0.56), m_gold, 0.02, quat=euler_xyz_to_quat(0, 0, math.pi / 4))
    box(gb, "AZ_BroochGem", torso, (0.24, 0.24, 0.13), (0.0, 1.56, 0.58), m_cyan, 0.02, quat=euler_xyz_to_quat(0, 0, math.pi / 4))

    # 3 Glowing Glass Potion Vials hanging right on Zara's belt!
    for px, pmat, tag in ((0.46, m_p1, "Mint"), (0.72, m_p2, "Rose"), (0.98, m_p3, "Sky")):
        sph(gb, f"AZ_Potion_{tag}", torso, 0.12, (px, 0.18, 0.62), pmat, (0.11, 0.14, 0.11))
        cyl(gb, f"AZ_Cork_{tag}", torso, 0.055, 0.065, 0.09, (px, 0.34, 0.62), m_belt, 10)

    # Flowing Purple Hair + Bent-Tip Wizard Hat w/ Cyan Gem & Gold Stars!
    head = bones["head"]
    add_sculpted_hair_base(gb, name, head, m_hair, "long_purple")
    hat = gb.add_node("AZ_WitchHat", parent=head, translation=(0.0, 1.32, -0.02))
    cyl(gb, "AZ_HatBrim", hat, 1.32, 1.30, 0.12, (0.0, 0.04, 0.0), m_hat, 24)
    cyl(gb, "AZ_HatBand", hat, 0.88, 0.82, 0.16, (0.0, 0.18, 0.0), m_band, 20)
    cyl(gb, "AZ_HatCone", hat, 0.80, 0.26, 0.88, (0.0, 0.66, -0.02), m_hat, 18)
    cyl(gb, "AZ_HatTip",  hat, 0.26, 0.06, 0.48, (0.16, 1.18, -0.06), m_hat, 14, quat=euler_xyz_to_quat(0.15, 0.0, -0.62))
    box(gb, "AZ_HatGemRim", hat, (0.28, 0.28, 0.10), (0.0, 0.22, 0.86), m_gold, 0.02, quat=euler_xyz_to_quat(0, 0, math.pi / 4))
    box(gb, "AZ_HatGem",    hat, (0.18, 0.18, 0.13), (0.0, 0.22, 0.88), m_cyan, 0.02, quat=euler_xyz_to_quat(0, 0, math.pi / 4))
    sph(gb, "AZ_Star1", hat, 0.10, (0.42, 1.24, 0.08), m_gold)
    sph(gb, "AZ_Star2", hat, 0.08, (0.22, 0.62, 0.52), m_gold)

    out = os.path.join(OUT_DIR, "alchemist_zara_v6.glb")
    gb.save_glb(out); validate_glb(out)


# =============================================================================
# 3. BAKER TOM v6 (Puffy Chef Toque w/ Paw + White Stitched Chef Coat + Red Bow Tie!)
# =============================================================================
def export_baker_tom_v6():
    gb = GLBBuilder("BakerTom_v6")
    name = "BakerTom_v6"
    m_coat   = add_fabric_mat(gb, "BT_Coat", hex255("#faf6ee"), (206, 198, 186), "coat", trim_rgb=hex255("#e04646"))
    m_pants  = add_fabric_mat(gb, "BT_Pants", hex255("#4a5260"), (150, 160, 175), "pants")
    m_shirt  = gb.add_material("BT_Shirt", hex255("#ffffff"), roughness=0.58)
    m_red    = gb.add_material("BT_Red", hex255("#e23e46"), roughness=0.48)
    m_gold   = gb.add_material("BT_Gold", hex255("#f2c842"), roughness=0.28, metallic=0.65)
    m_boot   = gb.add_material("BT_Boot", hex255("#5c3a24"), roughness=0.66)
    m_sole   = gb.add_material("BT_Sole", hex255("#2e1c10"), roughness=0.80)
    m_hair   = gb.add_material("BT_Hair", hex255("#6c4424"), roughness=0.60)
    m_toque  = gb.add_material("BT_Toque", hex255("#ffffff"), roughness=0.52)

    bones = build_base_r6_v4(gb, name, hex255("#f5d2b2"), "", m_coat, m_coat, m_pants, m_boot, m_sole, tall=1.03)
    add_crafted_basics(gb, name, bones, m_shirt, m_red, m_gold, m_red, m_coat, buttons=True, bow_mat=m_red, studs=True, boot_buckle_mat=m_gold)

    head = bones["head"]
    add_sculpted_hair_base(gb, name, head, m_hair, "spiky")

    # Puffy Sculpted Multi-Lobe White Chef Toque w/ Red Band & Paw Emblem!
    toque = gb.add_node("BT_ChefToque", parent=head, translation=(0.0, 1.30, 0.0))
    cyl(gb, "BT_ToqueBandR", toque, 0.78, 0.78, 0.12, (0.0, 0.08, 0.0), m_red, 22)
    cyl(gb, "BT_ToqueBase",  toque, 0.78, 0.84, 0.42, (0.0, 0.34, 0.0), m_toque, 22)
    for px, pz, rx in ((-0.46, 0.22, 0.44), (0.46, 0.22, 0.44), (0.0, 0.34, 0.48), (-0.42, -0.26, 0.42), (0.42, -0.26, 0.42), (0.0, -0.28, 0.46), (0.0, 0.0, 0.56)):
        sph(gb, f"BT_Puff_{px}_{pz}", toque, rx, (px, 0.68, pz), m_toque, (rx, rx * 0.85, rx))
    # Cute red paw emblem on front of chef hat!
    sph(gb, "BT_PawC", toque, 0.10, (0.0, 0.28, 0.80), m_red, (0.11, 0.09, 0.05))
    for px, py in ((-0.12, 0.38), (0.0, 0.42), (0.12, 0.38)):
        sph(gb, f"BT_PawT_{px}", toque, 0.045, (px, py, 0.80), m_red)

    out = os.path.join(OUT_DIR, "baker_tom_v6.glb")
    gb.save_glb(out); validate_glb(out)


# =============================================================================
# 4. MADAM PEARL v6 (Teal Flower Boater Hat + 3D Pearl Necklace + Ruby Pendant + Satchel!)
# =============================================================================
def export_madam_pearl_v6():
    gb = GLBBuilder("MadamPearl_v6")
    name = "MadamPearl_v6"
    m_teal   = add_fabric_mat(gb, "MP_Coat", hex255("#1f889e"), (160, 232, 242), "coat", trim_rgb=hex255("#e84e7c"))
    m_pants  = add_fabric_mat(gb, "MP_Pants", hex255("#5e243e"), (180, 120, 150), "pants")
    m_shirt  = gb.add_material("MP_Shirt", hex255("#eef4f6"), roughness=0.58)
    m_pink   = gb.add_material("MP_Pink", hex255("#ec5c88"), roughness=0.46)
    m_gold   = gb.add_material("MP_Gold", hex255("#f2c842"), roughness=0.26, metallic=0.65)
    m_pearl  = gb.add_material("MP_Pearl", hex255("#fdfaf5"), roughness=0.18, metallic=0.12)
    m_ruby   = gb.add_material("MP_Ruby", hex255("#e82c58"), roughness=0.18, emissive255=(90, 12, 32))
    m_belt   = gb.add_material("MP_Belt", hex255("#784824"), roughness=0.66)
    m_boot   = gb.add_material("MP_Boot", hex255("#4a261c"), roughness=0.64)
    m_sole   = gb.add_material("MP_Sole", hex255("#26120c"), roughness=0.80)
    m_hair   = gb.add_material("MP_Hair", hex255("#5c3620"), roughness=0.58)

    bones = build_base_r6_v4(gb, name, hex255("#f7d8c6"), "", m_teal, m_teal, m_pants, m_boot, m_sole, tall=0.98)
    add_crafted_basics(gb, name, bones, m_shirt, m_belt, m_gold, m_pink, m_teal, buttons=True, studs=True, satchel_mat=m_belt, boot_buckle_mat=m_gold)

    # 3D Beaded Pearl Necklace + Golden Ruby Pendant!
    torso = bones["torso"]
    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        px = u * 0.56
        py = 1.62 + (u * u) * 0.28
        sph(gb, f"MP_Pearl_{i}", torso, 0.068, (px, py, 0.565), m_pearl)
    box(gb, "MP_RubyRim", torso, (0.28, 0.28, 0.10), (0.0, 1.48, 0.57), m_gold, 0.02, quat=euler_xyz_to_quat(0, 0, math.pi / 4))
    box(gb, "MP_RubyGem", torso, (0.18, 0.18, 0.12), (0.0, 1.48, 0.59), m_ruby, 0.02, quat=euler_xyz_to_quat(0, 0, math.pi / 4))

    # Chestnut Hair + Pearl Earrings + Teal Boater Hat w/ Pink Ribbon & 3D Flower!
    head = bones["head"]
    add_sculpted_hair_base(gb, name, head, m_hair, "neat")
    sph(gb, "MP_EarL", head, 0.10, (-0.72, 0.38, 0.12), m_pearl)
    sph(gb, "MP_EarR", head, 0.10, ( 0.72, 0.38, 0.12), m_pearl)
    hat = gb.add_node("MP_BoaterHat", parent=head, translation=(0.0, 1.32, 0.0))
    cyl(gb, "MP_HatBrim", hat, 1.24, 1.24, 0.12, (0.0, 0.04, 0.0), m_teal, 24)
    cyl(gb, "MP_HatRib",  hat, 0.84, 0.84, 0.16, (0.0, 0.18, 0.0), m_pink, 24)
    cyl(gb, "MP_HatTop",  hat, 0.82, 0.80, 0.26, (0.0, 0.32, 0.0), m_teal, 24)
    # 5-petal 3D sculpted pink flower on right brim!
    flw = gb.add_node("MP_Flower", parent=hat, translation=(0.68, 0.26, 0.54))
    sph(gb, "MP_FlwC", flw, 0.11, (0.0, 0.0, 0.04), m_gold)
    for k in range(5):
        a = (k / 5.0) * math.pi * 2.0
        sph(gb, f"MP_FlwP_{k}", flw, 0.10, (math.cos(a) * 0.15, math.sin(a) * 0.15, 0.0), m_pink)

    out = os.path.join(OUT_DIR, "madam_pearl_v6.glb")
    gb.save_glb(out); validate_glb(out)


# =============================================================================
# 5. BACON BOB v6 (Golden Straw Hat + Gingham Plaid Sleeves + Blue Paw Overalls + Red Bow!)
# =============================================================================
def export_bacon_bob_v6():
    gb = GLBBuilder("BaconBob_v6")
    name = "BaconBob_v6"
    m_overalls = add_fabric_mat(gb, "BB_Overalls", hex255("#3c6496"), (170, 200, 238), "overalls")
    m_gingham  = add_fabric_mat(gb, "BB_Gingham", hex255("#dc4a3a"), (255, 240, 224), "gingham", accent_rgb=hex255("#fae8ce"), trim_rgb=hex255("#df822c"))
    m_pants    = add_fabric_mat(gb, "BB_Pants", hex255("#3a485c"), (145, 160, 185), "pants")
    m_shirt    = gb.add_material("BB_Shirt", hex255("#f6f0e4"), roughness=0.62)
    m_red      = gb.add_material("BB_Red", hex255("#e23e46"), roughness=0.48)
    m_gold     = gb.add_material("BB_Gold", hex255("#f2c842"), roughness=0.28, metallic=0.62)
    m_belt     = gb.add_material("BB_Belt", hex255("#7a4a24"), roughness=0.68)
    m_boot     = gb.add_material("BB_Boot", hex255("#643c20"), roughness=0.68)
    m_sole     = gb.add_material("BB_Sole", hex255("#301b0e"), roughness=0.80)
    m_hair     = gb.add_material("BB_Hair", hex255("#6a4220"), roughness=0.60)
    m_straw    = gb.add_material("BB_Straw", hex255("#f0b444"), roughness=0.64)
    m_straw_dk = gb.add_material("BB_StrawBand", hex255("#cc7422"), roughness=0.62)

    bones = build_base_r6_v4(gb, name, hex255("#f6d4b8"), "", m_overalls, m_gingham, m_pants, m_boot, m_sole, tall=0.99)
    add_crafted_basics(gb, name, bones, m_shirt, m_belt, m_gold, m_straw_dk, m_gingham, buttons=False, bow_mat=m_red, studs=True, boot_buckle_mat=m_gold)
    # Blue overall shoulder straps + brass overall buttons!
    torso = bones["torso"]
    for sx in (-0.58, 0.58):
        box(gb, f"BB_Strap_{sx}", torso, (0.24, 1.98, 1.09), (sx, 1.02, 0.0), m_overalls, 0.02)
        sph(gb, f"BB_OBtn_{sx}", torso, 0.085, (sx, 1.38, 0.56), m_gold)

    head = bones["head"]
    add_sculpted_hair_base(gb, name, head, m_hair, "spiky")
    hat = gb.add_node("BB_StrawHat", parent=head, translation=(0.0, 1.32, 0.0))
    cyl(gb, "BB_HatBrim", hat, 1.28, 1.24, 0.12, (0.0, 0.04, 0.0), m_straw, 24)
    cyl(gb, "BB_HatBand", hat, 0.84, 0.84, 0.16, (0.0, 0.18, 0.0), m_straw_dk, 24)
    cyl(gb, "BB_HatTop",  hat, 0.82, 0.78, 0.24, (0.0, 0.34, 0.0), m_straw, 24)
    sph(gb, "BB_HatPin",  hat, 0.08, (-0.42, 0.18, 0.78), m_gold)

    out = os.path.join(OUT_DIR, "bacon_bob_v6.glb")
    gb.save_glb(out); validate_glb(out)


# =============================================================================
# 6. FOOD CRITIC BRIGGS v6 (Stitched Plum Velvet Damask + TOGGLEABLE DISHWASHING PENALTY!)
# =============================================================================
def export_briggs_critic_v6():
    gb = GLBBuilder("BriggsCritic_v6")
    name = "BriggsCritic_v6"
    m_coat   = add_fabric_mat(gb, "BC_Velvet", hex255("#58228e"), (238, 198, 92), "damask", accent_rgb=hex255("#7836b8"), trim_rgb=hex255("#f0c844"))
    m_pants  = add_fabric_mat(gb, "BC_Pants", hex255("#221b30"), (140, 120, 180), "pants")
    m_shirt  = gb.add_material("BC_Shirt", hex255("#fff7e2"), roughness=0.52)
    m_gold   = gb.add_material("BC_Gold", hex255("#f5cc48"), roughness=0.24, metallic=0.72)
    m_belt   = gb.add_material("BC_Belt", hex255("#2e1248"), roughness=0.52)
    m_boot   = gb.add_material("BC_Boot", hex255("#1e1628"), roughness=0.45)
    m_sole   = gb.add_material("BC_Sole", hex255("#e5be40"), roughness=0.35, metallic=0.50)
    m_hair   = gb.add_material("BC_Hair", hex255("#1b1628"), roughness=0.42)
    # Dishwashing penalty materials (toggled ON in the hilarious finale!)
    m_apron  = gb.add_material("BC_DishApron", hex255("#62c8f5"), roughness=0.38)
    m_glove  = gb.add_material("BC_RubberGlove", hex255("#ffe042"), roughness=0.32)
    m_sponge = gb.add_material("BC_Sponge", hex255("#ffdf38"), roughness=0.85)
    m_scrub  = gb.add_material("BC_ScrubGrn", hex255("#2ca848"), roughness=0.90)
    m_foam   = gb.add_material("BC_SoapFoam", hex255("#ffffff"), roughness=0.28)

    bones = build_base_r6_v4(gb, name, hex255("#efc7a4"), "", m_coat, m_coat, m_pants, m_boot, m_sole, tall=1.04)
    add_crafted_basics(gb, name, bones, m_shirt, m_belt, m_gold, m_gold, m_coat, buttons=True, bow_mat=m_gold, studs=True, boot_buckle_mat=m_gold)

    # Toggleable Dishwashing Penalty Outfit (`Briggs_DishPenalty` — hidden until Gary wins!)
    torso = bones["torso"]
    apron = gb.add_node("Briggs_DishPenalty_Apron", parent=torso)
    box(gb, "BC_ApronBib", apron, (1.42, 1.72, 0.10), (0.0, 0.90, 0.59), m_apron, 0.03)
    box(gb, "BC_ApronSkirt", apron, (1.88, 1.12, 0.10), (0.0, -0.25, 0.57), m_apron, 0.03)
    box(gb, "BC_ApronTieL", apron, (0.12, 0.92, 0.08), (-0.42, 1.62, 0.58), m_apron, 0.015)
    box(gb, "BC_ApronTieR", apron, (0.12, 0.92, 0.08), ( 0.42, 1.62, 0.58), m_apron, 0.015)
    for sk in ("arm_l", "arm_r"):
        glv = gb.add_node(f"Briggs_DishPenalty_Glove_{sk}", parent=bones[sk])
        box(gb, f"BC_GlovePalm_{sk}", glv, (0.94, 0.62, 0.94), (0.0, -1.43, 0.0), m_glove, 0.05)
        box(gb, f"BC_GloveCuff_{sk}", glv, (1.02, 0.28, 1.02), (0.0, -1.04, 0.0), m_glove, 0.03)
        if sk == "arm_r":
            # Bright yellow + green soapy sponge gripped in Briggs' right rubber glove!
            box(gb, "BC_SpongeYel", glv, (0.58, 0.28, 0.38), (0.0, -1.52, 0.52), m_sponge, 0.03)
            box(gb, "BC_SpongeGrn", glv, (0.60, 0.10, 0.40), (0.0, -1.36, 0.52), m_scrub, 0.02)
            for bx, by in ((-0.20, -1.26), (0.08, -1.24), (0.24, -1.32)):
                sph(gb, f"BC_Bubble_{bx}", glv, 0.11, (bx, by, 0.56), m_foam)

    head = bones["head"]
    hair = add_sculpted_hair_base(gb, name, head, m_hair, "spiky")
    # Lush swept rival-critic pompadour crown waves (zero thin antennas!)
    add_lock(gb, "BC_CrownC", [(0.02, 1.44, 0.06, 1.58), (0.04, 1.64, 0.22, 1.34), (0.08, 1.68, -0.08, 0.84), (0.10, 1.56, -0.38, 0.16)], m_hair, hair, width_scale=1.18)
    add_lock(gb, "BC_CrownL", [(-0.22, 1.42, 0.06, 1.52), (-0.44, 1.54, 0.12, 1.28), (-0.60, 1.46, -0.10, 0.76), (-0.68, 1.30, -0.28, 0.14)], m_hair, hair, width_scale=1.16)
    add_lock(gb, "BC_CrownR", [( 0.22, 1.42, 0.06, 1.52), ( 0.44, 1.54, 0.12, 1.28), ( 0.60, 1.46, -0.10, 0.76), ( 0.68, 1.30, -0.28, 0.14)], m_hair, hair, width_scale=1.16)

    out = os.path.join(OUT_DIR, "briggs_critic_v6.glb")
    gb.save_glb(out); validate_glb(out)


# =============================================================================
# 7. CHEF CAT 3D v1 (Faithfully Sculpted Voxel Cat from Chef_Cat.png!)
# =============================================================================
def export_chef_cat_v1():
    gb = GLBBuilder("ChefCat_v1")
    m_grey    = gb.add_material("CC_Grey",     hex255("#7e8490"), roughness=0.60)
    m_dark    = gb.add_material("CC_StripeDk", hex255("#565c68"), roughness=0.64)
    m_cream   = gb.add_material("CC_Cream",    hex255("#faf6ee"), roughness=0.58)
    m_white   = gb.add_material("CC_White",    hex255("#ffffff"), roughness=0.35, emissive255=(35, 35, 35))
    m_pink    = gb.add_material("CC_Pink",     hex255("#f9a8ba"), roughness=0.56)
    m_blush   = gb.add_material("CC_Blush",    hex255("#f692ac"), roughness=0.60)
    m_eye     = gb.add_material("CC_EyeDark",  hex255("#1b1f2c"), roughness=0.22)
    m_mouth   = gb.add_material("CC_Mouth",    hex255("#3c282e"), roughness=0.65)
    m_red     = gb.add_material("CC_Red",      hex255("#d9323e"), roughness=0.48)
    m_gold    = gb.add_material("CC_Gold",     hex255("#f2c842"), roughness=0.26, metallic=0.65)

    root = gb.add_node("ChefCat_v1")
    # 4 Grounded Grey Paws (exact minY = 0.0000!)
    box(gb, "CC_Paw_BL", root, (0.34, 0.34, 0.34), (-0.34, 0.17, -0.34), m_grey, 0.015)
    box(gb, "CC_Paw_BR", root, (0.34, 0.34, 0.34), ( 0.34, 0.17, -0.34), m_grey, 0.015)
    paw_fl = gb.add_node("ChefCat_Paw_FL", parent=root, translation=(-0.34, 0.34, 0.34))
    box(gb, "CC_PawMesh_FL", paw_fl, (0.34, 0.34, 0.34), (0.0, -0.17, 0.0), m_grey, 0.015)
    paw_fr = gb.add_node("ChefCat_Paw_FR", parent=root, translation=( 0.34, 0.34, 0.34))
    box(gb, "CC_PawMesh_FR", paw_fr, (0.34, 0.34, 0.34), (0.0, -0.17, 0.0), m_grey, 0.015)

    # Cubic Voxel Body + 3 Forehead Stripes!
    body = gb.add_node("ChefCat_Body", parent=root, translation=(0.0, 0.90, 0.0))
    box(gb, "CC_BodyCore", body, (1.14, 1.12, 1.14), (0.0, 0.0, 0.0), m_grey, 0.022)
    for sx, sh in ((-0.26, 0.22), (0.0, 0.28), (0.26, 0.22)):
        box(gb, f"CC_Stripe_{sx}", body, (0.12, sh, 0.05), (sx, 0.34, 0.56), m_dark, 0.008)
        box(gb, f"CC_BackStr_{sx}", body, (1.16, 0.12, 0.14), (0.0, 0.53, sx * 1.2), m_dark, 0.008)

    # Stepped Grey Ears w/ Pink Inners
    for sx, tag in ((-1, "L"), (1, "R")):
        ear = gb.add_node(f"ChefCat_Ear_{tag}", parent=body, translation=(sx * 0.42, 0.56, 0.10))
        box(gb, f"CC_EarB_{tag}", ear, (0.28, 0.14, 0.20), (0.0, 0.07, 0.0), m_grey, 0.01)
        box(gb, f"CC_EarM_{tag}", ear, (0.22, 0.14, 0.18), (sx * 0.03, 0.20, 0.0), m_grey, 0.01)
        box(gb, f"CC_EarT_{tag}", ear, (0.14, 0.12, 0.16), (sx * 0.06, 0.31, 0.0), m_grey, 0.01)
        box(gb, f"CC_EarP_{tag}", ear, (0.15, 0.18, 0.05), (0.0, 0.12, 0.095), m_pink, 0.006)

    # Puffy Sculpted White 3D Chef Hat perched neatly between the ears!
    hat = gb.add_node("ChefCat_Hat", parent=body, translation=(0.0, 0.56, 0.04))
    box(gb, "CC_HatBand", hat, (0.58, 0.12, 0.56), (0.0, 0.06, 0.0), m_cream, 0.012)
    box(gb, "CC_HatStem", hat, (0.52, 0.26, 0.52), (0.0, 0.24, 0.0), m_white, 0.015)
    box(gb, "CC_HatPuff1", hat, (0.76, 0.30, 0.72), (0.0, 0.46, 0.0), m_white, 0.035)
    box(gb, "CC_HatPuff2", hat, (0.58, 0.18, 0.56), (0.0, 0.64, 0.0), m_white, 0.030)

    # Normal Cute Eyes + Toggleable Happy Win Eyes (^ ^)!
    eyes_n = gb.add_node("ChefCat_Eyes_Normal", parent=body)
    for sx, tag in ((-1, "L"), (1, "R")):
        box(gb, f"CC_Scl_{tag}", eyes_n, (0.27, 0.34, 0.05), (sx * 0.27, 0.01, 0.565), m_white, 0.006)
        box(gb, f"CC_Pup_{tag}", eyes_n, (0.20, 0.33, 0.06), (sx * 0.235, 0.01, 0.578), m_eye, 0.006)
        box(gb, f"CC_Shi_{tag}", eyes_n, (0.075, 0.085, 0.04), (sx * 0.235 - 0.035, 0.09, 0.602), m_white, 0.004)
    eyes_w = gb.add_node("ChefCat_Eyes_Win", parent=body)
    for sx, tag in ((-1, "L"), (1, "R")):
        box(gb, f"CC_WT_{tag}", eyes_w, (0.24, 0.075, 0.06), (sx * 0.25, 0.08, 0.582), m_eye, 0.008)
        box(gb, f"CC_WL_{tag}", eyes_w, (0.07, 0.10, 0.06), (sx * 0.25 - 0.095, 0.01, 0.582), m_eye, 0.008)
        box(gb, f"CC_WR_{tag}", eyes_w, (0.07, 0.10, 0.06), (sx * 0.25 + 0.095, 0.01, 0.582), m_eye, 0.008)

    # Blush, Protruding Cream Muzzle, Pink Nose & Tiny 'o' Mouth
    box(gb, "CC_BlushL", body, (0.17, 0.075, 0.04), (-0.34, -0.19, 0.572), m_blush, 0.006)
    box(gb, "CC_BlushR", body, (0.17, 0.075, 0.04), ( 0.34, -0.19, 0.572), m_blush, 0.006)
    box(gb, "CC_Muzzle", body, (0.48, 0.25, 0.16), (0.0, -0.30, 0.62), m_cream, 0.012)
    box(gb, "CC_Nose",   body, (0.19, 0.11, 0.06), (0.0, -0.22, 0.695), m_pink, 0.008)
    box(gb, "CC_Mouth",  body, (0.085, 0.065, 0.05), (0.0, -0.335, 0.692), m_mouth, 0.006)

    # Red Collar + Red Bow Tie + Mini White 4-Button Double-Breasted Chef Apron!
    box(gb, "CC_Collar", body, (1.20, 0.085, 1.20), (0.0, -0.54, 0.0), m_red, 0.01)
    box(gb, "CC_BowL", body, (0.18, 0.12, 0.08), (-0.12, -0.58, 0.61), m_red, 0.012, quat=euler_xyz_to_quat(0, 0,  0.22))
    box(gb, "CC_BowR", body, (0.18, 0.12, 0.08), ( 0.12, -0.58, 0.61), m_red, 0.012, quat=euler_xyz_to_quat(0, 0, -0.22))
    box(gb, "CC_Apron", body, (0.46, 0.34, 0.08), (0.0, -0.74, 0.58), m_white, 0.012)
    for bx in (-0.11, 0.11):
        for by in (-0.66, -0.80):
            box(gb, f"CC_Btn_{bx}_{by}", body, (0.06, 0.06, 0.05), (bx, by, 0.62), m_eye, 0.006)

    # Upright Striped Grey Tail
    tail = gb.add_node("ChefCat_Tail", parent=body, translation=(-0.18, 0.34, -0.56))
    box(gb, "CC_Tail1", tail, (0.20, 0.32, 0.20), (0.0, 0.16, -0.04), m_grey, 0.012)
    box(gb, "CC_Tail2", tail, (0.20, 0.24, 0.20), (0.0, 0.44, -0.04), m_dark, 0.012)
    box(gb, "CC_Tail3", tail, (0.20, 0.24, 0.20), (0.0, 0.68, -0.04), m_grey, 0.012)

    out = os.path.join(OUT_DIR, "chef_cat_v1.glb")
    gb.save_glb(out); validate_custom_glb(out)


def main():
    print("[v6 Cast] Building 7 Storybook-Crafted 3D Character GLBs...")
    export_captain_hooks_v6()
    export_alchemist_zara_v6()
    export_baker_tom_v6()
    export_madam_pearl_v6()
    export_bacon_bob_v6()
    export_briggs_critic_v6()
    export_chef_cat_v1()
    print("[DONE] All 7 v6 art-styled characters exported & validated!")


if __name__ == "__main__":
    main()
