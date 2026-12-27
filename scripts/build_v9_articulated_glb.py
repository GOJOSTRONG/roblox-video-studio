#!/usr/bin/env python3
"""
Pure-Python v9 19-Pivot Soft-Joint Articulated Character & 21-Pivot Unhinging-Jaw Monster GLB Builder
=====================================================================================================
Upgrades the studio character architecture from 6-pivot R6 (v4) to full 19-pivot soft-joint
articulated humanoids (zero gaps at 125° knee/elbow bends, exact minY == 0.0000!) + a 21-pivot
Corridor Smiler horror entity with a physically hinged unhinging LowerJaw and 6 spring tendrils.

Exports into assets/characters/ (zero modifications to v4 GLBs used by Episodes 1-4):
  1. gary_v9.glb             — 19 pivots + inertial AhogePivot & ScarfTailPivot
  2. briggs_v9.glb           — 19 pivots + inertial CapePivot + gold chain/medallion
  3. pearl_v9.glb            — 19 pivots + floral velvet hat + emerald gown
  4. tom_v9.glb              — 19 pivots + baker apron + salt-and-pepper hair
  5. corridor_smiler_v9.glb  — 21 pivots: gaunt double-jointed limbs + unhinging LowerJaw + 6 Tendrils

Exact ground-zero chain:
  Pelvis (Y=2.00) -> Hip (0) -> Knee (-0.88) -> Ankle (-0.84) -> Sole (-0.22, h=0.12 -> -0.28)
  => 2.00 - 0.88 - 0.84 - 0.28 = 0.0000!
"""
import json
import math
import os
import struct
import sys

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, ".."))
sys.path.insert(0, SCRIPT_DIR)

from build_v4_characters_glb import (
    GLBBuilder, MeshData, OUT_DIR, TEX_MAIN, TEX_PART3,
    make_beveled_box, make_cylinder, make_torus, make_icosphere,
    make_molded_scalp_dome, make_cape_sheet, add_lock,
    load_face_png_on_skin, load_resized_png, euler_xyz_to_quat,
)


def make_soft_sphere(radius, subdivisions=2):
    verts, faces = make_icosphere(subdivisions)
    scaled = [(x * radius, y * radius, z * radius) for x, y, z in verts]
    uvs = [(0.5 + 0.5 * x, 0.5 - 0.5 * y) for x, y, z in verts]
    indices = [idx for tri in faces for idx in tri]
    return MeshData(scaled, verts, uvs, indices)


def build_base_v9_humanoid(
    gb, name, skin_255, face_path,
    torso_mat, lower_torso_mat, sleeve_mat, pants_mat, shoe_mat, sole_mat,
    tall=1.0, shoulder_w=1.0,
):
    """
    Constructs the exact 19-pivot soft-joint articulated humanoid skeleton with
    overlapping color-matched spherical joint caps and exact minY == 0.0000 soles.
    """
    m_skin = gb.add_material(f"{name}_Skin", skin_255, roughness=0.48)
    face_png = load_face_png_on_skin(face_path, skin_255, size=512)
    face_tex = gb.add_image_texture(f"{name}_FaceTex", face_png, clamp_edge=True)
    m_face = gb.add_material(f"{name}_HeadFace", roughness=0.44, tex_idx=face_tex)

    root = gb.add_node(name, scale=(1.0, tall, 1.0) if abs(tall - 1.0) > 1e-4 else None)

    # --- PELVIS (Y = 2.00: center of mass hip sway, pitch, yaw!) ---
    pelvis = gb.add_node(f"{name}_Pelvis", parent=root, translation=(0.0, 2.00, 0.0))
    pelvis_cap = gb.add_mesh(f"{name}_PelvisCap", make_beveled_box(1.86 * shoulder_w, 0.44, 0.96, bevel=0.16, segs=3, box_uv=True), pants_mat)
    gb.add_node(f"{name}_PelvisGeo", parent=pelvis, mesh_idx=pelvis_cap, translation=(0.0, 0.04, 0.0))

    # --- SPINE: LowerTorso -> UpperTorso (soft waist overlap, zero bend seam!) ---
    lower_torso = gb.add_node(f"{name}_LowerTorso", parent=pelvis, translation=(0.0, 0.02, 0.0))
    lt_mesh = gb.add_mesh(f"{name}_LowerTorsoGeo", make_beveled_box(1.90 * shoulder_w, 0.98, 1.00, bevel=0.14, segs=3, box_uv=True), lower_torso_mat)
    gb.add_node(f"{name}_LowerTorsoMesh", parent=lower_torso, mesh_idx=lt_mesh, translation=(0.0, 0.48, 0.0))

    upper_torso = gb.add_node(f"{name}_UpperTorso", parent=lower_torso, translation=(0.0, 0.90, 0.0))
    ut_mesh = gb.add_mesh(f"{name}_UpperTorsoGeo", make_beveled_box(2.00 * shoulder_w, 1.14, 1.04, bevel=0.15, segs=3, box_uv=True), torso_mat)
    gb.add_node(f"{name}_UpperTorsoMesh", parent=upper_torso, mesh_idx=ut_mesh, translation=(0.0, 0.56, 0.0))
    # Soft rounded mid-spine core overlapping Lower/Upper seam when leaning forward during sprint
    spine_joint = gb.add_mesh(f"{name}_SpineJointGeo", make_beveled_box(1.82 * shoulder_w, 0.42, 0.94, bevel=0.18, segs=2, box_uv=True), lower_torso_mat)
    gb.add_node(f"{name}_SpineJoint", parent=upper_torso, mesh_idx=spine_joint, translation=(0.0, 0.04, 0.0))

    # --- NECK -> HEAD (independent inertial pivot + single-prim front-UV face!) ---
    neck = gb.add_node(f"{name}_Neck", parent=upper_torso, translation=(0.0, 1.10, 0.0))
    neck_mesh = gb.add_mesh(f"{name}_NeckGeo", make_cylinder(0.32, 0.34, 0.34, segs=16, bevel=0.04), m_skin)
    gb.add_node(f"{name}_NeckMesh", parent=neck, mesh_idx=neck_mesh, translation=(0.0, 0.08, 0.0))

    head = gb.add_node(f"{name}_Head", parent=neck, translation=(0.0, 0.10, 0.0))
    head_mesh = gb.add_mesh(f"{name}_HeadGeo", make_beveled_box(1.38, 1.32, 1.30, bevel=0.22, segs=4, front_face_uv=True), m_face)
    gb.add_node(f"{name}_HeadMesh", parent=head, mesh_idx=head_mesh, translation=(0.0, 0.62, 0.0))
    gb.add_node(f"{name}_CrownSocket", parent=head, translation=(0.0, 1.24, 0.0))

    # --- ARMS: Shoulder -> UpperArm -> Elbow (soft sphere!) -> Forearm -> Wrist -> Hand ---
    sh_sph  = gb.add_mesh(f"{name}_ShSph",  make_soft_sphere(0.41, 2), sleeve_mat)
    ua_mesh = gb.add_mesh(f"{name}_UAGeo",  make_beveled_box(0.82, 0.80, 0.82, bevel=0.14, segs=3, box_uv=True), sleeve_mat)
    el_sph  = gb.add_mesh(f"{name}_ElSph",  make_soft_sphere(0.38, 2), sleeve_mat)
    fa_mesh = gb.add_mesh(f"{name}_FAGeo",  make_beveled_box(0.76, 0.76, 0.76, bevel=0.13, segs=3, box_uv=True), sleeve_mat)
    wr_sph  = gb.add_mesh(f"{name}_WrSph",  make_soft_sphere(0.32, 2), m_skin)
    hd_mesh = gb.add_mesh(f"{name}_HndGeo", make_beveled_box(0.70, 0.42, 0.70, bevel=0.12, segs=3), m_skin)

    arms = {}
    sh_x = 1.00 * shoulder_w + 0.44
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        sh = gb.add_node(f"{name}_Shoulder_{sname}", parent=upper_torso, translation=(side * sh_x, 0.86, 0.0))
        gb.add_node(f"{name}_ShCap_{sname}", parent=sh, mesh_idx=sh_sph, translation=(0.0, 0.0, 0.0))
        gb.add_node(f"{name}_UpperArm_{sname}", parent=sh, mesh_idx=ua_mesh, translation=(0.0, -0.39, 0.0))

        el = gb.add_node(f"{name}_Elbow_{sname}", parent=sh, translation=(0.0, -0.78, 0.0))
        gb.add_node(f"{name}_ElCap_{sname}", parent=el, mesh_idx=el_sph, translation=(0.0, 0.0, 0.0))
        gb.add_node(f"{name}_Forearm_{sname}", parent=el, mesh_idx=fa_mesh, translation=(0.0, -0.37, 0.0))

        wr = gb.add_node(f"{name}_Wrist_{sname}", parent=el, translation=(0.0, -0.74, 0.0))
        gb.add_node(f"{name}_WrCap_{sname}", parent=wr, mesh_idx=wr_sph, translation=(0.0, 0.0, 0.0))
        gb.add_node(f"{name}_Hand_{sname}", parent=wr, mesh_idx=hd_mesh, translation=(0.0, -0.18, 0.0))
        hs = gb.add_node(f"{name}_HandSocket_{sname}", parent=wr, translation=(0.0, -0.22, 0.18))
        arms[sname] = {"shoulder": sh, "elbow": el, "wrist": wr, "socket": hs}

    # --- LEGS: Hip -> Thigh -> Knee (soft sphere!) -> Shin -> Ankle (soft sphere!) -> Foot + Exact 0.0000 Sole ---
    hip_sph  = gb.add_mesh(f"{name}_HipSph",  make_soft_sphere(0.43, 2), pants_mat)
    th_mesh  = gb.add_mesh(f"{name}_ThGeo",   make_beveled_box(0.88, 0.90, 0.88, bevel=0.14, segs=3, box_uv=True), pants_mat)
    kn_sph   = gb.add_mesh(f"{name}_KnSph",   make_soft_sphere(0.41, 2), pants_mat)
    shn_mesh = gb.add_mesh(f"{name}_ShnGeo",  make_beveled_box(0.82, 0.86, 0.82, bevel=0.13, segs=3, box_uv=True), pants_mat)
    ank_sph  = gb.add_mesh(f"{name}_AnkSph",  make_soft_sphere(0.36, 2), shoe_mat)
    shoe_m   = gb.add_mesh(f"{name}_ShoeGeo", make_beveled_box(0.94, 0.22, 1.18, bevel=0.07, segs=3), shoe_mat)
    sole_m   = gb.add_mesh(f"{name}_SoleGeo", make_beveled_box(0.98, 0.12, 1.22, bevel=0.04, segs=2), sole_mat)

    legs = {}
    for side, sname in ((-1.0, "L"), (1.0, "R")):
        hip = gb.add_node(f"{name}_Hip_{sname}", parent=pelvis, translation=(side * 0.48, 0.0, 0.0))
        gb.add_node(f"{name}_HipCap_{sname}", parent=hip, mesh_idx=hip_sph, translation=(0.0, 0.0, 0.0))
        gb.add_node(f"{name}_Thigh_{sname}", parent=hip, mesh_idx=th_mesh, translation=(0.0, -0.44, 0.0))

        kn = gb.add_node(f"{name}_Knee_{sname}", parent=hip, translation=(0.0, -0.88, 0.0))
        gb.add_node(f"{name}_KnCap_{sname}", parent=kn, mesh_idx=kn_sph, translation=(0.0, 0.0, 0.0))
        gb.add_node(f"{name}_Shin_{sname}", parent=kn, mesh_idx=shn_mesh, translation=(0.0, -0.42, 0.0))

        ank = gb.add_node(f"{name}_Ankle_{sname}", parent=kn, translation=(0.0, -0.84, 0.0))
        gb.add_node(f"{name}_AnkCap_{sname}", parent=ank, mesh_idx=ank_sph, translation=(0.0, 0.0, 0.0))
        gb.add_node(f"{name}_Shoe_{sname}", parent=ank, mesh_idx=shoe_m, translation=(0.0, -0.11, 0.12))
        gb.add_node(f"{name}_Sole_{sname}", parent=ank, mesh_idx=sole_m, translation=(0.0, -0.22, 0.12))
        legs[sname] = {"hip": hip, "knee": kn, "ankle": ank}

    return {
        "root": root, "pelvis": pelvis, "lower_torso": lower_torso, "upper_torso": upper_torso,
        "neck": neck, "head": head, "arms": arms, "legs": legs, "m_skin": m_skin,
    }


def _head_y_shift(pts, dy=-0.06):
    return [(x, y + dy, z, r) for x, y, z, r in pts]


# =============================================================================
# 1. GARY v9 (19 Pivots + Secondary AhogePivot + Secondary ScarfTailPivot!)
# =============================================================================
def export_gary_v9():
    name = "Gary_v9"
    gb = GLBBuilder(name)

    card_path = os.path.join(TEX_MAIN, "gary_cardigan_1024.png")
    denim_path = os.path.join(TEX_MAIN, "gary_denim_1024.png")
    m_card = gb.add_material(f"{name}_Cardigan", roughness=0.72, tex_idx=gb.add_image_texture(f"{name}_CardTex", load_resized_png(card_path, 512))) if os.path.isfile(card_path) else gb.add_material(f"{name}_Cardigan", (240, 232, 214), roughness=0.72)
    m_denim = gb.add_material(f"{name}_Denim", roughness=0.78, tex_idx=gb.add_image_texture(f"{name}_DenimTex", load_resized_png(denim_path, 512))) if os.path.isfile(denim_path) else gb.add_material(f"{name}_Denim", (54, 88, 146), roughness=0.78)
    m_white = gb.add_material(f"{name}_White", (250, 250, 254), roughness=0.52)
    m_btn   = gb.add_material(f"{name}_Btn", (62, 46, 36), roughness=0.45)
    m_shoe  = gb.add_material(f"{name}_Sneaker", (246, 246, 250), roughness=0.42)
    m_sole  = gb.add_material(f"{name}_Sole", (214, 46, 56), roughness=0.58)
    m_scarf = gb.add_material(f"{name}_RedScarf", (214, 34, 46), roughness=0.66)
    m_hair_main = gb.add_material(f"{name}_HairMain", (245, 206, 124), roughness=0.42)
    m_hair_hi   = gb.add_material(f"{name}_HairHi", (255, 224, 152), roughness=0.38)
    m_hair_warm = gb.add_material(f"{name}_HairWarm", (218, 174, 92), roughness=0.46)

    rig = build_base_v9_humanoid(
        gb, name, (246, 204, 168), os.path.join(TEX_PART3, "gary_blind_serene.png"),
        torso_mat=m_card, lower_torso_mat=m_card, sleeve_mat=m_card,
        pants_mat=m_denim, shoe_mat=m_shoe, sole_mat=m_sole, tall=1.00,
    )
    ut, lt, head = rig["upper_torso"], rig["lower_torso"], rig["head"]
    wr_l = rig["arms"]["L"]["wrist"]

    # Flush cardigan V-shirt & buttons on UpperTorso/LowerTorso
    vneck = gb.add_mesh(f"{name}_VShirt", make_beveled_box(0.50, 0.56, 0.10, 0.025, 2), m_white)
    gb.add_node(f"{name}_VShirt", parent=ut, mesh_idx=vneck, translation=(0.0, 0.84, 0.49))
    btn_geo = gb.add_mesh(f"{name}_BtnGeo", make_cylinder(0.068, 0.068, 0.06, 12, 0.015), m_btn)
    gb.add_node(f"{name}_Btn0", parent=ut, mesh_idx=btn_geo, translation=(0.0, 0.42, 0.53), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    gb.add_node(f"{name}_Btn1", parent=lt, mesh_idx=btn_geo, translation=(0.0, 0.64, 0.51), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    gb.add_node(f"{name}_Btn2", parent=lt, mesh_idx=btn_geo, translation=(0.0, 0.28, 0.51), rotation_euler=(math.pi * 0.5, 0.0, 0.0))

    # Signature Crimson Scarf wrapped around Wrist_L + articulated ScarfTailPivot for Earth-gravity drag!
    scarf_wrap = gb.add_mesh(f"{name}_WristScarf", make_beveled_box(0.84, 0.22, 0.84, 0.06, 2), m_scarf)
    gb.add_node(f"{name}_WristScarf", parent=wr_l, mesh_idx=scarf_wrap, translation=(0.0, 0.10, 0.0))
    scarf_piv = gb.add_node(f"{name}_ScarfTailPivot", parent=wr_l, translation=(-0.42, 0.08, -0.06))
    scarf_tail = gb.add_mesh(f"{name}_ScarfTailGeo", make_beveled_box(0.16, 0.44, 0.09, 0.03, 2), m_scarf)
    gb.add_node(f"{name}_ScarfTail", parent=scarf_piv, mesh_idx=scarf_tail, translation=(0.0, -0.22, 0.0))

    # Molded ScalpCap + Iconic Sandy-Blonde Sculpted Anime Hair + Inertial AhogePivot!
    hair = gb.add_node(f"{name}_Hair", parent=head)
    cap_geo = gb.add_mesh(f"{name}_ScalpCapGeo", make_molded_scalp_dome(rx=0.83, ry=0.67, rz=0.82, face_clamp_z=0.14, face_clamp_y=0.28, temple_wrap=0.46), m_hair_warm)
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=cap_geo, translation=(0.0, 0.91, -0.08))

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
        add_lock(gb, f"{name}_{lname}", _head_y_shift(pts), mat, hair, twist_rad=tw)

    for side, sname in ((-1.0, "L"), (1.0, "R")):
        for lname, pts, mat in [
            (f"SideTop_{sname}", [(side * 0.42, 1.38, -0.05, 1.56), (side * 0.74, 1.22, 0.02, 1.38), (side * 0.86, 1.02, -0.06, 0.82), (side * 0.92, 0.88, -0.12, 0.12)], m_hair_hi),
            (f"SideMid_{sname}", [(side * 0.48, 1.26, -0.16, 1.58), (side * 0.78, 0.98, -0.22, 1.42), (side * 0.84, 0.68, -0.28, 0.88), (side * 0.84, 0.46, -0.32, 0.12)], m_hair_main),
            (f"SideLow_{sname}", [(side * 0.46, 1.06, -0.28, 1.52), (side * 0.74, 0.70, -0.38, 1.32), (side * 0.78, 0.38, -0.40, 0.80), (side * 0.72, 0.20, -0.38, 0.12)], m_hair_warm),
            (f"Sideburn_{sname}", [(side * 0.50, 1.24, 0.16, 1.44), (side * 0.72, 0.92, 0.34, 1.28), (side * 0.74, 0.58, 0.36, 0.82), (side * 0.68, 0.36, 0.34, 0.12)], m_hair_warm),
        ]:
            add_lock(gb, f"{name}_{lname}", _head_y_shift(pts), mat, hair, twist_rad=side * 0.24, width_scale=1.12)

    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz_mid = u * 0.68, -0.72 + abs(u) * 0.14
        pts = [(bx * 0.55, 1.36 - abs(u) * 0.08, -0.22, 1.95), (bx * 0.92, 0.98, bz_mid - 0.08, 1.85), (bx * 1.00, 0.50, bz_mid - 0.12, 1.25), (bx * 0.94, 0.10, bz_mid - 0.04, 0.16)]
        add_lock(gb, f"{name}_Back_{i}", _head_y_shift(pts), m_hair_main if i % 2 == 0 else m_hair_warm, hair)

    # Secondary Physics AhogePivot (spring-bounces with every Earth-gravity footstep!)
    ahoge_piv = gb.add_node(f"{name}_AhogePivot", parent=hair, translation=(0.0, 1.38, 0.0))
    add_lock(gb, f"{name}_Ahoge", [(0.0, 0.0, 0.0, 0.92), (0.04, 0.22, 0.06, 0.78), (0.20, 0.32, 0.12, 0.52), (0.34, 0.22, 0.14, 0.08)], m_hair_hi, ahoge_piv)

    out = os.path.join(OUT_DIR, "gary_v9.glb")
    gb.save_glb(out)
    return out


# =============================================================================
# 2. BRIGGS v9 (19 Pivots + Secondary CapePivot!)
# =============================================================================
def export_briggs_v9():
    name = "Briggs_v9"
    gb = GLBBuilder(name)

    m_tunic = gb.add_material(f"{name}_Tunic", (102, 46, 172), roughness=0.46)
    m_cape  = gb.add_material(f"{name}_Cape", (134, 24, 48), roughness=0.58)
    m_white = gb.add_material(f"{name}_WhiteV", (246, 248, 255), roughness=0.55)
    m_pants = gb.add_material(f"{name}_Pants", (34, 32, 48), roughness=0.66)
    m_shoe  = gb.add_material(f"{name}_Shoe", (26, 24, 36), roughness=0.36)
    m_sole  = gb.add_material(f"{name}_Sole", (240, 194, 48), roughness=0.42, metallic=0.55)
    m_gold  = gb.add_material(f"{name}_Gold", (252, 204, 46), roughness=0.20, metallic=0.90)
    m_hair_main = gb.add_material(f"{name}_HairMain", (32, 26, 46), roughness=0.40)
    m_hair_hi   = gb.add_material(f"{name}_HairHi", (56, 46, 80), roughness=0.36)
    m_hair_sh   = gb.add_material(f"{name}_HairSh", (20, 16, 30), roughness=0.46)

    rig = build_base_v9_humanoid(
        gb, name, (240, 196, 160), os.path.join(TEX_PART3, "briggs_angry.png"),
        torso_mat=m_tunic, lower_torso_mat=m_tunic, sleeve_mat=m_tunic,
        pants_mat=m_pants, shoe_mat=m_shoe, sole_mat=m_sole, tall=1.04, shoulder_w=1.04,
    )
    ut, lt, head = rig["upper_torso"], rig["lower_torso"], rig["head"]

    # Flush V-neck, gold medallion, epaulettes, belt, and articulated CapePivot!
    gb.add_node(f"{name}_VNeck", parent=ut, mesh_idx=gb.add_mesh(f"{name}_VN", make_beveled_box(0.56, 0.62, 0.12, 0.03, 2), m_white), translation=(0.0, 0.82, 0.49))
    gb.add_node(f"{name}_Medallion", parent=ut, mesh_idx=gb.add_mesh(f"{name}_Med", make_cylinder(0.24, 0.24, 0.09, 20, 0.025), m_gold), translation=(0.0, 0.36, 0.53), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
    ep = gb.add_mesh(f"{name}_Ep", make_beveled_box(0.54, 0.16, 0.86, 0.05, 2), m_gold)
    gb.add_node(f"{name}_EpL", parent=ut, mesh_idx=ep, translation=(-0.92, 1.06, 0.0))
    gb.add_node(f"{name}_EpR", parent=ut, mesh_idx=ep, translation=(0.92, 1.06, 0.0))
    gb.add_node(f"{name}_Buckle", parent=lt, mesh_idx=gb.add_mesh(f"{name}_Bkl", make_beveled_box(0.36, 0.24, 0.12, 0.03, 2), m_gold), translation=(0.0, 0.18, 0.52))

    # Secondary Physics CapePivot (billows back under aerodynamic drag when Briggs sprints!)
    cape_piv = gb.add_node(f"{name}_CapePivot", parent=ut, translation=(0.0, 1.02, -0.54))
    cape_geo = gb.add_mesh(f"{name}_CapeGeo", make_cape_sheet(1.96, 2.34, 2.65, depth_curve=0.30, thickness=0.10), m_cape)
    gb.add_node(f"{name}_CapeMesh", parent=cape_piv, mesh_idx=cape_geo, translation=(0.0, 0.0, 0.0))

    hair = gb.add_node(f"{name}_Hair", parent=head)
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=gb.add_mesh(f"{name}_Cap", make_molded_scalp_dome(rx=0.83, ry=0.67, rz=0.82, face_clamp_z=0.14, face_clamp_y=0.28, temple_wrap=0.46), m_hair_main), translation=(0.0, 0.91, -0.07))
    for lname, pts, mat, tw in [
        ("Bang_L3", [(-0.42, 1.40, 0.16, 1.50), (-0.65, 1.18, 0.50, 1.38), (-0.72, 0.86, 0.65, 0.92), (-0.66, 0.58, 0.67, 0.14)], m_hair_sh, 0.20),
        ("Bang_L2", [(-0.26, 1.45, 0.16, 1.58), (-0.44, 1.26, 0.58, 1.46), (-0.48, 0.98, 0.74, 0.95), (-0.36, 0.80, 0.74, 0.12)], m_hair_main, 0.12),
        ("Bang_Crest", [(0.08, 1.46, 0.16, 1.65), (0.14, 1.54, 0.54, 1.48), (0.28, 1.42, 0.75, 0.98), (0.44, 1.18, 0.74, 0.16)], m_hair_hi, -0.10),
        ("Bang_R2", [(0.26, 1.44, 0.16, 1.55), (0.46, 1.24, 0.58, 1.42), (0.52, 0.96, 0.73, 0.90), (0.44, 0.78, 0.72, 0.12)], m_hair_main, -0.14),
        ("Bang_R3", [(0.44, 1.39, 0.16, 1.50), (0.66, 1.16, 0.50, 1.38), (0.72, 0.84, 0.64, 0.90), (0.66, 0.56, 0.66, 0.14)], m_hair_sh, -0.20),
    ]:
        add_lock(gb, f"{name}_{lname}", _head_y_shift(pts), mat, hair, twist_rad=tw, width_scale=1.14)
    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz_mid = u * 0.68, -0.72 + abs(u) * 0.14
        pts = [(bx * 0.56, 1.36 - abs(u) * 0.08, -0.22, 1.92), (bx * 0.92, 0.96, bz_mid - 0.08, 1.82), (bx * 0.98, 0.48, bz_mid - 0.12, 1.22), (bx * 0.90, 0.10, bz_mid - 0.04, 0.16)]
        add_lock(gb, f"{name}_Back_{i}", _head_y_shift(pts), m_hair_main if i % 2 == 0 else m_hair_sh, hair, width_scale=1.18)

    out = os.path.join(OUT_DIR, "briggs_v9.glb")
    gb.save_glb(out)
    return out


# =============================================================================
# 3. MADAM PEARL v9 (19 Pivots + Elegant Hat + Teal-Rose Ensemble)
# =============================================================================
def export_pearl_v9():
    name = "Pearl_v9"
    gb = GLBBuilder(name)

    m_coat  = gb.add_material(f"{name}_Coat", (36, 134, 138), roughness=0.52)
    m_skirt = gb.add_material(f"{name}_Skirt", (24, 92, 98), roughness=0.56)
    m_rose  = gb.add_material(f"{name}_Rose", (222, 86, 140), roughness=0.45)
    m_pearl = gb.add_material(f"{name}_Pearl", (248, 246, 252), roughness=0.22, metallic=0.25)
    m_shoe  = gb.add_material(f"{name}_Shoe", (36, 26, 44), roughness=0.38)
    m_sole  = gb.add_material(f"{name}_Sole", (22, 18, 28), roughness=0.65)
    m_hair  = gb.add_material(f"{name}_Hair", (58, 36, 62), roughness=0.42)
    m_hat   = gb.add_material(f"{name}_Hat", (44, 30, 56), roughness=0.54)

    rig = build_base_v9_humanoid(
        gb, name, (245, 212, 188), os.path.join(TEX_PART3, "stepmom_cruel_smirk.png"),
        torso_mat=m_coat, lower_torso_mat=m_skirt, sleeve_mat=m_coat,
        pants_mat=m_skirt, shoe_mat=m_shoe, sole_mat=m_sole, tall=0.98, shoulder_w=0.94,
    )
    ut, head = rig["upper_torso"], rig["head"]

    # Pearl necklace collar
    gb.add_node(f"{name}_Necklace", parent=ut, mesh_idx=gb.add_mesh(f"{name}_Nkl", make_torus(0.56, 0.085, 22, 10), m_pearl), translation=(0.0, 1.02, 0.04))

    # Molded ScalpCap + Chic Bob + Velvet Sun Hat
    hair = gb.add_node(f"{name}_Hair", parent=head)
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=gb.add_mesh(f"{name}_Cap", make_molded_scalp_dome(rx=0.83, ry=0.66, rz=0.81, face_clamp_z=0.14, face_clamp_y=0.28, temple_wrap=0.46), m_hair), translation=(0.0, 0.91, -0.07))
    for lname, pts, tw in [
        ("Bang_L", [(-0.18, 1.42, 0.22, 1.48), (-0.50, 1.14, 0.68, 1.32), (-0.70, 0.80, 0.62, 0.92), (-0.72, 0.42, 0.48, 0.18)], 0.16),
        ("Bang_R", [(0.18, 1.42, 0.22, 1.48), (0.50, 1.14, 0.68, 1.32), (0.70, 0.80, 0.62, 0.92), (0.72, 0.42, 0.48, 0.18)], -0.16),
    ]:
        add_lock(gb, f"{name}_{lname}", _head_y_shift(pts), m_hair, hair, twist_rad=tw, width_scale=1.20)
    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz_mid = u * 0.68, -0.72 + abs(u) * 0.14
        pts = [(bx * 0.56, 1.34 - abs(u) * 0.08, -0.22, 1.92), (bx * 0.92, 0.94, bz_mid - 0.08, 1.82), (bx * 0.96, 0.44, bz_mid - 0.10, 1.30), (bx * 0.88, 0.04, bz_mid - 0.04, 0.18)]
        add_lock(gb, f"{name}_Back_{i}", _head_y_shift(pts), m_hair, hair, width_scale=1.20)

    # Embedded Stylish Velvet Hat w/ Rose Accent
    hat = gb.add_node(f"{name}_Hat", parent=head, translation=(0.0, 1.30, -0.04))
    gb.add_node(f"{name}_HatBrim", parent=hat, mesh_idx=gb.add_mesh(f"{name}_Brim", make_cylinder(1.22, 1.18, 0.10, 24, 0.03), m_hat), translation=(0.0, 0.0, 0.0))
    gb.add_node(f"{name}_HatCrown", parent=hat, mesh_idx=gb.add_mesh(f"{name}_Crn", make_cylinder(0.76, 0.68, 0.48, 22, 0.06), m_hat), translation=(0.0, 0.24, 0.0))
    gb.add_node(f"{name}_HatBand", parent=hat, mesh_idx=gb.add_mesh(f"{name}_Bnd", make_cylinder(0.78, 0.78, 0.12, 22, 0.02), m_rose), translation=(0.0, 0.10, 0.0))

    out = os.path.join(OUT_DIR, "pearl_v9.glb")
    gb.save_glb(out)
    return out


# =============================================================================
# 4. BAKER TOM v9 (19 Pivots + Baker Apron + Chef Cap!)
# =============================================================================
def export_tom_v9():
    name = "Tom_v9"
    gb = GLBBuilder(name)

    m_shirt = gb.add_material(f"{name}_Shirt", (236, 226, 206), roughness=0.68)
    m_apron = gb.add_material(f"{name}_Apron", (184, 62, 54), roughness=0.64)
    m_pants = gb.add_material(f"{name}_Pants", (64, 54, 48), roughness=0.74)
    m_boot  = gb.add_material(f"{name}_Boot", (56, 38, 28), roughness=0.54)
    m_sole  = gb.add_material(f"{name}_Sole", (30, 22, 18), roughness=0.76)
    m_hair_m = gb.add_material(f"{name}_HairMain", (78, 62, 52), roughness=0.54)
    m_hair_s = gb.add_material(f"{name}_HairSilv", (166, 160, 156), roughness=0.48)
    m_white = gb.add_material(f"{name}_WhiteHat", (248, 248, 252), roughness=0.60)

    rig = build_base_v9_humanoid(
        gb, name, (238, 194, 158), os.path.join(TEX_PART3, "tom_proud.png"),
        torso_mat=m_shirt, lower_torso_mat=m_apron, sleeve_mat=m_shirt,
        pants_mat=m_pants, shoe_mat=m_boot, sole_mat=m_sole, tall=1.02, shoulder_w=1.02,
    )
    ut, head = rig["upper_torso"], rig["head"]
    gb.add_node(f"{name}_ApronBib", parent=ut, mesh_idx=gb.add_mesh(f"{name}_Bib", make_beveled_box(1.36, 0.88, 0.12, 0.04, 2), m_apron), translation=(0.0, 0.42, 0.50))

    hair = gb.add_node(f"{name}_Hair", parent=head)
    gb.add_node(f"{name}_ScalpCap", parent=hair, mesh_idx=gb.add_mesh(f"{name}_Cap", make_molded_scalp_dome(rx=0.84, ry=0.67, rz=0.82, face_clamp_z=0.14, face_clamp_y=0.28, temple_wrap=0.46), m_hair_m), translation=(0.0, 0.91, -0.07))
    for lname, pts, mat, tw in [
        ("Bang_L", [(-0.24, 1.44, 0.16, 1.56), (-0.42, 1.24, 0.58, 1.44), (-0.46, 0.98, 0.73, 0.92), (-0.36, 0.80, 0.73, 0.14)], m_hair_m, 0.10),
        ("Bang_R", [(0.24, 1.44, 0.16, 1.56), (0.42, 1.24, 0.58, 1.44), (0.46, 0.98, 0.73, 0.92), (0.36, 0.80, 0.73, 0.14)], m_hair_s, -0.10),
    ]:
        add_lock(gb, f"{name}_{lname}", _head_y_shift(pts), mat, hair, twist_rad=tw, width_scale=1.18)
    for i in range(9):
        u = (i / 8.0) * 2.0 - 1.0
        bx, bz_mid = u * 0.68, -0.74 + abs(u) * 0.14
        pts = [(bx * 0.56, 1.36 - abs(u) * 0.08, -0.22, 1.95), (bx * 0.94, 0.94, bz_mid - 0.08, 1.88), (bx * 1.02, 0.42, bz_mid - 0.12, 1.38), (bx * 0.94, 0.02, bz_mid - 0.06, 0.20)]
        add_lock(gb, f"{name}_Back_{i}", _head_y_shift(pts), m_hair_s if i in (2, 6) else m_hair_m, hair, width_scale=1.20)
    gb.add_node(f"{name}_BakerHat", parent=head, mesh_idx=gb.add_mesh(f"{name}_BH", make_cylinder(0.66, 0.74, 0.46, 20, 0.06), m_white), translation=(0.0, 1.46, -0.04))

    out = os.path.join(OUT_DIR, "tom_v9.glb")
    gb.save_glb(out)
    return out


# =============================================================================
# 5. CORRIDOR SMILER v9 (21-PIVOT DOUBLE-JOINTED UNHINGING-JAW HORROR ENTITY!)
# =============================================================================
def export_corridor_smiler_v9():
    name = "CorridorSmiler_v9"
    gb = GLBBuilder(name)

    m_void  = gb.add_material(f"{name}_Void",  (6, 6, 10), roughness=0.96)
    m_void2 = gb.add_material(f"{name}_Void2", (15, 16, 24), roughness=0.88, metallic=0.08)
    m_claw  = gb.add_material(f"{name}_Claw",  (28, 30, 40), roughness=0.45, metallic=0.22)
    m_head  = gb.add_material(f"{name}_Head",  (5, 5, 9), roughness=0.96)
    m_teeth = gb.add_material(f"{name}_Teeth", (250, 252, 255), roughness=0.18, emissive255=(235, 244, 255), emissive_scale=0.95)
    m_throat = gb.add_material(f"{name}_Throat", (2, 2, 4), roughness=1.0)

    root = gb.add_node(name)

    # Tall gaunt double-jointed legs (Pelvis at Y = 2.12 -> Knee -1.04 -> Ankle -1.00 -> Sole -0.08 => exact 0.0000!)
    pelvis = gb.add_node(f"{name}_Pelvis", parent=root, translation=(0.0, 2.12, 0.0))
    gb.add_node(f"{name}_PelvisGeo", parent=pelvis, mesh_idx=gb.add_mesh(f"{name}_PG", make_beveled_box(0.56, 0.24, 0.28, 0.06, 2), m_void))

    j_sph = gb.add_mesh(f"{name}_JointSph", make_soft_sphere(0.11, 2), m_void2)
    th_m  = gb.add_mesh(f"{name}_ThighM", make_cylinder(0.09, 0.12, 1.04, 12, 0.02), m_void)
    sh_m  = gb.add_mesh(f"{name}_ShinM",  make_cylinder(0.07, 0.09, 1.00, 12, 0.02), m_void)
    ft_m  = gb.add_mesh(f"{name}_FootM",  make_beveled_box(0.18, 0.08, 0.42, 0.02, 2), m_void)

    for side, sx in (("L", -0.24), ("R", 0.24)):
        hip = gb.add_node(f"{name}_Hip_{side}", parent=pelvis, translation=(sx, 0.0, 0.0))
        gb.add_node(f"{name}_HipCap_{side}", parent=hip, mesh_idx=j_sph)
        gb.add_node(f"{name}_Thigh_{side}", parent=hip, mesh_idx=th_m, translation=(0.0, -0.52, 0.0))

        kn = gb.add_node(f"{name}_Knee_{side}", parent=hip, translation=(0.0, -1.04, 0.0))
        gb.add_node(f"{name}_KnCap_{side}", parent=kn, mesh_idx=j_sph)
        gb.add_node(f"{name}_Shin_{side}", parent=kn, mesh_idx=sh_m, translation=(0.0, -0.50, 0.0))

        ank = gb.add_node(f"{name}_Ankle_{side}", parent=kn, translation=(0.0, -1.00, 0.0))
        gb.add_node(f"{name}_Sole_{side}", parent=ank, mesh_idx=ft_m, translation=(0.0, -0.04, 0.12))

    # Elongated articulated spine (LowerSpine -> UpperSpine)
    l_spine = gb.add_node(f"{name}_LowerSpine", parent=pelvis, translation=(0.0, 0.06, 0.0))
    gb.add_node(f"{name}_Waist", parent=l_spine, mesh_idx=gb.add_mesh(f"{name}_W", make_cylinder(0.14, 0.20, 0.78, 12, 0.02), m_void), translation=(0.0, 0.39, 0.0))

    u_spine = gb.add_node(f"{name}_UpperSpine", parent=l_spine, translation=(0.0, 0.76, 0.0))
    gb.add_node(f"{name}_Ribcage", parent=u_spine, mesh_idx=gb.add_mesh(f"{name}_RC", make_beveled_box(0.64, 1.04, 0.34, 0.06, 2), m_void), translation=(0.0, 0.52, 0.02))
    rib_m = gb.add_mesh(f"{name}_RibM", make_beveled_box(0.60, 0.055, 0.38, 0.015, 2), m_void2)
    for ry in (0.24, 0.48, 0.72):
        gb.add_node(f"{name}_Rib_{ry}", parent=u_spine, mesh_idx=rib_m, translation=(0.0, ry, 0.02))
    gb.add_node(f"{name}_Shoulders", parent=u_spine, mesh_idx=gb.add_mesh(f"{name}_ShBar", make_beveled_box(1.22, 0.20, 0.36, 0.05, 2), m_void), translation=(0.0, 1.06, 0.02))

    # 6 Independently Pivoted Spring Shadow Tendrils!
    t_base = gb.add_node(f"{name}_Tendrils", parent=u_spine, translation=(0.0, 0.85, -0.18))
    for idx, (tx, ty, rz, rx, ln) in enumerate([
        (-0.46, 0.20,  0.55, -0.22, 1.50),
        ( 0.46, 0.20, -0.55, -0.22, 1.50),
        (-0.32, 0.38,  0.28, -0.35, 1.85),
        ( 0.32, 0.38, -0.28, -0.35, 1.85),
        (-0.62, -0.05, 0.86, -0.15, 1.25),
        ( 0.62, -0.05,-0.86, -0.15, 1.25),
    ]):
        tp = gb.add_node(f"{name}_Tendril_{idx}", parent=t_base, translation=(tx, ty, -0.06), rotation_euler=(rx, 0.0, rz))
        gb.add_node(f"{name}_TendrilMesh_{idx}", parent=tp, mesh_idx=gb.add_mesh(f"{name}_TM_{idx}", make_cylinder(0.068, 0.012, ln, 8, 0.01), m_void2), translation=(0.0, ln * 0.5, 0.0))

    # Impossibly long double-jointed gaunt arms + 3 elongated curved razor claws!
    ua_m = gb.add_mesh(f"{name}_UAM", make_cylinder(0.08, 0.105, 1.18, 10, 0.02), m_void)
    fa_m = gb.add_mesh(f"{name}_FAM", make_cylinder(0.065, 0.082, 1.24, 10, 0.02), m_void)
    pm_m = gb.add_mesh(f"{name}_PM",  make_beveled_box(0.16, 0.24, 0.10, 0.02, 2), m_void)
    cl_m = gb.add_mesh(f"{name}_CLM", make_cylinder(0.024, 0.005, 0.48, 6, 0.005), m_claw)

    for side, sx in (("L", -0.62), ("R", 0.62)):
        sh = gb.add_node(f"{name}_Shoulder_{side}", parent=u_spine, translation=(sx, 1.02, 0.02))
        gb.add_node(f"{name}_ShSph_{side}", parent=sh, mesh_idx=j_sph)
        gb.add_node(f"{name}_UpperArm_{side}", parent=sh, mesh_idx=ua_m, translation=(0.0, -0.59, 0.0))

        el = gb.add_node(f"{name}_Elbow_{side}", parent=sh, translation=(0.0, -1.18, 0.0))
        gb.add_node(f"{name}_ElSph_{side}", parent=el, mesh_idx=j_sph)
        gb.add_node(f"{name}_Forearm_{side}", parent=el, mesh_idx=fa_m, translation=(0.0, -0.62, 0.0))

        wr = gb.add_node(f"{name}_Wrist_{side}", parent=el, translation=(0.0, -1.24, 0.0))
        gb.add_node(f"{name}_Palm_{side}", parent=wr, mesh_idx=pm_m, translation=(0.0, -0.12, 0.04))
        for fi, fx in enumerate((-0.075, 0.0, 0.075)):
            gb.add_node(f"{name}_Claw_{side}_{fi}", parent=wr, mesh_idx=cl_m, translation=(fx, -0.38, 0.12), rotation_euler=(-0.38, 0.0, fx * 1.5))

    # Elongated Neck -> Head + PHYSICALLY HINGED UNHINGING LOWER JAW WITH 3D GLOWING TEETH!
    neck = gb.add_node(f"{name}_Neck", parent=u_spine, translation=(0.0, 1.16, 0.04))
    gb.add_node(f"{name}_NeckMesh", parent=neck, mesh_idx=gb.add_mesh(f"{name}_NM", make_cylinder(0.10, 0.12, 0.34, 10, 0.02), m_void), translation=(0.0, 0.14, 0.0))

    head = gb.add_node(f"{name}_Head", parent=neck, translation=(0.0, 0.28, 0.02))
    # Main front-UV head box (live emissive glowing pinpoint eyes + giant grin texture!)
    h_md = make_beveled_box(1.08, 1.04, 0.90, bevel=0.14, segs=3, front_face_uv=True)
    gb.add_node(f"{name}_MonsterHeadMesh", parent=head, mesh_idx=gb.add_mesh(f"{name}_HeadMesh", h_md, m_head), translation=(0.0, 0.62, 0.02))

    # Pitch-black inner throat cavity revealed when LowerJaw unhinges 68° during jumpscares!
    gb.add_node(f"{name}_ThroatVoid", parent=head, mesh_idx=gb.add_mesh(f"{name}_TV", make_beveled_box(0.84, 0.50, 0.66, 0.06, 2), m_throat), translation=(0.0, 0.24, 0.00))

    # Crisp pointed conical 3D fangs (upper pointing DOWN, lower pointing UP inside hinged LowerJaw!)
    upper_fang_m = gb.add_mesh(f"{name}_UpperFangM", make_cylinder(0.004, 0.036, 0.15, 8, 0.003), m_teeth)
    lower_fang_m = gb.add_mesh(f"{name}_LowerFangM", make_cylinder(0.036, 0.004, 0.15, 8, 0.003), m_teeth)
    for ti in range(7):
        u = (ti / 6.0) * 2.0 - 1.0
        gb.add_node(f"{name}_UpperTooth_{ti}", parent=head, mesh_idx=upper_fang_m, translation=(u * 0.36, 0.13, 0.43 - abs(u) * 0.08))

    # Physically Hinged LowerJaw Pivot (rotates +X from 0.0 rad closed -> +1.15 rad wide unhinged scream!)
    jaw = gb.add_node(f"{name}_LowerJaw", parent=head, translation=(0.0, 0.16, -0.16))
    gb.add_node(f"{name}_JawBlock", parent=jaw, mesh_idx=gb.add_mesh(f"{name}_JB", make_beveled_box(0.92, 0.24, 0.80, 0.08, 2), m_void), translation=(0.0, -0.10, 0.22))
    for ti in range(7):
        u = (ti / 6.0) * 2.0 - 1.0
        gb.add_node(f"{name}_LowerTooth_{ti}", parent=jaw, mesh_idx=lower_fang_m, translation=(u * 0.34, 0.04, 0.56 - abs(u) * 0.08))

    out = os.path.join(OUT_DIR, "corridor_smiler_v9.glb")
    gb.save_glb(out)
    return out


# =============================================================================
# 6. STRICT GLB v9 AUDIT (19/21 PIVOTS, ZERO NaNs, EXACT soleMinY == 0.0000!)
# =============================================================================
def validate_v9_glb(path, is_monster=False):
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
    names = {n["name"] for n in nodes}
    root_name = nodes[gltf["scenes"][0]["nodes"][0]]["name"]

    if is_monster:
        req = ("Pelvis", "LowerSpine", "UpperSpine", "Neck", "Head", "MonsterHeadMesh", "LowerJaw",
               "Shoulder_L", "Elbow_L", "Wrist_L", "Shoulder_R", "Elbow_R", "Wrist_R",
               "Hip_L", "Knee_L", "Ankle_L", "Hip_R", "Knee_R", "Ankle_R", "Tendril_0", "Tendril_5")
    else:
        req = ("Pelvis", "LowerTorso", "UpperTorso", "Neck", "Head", "HeadMesh", "Hair", "ScalpCap",
               "Shoulder_L", "Elbow_L", "Wrist_L", "HandSocket_L",
               "Shoulder_R", "Elbow_R", "Wrist_R", "HandSocket_R",
               "Hip_L", "Knee_L", "Ankle_L", "Hip_R", "Knee_R", "Ankle_R")

    for r in req:
        assert f"{root_name}_{r}" in names, f"Missing required v9 pivot {root_name}_{r} in {path}!"

    # Compute exact world minY down Pelvis -> Hip_L -> Knee_L -> Ankle_L -> Sole_L!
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
    assert abs(sole_min_y) < 0.005, f"Sole not grounded at 0.0000 in {path}: got {sole_min_y:+.4f}"

    total_tris = sum(accs[m["primitives"][0]["indices"]]["count"] // 3 for m in meshes)
    print(f"  [PASS] {os.path.basename(path):24s} | pivots={len(req):2d} | nodes={len(nodes):2d} | soleMinY={sole_min_y:+.4f} | tris={total_tris:,}")


def main():
    paths = [
        (export_gary_v9(), False),
        (export_briggs_v9(), False),
        (export_pearl_v9(), False),
        (export_tom_v9(), False),
        (export_corridor_smiler_v9(), True),
    ]
    print("\n=== RUNNING STRICT GLB v9 19/21-PIVOT & GROUND-ZERO AUDIT ===")
    for p, is_m in paths:
        validate_v9_glb(p, is_monster=is_m)
    print("[OK] All 5 v9 soft-joint articulated GLBs built and verified!")


if __name__ == "__main__":
    main()
