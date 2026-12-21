#!/usr/bin/env python3
"""
Pure-Python Zero-Dependency Beveled R6 3D Character & Attached-Hair GLB Builder (v4)
====================================================================================
Builds production glTF 2.0 binary (.glb) 3D character models with:
  1. True mathematically-beveled R6 vinyl body parts (Legs, Pants, Shoes, Soles,
     Torso, Layered Outfits/Capes/Brooches/Chains, Sleeves, Hands, Neck, HeadMesh).
  2. Exact Ground-Zero Soles: minY == 0.000 in model space (zero floating offset!).
  3. Exact Articulated Bone Hierarchy + Palm/Crown Sockets:
       <Name>
         ├── <Name>_Leg_L / _Leg_R  (pivot at Y=2.00; Sole bottom at exact Y=0.000)
         └── <Name>_Torso           (pivot at Y=2.00; X:±1.00, Y:0..2.00, Z:±0.52)
               ├── <Name>_TorsoMesh + embedded flush outfit/collar/cape/brooch meshes
               ├── <Name>_Arm_L / _Arm_R (pivot at X=±1.49, Y=1.72)
               │     └── Sleeve, Hand, <Name>_HandSocket_L/R (0, -1.43, +0.06)
               └── <Name>_Head      (pivot at Y=2.02)
                     ├── <Name>_Neck
                     ├── <Name>_HeadMesh (single primitive, front-only face UV!)
                     ├── <Name>_CrownSocket (0, 1.30, 0)
                     ├── <Name>_Hair (100% attached face-clamped molded ScalpCap
                     │                + Catmull-Rom flattened-diamond anime hair locks!)
                     └── optional <Name>_Crown (embedded snugly into the hair crest!)
  4. Embedded PNG PBR textures (face + optional cardigan/denim cloth maps) directly
     inside the GLB binary chunk so models work standalone AND remain 100% drop-in
     compatible with Three.js `createGroundedRig()` dynamic `setFace()` expressions.

Zero external 3D dependencies (no Blender, no numpy, no Node needed): uses only
Python stdlib (`math`, `json`, `struct`, `os`) + Pillow (`PIL`) for PNG encoding.

Usage:
    python3 scripts/build_v4_characters_glb.py
"""

import io
import json
import math
import os
import struct
from PIL import Image

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_DIR = os.path.join(REPO_ROOT, "assets", "characters")
TEX_MAIN = os.path.join(REPO_ROOT, "assets", "characters", "textures")
TEX_PART3 = os.path.join(REPO_ROOT, "projects", "blind-prince-part3", "assets", "textures")


# =============================================================================
# 1. PURE-PYTHON VECTOR & SPLINE MATH
# =============================================================================

def v_add(a, b): return (a[0] + b[0], a[1] + b[1], a[2] + b[2])
def v_sub(a, b): return (a[0] - b[0], a[1] - b[1], a[2] - b[2])
def v_mul(a, s): return (a[0] * s, a[1] * s, a[2] * s)
def v_dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
def v_cross(a, b):
    return (
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    )
def v_len(a): return math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2])
def v_norm(a):
    l = v_len(a)
    return (a[0] / l, a[1] / l, a[2] / l) if l > 1e-8 else (0.0, 1.0, 0.0)
def clamp(v, lo, hi): return lo if v < lo else (hi if v > hi else v)


def euler_xyz_to_quat(rx, ry, rz):
    """Convert XYZ intrinsic Euler angles (radians) to glTF quaternion [x, y, z, w]."""
    cx, sx = math.cos(rx * 0.5), math.sin(rx * 0.5)
    cy, sy = math.cos(ry * 0.5), math.sin(ry * 0.5)
    cz, sz = math.cos(rz * 0.5), math.sin(rz * 0.5)
    qx = sx * cy * cz + cx * sy * sz
    qy = cx * sy * cz - sx * cy * sz
    qz = cx * cy * sz + sx * sy * cz
    qw = cx * cy * cz - sx * sy * sz
    return [qx, qy, qz, qw]


def srgb_to_linear(c):
    c = c / 255.0
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def rgb255_linear(rgb):
    return [srgb_to_linear(rgb[0]), srgb_to_linear(rgb[1]), srgb_to_linear(rgb[2]), 1.0]


def catmull_rom_4d(pts, segs_per_span=6):
    """Evaluate smooth Catmull-Rom spline over [(x, y, z, r), ...] control points."""
    n = len(pts)
    if n < 2:
        return list(pts)
    ext = [pts[0]] + list(pts) + [pts[-1]]
    out = []
    for i in range(n - 1):
        p0, p1, p2, p3 = ext[i], ext[i + 1], ext[i + 2], ext[i + 3]
        steps = segs_per_span if i < n - 2 else segs_per_span + 1
        for s in range(steps):
            t = s / float(segs_per_span)
            t2 = t * t
            t3 = t2 * t
            row = []
            for k in range(4):
                v = 0.5 * (
                    (2.0 * p1[k])
                    + (-p0[k] + p2[k]) * t
                    + (2.0 * p0[k] - 5.0 * p1[k] + 4.0 * p2[k] - p3[k]) * t2
                    + (-p0[k] + 3.0 * p1[k] - 3.0 * p2[k] + p3[k]) * t3
                )
                row.append(v)
            row[3] = max(0.04, row[3])
            out.append(tuple(row))
    return out


# =============================================================================
# 2. PROCEDURAL 3D MESH GENERATORS (WATER-TIGHT, SMOOTH NORMALS, CLEAN UVS)
# =============================================================================

class MeshData:
    """Stores triangulated positions, normals, UVs and triangle indices."""
    __slots__ = ("positions", "normals", "uvs", "indices")

    def __init__(self, positions, normals, uvs, indices):
        self.positions = positions
        self.normals = normals
        self.uvs = uvs
        self.indices = indices

    def recompute_smooth_normals(self):
        acc = [[0.0, 0.0, 0.0] for _ in range(len(self.positions))]
        for i in range(0, len(self.indices), 3):
            ia, ib, ic = self.indices[i], self.indices[i + 1], self.indices[i + 2]
            pa, pb, pc = self.positions[ia], self.positions[ib], self.positions[ic]
            fn = v_cross(v_sub(pb, pa), v_sub(pc, pa))
            for idx in (ia, ib, ic):
                acc[idx][0] += fn[0]
                acc[idx][1] += fn[1]
                acc[idx][2] += fn[2]
        self.normals = [v_norm(n) for n in acc]
        return self


def _axis_bevel_grid(size, r, segs):
    """1D sample coordinates along [-size/2, +size/2] with dense rings inside bevels."""
    half = size * 0.5
    inner = max(0.0, half - r)
    pts = []
    # Negative bevel zone [-half .. -inner]
    for i in range(segs):
        ang = (i / float(segs)) * (math.pi * 0.5)
        pts.append(-inner - r * math.cos(ang))
    pts.append(-inner)
    if inner > 1e-4:
        pts.append(0.0)
    pts.append(inner)
    for i in range(1, segs + 1):
        ang = (i / float(segs)) * (math.pi * 0.5)
        pts.append(inner + r * math.sin(ang))
    return pts, inner, r


def make_beveled_box(sx, sy, sz, bevel=0.06, segs=3, front_face_uv=False, box_uv=False):
    """
    Exact Euclidean Minkowski-sum rounded R6 vinyl box:
      inner_box([-hx..hx, -hy..hy, -hz..hz]) + sphere(r).
    Guarantees 100% watertight seams, flat crisp faces, smooth rounded corners,
    and exact outward normals.
    If front_face_uv=True, maps ONLY front (+Z) face triangles onto [0,1]x[0,1]
    for dynamic Roblox face textures while mapping all other triangles to (0.01,0.01)
    (solid corner skin pixel) so sides/back never smear.
    """
    r = min(bevel, sx * 0.46, sy * 0.46, sz * 0.46)
    gx, hx, _ = _axis_bevel_grid(sx, r, segs)
    gy, hy, _ = _axis_bevel_grid(sy, r, segs)
    gz, hz, _ = _axis_bevel_grid(sz, r, segs)

    def project(px, py, pz):
        cx = clamp(px, -hx, hx)
        cy = clamp(py, -hy, hy)
        cz = clamp(pz, -hz, hz)
        dx, dy, dz = px - cx, py - cy, pz - cz
        dl = math.sqrt(dx * dx + dy * dy + dz * dz)
        if dl < 1e-8:
            # Fallback to dominant face axis
            ax, ay, az = abs(px) / (sx * 0.5 + 1e-8), abs(py) / (sy * 0.5 + 1e-8), abs(pz) / (sz * 0.5 + 1e-8)
            if az >= ax and az >= ay:
                nx, ny, nz = 0.0, 0.0, 1.0 if pz >= 0 else -1.0
            elif ay >= ax:
                nx, ny, nz = 0.0, 1.0 if py >= 0 else -1.0, 0.0
            else:
                nx, ny, nz = 1.0 if px >= 0 else -1.0, 0.0, 0.0
        else:
            nx, ny, nz = dx / dl, dy / dl, dz / dl
        vx, vy, vz = cx + nx * r, cy + ny * r, cz + nz * r
        return (vx, vy, vz), (nx, ny, nz)

    positions, normals, uvs, indices = [], [], [], []

    # 6 faces with CCW outward winding:
    # (u_grid, v_grid, mapper(u, v) -> (px, py, pz), face_tag)
    faces = [
        (gx, gy, lambda u, v: (u, v, sz * 0.5), "+Z"),
        (list(reversed(gx)), gy, lambda u, v: (u, v, -sz * 0.5), "-Z"),
        (list(reversed(gz)), gy, lambda u, v: (sx * 0.5, v, u), "+X"),
        (gz, gy, lambda u, v: (-sx * 0.5, v, u), "-X"),
        (gx, list(reversed(gz)), lambda u, v: (u, sy * 0.5, v), "+Y"),
        (gx, gz, lambda u, v: (u, -sy * 0.5, v), "-Y"),
    ]

    for ug, vg, mapper, tag in faces:
        nu, nv = len(ug), len(vg)
        base = len(positions)
        for j, vv in enumerate(vg):
            for i, uu in enumerate(ug):
                px, py, pz = mapper(uu, vv)
                pos, nrm = project(px, py, pz)
                positions.append(pos)
                normals.append(nrm)
                if front_face_uv:
                    if tag == "+Z" and nrm[2] > 0.42:
                        fu = clamp(0.5 + pos[0] / 1.32, 0.01, 0.99)
                        fv = clamp(0.5 - pos[1] / 1.24, 0.01, 0.99)
                        uvs.append((fu, fv))
                    else:
                        uvs.append((0.01, 0.01))
                elif box_uv:
                    # Clean planar tileable cloth/denim UV per face
                    u_n = i / float(nu - 1)
                    v_n = 1.0 - j / float(nv - 1)
                    uvs.append((u_n, v_n))
                else:
                    uvs.append((i / float(nu - 1), 1.0 - j / float(nv - 1)))

        for j in range(nv - 1):
            for i in range(nu - 1):
                a = base + j * nu + i
                b = a + 1
                c = a + nu + 1
                d = a + nu
                indices.extend([a, b, c, a, c, d])

    return MeshData(positions, normals, uvs, indices)


def make_cylinder(r_bot, r_top, height, segs=24, bevel=0.02, cap_ends=True):
    """Smooth vertical cylinder/frustum along Y centered at Y=0 with beveled rims."""
    hh = height * 0.5
    b = min(bevel, height * 0.28, max(r_bot, r_top) * 0.35)
    # Profile rings (radius, y, nr_hint, ny_hint)
    if b > 1e-4:
        rings = [
            (max(0.001, r_bot - b), -hh),
            (r_bot, -hh + b),
            (r_top, hh - b),
            (max(0.001, r_top - b), hh),
        ]
    else:
        rings = [(r_bot, -hh), (r_top, hh)]

    positions, normals, uvs, indices = [], [], [], []
    n_rings = len(rings)

    for ri, (rad, y) in enumerate(rings):
        v_coord = 1.0 - ri / float(max(1, n_rings - 1))
        for si in range(segs + 1):
            ang = (si / float(segs)) * math.tau
            ca, sa = math.cos(ang), math.sin(ang)
            positions.append((rad * ca, y, rad * sa))
            normals.append((ca, 0.0, sa))
            uvs.append((si / float(segs), v_coord))

    stride = segs + 1
    for ri in range(n_rings - 1):
        for si in range(segs):
            a = ri * stride + si
            b_idx = a + 1
            c = a + stride + 1
            d = a + stride
            # Outward CCW when viewed from outside (+X/+Z): a -> d -> c -> b
            indices.extend([a, d, c, a, c, b_idx])

    if cap_ends:
        # Top cap (+Y)
        top_center = len(positions)
        positions.append((0.0, hh, 0.0))
        normals.append((0.0, 1.0, 0.0))
        uvs.append((0.5, 0.5))
        top_rad = rings[-1][0]
        top_start = len(positions)
        for si in range(segs + 1):
            ang = (si / float(segs)) * math.tau
            ca, sa = math.cos(ang), math.sin(ang)
            positions.append((top_rad * ca, hh, top_rad * sa))
            normals.append((0.0, 1.0, 0.0))
            uvs.append((0.5 + 0.5 * ca, 0.5 + 0.5 * sa))
        for si in range(segs):
            indices.extend([top_center, top_start + si + 1, top_start + si])

        # Bottom cap (-Y)
        bot_center = len(positions)
        positions.append((0.0, -hh, 0.0))
        normals.append((0.0, -1.0, 0.0))
        uvs.append((0.5, 0.5))
        bot_rad = rings[0][0]
        bot_start = len(positions)
        for si in range(segs + 1):
            ang = (si / float(segs)) * math.tau
            ca, sa = math.cos(ang), math.sin(ang)
            positions.append((bot_rad * ca, -hh, bot_rad * sa))
            normals.append((0.0, -1.0, 0.0))
            uvs.append((0.5 + 0.5 * ca, 0.5 + 0.5 * sa))
        for si in range(segs):
            indices.extend([bot_center, bot_start + si, bot_start + si + 1])

    mesh = MeshData(positions, normals, uvs, indices)
    mesh.recompute_smooth_normals()
    return mesh


def make_torus(major_r, minor_r, major_segs=28, minor_segs=14, squash_y=1.0):
    """Smooth torus in XZ plane centered at origin (ideal for collars, wrist scarfs, hair buns, crowns)."""
    positions, normals, uvs, indices = [], [], [], []
    for i in range(major_segs + 1):
        u = (i / float(major_segs)) * math.tau
        cu, su = math.cos(u), math.sin(u)
        for j in range(minor_segs + 1):
            v = (j / float(minor_segs)) * math.tau
            cv, sv = math.cos(v), math.sin(v)
            r = major_r + minor_r * cv
            px = r * cu
            py = minor_r * sv * squash_y
            pz = r * su
            nx = cv * cu
            ny = sv / max(0.2, squash_y)
            nz = cv * su
            positions.append((px, py, pz))
            normals.append(v_norm((nx, ny, nz)))
            uvs.append((i / float(major_segs), j / float(minor_segs)))

    stride = minor_segs + 1
    for i in range(major_segs):
        for j in range(minor_segs):
            a = i * stride + j
            b = (i + 1) * stride + j
            c = (i + 1) * stride + (j + 1)
            d = i * stride + (j + 1)
            indices.extend([a, d, c, a, c, b])

    return MeshData(positions, normals, uvs, indices)


def make_icosphere(subdivisions=3):
    """Subdivided unit icosphere (vertices on unit sphere, CCW outward faces)."""
    phi = (1.0 + math.sqrt(5.0)) * 0.5
    verts = [
        v_norm((-1, phi, 0)), v_norm((1, phi, 0)), v_norm((-1, -phi, 0)), v_norm((1, -phi, 0)),
        v_norm((0, -1, phi)), v_norm((0, 1, phi)), v_norm((0, -1, -phi)), v_norm((0, 1, -phi)),
        v_norm((phi, 0, -1)), v_norm((phi, 0, 1)), v_norm((-phi, 0, -1)), v_norm((-phi, 0, 1)),
    ]
    faces = [
        (0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11),
        (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8),
        (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9),
        (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1),
    ]
    for _ in range(subdivisions):
        cache = {}
        new_faces = []
        def mid(i1, i2):
            key = (i1, i2) if i1 < i2 else (i2, i1)
            if key in cache:
                return cache[key]
            m = v_norm(v_mul(v_add(verts[i1], verts[i2]), 0.5))
            idx = len(verts)
            verts.append(m)
            cache[key] = idx
            return idx
        for a, b, c in faces:
            ab, bc, ca = mid(a, b), mid(b, c), mid(c, a)
            new_faces.extend([(a, ab, ca), (b, bc, ab), (c, ca, bc), (ab, bc, ca)])
        faces = new_faces
    return verts, faces


def make_molded_scalp_dome(rx=0.81, ry=0.64, rz=0.79, face_clamp_z=0.14, face_clamp_y=0.28, temple_wrap=0.42):
    """
    EXACT HAIR-ATTACHMENT FIX (Zero Temple Gap + Zero Forehead Dark Bleed!):
    Molds a subdivided icosphere around HeadMesh (X:±0.69, Y:+0.02..+1.34, Z:±0.65)
    when placed at (0, 0.96, -0.08) inside <Name>_Head:
      - Across the front face (|vx| <= 0.55 and vy < face_clamp_y): clamps vz <= face_clamp_z
        so the dome stays safely INSIDE the head, NEVER bleeding onto forehead/eyes!
      - Along the left & right temples (|vx| > 0.55): smoothly flares the forward Z boundary
        out by `temple_wrap` so the scalp hugs right around the rounded temple bevels with
        ZERO exposed skin gaps from front, 3/4, OR side profile!
    """
    verts, faces = make_icosphere(subdivisions=3)
    molded = []
    uvs = []
    for vx, vy, vz in verts:
        ax = abs(vx)
        # Smooth temple flare so side temples hug past x=±0.69 cleanly without poking the flat front!
        t_side = clamp((ax - 0.56) / 0.36, 0.0, 1.0)
        t_smooth = t_side * t_side * (3.0 - 2.0 * t_side)
        max_z = face_clamp_z + temple_wrap * t_smooth
        if vz > max_z and vy < face_clamp_y:
            # Smooth vertical transition near brow hairline so no sharp pinch ridge forms
            blend = clamp((face_clamp_y - vy) / 0.16, 0.0, 1.0)
            vz = vz * (1.0 - blend) + max_z * blend
        # Gentle tuck under the nape so back hair dome hugs the lower skull cleanly
        molded.append((vx * rx, vy * ry, vz * rz))
        uvs.append((0.5 + 0.5 * vx, 0.5 - 0.5 * vy))

    indices = []
    for a, b, c in faces:
        indices.extend([a, b, c])

    mesh = MeshData(molded, [(0, 1, 0)] * len(molded), uvs, indices)
    mesh.recompute_smooth_normals()
    return mesh


def make_diamond_hair_lock(pts_xyzr, twist_rad=0.0, segs_per_span=6, width_scale=1.0, thick_scale=1.0):
    """
    Sculpted 3D Anime Hair Lock (Gary v3 Flattened-Diamond Cross-Section):
    Sweeps a 4-point flattened anime-diamond cross-section along a smooth
    Catmull-Rom spline in Three.js Y-up space (local to <Name>_Head), with
    consistent outward-anchored Frenet frame (zero twist-flipping!), closed root
    cap (embedded inside ScalpCap), and clean pointed anime tip!
    """
    samples = catmull_rom_4d(pts_xyzr, segs_per_span=segs_per_span)
    n = len(samples)
    head_center = (0.0, 0.72, 0.0)

    # 4-point flattened anime diamond profile (u = tangential width, v = outward thickness)
    profile = [
        (0.0, +0.088 * thick_scale),
        (+0.125 * width_scale, +0.012 * thick_scale),
        (0.0, -0.058 * thick_scale),
        (-0.125 * width_scale, +0.012 * thick_scale),
    ]
    n_prof = len(profile)

    positions, uvs, indices = [], [], []
    ct, st = math.cos(twist_rad), math.sin(twist_rad)

    prev_out = None
    for i, (px, py, pz, rad) in enumerate(samples):
        if i == 0:
            tang = v_norm(v_sub(samples[1][:3], samples[0][:3]))
        elif i == n - 1:
            tang = v_norm(v_sub(samples[-1][:3], samples[-2][:3]))
        else:
            tang = v_norm(v_sub(samples[i + 1][:3], samples[i - 1][:3]))

        # Outward vector pointing away from head center, orthogonalized to tangent
        radial = v_sub((px, py, pz), head_center)
        out = v_sub(radial, v_mul(tang, v_dot(radial, tang)))
        if v_len(out) < 1e-4:
            out = prev_out if prev_out is not None else (0.0, 0.0, 1.0)
            out = v_sub(out, v_mul(tang, v_dot(out, tang)))
        out = v_norm(out)
        if prev_out is not None and v_dot(out, prev_out) < 0.0:
            out = v_mul(out, -1.0)
        prev_out = out

        # Side axis perpendicular to tangent and outward normal
        side = v_norm(v_cross(tang, out))
        out = v_norm(v_cross(side, tang))

        # Apply optional subtle roll twist
        side_r = v_add(v_mul(side, ct), v_mul(out, st))
        out_r = v_sub(v_mul(out, ct), v_mul(side, st))

        v_coord = i / float(max(1, n - 1))
        for j, (pu, pv) in enumerate(profile):
            off = v_add(v_mul(side_r, pu * rad), v_mul(out_r, pv * rad))
            positions.append(v_add((px, py, pz), off))
            uvs.append((j / float(n_prof), v_coord))

    # Connect rings with outward CCW winding
    for i in range(n - 1):
        r0 = i * n_prof
        r1 = (i + 1) * n_prof
        for j in range(n_prof):
            jn = (j + 1) % n_prof
            a, b = r0 + j, r0 + jn
            c, d = r1 + jn, r1 + j
            indices.extend([a, b, c, a, c, d])

    # Cap root (index 0) and point tip (index n-1)
    root_idx = len(positions)
    positions.append(samples[0][:3])
    uvs.append((0.5, 0.0))
    for j in range(n_prof):
        jn = (j + 1) % n_prof
        indices.extend([root_idx, jn, j])

    # Sharp tapered apex extending 0.03 along final tangent
    last_t = v_norm(v_sub(samples[-1][:3], samples[-2][:3]))
    tip_pos = v_add(samples[-1][:3], v_mul(last_t, 0.035))
    tip_idx = len(positions)
    positions.append(tip_pos)
    uvs.append((0.5, 1.0))
    last_ring = (n - 1) * n_prof
    for j in range(n_prof):
        jn = (j + 1) % n_prof
        indices.extend([tip_idx, last_ring + j, last_ring + jn])

    mesh = MeshData(positions, [(0, 1, 0)] * len(positions), uvs, indices)
    mesh.recompute_smooth_normals()
    return mesh


def make_cape_sheet(top_w=1.82, bot_w=2.36, height=3.15, depth_curve=0.38, thickness=0.11, cols=10, rows=12):
    """
    Smooth billowing royal/mentor cape mesh whose top edge wraps cleanly around the back
    shoulders (placed at Torso local (0, 1.92, -0.535)) so the inner face embeds inside
    TorsoMesh (z=-0.52) while the outer face stays cleanly outside across 100% of the back!
    """
    positions, uvs, indices = [], [], []

    def eval_surface(u, v, side_sign):
        # u in [-1, 1], v in [0 (top shoulder), 1 (bottom hem)]
        w = (top_w * (1.0 - v) + bot_w * v) * 0.5
        x = u * w
        y = -v * height
        # Gentle billow away from legs + subtle pleated wave along hem (never dips into torso!)
        pleat = math.sin(u * math.pi * 2.5) * 0.040 * (v ** 1.3)
        z = -depth_curve * (v ** 1.12) - 0.08 * math.sin(v * math.pi) + pleat
        z += side_sign * (thickness * 0.5)
        return (x, y, z)

    # Outer (-Z facing back) & inner (+Z facing body) grids
    def add_grid(side_sign, flip):
        base = len(positions)
        for r in range(rows + 1):
            v = r / float(rows)
            for c in range(cols + 1):
                u = (c / float(cols)) * 2.0 - 1.0
                positions.append(eval_surface(u, v, side_sign))
                uvs.append((c / float(cols), v))
        stride = cols + 1
        for r in range(rows):
            for c in range(cols):
                a = base + r * stride + c
                b = a + 1
                cc = a + stride + 1
                d = a + stride
                if flip:
                    indices.extend([a, d, cc, a, cc, b])
                else:
                    indices.extend([a, b, cc, a, cc, d])
        return base

    b_in = add_grid(+1.0, flip=False)
    b_out = add_grid(-1.0, flip=True)
    stride = cols + 1

    # Stitch all 4 borders watertight
    # Top edge (r=0)
    for c in range(cols):
        i0, i1 = b_in + c, b_in + c + 1
        o0, o1 = b_out + c, b_out + c + 1
        indices.extend([i0, o0, o1, i0, o1, i1])
    # Bottom hem (r=rows)
    for c in range(cols):
        i0, i1 = b_in + rows * stride + c, b_in + rows * stride + c + 1
        o0, o1 = b_out + rows * stride + c, b_out + rows * stride + c + 1
        indices.extend([i0, i1, o1, i0, o1, o0])
    # Left edge (c=0)
    for r in range(rows):
        i0, i1 = b_in + r * stride, b_in + (r + 1) * stride
        o0, o1 = b_out + r * stride, b_out + (r + 1) * stride
        indices.extend([i0, i1, o1, i0, o1, o0])
    # Right edge (c=cols)
    for r in range(rows):
        i0, i1 = b_in + r * stride + cols, b_in + (r + 1) * stride + cols
        o0, o1 = b_out + r * stride + cols, b_out + (r + 1) * stride + cols
        indices.extend([i0, o0, o1, i0, o1, i1])

    mesh = MeshData(positions, [(0, 0, -1)] * len(positions), uvs, indices)
    mesh.recompute_smooth_normals()
    return mesh


def make_crown_spire(base_r=0.11, height=0.34, segs=4):
    """Sharp royal gold spire/pyramid for crowns."""
    return make_cylinder(base_r, 0.015, height, segs=segs, bevel=0.008, cap_ends=True)


# =============================================================================
# 3. GLTF 2.0 BINARY (.GLB) PACKAGER (PURE PYTHON STDLIB)
# =============================================================================

class GLBBuilder:
    def __init__(self, scene_name="Scene"):
        self.scene_name = scene_name
        self.nodes = []
        self.root_nodes = []
        self.meshes = []
        self.materials = []
        self.textures = []
        self.images = []
        self.samplers = []
        self.accessors = []
        self.buffer_views = []
        self.bin_chunks = bytearray()
        self._sampler_clamp = None
        self._sampler_repeat = None

    def _pad4(self):
        rem = len(self.bin_chunks) % 4
        if rem:
            self.bin_chunks.extend(b"\x00" * (4 - rem))

    def _add_buffer_view(self, raw_bytes, target=None):
        self._pad4()
        offset = len(self.bin_chunks)
        self.bin_chunks.extend(raw_bytes)
        bv = {"buffer": 0, "byteOffset": offset, "byteLength": len(raw_bytes)}
        if target is not None:
            bv["target"] = target
        idx = len(self.buffer_views)
        self.buffer_views.append(bv)
        return idx

    def _ensure_sampler(self, clamp_edge=False):
        if clamp_edge:
            if self._sampler_clamp is None:
                self._sampler_clamp = len(self.samplers)
                self.samplers.append({
                    "magFilter": 9729, "minFilter": 9987,
                    "wrapS": 33071, "wrapT": 33071,
                })
            return self._sampler_clamp
        if self._sampler_repeat is None:
            self._sampler_repeat = len(self.samplers)
            self.samplers.append({
                "magFilter": 9729, "minFilter": 9987,
                "wrapS": 10497, "wrapT": 10497,
            })
        return self._sampler_repeat

    def add_image_texture(self, name, png_bytes, clamp_edge=False):
        bv = self._add_buffer_view(png_bytes)
        img_idx = len(self.images)
        self.images.append({"name": name, "mimeType": "image/png", "bufferView": bv})
        tex_idx = len(self.textures)
        self.textures.append({
            "name": name,
            "sampler": self._ensure_sampler(clamp_edge=clamp_edge),
            "source": img_idx,
        })
        return tex_idx

    def add_material(self, name, rgb255=(220, 220, 220), roughness=0.55, metallic=0.0,
                     tex_idx=None, emissive255=None, emissive_scale=1.0, double_sided=False):
        pbr = {
            "roughnessFactor": float(roughness),
            "metallicFactor": float(metallic),
        }
        if tex_idx is not None:
            pbr["baseColorTexture"] = {"index": tex_idx}
            pbr["baseColorFactor"] = [1.0, 1.0, 1.0, 1.0]
        else:
            pbr["baseColorFactor"] = rgb255_linear(rgb255)
        mat = {"name": name, "pbrMetallicRoughness": pbr}
        if emissive255 is not None:
            el = rgb255_linear(emissive255)[:3]
            mat["emissiveFactor"] = [min(1.0, c * emissive_scale) for c in el]
        if double_sided:
            mat["doubleSided"] = True
        idx = len(self.materials)
        self.materials.append(mat)
        return idx

    def add_mesh(self, name, mesh_data, mat_idx):
        n_verts = len(mesh_data.positions)
        assert n_verts == len(mesh_data.normals) == len(mesh_data.uvs)

        # Pack POSITION
        pos_buf = bytearray()
        min_p = [1e9, 1e9, 1e9]
        max_p = [-1e9, -1e9, -1e9]
        for x, y, z in mesh_data.positions:
            pos_buf.extend(struct.pack("<3f", x, y, z))
            if x < min_p[0]: min_p[0] = x
            if y < min_p[1]: min_p[1] = y
            if z < min_p[2]: min_p[2] = z
            if x > max_p[0]: max_p[0] = x
            if y > max_p[1]: max_p[1] = y
            if z > max_p[2]: max_p[2] = z
        bv_pos = self._add_buffer_view(bytes(pos_buf), target=34962)
        acc_pos = len(self.accessors)
        self.accessors.append({
            "bufferView": bv_pos, "componentType": 5126, "count": n_verts,
            "type": "VEC3", "min": min_p, "max": max_p,
        })

        # Pack NORMAL
        nrm_buf = bytearray()
        for nx, ny, nz in mesh_data.normals:
            nrm_buf.extend(struct.pack("<3f", nx, ny, nz))
        bv_nrm = self._add_buffer_view(bytes(nrm_buf), target=34962)
        acc_nrm = len(self.accessors)
        self.accessors.append({
            "bufferView": bv_nrm, "componentType": 5126, "count": n_verts, "type": "VEC3",
        })

        # Pack TEXCOORD_0
        uv_buf = bytearray()
        for u, v in mesh_data.uvs:
            uv_buf.extend(struct.pack("<2f", u, v))
        bv_uv = self._add_buffer_view(bytes(uv_buf), target=34962)
        acc_uv = len(self.accessors)
        self.accessors.append({
            "bufferView": bv_uv, "componentType": 5126, "count": n_verts, "type": "VEC2",
        })

        # Pack INDICES (uint16 if <= 65535 else uint32)
        use_u32 = n_verts > 65535
        idx_fmt = "<I" if use_u32 else "<H"
        idx_ctype = 5125 if use_u32 else 5123
        idx_buf = bytearray()
        for idx_val in mesh_data.indices:
            idx_buf.extend(struct.pack(idx_fmt, idx_val))
        bv_idx = self._add_buffer_view(bytes(idx_buf), target=34963)
        acc_idx = len(self.accessors)
        self.accessors.append({
            "bufferView": bv_idx, "componentType": idx_ctype,
            "count": len(mesh_data.indices), "type": "SCALAR",
        })

        mesh_idx = len(self.meshes)
        self.meshes.append({
            "name": f"{name}_Mesh",
            "primitives": [{
                "attributes": {
                    "POSITION": acc_pos,
                    "NORMAL": acc_nrm,
                    "TEXCOORD_0": acc_uv,
                },
                "indices": acc_idx,
                "material": mat_idx,
            }],
        })
        return mesh_idx

    def add_node(self, name, parent=None, mesh_idx=None, translation=None,
                 rotation_euler=None, scale=None):
        node = {"name": name}
        if mesh_idx is not None:
            node["mesh"] = mesh_idx
        if translation is not None and any(abs(v) > 1e-6 for v in translation):
            node["translation"] = [float(v) for v in translation]
        if rotation_euler is not None and any(abs(v) > 1e-6 for v in rotation_euler):
            node["rotation"] = euler_xyz_to_quat(*rotation_euler)
        if scale is not None and any(abs(v - 1.0) > 1e-6 for v in scale):
            node["scale"] = [float(v) for v in scale]
        idx = len(self.nodes)
        self.nodes.append(node)
        if parent is None:
            self.root_nodes.append(idx)
        else:
            self.nodes[parent].setdefault("children", []).append(idx)
        return idx

    def save_glb(self, out_path):
        self._pad4()
        gltf = {
            "asset": {"version": "2.0", "generator": "Antigravity v4 Pure-Python R6 GLB Builder"},
            "scene": 0,
            "scenes": [{"name": self.scene_name, "nodes": self.root_nodes}],
            "nodes": self.nodes,
            "meshes": self.meshes,
            "materials": self.materials,
            "accessors": self.accessors,
            "bufferViews": self.buffer_views,
            "buffers": [{"byteLength": len(self.bin_chunks)}],
        }
        if self.textures:
            gltf["textures"] = self.textures
            gltf["images"] = self.images
            gltf["samplers"] = self.samplers

        json_bytes = json.dumps(gltf, separators=(",", ":")).encode("utf-8")
        # Pad JSON chunk with ASCII spaces (0x20) per glTF 2.0 spec
        j_pad = (4 - (len(json_bytes) % 4)) % 4
        json_bytes += b" " * j_pad

        bin_bytes = bytes(self.bin_chunks)
        total_len = 12 + 8 + len(json_bytes) + 8 + len(bin_bytes)

        os.makedirs(os.path.dirname(out_path), exist_ok=True)
        with open(out_path, "wb") as f:
            f.write(struct.pack("<4sII", b"glTF", 2, total_len))
            f.write(struct.pack("<I4s", len(json_bytes), b"JSON"))
            f.write(json_bytes)
            f.write(struct.pack("<I4s", len(bin_bytes), b"BIN\x00"))
            f.write(bin_bytes)
        print(f"[GLB v4] Exported {os.path.relpath(out_path, REPO_ROOT)} ({total_len:,} bytes | nodes={len(self.nodes)} | meshes={len(self.meshes)})")


# =============================================================================
# 4. TEXTURE COMPOSITOR (COMPOSITE FACE ON SOLID SKIN FOR STANDALONE GLB!)
# =============================================================================

def load_face_png_on_skin(face_path, skin_rgb255, size=512):
    """Composite transparent face PNG onto solid skin background so UV (0.01,0.01) is 100% pure skin."""
    bg = Image.new("RGBA", (size, size), (*skin_rgb255, 255))
    if face_path and os.path.isfile(face_path):
        fg = Image.open(face_path).convert("RGBA").resize((size, size), Image.LANCZOS)
        bg = Image.alpha_composite(bg, fg)
    buf = io.BytesIO()
    bg.convert("RGB").save(buf, format="PNG", optimize=True)
    return buf.getvalue()


def load_resized_png(img_path, max_dim=512):
    im = Image.open(img_path).convert("RGB")
    if max(im.size) > max_dim:
        im = im.resize((max_dim, max_dim), Image.LANCZOS)
    buf = io.BytesIO()
    im.save(buf, format="PNG", optimize=True)
    return buf.getvalue()


# =============================================================================
# 5. BASE BEVELED R6 CHARACTER RIG (GROUND-ZERO SOLES + FLUSH SOCKETS)
# =============================================================================

def build_base_r6_v4(
    gb, name, skin_255, face_path,
    torso_mat, sleeve_mat, pants_mat, shoe_mat, sole_mat,
    tall=1.0, shoulder_w=1.0,
):
    """
    Creates the full articulated beveled R6 skeleton with exact ground-zero soles
    (minY == 0.000 in model space!) and palm/crown sockets.
    Returns dict of key bone node indices.
    """
    m_skin = gb.add_material(f"{name}_Skin", skin_255, roughness=0.48)
    face_png = load_face_png_on_skin(face_path, skin_255, size=512)
    face_tex = gb.add_image_texture(f"{name}_FaceTex", face_png, clamp_edge=True)
    m_face = gb.add_material(f"{name}_HeadFace", roughness=0.44, tex_idx=face_tex)

    root = gb.add_node(name, scale=(1.0, tall, 1.0) if abs(tall - 1.0) > 1e-4 else None)

    # --- LEGS (pivot at Y=2.00; Sole center at -1.935, height=0.13 => bottom = exact 0.000!) ---
    pants_mesh = gb.add_mesh(f"{name}_PantsGeo", make_beveled_box(0.94, 1.56, 0.94, bevel=0.12, segs=3, box_uv=True), pants_mat)
    shoe_mesh = gb.add_mesh(f"{name}_ShoeGeo", make_beveled_box(0.98, 0.34, 1.18, bevel=0.09, segs=3), shoe_mat)
    sole_mesh = gb.add_mesh(f"{name}_SoleGeo", make_beveled_box(1.02, 0.13, 1.22, bevel=0.04, segs=2), sole_mat)

    legs = {}
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        leg = gb.add_node(f"{name}_Leg_{sname}", parent=root, translation=(side * 0.50, 2.00, 0.0))
        gb.add_node(f"{name}_Pants_{sname}", parent=leg, mesh_idx=pants_mesh, translation=(0.0, -0.78, 0.0))
        gb.add_node(f"{name}_Shoe_{sname}", parent=leg, mesh_idx=shoe_mesh, translation=(0.0, -1.72, 0.10))
        gb.add_node(f"{name}_Sole_{sname}", parent=leg, mesh_idx=sole_mesh, translation=(0.0, -1.935, 0.10))
        legs[sname] = leg

    # --- TORSO (pivot at Y=2.00; TorsoMesh X:±1.00, Y:0..2.00, Z:±0.52) ---
    torso = gb.add_node(f"{name}_Torso", parent=root, translation=(0.0, 2.00, 0.0))
    torso_w = 2.00 * shoulder_w
    torso_geo = gb.add_mesh(f"{name}_TorsoMeshGeo", make_beveled_box(torso_w, 2.00, 1.04, bevel=0.14, segs=3, box_uv=True), torso_mat)
    gb.add_node(f"{name}_TorsoMesh", parent=torso, mesh_idx=torso_geo, translation=(0.0, 1.00, 0.0))

    # --- ARMS (pivot at X=±1.49*shoulder_w, Y=1.72; embedded HandSocket at (0, -1.43, +0.06)) ---
    sleeve_geo = gb.add_mesh(f"{name}_SleeveGeo", make_beveled_box(0.94, 1.48, 0.94, bevel=0.12, segs=3, box_uv=True), sleeve_mat)
    hand_geo = gb.add_mesh(f"{name}_HandGeo", make_beveled_box(0.86, 0.50, 0.86, bevel=0.12, segs=3), m_skin)

    arms = {}
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        arm = gb.add_node(f"{name}_Arm_{sname}", parent=torso, translation=(side * (1.00 * shoulder_w + 0.49), 1.72, 0.0))
        gb.add_node(f"{name}_Sleeve_{sname}", parent=arm, mesh_idx=sleeve_geo, translation=(0.0, -0.46, 0.0))
        gb.add_node(f"{name}_Hand_{sname}", parent=arm, mesh_idx=hand_geo, translation=(0.0, -1.43, 0.0))
        gb.add_node(f"{name}_HandSocket_{sname}", parent=arm, translation=(0.0, -1.43, 0.06))
        arms[sname] = arm

    # --- HEAD (pivot at Y=2.02; HeadMesh single-prim with front-only face UV!) ---
    head = gb.add_node(f"{name}_Head", parent=torso, translation=(0.0, 2.02, 0.0))
    neck_geo = gb.add_mesh(f"{name}_NeckGeo", make_cylinder(0.35, 0.34, 0.28, segs=20, bevel=0.03), m_skin)
    gb.add_node(f"{name}_Neck", parent=head, mesh_idx=neck_geo, translation=(0.0, 0.06, 0.0))

    head_geo = gb.add_mesh(
        f"{name}_HeadMeshGeo",
        make_beveled_box(1.38, 1.32, 1.30, bevel=0.25, segs=4, front_face_uv=True),
        m_face,
    )
    gb.add_node(f"{name}_HeadMesh", parent=head, mesh_idx=head_geo, translation=(0.0, 0.68, 0.0))
    gb.add_node(f"{name}_CrownSocket", parent=head, translation=(0.0, 1.30, 0.0))

    return {
        "root": root,
        "torso": torso,
        "head": head,
        "arm_l": arms["L"],
        "arm_r": arms["R"],
        "leg_l": legs["L"],
        "leg_r": legs["R"],
        "m_skin": m_skin,
    }


def add_lock(gb, name, pts_xyzr, mat_idx, parent, twist_rad=0.0, width_scale=1.0, thick_scale=1.0):
    mesh = make_diamond_hair_lock(pts_xyzr, twist_rad=twist_rad, segs_per_span=6, width_scale=width_scale, thick_scale=thick_scale)
    mid = gb.add_mesh(name, mesh, mat_idx)
    return gb.add_node(name, parent=parent, mesh_idx=mid)


def add_embedded_crown(gb, name, parent, y_base=1.42, radius=0.56, m_gold=0, m_gem=1, points=5, spire_h=0.34):
    """Builds a royal crown embedded directly into the upper scalp crest (ZERO floating gap!)."""
    crown = gb.add_node(name, parent=parent, translation=(0.0, y_base, -0.04))
    # Main solid gold circlet band seated firmly into hair dome
    band = gb.add_mesh(f"{name}_Band", make_cylinder(radius * 0.98, radius * 1.04, 0.22, segs=28, bevel=0.02), m_gold)
    gb.add_node(f"{name}_Band", parent=crown, mesh_idx=band, translation=(0.0, 0.06, 0.0))
    rim_b = gb.add_mesh(f"{name}_RimBot", make_torus(radius * 0.99, 0.042, 28, 10), m_gold)
    gb.add_node(f"{name}_RimBot", parent=crown, mesh_idx=rim_b, translation=(0.0, -0.02, 0.0))
    rim_t = gb.add_mesh(f"{name}_RimTop", make_torus(radius * 1.04, 0.036, 28, 10), m_gold)
    gb.add_node(f"{name}_RimTop", parent=crown, mesh_idx=rim_t, translation=(0.0, 0.16, 0.0))

    # Royal crown spires + jewel orbs
    spire_geo = gb.add_mesh(f"{name}_SpireGeo", make_crown_spire(0.11, spire_h, segs=4), m_gold)
    gem_geo = gb.add_mesh(f"{name}_GemGeo", make_beveled_box(0.13, 0.16, 0.10, bevel=0.04, segs=2), m_gem)
    orb_geo = gb.add_mesh(f"{name}_OrbGeo", make_cylinder(0.045, 0.045, 0.09, segs=12, bevel=0.025), m_gold)

    for i in range(points):
        # Place center spire straight forward (+Z, ang=0)
        ang = (i / float(points)) * math.tau
        sx = math.sin(ang) * radius * 0.98
        sz = math.cos(ang) * radius * 0.98
        h_scale = 1.25 if i == 0 else (1.02 if i in (1, points - 1) else 0.88)
        gb.add_node(
            f"{name}_Spire_{i}", parent=crown, mesh_idx=spire_geo,
            translation=(sx, 0.16 + 0.5 * spire_h * h_scale - 0.04, sz),
            rotation_euler=(0.0, ang, 0.0),
            scale=(1.0, h_scale, 1.0),
        )
        gb.add_node(
            f"{name}_Orb_{i}", parent=crown, mesh_idx=orb_geo,
            translation=(sx, 0.16 + spire_h * h_scale - 0.03, sz),
        )
        # Front 3 gems gleaming on band
        if i in (0, 1, points - 1):
            gx = math.sin(ang) * (radius * 1.04)
            gz = math.cos(ang) * (radius * 1.04)
            gb.add_node(
                f"{name}_Gem_{i}", parent=crown, mesh_idx=gem_geo,
                translation=(gx, 0.07, gz),
                rotation_euler=(0.0, ang, 0.0),
                scale=(1.15 if i == 0 else 0.82, 1.15 if i == 0 else 0.82, 1.0),
            )
    return crown


# =============================================================================
# 6. CHARACTER 1: STEPMOM QUEEN EVELYN (stepmom_queen_v4.glb)
# =============================================================================

def export_stepmom_queen_v4():
    name = "StepmomQueen_v4"
    gb = GLBBuilder(name)

    m_gown = gb.add_material(f"{name}_Gown", (86, 30, 114), roughness=0.52)
    m_gown_dk = gb.add_material(f"{name}_GownDk", (58, 18, 82), roughness=0.56)
    m_cape = gb.add_material(f"{name}_Cape", (68, 20, 94), roughness=0.60)
    m_gold = gb.add_material(f"{name}_Gold", (250, 202, 54), roughness=0.22, metallic=0.88)
    m_ruby = gb.add_material(f"{name}_Ruby", (215, 24, 52), roughness=0.16, metallic=0.15, emissive255=(180, 18, 42), emissive_scale=0.35)
    m_shoe = gb.add_material(f"{name}_Shoe", (46, 16, 62), roughness=0.38)
    m_sole = gb.add_material(f"{name}_Sole", (26, 12, 34), roughness=0.65)

    m_hair_main = gb.add_material(f"{name}_HairMain", (56, 22, 74), roughness=0.38)
    m_hair_hi = gb.add_material(f"{name}_HairHi", (82, 36, 106), roughness=0.34)
    m_hair_sh = gb.add_material(f"{name}_HairSh", (38, 14, 52), roughness=0.42)

    rig = build_base_r6_v4(
        gb, name,
        skin_255=(244, 206, 178),
        face_path=os.path.join(TEX_PART3, "stepmom_cruel_smirk.png"),
        torso_mat=m_gown, sleeve_mat=m_gown, pants_mat=m_gown_dk,
        shoe_mat=m_shoe, sole_mat=m_sole, tall=1.02,
    )
    torso, head, arm_l, arm_r = rig["torso"], rig["head"], rig["arm_l"], rig["arm_r"]

    # --- FLUSH ROYAL OUTFIT DETAILS (100% EMBEDDED INTO TORSO/ARMS) ---
    # Front corset gold trim & waist sash
    trim_v = gb.add_mesh(f"{name}_CorsetTrim", make_beveled_box(0.28, 1.88, 0.12, 0.03, 2), m_gown_dk)
    gb.add_node(f"{name}_CorsetPanel", parent=torso, mesh_idx=trim_v, translation=(0.0, 0.98, 0.49))
    for sx in (-0.22, 0.22):
        pip = gb.add_mesh(f"{name}_GoldPipe_{sx}", make_beveled_box(0.08, 1.86, 0.12, 0.02, 2), m_gold)
        gb.add_node(f"{name}_GoldPipe_{sx}", parent=torso, mesh_idx=pip, translation=(sx, 0.98, 0.50))
    sash = gb.add_mesh(f"{name}_WaistGold", make_beveled_box(2.08, 0.20, 1.12, 0.05, 2), m_gold)
    gb.add_node(f"{name}_WaistGold", parent=torso, mesh_idx=sash, translation=(0.0, 0.16, 0.0))

    # Royal crimson-and-gold chest brooch flush at z = +0.52
    brooch_rim = gb.add_mesh(f"{name}_BroochRim", make_cylinder(0.22, 0.22, 0.10, 20, 0.02), m_gold)
    gb.add_node(f"{name}_BroochRim", parent=torso, mesh_idx=brooch_rim, translation=(0.0, 1.62, 0.51), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    brooch_gem = gb.add_mesh(f"{name}_BroochGem", make_cylinder(0.15, 0.13, 0.11, 18, 0.03), m_ruby)
    gb.add_node(f"{name}_BroochGem", parent=torso, mesh_idx=brooch_gem, translation=(0.0, 1.62, 0.53), rotation_euler=(math.pi * 0.5, 0.0, 0.0))

    # High regal standing collar wrapped tightly around upper torso/neck (clear of chin during head nod!)
    collar_geo = gb.add_mesh(f"{name}_CollarGeo", make_torus(0.66, 0.10, 24, 10, squash_y=1.00), m_gold)
    gb.add_node(f"{name}_NeckCollar", parent=torso, mesh_idx=collar_geo, translation=(0.0, 1.89, -0.02))
    fan_collar = gb.add_mesh(f"{name}_FanCollar", make_beveled_box(1.62, 0.52, 0.16, 0.05, 2), m_gown_dk)
    gb.add_node(f"{name}_BackCollar", parent=torso, mesh_idx=fan_collar, translation=(0.0, 2.04, -0.48), rotation_euler=(-0.22, 0.0, 0.0))

    # Flowing Royal Velvet Cape fused cleanly into back shoulders (zero torso poke-through!)
    cape_geo = gb.add_mesh(f"{name}_CapeGeo", make_cape_sheet(1.94, 2.52, 3.22, depth_curve=0.34, thickness=0.11), m_cape)
    gb.add_node(f"{name}_RoyalCape", parent=torso, mesh_idx=cape_geo, translation=(0.0, 1.94, -0.535))

    # Gold wrist cuffs flush around Arm_L & Arm_R
    cuff_geo = gb.add_mesh(f"{name}_CuffGeo", make_beveled_box(0.99, 0.16, 0.99, 0.04, 2), m_gold)
    gb.add_node(f"{name}_Cuff_L", parent=arm_l, mesh_idx=cuff_geo, translation=(0.0, -1.14, 0.0))
    gb.add_node(f"{name}_Cuff_R", parent=arm_r, mesh_idx=cuff_geo, translation=(0.0, -1.14, 0.0))

    # --- SEAMLESSLY ATTACHED SCULPTED ROYAL HAIR (ZERO TEMPLE GAP!) ---
    hair = gb.add_node(f"{name}_Hair", parent=head)
    cap_geo = gb.add_mesh(
        f"{name}_ScalpCapGeo",
        make_molded_scalp_dome(rx=0.84, ry=0.67, rz=0.82, face_clamp_z=0.14, face_clamp_y=0.28, temple_wrap=0.46),
        m_hair_main,
    )
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=cap_geo, translation=(0.0, 0.97, -0.07))

    # Elegant asymmetric side-parted royal front bangs (parted on her left X=+0.24, sweeping cleanly!)
    front_locks = [
        # Wide glamorous sweep from right-part across left brow
        ("Bang_Sweep1", [(0.22, 1.46, 0.18, 1.55), (-0.08, 1.32, 0.64, 1.48), (-0.42, 1.12, 0.72, 1.25), (-0.68, 0.86, 0.64, 0.85), (-0.76, 0.56, 0.48, 0.18)], m_hair_hi, 0.16),
        ("Bang_Sweep2", [(0.18, 1.44, 0.24, 1.50), (-0.20, 1.24, 0.68, 1.38), (-0.54, 1.00, 0.70, 1.05), (-0.70, 0.72, 0.58, 0.20)], m_hair_main, 0.18),
        ("Bang_Center", [(0.12, 1.46, 0.16, 1.45), (0.04, 1.28, 0.68, 1.25), (-0.12, 1.08, 0.73, 0.82), (-0.26, 0.94, 0.71, 0.14)], m_hair_hi, 0.06),
        # Shorter sharp sweep framing right temple
        ("Bang_R1", [(0.26, 1.45, 0.18, 1.50), (0.50, 1.28, 0.62, 1.40), (0.68, 1.00, 0.66, 1.08), (0.74, 0.64, 0.54, 0.20)], m_hair_hi, -0.18),
        ("Bang_R2", [(0.34, 1.40, 0.12, 1.48), (0.62, 1.18, 0.52, 1.38), (0.74, 0.84, 0.54, 1.10), (0.76, 0.44, 0.44, 0.22)], m_hair_main, -0.22),
        ("Bang_L_Outer", [(-0.32, 1.40, 0.12, 1.50), (-0.62, 1.16, 0.50, 1.40), (-0.75, 0.80, 0.50, 1.12), (-0.76, 0.36, 0.40, 0.22)], m_hair_main, 0.22),
    ]
    for lname, pts, mat, tw in front_locks:
        add_lock(gb, f"{name}_{lname}", pts, mat, hair, twist_rad=tw, width_scale=1.18)

    # Full Temple & Cheek Waves (sealing left & right head sides 100% down to collar!)
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        side_waves = [
            (f"SideFront_{sname}", [(side * 0.48, 1.32, 0.08, 1.60), (side * 0.78, 0.98, 0.24, 1.55), (side * 0.82, 0.52, 0.22, 1.32), (side * 0.74, 0.02, 0.18, 0.45), (side * 0.68, -0.24, 0.12, 0.16)], m_hair_main),
            (f"SideMid_{sname}", [(side * 0.50, 1.28, -0.12, 1.65), (side * 0.82, 0.88, -0.10, 1.58), (side * 0.84, 0.38, -0.12, 1.35), (side * 0.76, -0.14, -0.16, 0.40)], m_hair_sh),
            (f"SideBack_{sname}", [(side * 0.46, 1.24, -0.30, 1.65), (side * 0.76, 0.80, -0.44, 1.58), (side * 0.78, 0.28, -0.48, 1.32), (side * 0.70, -0.22, -0.46, 0.38)], m_hair_main),
        ]
        for lname, pts, mat in side_waves:
            add_lock(gb, f"{name}_{lname}", pts, mat, hair, twist_rad=side * 0.20, width_scale=1.22)

    # Lush 9-Lock Royal Back Hair Curtain draping cleanly over back collar
    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx = u * 0.68
        bz_mid = -0.74 + abs(u) * 0.14
        mat = m_hair_main if i % 2 == 0 else m_hair_sh
        pts = [
            (bx * 0.58, 1.34 - abs(u) * 0.08, -0.22, 1.95),
            (bx * 0.92, 0.92, bz_mid - 0.08, 1.88),
            (bx * 1.02, 0.36, bz_mid - 0.12, 1.55),
            (bx * 0.96, -0.16, bz_mid - 0.10, 0.55),
            (bx * 0.88, -0.34, bz_mid - 0.06, 0.18),
        ]
        add_lock(gb, f"{name}_Back_{i}", pts, mat, hair, width_scale=1.24)

    # Regal Sculpted High Chignon Updo Bun + Gold Braided Bun Band (embedded cleanly into upper back!)
    bun_geo = gb.add_mesh(f"{name}_BunGeo", make_torus(0.28, 0.22, 24, 14, squash_y=1.15), m_hair_hi)
    gb.add_node(f"{name}_ChignonBun", parent=hair, mesh_idx=bun_geo, translation=(0.0, 1.30, -0.66), rotation_euler=(0.72, 0.0, 0.0))
    bun_core = gb.add_mesh(f"{name}_BunCore", make_cylinder(0.26, 0.22, 0.34, 18, 0.09), m_hair_main)
    gb.add_node(f"{name}_BunCore", parent=hair, mesh_idx=bun_core, translation=(0.0, 1.30, -0.64), rotation_euler=(0.72, 0.0, 0.0))
    bun_band = gb.add_mesh(f"{name}_BunGold", make_torus(0.37, 0.048, 22, 10), m_gold)
    gb.add_node(f"{name}_BunGoldBand", parent=hair, mesh_idx=bun_band, translation=(0.0, 1.24, -0.56), rotation_euler=(0.72, 0.0, 0.0))

    # Embedded 5-Point Gold & Ruby Queen Crown seated snugly into the hair crest!
    add_embedded_crown(gb, f"{name}_Crown", parent=head, y_base=1.40, radius=0.56, m_gold=m_gold, m_gem=m_ruby, points=5, spire_h=0.38)

    gb.save_glb(os.path.join(OUT_DIR, "stepmom_queen_v4.glb"))


# =============================================================================
# 7. CHARACTER 2: PRINCE BRIGGS (briggs_prince_v4.glb)
# =============================================================================

def export_briggs_prince_v4():
    name = "BriggsPrince_v4"
    gb = GLBBuilder(name)

    m_tunic = gb.add_material(f"{name}_Tunic", (124, 54, 188), roughness=0.48)
    m_cape = gb.add_material(f"{name}_Cape", (134, 24, 48), roughness=0.58)
    m_white = gb.add_material(f"{name}_WhiteV", (246, 248, 255), roughness=0.55)
    m_pants = gb.add_material(f"{name}_Pants", (36, 34, 48), roughness=0.66)
    m_shoe = gb.add_material(f"{name}_Shoe", (28, 26, 36), roughness=0.36)
    m_sole = gb.add_material(f"{name}_Sole", (240, 194, 48), roughness=0.42, metallic=0.55)
    m_gold = gb.add_material(f"{name}_Gold", (252, 204, 46), roughness=0.20, metallic=0.90)
    m_belt = gb.add_material(f"{name}_Belt", (34, 24, 28), roughness=0.52)

    m_hair_main = gb.add_material(f"{name}_HairMain", (32, 26, 46), roughness=0.40)
    m_hair_hi = gb.add_material(f"{name}_HairHi", (56, 46, 80), roughness=0.36)
    m_hair_sh = gb.add_material(f"{name}_HairSh", (20, 16, 30), roughness=0.46)

    rig = build_base_r6_v4(
        gb, name,
        skin_255=(240, 196, 160),
        face_path=os.path.join(TEX_PART3, "briggs_angry.png"),
        torso_mat=m_tunic, sleeve_mat=m_tunic, pants_mat=m_pants,
        shoe_mat=m_shoe, sole_mat=m_sole, tall=1.04, shoulder_w=1.04,
    )
    torso, head, arm_l, arm_r = rig["torso"], rig["head"], rig["arm_l"], rig["arm_r"]

    # --- FLUSH PRINCE BRIGGS OUTFIT ---
    # White inner V-neck flush at front chest
    vneck = gb.add_mesh(f"{name}_VNeck", make_beveled_box(0.56, 0.64, 0.12, 0.03, 2), m_white)
    gb.add_node(f"{name}_VNeck", parent=torso, mesh_idx=vneck, translation=(0.0, 1.72, 0.49))

    # Chunky 3D Gold Royal Chain + Gleaming Circular Medallion flush on chest!
    chain_l = gb.add_mesh(f"{name}_ChainL", make_beveled_box(0.10, 0.72, 0.10, 0.03, 2), m_gold)
    gb.add_node(f"{name}_ChainL", parent=torso, mesh_idx=chain_l, translation=(-0.22, 1.62, 0.52), rotation_euler=(0.0, 0.0, 0.34))
    gb.add_node(f"{name}_ChainR", parent=torso, mesh_idx=chain_l, translation=(0.22, 1.62, 0.52), rotation_euler=(0.0, 0.0, -0.34))
    med = gb.add_mesh(f"{name}_Medallion", make_cylinder(0.24, 0.24, 0.09, 22, 0.025), m_gold)
    gb.add_node(f"{name}_Medallion", parent=torso, mesh_idx=med, translation=(0.0, 1.24, 0.53), rotation_euler=(math.pi * 0.5, 0.0, 0.0))

    # Royal Gold Epaulettes fused seamlessly onto shoulders!
    ep_geo = gb.add_mesh(f"{name}_Epaulette", make_beveled_box(0.56, 0.16, 0.88, 0.05, 2), m_gold)
    gb.add_node(f"{name}_Epaulette_L", parent=torso, mesh_idx=ep_geo, translation=(-0.92, 1.98, 0.0))
    gb.add_node(f"{name}_Epaulette_R", parent=torso, mesh_idx=ep_geo, translation=(0.92, 1.98, 0.0))

    # Waist belt & gold buckle
    belt = gb.add_mesh(f"{name}_Belt", make_beveled_box(2.14, 0.22, 1.12, 0.05, 2), m_belt)
    gb.add_node(f"{name}_Belt", parent=torso, mesh_idx=belt, translation=(0.0, 0.16, 0.0))
    buckle = gb.add_mesh(f"{name}_Buckle", make_beveled_box(0.36, 0.26, 0.12, 0.03, 2), m_gold)
    gb.add_node(f"{name}_Buckle", parent=torso, mesh_idx=buckle, translation=(0.0, 0.16, 0.55))

    # Burgundy Prince Cape fused cleanly over full back shoulders (zero upper-back poke-through!)
    cape_geo = gb.add_mesh(f"{name}_CapeGeo", make_cape_sheet(2.00, 2.36, 2.72, depth_curve=0.32, thickness=0.11), m_cape)
    gb.add_node(f"{name}_PrinceCape", parent=torso, mesh_idx=cape_geo, translation=(0.0, 1.93, -0.535))
    cape_yoke = gb.add_mesh(f"{name}_CapeYoke", make_beveled_box(2.06, 0.22, 0.24, 0.06, 2), m_cape)
    gb.add_node(f"{name}_CapeYoke", parent=torso, mesh_idx=cape_yoke, translation=(0.0, 1.90, -0.49))

    # Gold wrist bracers
    bracer = gb.add_mesh(f"{name}_Bracer", make_beveled_box(1.00, 0.22, 1.00, 0.04, 2), m_gold)
    gb.add_node(f"{name}_Bracer_L", parent=arm_l, mesh_idx=bracer, translation=(0.0, -1.10, 0.0))
    gb.add_node(f"{name}_Bracer_R", parent=arm_r, mesh_idx=bracer, translation=(0.0, -1.10, 0.0))

    # --- SEAMLESSLY ATTACHED SCULPTED ANIME PRINCE HAIR (REPLACES OLD BAD BALL HAIR!) ---
    hair = gb.add_node(f"{name}_Hair", parent=head)
    cap_geo = gb.add_mesh(
        f"{name}_ScalpCapGeo",
        make_molded_scalp_dome(rx=0.83, ry=0.67, rz=0.82, face_clamp_z=0.14, face_clamp_y=0.28, temple_wrap=0.46),
        m_hair_main,
    )
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=cap_geo, translation=(0.0, 0.97, -0.07))

    # 6 Layered Swept Rival-Prince Front Bangs (bold off-center sweep, sharp tips above eyes!)
    front_bangs = [
        ("Bang_L3", [(-0.42, 1.40, 0.16, 1.50), (-0.65, 1.18, 0.50, 1.38), (-0.72, 0.86, 0.65, 0.92), (-0.66, 0.58, 0.67, 0.14)], m_hair_sh, 0.20),
        ("Bang_L2", [(-0.26, 1.45, 0.16, 1.58), (-0.44, 1.26, 0.58, 1.46), (-0.48, 0.98, 0.74, 0.95), (-0.36, 0.80, 0.74, 0.12)], m_hair_main, 0.12),
        ("Bang_L1", [(-0.08, 1.48, 0.15, 1.62), (-0.14, 1.34, 0.62, 1.42), (-0.22, 1.10, 0.76, 0.88), (-0.10, 0.94, 0.75, 0.12)], m_hair_hi, 0.04),
        # Swept-up regal rival pompadour lock!
        ("Bang_Crest", [(0.08, 1.46, 0.16, 1.65), (0.14, 1.54, 0.54, 1.48), (0.28, 1.42, 0.75, 0.98), (0.44, 1.18, 0.74, 0.16)], m_hair_hi, -0.10),
        ("Bang_R2", [(0.26, 1.44, 0.16, 1.55), (0.46, 1.24, 0.58, 1.42), (0.52, 0.96, 0.73, 0.90), (0.44, 0.78, 0.72, 0.12)], m_hair_main, -0.14),
        ("Bang_R3", [(0.44, 1.39, 0.16, 1.50), (0.66, 1.16, 0.50, 1.38), (0.72, 0.84, 0.64, 0.90), (0.66, 0.56, 0.66, 0.14)], m_hair_sh, -0.20),
    ]
    for lname, pts, mat, tw in front_bangs:
        add_lock(gb, f"{name}_{lname}", pts, mat, hair, twist_rad=tw, width_scale=1.12)

    # Swept Spiky Prince Crown Locks (hug scalp dome snugly — zero daylight gaps!)
    crown_locks = [
        ("Crown_C", [(0.02, 1.44, 0.06, 1.58), (0.04, 1.64, 0.20, 1.34), (0.08, 1.68, -0.10, 0.82), (0.12, 1.56, -0.40, 0.14)], m_hair_hi),
        ("Crown_L", [(-0.20, 1.42, 0.04, 1.52), (-0.42, 1.54, 0.08, 1.26), (-0.60, 1.46, -0.14, 0.72), (-0.70, 1.30, -0.32, 0.12)], m_hair_main),
        ("Crown_R", [(0.22, 1.42, 0.04, 1.52), (0.44, 1.54, 0.08, 1.26), (0.62, 1.46, -0.14, 0.72), (0.72, 1.30, -0.32, 0.12)], m_hair_main),
        ("Crown_BL", [(-0.18, 1.38, -0.22, 1.48), (-0.34, 1.48, -0.46, 1.18), (-0.44, 1.36, -0.72, 0.60), (-0.46, 1.18, -0.82, 0.12)], m_hair_sh),
        ("Crown_BR", [(0.18, 1.38, -0.22, 1.48), (0.34, 1.48, -0.46, 1.18), (0.44, 1.36, -0.72, 0.60), (0.46, 1.18, -0.82, 0.12)], m_hair_sh),
    ]
    for lname, pts, mat in crown_locks:
        add_lock(gb, f"{name}_{lname}", pts, mat, hair, width_scale=1.14)

    # Sharp Sideburns & Swept Side Locks (hug ScalpCap tightly — ZERO side pinholes!)
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        side_locks = [
            (f"Sideburn_{sname}", [(side * 0.50, 1.24, 0.16, 1.50), (side * 0.74, 0.92, 0.34, 1.34), (side * 0.76, 0.58, 0.36, 0.90), (side * 0.68, 0.34, 0.32, 0.14)], m_hair_main),
            (f"SideMid_{sname}", [(side * 0.48, 1.28, -0.06, 1.62), (side * 0.78, 0.98, -0.10, 1.48), (side * 0.82, 0.66, -0.22, 0.96), (side * 0.78, 0.40, -0.28, 0.14)], m_hair_hi),
            (f"SideLow_{sname}", [(side * 0.46, 1.08, -0.26, 1.56), (side * 0.74, 0.72, -0.36, 1.38), (side * 0.76, 0.36, -0.40, 0.86), (side * 0.70, 0.16, -0.38, 0.14)], m_hair_sh),
        ]
        for lname, pts, mat in side_locks:
            add_lock(gb, f"{name}_{lname}", pts, mat, hair, twist_rad=side * 0.22, width_scale=1.18)

    # Full 9-Lock Back Hair Curtain
    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx = u * 0.68
        bz_mid = -0.72 + abs(u) * 0.14
        mat = m_hair_main if i % 2 == 0 else m_hair_sh
        pts = [
            (bx * 0.56, 1.36 - abs(u) * 0.08, -0.22, 1.92),
            (bx * 0.92, 0.96, bz_mid - 0.08, 1.82),
            (bx * 0.98, 0.48, bz_mid - 0.12, 1.22),
            (bx * 0.90, 0.10, bz_mid - 0.04, 0.16),
        ]
        add_lock(gb, f"{name}_Back_{i}", pts, mat, hair, width_scale=1.18)

    gb.save_glb(os.path.join(OUT_DIR, "briggs_prince_v4.glb"))


# =============================================================================
# 8. CHARACTER 3: VALLEY MENTOR TOM (valley_tom_v4.glb)
# =============================================================================

def export_valley_tom_v4():
    name = "ValleyTom_v4"
    gb = GLBBuilder(name)

    m_tunic = gb.add_material(f"{name}_Tunic", (126, 94, 66), roughness=0.72)
    m_cloak = gb.add_material(f"{name}_Cloak", (44, 78, 54), roughness=0.76)
    m_leather = gb.add_material(f"{name}_Leather", (72, 46, 32), roughness=0.58)
    m_brass = gb.add_material(f"{name}_Brass", (214, 168, 66), roughness=0.32, metallic=0.82)
    m_pants = gb.add_material(f"{name}_Pants", (64, 54, 46), roughness=0.74)
    m_boot = gb.add_material(f"{name}_Boot", (56, 38, 28), roughness=0.54)
    m_sole = gb.add_material(f"{name}_Sole", (32, 24, 18), roughness=0.78)

    m_hair_main = gb.add_material(f"{name}_HairMain", (78, 62, 52), roughness=0.54)
    m_hair_silver = gb.add_material(f"{name}_HairSilver", (166, 160, 156), roughness=0.48)
    m_hair_sh = gb.add_material(f"{name}_HairSh", (54, 42, 36), roughness=0.58)

    rig = build_base_r6_v4(
        gb, name,
        skin_255=(234, 186, 148),
        face_path=os.path.join(TEX_PART3, "tom_proud.png"),
        torso_mat=m_tunic, sleeve_mat=m_tunic, pants_mat=m_pants,
        shoe_mat=m_boot, sole_mat=m_sole, tall=1.04, shoulder_w=1.02,
    )
    torso, head, arm_l, arm_r = rig["torso"], rig["head"], rig["arm_l"], rig["arm_r"]

    # --- FLUSH VALLEY OUTCAST MENTOR OUTFIT ---
    # Forest-green wool shoulder mantle hugging shoulders seamlessly
    mantle = gb.add_mesh(f"{name}_Mantle", make_beveled_box(2.20, 0.44, 1.20, 0.14, 3), m_cloak)
    gb.add_node(f"{name}_ShoulderMantle", parent=torso, mesh_idx=mantle, translation=(0.0, 1.84, -0.02))
    # Wool scarf roll around neck
    scarf = gb.add_mesh(f"{name}_NeckScarf", make_torus(0.60, 0.15, 22, 10, squash_y=0.95), m_cloak)
    gb.add_node(f"{name}_NeckScarf", parent=torso, mesh_idx=scarf, translation=(0.0, 1.98, 0.0))

    # Diagonal leather bandolier strap + brass clasp flush on chest
    strap = gb.add_mesh(f"{name}_Strap", make_beveled_box(0.24, 2.24, 1.12, 0.04, 2), m_leather)
    gb.add_node(f"{name}_Bandolier", parent=torso, mesh_idx=strap, translation=(0.0, 1.00, 0.0), rotation_euler=(0.0, 0.0, -0.46))
    clasp = gb.add_mesh(f"{name}_Clasp", make_cylinder(0.14, 0.14, 0.10, 16, 0.02), m_brass)
    gb.add_node(f"{name}_Clasp", parent=torso, mesh_idx=clasp, translation=(0.24, 1.56, 0.54), rotation_euler=(math.pi * 0.5, 0.0, 0.0))

    # Heavy leather utility belt + side pouch + brass buckle
    belt = gb.add_mesh(f"{name}_Belt", make_beveled_box(2.12, 0.24, 1.12, 0.05, 2), m_leather)
    gb.add_node(f"{name}_Belt", parent=torso, mesh_idx=belt, translation=(0.0, 0.18, 0.0))
    buckle = gb.add_mesh(f"{name}_Buckle", make_beveled_box(0.32, 0.28, 0.12, 0.03, 2), m_brass)
    gb.add_node(f"{name}_Buckle", parent=torso, mesh_idx=buckle, translation=(0.0, 0.18, 0.55))
    pouch = gb.add_mesh(f"{name}_Pouch", make_beveled_box(0.36, 0.42, 0.26, 0.07, 2), m_leather)
    gb.add_node(f"{name}_BeltPouch", parent=torso, mesh_idx=pouch, translation=(0.86, 0.12, 0.36))

    # Rugged forest valley cloak fused seamlessly over full back mantle (zero torso poke-through!)
    cloak_geo = gb.add_mesh(f"{name}_CloakGeo", make_cape_sheet(1.98, 2.42, 2.76, depth_curve=0.33, thickness=0.11), m_cloak)
    gb.add_node(f"{name}_ValleyCloak", parent=torso, mesh_idx=cloak_geo, translation=(0.0, 1.90, -0.545))

    # Leather wrist wraps
    wrap = gb.add_mesh(f"{name}_WristWrap", make_beveled_box(0.99, 0.26, 0.99, 0.04, 2), m_leather)
    gb.add_node(f"{name}_Wrap_L", parent=arm_l, mesh_idx=wrap, translation=(0.0, -1.08, 0.0))
    gb.add_node(f"{name}_Wrap_R", parent=arm_r, mesh_idx=wrap, translation=(0.0, -1.08, 0.0))

    # --- SEAMLESSLY ATTACHED SALT-AND-PEPPER MENTOR HAIR ---
    hair = gb.add_node(f"{name}_Hair", parent=head)
    cap_geo = gb.add_mesh(
        f"{name}_ScalpCapGeo",
        make_molded_scalp_dome(rx=0.84, ry=0.67, rz=0.82, face_clamp_z=0.14, face_clamp_y=0.28, temple_wrap=0.46),
        m_hair_main,
    )
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=cap_geo, translation=(0.0, 0.97, -0.07))

    # Tousled salt-and-pepper mentor bangs (with signature silver temple streaks!)
    front_locks = [
        ("Bang_L3", [(-0.42, 1.40, 0.18, 1.52), (-0.65, 1.16, 0.50, 1.40), (-0.72, 0.84, 0.65, 0.95), (-0.68, 0.54, 0.66, 0.16)], m_hair_silver, 0.20),
        ("Bang_L2", [(-0.24, 1.44, 0.16, 1.56), (-0.42, 1.24, 0.58, 1.44), (-0.46, 0.98, 0.73, 0.92), (-0.36, 0.80, 0.73, 0.14)], m_hair_main, 0.10),
        ("Bang_L1", [(-0.06, 1.46, 0.16, 1.56), (-0.12, 1.28, 0.62, 1.38), (-0.16, 1.04, 0.75, 0.88), (-0.06, 0.88, 0.74, 0.12)], m_hair_sh, 0.04),
        ("Bang_R1", [(0.12, 1.46, 0.16, 1.58), (0.22, 1.28, 0.62, 1.40), (0.28, 1.02, 0.74, 0.90), (0.20, 0.84, 0.73, 0.12)], m_hair_silver, -0.06),
        ("Bang_R2", [(0.28, 1.43, 0.16, 1.55), (0.46, 1.22, 0.58, 1.42), (0.52, 0.96, 0.72, 0.90), (0.44, 0.76, 0.71, 0.14)], m_hair_main, -0.14),
        ("Bang_R3", [(0.44, 1.39, 0.18, 1.52), (0.66, 1.16, 0.50, 1.40), (0.72, 0.84, 0.65, 0.94), (0.68, 0.54, 0.66, 0.16)], m_hair_silver, -0.20),
    ]
    for lname, pts, mat, tw in front_locks:
        add_lock(gb, f"{name}_{lname}", pts, mat, hair, twist_rad=tw, width_scale=1.15)

    # Shaggy side sweeps & silver-flecked temples (snug to ScalpCap — zero daylight pinholes!)
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        side_locks = [
            (f"SideTop_{sname}", [(side * 0.44, 1.36, 0.04, 1.56), (side * 0.74, 1.16, 0.14, 1.44), (side * 0.82, 0.86, 0.18, 1.00), (side * 0.78, 0.54, 0.22, 0.16)], m_hair_silver),
            (f"SideMid_{sname}", [(side * 0.48, 1.26, -0.14, 1.64), (side * 0.78, 0.92, -0.20, 1.52), (side * 0.82, 0.50, -0.24, 1.12), (side * 0.76, 0.16, -0.24, 0.18)], m_hair_main),
            (f"SideLow_{sname}", [(side * 0.46, 1.08, -0.28, 1.58), (side * 0.74, 0.66, -0.38, 1.42), (side * 0.76, 0.26, -0.40, 0.96), (side * 0.68, -0.02, -0.38, 0.16)], m_hair_sh),
        ]
        for lname, pts, mat in side_locks:
            add_lock(gb, f"{name}_{lname}", pts, mat, hair, twist_rad=side * 0.24, width_scale=1.20)

    # Full 9-Lock Shaggy Back Hair Curtain
    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx = u * 0.68
        bz_mid = -0.74 + abs(u) * 0.14
        mat = m_hair_silver if i in (2, 6) else (m_hair_main if i % 2 == 0 else m_hair_sh)
        pts = [
            (bx * 0.56, 1.36 - abs(u) * 0.08, -0.22, 1.95),
            (bx * 0.94, 0.94, bz_mid - 0.08, 1.88),
            (bx * 1.02, 0.42, bz_mid - 0.12, 1.38),
            (bx * 0.94, 0.02, bz_mid - 0.06, 0.20),
        ]
        add_lock(gb, f"{name}_Back_{i}", pts, mat, hair, width_scale=1.20)

    gb.save_glb(os.path.join(OUT_DIR, "valley_tom_v4.glb"))


# =============================================================================
# 9. CHARACTER 4: KING GARY (king_gary_v4.glb — EXACT GARY V3 HAIR + V4 FIXES!)
# =============================================================================

def export_king_gary_v4():
    name = "KingGary_v4"
    gb = GLBBuilder(name)

    # Embed real Gary cardigan & denim textures right inside the GLB!
    card_path = os.path.join(TEX_MAIN, "gary_cardigan_1024.png")
    denim_path = os.path.join(TEX_MAIN, "gary_denim_1024.png")
    if os.path.isfile(card_path):
        t_card = gb.add_image_texture(f"{name}_CardiganTex", load_resized_png(card_path, 512))
        m_cardigan = gb.add_material(f"{name}_Cardigan", roughness=0.72, tex_idx=t_card)
    else:
        m_cardigan = gb.add_material(f"{name}_Cardigan", (240, 232, 214), roughness=0.72)

    if os.path.isfile(denim_path):
        t_denim = gb.add_image_texture(f"{name}_DenimTex", load_resized_png(denim_path, 512))
        m_denim = gb.add_material(f"{name}_Denim", roughness=0.78, tex_idx=t_denim)
    else:
        m_denim = gb.add_material(f"{name}_Denim", (54, 88, 146), roughness=0.78)

    m_white = gb.add_material(f"{name}_White", (250, 250, 254), roughness=0.52)
    m_btn = gb.add_material(f"{name}_Button", (62, 46, 36), roughness=0.45)
    m_shoe = gb.add_material(f"{name}_Sneaker", (246, 246, 250), roughness=0.42)
    m_sole = gb.add_material(f"{name}_Sole", (214, 46, 56), roughness=0.58)
    m_scarf = gb.add_material(f"{name}_RedScarf", (214, 34, 46), roughness=0.66)
    m_gold = gb.add_material(f"{name}_Gold", (252, 206, 48), roughness=0.20, metallic=0.90)
    m_gem = gb.add_material(f"{name}_Sapphire", (56, 178, 255), roughness=0.14, metallic=0.12, emissive255=(56, 178, 255), emissive_scale=0.35)

    # Exact iconic Gary v3 sandy-blonde hair palette!
    m_hair_main = gb.add_material(f"{name}_HairMain", (245, 206, 124), roughness=0.42)
    m_hair_hi = gb.add_material(f"{name}_HairHi", (255, 224, 152), roughness=0.38)
    m_hair_warm = gb.add_material(f"{name}_HairWarm", (218, 174, 92), roughness=0.46)

    rig = build_base_r6_v4(
        gb, name,
        skin_255=(246, 204, 168),
        face_path=os.path.join(TEX_PART3, "gary_blind_serene.png"),
        torso_mat=m_cardigan, sleeve_mat=m_cardigan, pants_mat=m_denim,
        shoe_mat=m_shoe, sole_mat=m_sole, tall=1.00,
    )
    torso, head, arm_l = rig["torso"], rig["head"], rig["arm_l"]

    # --- FLUSH SIGNATURE GARY CARDIGAN DETAILS ---
    vneck = gb.add_mesh(f"{name}_VShirt", make_beveled_box(0.50, 0.56, 0.10, 0.025, 2), m_white)
    gb.add_node(f"{name}_VShirt", parent=torso, mesh_idx=vneck, translation=(0.0, 1.74, 0.49))
    btn_geo = gb.add_mesh(f"{name}_BtnGeo", make_cylinder(0.068, 0.068, 0.06, 14, 0.015), m_btn)
    for idx, by in enumerate((1.34, 0.92, 0.50)):
        gb.add_node(f"{name}_Button_{idx}", parent=torso, mesh_idx=btn_geo, translation=(0.0, by, 0.53), rotation_euler=(math.pi * 0.5, 0.0, 0.0))

    # Signature Crimson Scarf wrapped 100% FLUSH around Gary's Left Wrist (ZERO loop gap when arm raises!)
    scarf_wrap = gb.add_mesh(f"{name}_WristScarf", make_beveled_box(1.01, 0.24, 1.01, 0.07, 3), m_scarf)
    gb.add_node(f"{name}_WristScarf", parent=arm_l, mesh_idx=scarf_wrap, translation=(0.0, -1.14, 0.0))
    scarf_knot = gb.add_mesh(f"{name}_ScarfKnot", make_beveled_box(0.24, 0.24, 0.22, 0.07, 2), m_scarf)
    gb.add_node(f"{name}_ScarfKnot", parent=arm_l, mesh_idx=scarf_knot, translation=(-0.48, -1.14, -0.06))
    scarf_tail = gb.add_mesh(f"{name}_ScarfTail", make_beveled_box(0.16, 0.40, 0.09, 0.03, 2), m_scarf)
    gb.add_node(f"{name}_ScarfTail", parent=arm_l, mesh_idx=scarf_tail, translation=(-0.50, -1.34, -0.08), rotation_euler=(0.08, 0.0, -0.14))

    # --- SEAMLESSLY ATTACHED SCULPTED SANDY-BLONDE ANIME HAIR (GARY V3 COORDINATES IN Y-UP!) ---
    hair = gb.add_node(f"{name}_Hair", parent=head)
    cap_geo = gb.add_mesh(
        f"{name}_ScalpCapGeo",
        make_molded_scalp_dome(rx=0.83, ry=0.67, rz=0.82, face_clamp_z=0.14, face_clamp_y=0.28, temple_wrap=0.46),
        m_hair_warm,
    )
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=cap_geo, translation=(0.0, 0.97, -0.08))

    # Exact 7 Layered Tapered Front Anime Bangs (converted cleanly from build_gary_v3_blender.py: y_3=z_bl, z_3=-y_bl!)
    front_bangs = [
        ("Bang_L3", [(-0.42, 1.38, 0.18, 1.48), (-0.64, 1.18, 0.48, 1.38), (-0.70, 0.86, 0.68, 0.90), (-0.66, 0.60, 0.71, 0.14)], m_hair_warm, 0.22),
        ("Bang_L2", [(-0.24, 1.44, 0.16, 1.56), (-0.42, 1.24, 0.58, 1.46), (-0.46, 0.98, 0.74, 0.92), (-0.38, 0.78, 0.74, 0.12)], m_hair_main, 0.12),
        ("Bang_L1", [(-0.08, 1.46, 0.15, 1.56), (-0.18, 1.26, 0.60, 1.40), (-0.22, 1.00, 0.76, 0.90), (-0.12, 0.80, 0.75, 0.10)], m_hair_hi, 0.05),
        ("Bang_C0", [(0.02, 1.47, 0.15, 1.60), (0.04, 1.28, 0.62, 1.45), (0.06, 1.02, 0.77, 0.95), (0.00, 0.79, 0.76, 0.10)], m_hair_hi, 0.0),
        ("Bang_R1", [(0.16, 1.45, 0.15, 1.56), (0.28, 1.25, 0.60, 1.40), (0.30, 0.99, 0.75, 0.90), (0.21, 0.79, 0.74, 0.10)], m_hair_main, -0.08),
        ("Bang_R2", [(0.30, 1.43, 0.16, 1.56), (0.48, 1.22, 0.56, 1.42), (0.50, 0.96, 0.73, 0.90), (0.43, 0.76, 0.73, 0.12)], m_hair_main, -0.14),
        ("Bang_R3", [(0.44, 1.38, 0.18, 1.48), (0.65, 1.18, 0.48, 1.38), (0.71, 0.86, 0.67, 0.90), (0.67, 0.60, 0.70, 0.14)], m_hair_warm, -0.22),
    ]
    for lname, pts, mat, tw in front_bangs:
        add_lock(gb, f"{name}_{lname}", pts, mat, hair, twist_rad=tw)

    # Fluffy Side Swept Tufts (hug ScalpCap cleanly — ZERO daylight pinholes!)
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        side_locks = [
            (f"SideTop_{sname}", [(side * 0.42, 1.38, -0.05, 1.56), (side * 0.74, 1.22, 0.02, 1.38), (side * 0.86, 1.02, -0.06, 0.82), (side * 0.92, 0.88, -0.12, 0.12)], m_hair_hi),
            (f"SideMid_{sname}", [(side * 0.48, 1.26, -0.16, 1.58), (side * 0.78, 0.98, -0.22, 1.42), (side * 0.84, 0.68, -0.28, 0.88), (side * 0.84, 0.46, -0.32, 0.12)], m_hair_main),
            (f"SideLow_{sname}", [(side * 0.46, 1.06, -0.28, 1.52), (side * 0.74, 0.70, -0.38, 1.32), (side * 0.78, 0.38, -0.40, 0.80), (side * 0.72, 0.20, -0.38, 0.12)], m_hair_warm),
            (f"Sideburn_{sname}", [(side * 0.50, 1.24, 0.16, 1.44), (side * 0.72, 0.92, 0.34, 1.28), (side * 0.74, 0.58, 0.36, 0.82), (side * 0.68, 0.36, 0.34, 0.12)], m_hair_warm),
        ]
        for lname, pts, mat in side_locks:
            add_lock(gb, f"{name}_{lname}", pts, mat, hair, twist_rad=side * 0.24, width_scale=1.12)

    # Full 9-Lock Back Hair Curtain
    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx = u * 0.68
        bz_mid = -0.72 + abs(u) * 0.14
        mat = m_hair_main if i % 2 == 0 else m_hair_warm
        pts = [
            (bx * 0.55, 1.36 - abs(u) * 0.08, -0.22, 1.95),
            (bx * 0.92, 0.98, bz_mid - 0.08, 1.85),
            (bx * 1.00, 0.50, bz_mid - 0.12, 1.25),
            (bx * 0.94, 0.10, bz_mid - 0.04, 0.16),
        ]
        add_lock(gb, f"{name}_Back_{i}", pts, mat, hair)

    # Crown Volume Tufts + Iconic Curved Anime Ahoge Cowlick!
    crown_tufts = [
        ("CrownL", [(-0.14, 1.40, -0.02, 1.32), (-0.36, 1.52, 0.06, 1.08), (-0.54, 1.50, 0.10, 0.58), (-0.64, 1.42, 0.10, 0.10)], m_hair_hi),
        ("CrownR", [(0.14, 1.40, -0.02, 1.32), (0.38, 1.51, 0.04, 1.08), (0.56, 1.48, 0.06, 0.58), (0.64, 1.38, 0.05, 0.10)], m_hair_main),
        ("Ahoge", [(0.00, 1.44, 0.00, 0.92), (0.04, 1.66, 0.06, 0.78), (0.20, 1.76, 0.12, 0.52), (0.34, 1.66, 0.14, 0.08)], m_hair_hi),
    ]
    for lname, pts, mat in crown_tufts:
        add_lock(gb, f"{name}_{lname}", pts, mat, hair)

    # Cleanly Embedded Toggleable Royal King Crown seated snugly into the hair crest!
    add_embedded_crown(gb, f"{name}_Crown", parent=head, y_base=1.40, radius=0.57, m_gold=m_gold, m_gem=m_gem, points=5, spire_h=0.34)

    gb.save_glb(os.path.join(OUT_DIR, "king_gary_v4.glb"))


# =============================================================================
# 10. VALIDATOR (CHECKS GLTF 2.0 STRUCTURE, ZERO NaNs, EXACT minY == 0.000!)
# =============================================================================

def validate_glb(path):
    with open(path, "rb") as f:
        magic, ver, total = struct.unpack("<4sII", f.read(12))
        assert magic == b"glTF" and ver == 2, f"Bad GLB header in {path}"
        jlen, jtype = struct.unpack("<I4s", f.read(8))
        assert jtype == b"JSON"
        gltf = json.loads(f.read(jlen))
        blen, btype = struct.unpack("<I4s", f.read(8))
        assert btype == b"BIN\x00"
        bin_data = f.read(blen)

    # Walk world transforms to compute exact bounding box & check sole minY!
    nodes = gltf["nodes"]
    meshes = gltf["meshes"]
    accs = gltf["accessors"]
    bvs = gltf["bufferViews"]

    def read_pos(acc_idx):
        a = accs[acc_idx]
        bv = bvs[a["bufferView"]]
        off = bv.get("byteOffset", 0) + a.get("byteOffset", 0)
        pts = [struct.unpack_from("<3f", bin_data, off + i * 12) for i in range(a["count"])]
        for x, y, z in pts:
            assert not (math.isnan(x) or math.isnan(y) or math.isnan(z)), "NaN vertex!"
        return pts

    # Track node names & verify exact required rig hierarchy
    names = {n["name"] for n in nodes}
    root_name = nodes[gltf["scenes"][0]["nodes"][0]]["name"]
    for req in ("Torso", "Head", "HeadMesh", "Hair", "ScalpCap", "Arm_L", "Arm_R", "Leg_L", "Leg_R", "HandSocket_L", "HandSocket_R", "CrownSocket"):
        assert f"{root_name}_{req}" in names, f"Missing required node {root_name}_{req}!"

    # Compute world minY of Sole_L (chain: root -> Leg_L -> Sole_L)
    root_scale_y = nodes[0].get("scale", [1, 1, 1])[1]
    leg_l = next(n for n in nodes if n["name"] == f"{root_name}_Leg_L")
    sole_l = next(n for n in nodes if n["name"] == f"{root_name}_Sole_L")
    sole_pos = read_pos(meshes[sole_l["mesh"]]["primitives"][0]["attributes"]["POSITION"])
    sole_min_y = (min(p[1] for p in sole_pos) + sole_l.get("translation", [0, 0, 0])[1] + leg_l.get("translation", [0, 0, 0])[1]) * root_scale_y

    # Verify ScalpCap covers HeadMesh temples cleanly!
    head_mesh_n = next(n for n in nodes if n["name"] == f"{root_name}_HeadMesh")
    cap_n = next(n for n in nodes if n["name"] == f"{root_name}_ScalpCap")
    hm_pts = read_pos(meshes[head_mesh_n["mesh"]]["primitives"][0]["attributes"]["POSITION"])
    cap_pts = read_pos(meshes[cap_n["mesh"]]["primitives"][0]["attributes"]["POSITION"])
    hm_max_x = max(p[0] for p in hm_pts)
    cap_max_x = max(p[0] for p in cap_pts)
    assert cap_max_x > hm_max_x + 0.08, f"ScalpCap too narrow for temples: {cap_max_x:.3f} vs {hm_max_x:.3f}"
    assert abs(sole_min_y) < 0.005, f"Sole not grounded at 0.000: got {sole_min_y:.4f}"

    total_tris = sum(accs[m["primitives"][0]["indices"]]["count"] // 3 for m in meshes)
    print(f"  [PASS] {os.path.basename(path):24s} | soleMinY={sole_min_y:+.4f} | scalpX=±{cap_max_x:.2f} (> head ±{hm_max_x:.2f}) | tris={total_tris:,}")


def main():
    export_stepmom_queen_v4()
    export_briggs_prince_v4()
    export_valley_tom_v4()
    export_king_gary_v4()

    print("\n=== RUNNING STRICT GLB v4 GEOMETRY & GROUND-ZERO AUDIT ===")
    for fn in ("stepmom_queen_v4.glb", "briggs_prince_v4.glb", "valley_tom_v4.glb", "king_gary_v4.glb"):
        validate_glb(os.path.join(OUT_DIR, fn))
    print("[OK] All 4 v4 merged 3D character GLBs generated and validated!")


if __name__ == "__main__":
    main()
