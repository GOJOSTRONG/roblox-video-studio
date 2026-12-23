#!/usr/bin/env python3
"""
Upgraded War-Armored Articulated R15 Character GLB Builder (v2)
for 'Carry My Bags — Episode 2: Mount Hua (Ultra Director's Cut)'
=================================================================
Builds 5 richly detailed articulated R15 rigs (all strictly audited for
soleMinY == 0.00000, gapless joints, wrapped hands & articulated spring hair):
  1. blade_general_r15.glb      — Towering Horned Warlord with double-tier crimson-gold pauldrons,
                                  lamellar dragon-iron breastplate, armored fauld tassets & war-horns
  2. blade_soldier_r15.glb      — RECREATED Blade Sect Armored Warrior with forged kabuto war-helmet,
                                  gold crescent brow crest, tiered lamellar breastplate, spiked pauldrons,
                                  armored hip tassets, studded vambraces & spiked knee greaves!
  3. mount_hua_guard_r15.glb    — NEW Armored Mount Hua Courtyard & Gate Sentinel with silver-steel
                                  breastplate, crimson-gold pauldrons, plumed steel war-helm & greaves!
  4. mount_hua_elder_r15.glb    — Senior Mount Hua Elder in ivory-gold ceremonial robes
  5. mount_hua_disciple_r15.glb — Mount Hua Sect Swordsman in crisp white/navy martial robes + plum sash
"""
import math
import os
import sys

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
SCRIPTS_DIR = os.path.join(REPO_ROOT, "scripts")
if SCRIPTS_DIR not in sys.path:
    sys.path.insert(0, SCRIPTS_DIR)

from build_v4_characters_glb import (
    GLBBuilder,
    make_beveled_box,
    make_cylinder,
    make_diamond_hair_lock,
    make_torus,
)
from build_r15_characters_glb import (
    build_r15_fighter,
    audit_glb_ground_zero,
    make_tapered_beveled_box,
)

FACES_EP2 = os.path.join(PROJ_DIR, "assets", "textures", "faces")
FACES_LIB = os.path.join(REPO_ROOT, "assets", "textures", "faces", "library")
FACES_EP1 = os.path.join(REPO_ROOT, "projects", "carry-my-bags-ep1", "assets", "textures", "faces")
OUT_DIR = os.path.join(PROJ_DIR, "assets", "models")
os.makedirs(OUT_DIR, exist_ok=True)


def find_face(name):
    for d in (FACES_EP2, FACES_LIB, FACES_EP1):
        p = os.path.join(d, name)
        if os.path.exists(p):
            return p
    raise FileNotFoundError(f"Face PNG not found: {name}")


def find_node(gb, exact_name):
    for idx, n in enumerate(gb.nodes):
        if n.get("name") == exact_name:
            return idx
    return None


def attach_war_armor_kit(gb, name, style="blade_soldier"):
    """
    Attach multi-layered forged war armor directly onto the articulated R15 bones
    (`UpperTorso`, `LowerTorso`, `Head`, `UpperArm_L/R`, `LowerArm_L/R`, `LowerLeg_L/R`)
    so every armor plate animates naturally with zero joint clipping!
    """
    upper = find_node(gb, f"{name}_UpperTorso")
    lower = find_node(gb, f"{name}_LowerTorso")
    head = find_node(gb, f"{name}_Head")
    ua_l = find_node(gb, f"{name}_UpperArm_L")
    ua_r = find_node(gb, f"{name}_UpperArm_R")
    la_l = find_node(gb, f"{name}_LowerArm_L")
    la_r = find_node(gb, f"{name}_LowerArm_R")
    ll_l = find_node(gb, f"{name}_LowerLeg_L")
    ll_r = find_node(gb, f"{name}_LowerLeg_R")

    if style == "mount_hua_guard":
        m_plate = gb.add_material(f"{name}_SteelPlate", (176, 184, 198), roughness=0.28, metallic=0.86)
        m_trim = gb.add_material(f"{name}_ArmorTrim", (226, 180, 66), roughness=0.26, metallic=0.88)
        m_lacq = gb.add_material(f"{name}_ArmorCrimson", (166, 30, 44), roughness=0.40, metallic=0.35)
        m_glow = gb.add_material(f"{name}_ArmorGlow", (255, 196, 82), roughness=0.22, metallic=0.3,
                                 emissive255=(255, 196, 82), emissive_scale=0.85)
        scale_w = 1.06
    elif style == "blade_general":
        m_plate = gb.add_material(f"{name}_WarIron", (42, 34, 40), roughness=0.28, metallic=0.88)
        m_trim = gb.add_material(f"{name}_WarGold", (226, 174, 58), roughness=0.26, metallic=0.90)
        m_lacq = gb.add_material(f"{name}_WarCrimson", (152, 22, 30), roughness=0.38, metallic=0.45)
        m_glow = gb.add_material(f"{name}_WarEmber", (255, 56, 38), roughness=0.18, metallic=0.25,
                                 emissive255=(255, 56, 38), emissive_scale=1.25)
        scale_w = 1.28
    else:
        # Blade Sect Armored Soldier!
        m_plate = gb.add_material(f"{name}_SoldierIron", (52, 54, 64), roughness=0.32, metallic=0.85)
        m_trim = gb.add_material(f"{name}_SoldierBrass", (196, 148, 56), roughness=0.30, metallic=0.86)
        m_lacq = gb.add_material(f"{name}_SoldierRed", (154, 24, 34), roughness=0.42, metallic=0.32)
        m_glow = gb.add_material(f"{name}_SoldierEmber", (245, 68, 42), roughness=0.20, metallic=0.25,
                                 emissive255=(245, 68, 42), emissive_scale=0.95)
        scale_w = 1.08

    # 1. LAYERED LAMELLAR CHEST CUIRASS + WAR CREST + BACKPLATE (on UpperTorso)
    if upper is not None:
        cw = 2.04 * scale_w
        # Sculpted upper pectoral breastplate
        pec_geo = gb.add_mesh(f"{name}_CuirassTop", make_tapered_beveled_box(cw * 1.06, cw * 0.96, 0.72, 1.18, 1.12, bevel=0.10, segs=2), m_plate)
        gb.add_node(f"{name}_CuirassTopN", parent=upper, mesh_idx=pec_geo, translation=(0.0, 1.02, 0.04))
        # 3 overlapping horizontal lamellar abdominal ribs (front & back!)
        for k in range(3):
            w_l = cw * (0.98 - k * 0.04)
            lam_geo = gb.add_mesh(f"{name}_Lamella_{k}", make_beveled_box(w_l, 0.24, 1.16 - k * 0.03, bevel=0.05, segs=2),
                                  m_lacq if k == 1 else m_plate)
            gb.add_node(f"{name}_LamellaN_{k}", parent=upper, mesh_idx=lam_geo, translation=(0.0, 0.56 - k * 0.22, 0.02))
        # Forged gold-trimmed central sternum war-diamond crest & glowing core!
        crest_geo = gb.add_mesh(f"{name}_ChestCrest", make_beveled_box(0.56, 0.62, 0.16, bevel=0.05, segs=2), m_trim)
        gb.add_node(f"{name}_ChestCrestN", parent=upper, mesh_idx=crest_geo,
                    translation=(0.0, 0.96, 0.62), rotation_euler=(0.0, 0.0, math.pi * 0.25))
        gem_geo = gb.add_mesh(f"{name}_ChestGem", make_beveled_box(0.24, 0.28, 0.12, bevel=0.04, segs=2), m_glow)
        gb.add_node(f"{name}_ChestGemN", parent=upper, mesh_idx=gem_geo,
                    translation=(0.0, 0.96, 0.68), rotation_euler=(0.0, 0.0, math.pi * 0.25))
        # Armored steel neck gorget guard
        gorg_geo = gb.add_mesh(f"{name}_Gorget", make_torus(0.68, 0.14, major_segs=18, minor_segs=8, squash_y=1.3), m_trim)
        gb.add_node(f"{name}_GorgetN", parent=upper, mesh_idx=gorg_geo, translation=(0.0, 1.46, 0.0))

    # 2. LAYERED ARMORED HIP TASSETS / FAULDS (on LowerTorso — sway naturally!)
    if lower is not None:
        tass_geo = gb.add_mesh(f"{name}_HipTasset", make_tapered_beveled_box(0.62, 0.74, 0.68, 0.12, 0.10, bevel=0.03, segs=2), m_lacq)
        tass_trim = gb.add_mesh(f"{name}_HipTassetTrim", make_beveled_box(0.76, 0.10, 0.14, bevel=0.02, segs=1), m_trim)
        for sgn, tag in ((-1.0, "L"), (1.0, "R")):
            tp = gb.add_node(f"{name}_SideFauld_{tag}", parent=lower,
                             translation=(sgn * 0.98 * scale_w * 0.88, -0.14, 0.0),
                             rotation_euler=(0.0, 0.0, -sgn * 0.22))
            gb.add_node(f"{name}_SideFauldM_{tag}", parent=tp, mesh_idx=tass_geo)
            gb.add_node(f"{name}_SideFauldT_{tag}", parent=tp, mesh_idx=tass_trim, translation=(0.0, -0.32, 0.0))
        # Front & back central armored loin-guard plates
        front_g = gb.add_mesh(f"{name}_FrontFauld", make_tapered_beveled_box(0.64, 0.52, 0.72, 0.12, 0.10, bevel=0.03, segs=2), m_plate)
        gb.add_node(f"{name}_FrontFauldN", parent=lower, mesh_idx=front_g,
                    translation=(0.0, -0.22, 0.56), rotation_euler=(-0.14, 0.0, 0.0))
        gb.add_node(f"{name}_BackFauldN", parent=lower, mesh_idx=front_g,
                    translation=(0.0, -0.22, -0.56), rotation_euler=(0.14, 0.0, 0.0))

    # 3. DOUBLE-TIERED LAYERED WAR PAULDRONS (mounted on UpperArm_L/R so arms raise cleanly!)
    p_top_geo = gb.add_mesh(f"{name}_PauldronTop", make_tapered_beveled_box(0.96, 1.14, 0.42, 1.02, 1.16, bevel=0.08, segs=2), m_lacq)
    p_low_geo = gb.add_mesh(f"{name}_PauldronLow", make_tapered_beveled_box(1.06, 1.18, 0.28, 1.06, 1.16, bevel=0.06, segs=2), m_plate)
    p_rim_geo = gb.add_mesh(f"{name}_PauldronRim", make_beveled_box(1.16, 0.09, 1.18, bevel=0.02, segs=1), m_trim)
    for sgn, u_node, tag in ((-1.0, ua_l, "L"), (1.0, ua_r, "R")):
        if u_node is None:
            continue
        p_root = gb.add_node(f"{name}_WarPauldron_{tag}", parent=u_node,
                             translation=(sgn * 0.14, 0.16, 0.0),
                             rotation_euler=(0.0, 0.0, -sgn * 0.24))
        gb.add_node(f"{name}_PauldronTop_{tag}", parent=p_root, mesh_idx=p_top_geo, translation=(0.0, 0.12, 0.0))
        gb.add_node(f"{name}_PauldronLow_{tag}", parent=p_root, mesh_idx=p_low_geo, translation=(sgn * 0.06, -0.18, 0.0))
        gb.add_node(f"{name}_PauldronRim_{tag}", parent=p_root, mesh_idx=p_rim_geo, translation=(sgn * 0.06, -0.30, 0.0))
        if style in ("blade_soldier", "blade_general"):
            # Forged shoulder war-spike!
            sp_geo = gb.add_mesh(f"{name}_ShoulderSpike_{tag}", make_cylinder(0.14, 0.02, 0.48 if style == "blade_general" else 0.34, segs=6, bevel=0.01), m_trim)
            gb.add_node(f"{name}_ShoulderSpikeN_{tag}", parent=p_root, mesh_idx=sp_geo,
                        translation=(sgn * 0.32, 0.42, 0.0), rotation_euler=(0.0, 0.0, -sgn * 0.42))

    # 4. STUDDED FOREARM VAMBRACES & ARMORED KNEE-COP GREAVES
    vamb_geo = gb.add_mesh(f"{name}_Vambrace", make_tapered_beveled_box(0.82, 0.72, 0.56, 0.84, 0.74, bevel=0.07, segs=2), m_plate)
    vtrim_geo = gb.add_mesh(f"{name}_VambraceTrim", make_beveled_box(0.86, 0.10, 0.86, bevel=0.02, segs=1), m_trim)
    for l_node, tag in ((la_l, "L"), (la_r, "R")):
        if l_node is None:
            continue
        gb.add_node(f"{name}_VambraceN_{tag}", parent=l_node, mesh_idx=vamb_geo, translation=(0.0, -0.42, 0.0))
        gb.add_node(f"{name}_VambraceT_{tag}", parent=l_node, mesh_idx=vtrim_geo, translation=(0.0, -0.64, 0.0))

    knee_geo = gb.add_mesh(f"{name}_KneeCop", make_beveled_box(0.56, 0.42, 0.24, bevel=0.06, segs=2), m_trim)
    greave_geo = gb.add_mesh(f"{name}_ShinGreave", make_tapered_beveled_box(0.86, 0.74, 0.58, 0.88, 0.76, bevel=0.07, segs=2), m_plate)
    for ll_node, tag in ((ll_l, "L"), (ll_r, "R")):
        if ll_node is None:
            continue
        gb.add_node(f"{name}_KneeCopN_{tag}", parent=ll_node, mesh_idx=knee_geo, translation=(0.0, -0.02, 0.46))
        gb.add_node(f"{name}_GreaveN_{tag}", parent=ll_node, mesh_idx=greave_geo, translation=(0.0, -0.44, 0.02))

    # 5. FORGED KABUTO / SENTINEL WAR HELMET (leaves expressive anime face 100% clear!)
    if head is not None:
        helm_root = gb.add_node(f"{name}_WarHelmet", parent=head, translation=(0.0, 0.0, 0.0))
        if style == "blade_soldier":
            # Forged dark-iron kabuto dome + flanged neck guard (shikoro) + gold crescent crest!
            dome = gb.add_mesh(f"{name}_HelmDome", make_tapered_beveled_box(1.34, 1.56, 0.56, 1.32, 1.54, bevel=0.16, segs=3), m_plate)
            gb.add_node(f"{name}_HelmDomeN", parent=helm_root, mesh_idx=dome, translation=(0.0, 1.24, -0.04))
            visor = gb.add_mesh(f"{name}_HelmVisor", make_beveled_box(1.56, 0.16, 0.36, bevel=0.04, segs=2), m_trim)
            gb.add_node(f"{name}_HelmVisorN", parent=helm_root, mesh_idx=visor, translation=(0.0, 1.04, 0.56), rotation_euler=(0.18, 0.0, 0.0))
            # Swept rear & side kabuto neck plates (shikoro)
            rear_fl = gb.add_mesh(f"{name}_HelmRearFlange", make_tapered_beveled_box(1.52, 1.74, 0.72, 0.36, 0.48, bevel=0.06, segs=2), m_lacq)
            gb.add_node(f"{name}_HelmRearFlangeN", parent=helm_root, mesh_idx=rear_fl,
                        translation=(0.0, 0.68, -0.72), rotation_euler=(-0.18, 0.0, 0.0))
            side_fl = gb.add_mesh(f"{name}_HelmSideFlange", make_beveled_box(0.18, 0.72, 0.88, bevel=0.04, segs=2), m_plate)
            gb.add_node(f"{name}_HelmSideL", parent=helm_root, mesh_idx=side_fl, translation=(-0.78, 0.72, -0.18), rotation_euler=(0.0, 0.0, 0.14))
            gb.add_node(f"{name}_HelmSideR", parent=helm_root, mesh_idx=side_fl, translation=(+0.78, 0.72, -0.18), rotation_euler=(0.0, 0.0, -0.14))
            # Gold V-shaped kabuto war-crest (maedate) on forehead
            for sgn, tag in ((-1.0, "L"), (1.0, "R")):
                pts = [
                    (0.0, 1.12, 0.72, 0.65),
                    (sgn * 0.42, 1.48, 0.78, 0.52),
                    (sgn * 0.68, 1.88, 0.70, 0.24),
                ]
                cr = gb.add_mesh(f"{name}_HelmCrest_{tag}", make_diamond_hair_lock(pts, width_scale=0.65, thick_scale=0.45), m_trim)
                gb.add_node(f"{name}_HelmCrestN_{tag}", parent=helm_root, mesh_idx=cr)
            # Glowing crimson brow gem
            gem = gb.add_mesh(f"{name}_HelmGem", make_beveled_box(0.16, 0.22, 0.12, bevel=0.03, segs=1), m_glow)
            gb.add_node(f"{name}_HelmGemN", parent=helm_root, mesh_idx=gem, translation=(0.0, 1.16, 0.76))

        elif style == "mount_hua_guard":
            # Steel Sentinel Helmet with gold brow rim + sweeping crimson horsehair plume!
            dome = gb.add_mesh(f"{name}_GuardHelm", make_tapered_beveled_box(1.30, 1.54, 0.52, 1.28, 1.50, bevel=0.16, segs=3), m_plate)
            gb.add_node(f"{name}_GuardHelmN", parent=helm_root, mesh_idx=dome, translation=(0.0, 1.24, -0.02))
            rim = gb.add_mesh(f"{name}_GuardRim", make_beveled_box(1.58, 0.14, 1.56, bevel=0.04, segs=2), m_trim)
            gb.add_node(f"{name}_GuardRimN", parent=helm_root, mesh_idx=rim, translation=(0.0, 1.04, 0.0))
            plume_pts = [
                (0.0, 1.52, 0.0, 0.52),
                (0.0, 1.88, -0.22, 0.64),
                (0.0, 1.72, -0.78, 0.50),
                (0.0, 1.30, -1.16, 0.18),
            ]
            plume = gb.add_mesh(f"{name}_GuardPlume", make_diamond_hair_lock(plume_pts, width_scale=0.88, thick_scale=0.72), m_lacq)
            gb.add_node(f"{name}_GuardPlumeN", parent=helm_root, mesh_idx=plume)
            # Cheek side guards framing face cleanly outside eyes
            cg = gb.add_mesh(f"{name}_GuardCheek", make_beveled_box(0.16, 0.58, 0.62, bevel=0.04, segs=2), m_plate)
            gb.add_node(f"{name}_GuardCheekL", parent=helm_root, mesh_idx=cg, translation=(-0.76, 0.68, -0.08))
            gb.add_node(f"{name}_GuardCheekR", parent=helm_root, mesh_idx=cg, translation=(+0.76, 0.68, -0.08))

        elif style == "blade_general":
            # Towering Warlord Iron Crown + Sweeping Demon Horns + Glowing Ruby Core!
            band = gb.add_mesh(f"{name}_BrowBand", make_beveled_box(1.48, 0.22, 0.28, bevel=0.05, segs=2), m_plate)
            gb.add_node(f"{name}_BrowBandN", parent=helm_root, mesh_idx=band, translation=(0.0, 1.24, 0.48))
            gem = gb.add_mesh(f"{name}_BrowGem", make_beveled_box(0.22, 0.28, 0.16, bevel=0.04, segs=2), m_glow)
            gb.add_node(f"{name}_BrowGemN", parent=helm_root, mesh_idx=gem, translation=(0.0, 1.30, 0.60))
            for sgn, tag in ((-1.0, "L"), (1.0, "R")):
                pts = [
                    (sgn * 0.50, 1.28, 0.48, 0.94),
                    (sgn * 0.90, 1.64, 0.58, 0.74),
                    (sgn * 1.10, 2.12, 0.52, 0.46),
                    (sgn * 0.92, 2.52, 0.36, 0.14),
                ]
                horn = gb.add_mesh(f"{name}_HornGeo_{tag}", make_diamond_hair_lock(pts, width_scale=0.86, thick_scale=0.76), m_trim)
                gb.add_node(f"{name}_Horn_{tag}", parent=helm_root, mesh_idx=horn)


def build_all():
    specs = [
        # 1. Blade Sect General (Upgraded Warlord Armor + Demon Horns!)
        dict(
            file="blade_general_r15.glb",
            scene="BladeGeneral_R15",
            name="BladeGeneral",
            skin_255=(224, 184, 158),
            face_path=find_face("general_arrogant.png"),
            torso_rgb=(46, 22, 26),
            pelvis_rgb=(32, 18, 22),
            accent_rgb=(218, 168, 58),
            emissive_rgb=(255, 58, 42),
            sleeve_rgb=(40, 30, 36),
            bracer_rgb=(62, 52, 60),
            pants_rgb=(30, 24, 30),
            shin_rgb=(54, 42, 48),
            shoe_rgb=(28, 22, 24),
            sole_rgb=(16, 14, 16),
            joint_rgb=(36, 26, 32),
            hair_rgb=(24, 18, 22),
            hair_hi_rgb=(132, 26, 34),
            hair_style="red_ponytail",
            shoulder_w=1.28,
            limb_bulk=1.14,
            pauldron_rgb=None,
            clasp_rgb=(228, 178, 64),
            armor_style="blade_general",
        ),
        # 2. RECREATED Blade Sect Armored War Soldier (Kabuto Helm + Lamellar Armor + Pauldrons!)
        dict(
            file="blade_soldier_r15.glb",
            scene="BladeSoldier_R15",
            name="BladeSoldier",
            skin_255=(228, 190, 166),
            face_path=find_face("soldier_fierce.png"),
            torso_rgb=(44, 44, 52),
            pelvis_rgb=(32, 30, 38),
            accent_rgb=(168, 28, 36),
            emissive_rgb=(242, 64, 44),
            sleeve_rgb=(38, 38, 46),
            bracer_rgb=(60, 58, 68),
            pants_rgb=(28, 28, 34),
            shin_rgb=(52, 50, 58),
            shoe_rgb=(24, 22, 26),
            sole_rgb=(14, 12, 14),
            joint_rgb=(34, 34, 42),
            hair_rgb=(28, 24, 28),
            hair_hi_rgb=(54, 40, 44),
            hair_style="blue_layered",
            shoulder_w=1.08,
            limb_bulk=1.02,
            pauldron_rgb=None,
            armor_style="blade_soldier",
        ),
        # 3. NEW Armored Mount Hua Courtyard & Gate Sentinel Guard!
        dict(
            file="mount_hua_guard_r15.glb",
            scene="MountHuaGuard_R15",
            name="MountHuaGuard",
            skin_255=(236, 200, 176),
            face_path=find_face("guard_scowl.png"),
            torso_rgb=(172, 180, 194),
            pelvis_rgb=(34, 44, 68),
            accent_rgb=(184, 34, 48),
            emissive_rgb=(248, 194, 76),
            sleeve_rgb=(40, 52, 78),
            bracer_rgb=(162, 170, 184),
            pants_rgb=(32, 42, 64),
            shin_rgb=(148, 156, 170),
            shoe_rgb=(30, 28, 34),
            sole_rgb=(16, 14, 18),
            joint_rgb=(44, 54, 78),
            hair_rgb=(30, 32, 40),
            hair_hi_rgb=(56, 60, 74),
            hair_style="blue_layered",
            shoulder_w=1.06,
            limb_bulk=1.00,
            pauldron_rgb=None,
            armor_style="mount_hua_guard",
        ),
        # 4. Mount Hua Senior Elder
        dict(
            file="mount_hua_elder_r15.glb",
            scene="MountHuaElder_R15",
            name="MountHuaElder",
            skin_255=(236, 204, 180),
            face_path=find_face("elder_sneer.png"),
            torso_rgb=(226, 222, 212),
            pelvis_rgb=(36, 48, 76),
            accent_rgb=(196, 56, 74),
            emissive_rgb=(242, 198, 92),
            sleeve_rgb=(216, 212, 202),
            bracer_rgb=(42, 54, 84),
            pants_rgb=(34, 42, 62),
            shin_rgb=(48, 56, 78),
            shoe_rgb=(34, 28, 28),
            sole_rgb=(18, 16, 16),
            joint_rgb=(52, 62, 86),
            hair_rgb=(216, 222, 232),
            hair_hi_rgb=(244, 248, 255),
            hair_style="red_ponytail",
            shoulder_w=1.02,
            limb_bulk=0.96,
            pauldron_rgb=None,
            clasp_rgb=(234, 192, 84),
            armor_style=None,
        ),
        # 5. Mount Hua Sect Disciple
        dict(
            file="mount_hua_disciple_r15.glb",
            scene="MountHuaDisciple_R15",
            name="MountHuaDisciple",
            skin_255=(240, 206, 182),
            face_path=find_face("disciple_mock.png"),
            torso_rgb=(234, 236, 242),
            pelvis_rgb=(30, 44, 74),
            accent_rgb=(208, 58, 82),
            emissive_rgb=(255, 136, 166),
            sleeve_rgb=(224, 228, 236),
            bracer_rgb=(36, 50, 82),
            pants_rgb=(28, 38, 62),
            shin_rgb=(42, 52, 78),
            shoe_rgb=(26, 26, 32),
            sole_rgb=(14, 14, 18),
            joint_rgb=(34, 44, 70),
            hair_rgb=(26, 28, 36),
            hair_hi_rgb=(48, 54, 72),
            hair_style="blue_layered",
            shoulder_w=0.96,
            limb_bulk=0.94,
            pauldron_rgb=None,
            armor_style=None,
        ),
    ]

    for sp in specs:
        fname = sp.pop("file")
        sname = sp.pop("scene")
        armor_style = sp.pop("armor_style")
        gb = GLBBuilder(scene_name=sname)
        build_r15_fighter(gb, **sp)
        if armor_style:
            attach_war_armor_kit(gb, sp["name"], style=armor_style)
        audit_glb_ground_zero(gb, sp["name"])
        out_path = os.path.join(OUT_DIR, fname)
        gb.save_glb(out_path)
        print(f"  [SAVED] {out_path} ({os.path.getsize(out_path) / 1024:.1f} KB)")


if __name__ == "__main__":
    build_all()
