#!/usr/bin/env python3
"""
Pure-Python PBR Prop & Martial Weapon GLB Builder for 'Carry My Bags — Episode 2: Mount Hua'
============================================================================================
Builds 5 richly sculpted Mount Hua environmental props + 3 socketed R15 martial weapons
(all exact ground-zero minY == 0.000 where grounded, and exact right-hand grip origin for weapons):

Props:
  1. stone_lantern_hua.glb    — Carved Mount Hua stone pagoda lantern with embedded AI rice-paper lattice panels
  2. dragon_brazier.glb       — Forged bronze-iron war gate cauldron on carved tripod + glowing ember bed
  3. incense_censer.glb       — Forgotten Shrine bronze lotus incense burner with tripod legs & carved ears
  4. cliff_training_posts.glb — Cluster of weathered iron-banded cedar martial training poles for cliff sparring
  5. plum_tree_sculpted.glb   — Gnarled sweeping Mount Hua plum tree with multi-bough trunk + AI-textured blossom cards

Socketed Martial Weapons (exact origin (0,0,0) right-hand grip + OffHand/Mid/Tip sockets for sword_clash.js):
  6. mount_hua_jian.glb       — Slender crimson-gold plum-blossom straight sword (Gary's signature blade)
  7. wooden_jian.glb          — Weathered ironwood training sword (Act I Terrace Test & Courtyard Catch)
  8. blade_general_sabre.glb  — Heavy curved forged-iron & molten-crimson Blade Sect war sabre
"""
import io
import math
import os
import sys
from PIL import Image

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
SCRIPTS_DIR = os.path.join(REPO_ROOT, "scripts")
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

from build_v4_characters_glb import (
    GLBBuilder,
    MeshData,
    make_beveled_box,
    make_cylinder,
    make_torus,
    catmull_rom_4d,
    v_sub,
    v_cross,
    v_norm,
    v_add,
    v_mul,
)
from build_r15_characters_glb import (
    make_tapered_beveled_box,
    build_weapon_glb,
)

OUT_DIR = os.path.join(PROJ_DIR, "assets", "models")
TEX_DIR = os.path.join(PROJ_DIR, "assets", "textures")
os.makedirs(OUT_DIR, exist_ok=True)


def load_png_bytes(path, resize=None):
    im = Image.open(path)
    if resize:
        im = im.resize(resize, Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, format="PNG")
    return buf.getvalue()


def make_quad_card(w, h, curve_z=0.18):
    """Slightly arched 3x3 double-sided foliage card so AI plum branch clusters look lush from every angle."""
    positions, normals, uvs, indices = [], [], [], []
    cols, rows = 3, 3
    for r in range(rows + 1):
        v = r / float(rows)
        y = (0.5 - v) * h
        for c in range(cols + 1):
            u = c / float(cols)
            x = (u - 0.5) * w
            # Gentle spherical crown arch
            dx = (u - 0.5) * 2.0
            dy = (v - 0.5) * 2.0
            z = curve_z * (1.0 - 0.55 * (dx * dx + dy * dy))
            positions.append((x, y, z))
            normals.append((0.0, 0.0, 1.0))
            uvs.append((u, v))
    stride = cols + 1
    for r in range(rows):
        for c in range(cols):
            a = r * stride + c
            b = a + 1
            cc = a + stride + 1
            d = a + stride
            indices.extend([a, d, cc, a, cc, b])
    m = MeshData(positions, normals, uvs, indices)
    m.recompute_smooth_normals()
    return m


def make_tube_spline(ctrl_pts, radial_segs=9, segs_per_span=5):
    """Build a watertight gnarled branch/trunk tube along [(x, y, z, radius), ...] control points."""
    spine = catmull_rom_4d(ctrl_pts, segs_per_span=segs_per_span)
    positions, uvs, indices = [], [], []
    n_rings = len(spine)
    for i, (px, py, pz, rad) in enumerate(spine):
        if i == 0:
            t = v_norm(v_sub(spine[1][:3], spine[0][:3]))
        elif i == n_rings - 1:
            t = v_norm(v_sub(spine[-1][:3], spine[-2][:3]))
        else:
            t = v_norm(v_sub(spine[i + 1][:3], spine[i - 1][:3]))
        up_ref = (1.0, 0.0, 0.0) if abs(t[1]) > 0.92 else (0.0, 1.0, 0.0)
        b1 = v_norm(v_cross(t, up_ref))
        b2 = v_norm(v_cross(t, b1))
        v_coord = i / float(max(1, n_rings - 1))
        for j in range(radial_segs):
            ang = (j / float(radial_segs)) * math.tau
            # Subtle organic bark fluting
            r_flute = rad * (1.0 + 0.07 * math.sin(ang * 3.0 + i * 0.7))
            off = v_add(v_mul(b1, math.cos(ang) * r_flute), v_mul(b2, math.sin(ang) * r_flute))
            positions.append((px + off[0], py + off[1], pz + off[2]))
            uvs.append((j / float(radial_segs), v_coord))

    for i in range(n_rings - 1):
        r0 = i * radial_segs
        r1 = (i + 1) * radial_segs
        for j in range(radial_segs):
            jn = (j + 1) % radial_segs
            a, b = r0 + j, r0 + jn
            c, d = r1 + jn, r1 + j
            indices.extend([a, b, c, a, c, d])

    # Cap tip
    tip_c = len(positions)
    tx, ty, tz, _ = spine[-1]
    positions.append((tx, ty, tz))
    uvs.append((0.5, 1.0))
    last_r = (n_rings - 1) * radial_segs
    for j in range(radial_segs):
        jn = (j + 1) % radial_segs
        indices.extend([tip_c, last_r + j, last_r + jn])

    m = MeshData(positions, [(0, 1, 0)] * len(positions), uvs, indices)
    m.recompute_smooth_normals()
    return m


def build_stone_lantern():
    gb = GLBBuilder(scene_name="StoneLanternHua")
    m_stone = gb.add_material("WeatheredGranite", (134, 138, 144), roughness=0.84, metallic=0.04)
    m_moss_stone = gb.add_material("MossyGranite", (102, 114, 98), roughness=0.88, metallic=0.02)
    m_roof = gb.add_material("DarkSlateRoof", (54, 62, 74), roughness=0.72, metallic=0.08)

    lan_png = load_png_bytes(os.path.join(TEX_DIR, "decals", "shrine_lantern_paper.png"), resize=(512, 512))
    lan_tex = gb.add_image_texture("ShrineLanternPaper", lan_png, clamp_edge=True)
    m_paper = gb.add_material("GlowingLatticePaper", (255, 224, 168), roughness=0.38, metallic=0.0,
                              tex_idx=lan_tex, emissive255=(255, 186, 92), emissive_scale=0.95)
    gb.materials[m_paper]["emissiveTexture"] = {"index": lan_tex}

    root = gb.add_node("StoneLanternHua")
    # Tiered hexagonal/square stone plinth resting at exact Y=0.000
    plinth1 = gb.add_mesh("Plinth1", make_beveled_box(1.52, 0.28, 1.52, bevel=0.05, segs=2), m_moss_stone)
    gb.add_node("Plinth1N", parent=root, mesh_idx=plinth1, translation=(0.0, 0.14, 0.0))

    plinth2 = gb.add_mesh("Plinth2", make_beveled_box(1.16, 0.24, 1.16, bevel=0.05, segs=2), m_stone)
    gb.add_node("Plinth2N", parent=root, mesh_idx=plinth2, translation=(0.0, 0.40, 0.0))

    # Tapered stone pillar
    pillar = gb.add_mesh("Pillar", make_cylinder(0.30, 0.26, 1.85, segs=8, bevel=0.03), m_stone)
    gb.add_node("PillarN", parent=root, mesh_idx=pillar, translation=(0.0, 1.44, 0.0))

    # Carved lantern sill platform
    sill = gb.add_mesh("LanternSill", make_tapered_beveled_box(1.32, 0.86, 0.28, 1.32, 0.86, bevel=0.05, segs=2), m_stone)
    gb.add_node("LanternSillN", parent=root, mesh_idx=sill, translation=(0.0, 2.50, 0.0))

    # Glowing paper firebox core with AI lattice texture on all 4 sides!
    firebox = gb.add_mesh("LanternFirebox", make_beveled_box(0.92, 0.96, 0.92, bevel=0.02, segs=1), m_paper)
    gb.add_node("LanternFireboxN", parent=root, mesh_idx=firebox, translation=(0.0, 3.12, 0.0))

    # 4 corner stone mullions framing firebox
    post_geo = gb.add_mesh("LanternCornerPost", make_beveled_box(0.14, 1.00, 0.14, bevel=0.02, segs=1), m_stone)
    for sx in (-0.46, 0.46):
        for sz in (-0.46, 0.46):
            gb.add_node(f"CornerPost_{sx}_{sz}", parent=root, mesh_idx=post_geo, translation=(sx, 3.12, sz))

    # Swept pagoda eaves roof (2 tiered tapered bevels + finial lotus bud!)
    eaves1 = gb.add_mesh("RoofEaves1", make_tapered_beveled_box(1.18, 1.86, 0.36, 1.18, 1.86, bevel=0.05, segs=2), m_roof)
    gb.add_node("RoofEaves1N", parent=root, mesh_idx=eaves1, translation=(0.0, 3.78, 0.0))
    eaves2 = gb.add_mesh("RoofEaves2", make_tapered_beveled_box(0.38, 1.24, 0.34, 0.38, 1.24, bevel=0.04, segs=2), m_roof)
    gb.add_node("RoofEaves2N", parent=root, mesh_idx=eaves2, translation=(0.0, 4.12, 0.0))
    finial = gb.add_mesh("RoofFinial", make_cylinder(0.18, 0.03, 0.36, segs=8, bevel=0.02), m_stone)
    gb.add_node("RoofFinialN", parent=root, mesh_idx=finial, translation=(0.0, 4.46, 0.0))

    out = os.path.join(OUT_DIR, "stone_lantern_hua.glb")
    gb.save_glb(out)
    print(f"  [PROP] {out} ({os.path.getsize(out)/1024:.1f} KB)")


def build_dragon_brazier():
    gb = GLBBuilder(scene_name="DragonBrazier")
    m_bronze = gb.add_material("DarkWarBronze", (54, 46, 42), roughness=0.42, metallic=0.84)
    m_gold = gb.add_material("TrimBronzeGold", (184, 140, 62), roughness=0.34, metallic=0.88)
    m_stone = gb.add_material("PedestalStone", (92, 94, 100), roughness=0.86, metallic=0.04)
    m_ember = gb.add_material("MoltenEmberBed", (255, 96, 24), roughness=0.35, metallic=0.0,
                              emissive255=(255, 118, 32), emissive_scale=1.6)

    root = gb.add_node("DragonBrazier")
    # Heavy octagonal stone plinth (Y=0.000)
    base = gb.add_mesh("BrazierPlinth", make_cylinder(1.26, 1.12, 0.42, segs=8, bevel=0.05), m_stone)
    gb.add_node("BrazierPlinthN", parent=root, mesh_idx=base, translation=(0.0, 0.21, 0.0))

    # 3 heavy forged tripod legs
    leg_geo = gb.add_mesh("BrazierLeg", make_tapered_beveled_box(0.24, 0.30, 1.05, 0.24, 0.30, bevel=0.04, segs=2), m_bronze)
    for i in range(3):
        ang = i * (math.tau / 3.0)
        gb.add_node(f"BrazierLeg_{i}", parent=root, mesh_idx=leg_geo,
                    translation=(math.cos(ang) * 0.64, 0.88, math.sin(ang) * 0.64),
                    rotation_euler=(0.0, -ang, 0.16))

    # Sculpted war cauldron bowl + flared bronze rim + gold dragon ring band
    bowl = gb.add_mesh("CauldronBowl", make_cylinder(0.86, 1.24, 0.92, segs=16, bevel=0.08), m_bronze)
    gb.add_node("CauldronBowlN", parent=root, mesh_idx=bowl, translation=(0.0, 1.66, 0.0))
    rim = gb.add_mesh("CauldronRim", make_torus(1.22, 0.13, major_segs=20, minor_segs=10), m_gold)
    gb.add_node("CauldronRimN", parent=root, mesh_idx=rim, translation=(0.0, 2.12, 0.0))
    band = gb.add_mesh("CauldronBand", make_torus(1.06, 0.07, major_segs=20, minor_segs=8), m_gold)
    gb.add_node("CauldronBandN", parent=root, mesh_idx=band, translation=(0.0, 1.72, 0.0))

    # 2 raised ceremonial bronze ear handles
    ear_geo = gb.add_mesh("BrazierEar", make_torus(0.26, 0.07, major_segs=14, minor_segs=8), m_gold)
    for sgn, tag in ((-1, "L"), (1, "R")):
        gb.add_node(f"BrazierEar_{tag}", parent=root, mesh_idx=ear_geo,
                    translation=(sgn * 1.28, 2.26, 0.0), rotation_euler=(math.pi * 0.5, 0.0, 0.0))

    # Glowing charcoal/ember mound inside cauldron (flame mesh/light sits at Y=2.30)
    ember = gb.add_mesh("EmberMound", make_cylinder(1.04, 0.68, 0.24, segs=14, bevel=0.06), m_ember)
    gb.add_node("EmberMoundN", parent=root, mesh_idx=ember, translation=(0.0, 2.16, 0.0))

    out = os.path.join(OUT_DIR, "dragon_brazier.glb")
    gb.save_glb(out)
    print(f"  [PROP] {out} ({os.path.getsize(out)/1024:.1f} KB)")


def build_incense_censer():
    gb = GLBBuilder(scene_name="IncenseCenser")
    m_patina = gb.add_material("AgedJadeBronze", (68, 86, 76), roughness=0.48, metallic=0.72)
    m_gold = gb.add_material("CenserGoldTrim", (196, 158, 76), roughness=0.36, metallic=0.84)
    m_ash = gb.add_material("IncenseAsh", (184, 180, 174), roughness=0.92, metallic=0.0)
    m_tip = gb.add_material("IncenseEmber", (255, 86, 36), roughness=0.30, metallic=0.0,
                            emissive255=(255, 92, 32), emissive_scale=1.8)

    root = gb.add_node("IncenseCenser")
    # 3 slender ritual legs resting at Y=0.000
    leg_geo = gb.add_mesh("CenserLeg", make_cylinder(0.09, 0.07, 0.42, segs=10, bevel=0.02), m_patina)
    for i in range(3):
        ang = i * (math.tau / 3.0) + 0.5
        gb.add_node(f"CenserLeg_{i}", parent=root, mesh_idx=leg_geo,
                    translation=(math.cos(ang) * 0.34, 0.21, math.sin(ang) * 0.34))

    body = gb.add_mesh("CenserBody", make_cylinder(0.46, 0.54, 0.44, segs=18, bevel=0.09), m_patina)
    gb.add_node("CenserBodyN", parent=root, mesh_idx=body, translation=(0.0, 0.58, 0.0))
    rim = gb.add_mesh("CenserRim", make_torus(0.50, 0.06, major_segs=18, minor_segs=8), m_gold)
    gb.add_node("CenserRimN", parent=root, mesh_idx=rim, translation=(0.0, 0.80, 0.0))
    ash = gb.add_mesh("CenserAsh", make_cylinder(0.44, 0.44, 0.06, segs=14, bevel=0.01), m_ash)
    gb.add_node("CenserAshN", parent=root, mesh_idx=ash, translation=(0.0, 0.80, 0.0))

    # 3 burning incense sticks slanted out of ash bed
    stick_geo = gb.add_mesh("IncenseStick", make_cylinder(0.015, 0.015, 0.58, segs=6, bevel=0.002), m_gold)
    tip_geo = gb.add_mesh("IncenseTip", make_cylinder(0.018, 0.018, 0.04, segs=6, bevel=0.002), m_tip)
    for idx, (ox, oz, rx, rz) in enumerate([(-0.08, 0.02, 0.06, 0.14), (0.0, -0.04, -0.05, 0.0), (0.09, 0.03, 0.04, -0.15)]):
        st = gb.add_node(f"StickRoot_{idx}", parent=root, translation=(ox, 0.82, oz), rotation_euler=(rx, 0.0, rz))
        gb.add_node(f"StickMesh_{idx}", parent=st, mesh_idx=stick_geo, translation=(0.0, 0.29, 0.0))
        gb.add_node(f"StickTip_{idx}", parent=st, mesh_idx=tip_geo, translation=(0.0, 0.59, 0.0))

    out = os.path.join(OUT_DIR, "incense_censer.glb")
    gb.save_glb(out)
    print(f"  [PROP] {out} ({os.path.getsize(out)/1024:.1f} KB)")


def build_cliff_training_posts():
    gb = GLBBuilder(scene_name="CliffTrainingPosts")
    m_wood = gb.add_material("WeatheredCedar", (112, 74, 46), roughness=0.78, metallic=0.04)
    m_wood_top = gb.add_material("CutWoodRing", (158, 118, 82), roughness=0.82, metallic=0.02)
    m_iron = gb.add_material("ForgedIronBand", (44, 48, 56), roughness=0.38, metallic=0.84)

    root = gb.add_node("CliffTrainingPosts")
    # 7 staggered martial footwork posts (plum-blossom stake formation!) anchored cleanly at Y=0.000
    specs = [
        (0.0, 0.0, 3.20, 0.42),
        (-2.2, 0.7, 2.75, 0.38),
        (2.1, 0.9, 3.55, 0.40),
        (-1.2, -2.1, 3.85, 0.38),
        (1.6, -1.9, 2.95, 0.38),
        (-3.6, -1.4, 3.35, 0.36),
        (3.5, -0.8, 3.95, 0.36),
    ]
    for i, (px, pz, h, rad) in enumerate(specs):
        post_geo = gb.add_mesh(f"PostShaft_{i}", make_cylinder(rad * 1.05, rad, h, segs=14, bevel=0.04), m_wood)
        gb.add_node(f"Post_{i}", parent=root, mesh_idx=post_geo, translation=(px, h * 0.5, pz))
        cap_geo = gb.add_mesh(f"PostCap_{i}", make_cylinder(rad * 0.94, rad * 0.94, 0.05, segs=14, bevel=0.01), m_wood_top)
        gb.add_node(f"PostCapN_{i}", parent=root, mesh_idx=cap_geo, translation=(px, h + 0.01, pz))
        # Iron reinforcement bands near top & middle
        for bh in (h - 0.24, h * 0.55):
            band = gb.add_mesh(f"PostBand_{i}_{int(bh*10)}", make_torus(rad * 1.01, 0.036, major_segs=16, minor_segs=6), m_iron)
            gb.add_node(f"PostBandN_{i}_{int(bh*10)}", parent=root, mesh_idx=band, translation=(px, bh, pz))

    out = os.path.join(OUT_DIR, "cliff_training_posts.glb")
    gb.save_glb(out)
    print(f"  [PROP] {out} ({os.path.getsize(out)/1024:.1f} KB)")


def build_plum_tree_sculpted():
    """
    Signature Mount Hua Ancient Plum Blossom Tree:
      - Gnarled sweeping dark-bark trunk + 4 twisting main boughs (exact ground-zero roots Y=0.000)
      - 16 layered double-sided arched AI-textured blossom branch cards (`plum_canopy_branch.png`)
        with `alphaMode: MASK`, `alphaCutoff: 0.32` for lush crisp anime/Cycles plum silhouettes!
    """
    gb = GLBBuilder(scene_name="PlumTreeSculpted")
    m_bark = gb.add_material("AncientPlumBark", (64, 46, 38), roughness=0.86, metallic=0.02)

    branch_png = load_png_bytes(os.path.join(TEX_DIR, "vfx", "plum_canopy_branch.png"), resize=(512, 512))
    branch_tex = gb.add_image_texture("PlumCanopyBranchTex", branch_png, clamp_edge=True)
    m_canopy = gb.add_material("PlumBlossomCanopy", (255, 232, 238), roughness=0.62, metallic=0.0,
                               tex_idx=branch_tex, double_sided=True)
    gb.materials[m_canopy]["alphaMode"] = "MASK"
    gb.materials[m_canopy]["alphaCutoff"] = 0.28

    root = gb.add_node("PlumTreeSculpted")

    # Main sweeping trunk (starts slightly flared at Y=0.000)
    trunk_pts = [
        (0.0, 0.0, 0.0, 0.68),
        (0.18, 1.35, -0.08, 0.54),
        (0.55, 2.85, 0.14, 0.44),
        (0.22, 4.35, 0.28, 0.34),
        (-0.35, 5.45, 0.10, 0.22),
    ]
    trunk_geo = gb.add_mesh("PlumTrunk", make_tube_spline(trunk_pts, radial_segs=10, segs_per_span=5), m_bark)
    gb.add_node("PlumTrunkN", parent=root, mesh_idx=trunk_geo)

    # 3 grounded gnarled root flares
    for i, ang in enumerate((0.2, 2.3, 4.4)):
        r_pts = [
            (math.cos(ang) * 0.24, 0.72, math.sin(ang) * 0.24, 0.32),
            (math.cos(ang) * 0.85, 0.24, math.sin(ang) * 0.85, 0.22),
            (math.cos(ang) * 1.38, 0.06, math.sin(ang) * 1.38, 0.09),
        ]
        rg = gb.add_mesh(f"PlumRoot_{i}", make_tube_spline(r_pts, radial_segs=7, segs_per_span=3), m_bark)
        gb.add_node(f"PlumRootN_{i}", parent=root, mesh_idx=rg)

    # 4 sweeping primary boughs
    boughs = [
        [(0.48, 2.95, 0.14, 0.32), (1.75, 3.75, 0.55, 0.22), (3.10, 4.25, 0.88, 0.13), (4.10, 4.65, 0.62, 0.07)],
        [(0.32, 3.65, 0.22, 0.28), (-1.15, 4.35, 0.68, 0.19), (-2.55, 4.72, 1.05, 0.12), (-3.45, 5.15, 0.75, 0.06)],
        [(0.12, 4.20, 0.18, 0.26), (1.15, 4.95, -1.25, 0.18), (2.25, 5.45, -2.10, 0.11), (2.95, 5.85, -2.45, 0.06)],
        [(-0.22, 4.85, 0.12, 0.24), (-1.45, 5.65, -0.95, 0.16), (-2.35, 6.25, -1.55, 0.09)],
    ]
    for i, bpts in enumerate(boughs):
        bg = gb.add_mesh(f"PlumBough_{i}", make_tube_spline(bpts, radial_segs=8, segs_per_span=4), m_bark)
        gb.add_node(f"PlumBoughN_{i}", parent=root, mesh_idx=bg)

    # 16 lush layered AI blossom branch cards distributed across the bough tips & crown
    card_geo = gb.add_mesh("BlossomCard", make_quad_card(2.75, 2.55, curve_z=0.30), m_canopy)
    card_specs = [
        # (pos_xyz, rot_euler_xyz, scale)
        ((3.25, 4.65, 0.75), (-0.28, 0.35, -0.18), 1.12),
        ((2.20, 4.35, 1.05), (-0.18, -0.55, 0.12), 1.05),
        ((3.95, 4.95, 0.25), (-0.35, 1.35, -0.10), 0.96),
        ((-2.65, 5.10, 0.95), (-0.25, -0.45, 0.22), 1.15),
        ((-1.55, 4.85, 1.15), (-0.15, 0.60, -0.14), 1.04),
        ((-3.45, 5.35, 0.35), (-0.32, -1.45, 0.12), 0.95),
        ((2.25, 5.75, -1.95), (0.30, 2.75, 0.14), 1.10),
        ((1.25, 5.45, -1.45), (0.22, 1.95, -0.18), 1.02),
        ((-1.95, 6.25, -1.35), (0.28, -2.45, -0.12), 1.08),
        ((-0.85, 6.05, -0.95), (0.18, -1.70, 0.16), 1.00),
        ((0.05, 6.15, 0.15), (-0.52, 0.10, 0.08), 1.24),
        ((0.95, 5.95, 0.45), (-0.42, 0.85, -0.12), 1.12),
        ((-0.85, 5.85, 0.55), (-0.40, -0.95, 0.15), 1.10),
        ((0.15, 5.55, -0.75), (0.45, 3.05, 0.06), 1.14),
        ((1.85, 4.85, -0.35), (-0.15, 1.55, -0.12), 0.98),
        ((-1.75, 5.35, -0.25), (-0.18, -1.65, 0.14), 0.98),
    ]
    for i, (pos, rot, sc) in enumerate(card_specs):
        gb.add_node(f"BlossomCard_{i}", parent=root, mesh_idx=card_geo,
                    translation=pos, rotation_euler=rot, scale=(sc, sc, sc))

    out = os.path.join(OUT_DIR, "plum_tree_sculpted.glb")
    gb.save_glb(out)
    print(f"  [PROP] {out} ({os.path.getsize(out)/1024:.1f} KB)")


def build_weapons():
    # 1. Mount Hua Jian (Gary's slender crimson-gold plum blossom straight sword)
    build_weapon_glb(
        os.path.join(OUT_DIR, "mount_hua_jian.glb"),
        name="MountHuaJian",
        length=3.85, width=0.145, thickness=0.048, curve=0.04, hilt_len=1.24,
        blade_rgb=(228, 238, 248),
        edge_emissive=(255, 112, 148),   # Mount Hua plum-blossom Qi edge sheen
        guard_rgb=(236, 192, 74),
        wrap_rgb=(138, 24, 42),
        pommel_rgb=(236, 192, 74),
    )
    print("  [WEAPON] mount_hua_jian.glb")

    # 2. Weathered Ironwood Training Sword (Act I Test & Courtyard Catch)
    build_weapon_glb(
        os.path.join(OUT_DIR, "wooden_jian.glb"),
        name="WoodenJian",
        length=3.55, width=0.15, thickness=0.062, curve=0.02, hilt_len=1.18,
        blade_rgb=(156, 112, 72),
        edge_emissive=(178, 134, 88),    # subtle warm cedar edge (low glow)
        guard_rgb=(98, 66, 40),
        wrap_rgb=(74, 52, 36),
        pommel_rgb=(98, 66, 40),
    )
    print("  [WEAPON] wooden_jian.glb")

    # 3. Blade Sect General Heavy War Sabre (broad curved forged-iron & crimson edge)
    build_weapon_glb(
        os.path.join(OUT_DIR, "blade_general_sabre.glb"),
        name="BladeGeneralSabre",
        length=4.15, width=0.25, thickness=0.072, curve=0.34, hilt_len=1.42,
        blade_rgb=(104, 110, 122),
        edge_emissive=(255, 58, 38),     # molten crimson Blade Sect edge
        guard_rgb=(208, 156, 54),
        wrap_rgb=(42, 18, 22),
        pommel_rgb=(208, 156, 54),
    )
    print("  [WEAPON] blade_general_sabre.glb")


if __name__ == "__main__":
    build_stone_lantern()
    build_dragon_brazier()
    build_incense_censer()
    build_cliff_training_posts()
    build_plum_tree_sculpted()
    build_weapons()
    print("[EP2 PROPS & WEAPONS OK] Built 5 sculpted props + 3 socketed martial weapons.")
