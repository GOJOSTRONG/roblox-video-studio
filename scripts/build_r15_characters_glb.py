#!/usr/bin/env python3
"""
Pure-Python Articulated R15 Character & Two-Handed Weapon GLB Builder (v2)
==========================================================================
Upgrades over v1:
  1. Blocky Roblox-style SOLID hair base caps wrapping top, sides & full back
     of head with ZERO gaps + layered thinner pointed locks + short side-swept
     bangs leaving BOTH eyes & brows 100% clear.
  2. Articulated 2-3 joint hair bone chains (<Name>_HairChain_*_J0/J1/J2) for
     deterministic spring physics (lag on dashes, lift on falls, bounce on hits).
  3. Distinct Red ("Crimson") hairstyle: cleanly swept back into a gold clasp
     and 3-joint articulated HIGH PONYTAIL!
  4. Distinct silhouettes: lean upright Blue (shoulder_w=0.94) vs broader,
     heavier Red bruiser build (shoulder_w=1.24, bulkier arms/legs/pauldrons).
  5. Tapered beveled limb segments + oversized overlapping rounded joint sleeves
     at shoulder, elbow, wrist, waist, hip, knee & ankle so extreme bends show
     ZERO joint gaps!
  6. Wrapped Roblox grip hands (palm + curled fingers + thumb lock) around
     extended two-handed hilts with explicit OffHandSocket for two-handed strikes!
  7. Exact ground-zero soles (soleMinY == 0.00000, totalMinY == 0.00000).
"""

import math
import os
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

from build_v4_characters_glb import (
    GLBBuilder,
    MeshData,
    make_beveled_box,
    make_cylinder,
    make_icosphere,
    make_diamond_hair_lock,
    make_torus,
    load_face_png_on_skin,
    clamp,
)

# Shared exact R15 skeleton constants (MUST match assets/engine/r15_rig.js!)
R15_CONSTANTS = {
    "PELVIS_Y": 2.04,
    "WAIST_LOCAL_Y": 0.30,
    "HIP_X": 0.48,
    "HIP_LOCAL_Y": -0.04,      # World Hip Y = 2.00
    "THIGH_LEN": 0.92,         # L1: Hip (2.00) -> Knee (1.08)
    "SHIN_LEN": 0.84,          # L2: Knee (1.08) -> Ankle (0.24)
    "ANKLE_HEIGHT": 0.24,      # Ankle (0.24) -> Sole bottom (0.0000)
    "UPPER_ARM_LEN": 0.86,     # Shoulder -> Elbow
    "LOWER_ARM_LEN": 0.78,     # Elbow -> Wrist
}


def make_sphere_mesh(radius=0.35, subdivisions=2, scale_xyz=(1.0, 1.0, 1.0)):
    """Watertight ellipsoid for seamless rounded R15 joint covers."""
    verts, faces = make_icosphere(subdivisions=subdivisions)
    sx, sy, sz = scale_xyz
    positions = [(x * radius * sx, y * radius * sy, z * radius * sz) for (x, y, z) in verts]
    normals = []
    for x, y, z in verts:
        nx, ny, nz = x / sx, y / sy, z / sz
        l = math.sqrt(nx * nx + ny * ny + nz * nz) or 1.0
        normals.append((nx / l, ny / l, nz / l))
    uvs = [(0.5 + math.atan2(z, x) / math.tau, 0.5 - math.asin(clamp(y, -1.0, 1.0)) / math.pi)
           for (x, y, z) in verts]
    indices = []
    for a, b, c in faces:
        indices.extend([a, b, c])
    return MeshData(positions, normals, uvs, indices)


def make_tapered_beveled_box(top_w, bot_w, height, top_d, bot_d, bevel=0.10, segs=3):
    """
    Blocky Roblox-style limb segment that cleanly tapers from top (+Y/2) to
    bottom (-Y/2) while keeping crisp beveled edges — naturally wraps around
    adjacent rounded joint sleeves with ZERO boxy gap seams!
    """
    m = make_beveled_box(1.0, height, 1.0, bevel=min(bevel, height * 0.28, 0.22), segs=segs)
    hh = max(1e-5, height * 0.5)
    new_pos = []
    for x, y, z in m.positions:
        u = clamp((y + hh) / (2.0 * hh), 0.0, 1.0)  # 0 at bottom, 1 at top
        w = bot_w * (1.0 - u) + top_w * u
        d = bot_d * (1.0 - u) + top_d * u
        new_pos.append((x * w, y, z * d))
    out = MeshData(new_pos, list(m.normals), list(m.uvs), list(m.indices))
    out.recompute_smooth_normals()
    return out


def make_pointed_lock_segment(length=0.58, base_w=0.22, base_t=0.12, tip_scale=0.18, curve_y=-0.06, segs=6):
    """
    Single rigid pointed hair lock segment starting at origin (0,0,0) and
    extending cleanly along -Z (with slight curve_y) so multi-joint hair chains
    pivot cleanly at each joint end with zero gaps!
    """
    # 4-point sharp anime-Roblox diamond cross section (u=X width, v=Y thickness)
    prof = [
        (0.0, +0.52),
        (+0.50, +0.05),
        (0.0, -0.42),
        (-0.50, +0.05),
    ]
    n_p = len(prof)
    positions, uvs, indices = [], [], []
    # Start slightly behind pivot (-0.05 -> +0.05 in +Z) so bent chain joints NEVER separate!
    z_start = 0.06

    for i in range(segs + 1):
        u = i / float(segs)
        z = z_start - u * (length + z_start)
        y_off = curve_y * (u * u)
        # Smoothly flare slightly near base then taper crisply to tip_scale
        s = (1.0 + 0.12 * math.sin(u * math.pi * 0.6)) * (1.0 - u * (1.0 - tip_scale))
        for j, (px, py) in enumerate(prof):
            positions.append((px * base_w * s, y_off + py * base_t * s, z))
            uvs.append((j / float(n_p), u))

    for i in range(segs):
        r0 = i * n_p
        r1 = (i + 1) * n_p
        for j in range(n_p):
            jn = (j + 1) % n_p
            a, b = r0 + j, r0 + jn
            c, d = r1 + jn, r1 + j
            indices.extend([a, b, c, a, c, d])

    # Cap root
    r_idx = len(positions)
    positions.append((0.0, 0.0, z_start + 0.02))
    uvs.append((0.5, 0.0))
    for j in range(n_p):
        jn = (j + 1) % n_p
        indices.extend([r_idx, jn, j])

    # Cap tip (pointed apex if tip_scale < 0.35, else rounded continuation for mid-segment)
    t_idx = len(positions)
    tip_ext = 0.08 if tip_scale < 0.35 else 0.03
    positions.append((0.0, curve_y, -length - tip_ext))
    uvs.append((0.5, 1.0))
    last_r = segs * n_p
    for j in range(n_p):
        jn = (j + 1) % n_p
        indices.extend([t_idx, last_r + j, last_r + jn])

    m = MeshData(positions, [(0, 1, 0)] * len(positions), uvs, indices)
    m.recompute_smooth_normals()
    return m


def make_tapered_blade_mesh(length=3.65, base_w=0.14, base_t=0.045, curve_z=0.16, segs=10):
    """Watertight martial sword blade extending along +Z from Z=+0.22."""
    positions, uvs, indices = [], [], []
    prof = [
        (0.0, +0.50),
        (+0.50, +0.16),
        (+0.46, -0.22),
        (0.0, -0.50),
        (-0.46, -0.22),
        (-0.50, +0.16),
    ]
    n_p = len(prof)
    z0 = 0.22

    for i in range(segs + 1):
        u = i / float(segs)
        z = z0 + u * length
        y_off = curve_z * (u * u)
        if u < 0.78:
            w_scale = 1.0 - 0.14 * (u / 0.78)
            t_scale = 1.0 - 0.18 * (u / 0.78)
        else:
            tu = (u - 0.78) / 0.22
            w_scale = max(0.06, 0.86 * (1.0 - tu * 0.93))
            t_scale = max(0.04, 0.82 * (1.0 - tu * 0.94))
        for j, (px, py) in enumerate(prof):
            positions.append((px * base_t * t_scale, y_off + py * base_w * w_scale, z))
            uvs.append((j / float(n_p), u))

    for i in range(segs):
        r0 = i * n_p
        r1 = (i + 1) * n_p
        for j in range(n_p):
            jn = (j + 1) % n_p
            a, b = r0 + j, r0 + jn
            c, d = r1 + jn, r1 + j
            indices.extend([a, d, c, a, c, b])

    b_center = len(positions)
    positions.append((0.0, 0.0, z0))
    uvs.append((0.5, 0.0))
    for j in range(n_p):
        jn = (j + 1) % n_p
        indices.extend([b_center, j, jn])

    tip_idx = len(positions)
    positions.append((0.0, curve_z + 0.02, z0 + length + 0.14))
    uvs.append((0.5, 1.0))
    last_r = segs * n_p
    for j in range(n_p):
        jn = (j + 1) % n_p
        indices.extend([tip_idx, last_r + jn, last_r + j])

    mesh = MeshData(positions, [(0, 1, 0)] * len(positions), uvs, indices)
    mesh.recompute_smooth_normals()
    return mesh


def build_weapon_glb(out_path, name, length=3.65, width=0.17, thickness=0.055, curve=0.18,
                     hilt_len=1.36, blade_rgb=(218, 232, 245), edge_emissive=(62, 224, 255),
                     guard_rgb=(226, 186, 84), wrap_rgb=(28, 34, 52), pommel_rgb=(226, 186, 84)):
    """
    Build a standalone two-handed martial sword GLB where:
      - Origin (0, 0, 0) is the EXACT primary right-hand wrapped grip center.
      - Extended tsuka hilt extends rearward along -Z to Z = -hilt_len + 0.22
        with an explicit `<Name>_OffHandSocket` at (0, 0, -0.62) where the
        off-hand locks cleanly during two-handed heavy strikes!
    """
    gb = GLBBuilder(scene_name=name)
    m_blade = gb.add_material(f"{name}_Blade", blade_rgb, roughness=0.22, metallic=0.88)
    m_edge = gb.add_material(f"{name}_EdgeGlow", edge_emissive, roughness=0.18, metallic=0.35,
                             emissive255=edge_emissive, emissive_scale=0.95)
    m_guard = gb.add_material(f"{name}_Guard", guard_rgb, roughness=0.28, metallic=0.82)
    m_wrap = gb.add_material(f"{name}_Wrap", wrap_rgb, roughness=0.72, metallic=0.06)
    m_pommel = gb.add_material(f"{name}_Pommel", pommel_rgb, roughness=0.26, metallic=0.85)

    root = gb.add_node(name)

    # Extended two-handed tsuka hilt along Z (spans from Z = +0.20 back to Z = +0.20 - hilt_len)
    hilt_center_z = 0.20 - hilt_len * 0.5
    grip_geo = gb.add_mesh(f"{name}_Grip", make_cylinder(0.082, 0.088, hilt_len, segs=16, bevel=0.014), m_wrap)
    gb.add_node(f"{name}_GripNode", parent=root, mesh_idx=grip_geo, translation=(0.0, 0.0, hilt_center_z),
                rotation_euler=(math.pi * 0.5, 0.0, 0.0))

    # Ribbed wrap rings so the two-handed grip reads clearly even at distance
    ring_geo = gb.add_mesh(f"{name}_WrapRing", make_torus(0.086, 0.018, major_segs=16, minor_segs=8), m_guard)
    for rz in (-0.28, -0.64, -0.96):
        gb.add_node(f"{name}_GripRing_{abs(int(rz*100))}", parent=root, mesh_idx=ring_geo,
                    translation=(0.0, 0.0, rz), rotation_euler=(math.pi * 0.5, 0.0, 0.0))

    # Pommel cap at rear of extended hilt
    pom_z = 0.20 - hilt_len - 0.05
    pom_geo = gb.add_mesh(f"{name}_Pommel", make_beveled_box(0.20, 0.20, 0.16, bevel=0.04, segs=2), m_pommel)
    gb.add_node(f"{name}_PommelNode", parent=root, mesh_idx=pom_geo, translation=(0.0, 0.0, pom_z))

    # Cross-guard / tsuba right in front of primary fist (Z = +0.22)
    guard_geo = gb.add_mesh(f"{name}_Guard", make_beveled_box(0.54, 0.38, 0.10, bevel=0.025, segs=2), m_guard)
    gb.add_node(f"{name}_GuardNode", parent=root, mesh_idx=guard_geo, translation=(0.0, 0.0, 0.22))

    # Collar / habaki
    col_geo = gb.add_mesh(f"{name}_Collar", make_beveled_box(0.14, width * 1.16, 0.14, bevel=0.015, segs=2), m_guard)
    gb.add_node(f"{name}_CollarNode", parent=root, mesh_idx=col_geo, translation=(0.0, 0.0, 0.30))

    # Primary steel blade + glowing cutting edge
    blade_geo = gb.add_mesh(f"{name}_BladeGeo", make_tapered_blade_mesh(length, width, thickness, curve), m_blade)
    gb.add_node(f"{name}_BladeNode", parent=root, mesh_idx=blade_geo)

    edge_geo = gb.add_mesh(
        f"{name}_EdgeGeo",
        make_tapered_blade_mesh(length * 0.96, width * 0.36, thickness * 1.18, curve * 0.96),
        m_edge,
    )
    gb.add_node(f"{name}_EdgeNode", parent=root, mesh_idx=edge_geo, translation=(0.0, -width * 0.32, 0.04))

    # Explicit sockets for two-handed off-hand grip IK + blade clash/spark tracking!
    gb.add_node(f"{name}_OffHandSocket", parent=root, translation=(0.0, 0.0, -0.62))
    gb.add_node(f"{name}_TipSocket", parent=root, translation=(0.0, curve + 0.02, 0.22 + length + 0.10))
    gb.add_node(f"{name}_MidSocket", parent=root, translation=(0.0, curve * 0.35, 0.22 + length * 0.56))

    gb.save_glb(out_path)


def add_hair_chain(gb, parent_node, name_prefix, anchor_pos, base_euler, seg_specs, mat_idx, m_clasp=None):
    """
    Build a 2-to-3 joint articulated Roblox pointed hair lock chain:
      <name_prefix>_J0 -> <name_prefix>_J1 -> <name_prefix>_J2
    Each joint pivots cleanly at its root end with slight mesh overlap + rounded
    base sphere so spring motion (lag, lift, bounce) never exposes cracks!
    """
    cur_parent = parent_node
    for j, (seg_len, w, t, tip_s, cy) in enumerate(seg_specs):
        trans = anchor_pos if j == 0 else (0.0, seg_specs[j - 1][4], -seg_specs[j - 1][0] * 0.92)
        rot = base_euler if j == 0 else (0.08, 0.0, 0.0)
        j_node = gb.add_node(f"{name_prefix}_J{j}", parent=cur_parent, translation=trans, rotation_euler=rot)
        seg_geo = gb.add_mesh(
            f"{name_prefix}_Geo{j}",
            make_pointed_lock_segment(seg_len, w, t, tip_s, cy, segs=5),
            mat_idx,
        )
        gb.add_node(f"{name_prefix}_Mesh{j}", parent=j_node, mesh_idx=seg_geo)
        # Subtle joint-seal bead at child joint pivots so flexing 45 deg never cracks
        if j > 0:
            bead = gb.add_mesh(f"{name_prefix}_Bead{j}", make_sphere_mesh(min(w, t) * 0.44, subdivisions=1), mat_idx)
            gb.add_node(f"{name_prefix}_BeadN{j}", parent=j_node, mesh_idx=bead)
        elif m_clasp is not None:
            clasp = gb.add_mesh(f"{name_prefix}_Clasp", make_torus(w * 0.52, 0.075, major_segs=18, minor_segs=8), m_clasp)
            gb.add_node(f"{name_prefix}_ClaspN", parent=j_node, mesh_idx=clasp,
                        translation=(0.0, 0.0, 0.02), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
        cur_parent = j_node


def build_blue_hair_blocky(gb, head_node, name, m_hair, m_hair_hi):
    """
    BLUE's REBUILT BLOCKY ROBLOX HAIR:
      - Solid beveled base cap fully wrapping top, upper sides, and full back
        nape down behind skull — ZERO gaps from front, side, back, or 3/4!
      - Short side-swept bangs strictly ABOVE brow line (Y >= 0.95 across center)
        so BOTH eyes & eyebrows remain 100% clear!
      - Layered thinner pointed locks across crown & sides + 5 articulated
        3-joint hair chains (crown spikes + rear locks) for spring physics!
    """
    hair_root = gb.add_node(f"{name}_Hair", parent=head_node)

    # 1. SOLID BLOCKY BASE CAP (HeadMesh spans X:±0.68, Y:+0.01..+1.31, Z:±0.64)
    # Sleek tapered crown cap (less flat top-block) so pointed top locks define the crisp silhouette!
    top_cap = gb.add_mesh(f"{name}_HairTopCap", make_tapered_beveled_box(1.38, 1.50, 0.38, 1.24, 1.36, bevel=0.14, segs=3), m_hair)
    gb.add_node(f"{name}_HairTopCapN", parent=hair_root, mesh_idx=top_cap, translation=(0.0, 1.17, -0.04))

    # Full solid back wrap: wraps back of head seamlessly from Y=+0.24..+1.26, X:±0.75, Z:-0.74..-0.14!
    back_cap = gb.add_mesh(f"{name}_HairBackCap", make_beveled_box(1.50, 1.04, 0.62, bevel=0.13, segs=3), m_hair)
    gb.add_node(f"{name}_HairBackCapN", parent=hair_root, mesh_idx=back_cap, translation=(0.0, 0.76, -0.44))

    # Solid upper side-temple wraps (left & right): hug sides down past temples without covering face front (+Z < 0.24!)
    side_cap = gb.add_mesh(f"{name}_HairSideCap", make_beveled_box(0.24, 0.74, 0.88, bevel=0.08, segs=2), m_hair)
    gb.add_node(f"{name}_HairSideCapL", parent=hair_root, mesh_idx=side_cap, translation=(-0.64, 0.82, -0.18))
    gb.add_node(f"{name}_HairSideCapR", parent=hair_root, mesh_idx=side_cap, translation=(+0.64, 0.82, -0.18))

    # Lower tapered nape block cleanly closing rear neck hairline
    nape_cap = gb.add_mesh(f"{name}_HairNape", make_tapered_beveled_box(1.36, 1.04, 0.34, 0.42, 0.28, bevel=0.07, segs=2), m_hair)
    gb.add_node(f"{name}_HairNapeN", parent=hair_root, mesh_idx=nape_cap, translation=(0.0, 0.22, -0.52))

    # 2. SHORT SIDE-SWEPT BANGS (strictly Y >= 0.96 across eyes, sweeping cleanly to sides!)
    # Keeps BOTH eyes (Y: 0.56..0.76) AND eyebrows (Y: 0.80..0.90) 100% unobstructed!
    bang_specs = [
        # Sweeping left-to-right across upper forehead (short, thin, pointed!)
        [(-0.56, 1.30, 0.36, 0.95), (-0.34, 1.18, 0.68, 0.82), (-0.06, 1.08, 0.72, 0.56), (+0.16, 1.01, 0.70, 0.22)],
        [(-0.24, 1.34, 0.36, 0.92), (+0.04, 1.22, 0.69, 0.78), (+0.30, 1.10, 0.70, 0.54), (+0.48, 1.00, 0.66, 0.20)],
        [(+0.12, 1.35, 0.34, 0.88), (+0.38, 1.22, 0.66, 0.74), (+0.58, 1.06, 0.62, 0.50), (+0.68, 0.90, 0.52, 0.20)],
        # Short left-temple side-sweep framing cheek well outside eye (|X| >= 0.66!)
        [(-0.54, 1.28, 0.32, 0.86), (-0.68, 1.06, 0.52, 0.72), (-0.72, 0.80, 0.48, 0.48), (-0.68, 0.56, 0.40, 0.18)],
        # Short right-temple sideburn tip outside eye (|X| >= 0.68!)
        [(+0.54, 1.28, 0.28, 0.84), (+0.70, 1.02, 0.46, 0.70), (+0.74, 0.74, 0.42, 0.46), (+0.70, 0.50, 0.34, 0.18)],
    ]
    for i, pts in enumerate(bang_specs):
        mat = m_hair_hi if i in (0, 2) else m_hair
        geo = gb.add_mesh(f"{name}_BangGeo_{i}", make_diamond_hair_lock(pts, width_scale=0.92, thick_scale=0.82), mat)
        gb.add_node(f"{name}_Bang_{i}", parent=hair_root, mesh_idx=geo)

    # 3. LAYERED THINNER POINTED STATIC CROWN LOCKS ON TOP OF SOLID CAP
    top_layers = [
        [(-0.30, 1.40, 0.24, 0.92), (-0.36, 1.54, -0.08, 0.78), (-0.42, 1.52, -0.48, 0.52), (-0.48, 1.42, -0.78, 0.18)],
        [(+0.30, 1.40, 0.24, 0.92), (+0.38, 1.55, -0.08, 0.78), (+0.44, 1.52, -0.48, 0.52), (+0.50, 1.42, -0.78, 0.18)],
        [(+0.02, 1.42, 0.28, 0.98), (+0.08, 1.60, 0.02, 0.84), (+0.14, 1.62, -0.34, 0.58), (+0.18, 1.54, -0.66, 0.20)],
        # Layered pointed back-side ridges hugging cap
        [(-0.56, 1.18, -0.10, 0.88), (-0.74, 0.98, -0.38, 0.74), (-0.78, 0.72, -0.62, 0.48), (-0.74, 0.46, -0.76, 0.18)],
        [(+0.56, 1.18, -0.10, 0.88), (+0.74, 0.98, -0.38, 0.74), (+0.78, 0.72, -0.62, 0.48), (+0.74, 0.46, -0.76, 0.18)],
        # Back layered feathers above nape
        [(-0.28, 1.06, -0.58, 0.92), (-0.34, 0.74, -0.78, 0.74), (-0.38, 0.42, -0.84, 0.48), (-0.40, 0.16, -0.86, 0.18)],
        [(+0.28, 1.06, -0.58, 0.92), (+0.34, 0.74, -0.78, 0.74), (+0.38, 0.42, -0.84, 0.48), (+0.40, 0.16, -0.86, 0.18)],
    ]
    for i, pts in enumerate(top_layers):
        mat = m_hair_hi if i % 2 == 0 else m_hair
        geo = gb.add_mesh(f"{name}_TopLockGeo_{i}", make_diamond_hair_lock(pts, width_scale=0.88, thick_scale=0.78), mat)
        gb.add_node(f"{name}_TopLock_{i}", parent=hair_root, mesh_idx=geo)

    # 4. FIVE ARTICULATED 3-JOINT SPRING HAIR LOCKS (lag on dashes, lift on falls, bounce on hits!)
    #   Chain 0: Main high center-back dynamic spike (3 joints!)
    add_hair_chain(
        gb, hair_root, f"{name}_HairChain_TopC",
        anchor_pos=(0.0, 1.44, -0.26),
        base_euler=(0.24, 0.0, 0.0),
        seg_specs=[
            (0.36, 0.30, 0.17, 0.76, -0.02),
            (0.34, 0.23, 0.13, 0.62, -0.04),
            (0.32, 0.15, 0.09, 0.10, -0.05),
        ],
        mat_idx=m_hair_hi,
    )
    #   Chain 1 & 2: Swept upper side-back spikes (3 joints each!)
    for sgn, tag in ((-1.0, "TopL"), (1.0, "TopR")):
        add_hair_chain(
            gb, hair_root, f"{name}_HairChain_{tag}",
            anchor_pos=(sgn * 0.44, 1.32, -0.44),
            base_euler=(0.06, -sgn * 0.34, sgn * 0.14),
            seg_specs=[
                (0.32, 0.26, 0.15, 0.74, -0.03),
                (0.30, 0.19, 0.11, 0.58, -0.04),
                (0.28, 0.12, 0.07, 0.10, -0.05),
            ],
            mat_idx=m_hair,
        )
    #   Chain 3 & 4: Longer lower-back martial tail locks (3 joints each!)
    for sgn, tag in ((-1.0, "BackL"), (1.0, "BackR")):
        add_hair_chain(
            gb, hair_root, f"{name}_HairChain_{tag}",
            anchor_pos=(sgn * 0.24, 0.62, -0.68),
            base_euler=(-0.78, -sgn * 0.16, 0.0),
            seg_specs=[
                (0.34, 0.28, 0.16, 0.76, -0.03),
                (0.32, 0.21, 0.12, 0.60, -0.04),
                (0.30, 0.13, 0.08, 0.08, -0.05),
            ],
            mat_idx=m_hair_hi if sgn > 0 else m_hair,
        )


def build_red_hair_ponytail(gb, head_node, name, m_hair, m_hair_hi, m_clasp):
    """
    RED's DISTINCT BLOCKY ROBLOX HAIRSTYLE:
      - Cleanly swept-back blocky crown & sides (100% open forehead, fierce brows
        & eyes completely clear!).
      - Solid seamless back wrap converging into a metallic gold hair clasp at
        the upper back crown (0, 1.24, -0.70).
      - Dramatic 3-JOINT ARTICULATED HIGH PONYTAIL (main thick tail + 2 flared
        2-joint side tail wisps) driven by deterministic spring physics!
    """
    hair_root = gb.add_node(f"{name}_Hair", parent=head_node)

    # 1. SOLID SWEPT-BACK BLOCKY BASE CAP (Zero gaps anywhere!)
    top_cap = gb.add_mesh(f"{name}_HairTopCap", make_beveled_box(1.50, 0.44, 1.36, bevel=0.14, segs=3), m_hair)
    gb.add_node(f"{name}_HairTopCapN", parent=hair_root, mesh_idx=top_cap,
                translation=(0.0, 1.22, -0.06), rotation_euler=(0.08, 0.0, 0.0))

    back_cap = gb.add_mesh(f"{name}_HairBackCap", make_beveled_box(1.48, 1.00, 0.62, bevel=0.13, segs=3), m_hair)
    gb.add_node(f"{name}_HairBackCapN", parent=hair_root, mesh_idx=back_cap, translation=(0.0, 0.76, -0.44))

    side_cap = gb.add_mesh(f"{name}_HairSideCap", make_beveled_box(0.22, 0.72, 0.84, bevel=0.08, segs=2), m_hair)
    gb.add_node(f"{name}_HairSideCapL", parent=hair_root, mesh_idx=side_cap, translation=(-0.64, 0.84, -0.18))
    gb.add_node(f"{name}_HairSideCapR", parent=hair_root, mesh_idx=side_cap, translation=(+0.64, 0.84, -0.18))

    nape_cap = gb.add_mesh(f"{name}_HairNape", make_tapered_beveled_box(1.30, 0.94, 0.30, 0.38, 0.24, bevel=0.06, segs=2), m_hair)
    gb.add_node(f"{name}_HairNapeN", parent=hair_root, mesh_idx=nape_cap, translation=(0.0, 0.24, -0.52))

    # 2. SWEPT-BACK SCULPTED CROWN RIDGES (zero hair dropping over eyes — pushed cleanly UP & BACK!)
    swept_ridges = [
        # Center widow's-peak swept back smoothly into the high ponytail knot
        [(0.0, 1.22, 0.56, 0.92), (0.0, 1.48, 0.26, 0.98), (0.0, 1.50, -0.22, 0.88), (0.0, 1.30, -0.68, 0.56)],
        [(-0.34, 1.20, 0.50, 0.86), (-0.42, 1.44, 0.16, 0.90), (-0.34, 1.44, -0.28, 0.80), (-0.12, 1.28, -0.68, 0.48)],
        [(+0.34, 1.20, 0.50, 0.86), (+0.42, 1.44, 0.16, 0.90), (+0.34, 1.44, -0.28, 0.80), (+0.12, 1.28, -0.68, 0.48)],
        # Sleek slicked-back temples sweeping sharply toward ponytail knot (completely outside eyes!)
        [(-0.60, 1.12, 0.34, 0.82), (-0.72, 1.14, -0.06, 0.80), (-0.56, 1.20, -0.46, 0.66), (-0.18, 1.24, -0.70, 0.40)],
        [(+0.60, 1.12, 0.34, 0.82), (+0.72, 1.14, -0.06, 0.80), (+0.56, 1.20, -0.46, 0.66), (+0.18, 1.24, -0.70, 0.40)],
        # Short crisp warrior sideburns along rear jaw edges
        [(-0.66, 0.96, 0.24, 0.68), (-0.74, 0.72, 0.22, 0.54), (-0.70, 0.48, 0.16, 0.22)],
        [(+0.66, 0.96, 0.24, 0.68), (+0.74, 0.72, 0.22, 0.54), (+0.70, 0.48, 0.16, 0.22)],
    ]
    for i, pts in enumerate(swept_ridges):
        mat = m_hair_hi if i in (0, 3, 4) else m_hair
        geo = gb.add_mesh(f"{name}_SweepGeo_{i}", make_diamond_hair_lock(pts, width_scale=0.98, thick_scale=0.84), mat)
        gb.add_node(f"{name}_Sweep_{i}", parent=hair_root, mesh_idx=geo)

    # 3. ARTICULATED 3-JOINT HIGH PONYTAIL (Gold Clasp at (0, 1.26, -0.72)!)
    #    Main bold high martial ponytail arcing UP then cascading dynamically behind shoulders!
    add_hair_chain(
        gb, hair_root, f"{name}_HairChain_TailMain",
        anchor_pos=(0.0, 1.26, -0.72),
        base_euler=(0.36, 0.0, 0.0),
        seg_specs=[
            (0.54, 0.56, 0.42, 0.86, -0.14),
            (0.58, 0.48, 0.34, 0.66, -0.26),
            (0.58, 0.32, 0.22, 0.08, -0.30),
        ],
        mat_idx=m_hair,
        m_clasp=m_clasp,
    )
    #    Two flared 3-joint ponytail feather plumes flanking the main tail for wild silhouette!
    for sgn, tag in ((-1.0, "TailL"), (1.0, "TailR")):
        add_hair_chain(
            gb, hair_root, f"{name}_HairChain_{tag}",
            anchor_pos=(sgn * 0.12, 1.26, -0.74),
            base_euler=(0.24, -sgn * 0.38, sgn * 0.16),
            seg_specs=[
                (0.44, 0.30, 0.20, 0.78, -0.10),
                (0.46, 0.23, 0.15, 0.58, -0.20),
                (0.42, 0.15, 0.10, 0.08, -0.22),
            ],
            mat_idx=m_hair_hi,
        )


def build_r15_fighter(
    gb,
    name,
    skin_255,
    face_path,
    torso_rgb,
    pelvis_rgb,
    accent_rgb,
    emissive_rgb,
    sleeve_rgb,
    bracer_rgb,
    pants_rgb,
    shin_rgb,
    shoe_rgb,
    sole_rgb,
    joint_rgb,
    hair_rgb,
    hair_hi_rgb,
    hair_style="blue_layered",
    shoulder_w=1.0,
    limb_bulk=1.0,
    pauldron_rgb=None,
    clasp_rgb=(236, 192, 78),
):
    """
    Build a complete 15+ joint articulated R15 martial fighter with:
      - Tapered beveled segments + rounded joint covers (ZERO joint gaps!)
      - Wrapped Roblox grip hands around hilts (palm + fingers + thumb!)
      - Solid blocky hair cap + layered pointed locks + 3-joint spring chains
      - Exact ground-zero soles (soleMinY == 0.00000)
    """
    C = R15_CONSTANTS
    m_skin = gb.add_material(f"{name}_Skin", skin_255, roughness=0.46)
    face_png = load_face_png_on_skin(face_path, skin_255, size=512)
    face_tex = gb.add_image_texture(f"{name}_FaceTex", face_png, clamp_edge=True)
    m_face = gb.add_material(f"{name}_HeadFace", roughness=0.42, tex_idx=face_tex)

    m_torso = gb.add_material(f"{name}_TorsoMat", torso_rgb, roughness=0.50, metallic=0.10)
    m_pelvis = gb.add_material(f"{name}_PelvisMat", pelvis_rgb, roughness=0.54, metallic=0.10)
    m_accent = gb.add_material(f"{name}_AccentMat", accent_rgb, roughness=0.34, metallic=0.65)
    m_glow = gb.add_material(f"{name}_GlowMat", emissive_rgb, roughness=0.22, metallic=0.25,
                             emissive255=emissive_rgb, emissive_scale=0.85)
    m_sleeve = gb.add_material(f"{name}_SleeveMat", sleeve_rgb, roughness=0.52, metallic=0.08)
    m_bracer = gb.add_material(f"{name}_BracerMat", bracer_rgb, roughness=0.36, metallic=0.56)
    m_pants = gb.add_material(f"{name}_PantsMat", pants_rgb, roughness=0.56, metallic=0.06)
    m_shin = gb.add_material(f"{name}_ShinMat", shin_rgb, roughness=0.38, metallic=0.44)
    m_shoe = gb.add_material(f"{name}_ShoeMat", shoe_rgb, roughness=0.46, metallic=0.16)
    m_sole = gb.add_material(f"{name}_SoleMat", sole_rgb, roughness=0.72, metallic=0.05)
    m_joint = gb.add_material(f"{name}_JointMat", joint_rgb, roughness=0.42, metallic=0.34)
    m_hair = gb.add_material(f"{name}_HairMat", hair_rgb, roughness=0.62, metallic=0.05)
    m_hair_hi = gb.add_material(f"{name}_HairHiMat", hair_hi_rgb, roughness=0.56, metallic=0.08)
    m_clasp = gb.add_material(f"{name}_ClaspMat", clasp_rgb, roughness=0.26, metallic=0.84)

    root = gb.add_node(name)

    # =========================================================================
    # 1. LOWER TORSO / PELVIS (Root at Y = 2.04; broader for Red, sleeker for Blue)
    # =========================================================================
    pelvis_w = 1.82 * (0.5 + 0.5 * shoulder_w)
    pelvis_d = 0.96 * (0.6 + 0.4 * limb_bulk)
    lower_torso = gb.add_node(f"{name}_LowerTorso", parent=root, translation=(0.0, C["PELVIS_Y"], 0.0))
    pelvis_geo = gb.add_mesh(
        f"{name}_PelvisGeo",
        make_tapered_beveled_box(pelvis_w * 0.96, pelvis_w * 1.04, 0.62, pelvis_d * 0.96, pelvis_d * 1.04, bevel=0.12, segs=3),
        m_pelvis,
    )
    gb.add_node(f"{name}_PelvisMesh", parent=lower_torso, mesh_idx=pelvis_geo, translation=(0.0, 0.06, 0.0))

    belt_geo = gb.add_mesh(f"{name}_BeltGeo", make_beveled_box(pelvis_w + 0.12, 0.24, pelvis_d + 0.10, bevel=0.05, segs=2), m_accent)
    gb.add_node(f"{name}_BeltMesh", parent=lower_torso, mesh_idx=belt_geo, translation=(0.0, 0.22, 0.0))
    buckle_geo = gb.add_mesh(f"{name}_BuckleGeo", make_beveled_box(0.38, 0.28, 0.12, bevel=0.03, segs=2), m_glow)
    gb.add_node(f"{name}_BuckleMesh", parent=lower_torso, mesh_idx=buckle_geo, translation=(0.0, 0.22, pelvis_d * 0.54))

    tasset_geo = gb.add_mesh(f"{name}_TassetGeo", make_beveled_box(pelvis_w * 0.42, 0.52, 0.09, bevel=0.03, segs=2), m_torso)
    gb.add_node(f"{name}_TassetFront", parent=lower_torso, mesh_idx=tasset_geo,
                translation=(0.0, -0.14, pelvis_d * 0.52), rotation_euler=(-0.18, 0.0, 0.0))
    gb.add_node(f"{name}_TassetBack", parent=lower_torso, mesh_idx=tasset_geo,
                translation=(0.0, -0.14, -pelvis_d * 0.52), rotation_euler=(0.18, 0.0, 0.0))

    # =========================================================================
    # 2. UPPER TORSO / CHEST (Waist pivot at local Y = +0.30 -> world Y = 2.34)
    #    Tapered V-torso (lean for Blue, broad heroic V-taper for Red!)
    # =========================================================================
    upper_torso = gb.add_node(f"{name}_UpperTorso", parent=lower_torso, translation=(0.0, C["WAIST_LOCAL_Y"], 0.0))

    # Oversized rounded waist bridge so deep waist leans/twists NEVER show a seam!
    waist_seal = gb.add_mesh(
        f"{name}_WaistSeal",
        make_sphere_mesh(0.56, subdivisions=2, scale_xyz=(pelvis_w * 0.78, 0.72, pelvis_d * 0.86)),
        m_joint,
    )
    gb.add_node(f"{name}_WaistSealNode", parent=upper_torso, mesh_idx=waist_seal, translation=(0.0, 0.04, 0.0))

    chest_top_w = 2.02 * shoulder_w
    chest_bot_w = pelvis_w * 0.96
    chest_top_d = 1.08 * (0.65 + 0.35 * limb_bulk)
    chest_bot_d = pelvis_d * 0.96
    chest_geo = gb.add_mesh(
        f"{name}_ChestGeo",
        make_tapered_beveled_box(chest_top_w, chest_bot_w, 1.56, chest_top_d, chest_bot_d, bevel=0.14, segs=3),
        m_torso,
    )
    gb.add_node(f"{name}_UpperTorsoMesh", parent=upper_torso, mesh_idx=chest_geo, translation=(0.0, 0.76, 0.0))

    # Martial cross-collar lapels + glowing chest accent
    lapel_geo = gb.add_mesh(f"{name}_LapelGeo", make_beveled_box(0.32, 1.48, 0.12, bevel=0.03, segs=2), m_accent)
    gb.add_node(f"{name}_LapelL", parent=upper_torso, mesh_idx=lapel_geo,
                translation=(-0.28 * shoulder_w, 0.76, chest_top_d * 0.46), rotation_euler=(0.0, 0.0, -0.22))
    gb.add_node(f"{name}_LapelR", parent=upper_torso, mesh_idx=lapel_geo,
                translation=(+0.28 * shoulder_w, 0.76, chest_top_d * 0.46), rotation_euler=(0.0, 0.0, +0.22))

    trim_geo = gb.add_mesh(f"{name}_ChestTrim", make_beveled_box(chest_top_w * 0.64, 0.12, 0.10, bevel=0.02, segs=2), m_glow)
    gb.add_node(f"{name}_ChestTrimF", parent=upper_torso, mesh_idx=trim_geo, translation=(0.0, 1.18, chest_top_d * 0.49))
    gb.add_node(f"{name}_ChestTrimB", parent=upper_torso, mesh_idx=trim_geo, translation=(0.0, 1.18, -chest_top_d * 0.49))

    # Raised collar bridging chest cleanly to neck
    collar_geo = gb.add_mesh(f"{name}_CollarGeo", make_torus(0.58, 0.15, major_segs=22, minor_segs=10, squash_y=1.25), m_accent)
    gb.add_node(f"{name}_CollarNode", parent=upper_torso, mesh_idx=collar_geo, translation=(0.0, 1.50, -0.04))

    # =========================================================================
    # 3. NECK & HEAD + REBUILT BLOCKY ROBLOX HAIR + 3-JOINT SPRING CHAINS
    # =========================================================================
    neck = gb.add_node(f"{name}_Neck", parent=upper_torso, translation=(0.0, 1.52, 0.0))
    neck_geo = gb.add_mesh(f"{name}_NeckGeo", make_cylinder(0.38, 0.35, 0.34, segs=18, bevel=0.04), m_skin)
    gb.add_node(f"{name}_NeckMesh", parent=neck, mesh_idx=neck_geo, translation=(0.0, 0.10, 0.0))

    head = gb.add_node(f"{name}_Head", parent=neck, translation=(0.0, 0.16, 0.0))
    head_geo = gb.add_mesh(
        f"{name}_HeadMeshGeo",
        make_beveled_box(1.36, 1.30, 1.28, bevel=0.25, segs=4, front_face_uv=True),
        m_face,
    )
    gb.add_node(f"{name}_HeadMesh", parent=head, mesh_idx=head_geo, translation=(0.0, 0.66, 0.0))

    if hair_style == "red_ponytail":
        build_red_hair_ponytail(gb, head, name, m_hair, m_hair_hi, m_clasp)
    else:
        build_blue_hair_blocky(gb, head, name, m_hair, m_hair_hi)

    # =========================================================================
    # 4. ARTICULATED R15 ARMS (Tapered Segments + Gapless Joint Covers + Wrapped Grip Hands!)
    # =========================================================================
    ua_top = 0.84 * limb_bulk
    ua_bot = 0.74 * limb_bulk
    la_top = 0.76 * limb_bulk
    la_bot = 0.66 * limb_bulk

    # Oversized rounded joint covers bridge shoulder, elbow & wrist seamlessly at 135 deg bends!
    shoulder_cap_geo = gb.add_mesh(f"{name}_ShoulderCap", make_sphere_mesh(ua_top * 0.56, subdivisions=2), m_joint)
    upper_arm_geo = gb.add_mesh(
        f"{name}_UpperArmGeo",
        make_tapered_beveled_box(ua_top, ua_bot, 0.94, ua_top, ua_bot, bevel=0.11, segs=3),
        m_sleeve,
    )
    elbow_cap_geo = gb.add_mesh(f"{name}_ElbowCap", make_sphere_mesh(ua_bot * 0.54, subdivisions=2), m_joint)
    lower_arm_geo = gb.add_mesh(
        f"{name}_LowerArmGeo",
        make_tapered_beveled_box(la_top, la_bot, 0.86, la_top, la_bot, bevel=0.10, segs=3),
        m_bracer,
    )
    wrist_cap_geo = gb.add_mesh(f"{name}_WristCap", make_sphere_mesh(la_bot * 0.48, subdivisions=2), m_joint)
    wrist_cuff_geo = gb.add_mesh(f"{name}_WristCuff", make_cylinder(la_bot * 0.54, la_bot * 0.58, 0.18, segs=16, bevel=0.03), m_accent)

    # SCULPTED WRAPPED ROBLOX GRIP HAND (palm + curled fingers wrapping hilt + thumb lock!)
    # Hilt axis passes cleanly along local Z right through (0, -0.22, +0.16)!
    palm_w = 0.56 * (0.75 + 0.25 * limb_bulk)
    palm_geo = gb.add_mesh(f"{name}_PalmGeo", make_beveled_box(palm_w, 0.42, 0.36, bevel=0.08, segs=2), m_skin)
    fingers_geo = gb.add_mesh(f"{name}_FingersGeo", make_beveled_box(palm_w * 0.94, 0.34, 0.30, bevel=0.07, segs=2), m_skin)
    finger_curl_geo = gb.add_mesh(f"{name}_FingerCurlGeo", make_beveled_box(palm_w * 0.90, 0.16, 0.24, bevel=0.04, segs=2), m_skin)
    thumb_geo = gb.add_mesh(f"{name}_ThumbGeo", make_beveled_box(0.18, 0.16, 0.32, bevel=0.04, segs=2), m_skin)

    pauldron_geo = None
    pauldron_tier2_geo = None
    if pauldron_rgb is not None:
        m_pauldron = gb.add_material(f"{name}_PauldronMat", pauldron_rgb, roughness=0.28, metallic=0.80)
        pauldron_geo = gb.add_mesh(
            f"{name}_PauldronGeo",
            make_beveled_box(1.16 * limb_bulk, 0.40, 1.14 * limb_bulk, bevel=0.09, segs=2),
            m_pauldron,
        )
        pauldron_tier2_geo = gb.add_mesh(
            f"{name}_PauldronTier2",
            make_beveled_box(0.96 * limb_bulk, 0.24, 0.96 * limb_bulk, bevel=0.06, segs=2),
            m_accent,
        )

    for side, sname in ((-1.0, "L"), (1.0, "R")):
        sh_x = side * (chest_top_w * 0.5 + ua_top * 0.44)
        upper_arm = gb.add_node(f"{name}_UpperArm_{sname}", parent=upper_torso, translation=(sh_x, 1.28, 0.0))
        gb.add_node(f"{name}_ShoulderJoint_{sname}", parent=upper_arm, mesh_idx=shoulder_cap_geo)
        gb.add_node(f"{name}_UpperArmMesh_{sname}", parent=upper_arm, mesh_idx=upper_arm_geo, translation=(0.0, -0.43, 0.0))
        if pauldron_geo is not None:
            gb.add_node(f"{name}_Pauldron_{sname}", parent=upper_arm, mesh_idx=pauldron_geo,
                        translation=(side * 0.08, 0.16, 0.0), rotation_euler=(0.0, 0.0, -side * 0.24))
            gb.add_node(f"{name}_PauldronT2_{sname}", parent=upper_arm, mesh_idx=pauldron_tier2_geo,
                        translation=(side * 0.12, 0.36, 0.0), rotation_euler=(0.0, 0.0, -side * 0.18))

        lower_arm = gb.add_node(f"{name}_LowerArm_{sname}", parent=upper_arm, translation=(0.0, -C["UPPER_ARM_LEN"], 0.0))
        gb.add_node(f"{name}_ElbowJoint_{sname}", parent=lower_arm, mesh_idx=elbow_cap_geo)
        gb.add_node(f"{name}_LowerArmMesh_{sname}", parent=lower_arm, mesh_idx=lower_arm_geo, translation=(0.0, -0.39, 0.0))

        hand = gb.add_node(f"{name}_Hand_{sname}", parent=lower_arm, translation=(0.0, -C["LOWER_ARM_LEN"], 0.0))
        gb.add_node(f"{name}_WristJoint_{sname}", parent=hand, mesh_idx=wrist_cap_geo)
        gb.add_node(f"{name}_WristCuff_{sname}", parent=hand, mesh_idx=wrist_cuff_geo, translation=(0.0, 0.03, 0.0))

        # Wrapped Roblox hand enclosing the hilt at (0, -0.22, +0.16):
        # Back-of-hand palm sits behind hilt (z=-0.02), fingers wrap forward (+z=+0.26) & curl under, thumb locks across top!
        gb.add_node(f"{name}_PalmMesh_{sname}", parent=hand, mesh_idx=palm_geo, translation=(0.0, -0.20, -0.02))
        gb.add_node(f"{name}_FingersMesh_{sname}", parent=hand, mesh_idx=fingers_geo,
                    translation=(0.0, -0.25, +0.26), rotation_euler=(0.24, 0.0, 0.0))
        gb.add_node(f"{name}_FingerCurl_{sname}", parent=hand, mesh_idx=finger_curl_geo,
                    translation=(0.0, -0.37, +0.14))
        gb.add_node(f"{name}_ThumbMesh_{sname}", parent=hand, mesh_idx=thumb_geo,
                    translation=(-side * (palm_w * 0.44), -0.10, +0.14), rotation_euler=(0.12, side * 0.24, 0.0))

        # WeaponMount sits RIGHT INSIDE the wrapped fist hollow!
        gb.add_node(f"{name}_WeaponMount_{sname}", parent=hand, translation=(0.0, -0.22, 0.14))

    # =========================================================================
    # 5. ARTICULATED R15 LEGS (Tapered Segments + Gapless Joint Covers + EXACT Y=0.0000 Soles!)
    # =========================================================================
    ul_top = 0.88 * limb_bulk
    ul_bot = 0.78 * limb_bulk
    ll_top = 0.80 * limb_bulk
    ll_bot = 0.70 * limb_bulk

    hip_cap_geo = gb.add_mesh(f"{name}_HipCap", make_sphere_mesh(ul_top * 0.56, subdivisions=2), m_joint)
    upper_leg_geo = gb.add_mesh(
        f"{name}_UpperLegGeo",
        make_tapered_beveled_box(ul_top, ul_bot, 1.00, ul_top, ul_bot, bevel=0.11, segs=3),
        m_pants,
    )
    knee_cap_geo = gb.add_mesh(f"{name}_KneeCap", make_sphere_mesh(ul_bot * 0.54, subdivisions=2), m_accent)
    lower_leg_geo = gb.add_mesh(
        f"{name}_LowerLegGeo",
        make_tapered_beveled_box(ll_top, ll_bot, 0.92, ll_top, ll_bot, bevel=0.10, segs=3),
        m_shin,
    )
    # Ankle cover strictly <= 0.21 radius so bottom stays >= +0.03 above Y=0.0000 sole!
    ankle_cap_geo = gb.add_mesh(f"{name}_AnkleCap", make_sphere_mesh(0.20, subdivisions=2, scale_xyz=(1.45, 1.0, 1.45)), m_joint)
    shoe_geo = gb.add_mesh(f"{name}_ShoeGeo", make_beveled_box(0.86 * (0.85 + 0.15 * limb_bulk), 0.22, 1.14, bevel=0.06, segs=3), m_shoe)
    sole_geo = gb.add_mesh(f"{name}_SoleGeo", make_beveled_box(0.90 * (0.85 + 0.15 * limb_bulk), 0.10, 1.18, bevel=0.025, segs=2), m_sole)

    hip_x_actual = C["HIP_X"] * (0.75 + 0.25 * shoulder_w)
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        upper_leg = gb.add_node(
            f"{name}_UpperLeg_{sname}", parent=lower_torso,
            translation=(side * hip_x_actual, C["HIP_LOCAL_Y"], 0.0),
        )
        gb.add_node(f"{name}_HipJoint_{sname}", parent=upper_leg, mesh_idx=hip_cap_geo)
        gb.add_node(f"{name}_UpperLegMesh_{sname}", parent=upper_leg, mesh_idx=upper_leg_geo, translation=(0.0, -0.46, 0.0))

        lower_leg = gb.add_node(
            f"{name}_LowerLeg_{sname}", parent=upper_leg,
            translation=(0.0, -C["THIGH_LEN"], 0.0),
        )
        gb.add_node(f"{name}_KneeJoint_{sname}", parent=lower_leg, mesh_idx=knee_cap_geo, translation=(0.0, 0.0, 0.05))
        gb.add_node(f"{name}_LowerLegMesh_{sname}", parent=lower_leg, mesh_idx=lower_leg_geo, translation=(0.0, -0.43, 0.0))

        foot = gb.add_node(
            f"{name}_Foot_{sname}", parent=lower_leg,
            translation=(0.0, -C["SHIN_LEN"], 0.0),
        )
        gb.add_node(f"{name}_AnkleJoint_{sname}", parent=foot, mesh_idx=ankle_cap_geo)
        gb.add_node(f"{name}_ShoeMesh_{sname}", parent=foot, mesh_idx=shoe_geo, translation=(0.0, -0.05, 0.11))
        # Exact world sole bottom = 0.24 - 0.19 - 0.05 = 0.00000!
        gb.add_node(f"{name}_SoleMesh_{sname}", parent=foot, mesh_idx=sole_geo, translation=(0.0, -0.19, 0.11))


def audit_glb_ground_zero(gb, name):
    """Programmatically verify exact soleMinY == 0.00000, totalMinY == 0.00000 & hair chains."""
    parent_map = {}
    for pi, n in enumerate(gb.nodes):
        for ci in n.get("children", []):
            parent_map[ci] = pi

    def world_y(ni):
        y = 0.0
        cur = ni
        while cur is not None:
            t = gb.nodes[cur].get("translation")
            if t:
                y += t[1]
            cur = parent_map.get(cur)
        return y

    min_y = 1e9
    max_y = -1e9
    sole_min_y = 1e9
    hair_joints = 0
    for ni, n in enumerate(gb.nodes):
        if "_HairChain_" in n["name"] and ("_J0" in n["name"] or "_J1" in n["name"] or "_J2" in n["name"]):
            hair_joints += 1
        if "mesh" not in n:
            continue
        wy = world_y(ni)
        mesh = gb.meshes[n["mesh"]]
        pos_acc = gb.accessors[mesh["primitives"][0]["attributes"]["POSITION"]]
        lo_y = wy + pos_acc["min"][1]
        hi_y = wy + pos_acc["max"][1]
        min_y = min(min_y, lo_y)
        max_y = max(max_y, hi_y)
        if "SoleMesh" in n["name"]:
            sole_min_y = min(sole_min_y, lo_y)

    assert abs(sole_min_y) < 1e-4, f"{name} soleMinY={sole_min_y:.6f} != 0.0000!"
    assert abs(min_y) < 1e-4, f"{name} overall minY={min_y:.6f} != 0.0000!"
    assert hair_joints >= 9, f"{name} missing articulated hair joints ({hair_joints})"
    print(f"  [AUDIT PASS] {name}: soleMinY={sole_min_y:.5f}, totalMinY={min_y:.5f}, height={max_y:.3f}, hairJoints={hair_joints}")


def build_test_cast(out_dir):
    faces_dir = os.path.join(REPO_ROOT, "projects", "r15-fight-test-15s", "assets", "textures", "faces")
    face_azure = os.path.join(faces_dir, "azure_neutral.png")
    face_crimson = os.path.join(faces_dir, "crimson_neutral.png")
    os.makedirs(out_dir, exist_ok=True)

    # 1. BLUE (Azure) — Lean, upright silhouette (shoulder_w=0.94, limb_bulk=0.92), solid cap + layered locks + short side-swept bangs
    gb_az = GLBBuilder(scene_name="FighterAzure_R15")
    build_r15_fighter(
        gb_az,
        name="Azure",
        skin_255=(246, 214, 188),
        face_path=face_azure,
        torso_rgb=(42, 92, 174),
        pelvis_rgb=(32, 54, 98),
        accent_rgb=(236, 244, 254),
        emissive_rgb=(64, 226, 255),
        sleeve_rgb=(54, 108, 192),
        bracer_rgb=(34, 54, 92),
        pants_rgb=(38, 52, 78),
        shin_rgb=(56, 102, 176),
        shoe_rgb=(26, 32, 46),
        sole_rgb=(16, 18, 26),
        joint_rgb=(30, 42, 62),
        hair_rgb=(24, 42, 82),
        hair_hi_rgb=(38, 70, 128),
        hair_style="blue_layered",
        shoulder_w=0.94,
        limb_bulk=0.92,
        pauldron_rgb=None,
    )
    audit_glb_ground_zero(gb_az, "Azure")
    gb_az.save_glb(os.path.join(out_dir, "fighter_azure_r15.glb"))

    # 2. RED (Crimson) — Broad aggressive bruiser silhouette (shoulder_w=1.24, limb_bulk=1.12), swept-back + gold clasp + high 3-joint ponytail!
    gb_cr = GLBBuilder(scene_name="FighterCrimson_R15")
    build_r15_fighter(
        gb_cr,
        name="Crimson",
        skin_255=(240, 204, 176),
        face_path=face_crimson,
        torso_rgb=(174, 34, 46),
        pelvis_rgb=(60, 32, 42),
        accent_rgb=(238, 194, 78),
        emissive_rgb=(255, 78, 48),
        sleeve_rgb=(104, 32, 42),
        bracer_rgb=(192, 46, 56),
        pants_rgb=(50, 36, 44),
        shin_rgb=(142, 32, 44),
        shoe_rgb=(30, 24, 28),
        sole_rgb=(16, 14, 16),
        joint_rgb=(44, 30, 38),
        hair_rgb=(58, 18, 24),
        hair_hi_rgb=(98, 28, 36),
        hair_style="red_ponytail",
        shoulder_w=1.24,
        limb_bulk=1.12,
        pauldron_rgb=(238, 190, 74),
        clasp_rgb=(242, 198, 76),
    )
    audit_glb_ground_zero(gb_cr, "Crimson")
    gb_cr.save_glb(os.path.join(out_dir, "fighter_crimson_r15.glb"))

    # 3. Azure Katana (extended two-handed hilt with OffHandSocket!)
    build_weapon_glb(
        os.path.join(out_dir, "azure_katana.glb"),
        name="AzureKatana",
        length=3.55,
        width=0.16,
        thickness=0.052,
        curve=0.16,
        hilt_len=1.34,
        blade_rgb=(220, 236, 250),
        edge_emissive=(72, 232, 255),
        guard_rgb=(228, 206, 138),
        wrap_rgb=(24, 42, 74),
        pommel_rgb=(228, 206, 138),
    )

    # 4. Crimson Odachi (heavier broad war blade with extended two-handed hilt!)
    build_weapon_glb(
        os.path.join(out_dir, "crimson_odachi.glb"),
        name="CrimsonOdachi",
        length=4.00,
        width=0.25,
        thickness=0.072,
        curve=0.22,
        hilt_len=1.50,
        blade_rgb=(82, 86, 98),
        edge_emissive=(255, 68, 42),
        guard_rgb=(234, 184, 66),
        wrap_rgb=(54, 16, 22),
        pommel_rgb=(234, 184, 66),
    )


if __name__ == "__main__":
    default_out = os.path.join(REPO_ROOT, "projects", "r15-fight-test-15s", "assets", "models")
    out_dir = sys.argv[1] if len(sys.argv) > 1 else default_out
    build_test_cast(out_dir)
