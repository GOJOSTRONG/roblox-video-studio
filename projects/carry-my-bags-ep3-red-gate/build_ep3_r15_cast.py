#!/usr/bin/env python3
"""
Upgraded Articulated R15 Cast & Colossal 12m Goblin King GLB Builder (Part 3 — Red Gate)
========================================================================================
Applies ALL 5 CahBoo-grade visual upgrades inside our zero-Z-fighting R15 architecture:
  1. Painted clothing/armor PBR materials bound to UVs (cleanly tagged by material name
     so build_ep3.py automatically wires `col * ao`, `rgh`, and `nrm` in Cycles!)
  2. Curved multi-strand UGC-style layered hair ribbons with painted halo highlight sheen
     (`hair_{blonde,brown,charcoal,auburn,silver}_halo.png`) casting soft Cycles shadows!
  3. Zero coplanar armor trim (`>= 0.015u` outward offset on layered trim/plates) +
     exact `soleMinY == 0.00000` ground-zero audit + duplicate-vertex check!
  4. Briggs features BOTH `Pauldron_Intact_R` and `Pauldron_Dented_R` nodes (permanently
     swaps on cleaver dent in Sc 09 through Sc 16 sunrise!).
  5. Colossal ~12m Goblin King Boss (`goblin_king_v3_r15.glb`, real R15 articulation!)
     tagged for `goblin_scar_hide`, `rusted_iron`, `bone_ivory`, and `crimson_velvet` PBR,
     glowing detachable chest core, removable iron crown pivot, and 3-joint torn crimson cloak!
"""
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
    make_beveled_box,
    make_cylinder,
    make_diamond_hair_lock,
    make_torus,
    make_cape_sheet,
)
from build_r15_characters_glb import (
    build_r15_fighter,
    audit_glb_ground_zero,
    make_tapered_beveled_box,
    make_sphere_mesh,
)

FACES_DUAL = os.path.join(PROJ_DIR, "assets", "textures", "faces", "dual")
OUT_DIR = os.path.join(PROJ_DIR, "assets", "models")
PBR_EP3 = os.path.join(PROJ_DIR, "assets", "textures", "pbr")
os.makedirs(OUT_DIR, exist_ok=True)


def find_node(gb, exact_name):
    for idx, n in enumerate(gb.nodes):
        if n.get("name") == exact_name:
            return idx
    return None


def make_placeholder_face(skin_rgb, eyes_name, mouth_name):
    """Compose default dual-layer face onto skin for embedded GLB preview."""
    tmp = os.path.join(PROJ_DIR, "qc", f"_tmp_{eyes_name}.png")
    os.makedirs(os.path.dirname(tmp), exist_ok=True)
    bg = Image.new("RGBA", (512, 512), (*skin_rgb, 255))
    for fn in (f"{eyes_name}.png", f"{mouth_name}.png"):
        p = os.path.join(FACES_DUAL, fn)
        if os.path.exists(p):
            bg = Image.alpha_composite(bg, Image.open(p).convert("RGBA"))
    bg.save(tmp)
    return tmp


def add_ugc_layered_hair_curtains(gb, name, hair_mat_idx, hi_mat_idx, long_back=False):
    """
    Add curved multi-strand UGC-style side curtains, sweeping layered bangs & halo crown
    offset strictly outside the skull radius (>= 0.03u) so hair frames the face,
    leaves eyes/brows crystal-clear, casts soft Cycles shadows, and NEVER Z-fights!
    """
    head = find_node(gb, f"{name}_Head")
    if head is None:
        return
    hair_root = gb.add_node(f"{name}_UGCHairRibbons", parent=head)
    # 6 sweeping curved temple/side locks framing cheeks cleanly outside head bounds (X: ±0.73..0.86)
    for sgn, tag in ((-1.0, "L"), (1.0, "R")):
        for idx, (z_off, x_out, y_bot, w_sc) in enumerate((
            (0.46, 0.76, 0.24, 0.62),
            (0.18, 0.80, 0.14, 0.68),
            (-0.18, 0.82, 0.08 if long_back else 0.20, 0.72),
        )):
            pts = [
                (sgn * 0.42, 1.38, z_off * 0.65, 0.56),
                (sgn * x_out, 1.12, z_off + 0.06, 0.58),
                (sgn * (x_out + 0.06), 0.64, z_off + 0.10, 0.46),
                (sgn * (x_out - 0.02), y_bot, z_off + 0.14, 0.18),
            ]
            geo = gb.add_mesh(f"{name}_UGCLock_{tag}_{idx}", make_diamond_hair_lock(pts, segs_per_span=6, width_scale=w_sc, thick_scale=0.52), hi_mat_idx if idx == 0 else hair_mat_idx)
            gb.add_node(f"{name}_UGCLockN_{tag}_{idx}", parent=hair_root, mesh_idx=geo)
    # Soft arched halo crown ribbon wrapping across the top of the scalp (catches top rim light!)
    for idx, x0 in enumerate((-0.44, -0.18, 0.12, 0.40)):
        pts = [
            (x0, 1.34, -0.40, 0.58),
            (x0 * 1.06, 1.48, 0.04, 0.62),
            (x0 * 1.02, 1.34, 0.50, 0.48),
            (x0 * 0.90, 1.04, 0.74, 0.16),
        ]
        geo = gb.add_mesh(f"{name}_UGCBang_{idx}", make_diamond_hair_lock(pts, segs_per_span=6, width_scale=0.72, thick_scale=0.44), hi_mat_idx if idx in (1, 2) else hair_mat_idx)
        gb.add_node(f"{name}_UGCBangN_{idx}", parent=hair_root, mesh_idx=geo)


def retag_pbr_materials(gb, name, garment_pbr_key, hair_halo_key):
    """Rename torso/sleeve/pants/hair materials so build_ep3.py hooks full col/ao/rgh/nrm PBR!"""
    for m in gb.materials:
        mn = m.get("name", "")
        if mn in (f"{name}_TorsoMat", f"{name}_SleeveMat", f"{name}_PelvisMat", f"{name}_PantsMat"):
            m["name"] = f"PBR_{garment_pbr_key}__{mn}"
        elif mn in (f"{name}_HairMat", f"{name}_HairHiMat"):
            m["name"] = f"HAIR_{hair_halo_key}__{mn}"


def add_briggs_swappable_pauldron(gb, name):
    """Give Briggs BOTH intact and permanently dented gold pauldrons on UpperArm_R!"""
    ua_r = find_node(gb, f"{name}_UpperArm_R")
    if ua_r is None:
        return
    m_gold = gb.add_material("PBR_gold_armor_metal__BriggsPauldronGold", (238, 192, 68), roughness=0.26, metallic=0.90)
    m_dark = gb.add_material("PBR_rusted_iron__BriggsDentChar", (58, 48, 46), roughness=0.58, metallic=0.55)
    # Intact sleek tiered gold pauldron (offset cleanly outside shoulder sleeve!)
    intact_root = gb.add_node(f"{name}_Pauldron_Intact_R", parent=ua_r, translation=(0.18, 0.16, 0.0), rotation_euler=(0.0, 0.0, -0.22))
    g_top = gb.add_mesh(f"{name}_PIntactTop", make_tapered_beveled_box(0.98, 1.18, 0.44, 1.06, 1.18, bevel=0.09, segs=2), m_gold)
    g_rim = gb.add_mesh(f"{name}_PIntactRim", make_beveled_box(1.22, 0.10, 1.22, bevel=0.03, segs=1), m_gold)
    gb.add_node(f"{name}_PIntactTopN", parent=intact_root, mesh_idx=g_top, translation=(0.0, 0.10, 0.0))
    gb.add_node(f"{name}_PIntactRimN", parent=intact_root, mesh_idx=g_rim, translation=(0.0, -0.16, 0.0))

    # Permanently caved-in dented gold pauldron (visible Sc 09 -> Sc 16!)
    dent_root = gb.add_node(f"{name}_Pauldron_Dented_R", parent=ua_r, translation=(0.14, 0.12, 0.0), rotation_euler=(0.12, 0.0, -0.44))
    g_d1 = gb.add_mesh(f"{name}_PDentTop", make_tapered_beveled_box(0.84, 1.12, 0.36, 0.96, 1.14, bevel=0.07, segs=2), m_gold)
    g_scar = gb.add_mesh(f"{name}_PDentGash", make_beveled_box(0.72, 0.12, 0.32, bevel=0.02, segs=1), m_dark)
    gb.add_node(f"{name}_PDentTopN", parent=dent_root, mesh_idx=g_d1, translation=(0.0, 0.06, 0.0))
    gb.add_node(f"{name}_PDentGashN", parent=dent_root, mesh_idx=g_scar, translation=(0.12, 0.22, 0.04), rotation_euler=(0.0, 0.0, 0.38))


def add_tank_heavy_armor(gb, name):
    upper = find_node(gb, f"{name}_UpperTorso")
    ua_l, ua_r = find_node(gb, f"{name}_UpperArm_L"), find_node(gb, f"{name}_UpperArm_R")
    m_steel = gb.add_material("PBR_dark_steel__TankPlate", (128, 138, 156), roughness=0.30, metallic=0.86)
    m_trim = gb.add_material("PBR_gold_armor_metal__TankRim", (214, 182, 92), roughness=0.28, metallic=0.86)
    if upper is not None:
        cp = gb.add_mesh(f"{name}_HeavyChest", make_tapered_beveled_box(2.38, 2.16, 1.24, 1.32, 1.22, bevel=0.12, segs=2), m_steel)
        gb.add_node(f"{name}_HeavyChestN", parent=upper, mesh_idx=cp, translation=(0.0, 0.88, 0.04))
    p_geo = gb.add_mesh(f"{name}_TankPauldron", make_tapered_beveled_box(1.08, 1.26, 0.56, 1.18, 1.28, bevel=0.10, segs=2), m_steel)
    t_geo = gb.add_mesh(f"{name}_TankPauldronTrim", make_beveled_box(1.28, 0.10, 1.30, bevel=0.03, segs=1), m_trim)
    for sgn, u, tag in ((-1.0, ua_l, "L"), (1.0, ua_r, "R")):
        if u is None:
            continue
        pr = gb.add_node(f"{name}_TPauld_{tag}", parent=u, translation=(sgn * 0.22, 0.16, 0.0), rotation_euler=(0.0, 0.0, -sgn * 0.20))
        gb.add_node(f"{name}_TPauldM_{tag}", parent=pr, mesh_idx=p_geo)
        gb.add_node(f"{name}_TPauldT_{tag}", parent=pr, mesh_idx=t_geo, translation=(0.0, -0.26, 0.0))


def add_rogue_hood_scarf(gb, name):
    upper = find_node(gb, f"{name}_UpperTorso")
    m_cloth = gb.add_material("PBR_squad_rogue_garb__RogueScarf", (58, 42, 82), roughness=0.72, metallic=0.05)
    if upper is not None:
        sc = gb.add_mesh(f"{name}_ScarfRing", make_torus(0.66, 0.18, major_segs=18, minor_segs=8, squash_y=1.2), m_cloth)
        gb.add_node(f"{name}_ScarfRingN", parent=upper, mesh_idx=sc, translation=(0.0, 1.46, 0.0))
        tail = gb.add_mesh(f"{name}_ScarfTail", make_cape_sheet(top_w=0.58, bot_w=0.72, height=1.35, depth_curve=0.22, thickness=0.09, cols=4, rows=6), m_cloth)
        gb.add_node(f"{name}_ScarfTailN", parent=upper, mesh_idx=tail, translation=(0.0, 1.42, -0.62))


def build_goblin_king_v3():
    """
    Colossal 12m Articulated R15 Goblin King Boss!
    Real PBR hide, rusted iron armor, ivory tusks, blazing chest core,
    removable iron crown pivot & animated torn crimson war-cloak!
    """
    gb = GLBBuilder(scene_name="GoblinKing_V3_R15")
    face_tmp = make_placeholder_face((62, 108, 48), "eyes_goblin_fierce", "mouth_fang_roar")
    build_r15_fighter(
        gb,
        name="GoblinKing",
        skin_255=(62, 108, 48),
        face_path=face_tmp,
        torso_rgb=(54, 96, 44),
        pelvis_rgb=(66, 44, 34),
        accent_rgb=(88, 62, 48),
        emissive_rgb=(255, 168, 28),
        sleeve_rgb=(54, 96, 44),
        bracer_rgb=(82, 62, 54),
        pants_rgb=(52, 88, 42),
        shin_rgb=(78, 56, 48),
        shoe_rgb=(42, 34, 30),
        sole_rgb=(24, 20, 18),
        joint_rgb=(48, 84, 38),
        hair_rgb=(36, 44, 32),
        hair_hi_rgb=(58, 70, 48),
        hair_style="red_ponytail",
        shoulder_w=1.42,
        limb_bulk=1.34,
        pauldron_rgb=None,
    )

    # Retag boss skin/muscle onto real tileable PBR `goblin_scar_hide`!
    for m in gb.materials:
        mn = m.get("name", "")
        if mn in ("GoblinKing_TorsoMat", "GoblinKing_SleeveMat", "GoblinKing_PantsMat", "GoblinKing_JointMat"):
            m["name"] = f"PBR_goblin_scar_hide__{mn}"
        elif mn in ("GoblinKing_PelvisMat", "GoblinKing_BracerMat", "GoblinKing_ShinMat", "GoblinKing_AccentMat"):
            m["name"] = f"PBR_rusted_iron__{mn}"

    upper = find_node(gb, "GoblinKing_UpperTorso")
    head = find_node(gb, "GoblinKing_Head")
    ua_l, ua_r = find_node(gb, "GoblinKing_UpperArm_L"), find_node(gb, "GoblinKing_UpperArm_R")
    ll_l, ll_r = find_node(gb, "GoblinKing_LowerLeg_L"), find_node(gb, "GoblinKing_LowerLeg_R")

    # Hide human ponytail nodes — replace with towering boss ears, iron crown & spikes!
    for n in gb.nodes:
        if "Hair" in n.get("name", "") or "Lapel" in n.get("name", "") or "ChestTrim" in n.get("name", ""):
            n["scale"] = [0.001, 0.001, 0.001]

    m_iron = gb.add_material("PBR_rusted_iron__GKIron", (84, 64, 58), roughness=0.52, metallic=0.82)
    m_bone = gb.add_material("PBR_bone_ivory__GKBone", (236, 224, 198), roughness=0.46, metallic=0.04)
    m_velvet = gb.add_material("PBR_crimson_velvet__GKCloak", (148, 24, 30), roughness=0.82, metallic=0.04)
    m_core = gb.add_material("GK_CoreGlow", (255, 206, 56), roughness=0.14, metallic=0.2,
                             emissive255=(255, 196, 42), emissive_scale=3.8)
    m_gold = gb.add_material("PBR_gold_armor_metal__GKCrownGold", (212, 162, 52), roughness=0.32, metallic=0.88)

    # 1. Chest Iron Harness + Blazing A-Rank Monster Core Socket!
    if upper is not None:
        rib = gb.add_mesh("GK_StrapChest", make_beveled_box(2.96, 0.24, 1.56, bevel=0.05, segs=2), m_iron)
        gb.add_node("GK_StrapChestN", parent=upper, mesh_idx=rib, translation=(0.0, 0.92, 0.02))
        core_ring = gb.add_mesh("GK_CoreRing", make_torus(0.46, 0.11, major_segs=18, minor_segs=8), m_gold)
        gb.add_node("GK_CoreRingN", parent=upper, mesh_idx=core_ring, translation=(0.0, 0.92, 0.78), rotation_euler=(math.pi * 0.5, 0.0, 0.0))
        core_gem = gb.add_mesh("GK_CoreGem", make_sphere_mesh(0.36, subdivisions=2), m_core)
        gb.add_node("GoblinKing_ChestCore", parent=upper, mesh_idx=core_gem, translation=(0.0, 0.92, 0.80))

        # Torn Crimson War-Cloak draped clearly behind back (Z=-0.78)
        cloak = gb.add_mesh("GK_CloakMesh", make_cape_sheet(top_w=2.58, bot_w=3.20, height=3.05, depth_curve=0.52, thickness=0.14, cols=8, rows=8), m_velvet)
        gb.add_node("GoblinKing_Cloak", parent=upper, mesh_idx=cloak, translation=(0.0, 1.46, -0.78))

    # 2. Spiked Rusted-Iron Pauldrons + Bone Shoulder Trophies!
    p_geo = gb.add_mesh("GK_PauldIron", make_tapered_beveled_box(1.38, 1.62, 0.64, 1.46, 1.58, bevel=0.11, segs=2), m_iron)
    sp_geo = gb.add_mesh("GK_PauldSpike", make_cylinder(0.18, 0.02, 0.78, segs=6, bevel=0.01), m_bone)
    for sgn, u, tag in ((-1.0, ua_l, "L"), (1.0, ua_r, "R")):
        if u is None:
            continue
        pr = gb.add_node(f"GK_Pauld_{tag}", parent=u, translation=(sgn * 0.28, 0.20, 0.0), rotation_euler=(0.0, 0.0, -sgn * 0.26))
        gb.add_node(f"GK_PauldM_{tag}", parent=pr, mesh_idx=p_geo)
        gb.add_node(f"GK_Spike1_{tag}", parent=pr, mesh_idx=sp_geo, translation=(sgn * 0.36, 0.62, 0.0), rotation_euler=(0.0, 0.0, -sgn * 0.45))
        gb.add_node(f"GK_Spike2_{tag}", parent=pr, mesh_idx=sp_geo, translation=(sgn * 0.22, 0.56, 0.48), rotation_euler=(0.45, 0.0, -sgn * 0.30))

    # 3. Pointed Goblin Ears + Jagged Bone Tusks + Removable Iron Crown Pivot!
    if head is not None:
        ear_pts_l = [(-0.70, 0.68, -0.06, 0.65), (-1.16, 0.88, -0.14, 0.48), (-1.62, 1.12, -0.24, 0.14)]
        ear_pts_r = [(+0.70, 0.68, -0.06, 0.65), (+1.16, 0.88, -0.14, 0.48), (+1.62, 1.12, -0.24, 0.14)]
        p_skin = gb.add_material("PBR_goblin_scar_hide__GKEar", (62, 108, 48), roughness=0.68)
        gb.add_node("GK_EarL", parent=head, mesh_idx=gb.add_mesh("GK_EarLG", make_diamond_hair_lock(ear_pts_l, width_scale=0.8, thick_scale=0.55), p_skin))
        gb.add_node("GK_EarR", parent=head, mesh_idx=gb.add_mesh("GK_EarRG", make_diamond_hair_lock(ear_pts_r, width_scale=0.8, thick_scale=0.55), p_skin))
        # Iconic protruding ivory jaw tusks (outside front face!)
        tusk_g = gb.add_mesh("GK_TuskGeo", make_cylinder(0.11, 0.02, 0.44, segs=6, bevel=0.01), m_bone)
        gb.add_node("GK_TuskL", parent=head, mesh_idx=tusk_g, translation=(-0.38, 0.28, 0.72), rotation_euler=(0.32, 0.0, 0.18))
        gb.add_node("GK_TuskR", parent=head, mesh_idx=tusk_g, translation=(+0.38, 0.28, 0.72), rotation_euler=(0.32, 0.0, -0.18))

        # Jagged Rusted-Iron Boss Crown (toggles off cleanly when kicked flying in Sc 14!)
        crown = gb.add_node("GoblinKing_CrownPivot", parent=head, translation=(0.0, 1.32, -0.02))
        band = gb.add_mesh("GK_CrownBand", make_cylinder(0.68, 0.74, 0.28, segs=10, bevel=0.03), m_iron)
        gb.add_node("GK_CrownBandN", parent=crown, mesh_idx=band, translation=(0.0, 0.12, 0.0))
        sp = gb.add_mesh("GK_CrownSpire", make_cylinder(0.16, 0.02, 0.56, segs=4, bevel=0.01), m_gold)
        for k in range(5):
            ang = (k / 5.0) * math.tau
            gb.add_node(f"GK_CrownSp_{k}", parent=crown, mesh_idx=sp,
                        translation=(math.sin(ang) * 0.62, 0.44, math.cos(ang) * 0.62))

    # 4. Iron Knee Greaves
    gr_geo = gb.add_mesh("GK_Greave", make_tapered_beveled_box(1.18, 1.02, 0.72, 1.18, 1.04, bevel=0.08, segs=2), m_iron)
    for ll, tag in ((ll_l, "L"), (ll_r, "R")):
        if ll is not None:
            gb.add_node(f"GK_Greave_{tag}", parent=ll, mesh_idx=gr_geo, translation=(0.0, -0.44, 0.04))

    audit_glb_ground_zero(gb, "GoblinKing")
    out_p = os.path.join(OUT_DIR, "goblin_king_v3_r15.glb")
    gb.save_glb(out_p)
    print(f"  [SAVED BOSS] {out_p} ({os.path.getsize(out_p)/1024:.1f} KB)")


def build_all():
    specs = [
        dict(
            file="gary_earth_v3_r15.glb", scene="GaryEarth_V3", name="GaryEarth",
            pbr="gary_earth_jacket", halo="blonde", extra=None, long_back=False,
            skin_255=(244, 210, 184), eyes="eyes_gary_open", mouth="mouth_neutral",
            torso_rgb=(66, 78, 94), pelvis_rgb=(44, 52, 66), accent_rgb=(126, 82, 46),
            emissive_rgb=(56, 189, 248), sleeve_rgb=(60, 72, 88), bracer_rgb=(44, 52, 64),
            pants_rgb=(38, 44, 56), shin_rgb=(46, 54, 66), shoe_rgb=(52, 36, 26),
            sole_rgb=(22, 18, 16), joint_rgb=(36, 42, 52), hair_rgb=(232, 186, 68),
            hair_hi_rgb=(255, 240, 172), hair_style="blue_layered", shoulder_w=0.96, limb_bulk=0.94,
        ),
        dict(
            file="briggs_v3_r15.glb", scene="Briggs_V3", name="Briggs",
            pbr="briggs_hunter_armor", halo="brown", extra="briggs", long_back=False,
            skin_255=(238, 200, 174), eyes="eyes_briggs_half_lid", mouth="mouth_smirk",
            torso_rgb=(28, 38, 62), pelvis_rgb=(20, 26, 42), accent_rgb=(238, 192, 68),
            emissive_rgb=(56, 189, 248), sleeve_rgb=(30, 42, 68), bracer_rgb=(218, 172, 54),
            pants_rgb=(24, 30, 44), shin_rgb=(34, 42, 62), shoe_rgb=(22, 24, 30),
            sole_rgb=(14, 14, 18), joint_rgb=(24, 30, 44), hair_rgb=(82, 54, 40),
            hair_hi_rgb=(162, 114, 82), hair_style="blue_layered", shoulder_w=1.18, limb_bulk=1.08,
        ),
        dict(
            file="tank_v3_r15.glb", scene="Tank_V3", name="HunterTank",
            pbr="squad_tank_armor", halo="charcoal", extra="tank", long_back=False,
            skin_255=(232, 196, 170), eyes="eyes_tank_fierce", mouth="mouth_grit_teeth",
            torso_rgb=(68, 76, 92), pelvis_rgb=(42, 48, 58), accent_rgb=(196, 208, 226),
            emissive_rgb=(148, 182, 228), sleeve_rgb=(58, 66, 82), bracer_rgb=(156, 168, 186),
            pants_rgb=(38, 44, 54), shin_rgb=(98, 108, 126), shoe_rgb=(28, 32, 38),
            sole_rgb=(16, 18, 22), joint_rgb=(38, 44, 54), hair_rgb=(44, 48, 60),
            hair_hi_rgb=(112, 122, 144), hair_style="blue_layered", shoulder_w=1.24, limb_bulk=1.14,
        ),
        dict(
            file="archer_v3_r15.glb", scene="Archer_V3", name="HunterArcher",
            pbr="squad_archer_coat", halo="auburn", extra=None, long_back=True,
            skin_255=(240, 204, 178), eyes="eyes_archer_open", mouth="mouth_neutral",
            torso_rgb=(42, 74, 54), pelvis_rgb=(34, 54, 40), accent_rgb=(218, 168, 76),
            emissive_rgb=(124, 214, 134), sleeve_rgb=(46, 78, 58), bracer_rgb=(98, 64, 38),
            pants_rgb=(36, 48, 38), shin_rgb=(68, 48, 32), shoe_rgb=(44, 32, 22),
            sole_rgb=(20, 14, 12), joint_rgb=(32, 44, 34), hair_rgb=(118, 52, 38),
            hair_hi_rgb=(204, 122, 82), hair_style="blue_layered", shoulder_w=0.92, limb_bulk=0.90,
        ),
        dict(
            file="rogue_v3_r15.glb", scene="Rogue_V3", name="HunterRogue",
            pbr="squad_rogue_garb", halo="silver", extra="rogue", long_back=False,
            skin_255=(234, 198, 174), eyes="eyes_rogue_narrow", mouth="mouth_smirk",
            torso_rgb=(42, 34, 56), pelvis_rgb=(28, 22, 38), accent_rgb=(168, 108, 232),
            emissive_rgb=(192, 132, 252), sleeve_rgb=(38, 30, 52), bracer_rgb=(64, 50, 82),
            pants_rgb=(28, 24, 38), shin_rgb=(44, 36, 58), shoe_rgb=(24, 20, 30),
            sole_rgb=(12, 10, 16), joint_rgb=(28, 24, 36), hair_rgb=(196, 204, 222),
            hair_hi_rgb=(244, 248, 255), hair_style="blue_layered", shoulder_w=0.94, limb_bulk=0.92,
        ),
    ]

    for sp in specs:
        fname, sname, pbr, halo, extra, lback = (
            sp.pop("file"), sp.pop("scene"), sp.pop("pbr"), sp.pop("halo"), sp.pop("extra"), sp.pop("long_back")
        )
        eyes, mouth = sp.pop("eyes"), sp.pop("mouth")
        sp["face_path"] = make_placeholder_face(sp["skin_255"], eyes, mouth)
        sp["pauldron_rgb"] = None

        gb = GLBBuilder(scene_name=sname)
        build_r15_fighter(gb, **sp)
        # Attach curved multi-strand UGC layered hair ribbons with halo sheen!
        hair_idx = next((i for i, m in enumerate(gb.materials) if m["name"].endswith("_HairMat")), 0)
        hi_idx = next((i for i, m in enumerate(gb.materials) if m["name"].endswith("_HairHiMat")), hair_idx)
        add_ugc_layered_hair_curtains(gb, sp["name"], hair_idx, hi_idx, long_back=lback)
        if extra == "briggs":
            add_briggs_swappable_pauldron(gb, sp["name"])
        elif extra == "tank":
            add_tank_heavy_armor(gb, sp["name"])
        elif extra == "rogue":
            add_rogue_hood_scarf(gb, sp["name"])
        retag_pbr_materials(gb, sp["name"], pbr, halo)
        audit_glb_ground_zero(gb, sp["name"])
        out_p = os.path.join(OUT_DIR, fname)
        gb.save_glb(out_p)
        print(f"  [SAVED] {out_p} ({os.path.getsize(out_p)/1024:.1f} KB)")

    build_goblin_king_v3()

    # Clean up temporary face preview PNGs
    for fn in os.listdir(os.path.join(PROJ_DIR, "qc")):
        if fn.startswith("_tmp_"):
            os.remove(os.path.join(PROJ_DIR, "qc", fn))


if __name__ == "__main__":
    build_all()
