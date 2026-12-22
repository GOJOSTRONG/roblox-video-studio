#!/usr/bin/env python3
"""
Pure-Python Zero-Dependency Articulated R15 Character & Weapon GLB Builder
==========================================================================
Upgrades the Roblox character pipeline from rigid 6-part R6 to true 15+ joint
R15 articulation with exact joint-end pivots, watertight rounded joint caps,
face-clamped sculpted hair, exact ground-zero soles (soleMinY == 0.0000), and
dedicated wrist-parented weapon mounts.

Exact R15 Bone Hierarchy (Y-up, facing +Z, L=-X, R=+X):
  <Name> (Root at Y=0.000)
   └── <Name>_LowerTorso (Pelvis pivot at Y=2.04)
        ├── <Name>_UpperTorso (Waist pivot at local Y=+0.30 -> world Y=2.34)
        │    ├── <Name>_Neck (Neck pivot at local Y=+1.52 -> world Y=3.86)
        │    │    └── <Name>_Head (Head pivot at local Y=+0.16 -> world Y=4.02)
        │    │         ├── <Name>_HeadMesh (single-primitive front-only face UV)
        │    │         └── <Name>_Hair (face-clamped ScalpCap + Catmull-Rom locks)
        │    ├── <Name>_UpperArm_L / _R (Shoulder pivot at local [±(0.99*sw+0.44), +1.28, 0])
        │    │    └── <Name>_LowerArm_L / _R (Elbow pivot at local [0, -0.86, 0])
        │    │         └── <Name>_Hand_L / _R (Wrist pivot at local [0, -0.78, 0])
        │    │              └── <Name>_WeaponMount_L / _R (Grip pivot at local [0, -0.22, +0.16])
        └── <Name>_UpperLeg_L / _R (Hip pivot at local [±0.48, -0.04, 0] -> world Y=2.00; L1=0.92)
             └── <Name>_LowerLeg_L / _R (Knee pivot at local [0, -0.92, 0] -> world Y=1.08; L2=0.84)
                  └── <Name>_Foot_L / _R (Ankle pivot at local [0, -0.84, 0] -> world Y=0.24)
                       └── Shoe + Sole (Sole bottom at local Y=-0.2400 -> EXACT world Y=0.0000!)

Zero external 3D dependencies: imports geometry & glTF 2.0 packager directly
from scripts/build_v4_characters_glb.py.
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
    make_molded_scalp_dome,
    make_diamond_hair_lock,
    make_torus,
    load_face_png_on_skin,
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


def make_sphere_mesh(radius=0.35, subdivisions=2):
    """Watertight subdivided sphere for seamless R15 joint caps."""
    verts, faces = make_icosphere(subdivisions=subdivisions)
    positions = [(x * radius, y * radius, z * radius) for (x, y, z) in verts]
    normals = list(verts)
    uvs = [(0.5 + math.atan2(z, x) / math.tau, 0.5 - math.asin(max(-1.0, min(1.0, y))) / math.pi)
           for (x, y, z) in verts]
    indices = []
    for a, b, c in faces:
        indices.extend([a, b, c])
    return MeshData(positions, normals, uvs, indices)


def make_tapered_blade_mesh(length=3.65, base_w=0.14, base_t=0.045, curve_z=0.16, segs=10):
    """
    Watertight martial sword blade extending along +Z (forward from wrist grip)
    with subtle katana/odachi curve in +Y/+Z, diamond fuller bevel, and razor tip.
    Local grip sits at Z=0; blade extends along +Z from Z=+0.18 to Z=+0.18+length.
    """
    positions, uvs, indices = [], [], []
    # 6-point diamond blade cross section: (x_side, y_edge)
    # +Y is cutting edge / spine orientation; edge faces +Y / -Y cleanly
    prof = [
        (0.0, +0.50),       # Spine / top edge
        (+0.50, +0.16),     # Right bevel upper
        (+0.46, -0.22),     # Right bevel lower
        (0.0, -0.50),       # Cutting edge
        (-0.46, -0.22),     # Left bevel lower
        (-0.50, +0.16),     # Left bevel upper
    ]
    n_p = len(prof)
    z0 = 0.18

    for i in range(segs + 1):
        u = i / float(segs)
        z = z0 + u * length
        # Subtle upward sori curve near tip
        y_off = curve_z * (u * u)
        # Taper cleanly in final 22% to sharp point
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

    # Cap base (i=0)
    b_center = len(positions)
    positions.append((0.0, 0.0, z0))
    uvs.append((0.5, 0.0))
    for j in range(n_p):
        jn = (j + 1) % n_p
        indices.extend([b_center, j, jn])

    # Sharp apex point past last ring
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
                     blade_rgb=(218, 232, 245), edge_emissive=(62, 224, 255),
                     guard_rgb=(226, 186, 84), wrap_rgb=(28, 34, 52), pommel_rgb=(226, 186, 84)):
    """
    Build a standalone wrist-mountable martial sword GLB where origin (0,0,0) is the
    EXACT center of the hand grip and the blade extends cleanly along +Z (forward).
    """
    gb = GLBBuilder(scene_name=name)
    m_blade = gb.add_material(f"{name}_Blade", blade_rgb, roughness=0.22, metallic=0.88)
    m_edge = gb.add_material(f"{name}_EdgeGlow", edge_emissive, roughness=0.18, metallic=0.35,
                             emissive255=edge_emissive, emissive_scale=0.95)
    m_guard = gb.add_material(f"{name}_Guard", guard_rgb, roughness=0.28, metallic=0.82)
    m_wrap = gb.add_material(f"{name}_Wrap", wrap_rgb, roughness=0.72, metallic=0.06)
    m_pommel = gb.add_material(f"{name}_Pommel", pommel_rgb, roughness=0.26, metallic=0.85)

    root = gb.add_node(name)

    # Grip centered at origin along Z (rotX = pi/2 aligns cylinder Y -> Z)
    grip_geo = gb.add_mesh(f"{name}_Grip", make_cylinder(0.062, 0.068, 0.92, segs=16, bevel=0.012), m_wrap)
    gb.add_node(f"{name}_GripNode", parent=root, mesh_idx=grip_geo, translation=(0.0, 0.0, -0.22),
                rotation_euler=(math.pi * 0.5, 0.0, 0.0))

    # Pommel cap at rear of grip
    pom_geo = gb.add_mesh(f"{name}_Pommel", make_beveled_box(0.16, 0.16, 0.14, bevel=0.03, segs=2), m_pommel)
    gb.add_node(f"{name}_PommelNode", parent=root, mesh_idx=pom_geo, translation=(0.0, 0.0, -0.70))

    # Cross-guard / tsuba right in front of fist (Z = +0.18)
    guard_geo = gb.add_mesh(f"{name}_Guard", make_beveled_box(0.46, 0.34, 0.09, bevel=0.025, segs=2), m_guard)
    gb.add_node(f"{name}_GuardNode", parent=root, mesh_idx=guard_geo, translation=(0.0, 0.0, 0.18))

    # Collar / habaki
    col_geo = gb.add_mesh(f"{name}_Collar", make_beveled_box(0.12, width * 1.15, 0.14, bevel=0.015, segs=2), m_guard)
    gb.add_node(f"{name}_CollarNode", parent=root, mesh_idx=col_geo, translation=(0.0, 0.0, 0.25))

    # Primary steel blade extending along +Z
    blade_geo = gb.add_mesh(f"{name}_BladeGeo", make_tapered_blade_mesh(length, width, thickness, curve), m_blade)
    gb.add_node(f"{name}_BladeNode", parent=root, mesh_idx=blade_geo)

    # Glowing energy edge strip slightly nested along cutting edge for high-speed readability
    edge_geo = gb.add_mesh(
        f"{name}_EdgeGeo",
        make_tapered_blade_mesh(length * 0.96, width * 0.36, thickness * 1.16, curve * 0.96),
        m_edge,
    )
    gb.add_node(f"{name}_EdgeNode", parent=root, mesh_idx=edge_geo, translation=(0.0, -width * 0.32, 0.04))

    # BladeTip marker node for exact weapon-clash / spark / trail attachment!
    gb.add_node(f"{name}_TipSocket", parent=root, translation=(0.0, curve + 0.02, 0.18 + length + 0.10))
    gb.add_node(f"{name}_MidSocket", parent=root, translation=(0.0, curve * 0.35, 0.18 + length * 0.56))

    gb.save_glb(out_path)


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
    hair_style="spiky_hero",
    shoulder_w=1.0,
    pauldron_rgb=None,
):
    """
    Build a complete 15+ joint articulated R15 martial fighter with exact joint-end
    pivots, rounded joint seals, ground-zero soles (minY == 0.0000), and wrist
    weapon mount nodes.
    """
    C = R15_CONSTANTS
    m_skin = gb.add_material(f"{name}_Skin", skin_255, roughness=0.46)
    face_png = load_face_png_on_skin(face_path, skin_255, size=512)
    face_tex = gb.add_image_texture(f"{name}_FaceTex", face_png, clamp_edge=True)
    m_face = gb.add_material(f"{name}_HeadFace", roughness=0.42, tex_idx=face_tex)

    m_torso = gb.add_material(f"{name}_TorsoMat", torso_rgb, roughness=0.52, metallic=0.08)
    m_pelvis = gb.add_material(f"{name}_PelvisMat", pelvis_rgb, roughness=0.56, metallic=0.08)
    m_accent = gb.add_material(f"{name}_AccentMat", accent_rgb, roughness=0.34, metallic=0.65)
    m_glow = gb.add_material(f"{name}_GlowMat", emissive_rgb, roughness=0.22, metallic=0.25,
                             emissive255=emissive_rgb, emissive_scale=0.85)
    m_sleeve = gb.add_material(f"{name}_SleeveMat", sleeve_rgb, roughness=0.55, metallic=0.06)
    m_bracer = gb.add_material(f"{name}_BracerMat", bracer_rgb, roughness=0.36, metallic=0.58)
    m_pants = gb.add_material(f"{name}_PantsMat", pants_rgb, roughness=0.60, metallic=0.05)
    m_shin = gb.add_material(f"{name}_ShinMat", shin_rgb, roughness=0.40, metallic=0.42)
    m_shoe = gb.add_material(f"{name}_ShoeMat", shoe_rgb, roughness=0.48, metallic=0.14)
    m_sole = gb.add_material(f"{name}_SoleMat", sole_rgb, roughness=0.72, metallic=0.05)
    m_joint = gb.add_material(f"{name}_JointMat", joint_rgb, roughness=0.44, metallic=0.32)
    m_hair = gb.add_material(f"{name}_HairMat", hair_rgb, roughness=0.66, metallic=0.04)

    root = gb.add_node(name)

    # =========================================================================
    # 1. LOWER TORSO / PELVIS (Root of articulated body at Y = 2.04)
    # =========================================================================
    lower_torso = gb.add_node(f"{name}_LowerTorso", parent=root, translation=(0.0, C["PELVIS_Y"], 0.0))
    pelvis_geo = gb.add_mesh(f"{name}_PelvisGeo", make_beveled_box(1.88, 0.58, 0.98, bevel=0.12, segs=3), m_pelvis)
    gb.add_node(f"{name}_PelvisMesh", parent=lower_torso, mesh_idx=pelvis_geo, translation=(0.0, 0.06, 0.0))

    # Martial obi belt + glowing waist buckle
    belt_geo = gb.add_mesh(f"{name}_BeltGeo", make_beveled_box(1.98, 0.24, 1.06, bevel=0.05, segs=2), m_accent)
    gb.add_node(f"{name}_BeltMesh", parent=lower_torso, mesh_idx=belt_geo, translation=(0.0, 0.22, 0.0))
    buckle_geo = gb.add_mesh(f"{name}_BuckleGeo", make_beveled_box(0.36, 0.28, 0.12, bevel=0.03, segs=2), m_glow)
    gb.add_node(f"{name}_BuckleMesh", parent=lower_torso, mesh_idx=buckle_geo, translation=(0.0, 0.22, 0.54))

    # Front & back martial waist tassets (subtle split skirt panels that clear flexing thighs!)
    tasset_geo = gb.add_mesh(f"{name}_TassetGeo", make_beveled_box(0.76, 0.52, 0.09, bevel=0.03, segs=2), m_torso)
    gb.add_node(f"{name}_TassetFront", parent=lower_torso, mesh_idx=tasset_geo,
                translation=(0.0, -0.14, 0.52), rotation_euler=(-0.18, 0.0, 0.0))
    gb.add_node(f"{name}_TassetBack", parent=lower_torso, mesh_idx=tasset_geo,
                translation=(0.0, -0.14, -0.52), rotation_euler=(0.18, 0.0, 0.0))

    # =========================================================================
    # 2. UPPER TORSO / CHEST (Waist pivot at local Y = +0.30 -> world Y = 2.34)
    # =========================================================================
    upper_torso = gb.add_node(f"{name}_UpperTorso", parent=lower_torso, translation=(0.0, C["WAIST_LOCAL_Y"], 0.0))

    # Waist internal seal cylinder so deep torso leans/twists never show a gap
    waist_seal = gb.add_mesh(f"{name}_WaistSeal", make_cylinder(0.68, 0.72, 0.42, segs=18, bevel=0.04), m_joint)
    gb.add_node(f"{name}_WaistSealNode", parent=upper_torso, mesh_idx=waist_seal, translation=(0.0, 0.0, 0.0))

    torso_w = 1.98 * shoulder_w
    chest_geo = gb.add_mesh(f"{name}_ChestGeo", make_beveled_box(torso_w, 1.54, 1.04, bevel=0.14, segs=3), m_torso)
    gb.add_node(f"{name}_UpperTorsoMesh", parent=upper_torso, mesh_idx=chest_geo, translation=(0.0, 0.76, 0.0))

    # Martial cross-collar lapels + glowing chest core/trim
    lapel_geo = gb.add_mesh(f"{name}_LapelGeo", make_beveled_box(0.32, 1.48, 0.12, bevel=0.03, segs=2), m_accent)
    gb.add_node(f"{name}_LapelL", parent=upper_torso, mesh_idx=lapel_geo,
                translation=(-0.28, 0.76, 0.50), rotation_euler=(0.0, 0.0, -0.22))
    gb.add_node(f"{name}_LapelR", parent=upper_torso, mesh_idx=lapel_geo,
                translation=(+0.28, 0.76, 0.50), rotation_euler=(0.0, 0.0, +0.22))

    trim_geo = gb.add_mesh(f"{name}_ChestTrim", make_beveled_box(torso_w * 0.68, 0.12, 0.10, bevel=0.02, segs=2), m_glow)
    gb.add_node(f"{name}_ChestTrimF", parent=upper_torso, mesh_idx=trim_geo, translation=(0.0, 1.18, 0.52))
    gb.add_node(f"{name}_ChestTrimB", parent=upper_torso, mesh_idx=trim_geo, translation=(0.0, 1.18, -0.52))

    # Raised martial stand-up collar framing the neck
    collar_geo = gb.add_mesh(f"{name}_CollarGeo", make_torus(0.58, 0.14, major_segs=22, minor_segs=10, squash_y=1.25), m_accent)
    gb.add_node(f"{name}_CollarNode", parent=upper_torso, mesh_idx=collar_geo, translation=(0.0, 1.50, -0.04))

    # =========================================================================
    # 3. NECK & HEAD (Neck at local Y=+1.52; Head at local Y=+0.16)
    # =========================================================================
    neck = gb.add_node(f"{name}_Neck", parent=upper_torso, translation=(0.0, 1.52, 0.0))
    neck_geo = gb.add_mesh(f"{name}_NeckGeo", make_cylinder(0.34, 0.33, 0.30, segs=18, bevel=0.03), m_skin)
    gb.add_node(f"{name}_NeckMesh", parent=neck, mesh_idx=neck_geo, translation=(0.0, 0.10, 0.0))

    head = gb.add_node(f"{name}_Head", parent=neck, translation=(0.0, 0.16, 0.0))
    head_geo = gb.add_mesh(
        f"{name}_HeadMeshGeo",
        make_beveled_box(1.36, 1.30, 1.28, bevel=0.25, segs=4, front_face_uv=True),
        m_face,
    )
    gb.add_node(f"{name}_HeadMesh", parent=head, mesh_idx=head_geo, translation=(0.0, 0.66, 0.0))

    # Molded face-clamped ScalpCap + lush Catmull-Rom diamond anime hair locks (zero side-dome ears!)
    hair_root = gb.add_node(f"{name}_Hair", parent=head)
    scalp_geo = gb.add_mesh(f"{name}_ScalpGeo", make_molded_scalp_dome(rx=0.71, ry=0.52, rz=0.70, face_clamp_z=0.10, face_clamp_y=0.36, temple_wrap=0.22), m_hair)
    gb.add_node(f"{name}_ScalpCap", parent=hair_root, mesh_idx=scalp_geo, translation=(0.0, 1.00, -0.08))

    if hair_style == "spiky_hero":
        # Lush sculpted martial protagonist hair (bangs + sideburns + crown spikes + full nape)
        locks = [
            # Front bangs (cleanly framing brow above eyes)
            [(-0.38, 1.36, 0.30, 1.50), (-0.42, 1.18, 0.68, 1.32), (-0.28, 0.94, 0.74, 0.92), (-0.14, 0.80, 0.72, 0.44)],
            [(-0.04, 1.40, 0.34, 1.48), (-0.02, 1.22, 0.70, 1.26), (+0.08, 1.00, 0.74, 0.88), (+0.16, 0.84, 0.70, 0.42)],
            [(+0.26, 1.38, 0.32, 1.45), (+0.36, 1.18, 0.68, 1.24), (+0.48, 0.94, 0.70, 0.84), (+0.52, 0.78, 0.64, 0.40)],
            # Full side temple & ear-cover locks (completely wrap rounded sides!)
            [(+0.52, 1.34, 0.16, 1.48), (+0.72, 1.06, 0.36, 1.38), (+0.76, 0.72, 0.34, 1.02), (+0.68, 0.40, 0.28, 0.44)],
            [(+0.50, 1.30, -0.18, 1.52), (+0.74, 0.98, -0.16, 1.42), (+0.76, 0.62, -0.22, 1.08), (+0.68, 0.28, -0.28, 0.46)],
            [(-0.52, 1.34, 0.16, 1.48), (-0.72, 1.06, 0.36, 1.38), (-0.76, 0.72, 0.34, 1.02), (-0.68, 0.40, 0.28, 0.44)],
            [(-0.50, 1.30, -0.18, 1.52), (-0.74, 0.98, -0.16, 1.42), (-0.76, 0.62, -0.22, 1.08), (-0.68, 0.28, -0.28, 0.46)],
            # Dynamic crown & back anime spikes
            [(0.0, 1.44, 0.04, 1.68), (0.04, 1.62, -0.24, 1.42), (0.08, 1.72, -0.64, 0.98), (0.10, 1.66, -0.96, 0.38)],
            [(-0.38, 1.40, -0.08, 1.55), (-0.62, 1.50, -0.42, 1.28), (-0.82, 1.46, -0.78, 0.88), (-0.94, 1.34, -1.04, 0.36)],
            [(+0.38, 1.40, -0.08, 1.55), (+0.64, 1.52, -0.42, 1.28), (+0.84, 1.48, -0.78, 0.88), (+0.96, 1.34, -1.04, 0.36)],
            # Back nape martial tail locks
            [(0.0, 1.12, -0.62, 1.68), (0.0, 0.76, -0.84, 1.46), (0.0, 0.36, -0.96, 1.04), (0.0, 0.06, -1.02, 0.42)],
            [(-0.42, 1.10, -0.54, 1.48), (-0.56, 0.72, -0.74, 1.24), (-0.62, 0.36, -0.82, 0.84), (-0.58, 0.12, -0.82, 0.38)],
            [(+0.42, 1.10, -0.54, 1.48), (+0.56, 0.72, -0.74, 1.24), (+0.62, 0.36, -0.82, 0.84), (+0.58, 0.12, -0.82, 0.38)],
        ]
    else:
        # Lush swept fierce rival mane (full temple wrap + swept high crest + wild rear mane)
        locks = [
            [(0.0, 1.40, 0.32, 1.62), (0.0, 1.68, 0.08, 1.44), (0.0, 1.82, -0.36, 1.04), (0.0, 1.76, -0.84, 0.40)],
            [(-0.34, 1.38, 0.34, 1.48), (-0.52, 1.56, 0.02, 1.28), (-0.72, 1.58, -0.48, 0.92), (-0.86, 1.44, -0.92, 0.36)],
            [(+0.34, 1.38, 0.34, 1.48), (+0.52, 1.56, 0.02, 1.28), (+0.72, 1.58, -0.48, 0.92), (+0.86, 1.44, -0.92, 0.36)],
            # Full side temple wrap locks (zero bare scalp side circles!)
            [(-0.54, 1.30, 0.22, 1.44), (-0.74, 0.98, 0.42, 1.28), (-0.74, 0.62, 0.40, 0.88), (-0.64, 0.32, 0.36, 0.38)],
            [(-0.52, 1.28, -0.18, 1.52), (-0.74, 0.94, -0.18, 1.38), (-0.76, 0.56, -0.26, 1.02), (-0.70, 0.24, -0.34, 0.44)],
            [(+0.54, 1.30, 0.22, 1.44), (+0.74, 0.98, 0.42, 1.28), (+0.74, 0.62, 0.40, 0.88), (+0.64, 0.32, 0.36, 0.38)],
            [(+0.52, 1.28, -0.18, 1.52), (+0.74, 0.94, -0.18, 1.38), (+0.76, 0.56, -0.26, 1.02), (+0.70, 0.24, -0.34, 0.44)],
            # Wild fierce rear mane
            [(0.0, 1.16, -0.58, 1.74), (0.0, 0.78, -0.88, 1.50), (0.0, 0.32, -1.06, 1.08), (0.0, -0.06, -1.14, 0.40)],
            [(-0.46, 1.14, -0.48, 1.54), (-0.68, 0.76, -0.78, 1.30), (-0.84, 0.38, -0.94, 0.90), (-0.90, 0.06, -1.00, 0.38)],
            [(+0.46, 1.14, -0.48, 1.54), (+0.68, 0.76, -0.78, 1.30), (+0.84, 0.38, -0.94, 0.90), (+0.90, 0.06, -1.00, 0.38)],
        ]

    for idx, pts in enumerate(locks):
        l_geo = gb.add_mesh(f"{name}_LockGeo_{idx}", make_diamond_hair_lock(pts, width_scale=1.32, thick_scale=1.18), m_hair)
        gb.add_node(f"{name}_HairLock_{idx}", parent=hair_root, mesh_idx=l_geo)

    # =========================================================================
    # 4. ARTICULATED R15 ARMS: UpperArm (Shoulder) -> LowerArm (Elbow) -> Hand (Wrist) -> WeaponMount
    # =========================================================================
    shoulder_cap_geo = gb.add_mesh(f"{name}_ShoulderCap", make_sphere_mesh(0.38, subdivisions=2), m_joint)
    upper_arm_geo = gb.add_mesh(f"{name}_UpperArmGeo", make_beveled_box(0.82, 0.90, 0.82, bevel=0.11, segs=3), m_sleeve)
    elbow_cap_geo = gb.add_mesh(f"{name}_ElbowCap", make_sphere_mesh(0.33, subdivisions=2), m_joint)
    lower_arm_geo = gb.add_mesh(f"{name}_LowerArmGeo", make_beveled_box(0.76, 0.82, 0.78, bevel=0.10, segs=3), m_bracer)
    wrist_cuff_geo = gb.add_mesh(f"{name}_WristCuff", make_cylinder(0.30, 0.31, 0.16, segs=16, bevel=0.02), m_accent)
    hand_geo = gb.add_mesh(f"{name}_HandGeo", make_beveled_box(0.68, 0.42, 0.70, bevel=0.10, segs=3), m_skin)

    m_pauldron = None
    pauldron_geo = None
    if pauldron_rgb is not None:
        m_pauldron = gb.add_material(f"{name}_PauldronMat", pauldron_rgb, roughness=0.28, metallic=0.78)
        pauldron_geo = gb.add_mesh(f"{name}_PauldronGeo", make_beveled_box(1.04, 0.36, 1.02, bevel=0.08, segs=2), m_pauldron)

    for side, sname in ((-1.0, "L"), (1.0, "R")):
        # Shoulder pivot at top end of upper arm
        sh_x = side * (0.99 * shoulder_w + 0.44)
        upper_arm = gb.add_node(f"{name}_UpperArm_{sname}", parent=upper_torso, translation=(sh_x, 1.28, 0.0))
        gb.add_node(f"{name}_ShoulderJoint_{sname}", parent=upper_arm, mesh_idx=shoulder_cap_geo)
        gb.add_node(f"{name}_UpperArmMesh_{sname}", parent=upper_arm, mesh_idx=upper_arm_geo, translation=(0.0, -0.42, 0.0))
        if pauldron_geo is not None:
            gb.add_node(f"{name}_Pauldron_{sname}", parent=upper_arm, mesh_idx=pauldron_geo,
                        translation=(side * 0.08, 0.16, 0.0), rotation_euler=(0.0, 0.0, -side * 0.24))

        # Elbow pivot at EXACT bottom end of UpperArm (local Y = -0.86)
        lower_arm = gb.add_node(f"{name}_LowerArm_{sname}", parent=upper_arm, translation=(0.0, -C["UPPER_ARM_LEN"], 0.0))
        gb.add_node(f"{name}_ElbowJoint_{sname}", parent=lower_arm, mesh_idx=elbow_cap_geo)
        gb.add_node(f"{name}_LowerArmMesh_{sname}", parent=lower_arm, mesh_idx=lower_arm_geo, translation=(0.0, -0.39, 0.0))

        # Wrist pivot at EXACT bottom end of LowerArm (local Y = -0.78)
        hand = gb.add_node(f"{name}_Hand_{sname}", parent=lower_arm, translation=(0.0, -C["LOWER_ARM_LEN"], 0.0))
        gb.add_node(f"{name}_WristCuff_{sname}", parent=hand, mesh_idx=wrist_cuff_geo, translation=(0.0, 0.02, 0.0))
        gb.add_node(f"{name}_HandMesh_{sname}", parent=hand, mesh_idx=hand_geo, translation=(0.0, -0.20, 0.02))

        # WeaponMount parented DIRECTLY to Hand (wrist bone!) — palm grip center
        gb.add_node(f"{name}_WeaponMount_{sname}", parent=hand, translation=(0.0, -0.22, 0.18))

    # =========================================================================
    # 5. ARTICULATED R15 LEGS: UpperLeg (Hip) -> LowerLeg (Knee) -> Foot (Ankle)
    #    EXACT MATH: Pelvis(2.04) + Hip(-0.04) = 2.00
    #                Hip(2.00) + Knee(-0.92) = 1.08
    #                Knee(1.08) + Ankle(-0.84) = 0.24
    #                Ankle(0.24) + SoleCenter(-0.19) - SoleHalfH(0.05) = 0.0000!
    # =========================================================================
    hip_cap_geo = gb.add_mesh(f"{name}_HipCap", make_sphere_mesh(0.38, subdivisions=2), m_joint)
    upper_leg_geo = gb.add_mesh(f"{name}_UpperLegGeo", make_beveled_box(0.86, 0.96, 0.88, bevel=0.11, segs=3), m_pants)
    knee_cap_geo = gb.add_mesh(f"{name}_KneeCap", make_sphere_mesh(0.35, subdivisions=2), m_accent)
    lower_leg_geo = gb.add_mesh(f"{name}_LowerLegGeo", make_beveled_box(0.80, 0.88, 0.82, bevel=0.10, segs=3), m_shin)
    ankle_cap_geo = gb.add_mesh(f"{name}_AnkleCap", make_sphere_mesh(0.20, subdivisions=2), m_joint)
    shoe_geo = gb.add_mesh(f"{name}_ShoeGeo", make_beveled_box(0.86, 0.22, 1.14, bevel=0.06, segs=3), m_shoe)
    sole_geo = gb.add_mesh(f"{name}_SoleGeo", make_beveled_box(0.90, 0.10, 1.18, bevel=0.025, segs=2), m_sole)

    for side, sname in ((-1.0, "L"), (1.0, "R")):
        # Hip pivot at top end of thigh
        upper_leg = gb.add_node(
            f"{name}_UpperLeg_{sname}", parent=lower_torso,
            translation=(side * C["HIP_X"], C["HIP_LOCAL_Y"], 0.0),
        )
        gb.add_node(f"{name}_HipJoint_{sname}", parent=upper_leg, mesh_idx=hip_cap_geo)
        gb.add_node(f"{name}_UpperLegMesh_{sname}", parent=upper_leg, mesh_idx=upper_leg_geo, translation=(0.0, -0.46, 0.0))

        # Knee pivot at EXACT bottom end of thigh (local Y = -0.92)
        lower_leg = gb.add_node(
            f"{name}_LowerLeg_{sname}", parent=upper_leg,
            translation=(0.0, -C["THIGH_LEN"], 0.0),
        )
        gb.add_node(f"{name}_KneeJoint_{sname}", parent=lower_leg, mesh_idx=knee_cap_geo, translation=(0.0, 0.0, 0.05))
        gb.add_node(f"{name}_LowerLegMesh_{sname}", parent=lower_leg, mesh_idx=lower_leg_geo, translation=(0.0, -0.43, 0.0))

        # Ankle pivot at EXACT bottom end of shin (local Y = -0.84 -> world Y = 0.24)
        foot = gb.add_node(
            f"{name}_Foot_{sname}", parent=lower_leg,
            translation=(0.0, -C["SHIN_LEN"], 0.0),
        )
        gb.add_node(f"{name}_AnkleJoint_{sname}", parent=foot, mesh_idx=ankle_cap_geo)
        gb.add_node(f"{name}_ShoeMesh_{sname}", parent=foot, mesh_idx=shoe_geo, translation=(0.0, -0.05, 0.11))
        # Sole: center Y = -0.19, height = 0.10 -> bottom = -0.2400 -> world Y = 0.24 - 0.24 = 0.0000!
        gb.add_node(f"{name}_SoleMesh_{sname}", parent=foot, mesh_idx=sole_geo, translation=(0.0, -0.19, 0.11))


def audit_glb_ground_zero(gb, name):
    """Programmatically verify exact world-space soleMinY == 0.0000 and R15 hierarchy."""
    # Compute cumulative Y translation from root for every node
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
    for ni, n in enumerate(gb.nodes):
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
    print(f"  [AUDIT PASS] {name}: soleMinY={sole_min_y:.5f}, totalMinY={min_y:.5f}, totalHeight={max_y:.3f}")


def build_test_cast(out_dir):
    """Generate the 2 R15 duelists + 2 wrist-parented weapons for the 15s test."""
    v5_tex = os.path.join(REPO_ROOT, "assets", "characters", "textures", "v5")
    face_azure = os.path.join(v5_tex, "gary_v5_awakened.png")
    face_crimson = os.path.join(v5_tex, "briggs_v5_fierce.png")

    os.makedirs(out_dir, exist_ok=True)

    # 1. Fighter Azure (Mount Hua Azure Bladesman — vibrant cobalt/ivory + glowing cyan)
    gb_az = GLBBuilder(scene_name="FighterAzure_R15")
    build_r15_fighter(
        gb_az,
        name="Azure",
        skin_255=(246, 214, 188),
        face_path=face_azure,
        torso_rgb=(42, 86, 162),
        pelvis_rgb=(32, 52, 92),
        accent_rgb=(236, 242, 252),
        emissive_rgb=(64, 224, 255),
        sleeve_rgb=(54, 104, 184),
        bracer_rgb=(34, 52, 88),
        pants_rgb=(38, 50, 74),
        shin_rgb=(56, 98, 168),
        shoe_rgb=(26, 32, 46),
        sole_rgb=(16, 18, 26),
        joint_rgb=(28, 36, 50),
        hair_rgb=(26, 34, 58),
        hair_style="spiky_hero",
        shoulder_w=1.0,
        pauldron_rgb=None,
    )
    audit_glb_ground_zero(gb_az, "Azure")
    gb_az.save_glb(os.path.join(out_dir, "fighter_azure_r15.glb"))

    # 2. Fighter Crimson (Crimson Vanguard — vivid crimson/slate + bright gold pauldrons)
    gb_cr = GLBBuilder(scene_name="FighterCrimson_R15")
    build_r15_fighter(
        gb_cr,
        name="Crimson",
        skin_255=(240, 204, 176),
        face_path=face_crimson,
        torso_rgb=(168, 32, 44),
        pelvis_rgb=(56, 32, 42),
        accent_rgb=(236, 192, 78),
        emissive_rgb=(255, 78, 48),
        sleeve_rgb=(98, 30, 40),
        bracer_rgb=(188, 44, 54),
        pants_rgb=(48, 36, 44),
        shin_rgb=(136, 30, 42),
        shoe_rgb=(30, 24, 28),
        sole_rgb=(16, 14, 16),
        joint_rgb=(40, 30, 36),
        hair_rgb=(64, 20, 26),
        hair_style="fierce_rival",
        shoulder_w=1.06,
        pauldron_rgb=(234, 186, 72),
    )
    audit_glb_ground_zero(gb_cr, "Crimson")
    gb_cr.save_glb(os.path.join(out_dir, "fighter_crimson_r15.glb"))

    # 3. Azure Katana (sleek fast cyan-edged katana)
    build_weapon_glb(
        os.path.join(out_dir, "azure_katana.glb"),
        name="AzureKatana",
        length=3.55,
        width=0.16,
        thickness=0.050,
        curve=0.16,
        blade_rgb=(220, 236, 250),
        edge_emissive=(72, 232, 255),
        guard_rgb=(228, 206, 138),
        wrap_rgb=(24, 42, 74),
        pommel_rgb=(228, 206, 138),
    )

    # 4. Crimson Odachi (heavy broad crimson-edged war blade)
    build_weapon_glb(
        os.path.join(out_dir, "crimson_odachi.glb"),
        name="CrimsonOdachi",
        length=3.95,
        width=0.23,
        thickness=0.068,
        curve=0.22,
        blade_rgb=(76, 80, 92),
        edge_emissive=(255, 68, 42),
        guard_rgb=(224, 174, 62),
        wrap_rgb=(54, 16, 22),
        pommel_rgb=(224, 174, 62),
    )


if __name__ == "__main__":
    default_out = os.path.join(REPO_ROOT, "projects", "r15-fight-test-15s", "assets", "models")
    out_dir = sys.argv[1] if len(sys.argv) > 1 else default_out
    build_test_cast(out_dir)
