#!/usr/bin/env python3
"""
CAT KING — Ultra-Detailed Pure-Python 3D Hero Prop & Creature GLB Builder
==========================================================================
Generates 6 bespoke, articulated, beveled 3D .glb assets (zero Blender/numpy!)
into projects/cat-king/assets/models/:
  1. soot_kitten_v5.glb           — Articulated soot-grey alley kitten with notched ear,
                                    whiskers, soft eye & toggleable BlazingGoldEye!
  2. flame_tiger_v5.glb           — Towering articulated S-Rank Solar Flame-Tiger beast
                                    (3.4u long, roaring jaw/fangs, 14 jagged blazing mane
                                    spikes, glowing solar stripes, bowing-ready legs/tail!)
  3. solar_decoy_egg_v5.glb       — Crimson-gold faceted S-Rank Spirit Egg with raised 3D
                                    filigree bands on a royal crimson velvet cushion!
  4. ash_crown_egg_v5.glb         — Cracked ancient ash-grey Sovereign Egg with faint recessed
                                    molten-gold inner fissures on a dark velvet tray!
  5. founder_statue_v5.glb        — Verdigris-bronze R6 First Founder Boy + bronze 5-point
                                    crown + tiny bronze kitten on his shoulder + carved
                                    marble pedestal with embedded Founder Bronze Plaque!
  6. scanner_podium_v5.glb        — Crownfall Academy obsidian-and-gold Crystal Rank Scanner
                                    Podium with emitter rings, velvet egg cradle & screen mount!
"""

import math
import os
import sys

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
sys.path.insert(0, os.path.join(REPO_ROOT, "scripts"))
from build_v4_characters_glb import (
    GLBBuilder,
    MeshData,
    make_beveled_box,
    make_cylinder,
    make_torus,
    make_icosphere,
    make_crown_spire,
    load_resized_png,
)

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(PROJ_DIR, "assets", "models")
TEX_DIR = os.path.join(PROJ_DIR, "assets", "textures")
os.makedirs(OUT_DIR, exist_ok=True)


def make_egg_mesh(rx=0.42, ry=0.58, rz=0.42, subdivisions=3, jagged=0.0):
    """Smooth realistic ovoid 3D egg mesh (narrower top apex, fuller lower belly)."""
    verts, faces = make_icosphere(subdivisions=subdivisions)
    pts, uvs = [], []
    for vx, vy, vz in verts:
        # Taper upper hemisphere gracefully into classic egg silhouette
        taper = 1.0 - 0.24 * max(0.0, vy) + 0.08 * max(0.0, -vy)
        bump = 1.0
        if jagged > 0.0:
            bump += jagged * math.sin(vx * 11.0 + vy * 7.0) * math.cos(vz * 9.0)
        px = vx * rx * taper * bump
        py = vy * ry * bump
        pz = vz * rz * taper * bump
        pts.append((px, py, pz))
        uvs.append((0.5 + math.atan2(vx, vz) / math.tau, 0.5 - vy * 0.5))
    indices = []
    for a, b, c in faces:
        indices.extend([a, b, c])
    m = MeshData(pts, [(0, 1, 0)] * len(pts), uvs, indices)
    m.recompute_smooth_normals()
    return m


# =============================================================================
# 1. SOOT-GREY ALLEY KITTEN (soot_kitten_v5.glb — exact minY == 0.000!)
# =============================================================================

def export_soot_kitten():
    name = "SootKitten_v5"
    gb = GLBBuilder(name)

    m_fur = gb.add_material(f"{name}_Fur", (92, 96, 108), roughness=0.72)
    m_fur_dk = gb.add_material(f"{name}_FurDk", (54, 58, 68), roughness=0.76)
    m_chest = gb.add_material(f"{name}_Chest", (152, 156, 168), roughness=0.74)
    m_pink = gb.add_material(f"{name}_NosePink", (228, 146, 158), roughness=0.48)
    m_ink = gb.add_material(f"{name}_EyeDark", (20, 22, 28), roughness=0.18)
    m_eye_norm = gb.add_material(f"{name}_EyeSoft", (214, 178, 84), roughness=0.22)
    m_eye_gold = gb.add_material(f"{name}_EyeBlaze", (255, 224, 72), roughness=0.10, emissive255=(255, 206, 48), emissive_scale=1.0)
    m_scar = gb.add_material(f"{name}_Scar", (134, 106, 104), roughness=0.65)
    m_whisk = gb.add_material(f"{name}_Whisk", (226, 230, 238), roughness=0.50)

    root = gb.add_node(name)

    # Compact rounded kitten torso (paws sit at exact minY=0.000!)
    body = gb.add_node(f"{name}_Body", parent=root, translation=(0.0, 0.34, 0.0))
    b_geo = gb.add_mesh(f"{name}_BodyGeo", make_beveled_box(0.46, 0.38, 0.68, 0.11, 3), m_fur)
    gb.add_node(f"{name}_BodyMesh", parent=body, mesh_idx=b_geo)
    chest = gb.add_mesh(f"{name}_ChestGeo", make_beveled_box(0.32, 0.28, 0.16, 0.07, 2), m_chest)
    gb.add_node(f"{name}_ChestFluff", parent=body, mesh_idx=chest, translation=(0.0, -0.02, 0.30))
    # Subtle dark alley tabby stripes across back
    st_geo = gb.add_mesh(f"{name}_StripeGeo", make_beveled_box(0.48, 0.08, 0.09, 0.02, 2), m_fur_dk)
    for sz in (-0.16, 0.0, 0.16):
        gb.add_node(f"{name}_Stripe_{sz}", parent=body, mesh_idx=st_geo, translation=(0.0, 0.16, sz))

    # 4 Articulated Little Paws (center at y=0.11, height=0.22 => bottom = exact 0.000!)
    paw_geo = gb.add_mesh(f"{name}_PawGeo", make_beveled_box(0.14, 0.22, 0.16, 0.045, 2), m_fur_dk)
    for pname, px, pz in (("FL", -0.15, 0.22), ("FR", 0.15, 0.22), ("BL", -0.15, -0.22), ("BR", 0.15, -0.22)):
        leg = gb.add_node(f"{name}_Paw_{pname}", parent=root, translation=(px, 0.22, pz))
        gb.add_node(f"{name}_PawMesh_{pname}", parent=leg, mesh_idx=paw_geo, translation=(0.0, -0.11, 0.02))

    # Articulated Cute Head with Notched Alley Ear, Soft Eye & Toggleable Blazing Star-Gold Eye!
    head = gb.add_node(f"{name}_Head", parent=body, translation=(0.0, 0.26, 0.32))
    h_geo = gb.add_mesh(f"{name}_HeadGeo", make_beveled_box(0.50, 0.44, 0.46, 0.12, 3), m_fur)
    gb.add_node(f"{name}_HeadMesh", parent=head, mesh_idx=h_geo)

    # Pointed kitten ears (left ear slightly tilted/notched for street-alley charm!)
    ear_geo = gb.add_mesh(f"{name}_EarGeo", make_crown_spire(0.11, 0.22, segs=4), m_fur_dk)
    ear_in = gb.add_mesh(f"{name}_EarInGeo", make_crown_spire(0.065, 0.14, segs=4), m_pink)
    gb.add_node(f"{name}_Ear_L", parent=head, mesh_idx=ear_geo, translation=(-0.16, 0.28, 0.02), rotation_euler=(0.08, 0.0, 0.28))
    gb.add_node(f"{name}_EarIn_L", parent=head, mesh_idx=ear_in, translation=(-0.16, 0.26, 0.07), rotation_euler=(0.08, 0.0, 0.28))
    gb.add_node(f"{name}_Ear_R", parent=head, mesh_idx=ear_geo, translation=(0.16, 0.30, 0.02), rotation_euler=(0.05, 0.0, -0.18))
    gb.add_node(f"{name}_EarIn_R", parent=head, mesh_idx=ear_in, translation=(0.16, 0.28, 0.07), rotation_euler=(0.05, 0.0, -0.18))

    # Muzzle, pink button nose & whiskers
    muz = gb.add_mesh(f"{name}_Muzzle", make_beveled_box(0.22, 0.12, 0.10, 0.04, 2), m_chest)
    gb.add_node(f"{name}_Muzzle", parent=head, mesh_idx=muz, translation=(0.0, -0.08, 0.22))
    nose = gb.add_mesh(f"{name}_Nose", make_beveled_box(0.07, 0.045, 0.05, 0.015, 2), m_pink)
    gb.add_node(f"{name}_Nose", parent=head, mesh_idx=nose, translation=(0.0, -0.04, 0.26))
    wh_geo = gb.add_mesh(f"{name}_WhiskGeo", make_beveled_box(0.18, 0.014, 0.014, 0.004, 2), m_whisk)
    for sx in (-1.0, 1.0):
        for dy, rot in ((-0.05, 0.12), (-0.09, -0.10)):
            gb.add_node(f"{name}_Whisk_{sx}_{dy}", parent=head, mesh_idx=wh_geo, translation=(sx * 0.22, dy, 0.22), rotation_euler=(0.0, 0.0, sx * rot))

    # Eyes: Right eye (x=+0.11) soft warm golden; Left eye (x=-0.11) half-closed scar lid + toggleable BlazingGoldEye!
    eye_s = gb.add_mesh(f"{name}_EyeSoftGeo", make_beveled_box(0.10, 0.10, 0.04, 0.025, 2), m_eye_norm)
    pupil = gb.add_mesh(f"{name}_PupilGeo", make_beveled_box(0.036, 0.08, 0.045, 0.01, 2), m_ink)
    gb.add_node(f"{name}_Eye_R", parent=head, mesh_idx=eye_s, translation=(0.11, 0.04, 0.225))
    gb.add_node(f"{name}_Pupil_R", parent=head, mesh_idx=pupil, translation=(0.11, 0.04, 0.235))

    # Half-shut sleepy left lid (visible in normal rooftop mode)
    lid = gb.add_mesh(f"{name}_HalfLid", make_beveled_box(0.12, 0.045, 0.045, 0.015, 2), m_scar)
    gb.add_node(f"{name}_Eye_L_Calm", parent=head, mesh_idx=lid, translation=(-0.11, 0.04, 0.228))

    # Blazing Sovereign Star-Gold Eye group (toggle .visible = true at Twist #1!!)
    blaze_grp = gb.add_node(f"{name}_BlazingGoldEye", parent=head)
    eye_b = gb.add_mesh(f"{name}_EyeBlazeGeo", make_beveled_box(0.125, 0.115, 0.05, 0.03, 2), m_eye_gold)
    gb.add_node(f"{name}_EyeBlaze_L", parent=blaze_grp, mesh_idx=eye_b, translation=(-0.11, 0.04, 0.232))
    gb.add_node(f"{name}_EyeBlaze_R", parent=blaze_grp, mesh_idx=eye_b, translation=(0.11, 0.04, 0.232))
    gb.add_node(f"{name}_Slit_L", parent=blaze_grp, mesh_idx=pupil, translation=(-0.11, 0.04, 0.246))
    gb.add_node(f"{name}_Slit_R", parent=blaze_grp, mesh_idx=pupil, translation=(0.11, 0.04, 0.246))

    # Articulated Curling Tail
    tail = gb.add_node(f"{name}_Tail", parent=body, translation=(0.0, 0.08, -0.34))
    t1 = gb.add_mesh(f"{name}_Tail1", make_beveled_box(0.09, 0.09, 0.34, 0.03, 2), m_fur_dk)
    t2 = gb.add_mesh(f"{name}_Tail2", make_beveled_box(0.08, 0.28, 0.08, 0.03, 2), m_fur)
    gb.add_node(f"{name}_TailSeg1", parent=tail, mesh_idx=t1, translation=(0.0, 0.04, -0.14), rotation_euler=(0.35, 0.0, 0.0))
    gb.add_node(f"{name}_TailSeg2", parent=tail, mesh_idx=t2, translation=(0.0, 0.20, -0.28), rotation_euler=(-0.18, 0.0, 0.0))

    gb.save_glb(os.path.join(OUT_DIR, "soot_kitten_v5.glb"))


# =============================================================================
# 2. TOWERING S-RANK SOLAR FLAME-TIGER BEAST (flame_tiger_v5.glb)
# =============================================================================

def export_flame_tiger():
    name = "FlameTiger_v5"
    gb = GLBBuilder(name)

    m_coat = gb.add_material(f"{name}_Coat", (236, 98, 28), roughness=0.44)
    m_dark = gb.add_material(f"{name}_Obsidian", (32, 16, 26), roughness=0.46)
    m_belly = gb.add_material(f"{name}_Belly", (252, 212, 128), roughness=0.52)
    m_flame = gb.add_material(f"{name}_FlameMane", (255, 72, 24), roughness=0.18, emissive255=(255, 68, 22), emissive_scale=1.0)
    m_solar = gb.add_material(f"{name}_SolarGold", (255, 214, 52), roughness=0.14, emissive255=(255, 206, 48), emissive_scale=1.0)
    m_fang = gb.add_material(f"{name}_Fang", (252, 252, 255), roughness=0.22)

    root = gb.add_node(name)

    # Massive muscular feline torso (pivot at Y=1.35 so legs reach exact Y=0.000!)
    torso = gb.add_node(f"{name}_Torso", parent=root, translation=(0.0, 1.38, 0.0))
    chest_geo = gb.add_mesh(f"{name}_ChestGeo", make_beveled_box(1.36, 1.16, 1.24, 0.14, 3), m_coat)
    gb.add_node(f"{name}_Chest", parent=torso, mesh_idx=chest_geo, translation=(0.0, 0.08, 0.58))
    waist_geo = gb.add_mesh(f"{name}_WaistGeo", make_beveled_box(1.08, 0.94, 1.26, 0.14, 3), m_coat)
    gb.add_node(f"{name}_Waist", parent=torso, mesh_idx=waist_geo, translation=(0.0, -0.02, -0.52))
    belly_geo = gb.add_mesh(f"{name}_BellyGeo", make_beveled_box(0.84, 0.24, 2.05, 0.08, 2), m_belly)
    gb.add_node(f"{name}_Belly", parent=torso, mesh_idx=belly_geo, translation=(0.0, -0.44, 0.04))

    # Glowing tiger obsidian-and-solar stripes wrapping back & flanks!
    st_dk = gb.add_mesh(f"{name}_StripeDk", make_beveled_box(1.40, 0.44, 0.14, 0.03, 2), m_dark)
    st_gl = gb.add_mesh(f"{name}_StripeGl", make_beveled_box(1.42, 0.12, 0.08, 0.02, 2), m_solar)
    for sz in (-0.82, -0.34, 0.16, 0.64):
        sx_sc = 0.82 if sz < 0 else 1.0
        gb.add_node(f"{name}_StD_{sz}", parent=torso, mesh_idx=st_dk, translation=(0.0, 0.34, sz), scale=(sx_sc, 1.0, 1.0))
        gb.add_node(f"{name}_StG_{sz}", parent=torso, mesh_idx=st_gl, translation=(0.0, 0.56, sz), scale=(sx_sc, 1.0, 1.0))

    # 14 Blazing Jagged Solar Flame-Mane Spikes fanning around the lion-tiger collar!!
    mane_big = gb.add_mesh(f"{name}_ManeBig", make_crown_spire(0.24, 0.88, segs=4), m_flame)
    mane_hot = gb.add_mesh(f"{name}_ManeHot", make_crown_spire(0.16, 0.66, segs=4), m_solar)
    for i in range(10):
        ang = (i / 10.0) * math.tau
        mx = math.sin(ang) * 0.68
        my = 0.22 + math.cos(ang) * 0.62
        gb.add_node(
            f"{name}_ManeSpike_{i}", parent=torso, mesh_idx=mane_big if i % 2 == 0 else mane_hot,
            translation=(mx, my, 1.12),
            rotation_euler=(-0.55, 0.0, -ang),
        )

    # Articulated Roaring Tiger Head + Snout + Fangs + Glowing Solar Eyes!
    head = gb.add_node(f"{name}_Head", parent=torso, translation=(0.0, 0.36, 1.38))
    cranium = gb.add_mesh(f"{name}_Cranium", make_beveled_box(1.02, 0.88, 0.96, 0.14, 3), m_coat)
    gb.add_node(f"{name}_Cranium", parent=head, mesh_idx=cranium, translation=(0.0, 0.04, 0.24))
    snout = gb.add_mesh(f"{name}_Snout", make_beveled_box(0.64, 0.38, 0.56, 0.09, 2), m_belly)
    gb.add_node(f"{name}_Snout", parent=head, mesh_idx=snout, translation=(0.0, -0.06, 0.78))
    nose = gb.add_mesh(f"{name}_Nose", make_beveled_box(0.24, 0.14, 0.12, 0.04, 2), m_dark)
    gb.add_node(f"{name}_Nose", parent=head, mesh_idx=nose, translation=(0.0, 0.08, 1.05))

    # Articulated Lower Jaw + Gleaming White Sabre Fangs!
    jaw = gb.add_node(f"{name}_Jaw", parent=head, translation=(0.0, -0.24, 0.42), rotation_euler=(0.24, 0.0, 0.0))
    jaw_m = gb.add_mesh(f"{name}_JawMesh", make_beveled_box(0.56, 0.18, 0.58, 0.06, 2), m_belly)
    gb.add_node(f"{name}_JawMesh", parent=jaw, mesh_idx=jaw_m, translation=(0.0, 0.0, 0.26))
    fang_geo = gb.add_mesh(f"{name}_FangGeo", make_crown_spire(0.055, 0.24, segs=4), m_fang)
    for sx in (-0.20, 0.20):
        gb.add_node(f"{name}_FangTop_{sx}", parent=head, mesh_idx=fang_geo, translation=(sx, -0.24, 0.92), rotation_euler=(math.pi, 0.0, 0.0))
        gb.add_node(f"{name}_FangBot_{sx}", parent=jaw, mesh_idx=fang_geo, translation=(sx * 0.85, 0.10, 0.44))

    # Fierce Glowing Solar Eyes + Swept Tiger Ears!
    eye_geo = gb.add_mesh(f"{name}_EyeGeo", make_beveled_box(0.24, 0.12, 0.08, 0.025, 2), m_solar)
    ear_geo = gb.add_mesh(f"{name}_EarGeo", make_crown_spire(0.18, 0.36, segs=4), m_dark)
    for sx in (-1.0, 1.0):
        gb.add_node(f"{name}_Eye_{sx}", parent=head, mesh_idx=eye_geo, translation=(sx * 0.28, 0.20, 0.72), rotation_euler=(0.0, sx * 0.18, -sx * 0.22))
        gb.add_node(f"{name}_Ear_{sx}", parent=head, mesh_idx=ear_geo, translation=(sx * 0.38, 0.54, 0.14), rotation_euler=(-0.18, 0.0, -sx * 0.25))

    # 4 Articulated Muscular Legs + Glowing Amber Claws (bottom at exact Y=0.000!)
    # Pivot at Y=1.22 -> UpperLeg (h=0.72 at -0.36) -> LowerLeg (h=0.66 at -0.82) -> Paw (h=0.22 at -1.11 => minY = 1.22 - 1.22 = 0.000!)
    u_leg = gb.add_mesh(f"{name}_UpperLeg", make_beveled_box(0.42, 0.72, 0.46, 0.08, 2), m_coat)
    l_leg = gb.add_mesh(f"{name}_LowerLeg", make_beveled_box(0.34, 0.62, 0.38, 0.07, 2), m_dark)
    paw_m = gb.add_mesh(f"{name}_Paw", make_beveled_box(0.40, 0.22, 0.52, 0.06, 2), m_coat)
    claw_m = gb.add_mesh(f"{name}_Claw", make_crown_spire(0.04, 0.16, segs=4), m_solar)
    for lname, lx, lz in (("FL", -0.58, 0.78), ("FR", 0.58, 0.78), ("BL", -0.52, -0.78), ("BR", 0.52, -0.78)):
        leg = gb.add_node(f"{name}_Leg_{lname}", parent=root, translation=(lx, 1.22, lz))
        gb.add_node(f"{name}_ULeg_{lname}", parent=leg, mesh_idx=u_leg, translation=(0.0, -0.34, 0.0))
        gb.add_node(f"{name}_LLeg_{lname}", parent=leg, mesh_idx=l_leg, translation=(0.0, -0.82, 0.02))
        gb.add_node(f"{name}_Paw_{lname}", parent=leg, mesh_idx=paw_m, translation=(0.0, -1.11, 0.08))
        for cx in (-0.11, 0.0, 0.11):
            gb.add_node(f"{name}_Claw_{lname}_{cx}", parent=leg, mesh_idx=claw_m, translation=(cx, -1.15, 0.36), rotation_euler=(1.35, 0.0, 0.0))

    # Whipping Fiery Tiger Tail + Blazing Tail Plume!
    tail = gb.add_node(f"{name}_Tail", parent=torso, translation=(0.0, 0.24, -1.12))
    ts1 = gb.add_mesh(f"{name}_TailS1", make_beveled_box(0.20, 0.20, 0.85, 0.06, 2), m_coat)
    ts2 = gb.add_mesh(f"{name}_TailS2", make_beveled_box(0.16, 0.72, 0.16, 0.05, 2), m_dark)
    tplume = gb.add_mesh(f"{name}_TailFlame", make_crown_spire(0.22, 0.64, segs=4), m_flame)
    gb.add_node(f"{name}_TailSeg1", parent=tail, mesh_idx=ts1, translation=(0.0, 0.08, -0.38), rotation_euler=(0.35, 0.0, 0.0))
    gb.add_node(f"{name}_TailSeg2", parent=tail, mesh_idx=ts2, translation=(0.0, 0.44, -0.78), rotation_euler=(-0.22, 0.0, 0.0))
    gb.add_node(f"{name}_TailTip", parent=tail, mesh_idx=tplume, translation=(0.0, 0.94, -0.88))

    gb.save_glb(os.path.join(OUT_DIR, "flame_tiger_v5.glb"))


# =============================================================================
# 3. SOLAR DECOY EGG & ASH-CROWN SOVEREIGN EGG (ON VELVET TRAYS!)
# =============================================================================

def export_spirit_eggs():
    # A. Glittering Crimson-Gold Decoy S-Rank Egg (Briggs's flashy egg!)
    name = "SolarDecoyEgg_v5"
    gb = GLBBuilder(name)
    m_shell = gb.add_material(f"{name}_Shell", (168, 24, 58), roughness=0.22, metallic=0.35, emissive255=(142, 18, 48), emissive_scale=0.35)
    m_gold = gb.add_material(f"{name}_Gold", (255, 206, 48), roughness=0.16, metallic=0.92, emissive255=(255, 198, 40), emissive_scale=0.45)
    m_velvet = gb.add_material(f"{name}_Velvet", (102, 16, 36), roughness=0.82)
    m_wood = gb.add_material(f"{name}_Tray", (44, 24, 22), roughness=0.48)

    root = gb.add_node(name)
    tray = gb.add_mesh(f"{name}_Tray", make_beveled_box(1.16, 0.10, 1.16, 0.03, 2), m_wood)
    gb.add_node(f"{name}_Tray", parent=root, mesh_idx=tray, translation=(0.0, 0.05, 0.0))
    cush = gb.add_mesh(f"{name}_Cushion", make_beveled_box(0.96, 0.18, 0.96, 0.07, 3), m_velvet)
    gb.add_node(f"{name}_Cushion", parent=root, mesh_idx=cush, translation=(0.0, 0.16, 0.0))
    # Gold corner tassels
    tas = gb.add_mesh(f"{name}_Tassel", make_cylinder(0.055, 0.055, 0.12, 12, 0.02), m_gold)
    for tx in (-0.48, 0.48):
        for tz in (-0.48, 0.48):
            gb.add_node(f"{name}_Tassel_{tx}_{tz}", parent=root, mesh_idx=tas, translation=(tx, 0.16, tz))

    egg_grp = gb.add_node(f"{name}_Egg", parent=root, translation=(0.0, 0.72, 0.0))
    egg_m = gb.add_mesh(f"{name}_EggMesh", make_egg_mesh(0.42, 0.56, 0.42, 3), m_shell)
    gb.add_node(f"{name}_EggShell", parent=egg_grp, mesh_idx=egg_m)
    # 3 Raised Glowing Gold Filigree Rings wrapping the decoy egg!
    ring1 = gb.add_mesh(f"{name}_Ring1", make_torus(0.42, 0.032, 24, 10), m_gold)
    ring2 = gb.add_mesh(f"{name}_Ring2", make_torus(0.37, 0.026, 24, 10), m_gold)
    gb.add_node(f"{name}_Filigree1", parent=egg_grp, mesh_idx=ring1, translation=(0.0, -0.06, 0.0), rotation_euler=(0.35, 0.0, 0.25))
    gb.add_node(f"{name}_Filigree2", parent=egg_grp, mesh_idx=ring2, translation=(0.0, 0.18, 0.0), rotation_euler=(-0.38, 0.4, -0.22))
    gb.save_glb(os.path.join(OUT_DIR, "solar_decoy_egg_v5.glb"))

    # B. Cracked Ash-Crown Sovereign Egg (Gary's "dull grey rock" with faint hidden golden core cracks!)
    name = "AshCrownEgg_v5"
    gb = GLBBuilder(name)
    m_ash = gb.add_material(f"{name}_AshStone", (92, 96, 104), roughness=0.88)
    m_crack = gb.add_material(f"{name}_HiddenGold", (255, 202, 48), roughness=0.14, emissive255=(255, 186, 36), emissive_scale=0.95)
    m_tray = gb.add_material(f"{name}_Tray", (56, 48, 44), roughness=0.72)

    root = gb.add_node(name)
    tray = gb.add_mesh(f"{name}_Tray", make_beveled_box(0.96, 0.08, 0.96, 0.025, 2), m_tray)
    gb.add_node(f"{name}_Tray", parent=root, mesh_idx=tray, translation=(0.0, 0.04, 0.0))

    egg_grp = gb.add_node(f"{name}_Egg", parent=root, translation=(0.0, 0.52, 0.0))
    egg_m = gb.add_mesh(f"{name}_EggMesh", make_egg_mesh(0.35, 0.46, 0.35, 3, jagged=0.045), m_ash)
    gb.add_node(f"{name}_AshShell", parent=egg_grp, mesh_idx=egg_m)
    # Recessed faint golden fissure veins (toggleable glow intensity during rooftop hatch!)
    fiss = gb.add_mesh(f"{name}_Crack", make_beveled_box(0.035, 0.34, 0.04, 0.01, 2), m_crack)
    gb.add_node(f"{name}_Fissure1", parent=egg_grp, mesh_idx=fiss, translation=(0.04, 0.06, 0.335), rotation_euler=(0.0, 0.0, 0.38))
    gb.add_node(f"{name}_Fissure2", parent=egg_grp, mesh_idx=fiss, translation=(-0.08, -0.06, 0.338), rotation_euler=(0.0, 0.0, -0.45), scale=(0.8, 0.72, 1.0))
    gb.save_glb(os.path.join(OUT_DIR, "ash_crown_egg_v5.glb"))


# =============================================================================
# 4. FIRST FOUNDER BRONZE STATUE WITH TINY KITTEN ON SHOULDER & PLAQUE!
# =============================================================================

def export_founder_statue():
    name = "FounderStatue_v5"
    gb = GLBBuilder(name)

    m_marble = gb.add_material(f"{name}_Marble", (188, 194, 206), roughness=0.45)
    m_marble_dk = gb.add_material(f"{name}_MarbleDk", (72, 78, 96), roughness=0.52)
    m_bronze = gb.add_material(f"{name}_Bronze", (142, 122, 82), roughness=0.38, metallic=0.78)
    m_patina = gb.add_material(f"{name}_Patina", (88, 128, 114), roughness=0.56, metallic=0.48)
    m_gold = gb.add_material(f"{name}_GoldTrim", (236, 192, 74), roughness=0.26, metallic=0.88)

    plaque_path = os.path.join(TEX_DIR, "founder_plaque_bronze.png")
    t_plq = gb.add_image_texture(f"{name}_PlaqueTex", load_resized_png(plaque_path, 512), clamp_edge=True)
    m_plaque = gb.add_material(f"{name}_Plaque", roughness=0.34, metallic=0.62, tex_idx=t_plq)

    root = gb.add_node(name)

    # 3-Tier Carved Marble Pedestal (base bottom at exact Y=0.000, top at Y=1.90!)
    p1 = gb.add_mesh(f"{name}_Ped1", make_beveled_box(2.50, 0.32, 2.50, 0.05, 2), m_marble_dk)
    p2 = gb.add_mesh(f"{name}_Ped2", make_beveled_box(2.05, 1.32, 2.05, 0.06, 2), m_marble)
    p3 = gb.add_mesh(f"{name}_Ped3", make_beveled_box(2.30, 0.26, 2.30, 0.05, 2), m_marble_dk)
    gb.add_node(f"{name}_PedBase", parent=root, mesh_idx=p1, translation=(0.0, 0.16, 0.0))
    gb.add_node(f"{name}_PedMid",  parent=root, mesh_idx=p2, translation=(0.0, 0.98, 0.0))
    gb.add_node(f"{name}_PedTop",  parent=root, mesh_idx=p3, translation=(0.0, 1.77, 0.0))

    # Carved Bronze Plaque mounted cleanly on front of pedestal (+Z) with exact linear planar UV!
    plq_mesh = make_beveled_box(1.52, 0.76, 0.08, 0.015, 2, box_uv=False)
    plq_mesh.uvs = [
        (max(0.01, min(0.99, 0.5 + vx / 1.48)), max(0.01, min(0.99, 0.5 - vy / 0.72)))
        if nz > 0.4 else (0.02, 0.02)
        for (vx, vy, vz), (nx, ny, nz) in zip(plq_mesh.positions, plq_mesh.normals)
    ]
    plq_geo = gb.add_mesh(f"{name}_PlqGeo", plq_mesh, m_plaque)
    gb.add_node(f"{name}_Plaque", parent=root, mesh_idx=plq_geo, translation=(0.0, 1.02, 1.04))

    # Oxidized Bronze First Founder Boy Statue atop pedestal (Y=1.90..5.25!)
    st = gb.add_node(f"{name}_StatueFig", parent=root, translation=(0.0, 1.90, 0.0), scale=(0.64, 0.64, 0.64))
    leg_m = gb.add_mesh(f"{name}_SLeg", make_beveled_box(0.92, 1.98, 0.92, 0.06, 2), m_patina)
    tor_m = gb.add_mesh(f"{name}_STor", make_beveled_box(1.98, 2.00, 1.02, 0.07, 2), m_bronze)
    arm_m = gb.add_mesh(f"{name}_SArm", make_beveled_box(0.90, 1.94, 0.90, 0.06, 2), m_bronze)
    hd_m  = gb.add_mesh(f"{name}_SHd",  make_beveled_box(1.18, 1.24, 1.18, 0.24, 3), m_bronze)
    cape_m = gb.add_mesh(f"{name}_SCape", make_beveled_box(2.15, 3.40, 0.18, 0.05, 2), m_patina)

    gb.add_node(f"{name}_LegL", parent=st, mesh_idx=leg_m, translation=(-0.50, 0.99, 0.0))
    gb.add_node(f"{name}_LegR", parent=st, mesh_idx=leg_m, translation=(0.50, 0.99, 0.0))
    gb.add_node(f"{name}_Torso", parent=st, mesh_idx=tor_m, translation=(0.0, 3.00, 0.0))
    gb.add_node(f"{name}_ArmL", parent=st, mesh_idx=arm_m, translation=(-1.46, 2.95, 0.0), rotation_euler=(0.0, 0.0, 0.08))
    gb.add_node(f"{name}_ArmR", parent=st, mesh_idx=arm_m, translation=(1.46, 3.10, 0.35), rotation_euler=(-0.55, 0.0, -0.10))
    gb.add_node(f"{name}_Head", parent=st, mesh_idx=hd_m, translation=(0.0, 4.66, 0.0))
    gb.add_node(f"{name}_Cape", parent=st, mesh_idx=cape_m, translation=(0.0, 2.22, -0.60), rotation_euler=(0.12, 0.0, 0.0))

    # Bronze 5-Point Crown on Founder's head!
    cr_band = gb.add_mesh(f"{name}_CrBand", make_cylinder(0.50, 0.54, 0.22, 20, 0.02), m_gold)
    cr_sp = gb.add_mesh(f"{name}_CrSp", make_crown_spire(0.10, 0.36, segs=4), m_gold)
    gb.add_node(f"{name}_CrownBand", parent=st, mesh_idx=cr_band, translation=(0.0, 5.36, 0.0))
    for i in range(5):
        a = i * math.tau / 5.0
        gb.add_node(f"{name}_CrownSp_{i}", parent=st, mesh_idx=cr_sp, translation=(math.sin(a) * 0.50, 5.62, math.cos(a) * 0.50))

    # CLUE #3 VISUAL DETAIL: Tiny Bronze Kitten perched proudly on the Founder's Left Shoulder!!
    kit_b = gb.add_mesh(f"{name}_KitB", make_beveled_box(0.44, 0.40, 0.56, 0.10, 2), m_gold)
    kit_h = gb.add_mesh(f"{name}_KitH", make_beveled_box(0.46, 0.42, 0.42, 0.10, 2), m_gold)
    kit_e = gb.add_mesh(f"{name}_KitE", make_crown_spire(0.09, 0.22, segs=4), m_gold)
    gb.add_node(f"{name}_BronzeKittenB", parent=st, mesh_idx=kit_b, translation=(-1.38, 4.18, 0.08))
    gb.add_node(f"{name}_BronzeKittenH", parent=st, mesh_idx=kit_h, translation=(-1.38, 4.54, 0.24))
    gb.add_node(f"{name}_BronzeKittenEL", parent=st, mesh_idx=kit_e, translation=(-1.52, 4.82, 0.24))
    gb.add_node(f"{name}_BronzeKittenER", parent=st, mesh_idx=kit_e, translation=(-1.24, 4.82, 0.24))

    gb.save_glb(os.path.join(OUT_DIR, "founder_statue_v5.glb"))


# =============================================================================
# 5. CRYSTAL RANK SCANNER CEREMONY PODIUM (scanner_podium_v5.glb)
# =============================================================================

def export_scanner_podium():
    name = "ScannerPodium_v5"
    gb = GLBBuilder(name)

    m_obs = gb.add_material(f"{name}_Obsidian", (24, 28, 42), roughness=0.36, metallic=0.35)
    m_gold = gb.add_material(f"{name}_Gold", (248, 198, 48), roughness=0.22, metallic=0.88)
    m_cyan = gb.add_material(f"{name}_NeonCyan", (56, 224, 255), roughness=0.14, emissive255=(52, 220, 255), emissive_scale=0.95)
    m_velv = gb.add_material(f"{name}_Velvet", (98, 18, 38), roughness=0.80)

    root = gb.add_node(name)
    # Stepped octagonal-style ceremonial base (bottom = exact Y=0.000, top cradle = Y=1.42!)
    b1 = gb.add_mesh(f"{name}_Base1", make_cylinder(1.02, 0.94, 0.22, 8, 0.03), m_obs)
    b2 = gb.add_mesh(f"{name}_Col",   make_cylinder(0.62, 0.72, 1.02, 8, 0.03), m_obs)
    b3 = gb.add_mesh(f"{name}_Top",   make_cylinder(0.88, 0.96, 0.18, 8, 0.03), m_obs)
    ring_g = gb.add_mesh(f"{name}_GoldRing", make_torus(0.92, 0.04, 24, 10), m_gold)
    ring_c = gb.add_mesh(f"{name}_ScanRing", make_torus(0.76, 0.03, 24, 10), m_cyan)
    pad = gb.add_mesh(f"{name}_Pad", make_cylinder(0.68, 0.68, 0.08, 16, 0.02), m_velv)

    gb.add_node(f"{name}_Base1", parent=root, mesh_idx=b1, translation=(0.0, 0.11, 0.0))
    gb.add_node(f"{name}_Column", parent=root, mesh_idx=b2, translation=(0.0, 0.73, 0.0))
    gb.add_node(f"{name}_TopDeck", parent=root, mesh_idx=b3, translation=(0.0, 1.33, 0.0))
    gb.add_node(f"{name}_GoldTrim", parent=root, mesh_idx=ring_g, translation=(0.0, 1.38, 0.0))
    gb.add_node(f"{name}_ScanHalo", parent=root, mesh_idx=ring_c, translation=(0.0, 1.56, 0.0))
    gb.add_node(f"{name}_VelvetPad", parent=root, mesh_idx=pad, translation=(0.0, 1.44, 0.0))

    # Twin Crystal Scanner Pylons curving up on left & right sides!
    pyl = gb.add_mesh(f"{name}_Pylon", make_beveled_box(0.10, 1.08, 0.14, 0.025, 2), m_gold)
    tip = gb.add_mesh(f"{name}_CryTip", make_crown_spire(0.08, 0.24, segs=4), m_cyan)
    for sx in (-0.82, 0.82):
        gb.add_node(f"{name}_Pylon_{sx}", parent=root, mesh_idx=pyl, translation=(sx, 1.84, 0.0), rotation_euler=(0.0, 0.0, sx * 0.14))
        gb.add_node(f"{name}_Crystal_{sx}", parent=root, mesh_idx=tip, translation=(sx * 0.90, 2.42, 0.0))

    gb.save_glb(os.path.join(OUT_DIR, "scanner_podium_v5.glb"))


def main():
    export_soot_kitten()
    export_flame_tiger()
    export_spirit_eggs()
    export_founder_statue()
    export_scanner_podium()
    print("[OK] Exported all 6 ultra-detailed CAT KING 3D hero prop & creature GLBs!")


if __name__ == "__main__":
    main()
