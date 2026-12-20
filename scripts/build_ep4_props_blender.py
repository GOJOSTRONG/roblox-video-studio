#!/usr/bin/env python3
"""
Headless Blender 5.3 Episode 4 Cast & Props GLB Exporter.
Matches official PurrfectHarvest_Promo NPC designs (Sir_Yellow_Man, NPC_Alchemist_Zara, NPC_Baker_Tom)
plus 3D Cat Fusion Machine and Jeweled Emperor Crown!
"""
import math
import os
import sys
import bpy
import bmesh
from mathutils import Euler

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_gary_v3_blender import (
    TEX_DIR,
    OUT_CHAR_DIR,
    clear_scene,
    set_smooth,
    make_pbr_mat,
    add_beveled_box,
    add_cylinder,
    export_glb,
)
from build_ep3_cast_blender import build_base_r6, add_shades


def add_emperor_crown(name, parent=None, loc=(0, 0, 0), scale=1.0):
    cr = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(cr)
    cr.location = loc
    cr.scale = (scale, scale, scale)
    if parent:
        cr.parent = parent
    m_gold = make_pbr_mat(f"{name}_Gold", (255, 206, 42), roughness=0.16, metallic=0.92, emission_255=(255, 200, 40), emission_strength=0.22)
    m_velv = make_pbr_mat(f"{name}_Velvet", (196, 22, 48), roughness=0.65)
    m_ruby = make_pbr_mat(f"{name}_Ruby", (255, 42, 88), roughness=0.08, emission_255=(255, 42, 88), emission_strength=1.4)
    m_cyan = make_pbr_mat(f"{name}_Sapphire", (54, 228, 255), roughness=0.08, emission_255=(54, 228, 255), emission_strength=1.4)

    add_cylinder(f"{name}_Band", 0.72, 0.30, (0, 0, 0.15), m_gold, segs=28, bevel_w=0.04, parent=cr)
    # Velvet cushion dome inside crown
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=0.62)
    for v in bm.verts:
        v.co.z = max(0.0, v.co.z * 0.72) + 0.18
    dm = bpy.data.meshes.new(f"{name}_DomeM")
    bm.to_mesh(dm); bm.free()
    dome = bpy.data.objects.new(f"{name}_Dome", dm)
    bpy.context.collection.objects.link(dome)
    dome.data.materials.append(m_velv); set_smooth(dome); dome.parent = cr

    # 8 Gold Crown Spikes + Glowing Gems around rim!
    for i in range(8):
        a = i * math.pi / 4.0
        px, py = math.cos(a) * 0.66, math.sin(a) * 0.66
        add_beveled_box(f"{name}_Peak_{i}", (0.20, 0.14, 0.42), (px, py, 0.42), m_gold, 0.03, 2, rot=(0, 0, a + math.pi / 2), parent=cr)
        add_cylinder(f"{name}_Orb_{i}", 0.085, 0.10, (px, py, 0.66), m_gold, segs=12, bevel_w=0.03, parent=cr)
        gmat = m_ruby if i % 2 == 0 else m_cyan
        add_beveled_box(f"{name}_Gem_{i}", (0.14, 0.10, 0.14), (math.cos(a) * 0.73, math.sin(a) * 0.73, 0.16), gmat, 0.025, 2, rot=(0, 0, a + math.pi / 2), parent=cr)
    # Top royal finial orb
    add_cylinder(f"{name}_TopGem", 0.14, 0.18, (0, 0, 0.72), m_cyan, segs=16, bevel_w=0.05, parent=cr)
    return cr


def export_emperor_crown():
    clear_scene()
    cr = add_emperor_crown("EmperorCrown_v3", None, (0, 0, 0), 1.0)
    export_glb(cr, os.path.join(OUT_CHAR_DIR, "emperor_crown_v3.glb"))


def export_sir_yellow_man():
    """Marshal Sir Yellow Man (matching official Sir_Yellow_Man.png: gold vest, white sleeves, star hat, sash!)."""
    clear_scene()
    root, torso, head, arm_l, arm_r = build_base_r6(
        "SirYellow_v3",
        skin_255=(244, 202, 166),
        face_img=os.path.join(TEX_DIR, "mayor_face_smug.png"),
        shirt_255=(234, 186, 62),  # Royal gold vest!
        pants_255=(108, 78, 52),   # Explorer brown trousers
        shoe_255=(74, 52, 34),
        tall=1.08,
    )
    # Crisp white shirt sleeves + crossbody leather marshal sash + gold star badge!
    m_white = make_pbr_mat("SY_White", (250, 248, 242), roughness=0.65)
    m_sash = make_pbr_mat("SY_Sash", (152, 92, 42), roughness=0.6)
    m_gold = make_pbr_mat("SY_Gold", (255, 214, 52), roughness=0.18, metallic=0.88)
    for o in bpy.data.objects:
        if "Sleeve_" in o.name and o.name.startswith("SirYellow"):
            o.data.materials[0] = m_white
    add_beveled_box("SY_SashM", (0.28, 1.12, 2.25), (0.0, 0.0, 1.05), m_sash, 0.03, 2, rot=(0, math.radians(34), 0), parent=torso)
    add_cylinder("SY_StarBadge", 0.22, 0.08, (-0.36, -0.55, 1.38), m_gold, segs=10, bevel_w=0.02, rot=(math.pi / 2, 0, 0), parent=torso)

    # Golden Marshal Explorer Hat + Toggleable Emperor Crown & Black Retirement Shades!
    hat = bpy.data.objects.new("SirYellow_v3_Hat", None)
    bpy.context.collection.objects.link(hat)
    hat.location = (0, 0, 1.30); hat.parent = head
    m_hat = make_pbr_mat("SY_Hat", (226, 174, 68), roughness=0.45)
    add_cylinder("SY_HatBrim", 1.02, 0.12, (0, 0, 0), m_hat, segs=24, bevel_w=0.04, parent=hat)
    add_cylinder("SY_HatTop", 0.68, 0.52, (0, 0, 0.28), m_hat, segs=24, bevel_w=0.06, parent=hat)
    add_cylinder("SY_HatStar", 0.16, 0.06, (0, -0.68, 0.28), m_gold, segs=10, bevel_w=0.015, rot=(math.pi / 2, 0, 0), parent=hat)

    add_emperor_crown("SirYellow_v3_Crown", head, loc=(0, 0, 1.62), scale=0.92)
    add_shades("SirYellow_v3_Shades", head)

    export_glb(root, os.path.join(OUT_CHAR_DIR, "sir_yellow_man_v3.glb"))


def export_alchemist_zara():
    """Alchemist Zara (matching official NPC_Alchemist_Zara.png: purple wizard hat, gem robe, potion belt!)."""
    clear_scene()
    root, torso, head, arm_l, arm_r = build_base_r6(
        "Zara_v3",
        skin_255=(248, 214, 198),
        face_img=os.path.join(TEX_DIR, "chloe_face_confused.png"),
        shirt_255=(92, 42, 146),
        pants_255=(72, 32, 118),
        shoe_255=(54, 24, 92),
    )
    m_hat = make_pbr_mat("Zara_Hat", (102, 44, 168), roughness=0.48)
    m_gold = make_pbr_mat("Zara_Gold", (252, 202, 48), roughness=0.22, metallic=0.82)
    m_gem = make_pbr_mat("Zara_Gem", (66, 232, 255), roughness=0.12, emission_255=(66, 232, 255), emission_strength=1.5)
    m_hair = make_pbr_mat("Zara_Hair", (196, 132, 224), roughness=0.45)

    add_beveled_box("Zara_Belt", (2.08, 1.12, 0.22), (0, 0, 0.24), m_gold, 0.03, 2, parent=torso)
    add_beveled_box("Zara_GemM", (0.28, 0.12, 0.34), (0, -0.54, 1.42), m_gem, 0.04, 2, rot=(0, math.radians(45), 0), parent=torso)
    add_beveled_box("Zara_HairBack", (1.44, 0.28, 1.05), (0, 0.56, 0.72), m_hair, 0.08, 3, parent=head)

    # Pointed Purple Wizard Hat!
    add_cylinder("Zara_WizBrim", 1.25, 0.12, (0, 0, 1.28), m_hat, segs=28, bevel_w=0.04, parent=head)
    add_cylinder("Zara_WizBand", 0.70, 0.18, (0, 0, 1.42), m_gold, segs=24, bevel_w=0.02, parent=head)
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=22, radius1=0.68, radius2=0.05, depth=1.38)
    cm = bpy.data.meshes.new("Zara_WizConeM"); bm.to_mesh(cm); bm.free()
    cone = bpy.data.objects.new("Zara_WizCone", cm)
    bpy.context.collection.objects.link(cone)
    cone.location = (0, 0.08, 2.08); cone.rotation_euler = Euler((math.radians(-14), 0, 0), "XYZ")
    cone.data.materials.append(m_hat); set_smooth(cone); cone.parent = head

    export_glb(root, os.path.join(OUT_CHAR_DIR, "alchemist_zara_v3.glb"))


def export_baker_tom():
    """Baker Tom (matching official NPC_Baker_Tom.png: tall white chef toque, double-breasted coat, red bowtie!)."""
    clear_scene()
    root, torso, head, arm_l, arm_r = build_base_r6(
        "BakerTom_v3",
        skin_255=(242, 198, 162),
        face_img=os.path.join(TEX_DIR, "sterling_face_grin.png"),
        shirt_255=(248, 248, 252),
        pants_255=(68, 72, 82),
        shoe_255=(46, 40, 36),
    )
    m_red = make_pbr_mat("Tom_Red", (226, 46, 56), roughness=0.45)
    m_toque = make_pbr_mat("Tom_Toque", (252, 252, 255), roughness=0.55)
    m_hair = make_pbr_mat("Tom_Hair", (112, 72, 46), roughness=0.5)
    add_beveled_box("Tom_Bowtie", (0.48, 0.14, 0.22), (0, -0.54, 1.78), m_red, 0.04, 2, parent=torso)
    add_beveled_box("Tom_Belt", (2.06, 1.10, 0.20), (0, 0, 0.22), m_red, 0.03, 2, parent=torso)
    add_beveled_box("Tom_HairBack", (1.40, 0.24, 0.72), (0, 0.58, 0.80), m_hair, 0.08, 3, parent=head)
    # Iconic puffy Chef Toque!
    add_cylinder("Tom_ChefBase", 0.72, 0.42, (0, 0, 1.48), m_toque, segs=24, bevel_w=0.05, parent=head)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=22, v_segments=14, radius=0.82)
    for v in bm.verts:
        v.co.z *= 0.62
    pm = bpy.data.meshes.new("Tom_ChefPuffM"); bm.to_mesh(pm); bm.free()
    puff = bpy.data.objects.new("Tom_ChefPuff", pm)
    bpy.context.collection.objects.link(puff)
    puff.location = (0, 0, 1.92); puff.data.materials.append(m_toque); set_smooth(puff); puff.parent = head

    export_glb(root, os.path.join(OUT_CHAR_DIR, "baker_tom_v3.glb"))


def export_fusion_machine():
    """3D Glowing Star Cat Fusion Machine matching Shops/CatFusionMachine.png!"""
    clear_scene()
    root = bpy.data.objects.new("FusionMachine_v3", None)
    bpy.context.collection.objects.link(root)
    m_stone = make_pbr_mat("FM_Stone", (156, 152, 174), roughness=0.72)
    m_gold = make_pbr_mat("FM_Gold", (250, 200, 44), roughness=0.22, metallic=0.85)
    m_purp = make_pbr_mat("FM_Purple", (102, 42, 168), roughness=0.35, coat=0.4)
    m_cyan = make_pbr_mat("FM_CyanGlow", (62, 236, 255), roughness=0.12, emission_255=(62, 236, 255), emission_strength=2.2)
    m_mag = make_pbr_mat("FM_MagGlow", (255, 72, 224), roughness=0.12, emission_255=(255, 72, 224), emission_strength=2.2)

    # Star-like octagonal stone base + gold deck + central glowing fusion pad
    add_cylinder("FM_Base", 4.2, 0.5, (0, 0, 0.25), m_stone, segs=8, bevel_w=0.08, parent=root)
    add_beveled_box("FM_Deck", (4.8, 4.6, 0.36), (0, 0, 0.62), m_gold, 0.06, 2, parent=root)
    add_cylinder("FM_CenterPad", 1.55, 0.34, (0, 0, 0.92), m_purp, segs=24, bevel_w=0.06, parent=root)
    add_cylinder("FM_CenterRing", 1.65, 0.14, (0, 0, 1.06), m_cyan, segs=28, bevel_w=0.03, parent=root)

    # 3 Crop/Cat Input Mini-Pedestals in front!
    for i, (px, py) in enumerate(((-1.8, -1.8), (0.0, -2.2), (1.8, -1.8))):
        add_cylinder(f"FM_InPad_{i}", 0.56, 0.28, (px, py, 0.92), m_purp, segs=18, bevel_w=0.04, parent=root)
        add_cylinder(f"FM_InGlow_{i}", 0.44, 0.08, (px, py, 1.08), m_mag, segs=18, bevel_w=0.02, parent=root)

    # Tall Purple-Gold Energy Arch towering behind the fusion pad!
    for sx in (-2.2, 2.2):
        add_cylinder(f"FM_Pillar_{sx}", 0.46, 5.8, (sx, 1.2, 3.6), m_purp, segs=16, bevel_w=0.06, parent=root)
        add_cylinder(f"FM_Trim_{sx}", 0.56, 0.32, (sx, 1.2, 6.4), m_gold, segs=16, bevel_w=0.04, parent=root)
        add_cylinder(f"FM_Orb_{sx}", 0.42, 0.55, (sx, 1.2, 6.85), m_cyan, segs=16, bevel_w=0.14, parent=root)
    add_beveled_box("FM_ArchTop", (5.2, 0.92, 0.72), (0, 1.2, 6.6), m_gold, 0.12, 3, parent=root)
    add_cylinder("FM_CoreRing", 1.8, 0.24, (0, 1.2, 4.3), m_mag, segs=28, bevel_w=0.05, rot=(math.pi / 2, 0, 0), parent=root)

    export_glb(root, os.path.join(OUT_CHAR_DIR, "fusion_machine_v3.glb"))


def main():
    export_emperor_crown()
    export_sir_yellow_man()
    export_alchemist_zara()
    export_baker_tom()
    export_fusion_machine()
    print("[OK] Exported all 5 Episode 4 3D GLB rigs & props!")


if __name__ == "__main__":
    main()
