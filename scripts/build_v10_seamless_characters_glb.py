#!/usr/bin/env python3
"""
Pure-Python v10 Crisp Blocky Roblox Character GLB Builder (Zero SkinnedMesh!)
=============================================================================
Upgrades the studio cast (`gary`, `briggs`, `pearl`, `tom`) following the user's
exact aesthetic & `seamless-hidden-joints` standard:
  1. CRISP 1-PIECE SOLID BLOCKY TORSO (ZERO SkinnedMesh, ZERO horizontal torso cut!):
     - Single solid mathematically-beveled Roblox torso block (`2.00*sw x 2.02 x 1.04`)
       with ONE unbroken top-to-bottom garment UV map (Gary's plaid cardigan NEVER cuts
       across the chest/waist!).
  2. RIGID BLOCKY LIMBS WITH HIDDEN OVERLAPPING JOINTS (Classic Roblox Silhouette!):
     - UpperArm & Forearm share exact matched width (`0.82 x 0.82`) and Thigh & Shin
       share exact matched width (`0.88 x 0.88`) with FLUSH ZERO-BEVEL mating ends
       (so at 0 deg rest there is ZERO V-groove cut and continuous sleeve/pant UVs!).
     - Tight recessed axis-aligned hinge cylinders (`HiddenHinge`) sit strictly INSIDE
       the limb cross-section (100% invisible at rest, smoothly bridging outer crease
       on 60-115 deg bends with zero exposed sphere balls & zero black shadow seams!).
  3. REAL SCULPTED BLOCKY-STYLIZED 3D SHOES (Exact Ground-Zero minY == 0.0000):
     - Gary: Chunky high-top white/crimson street sneakers (contoured outsole + toe bumper,
       domed toe box, padded collar, raised tongue, 4 3D shoelace bars, side stripe, heel tab).
     - Briggs: Royal obsidian-gold leather boots with sculpted heel & metallic gold buckle.
     - Pearl: Chic plum velvet ankle heels with sculpted block heel, rose-gold strap & pearl clasp.
     - Tom: Rugged chestnut leather work boots with thick lugged outsole & brass lace bars.
  4. RESHAPED CLEANER LAYERED HAIR FOR MC GARY (ZERO Raw Egg Scalp / Unshaped Volumes!):
     - Tight recessed dark-root skull liner hidden strictly inside the layered canopy.
     - Smooth 12-point cambered crescent hair ribbons with 512x512 stylized anime strand
       & angel-ring specular textures sweeping cleanly from an off-center crown part!

Exports into assets/characters/ (zero modifications to legacy v4/v9 GLBs):
  - gary_v10.glb
  - briggs_v10.glb
  - pearl_v10.glb
  - tom_v10.glb

Usage:
  python3 scripts/build_v10_seamless_characters_glb.py
"""

import io
import json
import math
import os
import random
import struct
import sys

from PIL import Image, ImageFilter

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
sys.path.insert(0, SCRIPT_DIR)

from build_v4_characters_glb import (
    GLBBuilder, MeshData, OUT_DIR, TEX_MAIN, TEX_PART3,
    v_add, v_sub, v_mul, v_dot, v_cross, v_len, v_norm, clamp,
    catmull_rom_4d, make_beveled_box, make_cylinder, make_torus,
    make_icosphere, make_cape_sheet, load_face_png_on_skin, load_resized_png,
)


# =============================================================================
# 1. PROCEDURAL ANIME HAIR STRAND & CONTINUOUS TWO-TONE GARMENT TEXTURES
# =============================================================================

def _lerp_rgb(a, b, t):
    t = clamp(t, 0.0, 1.0)
    return (
        int(round(a[0] + (b[0] - a[0]) * t)),
        int(round(a[1] + (b[1] - a[1]) * t)),
        int(round(a[2] + (b[2] - a[2]) * t)),
    )


def make_anime_hair_texture(root_rgb, main_rgb, hi_rgb, tip_rgb, silver_streaks=False, seed=42, size=512):
    """Stylized anime hair strand texture (U = across ribbon, V = root 0 -> tip 1)."""
    im = Image.new("RGB", (size, size), main_rgb)
    px = im.load()

    strand_var = []
    streak_mask = []
    for x in range(size):
        u = x / float(size - 1)
        f1 = math.sin(u * math.tau * 7.0 + seed) * 0.50
        f2 = math.sin(u * math.tau * 23.0 + seed * 1.7) * 0.35
        f3 = math.sin(u * math.tau * 53.0 + seed * 3.1) * 0.15
        strand_var.append(f1 + f2 + f3)
        streak_mask.append(1.0 if (silver_streaks and (0.18 < u < 0.26 or 0.68 < u < 0.76)) else 0.0)

    for y in range(size):
        v = y / float(size - 1)
        if v < 0.22:
            base_c = _lerp_rgb(root_rgb, main_rgb, v / 0.22)
        elif v < 0.74:
            base_c = main_rgb
        else:
            base_c = _lerp_rgb(main_rgb, tip_rgb, (v - 0.74) / 0.26)
        halo_band = math.exp(-((v - 0.34) / 0.095) ** 2) * 0.72 + math.exp(-((v - 0.56) / 0.075) ** 2) * 0.22

        for x in range(size):
            u = x / float(size - 1)
            edge_ao = 0.80 + 0.20 * (math.sin(u * math.pi) ** 0.55)
            sv = strand_var[x]
            halo_wave = math.exp(-(((v - 0.34) + sv * 0.025) / 0.085) ** 2)
            hi_mix = clamp(halo_band * 0.45 + halo_wave * (0.42 + 0.22 * max(0.0, sv)), 0.0, 0.88)
            c = _lerp_rgb(base_c, hi_rgb, hi_mix)
            if streak_mask[x] > 0.5:
                c = _lerp_rgb(c, (198, 194, 190), 0.58)
            mod = edge_ao * (1.0 + sv * 0.075)
            px[x, y] = (
                int(clamp(c[0] * mod, 0, 255)),
                int(clamp(c[1] * mod, 0, 255)),
                int(clamp(c[2] * mod, 0, 255)),
            )

    im = im.filter(ImageFilter.GaussianBlur(radius=0.6))
    buf = io.BytesIO()
    im.save(buf, format="PNG", optimize=True)
    return buf.getvalue()


def make_two_tone_torso_texture(top_rgb, bot_rgb, belt_rgb, split_v=0.52, size=512, weave=True):
    """Single continuous garment texture for 1-piece solid blocky torso (zero physical waist cut!)."""
    im = Image.new("RGB", (size, size), top_rgb)
    px = im.load()
    belt_lo, belt_hi = split_v - 0.034, split_v + 0.034
    for y in range(size):
        v = y / float(size - 1)
        if v < belt_lo:
            c = top_rgb
        elif v <= belt_hi:
            c = belt_rgb
        else:
            c = bot_rgb
        hem_ao = 0.86 if (belt_hi < v < belt_hi + 0.022) else 1.0
        for x in range(size):
            w = 1.0 + (math.sin(x * 0.6) * math.sin(y * 0.6)) * 0.025 if weave else 1.0
            m = hem_ao * w
            px[x, y] = (
                int(clamp(c[0] * m, 0, 255)),
                int(clamp(c[1] * m, 0, 255)),
                int(clamp(c[2] * m, 0, 255)),
            )
    buf = io.BytesIO()
    im.save(buf, format="PNG", optimize=True)
    return buf.getvalue()


# =============================================================================
# 2. FLUSH-MATING RIGID BLOCKY LIMB PARTS & RECESSED HIDDEN HINGE BRIDGES
# =============================================================================

def make_flush_blocky_segment(sx, sy, sz, bevel_side=0.10, bevel_top=0.10, bevel_bot=0.10,
                              v_uv_top=0.0, v_uv_bot=1.0, segs_corner=4):
    """
    Crisp classic Roblox beveled rectangular block with INDEPENDENT top/bottom end bevels!
    By setting `bevel_bot=0.0` on UpperArm/Thigh and `bevel_top=0.0` on Forearm/Shin with
    EXACT matched (sx, sz) cross-section + continuous UV split (0..0.5 and 0.5..1.0):
      - At 0 deg straight rest: the upper & lower rigid blocks meet 100% FLUSH with
        ZERO V-groove cut, ZERO step-down, and ZERO texture/plaid seam!
      - Keeps 100% crisp classic blocky Roblox edges (ZERO rubbery SkinnedMesh!).
    """
    hx, hy, hz = sx * 0.5, sy * 0.5, sz * 0.5
    rs = min(bevel_side, hx * 0.45, hz * 0.45)
    rt = min(bevel_top, hy * 0.45, rs)
    rb = min(bevel_bot, hy * 0.45, rs)

    # Build 2D rounded-rectangle perimeter ring in XZ (24 smooth corner-beveled points, CCW around +Y)
    ix = max(0.001, hx - rs)
    iz = max(0.001, hz - rs)
    ring_2d = []
    # 4 rounded corners starting from back-left (-X,-Z) so front (+Z) has clean continuous UV!
    corners = [
        ( ix,  iz, 0.0,            math.pi * 0.5),   # +X, +Z
        (-ix,  iz, math.pi * 0.5,  math.pi),         # -X, +Z
        (-ix, -iz, math.pi,        math.pi * 1.5),   # -X, -Z
        ( ix, -iz, math.pi * 1.5,  math.tau),        # +X, -Z
    ]
    for cx, cz, a0, a1 in corners:
        for k in range(segs_corner + 1):
            a = a0 + (a1 - a0) * (k / float(segs_corner))
            ring_2d.append((cx + math.cos(a) * rs, cz + math.sin(a) * rs))
    # Close loop
    ring_2d.append(ring_2d[0])
    n_ring = len(ring_2d)

    # Vertical levels from top (+hy) down to bottom (-hy)
    levels = []
    if rt > 1e-4:
        levels.append((+hy, 1.0 - (rt / max(hx, hz)) * 0.85))
        levels.append((+hy - rt * 0.35, 1.0 - (rt / max(hx, hz)) * 0.25))
        levels.append((+hy - rt, 1.0))
    else:
        # Flush zero-bevel mating top face!
        levels.append((+hy, 1.0))

    levels.append((0.0, 1.0))

    if rb > 1e-4:
        levels.append((-hy + rb, 1.0))
        levels.append((-hy + rb * 0.35, 1.0 - (rb / max(hx, hz)) * 0.25))
        levels.append((-hy, 1.0 - (rb / max(hx, hz)) * 0.85))
    else:
        # Flush zero-bevel mating bottom face!
        levels.append((-hy, 1.0))

    positions, normals, uvs, indices = [], [], [], []
    # Compute cumulative arc-length along perimeter for undistorted plaid/cloth UVs
    arc = [0.0]
    for i in range(1, n_ring):
        dx = ring_2d[i][0] - ring_2d[i - 1][0]
        dz = ring_2d[i][1] - ring_2d[i - 1][1]
        arc.append(arc[-1] + math.hypot(dx, dz))
    perim = max(1e-5, arc[-1])

    for y, sc in levels:
        t_y = clamp((hy - y) / max(1e-5, sy), 0.0, 1.0)
        v_uv = v_uv_top + (v_uv_bot - v_uv_top) * t_y
        for si, (px, pz) in enumerate(ring_2d):
            positions.append((px * sc, y, pz * sc))
            normals.append((0.0, 0.0, 1.0))
            uvs.append(((arc[si] / perim) * 2.0, v_uv))

    n_lv = len(levels)
    for ri in range(n_lv - 1):
        for si in range(n_ring - 1):
            a = ri * n_ring + si
            b = a + 1
            c = a + n_ring + 1
            d = a + n_ring
            # ring_2d winds CCW from +Y (+X -> +Z -> -X -> -Z), levels descend +Y -> -Y:
            # outward CCW is a -> d -> c -> b (wait: check cross((d-a), (b-a))!
            # d-a = (0, -dy, 0), b-a = (-dx, 0, +dz) at (+X,+Z) => cross = (-dy*dz, 0, -dy*dx) -> inward!
            # Therefore outward CCW is a -> b -> c, a -> c -> d!
            indices.extend([a, b, c, a, c, d])

    # Top flat cap (+Y): ring_2d winds CW from +Y, so outward (+Y) CCW is top_c -> si+1 -> si!
    top_c = len(positions)
    positions.append((0.0, +hy, 0.0))
    normals.append((0.0, 1.0, 0.0))
    uvs.append((0.5, v_uv_top))
    top_start = len(positions)
    sc_t = levels[0][1]
    for si, (px, pz) in enumerate(ring_2d):
        positions.append((px * sc_t, +hy, pz * sc_t))
        normals.append((0.0, 1.0, 0.0))
        uvs.append((0.5 + px / max(0.01, sx), 0.5 + pz / max(0.01, sz)))
    for si in range(n_ring - 1):
        indices.extend([top_c, top_start + si + 1, top_start + si])

    # Bottom flat cap (-Y): outward (-Y) CCW is bot_c -> si -> si+1!
    bot_c = len(positions)
    positions.append((0.0, -hy, 0.0))
    normals.append((0.0, -1.0, 0.0))
    uvs.append((0.5, v_uv_bot))
    bot_start = len(positions)
    sc_b = levels[-1][1]
    for si, (px, pz) in enumerate(ring_2d):
        positions.append((px * sc_b, -hy, pz * sc_b))
        normals.append((0.0, -1.0, 0.0))
        uvs.append((0.5 + px / max(0.01, sx), 0.5 + pz / max(0.01, sz)))
    for si in range(n_ring - 1):
        indices.extend([bot_c, bot_start + si, bot_start + si + 1])

    md = MeshData(positions, normals, uvs, indices)
    md.recompute_smooth_normals()
    return md


def make_hidden_hinge_bridge(radius, width_x, segs=20):
    """
    Recessed horizontal X-axis hinge cylinder tucked STRICTLY INSIDE the blocky limb
    cross-section (`radius = half_depth - 0.015`, `width_x = limb_width - 0.04`).
    - 100% INVISIBLE at 0 deg straight arm/leg (never bulges outside like v9 joint balls!).
    - On 60-115 deg elbow/knee bends, cleanly closes the outer wedge without any hollow gap!
    """
    # Build cylinder along Y then rotate 90 deg around Z so axis aligns along X (the bend hinge!)
    md = make_cylinder(radius, radius, width_x, segs=segs, bevel=0.03)
    rot_pos = [(-y, x, z) for (x, y, z) in md.positions]
    rot_nrm = [(-ny, nx, nz) for (nx, ny, nz) in md.normals]
    return MeshData(rot_pos, rot_nrm, md.uvs, md.indices)


# =============================================================================
# 3. SCULPTED BLOCKY-STYLIZED 3D SHOES (EXACT GROUND-ZERO minY == 0.0000!)
# =============================================================================

def _shoe_outline_pt(ang, w_half, z_heel, z_toe, arch_pinch=0.05):
    """Chunky blocky-stylized sneaker/boot footprint contour (clean rounded front toe + heel)."""
    ca, sa = math.cos(ang), math.sin(ang)
    if sa >= 0.0:
        z = sa * z_toe
        taper = 1.0 - 0.14 * (sa ** 2.4) - arch_pinch * math.sin(sa * math.pi)
        x = (1.0 if ca >= 0 else -1.0) * (abs(ca) ** 0.70) * w_half * taper
    else:
        z = sa * abs(z_heel)
        taper = 0.94 - 0.08 * ((-sa) ** 2.0)
        x = (1.0 if ca >= 0 else -1.0) * (abs(ca) ** 0.72) * w_half * taper
    return x, z


def make_contoured_shoe_sole(w_half=0.50, z_heel=-0.46, z_toe=0.78, y_bot=-0.28, sole_h=0.12,
                             toe_bump=0.055, heel_notch=False, segs=28):
    """Chunky contoured 3D outsole sitting at exact y_bot = -0.28 (world minY == 0.0000!)."""
    ring_levels = [
        (y_bot,                 0.95, 0.0),
        (y_bot + 0.020,         1.00, 0.0),
        (y_bot + sole_h * 0.68, 1.01, 0.0),
        (y_bot + sole_h,        0.99, toe_bump),
    ]
    positions, uvs, indices = [], [], []
    stride = segs + 1

    for ri, (y_base, sc, bump) in enumerate(ring_levels):
        v_uv = ri / float(len(ring_levels) - 1)
        for si in range(stride):
            ang = (si / float(segs)) * math.tau
            x, z = _shoe_outline_pt(ang, w_half * sc, z_heel * sc, z_toe * sc)
            toe_f = clamp((z - 0.42) / 0.36, 0.0, 1.0)
            y = y_base + bump * (toe_f ** 1.8)
            if heel_notch and ri == 0 and (-0.08 < z < 0.16):
                y = y_bot + 0.028 * math.sin(((z + 0.08) / 0.24) * math.pi)
            positions.append((x, y, z))
            uvs.append((si / float(segs), v_uv))

    # Rings ascend y_bot -> y_top while ang=(cos,sin) runs CW around +Y => outward CCW is (a, d, c), (a, c, b)!
    for ri in range(len(ring_levels) - 1):
        for si in range(segs):
            a = ri * stride + si
            b = a + 1
            c = a + stride + 1
            d = a + stride
            indices.extend([a, d, c, a, c, b])

    # Flat bottom cap (-Y outward: bot_c -> si -> si+1)
    bot_c = len(positions)
    positions.append((0.0, y_bot, (z_toe + z_heel) * 0.3))
    uvs.append((0.5, 0.5))
    for si in range(segs):
        indices.extend([bot_c, si, si + 1])

    # Top cap (+Y outward: top_c -> si+1 -> si)
    top_c = len(positions)
    positions.append((0.0, y_bot + sole_h, (z_toe + z_heel) * 0.3))
    uvs.append((0.5, 0.5))
    top_ring = (len(ring_levels) - 1) * stride
    for si in range(segs):
        indices.extend([top_c, top_ring + si + 1, top_ring + si])

    md = MeshData(positions, [(0, 1, 0)] * len(positions), uvs, indices)
    md.recompute_smooth_normals()
    return md


def make_sculpted_shoe_upper(w_half=0.475, z_heel=-0.43, z_toe=0.73, y_base=-0.175,
                             collar_h=0.40, toe_h=0.18, boot_tall=0.0, segs=28):
    """Chunky blocky-stylized 3D shoe upper: domed toe box + instep vamp + padded ankle collar."""
    h_col = collar_h + boot_tall
    levels = [
        (1.00, z_heel,        z_toe,        y_base,                y_base),
        (0.99, z_heel * 0.99, z_toe * 0.98, y_base + 0.09,         y_base + toe_h * 0.56),
        (0.96, z_heel * 0.96, z_toe * 0.88, y_base + 0.18,         y_base + toe_h * 0.98),
        (0.93, z_heel * 0.93, z_toe * 0.62, y_base + 0.27,         y_base + toe_h + 0.08),
        (0.90, z_heel * 0.90, z_toe * 0.45, y_base + h_col * 0.82, y_base + toe_h + 0.16 + boot_tall * 0.5),
        (0.92, z_heel * 0.90, z_toe * 0.43, y_base + h_col,        y_base + h_col - 0.03),
        (0.74, z_heel * 0.72, z_toe * 0.30, y_base + h_col - 0.04, y_base + h_col - 0.06),
    ]
    positions, uvs, indices = [], [], []
    stride = segs + 1

    for ri, (sx, zh, zt, yh, yt) in enumerate(levels):
        v_uv = ri / float(len(levels) - 1)
        for si in range(stride):
            ang = (si / float(segs)) * math.tau
            x, z = _shoe_outline_pt(ang, w_half * sx, zh, zt, arch_pinch=0.04)
            fz = clamp((z - zh) / max(1e-4, zt - zh), 0.0, 1.0)
            y = yh * (1.0 - fz) + yt * fz
            arch_dome = (1.0 - clamp(abs(x) / max(0.05, w_half * sx), 0.0, 1.0) ** 2) * 0.045 * (1.0 - abs(v_uv - 0.45))
            positions.append((x, y + arch_dome, z))
            uvs.append((si / float(segs), v_uv))

    # Rings ascend y_base -> collar while ang=(cos,sin) runs CW around +Y => outward CCW is (a, d, c), (a, c, b)!
    for ri in range(len(levels) - 1):
        for si in range(segs):
            a = ri * stride + si
            b = a + 1
            c = a + stride + 1
            d = a + stride
            indices.extend([a, d, c, a, c, b])

    # Top collar inner cap (+Y outward: top_c -> si+1 -> si)
    top_c = len(positions)
    positions.append((0.0, y_base + h_col - 0.06, 0.02))
    uvs.append((0.5, 0.5))
    top_ring = (len(levels) - 1) * stride
    for si in range(segs):
        indices.extend([top_c, top_ring + si + 1, top_ring + si])

    # Bottom cap (-Y outward: bot_c -> si -> si+1)
    bot_c = len(positions)
    positions.append((0.0, y_base, 0.10))
    uvs.append((0.5, 0.5))
    for si in range(segs):
        indices.extend([bot_c, si, si + 1])

    md = MeshData(positions, [(0, 1, 0)] * len(positions), uvs, indices)
    md.recompute_smooth_normals()
    return md


def build_sculpted_shoe_assembly(gb, name, ankle_node, side_name, style, mats):
    """Attach a chunky sculpted blocky-stylized 3D shoe onto Ankle_<L|R> (exact minY == 0.0000!)."""
    m_upper = mats["upper"]
    m_sole = mats["sole"]
    m_accent = mats.get("accent", m_sole)
    m_trim = mats.get("trim", m_upper)

    if style == "sneaker":
        sole_md = make_contoured_shoe_sole(0.51, -0.45, 0.78, y_bot=-0.28, sole_h=0.12, toe_bump=0.055)
        upper_md = make_sculpted_shoe_upper(0.48, -0.42, 0.73, y_base=-0.175, collar_h=0.39, toe_h=0.18)
        gb.add_node(f"{name}_Sole_{side_name}", parent=ankle_node, mesh_idx=gb.add_mesh(f"{name}_SoleGeo_{side_name}", sole_md, m_sole))
        gb.add_node(f"{name}_Shoe_{side_name}", parent=ankle_node, mesh_idx=gb.add_mesh(f"{name}_ShoeGeo_{side_name}", upper_md, m_upper))
        collar = gb.add_mesh(f"{name}_CollarGeo_{side_name}", make_torus(0.38, 0.08, 22, 10, squash_y=0.95), m_accent)
        gb.add_node(f"{name}_ShoeCollar_{side_name}", parent=ankle_node, mesh_idx=collar, translation=(0.0, 0.20, -0.02))
        tongue = gb.add_mesh(f"{name}_TongueGeo_{side_name}", make_beveled_box(0.44, 0.25, 0.11, 0.04, 2), m_upper)
        gb.add_node(f"{name}_ShoeTongue_{side_name}", parent=ankle_node, mesh_idx=tongue, translation=(0.0, 0.14, 0.24), rotation_euler=(-0.48, 0.0, 0.0))
        lace_geo = gb.add_mesh(f"{name}_LaceGeo_{side_name}", make_beveled_box(0.46, 0.038, 0.058, 0.014, 2), m_trim)
        for li, (ly, lz) in enumerate(((0.02, 0.45), (0.068, 0.37), (0.115, 0.29), (0.16, 0.22))):
            gb.add_node(f"{name}_Lace_{side_name}_{li}", parent=ankle_node, mesh_idx=lace_geo, translation=(0.0, ly, lz), rotation_euler=(-0.38, 0.0, 0.0))
        # Side crimson racing stripe hugging sneaker flank flush (never sticking past heel!)
        stripe_geo = gb.add_mesh(f"{name}_StripeGeo_{side_name}", make_beveled_box(0.045, 0.075, 0.38, 0.014, 2), m_accent)
        gb.add_node(f"{name}_StripeOut_{side_name}", parent=ankle_node, mesh_idx=stripe_geo, translation=(0.435, -0.055, 0.14), rotation_euler=(0.06, 0.0, 0.0))
        gb.add_node(f"{name}_StripeIn_{side_name}", parent=ankle_node, mesh_idx=stripe_geo, translation=(-0.435, -0.055, 0.14), rotation_euler=(0.06, 0.0, 0.0))
        tab_geo = gb.add_mesh(f"{name}_HeelTabGeo_{side_name}", make_beveled_box(0.16, 0.11, 0.06, 0.02, 2), m_accent)
        gb.add_node(f"{name}_HeelTab_{side_name}", parent=ankle_node, mesh_idx=tab_geo, translation=(0.0, 0.16, -0.39), rotation_euler=(0.25, 0.0, 0.0))

    elif style == "royal_boot":
        sole_md = make_contoured_shoe_sole(0.50, -0.45, 0.79, y_bot=-0.28, sole_h=0.115, toe_bump=0.03, heel_notch=True)
        upper_md = make_sculpted_shoe_upper(0.47, -0.42, 0.74, y_base=-0.18, collar_h=0.35, toe_h=0.165, boot_tall=0.04)
        gb.add_node(f"{name}_Sole_{side_name}", parent=ankle_node, mesh_idx=gb.add_mesh(f"{name}_SoleGeo_{side_name}", sole_md, m_sole))
        gb.add_node(f"{name}_Shoe_{side_name}", parent=ankle_node, mesh_idx=gb.add_mesh(f"{name}_ShoeGeo_{side_name}", upper_md, m_upper))
        cuff = gb.add_mesh(f"{name}_BootCuffGeo_{side_name}", make_torus(0.39, 0.048, 22, 10), m_accent)
        gb.add_node(f"{name}_BootCuff_{side_name}", parent=ankle_node, mesh_idx=cuff, translation=(0.0, 0.14, -0.02))
        strap = gb.add_mesh(f"{name}_BootStrapGeo_{side_name}", make_beveled_box(0.84, 0.085, 0.12, 0.025, 2), m_trim)
        gb.add_node(f"{name}_BootStrap_{side_name}", parent=ankle_node, mesh_idx=strap, translation=(0.0, 0.04, 0.24), rotation_euler=(-0.32, 0.0, 0.0))
        bkl = gb.add_mesh(f"{name}_BootBklGeo_{side_name}", make_beveled_box(0.16, 0.12, 0.13, 0.025, 2), m_accent)
        sx = -0.42 if side_name == "L" else 0.42
        gb.add_node(f"{name}_BootBkl_{side_name}", parent=ankle_node, mesh_idx=bkl, translation=(sx, 0.04, 0.22))

    elif style == "velvet_heel":
        sole_md = make_contoured_shoe_sole(0.46, -0.42, 0.73, y_bot=-0.28, sole_h=0.10, toe_bump=0.02, heel_notch=True)
        upper_md = make_sculpted_shoe_upper(0.44, -0.39, 0.69, y_base=-0.19, collar_h=0.34, toe_h=0.15, boot_tall=0.02)
        gb.add_node(f"{name}_Sole_{side_name}", parent=ankle_node, mesh_idx=gb.add_mesh(f"{name}_SoleGeo_{side_name}", sole_md, m_sole))
        gb.add_node(f"{name}_Shoe_{side_name}", parent=ankle_node, mesh_idx=gb.add_mesh(f"{name}_ShoeGeo_{side_name}", upper_md, m_upper))
        strap = gb.add_mesh(f"{name}_HeelStrapGeo_{side_name}", make_torus(0.36, 0.044, 22, 10), m_accent)
        gb.add_node(f"{name}_HeelStrap_{side_name}", parent=ankle_node, mesh_idx=strap, translation=(0.0, 0.12, 0.0))
        clasp = gb.add_mesh(f"{name}_HeelPearlGeo_{side_name}", make_beveled_box(0.12, 0.12, 0.12, 0.054, 3), m_trim)
        sx = -0.39 if side_name == "L" else 0.39
        gb.add_node(f"{name}_HeelPearl_{side_name}", parent=ankle_node, mesh_idx=clasp, translation=(sx, 0.12, 0.04))

    else:  # 'work_boot' (Tom)
        sole_md = make_contoured_shoe_sole(0.51, -0.46, 0.77, y_bot=-0.28, sole_h=0.125, toe_bump=0.04, heel_notch=True)
        upper_md = make_sculpted_shoe_upper(0.485, -0.43, 0.73, y_base=-0.165, collar_h=0.35, toe_h=0.19, boot_tall=0.04)
        gb.add_node(f"{name}_Sole_{side_name}", parent=ankle_node, mesh_idx=gb.add_mesh(f"{name}_SoleGeo_{side_name}", sole_md, m_sole))
        gb.add_node(f"{name}_Shoe_{side_name}", parent=ankle_node, mesh_idx=gb.add_mesh(f"{name}_ShoeGeo_{side_name}", upper_md, m_upper))
        collar = gb.add_mesh(f"{name}_WorkCollarGeo_{side_name}", make_torus(0.39, 0.068, 22, 10), m_accent)
        gb.add_node(f"{name}_WorkCollar_{side_name}", parent=ankle_node, mesh_idx=collar, translation=(0.0, 0.14, -0.02))
        lace_geo = gb.add_mesh(f"{name}_WorkLaceGeo_{side_name}", make_beveled_box(0.42, 0.038, 0.055, 0.014, 2), m_trim)
        for li, (ly, lz) in enumerate(((0.01, 0.44), (0.065, 0.35), (0.12, 0.27))):
            gb.add_node(f"{name}_WorkLace_{side_name}_{li}", parent=ankle_node, mesh_idx=lace_geo, translation=(0.0, ly, lz), rotation_euler=(-0.36, 0.0, 0.0))


# =============================================================================
# 4. RESHAPED CLEANER LAYERED ANIME HAIR (ZERO RAW EGG SCALP / SPIKES!)
# =============================================================================

def make_recessed_hair_liner(rx=0.77, ry=0.61, rz=0.74, face_clamp_z=0.06, face_clamp_y=0.34, temple_wrap=0.38):
    """Tight dark-root inner skull liner hugging outside HeadMesh corners while staying under outer ribbons."""
    verts, faces = make_icosphere(subdivisions=3)
    molded, uvs = [], []
    for vx, vy, vz in verts:
        ax = abs(vx)
        t_side = clamp((ax - 0.58) / 0.34, 0.0, 1.0)
        t_sm = t_side * t_side * (3.0 - 2.0 * t_side)
        max_z = face_clamp_z + temple_wrap * t_sm
        if vz > max_z and vy < face_clamp_y:
            bl = clamp((face_clamp_y - vy) / 0.16, 0.0, 1.0)
            vz = vz * (1.0 - bl) + max_z * bl
        molded.append((vx * rx, vy * ry, vz * rz))
        uvs.append((0.5 + 0.5 * vx, 0.10))
    indices = [idx for tri in faces for idx in tri]
    md = MeshData(molded, [(0, 1, 0)] * len(molded), uvs, indices)
    md.recompute_smooth_normals()
    return md


def make_sculpted_hair_ribbon(pts_xyzr, twist_rad=0.0, segs_per_span=8,
                              width_scale=1.0, thick_scale=1.0, camber=0.032):
    """Smooth 12-point cambered crescent hair ribbon (eliminates coarse 4-point diamond prisms!)."""
    samples = catmull_rom_4d(pts_xyzr, segs_per_span=segs_per_span)
    n = len(samples)
    head_center = (0.0, 0.68, -0.04)

    w = 0.145 * width_scale
    t_out = 0.072 * thick_scale
    t_in = 0.026 * thick_scale
    profile = []
    for k in range(7):
        s = -1.0 + 2.0 * (k / 6.0)
        pu = s * w
        dome = math.cos(s * math.pi * 0.5)
        ridge = ((1.0 - abs(s)) ** 1.8) * 0.25
        pv = t_out * (dome * 0.85 + ridge) - camber * (s * s)
        profile.append((pu, pv, k / 6.0))
    for k in range(5):
        s = 0.72 - 1.44 * (k / 4.0)
        pu = s * w
        dome = math.cos(s * math.pi * 0.5)
        pv = -t_in * (0.45 + 0.55 * dome) - camber * (s * s)
        profile.append((pu, pv, 0.5 + 0.5 * s))

    n_prof = len(profile)
    positions, uvs, indices = [], [], []
    prev_out = None

    for i, (px, py, pz, rad) in enumerate(samples):
        if i == 0:
            tang = v_norm(v_sub(samples[1][:3], samples[0][:3]))
        elif i == n - 1:
            tang = v_norm(v_sub(samples[-1][:3], samples[-2][:3]))
        else:
            tang = v_norm(v_sub(samples[i + 1][:3], samples[i - 1][:3]))

        radial = v_sub((px, py, pz), head_center)
        out = v_sub(radial, v_mul(tang, v_dot(radial, tang)))
        if v_len(out) < 1e-4:
            out = prev_out if prev_out is not None else (0.0, 0.0, 1.0)
            out = v_sub(out, v_mul(tang, v_dot(out, tang)))
        out = v_norm(out)
        if prev_out is not None and v_dot(out, prev_out) < 0.0:
            out = v_mul(out, -1.0)
        prev_out = out

        side = v_norm(v_cross(tang, out))
        out = v_norm(v_cross(side, tang))

        v_coord = i / float(max(1, n - 1))
        tw = twist_rad * (0.25 + 0.75 * v_coord)
        ct_i, st_i = math.cos(tw), math.sin(tw)
        side_r = v_add(v_mul(side, ct_i), v_mul(out, st_i))
        out_r = v_sub(v_mul(out, ct_i), v_mul(side, st_i))

        tip_thin = 1.0 - 0.45 * (v_coord ** 1.6)
        for pu, pv, u_prof in profile:
            off = v_add(v_mul(side_r, pu * rad), v_mul(out_r, pv * rad * tip_thin))
            positions.append(v_add((px, py, pz), off))
            uvs.append((u_prof, v_coord))

    for i in range(n - 1):
        r0, r1 = i * n_prof, (i + 1) * n_prof
        for j in range(n_prof):
            jn = (j + 1) % n_prof
            indices.extend([r0 + j, r0 + jn, r1 + jn, r0 + j, r1 + jn, r1 + j])

    root_idx = len(positions)
    positions.append(samples[0][:3])
    uvs.append((0.5, 0.0))
    for j in range(n_prof):
        indices.extend([root_idx, (j + 1) % n_prof, j])

    last_t = v_norm(v_sub(samples[-1][:3], samples[-2][:3]))
    tip_idx = len(positions)
    positions.append(v_add(samples[-1][:3], v_mul(last_t, 0.042)))
    uvs.append((0.5, 1.0))
    last_ring = (n - 1) * n_prof
    for j in range(n_prof):
        indices.extend([tip_idx, last_ring + j, last_ring + (j + 1) % n_prof])

    md = MeshData(positions, [(0, 1, 0)] * len(positions), uvs, indices)
    md.recompute_smooth_normals()
    return md


def add_ribbon(gb, name, pts, mat, parent, twist_rad=0.0, width_scale=1.0, thick_scale=1.0):
    md = make_sculpted_hair_ribbon(pts, twist_rad=twist_rad, width_scale=width_scale, thick_scale=thick_scale)
    return gb.add_node(name, parent=parent, mesh_idx=gb.add_mesh(name, md, mat))


def _hshift(pts, dy=-0.06):
    return [(x, y + dy, z, r) for x, y, z, r in pts]


# =============================================================================
# 5. BASE v10 CRISP BLOCKY HUMANOID (1-PIECE TORSO + HIDDEN OVERLAPPING JOINTS!)
# =============================================================================

def build_base_v10_blocky_humanoid(
    gb, name, skin_255, face_path,
    torso_mat, sleeve_mat, pants_mat, shoe_style, shoe_mats,
    tall=1.0, shoulder_w=1.0,
):
    """
    Crisp classic Roblox blocky 19-pivot character with ZERO SkinnedMesh:
      - ONE solid beveled blocky Torso (`TorsoSolid` on LowerTorso) -> ZERO horizontal waist cut!
      - Rigid blocky Arms (0.82x0.82 matched) & Legs (0.88x0.88 matched) with FLUSH ZERO-BEVEL
        mating ends + continuous top-to-bottom UVs -> ZERO elbow/knee ring cut at rest!
      - Recessed horizontal axis `HiddenHinge` cores tucked strictly INSIDE limbs (100% invisible
        at rest, cleanly bridging outer crease on 60-115 deg bends, ZERO bulging spheres!).
      - Real sculpted blocky-stylized 3D Shoes (exact minY == 0.0000!).
    """
    m_skin = gb.add_material(f"{name}_Skin", skin_255, roughness=0.46)
    face_png = load_face_png_on_skin(face_path, skin_255, size=512)
    face_tex = gb.add_image_texture(f"{name}_FaceTex", face_png, clamp_edge=True)
    m_face = gb.add_material(f"{name}_HeadFace", roughness=0.42, tex_idx=face_tex)

    root = gb.add_node(name, scale=(1.0, tall, 1.0) if abs(tall - 1.0) > 1e-4 else None)

    # --- PELVIS -> 1-PIECE SOLID BLOCKY TORSO (ZERO WAIST CUT!) ---
    pelvis = gb.add_node(f"{name}_Pelvis", parent=root, translation=(0.0, 2.00, 0.0))
    lower_torso = gb.add_node(f"{name}_LowerTorso", parent=pelvis, translation=(0.0, 0.02, 0.0))

    # ONE single crisp beveled Roblox torso block (Y = 0.00..2.02 in LowerTorso = 2.02..4.04 world!)
    solid_torso_md = make_beveled_box(2.00 * shoulder_w, 2.02, 1.04, bevel=0.11, segs=3, box_uv=True)
    solid_torso_m = gb.add_mesh(f"{name}_TorsoSolidGeo", solid_torso_md, torso_mat)
    gb.add_node(f"{name}_TorsoSolid", parent=lower_torso, mesh_idx=solid_torso_m, translation=(0.0, 1.01, 0.0))

    # Subtle recessed hip-seat block strictly tucked inside top of legs (prevents groin gap when sitting/kicking)
    hip_core = gb.add_mesh(f"{name}_HiddenHinge_PelvisGeo", make_beveled_box(1.76 * shoulder_w, 0.34, 0.88, bevel=0.12, segs=2, box_uv=True), pants_mat)
    gb.add_node(f"{name}_HiddenHinge_Pelvis", parent=pelvis, mesh_idx=hip_core, translation=(0.0, -0.02, 0.0))

    # UpperTorso stays as exact hierarchy anchor at Y=+0.90 (for shoulders, neck, V-neck, cape)
    upper_torso = gb.add_node(f"{name}_UpperTorso", parent=lower_torso, translation=(0.0, 0.90, 0.0))

    # --- NECK -> HEAD ---
    neck = gb.add_node(f"{name}_Neck", parent=upper_torso, translation=(0.0, 1.10, 0.0))
    neck_mesh = gb.add_mesh(f"{name}_NeckGeo", make_cylinder(0.30, 0.32, 0.34, segs=20, bevel=0.04), m_skin)
    gb.add_node(f"{name}_NeckMesh", parent=neck, mesh_idx=neck_mesh, translation=(0.0, 0.07, 0.0))

    head = gb.add_node(f"{name}_Head", parent=neck, translation=(0.0, 0.10, 0.0))
    head_mesh = gb.add_mesh(f"{name}_HeadGeo", make_beveled_box(1.38, 1.32, 1.30, bevel=0.22, segs=4, front_face_uv=True), m_face)
    gb.add_node(f"{name}_HeadMesh", parent=head, mesh_idx=head_mesh, translation=(0.0, 0.62, 0.0))
    gb.add_node(f"{name}_CrownSocket", parent=head, translation=(0.0, 1.24, 0.0))

    # --- RIGID BLOCKY ARMS (FLUSH ZERO-BEVEL ELBOW MATE + RECESSED HIDDEN HINGES!) ---
    # UpperArm: flush at bottom (y=-0.78), rounded at top shoulder (y=+0.34) -> height=1.12, center=-0.22
    # Forearm:  flush at top (y=0.00), beveled sleeve cuff at bottom (y=-0.74) -> height=0.76, center=-0.37 (0.02 overlap!)
    ua_geo = gb.add_mesh(f"{name}_UABlockGeo", make_flush_blocky_segment(0.82, 1.10, 0.82, bevel_side=0.10, bevel_top=0.10, bevel_bot=0.0, v_uv_top=0.0, v_uv_bot=0.58), sleeve_mat)
    fa_geo = gb.add_mesh(f"{name}_FABlockGeo", make_flush_blocky_segment(0.82, 0.76, 0.82, bevel_side=0.10, bevel_top=0.0, bevel_bot=0.07, v_uv_top=0.58, v_uv_bot=1.0), sleeve_mat)
    # Recessed hidden hinge cores (radius 0.39 < 0.41 half-width => 100% invisible at rest!)
    el_hinge = gb.add_mesh(f"{name}_HiddenHinge_ElbowGeo", make_hidden_hinge_bridge(0.392, 0.74), sleeve_mat)
    sh_hinge = gb.add_mesh(f"{name}_HiddenHinge_ShGeo", make_hidden_hinge_bridge(0.36, 0.56), sleeve_mat)
    wr_stub  = gb.add_mesh(f"{name}_HiddenHinge_WrGeo", make_cylinder(0.28, 0.28, 0.24, segs=16, bevel=0.04), m_skin)
    palm_geo = gb.add_mesh(f"{name}_HandGeo", make_beveled_box(0.68, 0.44, 0.66, bevel=0.12, segs=3), m_skin)
    thumb_geo = gb.add_mesh(f"{name}_ThumbGeo", make_beveled_box(0.22, 0.24, 0.24, bevel=0.07, segs=2), m_skin)

    arms = {}
    sh_x = 1.00 * shoulder_w + 0.42  # Crisp Roblox arm alignment flush beside torso!
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        sh = gb.add_node(f"{name}_Shoulder_{sname}", parent=upper_torso, translation=(side * sh_x, 0.84, 0.0))
        gb.add_node(f"{name}_HiddenHinge_Sh_{sname}", parent=sh, mesh_idx=sh_hinge, translation=(-side * 0.22, 0.0, 0.0))
        gb.add_node(f"{name}_UpperArm_{sname}", parent=sh, mesh_idx=ua_geo, translation=(0.0, -0.23, 0.0))

        el = gb.add_node(f"{name}_Elbow_{sname}", parent=sh, translation=(0.0, -0.78, 0.0))
        gb.add_node(f"{name}_HiddenHinge_El_{sname}", parent=el, mesh_idx=el_hinge, translation=(0.0, 0.0, 0.0))
        gb.add_node(f"{name}_Forearm_{sname}", parent=el, mesh_idx=fa_geo, translation=(0.0, -0.37, 0.0))

        wr = gb.add_node(f"{name}_Wrist_{sname}", parent=el, translation=(0.0, -0.74, 0.0))
        gb.add_node(f"{name}_HiddenHinge_Wr_{sname}", parent=wr, mesh_idx=wr_stub, translation=(0.0, 0.04, 0.0))
        gb.add_node(f"{name}_Hand_{sname}", parent=wr, mesh_idx=palm_geo, translation=(0.0, -0.19, 0.0))
        gb.add_node(f"{name}_Thumb_{sname}", parent=wr, mesh_idx=thumb_geo, translation=(-side * 0.27, -0.16, 0.16), rotation_euler=(0.0, 0.0, side * 0.32))
        hs = gb.add_node(f"{name}_HandSocket_{sname}", parent=wr, translation=(0.0, -0.22, 0.18))
        arms[sname] = {"shoulder": sh, "elbow": el, "wrist": wr, "socket": hs}

    # --- RIGID BLOCKY LEGS (FLUSH ZERO-BEVEL KNEE MATE + RECESSED HIDDEN HINGES + SCULPTED 3D SHOES!) ---
    # Thigh: top=+0.12 (tucked under solid torso hem!), bottom=-0.88 (flush!) -> height=1.00, center=-0.38
    # Shin:  top=+0.01 (flush overlap!), bottom=-0.68 (meets top of sculpted 3D shoe collar cleanly so laces/tongues shine!) -> height=0.69, center=-0.335
    th_geo  = gb.add_mesh(f"{name}_ThBlockGeo",  make_flush_blocky_segment(0.88, 1.00, 0.88, bevel_side=0.10, bevel_top=0.08, bevel_bot=0.0, v_uv_top=0.0, v_uv_bot=0.58), pants_mat)
    shn_geo = gb.add_mesh(f"{name}_ShnBlockGeo", make_flush_blocky_segment(0.88, 0.69, 0.88, bevel_side=0.10, bevel_top=0.0, bevel_bot=0.06, v_uv_top=0.58, v_uv_bot=1.0), pants_mat)
    kn_hinge = gb.add_mesh(f"{name}_HiddenHinge_KneeGeo", make_hidden_hinge_bridge(0.422, 0.80), pants_mat)

    legs = {}
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        hip = gb.add_node(f"{name}_Hip_{sname}", parent=pelvis, translation=(side * 0.48, 0.0, 0.0))
        gb.add_node(f"{name}_Thigh_{sname}", parent=hip, mesh_idx=th_geo, translation=(0.0, -0.38, 0.0))

        kn = gb.add_node(f"{name}_Knee_{sname}", parent=hip, translation=(0.0, -0.88, 0.0))
        gb.add_node(f"{name}_HiddenHinge_Kn_{sname}", parent=kn, mesh_idx=kn_hinge, translation=(0.0, 0.0, 0.0))
        gb.add_node(f"{name}_Shin_{sname}", parent=kn, mesh_idx=shn_geo, translation=(0.0, -0.335, 0.0))

        ank = gb.add_node(f"{name}_Ankle_{sname}", parent=kn, translation=(0.0, -0.84, 0.0))
        build_sculpted_shoe_assembly(gb, name, ank, sname, shoe_style, shoe_mats)
        legs[sname] = {"hip": hip, "knee": kn, "ankle": ank}

    return {
        "root": root, "pelvis": pelvis, "lower_torso": lower_torso, "upper_torso": upper_torso,
        "neck": neck, "head": head, "arms": arms, "legs": legs, "m_skin": m_skin,
    }


# =============================================================================
# 6. CAST CHARACTERS (CRISP BLOCKY v10 + SCULPTED 3D SHOES + CLEAN LAYERED HAIR!)
# =============================================================================

def export_gary_v10():
    name = "Gary_v10"
    gb = GLBBuilder(name)

    card_path = os.path.join(TEX_MAIN, "gary_cardigan_1024.png")
    denim_path = os.path.join(TEX_MAIN, "gary_denim_1024.png")
    m_card = (
        gb.add_material(f"{name}_Cardigan", roughness=0.72, tex_idx=gb.add_image_texture(f"{name}_CardTex", load_resized_png(card_path, 512)))
        if os.path.isfile(card_path)
        else gb.add_material(f"{name}_Cardigan", (226, 232, 240), roughness=0.72)
    )
    m_denim = (
        gb.add_material(f"{name}_Denim", roughness=0.78, tex_idx=gb.add_image_texture(f"{name}_DenimTex", load_resized_png(denim_path, 512)))
        if os.path.isfile(denim_path)
        else gb.add_material(f"{name}_Denim", (44, 52, 68), roughness=0.78)
    )
    m_white = gb.add_material(f"{name}_White", (250, 250, 254), roughness=0.50)
    m_btn   = gb.add_material(f"{name}_Btn", (62, 46, 36), roughness=0.42)
    m_scarf = gb.add_material(f"{name}_RedScarf", (214, 34, 46), roughness=0.64)

    m_snk_up   = gb.add_material(f"{name}_SneakerWhite", (246, 247, 252), roughness=0.38)
    m_snk_sole = gb.add_material(f"{name}_SneakerCrimson", (214, 42, 54), roughness=0.52)
    m_snk_lace = gb.add_material(f"{name}_SneakerLace", (214, 220, 232), roughness=0.58)

    hair_png = make_anime_hair_texture((184, 134, 58), (242, 200, 114), (255, 238, 178), (212, 162, 78), seed=10)
    m_hair_main = gb.add_material(f"{name}_HairMain", roughness=0.38, tex_idx=gb.add_image_texture(f"{name}_HairTex", hair_png, clamp_edge=True))
    hair_under_png = make_anime_hair_texture((156, 110, 46), (214, 168, 86), (242, 204, 126), (184, 136, 62), seed=11)
    m_hair_under = gb.add_material(f"{name}_HairUnder", roughness=0.44, tex_idx=gb.add_image_texture(f"{name}_HairUnderTex", hair_under_png, clamp_edge=True))
    m_hair_liner = gb.add_material(f"{name}_HairRootLiner", (164, 118, 50), roughness=0.68)

    rig = build_base_v10_blocky_humanoid(
        gb, name, (246, 204, 168), os.path.join(TEX_PART3, "gary_blind_serene.png"),
        torso_mat=m_card, sleeve_mat=m_card, pants_mat=m_denim,
        shoe_style="sneaker",
        shoe_mats={"upper": m_snk_up, "sole": m_snk_sole, "accent": m_snk_sole, "trim": m_snk_lace},
        tall=1.00, shoulder_w=1.00,
    )
    ut, lt, head = rig["upper_torso"], rig["lower_torso"], rig["head"]
    wr_l = rig["arms"]["L"]["wrist"]

    # Flush V-shirt & 3 cardigan buttons on the 1-piece solid torso!
    vneck = gb.add_mesh(f"{name}_VShirt", make_beveled_box(0.50, 0.56, 0.10, 0.025, 2), m_white)
    gb.add_node(f"{name}_VShirt", parent=ut, mesh_idx=vneck, translation=(0.0, 0.84, 0.50))
    btn_geo = gb.add_mesh(f"{name}_BtnGeo", make_cylinder(0.064, 0.064, 0.055, 14, 0.014), m_btn)
    gb.add_node(f"{name}_Btn0", parent=ut, mesh_idx=btn_geo, translation=(0.0, 0.42, 0.525), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    gb.add_node(f"{name}_Btn1", parent=lt, mesh_idx=btn_geo, translation=(0.0, 0.86, 0.525), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    gb.add_node(f"{name}_Btn2", parent=lt, mesh_idx=btn_geo, translation=(0.0, 0.44, 0.525), rotation_euler=(math.pi * 0.5, 0.0, 0.0))

    # Crimson wrist scarf + ScarfTailPivot
    scarf_wrap = gb.add_mesh(f"{name}_WristScarf", make_beveled_box(0.86, 0.22, 0.86, 0.06, 2), m_scarf)
    gb.add_node(f"{name}_WristScarf", parent=wr_l, mesh_idx=scarf_wrap, translation=(0.0, 0.10, 0.0))
    scarf_piv = gb.add_node(f"{name}_ScarfTailPivot", parent=wr_l, translation=(-0.43, 0.08, -0.06))
    scarf_tail = gb.add_mesh(f"{name}_ScarfTailGeo", make_beveled_box(0.15, 0.42, 0.085, 0.028, 2), m_scarf)
    gb.add_node(f"{name}_ScarfTail", parent=scarf_piv, mesh_idx=scarf_tail, translation=(0.0, -0.21, 0.0))

    # Reshaped 3-Layer Sculpted Anime Hair for MC Gary (ZERO raw exposed egg scalp or spikes!)
    hair = gb.add_node(f"{name}_Hair", parent=head)
    liner_geo = gb.add_mesh(f"{name}_ScalpCapGeo", make_recessed_hair_liner(0.73, 0.58, 0.70), m_hair_liner)
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=liner_geo, translation=(0.0, 0.90, -0.08))

    part = (-0.16, 1.46, 0.06)
    canopy_strands = [
        ("Canopy_RF1", [(*part, 1.65), (0.14, 1.48, 0.34, 1.78), (0.48, 1.32, 0.52, 1.50), (0.72, 0.96, 0.56, 0.85), (0.74, 0.64, 0.52, 0.14)], m_hair_main, -0.14, 1.45),
        ("Canopy_RF2", [(*part, 1.72), (0.24, 1.47, 0.16, 1.88), (0.64, 1.28, 0.22, 1.65), (0.82, 0.92, 0.16, 0.95), (0.80, 0.52, 0.08, 0.14)], m_hair_main, -0.18, 1.55),
        ("Canopy_RM1", [(*part, 1.70), (0.22, 1.46, -0.06, 1.92), (0.66, 1.24, -0.14, 1.72), (0.84, 0.84, -0.22, 1.05), (0.80, 0.42, -0.24, 0.14)], m_hair_main, -0.16, 1.58),
        ("Canopy_RB1", [(*part, 1.68), (0.18, 1.44, -0.28, 1.90), (0.58, 1.18, -0.48, 1.70), (0.72, 0.72, -0.60, 1.10), (0.66, 0.28, -0.58, 0.16)], m_hair_under, -0.10, 1.55),
        ("Canopy_BC1", [(*part, 1.70), (-0.02, 1.45, -0.34, 1.95), (0.12, 1.18, -0.68, 1.80), (0.18, 0.68, -0.78, 1.20), (0.16, 0.20, -0.72, 0.18)], m_hair_main, -0.04, 1.62),
        ("Canopy_BC2", [(*part, 1.70), (-0.22, 1.44, -0.32, 1.95), (-0.24, 1.16, -0.68, 1.80), (-0.26, 0.66, -0.78, 1.20), (-0.22, 0.20, -0.72, 0.18)], m_hair_main, 0.04, 1.62),
        ("Canopy_LB1", [(*part, 1.66), (-0.42, 1.40, -0.24, 1.85), (-0.66, 1.14, -0.46, 1.65), (-0.76, 0.68, -0.56, 1.05), (-0.70, 0.26, -0.54, 0.16)], m_hair_under, 0.12, 1.55),
        ("Canopy_LM1", [(*part, 1.66), (-0.46, 1.40, -0.02, 1.86), (-0.74, 1.18, -0.10, 1.62), (-0.84, 0.80, -0.16, 0.96), (-0.78, 0.40, -0.18, 0.14)], m_hair_main, 0.16, 1.55),
        ("Canopy_LF1", [(*part, 1.62), (-0.44, 1.41, 0.22, 1.78), (-0.68, 1.22, 0.36, 1.52), (-0.78, 0.86, 0.38, 0.88), (-0.74, 0.50, 0.34, 0.14)], m_hair_main, 0.16, 1.45),
    ]
    for lname, pts, mat, tw, ws in canopy_strands:
        add_ribbon(gb, f"{name}_{lname}", _hshift(pts), mat, hair, twist_rad=tw, width_scale=ws, thick_scale=0.92)

    front_bangs = [
        ("Bang_L3", [(-0.28, 1.44, 0.20, 1.38), (-0.58, 1.22, 0.54, 1.30), (-0.69, 0.90, 0.68, 0.88), (-0.64, 0.56, 0.68, 0.12)], m_hair_under, 0.18, 1.22),
        ("Bang_L2", [(-0.22, 1.46, 0.18, 1.42), (-0.44, 1.26, 0.60, 1.35), (-0.50, 0.98, 0.72, 0.88), (-0.44, 0.74, 0.71, 0.10)], m_hair_main, 0.12, 1.25),
        ("Bang_L1", [(-0.18, 1.47, 0.16, 1.32), (-0.28, 1.28, 0.62, 1.24), (-0.30, 1.00, 0.74, 0.78), (-0.22, 0.78, 0.73, 0.09)], m_hair_main, 0.06, 1.12),
        ("Bang_C1", [(-0.14, 1.47, 0.16, 1.45), (-0.06, 1.30, 0.64, 1.36), (-0.04, 1.02, 0.75, 0.88), (0.04, 0.77, 0.74, 0.10)], m_hair_main, -0.04, 1.28),
        ("Bang_C2", [(-0.08, 1.47, 0.18, 1.34), (0.12, 1.29, 0.64, 1.28), (0.18, 1.01, 0.75, 0.82), (0.24, 0.78, 0.73, 0.09)], m_hair_main, -0.08, 1.18),
        ("Bang_R1", [(0.02, 1.46, 0.20, 1.40), (0.28, 1.27, 0.61, 1.32), (0.36, 0.99, 0.73, 0.86), (0.42, 0.76, 0.71, 0.10)], m_hair_main, -0.12, 1.24),
        ("Bang_R2", [(0.16, 1.44, 0.22, 1.38), (0.48, 1.24, 0.56, 1.30), (0.56, 0.95, 0.70, 0.86), (0.58, 0.68, 0.68, 0.11)], m_hair_main, -0.16, 1.22),
        ("Bang_R3", [(0.30, 1.41, 0.22, 1.34), (0.60, 1.20, 0.48, 1.26), (0.70, 0.88, 0.64, 0.84), (0.66, 0.54, 0.65, 0.12)], m_hair_under, -0.20, 1.18),
        ("Wisp_CL", [(-0.16, 1.44, 0.24, 0.78), (-0.17, 1.22, 0.65, 0.72), (-0.14, 0.96, 0.76, 0.48), (-0.10, 0.79, 0.75, 0.07)], m_hair_main, 0.0, 0.75),
        ("Wisp_CR", [(-0.04, 1.44, 0.24, 0.78), (0.04, 1.22, 0.66, 0.72), (0.10, 0.95, 0.76, 0.46), (0.14, 0.80, 0.75, 0.07)], m_hair_main, -0.04, 0.75),
    ]
    for lname, pts, mat, tw, ws in front_bangs:
        add_ribbon(gb, f"{name}_{lname}", _hshift(pts), mat, hair, twist_rad=tw, width_scale=ws, thick_scale=0.82)

    for side, sname in ((-1.0, "L"), (1.0, "R")):
        add_ribbon(gb, f"{name}_Sideburn_{sname}", _hshift([(side * 0.46, 1.26, 0.22, 1.18), (side * 0.71, 0.94, 0.36, 1.10), (side * 0.72, 0.60, 0.40, 0.74), (side * 0.66, 0.34, 0.38, 0.10)]), m_hair_under, hair, twist_rad=side * 0.22, width_scale=1.08, thick_scale=0.84)
        add_ribbon(gb, f"{name}_SideLayer_{sname}", _hshift([(side * 0.50, 1.18, -0.04, 1.32), (side * 0.78, 0.86, -0.10, 1.22), (side * 0.81, 0.50, -0.14, 0.82), (side * 0.74, 0.24, -0.12, 0.12)]), m_hair_under, hair, twist_rad=side * 0.18, width_scale=1.22, thick_scale=0.86)

    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz = u * 0.66, -0.71 + abs(u) * 0.14
        pts = [(bx * 0.52, 1.26 - abs(u) * 0.08, -0.34, 1.58), (bx * 0.88, 0.90, bz - 0.06, 1.52), (bx * 0.94, 0.46, bz - 0.08, 1.10), (bx * 0.86, 0.08, bz + 0.02, 0.14)]
        add_ribbon(gb, f"{name}_Back_{i}", _hshift(pts), m_hair_main if i % 2 == 0 else m_hair_under, hair, width_scale=1.35, thick_scale=0.85)

    ahoge_piv = gb.add_node(f"{name}_AhogePivot", parent=hair, translation=(-0.10, 1.40, 0.06))
    add_ribbon(gb, f"{name}_Ahoge", [(0.0, 0.0, 0.0, 0.76), (0.05, 0.20, 0.04, 0.66), (0.20, 0.29, 0.08, 0.44), (0.34, 0.19, 0.10, 0.07)], m_hair_main, ahoge_piv, width_scale=0.85, thick_scale=0.72)

    out = os.path.join(OUT_DIR, "gary_v10.glb")
    gb.save_glb(out)
    return out


def export_briggs_v10():
    name = "Briggs_v10"
    gb = GLBBuilder(name)

    m_tunic = gb.add_material(f"{name}_Tunic", (102, 46, 172), roughness=0.44)
    m_cape  = gb.add_material(f"{name}_Cape", (134, 24, 48), roughness=0.56)
    m_white = gb.add_material(f"{name}_WhiteV", (246, 248, 255), roughness=0.52)
    m_pants = gb.add_material(f"{name}_Pants", (34, 32, 48), roughness=0.64)
    m_gold  = gb.add_material(f"{name}_Gold", (252, 204, 46), roughness=0.20, metallic=0.90)

    m_boot_up   = gb.add_material(f"{name}_BootObsidian", (24, 22, 34), roughness=0.28, metallic=0.12)
    m_boot_sole = gb.add_material(f"{name}_BootGoldSole", (236, 188, 46), roughness=0.34, metallic=0.68)
    m_boot_str  = gb.add_material(f"{name}_BootStrap", (46, 36, 62), roughness=0.36)

    hair_png = make_anime_hair_texture((16, 12, 26), (34, 28, 52), (76, 64, 114), (20, 16, 32), seed=20)
    m_hair = gb.add_material(f"{name}_HairMain", roughness=0.36, tex_idx=gb.add_image_texture(f"{name}_HairTex", hair_png, clamp_edge=True))
    m_liner = gb.add_material(f"{name}_HairLiner", (18, 14, 28), roughness=0.64)

    rig = build_base_v10_blocky_humanoid(
        gb, name, (240, 196, 160), os.path.join(TEX_PART3, "briggs_angry.png"),
        torso_mat=m_tunic, sleeve_mat=m_tunic, pants_mat=m_pants,
        shoe_style="royal_boot",
        shoe_mats={"upper": m_boot_up, "sole": m_boot_sole, "accent": m_gold, "trim": m_boot_str},
        tall=1.04, shoulder_w=1.04,
    )
    ut, lt, head = rig["upper_torso"], rig["lower_torso"], rig["head"]

    gb.add_node(f"{name}_VNeck", parent=ut, mesh_idx=gb.add_mesh(f"{name}_VN", make_beveled_box(0.56, 0.60, 0.10, 0.03, 2), m_white), translation=(0.0, 0.82, 0.50))
    gb.add_node(f"{name}_Medallion", parent=ut, mesh_idx=gb.add_mesh(f"{name}_Med", make_cylinder(0.24, 0.24, 0.085, 22, 0.025), m_gold), translation=(0.0, 0.36, 0.53), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    ep = gb.add_mesh(f"{name}_Ep", make_beveled_box(0.54, 0.16, 0.86, 0.05, 2), m_gold)
    gb.add_node(f"{name}_EpL", parent=ut, mesh_idx=ep, translation=(-0.92, 1.06, 0.0))
    gb.add_node(f"{name}_EpR", parent=ut, mesh_idx=ep, translation=(0.92, 1.06, 0.0))
    gb.add_node(f"{name}_BeltBand", parent=lt, mesh_idx=gb.add_mesh(f"{name}_Belt", make_beveled_box(2.12, 0.18, 1.08, 0.04, 2), m_boot_up), translation=(0.0, 0.18, 0.0))
    gb.add_node(f"{name}_Buckle", parent=lt, mesh_idx=gb.add_mesh(f"{name}_Bkl", make_beveled_box(0.36, 0.24, 0.12, 0.03, 2), m_gold), translation=(0.0, 0.18, 0.54))

    cape_piv = gb.add_node(f"{name}_CapePivot", parent=ut, translation=(0.0, 1.02, -0.54))
    gb.add_node(f"{name}_CapeMesh", parent=cape_piv, mesh_idx=gb.add_mesh(f"{name}_CapeGeo", make_cape_sheet(1.96, 2.34, 2.65, depth_curve=0.30, thickness=0.10), m_cape))

    hair = gb.add_node(f"{name}_Hair", parent=head)
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=gb.add_mesh(f"{name}_Cap", make_recessed_hair_liner(0.82, 0.67, 0.80, face_clamp_z=0.14, temple_wrap=0.46), m_liner), translation=(0.0, 0.90, -0.07))
    part = (0.18, 1.46, 0.08)
    for lname, pts, tw, ws in [
        ("Crown_C0", [(0.08, 1.48, 0.14, 1.65), (0.04, 1.44, 0.36, 1.56), (-0.06, 1.24, 0.56, 1.28), (-0.12, 0.96, 0.68, 0.45)], 0.04, 1.45),
        ("Crown_L1", [(*part, 1.72), (-0.22, 1.47, 0.24, 1.84), (-0.62, 1.28, 0.30, 1.58), (-0.78, 0.88, 0.28, 0.90), (-0.74, 0.48, 0.22, 0.14)], 0.16, 1.55),
        ("Crown_L2", [(*part, 1.72), (-0.26, 1.46, -0.08, 1.90), (-0.68, 1.22, -0.18, 1.66), (-0.82, 0.78, -0.26, 0.98), (-0.76, 0.34, -0.24, 0.14)], 0.14, 1.58),
        ("Crown_R1", [(*part, 1.66), (0.48, 1.42, 0.20, 1.78), (0.72, 1.20, 0.28, 1.52), (0.80, 0.82, 0.24, 0.88), (0.74, 0.44, 0.18, 0.14)], -0.16, 1.50),
        ("Crown_R2", [(*part, 1.68), (0.46, 1.42, -0.12, 1.86), (0.72, 1.18, -0.24, 1.62), (0.80, 0.74, -0.32, 0.95), (0.74, 0.32, -0.30, 0.14)], -0.14, 1.55),
        ("Crown_BC1", [(*part, 1.70), (0.04, 1.46, -0.32, 1.95), (0.04, 1.16, -0.68, 1.80), (0.04, 0.66, -0.78, 1.18), (0.04, 0.18, -0.70, 0.16)], 0.0, 1.68),
        ("Bang_Crest", [(0.14, 1.46, 0.16, 1.56), (0.20, 1.56, 0.52, 1.42), (0.34, 1.40, 0.74, 0.96), (0.48, 1.10, 0.72, 0.14)], -0.12, 1.32),
        ("Bang_L1", [(0.10, 1.46, 0.18, 1.44), (-0.18, 1.30, 0.62, 1.34), (-0.30, 1.00, 0.74, 0.88), (-0.34, 0.78, 0.72, 0.10)], 0.10, 1.28),
        ("Bang_L2", [(-0.14, 1.44, 0.18, 1.38), (-0.46, 1.24, 0.58, 1.30), (-0.54, 0.94, 0.70, 0.86), (-0.52, 0.68, 0.68, 0.12)], 0.16, 1.24),
        ("Bang_L3", [(-0.34, 1.40, 0.18, 1.32), (-0.64, 1.16, 0.48, 1.24), (-0.72, 0.84, 0.62, 0.84), (-0.66, 0.52, 0.62, 0.12)], 0.20, 1.18),
        ("Bang_R1", [(0.24, 1.44, 0.18, 1.38), (0.50, 1.22, 0.56, 1.28), (0.58, 0.94, 0.70, 0.84), (0.54, 0.68, 0.68, 0.12)], -0.14, 1.24),
        ("Bang_R2", [(0.38, 1.39, 0.18, 1.32), (0.64, 1.16, 0.48, 1.24), (0.72, 0.84, 0.62, 0.82), (0.66, 0.52, 0.62, 0.12)], -0.20, 1.18),
    ]:
        add_ribbon(gb, f"{name}_{lname}", _hshift(pts), m_hair, hair, twist_rad=tw, width_scale=ws, thick_scale=0.86)
    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz = u * 0.66, -0.71 + abs(u) * 0.14
        pts = [(bx * 0.52, 1.28 - abs(u) * 0.08, -0.32, 1.60), (bx * 0.88, 0.90, bz - 0.06, 1.54), (bx * 0.94, 0.46, bz - 0.08, 1.10), (bx * 0.86, 0.08, bz + 0.02, 0.14)]
        add_ribbon(gb, f"{name}_Back_{i}", _hshift(pts), m_hair, hair, width_scale=1.36, thick_scale=0.86)

    out = os.path.join(OUT_DIR, "briggs_v10.glb")
    gb.save_glb(out)
    return out


def export_pearl_v10():
    name = "Pearl_v10"
    gb = GLBBuilder(name)

    torso_tex_png = make_two_tone_torso_texture((36, 134, 138), (24, 92, 98), (24, 92, 98), split_v=0.56)
    m_torso = gb.add_material(f"{name}_Ensemble", roughness=0.50, tex_idx=gb.add_image_texture(f"{name}_TorsoTex", torso_tex_png, clamp_edge=True))
    m_coat  = gb.add_material(f"{name}_Coat", (36, 134, 138), roughness=0.50)
    m_skirt = gb.add_material(f"{name}_Skirt", (24, 92, 98), roughness=0.54)
    m_rose  = gb.add_material(f"{name}_Rose", (222, 86, 140), roughness=0.42)
    m_pearl = gb.add_material(f"{name}_Pearl", (248, 246, 252), roughness=0.20, metallic=0.28)
    m_hat   = gb.add_material(f"{name}_Hat", (44, 30, 56), roughness=0.52)

    m_heel_up   = gb.add_material(f"{name}_VelvetBoot", (46, 26, 58), roughness=0.44)
    m_heel_sole = gb.add_material(f"{name}_HeelSole", (22, 16, 28), roughness=0.55)
    m_rosegold  = gb.add_material(f"{name}_RoseGold", (236, 164, 146), roughness=0.24, metallic=0.82)

    hair_png = make_anime_hair_texture((34, 18, 40), (62, 38, 68), (112, 74, 122), (42, 24, 48), seed=30)
    m_hair = gb.add_material(f"{name}_Hair", roughness=0.38, tex_idx=gb.add_image_texture(f"{name}_HairTex", hair_png, clamp_edge=True))
    m_liner = gb.add_material(f"{name}_HairLiner", (36, 20, 42), roughness=0.62)

    rig = build_base_v10_blocky_humanoid(
        gb, name, (245, 212, 188), os.path.join(TEX_PART3, "stepmom_cruel_smirk.png"),
        torso_mat=m_torso, sleeve_mat=m_coat, pants_mat=m_skirt,
        shoe_style="velvet_heel",
        shoe_mats={"upper": m_heel_up, "sole": m_heel_sole, "accent": m_rosegold, "trim": m_pearl},
        tall=0.98, shoulder_w=0.94,
    )
    ut, lt, head = rig["upper_torso"], rig["lower_torso"], rig["head"]
    gb.add_node(f"{name}_Necklace", parent=ut, mesh_idx=gb.add_mesh(f"{name}_Nkl", make_torus(0.54, 0.08, 24, 12), m_pearl), translation=(0.0, 1.02, 0.04))
    # Crisp 3D rose sash waist belt (zero bevel UV bleed!)
    gb.add_node(f"{name}_WaistSash", parent=lt, mesh_idx=gb.add_mesh(f"{name}_SashGeo", make_beveled_box(1.94, 0.22, 1.08, 0.04, 2), m_rose), translation=(0.0, 0.88, 0.0))

    hair = gb.add_node(f"{name}_Hair", parent=head)
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=gb.add_mesh(f"{name}_Cap", make_recessed_hair_liner(0.83, 0.68, 0.81, face_clamp_z=0.18, temple_wrap=0.46), m_liner), translation=(0.0, 0.90, -0.07))
    for lname, pts, tw, ws in [
        ("Bob_TopL", [(0.0, 1.46, 0.14, 1.72), (-0.42, 1.38, 0.22, 1.78), (-0.72, 1.12, 0.22, 1.56), (-0.78, 0.64, 0.16, 1.14), (-0.70, 0.18, 0.16, 0.20)], 0.16, 1.58),
        ("Bob_TopR", [(0.0, 1.46, 0.14, 1.72), (0.42, 1.38, 0.22, 1.78), (0.72, 1.12, 0.22, 1.56), (0.78, 0.64, 0.16, 1.14), (0.70, 0.18, 0.16, 0.20)], -0.16, 1.58),
        ("Bob_L1", [(0.0, 1.44, 0.16, 1.62), (-0.42, 1.24, 0.56, 1.50), (-0.68, 0.86, 0.58, 1.16), (-0.74, 0.36, 0.44, 0.22)], 0.14, 1.44),
        ("Bob_R1", [(0.0, 1.44, 0.16, 1.62), (0.42, 1.24, 0.56, 1.50), (0.68, 0.86, 0.58, 1.16), (0.74, 0.36, 0.44, 0.22)], -0.14, 1.44),
        ("Bob_SideL", [(-0.24, 1.40, -0.14, 1.68), (-0.68, 1.12, -0.14, 1.58), (-0.78, 0.64, -0.20, 1.22), (-0.70, 0.18, -0.16, 0.22)], 0.16, 1.52),
        ("Bob_SideR", [(0.24, 1.40, -0.14, 1.68), (0.68, 1.12, -0.14, 1.58), (0.78, 0.64, -0.20, 1.22), (0.70, 0.18, -0.16, 0.22)], -0.16, 1.52),
    ]:
        add_ribbon(gb, f"{name}_{lname}", _hshift(pts), m_hair, hair, twist_rad=tw, width_scale=ws, thick_scale=0.88)
    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz = u * 0.66, -0.71 + abs(u) * 0.14
        pts = [(bx * 0.52, 1.28 - abs(u) * 0.08, -0.30, 1.62), (bx * 0.90, 0.88, bz - 0.06, 1.58), (bx * 0.94, 0.40, bz - 0.08, 1.22), (bx * 0.84, 0.02, bz + 0.02, 0.20)]
        add_ribbon(gb, f"{name}_Back_{i}", _hshift(pts), m_hair, hair, width_scale=1.38, thick_scale=0.86)

    hat = gb.add_node(f"{name}_Hat", parent=head, translation=(0.0, 1.30, -0.04))
    gb.add_node(f"{name}_HatBrim", parent=hat, mesh_idx=gb.add_mesh(f"{name}_Brim", make_cylinder(1.22, 1.18, 0.10, 28, 0.03), m_hat))
    gb.add_node(f"{name}_HatCrown", parent=hat, mesh_idx=gb.add_mesh(f"{name}_Crn", make_cylinder(0.76, 0.68, 0.48, 26, 0.06), m_hat), translation=(0.0, 0.24, 0.0))
    gb.add_node(f"{name}_HatBand", parent=hat, mesh_idx=gb.add_mesh(f"{name}_Bnd", make_cylinder(0.78, 0.78, 0.12, 26, 0.02), m_rose), translation=(0.0, 0.10, 0.0))

    out = os.path.join(OUT_DIR, "pearl_v10.glb")
    gb.save_glb(out)
    return out


def export_tom_v10():
    name = "Tom_v10"
    gb = GLBBuilder(name)

    torso_tex_png = make_two_tone_torso_texture((236, 226, 206), (184, 62, 54), (146, 44, 38), split_v=0.48)
    m_torso = gb.add_material(f"{name}_BakerTorso", roughness=0.66, tex_idx=gb.add_image_texture(f"{name}_TorsoTex", torso_tex_png, clamp_edge=True))
    m_shirt = gb.add_material(f"{name}_Shirt", (236, 226, 206), roughness=0.66)
    m_apron = gb.add_material(f"{name}_Apron", (184, 62, 54), roughness=0.62)
    m_pants = gb.add_material(f"{name}_Pants", (64, 54, 48), roughness=0.72)
    m_white = gb.add_material(f"{name}_WhiteHat", (248, 248, 252), roughness=0.58)

    m_boot_up   = gb.add_material(f"{name}_WorkLeather", (82, 52, 34), roughness=0.48)
    m_boot_sole = gb.add_material(f"{name}_WorkLugSole", (32, 22, 18), roughness=0.72)
    m_boot_col  = gb.add_material(f"{name}_WorkCollarTan", (148, 108, 72), roughness=0.64)
    m_brass     = gb.add_material(f"{name}_WorkBrass", (212, 168, 74), roughness=0.30, metallic=0.75)

    hair_png = make_anime_hair_texture((48, 36, 30), (82, 66, 56), (148, 134, 126), (62, 48, 40), silver_streaks=True, seed=40)
    m_hair = gb.add_material(f"{name}_Hair", roughness=0.46, tex_idx=gb.add_image_texture(f"{name}_HairTex", hair_png, clamp_edge=True))
    m_liner = gb.add_material(f"{name}_HairLiner", (52, 40, 34), roughness=0.66)

    rig = build_base_v10_blocky_humanoid(
        gb, name, (238, 194, 158), os.path.join(TEX_PART3, "tom_proud.png"),
        torso_mat=m_torso, sleeve_mat=m_shirt, pants_mat=m_pants,
        shoe_style="work_boot",
        shoe_mats={"upper": m_boot_up, "sole": m_boot_sole, "accent": m_boot_col, "trim": m_brass},
        tall=1.02, shoulder_w=1.02,
    )
    ut, head = rig["upper_torso"], rig["head"]
    gb.add_node(f"{name}_ApronBib", parent=ut, mesh_idx=gb.add_mesh(f"{name}_Bib", make_beveled_box(1.34, 0.84, 0.10, 0.04, 2), m_apron), translation=(0.0, 0.42, 0.51))

    hair = gb.add_node(f"{name}_Hair", parent=head)
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=gb.add_mesh(f"{name}_Cap", make_recessed_hair_liner(0.83, 0.68, 0.81, face_clamp_z=0.16, temple_wrap=0.46), m_liner), translation=(0.0, 0.90, -0.07))
    for lname, pts, tw, ws in [
        ("Crown_FL", [(-0.08, 1.44, 0.16, 1.72), (-0.46, 1.34, 0.36, 1.72), (-0.74, 1.06, 0.38, 1.42), (-0.76, 0.62, 0.34, 0.86), (-0.70, 0.30, 0.30, 0.14)], 0.18, 1.55),
        ("Crown_FR", [(0.08, 1.44, 0.16, 1.72), (0.46, 1.34, 0.36, 1.72), (0.74, 1.06, 0.38, 1.42), (0.76, 0.62, 0.34, 0.86), (0.70, 0.30, 0.30, 0.14)], -0.18, 1.55),
        ("Crown_L", [(-0.08, 1.44, -0.06, 1.78), (-0.48, 1.36, -0.04, 1.82), (-0.78, 1.08, -0.08, 1.58), (-0.80, 0.66, -0.12, 0.96), (-0.72, 0.28, -0.12, 0.16)], 0.14, 1.62),
        ("Crown_R", [(0.08, 1.44, -0.06, 1.78), (0.48, 1.36, -0.04, 1.82), (0.78, 1.08, -0.08, 1.58), (0.80, 0.66, -0.12, 0.96), (0.72, 0.28, -0.12, 0.16)], -0.14, 1.62),
        ("Bang_L2", [(-0.26, 1.42, 0.20, 1.42), (-0.58, 1.20, 0.50, 1.34), (-0.68, 0.88, 0.62, 0.88), (-0.64, 0.56, 0.62, 0.12)], 0.18, 1.28),
        ("Bang_L1", [(-0.18, 1.44, 0.18, 1.44), (-0.40, 1.24, 0.58, 1.36), (-0.46, 0.96, 0.72, 0.88), (-0.38, 0.76, 0.71, 0.12)], 0.12, 1.32),
        ("Bang_C",  [(0.0, 1.44, 0.18, 1.40), (0.04, 1.25, 0.61, 1.32), (0.06, 0.98, 0.73, 0.84), (0.02, 0.78, 0.72, 0.10)], 0.0, 1.26),
        ("Bang_R1", [(0.18, 1.44, 0.18, 1.44), (0.40, 1.24, 0.58, 1.36), (0.46, 0.96, 0.72, 0.88), (0.38, 0.76, 0.71, 0.12)], -0.12, 1.32),
        ("Bang_R2", [(0.26, 1.42, 0.20, 1.42), (0.58, 1.20, 0.50, 1.34), (0.68, 0.88, 0.62, 0.88), (0.64, 0.56, 0.62, 0.12)], -0.18, 1.28),
    ]:
        add_ribbon(gb, f"{name}_{lname}", _hshift(pts), m_hair, hair, twist_rad=tw, width_scale=ws, thick_scale=0.88)
    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz = u * 0.66, -0.71 + abs(u) * 0.14
        pts = [(bx * 0.52, 1.28 - abs(u) * 0.08, -0.30, 1.64), (bx * 0.90, 0.88, bz - 0.06, 1.58), (bx * 0.96, 0.40, bz - 0.08, 1.24), (bx * 0.86, 0.02, bz + 0.02, 0.18)]
        add_ribbon(gb, f"{name}_Back_{i}", _hshift(pts), m_hair, hair, width_scale=1.38, thick_scale=0.88)
    gb.add_node(f"{name}_BakerHat", parent=head, mesh_idx=gb.add_mesh(f"{name}_BH", make_cylinder(0.66, 0.74, 0.46, 24, 0.06), m_white), translation=(0.0, 1.46, -0.04))

    out = os.path.join(OUT_DIR, "tom_v10.glb")
    gb.save_glb(out)
    return out


# =============================================================================
# 7. STRICT v10 BLOCKY & GROUND-ZERO VALIDATOR (ZERO SKINNED MESH, ZERO SPLIT TORSO!)
# =============================================================================

def validate_v10_blocky_glb(path):
    with open(path, "rb") as f:
        magic, ver, _ = struct.unpack("<4sII", f.read(12))
        assert magic == b"glTF" and ver == 2
        jlen, jtype = struct.unpack("<I4s", f.read(8))
        assert jtype == b"JSON"
        gltf = json.loads(f.read(jlen))
        blen, btype = struct.unpack("<I4s", f.read(8))
        assert btype == b"BIN\x00"
        bin_data = f.read(blen)

    nodes, meshes, accs, bvs = gltf["nodes"], gltf["meshes"], gltf["accessors"], gltf["bufferViews"]
    assert not gltf.get("skins"), f"Unexpected SkinnedMesh in blocky Roblox v10 GLB: {path}!"

    names = {n["name"] for n in nodes}
    root_name = nodes[gltf["scenes"][0]["nodes"][0]]["name"]
    req = (
        "Pelvis", "LowerTorso", "UpperTorso", "TorsoSolid", "Neck", "Head", "HeadMesh", "Hair",
        "Shoulder_L", "Elbow_L", "Wrist_L", "HandSocket_L",
        "Shoulder_R", "Elbow_R", "Wrist_R", "HandSocket_R",
        "Hip_L", "Knee_L", "Ankle_L", "Sole_L",
        "Hip_R", "Knee_R", "Ankle_R", "Sole_R",
    )
    for r in req:
        assert f"{root_name}_{r}" in names, f"Missing required node {root_name}_{r} in {path}!"
    # Confirm ZERO split torso boxes and ZERO exposed joint ball spheres!
    for bad in ("LowerTorsoMesh", "UpperTorsoMesh", "SpineJoint", "ShCap_L", "ElCap_L", "KnCap_L"):
        assert f"{root_name}_{bad}" not in names, f"Legacy split/ball node {root_name}_{bad} found in {path}!"

    node_map = {n["name"]: n for n in nodes}
    def read_pos(acc_idx):
        a = accs[acc_idx]
        bv = bvs[a["bufferView"]]
        off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        pts = [struct.unpack_from("<3f", bin_data, off + i * 12) for i in range(a["count"])]
        for x, y, z in pts:
            assert not (math.isnan(x) or math.isnan(y) or math.isnan(z)), "NaN vertex!"
        return pts

    root_sy = nodes[0].get("scale", [1, 1, 1])[1]
    chain_y = sum(node_map[f"{root_name}_{k}"].get("translation", [0, 0, 0])[1] for k in ("Pelvis", "Hip_L", "Knee_L", "Ankle_L", "Sole_L"))
    sole_pts = read_pos(meshes[node_map[f"{root_name}_Sole_L"]["mesh"]]["primitives"][0]["attributes"]["POSITION"])
    sole_min_y = (min(p[1] for p in sole_pts) + chain_y) * root_sy
    assert abs(sole_min_y) < 0.004, f"Sole not grounded at 0.0000 in {path}: got {sole_min_y:+.4f}"

    total_tris = sum(accs[m["primitives"][0]["indices"]]["count"] // 3 for m in meshes)
    print(f"  [PASS] {os.path.basename(path):16s} | 1-piece blocky torso | soleMinY={sole_min_y:+.4f} | tris={total_tris:,}")


def main():
    paths = [
        export_gary_v10(),
        export_briggs_v10(),
        export_pearl_v10(),
        export_tom_v10(),
    ]
    print("\n=== RUNNING STRICT GLB v10 CRISP BLOCKY & GROUND-ZERO AUDIT ===")
    for p in paths:
        validate_v10_blocky_glb(p)
    print("[OK] All 4 v10 crisp blocky characters (zero SkinnedMesh, 1-piece torso, hidden joints, sculpted shoes & hair) built cleanly!")


if __name__ == "__main__":
    main()
