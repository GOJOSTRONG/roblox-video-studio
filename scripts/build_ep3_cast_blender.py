#!/usr/bin/env python3
"""
Headless Blender 5.3 Full Episode 3 3D Cast & Props GLB Exporter.

Exports cleanly rigged/articulated beveled .glb models with sculpted 3D Bezier hair,
clean PBR materials, and toggleable episode props ready for real-time Three.js WebGL:
  - gary_ep3.glb          (Gary v3 + 5 stackable Golden Mayor Hats + 1G Rod + Dual Spatulas + 5 Golden Hoes!)
  - briggs_v3.glb         (Purple Tux Briggs + spiky Bezier hair + gold chain + Giant Bridge Shears!)
  - chloe_v3.glb          (Teal Varsity Chloe + brunette bob + pink clip + Glowing CPS Scanner Tablet!)
  - sterling_raincoat.glb (Retired Mayor Sterling + Yellow Raincoat + Diving Goggles + Lemonade Cup!)
  - rival_mayor_v3.glb    (Tall Monocled Rival Mayor + Golden Top Hat + Scroll + Shades + Golden Hoe!)
  - gala_cat_v3.glb       (Beveled cute Gala Cat for crowds!)
  - king_tuna_v3.glb      (Sculpted sleek metallic King Tuna!)
  - tuna_bowl_v3.glb      (Gleaming Golden Speed-Wrapped Tuna Feast Bowl!)
"""

import math
import os
import sys
import bpy
import bmesh
from mathutils import Euler, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from build_gary_v3_blender import (
    STUDIO_DIR,
    TEX_DIR,
    OUT_CHAR_DIR,
    clear_scene,
    set_smooth,
    col_srgb,
    make_pbr_mat,
    make_tex_mat,
    make_head_face_mat,
    add_beveled_box,
    add_cylinder,
    add_hair_profile,
    add_hair_lock,
    add_tube_curve,
    build_gary_v3,
    export_glb,
)


def add_mayor_hat(name, parent, z_offset=1.56, tilt_deg=6.0):
    hat = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(hat)
    hat.location = (0.02, 0.0, z_offset)
    hat.rotation_euler = Euler((math.radians(-4), math.radians(tilt_deg), 0.0), "XYZ")
    hat.parent = parent
    m_gold = make_pbr_mat(f"{name}_Gold", (250, 198, 42), roughness=0.22, metallic=0.84, spec=0.7)
    m_rib = make_pbr_mat(f"{name}_Rib", (214, 34, 48), roughness=0.55)
    m_buck = make_pbr_mat(f"{name}_Buck", (255, 232, 120), roughness=0.14, metallic=0.92)
    add_cylinder(f"{name}_Brim", 0.96, 0.11, (0, 0, 0), m_gold, segs=28, bevel_w=0.035, parent=hat)
    add_cylinder(f"{name}_Crown", 0.62, 0.84, (0, 0, 0.44), m_gold, segs=28, bevel_w=0.05, parent=hat)
    add_cylinder(f"{name}_Ribbon", 0.645, 0.17, (0, 0, 0.14), m_rib, segs=28, bevel_w=0.015, parent=hat)
    add_beveled_box(f"{name}_Buckle", (0.22, 0.08, 0.18), (0, -0.64, 0.14), m_buck, 0.02, 2, parent=hat)
    return hat


def add_shades(name, parent):
    sh = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(sh)
    sh.location = (0, -0.69, 0.72)
    sh.parent = parent
    m_blk = make_pbr_mat(f"{name}_Lens", (16, 18, 24), roughness=0.10, metallic=0.35, coat=0.8)
    m_frm = make_pbr_mat(f"{name}_Frame", (30, 32, 38), roughness=0.25, metallic=0.5)
    add_beveled_box(f"{name}_L", (0.44, 0.08, 0.28), (-0.28, 0, 0), m_blk, 0.03, 2, parent=sh)
    add_beveled_box(f"{name}_R", (0.44, 0.08, 0.28), (0.28, 0, 0), m_blk, 0.03, 2, parent=sh)
    add_beveled_box(f"{name}_Bridge", (0.22, 0.07, 0.08), (0, 0, 0.05), m_frm, 0.015, 2, parent=sh)
    return sh


def add_golden_hoe(name, parent, loc=(0.0, -0.20, -1.45), rot=(math.radians(78), 0, 0)):
    hoe = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(hoe)
    hoe.location = loc
    hoe.rotation_euler = Euler(rot, "XYZ")
    hoe.parent = parent
    m_gold = make_pbr_mat(f"{name}_Gold", (252, 206, 48), roughness=0.18, metallic=0.88)
    m_blade = make_pbr_mat(f"{name}_Blade", (255, 232, 118), roughness=0.12, metallic=0.94)
    add_cylinder(f"{name}_Shaft", 0.07, 3.6, (0, 0, 1.3), m_gold, segs=14, bevel_w=0.01, parent=hoe)
    add_beveled_box(f"{name}_Head", (0.22, 1.05, 0.28), (0, -0.35, 3.05), m_blade, 0.03, 2, parent=hoe)
    return hoe


def add_spatula(name, parent):
    sp = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(sp)
    sp.location = (0.0, -0.18, -1.52)
    sp.rotation_euler = Euler((math.radians(82), 0, 0), "XYZ")
    sp.parent = parent
    m_gold = make_pbr_mat(f"{name}_Gold", (255, 212, 54), roughness=0.16, metallic=0.90, emission_255=(255, 200, 40), emission_strength=0.25)
    m_handle = make_pbr_mat(f"{name}_Handle", (60, 44, 34), roughness=0.55)
    add_cylinder(f"{name}_Grip", 0.065, 0.72, (0, 0, 0.2), m_handle, segs=12, bevel_w=0.015, parent=sp)
    add_beveled_box(f"{name}_Neck", (0.08, 0.04, 0.45), (0, 0, 0.72), m_gold, 0.01, 2, parent=sp)
    add_beveled_box(f"{name}_Blade", (0.48, 0.04, 0.62), (0, 0, 1.22), m_gold, 0.015, 2, parent=sp)
    return sp


def build_base_r6(name, skin_255, face_img, shirt_255, pants_255, shoe_255=(240, 242, 248), sleeve_frac=0.78, shirt_rough=0.76, tall=1.0):
    root = bpy.data.objects.new(name, None)
    bpy.context.collection.objects.link(root)

    m_skin = make_pbr_mat(f"{name}_Skin", skin_255, roughness=0.42, spec=0.42, sss=0.10)
    m_face = make_head_face_mat(f"{name}_HeadFace", skin_255, face_img)
    m_shirt = make_pbr_mat(f"{name}_Shirt", shirt_255, roughness=shirt_rough, spec=0.28)
    m_pants = make_pbr_mat(f"{name}_Pants", pants_255, roughness=0.84, spec=0.18)
    m_shoe = make_pbr_mat(f"{name}_Shoe", shoe_255, roughness=0.38, coat=0.15)
    m_sole = make_pbr_mat(f"{name}_Sole", (38, 42, 50), roughness=0.68)

    lh = 2.00 * tall
    th = 2.00 * tall
    for sname, sx in (("L", -0.50), ("R", 0.50)):
        lp = bpy.data.objects.new(f"{name}_Leg_{sname}", None)
        bpy.context.collection.objects.link(lp)
        lp.location = (sx, 0.0, lh)
        lp.parent = root
        add_beveled_box(f"{name}_Pants_{sname}", (0.94, 0.94, lh - 0.44), (0, 0, -(lh - 0.44) / 2), m_pants, 0.06, 3, parent=lp)
        add_beveled_box(f"{name}_Shoe_{sname}", (0.98, 1.18, 0.32), (0, -0.10, -lh + 0.28), m_shoe, 0.08, 3, parent=lp)
        add_beveled_box(f"{name}_Sole_{sname}", (1.02, 1.22, 0.13), (0, -0.10, -lh + 0.065), m_sole, 0.03, 2, parent=lp)

    torso = bpy.data.objects.new(f"{name}_Torso", None)
    bpy.context.collection.objects.link(torso)
    torso.location = (0.0, 0.0, lh)
    torso.parent = root
    add_beveled_box(f"{name}_TorsoMesh", (2.00, 1.04, th), (0, 0, th / 2), m_shirt, 0.08, 3, parent=torso)

    arms = {}
    for sname, sx in (("L", -1.49), ("R", 1.49)):
        ap = bpy.data.objects.new(f"{name}_Arm_{sname}", None)
        bpy.context.collection.objects.link(ap)
        ap.location = (sx, 0.0, th - 0.28)
        ap.parent = torso
        up = (th * 0.98) * sleeve_frac
        dn = (th * 0.98) - up
        add_beveled_box(f"{name}_Sleeve_{sname}", (0.94, 0.94, up), (0, 0, 0.28 - up / 2), m_shirt, 0.07, 3, parent=ap)
        add_beveled_box(f"{name}_Hand_{sname}", (0.86, 0.86, dn), (0, 0, 0.28 - up - dn / 2), m_skin, 0.12, 3, parent=ap)
        arms[sname] = ap

    head = bpy.data.objects.new(f"{name}_Head", None)
    bpy.context.collection.objects.link(head)
    head.location = (0.0, 0.0, th + 0.02)
    head.parent = torso
    add_cylinder(f"{name}_Neck", 0.34, 0.24, (0, 0, 0.06), m_skin, segs=18, bevel_w=0.02, parent=head)
    add_beveled_box(f"{name}_HeadMesh", (1.38, 1.30, 1.32), (0, 0, 0.68), m_face, 0.26, 5, parent=head, front_uv_project=True)

    return root, torso, head, arms["L"], arms["R"]


def export_gary_ep3():
    clear_scene()
    gary = build_gary_v3("Gary_ep3", face_expr="neutral", wear_mayor_hat=False, hold_rod=True)
    head = bpy.data.objects.get("Gary_ep3_Head")
    arm_l = bpy.data.objects.get("Gary_ep3_Arm_L")
    arm_r = bpy.data.objects.get("Gary_ep3_Arm_R")
    # Reset arms to neutral T/relaxed rest for Three.js posing!
    arm_l.rotation_euler = Euler((0, 0, 0), "XYZ")
    arm_r.rotation_euler = Euler((0, 0, 0), "XYZ")

    # 5 Stackable Golden Mayor Hats (Hat 1 sits on headphones, Hats 2..5 stack sky-high in Beat e3_19!)
    for idx in range(5):
        add_mayor_hat(f"Gary_ep3_MayorHat_{idx+1}", head, z_offset=1.55 + idx * 0.88, tilt_deg=(4 if idx % 2 == 0 else -5))

    # Dual Golden Spatulas for HUSS! HUSS! HUSS!
    add_spatula("Gary_ep3_Spatula_L", arm_l)
    add_spatula("Gary_ep3_Spatula_R", arm_r)

    # 5 Giant Golden Hoes bundled for Beat e3_20/e3_21
    hoes_grp = bpy.data.objects.new("Gary_ep3_HoesBundle", None)
    bpy.context.collection.objects.link(hoes_grp)
    hoes_grp.parent = bpy.data.objects.get("Gary_ep3_Torso")
    for i in range(5):
        ang = math.radians(-22 + i * 11)
        add_golden_hoe(f"Gary_ep3_Hoe_{i+1}", hoes_grp, loc=(-0.3 + i * 0.16, -0.65, 0.75), rot=(math.radians(15), ang, 0))

    export_glb(gary, os.path.join(OUT_CHAR_DIR, "gary_ep3.glb"))


def export_briggs():
    clear_scene()
    root, torso, head, arm_l, arm_r = build_base_r6(
        "Briggs_v3",
        skin_255=(238, 194, 158),
        face_img=os.path.join(TEX_DIR, "briggs_face_smug.png"),
        shirt_255=(114, 34, 186),
        pants_255=(32, 26, 46),
        shoe_255=(248, 248, 255),
    )
    # Gold VIP Tux lapel + flashy chunky gold chain!
    m_gold = make_pbr_mat("Briggs_Gold", (255, 208, 48), roughness=0.18, metallic=0.90)
    m_white = make_pbr_mat("Briggs_ShirtIn", (245, 246, 252), roughness=0.6)
    m_hair = make_pbr_mat("Briggs_Hair", (36, 24, 62), roughness=0.44, spec=0.55)
    add_beveled_box("Briggs_VNeck", (0.52, 0.08, 0.76), (0, -0.51, 1.62), m_white, 0.02, 2, parent=torso)
    add_beveled_box("Briggs_Chain", (0.82, 0.10, 0.12), (0, -0.55, 1.48), m_gold, 0.03, 2, parent=torso)
    add_cylinder("Briggs_Medallion", 0.14, 0.06, (0, -0.57, 1.28), m_gold, segs=18, bevel_w=0.015, rot=(math.pi / 2, 0, 0), parent=torso)

    # Sculpted spiky anime hair locks!
    prof = add_hair_profile()
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
    for v in bm.verts:
        if v.co.y < -0.15 and v.co.z < 0.25:
            v.co.y = -0.15
        v.co.x *= 0.78
        v.co.y *= 0.76
        v.co.z *= 0.56
    cm = bpy.data.meshes.new("Briggs_CapM")
    bm.to_mesh(cm); bm.free()
    cap = bpy.data.objects.new("Briggs_Cap", cm)
    bpy.context.collection.objects.link(cap)
    cap.location = (0, 0.06, 0.96); cap.data.materials.append(m_hair); set_smooth(cap); cap.parent = head

    for i, sx in enumerate((-0.44, -0.22, 0.0, 0.22, 0.44)):
        add_hair_lock(f"Briggs_SpikeTop_{i}", [(sx * 0.7, -0.1, 1.32, 1.5), (sx * 1.05, -0.28, 1.68, 1.25), (sx * 1.2, -0.36, 1.92, 0.12)], prof, m_hair, head)
        add_hair_lock(f"Briggs_Bang_{i}", [(sx * 0.85, -0.25, 1.35, 1.3), (sx * 0.95, -0.68, 1.10, 0.95), (sx * 0.88, -0.71, 0.88, 0.10)], prof, m_hair, head)
    bpy.data.objects.remove(prof, do_unlink=True)

    # Giant Silver Bridge Shears on Arm_R (for snapping the supply bridge!)
    shears = bpy.data.objects.new("Briggs_v3_Shears", None)
    bpy.context.collection.objects.link(shears)
    shears.location = (0.0, -0.22, -1.55)
    shears.rotation_euler = Euler((math.radians(82), 0, 0), "XYZ")
    shears.parent = arm_r
    m_steel = make_pbr_mat("Shears_Steel", (218, 226, 238), roughness=0.18, metallic=0.92)
    m_red = make_pbr_mat("Shears_Grip", (222, 42, 48), roughness=0.45)
    add_beveled_box("Shears_BladeL", (0.14, 0.05, 1.55), (-0.18, 0, 1.15), m_steel, 0.015, 2, rot=(0, math.radians(-16), 0), parent=shears)
    add_beveled_box("Shears_BladeR", (0.14, 0.05, 1.55), (0.18, 0, 1.15), m_steel, 0.015, 2, rot=(0, math.radians(16), 0), parent=shears)
    add_cylinder("Shears_GripL", 0.08, 0.75, (-0.16, 0, 0.15), m_red, segs=12, bevel_w=0.02, rot=(0, math.radians(12), 0), parent=shears)
    add_cylinder("Shears_GripR", 0.08, 0.75, (0.16, 0, 0.15), m_red, segs=12, bevel_w=0.02, rot=(0, math.radians(-12), 0), parent=shears)

    export_glb(root, os.path.join(OUT_CHAR_DIR, "briggs_v3.glb"))


def export_chloe():
    clear_scene()
    root, torso, head, arm_l, arm_r = build_base_r6(
        "Chloe_v3",
        skin_255=(244, 202, 168),
        face_img=os.path.join(TEX_DIR, "chloe_face_smug.png"),
        shirt_255=(24, 152, 162),
        pants_255=(42, 48, 64),
        shoe_255=(248, 248, 252),
    )
    m_hair = make_pbr_mat("Chloe_Hair", (92, 58, 40), roughness=0.46, spec=0.48)
    m_clip = make_pbr_mat("Chloe_Clip", (255, 96, 174), roughness=0.25, coat=0.5)
    m_trim = make_pbr_mat("Chloe_Trim", (245, 248, 252), roughness=0.65)
    add_beveled_box("Chloe_Collar", (0.72, 0.10, 0.36), (0, -0.50, 1.82), m_trim, 0.03, 2, parent=torso)

    # Brunette curved bob hair + pink hair clip!
    prof = add_hair_profile()
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=2, radius=1.0)
    for v in bm.verts:
        if v.co.y < -0.15 and v.co.z < 0.25:
            v.co.y = -0.15
        v.co.x *= 0.82
        v.co.y *= 0.80
        v.co.z *= 0.60
    cm = bpy.data.meshes.new("Chloe_CapM")
    bm.to_mesh(cm); bm.free()
    cap = bpy.data.objects.new("Chloe_Cap", cm)
    bpy.context.collection.objects.link(cap)
    cap.location = (0, 0.08, 0.96); cap.data.materials.append(m_hair); set_smooth(cap); cap.parent = head

    for i in range(6):
        u = (i / 5.0) * 2.0 - 1.0
        add_hair_lock(f"Chloe_Bang_{i}", [(u * 0.45, -0.22, 1.38, 1.5), (u * 0.56, -0.68, 1.12, 1.3), (u * 0.52, -0.71, 0.90, 0.20)], prof, m_hair, head)
    for side in (-1.0, 1.0):
        for k in range(3):
            add_hair_lock(f"Chloe_Bob_{side}_{k}", [(side * 0.52, -0.15 + k * 0.28, 1.25, 1.7), (side * 0.80, -0.05 + k * 0.28, 0.65, 1.65), (side * 0.72, -0.02 + k * 0.28, 0.08, 0.45)], prof, m_hair, head)
    for i in range(7):
        u = (i / 6.0) * 2.0 - 1.0
        add_hair_lock(f"Chloe_Back_{i}", [(u * 0.55, 0.35, 1.30, 1.85), (u * 0.72, 0.78, 0.65, 1.75), (u * 0.68, 0.72, 0.05, 0.50)], prof, m_hair, head)
    add_beveled_box("Chloe_PinkClip", (0.34, 0.09, 0.11), (0.42, -0.68, 1.16), m_clip, 0.02, 2, rot=(0, math.radians(-12), 0), parent=head)
    bpy.data.objects.remove(prof, do_unlink=True)

    # Glowing Blue CPS Scanner Tablet on Arm_R
    tab = bpy.data.objects.new("Chloe_v3_Tablet", None)
    bpy.context.collection.objects.link(tab)
    tab.location = (0.0, -0.32, -1.48)
    tab.rotation_euler = Euler((math.radians(40), 0, 0), "XYZ")
    tab.parent = arm_r
    m_case = make_pbr_mat("Tab_Case", (32, 38, 52), roughness=0.35, metallic=0.4)
    m_scr = make_pbr_mat("Tab_Screen", (54, 214, 255), roughness=0.12, emission_255=(54, 214, 255), emission_strength=1.9)
    add_beveled_box("Tab_Body", (0.78, 0.09, 0.96), (0, 0, 0), m_case, 0.03, 2, parent=tab)
    add_beveled_box("Tab_Glow", (0.64, 0.04, 0.80), (0, -0.04, 0), m_scr, 0.01, 2, parent=tab)

    export_glb(root, os.path.join(OUT_CHAR_DIR, "chloe_v3.glb"))


def export_sterling_raincoat():
    clear_scene()
    root, torso, head, arm_l, arm_r = build_base_r6(
        "Sterling_v3",
        skin_255=(236, 192, 154),
        face_img=os.path.join(TEX_DIR, "sterling_face_smug.png"),
        shirt_255=(252, 206, 28),  # Bright sunny yellow raincoat!
        pants_255=(46, 86, 148),   # Vacation shorts/pants
        shoe_255=(248, 198, 32),   # Matching yellow rainboots!
        shirt_rough=0.28,          # Glossy waterproof slicker sheen!
    )
    m_coat = make_pbr_mat("Sterling_Coat", (252, 206, 28), roughness=0.24, coat=0.45)
    m_btn = make_pbr_mat("Sterling_Snap", (54, 58, 68), roughness=0.35, metallic=0.5)
    m_hair = make_pbr_mat("Sterling_Silver", (206, 212, 224), roughness=0.46)
    m_gog_f = make_pbr_mat("Goggles_Frame", (42, 178, 242), roughness=0.28, coat=0.4)
    m_gog_l = make_pbr_mat("Goggles_Glass", (175, 240, 255), roughness=0.08, coat=0.9)

    # Raincoat front flap & black snap buttons + draped yellow hood behind neck!
    add_beveled_box("Sterling_Flap", (0.24, 0.08, 1.98), (0, -0.52, 1.0), m_coat, 0.02, 2, parent=torso)
    for bz in (1.45, 1.0, 0.55):
        add_cylinder(f"Sterling_Btn_{bz}", 0.06, 0.05, (0, -0.56, bz), m_btn, segs=14, bevel_w=0.01, rot=(math.pi / 2, 0, 0), parent=torso)
    add_beveled_box("Sterling_HoodRest", (1.42, 0.52, 0.44), (0, 0.58, 1.88), m_coat, 0.14, 3, parent=torso)

    # Neat combed silver hair + diving goggles perched on his forehead!
    add_beveled_box("Sterling_HairTop", (1.42, 1.34, 0.36), (0, 0.04, 1.24), m_hair, 0.14, 3, parent=head)
    add_beveled_box("Sterling_HairBack", (1.38, 0.24, 0.82), (0, 0.62, 0.84), m_hair, 0.08, 3, parent=head)
    # Diving goggles resting stylishly on forehead!
    gog = bpy.data.objects.new("Sterling_Goggles", None)
    bpy.context.collection.objects.link(gog)
    gog.location = (0, -0.66, 1.15)
    gog.parent = head
    add_beveled_box("Gog_Frame", (1.22, 0.22, 0.42), (0, 0, 0), m_gog_f, 0.08, 3, parent=gog)
    add_beveled_box("Gog_LensL", (0.44, 0.08, 0.28), (-0.28, -0.09, 0), m_gog_l, 0.04, 2, parent=gog)
    add_beveled_box("Gog_LensR", (0.44, 0.08, 0.28), (0.28, -0.09, 0), m_gog_l, 0.04, 2, parent=gog)

    # Lemonade Cup with striped straw in Arm_R!
    cup = bpy.data.objects.new("Sterling_v3_Lemonade", None)
    bpy.context.collection.objects.link(cup)
    cup.location = (0.0, -0.22, -1.48)
    cup.parent = arm_r
    m_lem = make_pbr_mat("Lemonade", (255, 236, 82), roughness=0.22, emission_255=(255, 236, 82), emission_strength=0.18)
    m_straw = make_pbr_mat("Straw", (248, 72, 92), roughness=0.35)
    add_cylinder("Cup_Body", 0.20, 0.46, (0, 0, 0.12), m_lem, segs=18, bevel_w=0.03, parent=cup)
    add_cylinder("Cup_Straw", 0.035, 0.48, (0.06, -0.02, 0.45), m_straw, segs=10, bevel_w=0.005, rot=(0, math.radians(15), 0), parent=cup)

    export_glb(root, os.path.join(OUT_CHAR_DIR, "sterling_raincoat.glb"))


def export_rival_mayor():
    clear_scene()
    root, torso, head, arm_l, arm_r = build_base_r6(
        "RivalMayor_v3",
        skin_255=(240, 198, 162),
        face_img=os.path.join(TEX_DIR, "mayor_face_smug.png"),
        shirt_255=(168, 32, 54),   # Re-tinted into 5 jewel tones in Three.js!
        pants_255=(28, 30, 38),
        shoe_255=(24, 24, 28),
        tall=1.08,
    )
    m_white = make_pbr_mat("Mayor_ShirtIn", (250, 250, 255), roughness=0.6)
    m_tie = make_pbr_mat("Mayor_Tie", (250, 196, 40), roughness=0.35, metallic=0.45)
    m_hair = make_pbr_mat("Mayor_Hair", (76, 54, 42), roughness=0.5)
    add_beveled_box("Mayor_VShirt", (0.50, 0.08, 0.72), (0, -0.51, 1.78), m_white, 0.02, 2, parent=torso)
    add_beveled_box("Mayor_TieM", (0.16, 0.09, 1.10), (0, -0.53, 1.34), m_tie, 0.02, 2, parent=torso)
    add_beveled_box("Mayor_HairBack", (1.38, 0.28, 0.78), (0, 0.58, 0.84), m_hair, 0.08, 3, parent=head)
    add_mayor_hat("RivalMayor_v3_MayorHat", head, z_offset=1.32, tilt_deg=0.0)
    add_shades("RivalMayor_v3_Shades", head)
    add_golden_hoe("RivalMayor_v3_GoldenHoe", arm_l)

    # Golden Charter Scroll in Arm_R
    scroll = bpy.data.objects.new("RivalMayor_v3_Scroll", None)
    bpy.context.collection.objects.link(scroll)
    scroll.location = (0, -0.32, -1.55)
    scroll.parent = arm_r
    m_parch = make_pbr_mat("Scroll_Paper", (252, 232, 162), roughness=0.55, emission_255=(255, 224, 120), emission_strength=0.18)
    m_gold = make_pbr_mat("Scroll_End", (245, 190, 42), roughness=0.2, metallic=0.85)
    add_beveled_box("Scroll_Sheet", (0.88, 0.06, 1.15), (0, 0, 0), m_parch, 0.015, 2, parent=scroll)
    add_cylinder("Scroll_Top", 0.075, 1.05, (0, 0, 0.58), m_gold, segs=14, bevel_w=0.015, rot=(0, math.pi / 2, 0), parent=scroll)
    add_cylinder("Scroll_Bot", 0.075, 1.05, (0, 0, -0.58), m_gold, segs=14, bevel_w=0.015, rot=(0, math.pi / 2, 0), parent=scroll)

    export_glb(root, os.path.join(OUT_CHAR_DIR, "rival_mayor_v3.glb"))


def export_props():
    # 1. Cute Beveled Gala Cat (tinted into 100s of colorful hungry cats!)
    clear_scene()
    cat = bpy.data.objects.new("GalaCat_v3", None)
    bpy.context.collection.objects.link(cat)
    m_body = make_pbr_mat("GalaCat_Fur", (246, 178, 92), roughness=0.45)
    m_face = make_head_face_mat("GalaCat_Face", (246, 178, 92), os.path.join(TEX_DIR, "gala_cat_face.png"))
    m_bell = make_pbr_mat("GalaCat_Bell", (255, 214, 52), roughness=0.18, metallic=0.9)
    add_beveled_box("GalaCat_Body", (1.10, 1.10, 1.00), (0, 0, 0.68), m_face, 0.14, 3, parent=cat, front_uv_project=True)
    for px, py in ((-0.3, -0.28), (0.3, -0.28), (-0.3, 0.28), (0.3, 0.28)):
        add_beveled_box(f"GalaCat_Paw_{px}_{py}", (0.28, 0.30, 0.24), (px, py, 0.12), m_body, 0.06, 2, parent=cat)
    for sx in (-0.34, 0.34):
        add_beveled_box(f"GalaCat_Ear_{sx}", (0.26, 0.18, 0.34), (sx, -0.05, 1.28), m_body, 0.06, 2, rot=(0, math.radians(12 if sx > 0 else -12), 0), parent=cat)
    add_beveled_box("GalaCat_Tail", (0.20, 0.22, 0.56), (0, 0.62, 0.72), m_body, 0.06, 2, rot=(math.radians(-22), 0, 0), parent=cat)
    add_cylinder("GalaCat_BellM", 0.11, 0.16, (0, -0.58, 0.26), m_bell, segs=12, bevel_w=0.04, parent=cat)
    export_glb(cat, os.path.join(OUT_CHAR_DIR, "gala_cat_v3.glb"))

    # 2. Gleaming Metallic King Tuna!
    clear_scene()
    tuna = bpy.data.objects.new("KingTuna_v3", None)
    bpy.context.collection.objects.link(tuna)
    m_back = make_pbr_mat("Tuna_Blue", (48, 128, 224), roughness=0.22, metallic=0.65, coat=0.6)
    m_belly = make_pbr_mat("Tuna_Silver", (222, 238, 255), roughness=0.18, metallic=0.72)
    m_fin = make_pbr_mat("Tuna_Fin", (255, 206, 56), roughness=0.25, metallic=0.6)
    m_eye = make_pbr_mat("Tuna_Eye", (20, 20, 26), roughness=0.1)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=14, radius=1.0)
    for v in bm.verts:
        v.co.x *= 0.36
        v.co.y *= 1.35
        v.co.z *= 0.52
    tm = bpy.data.meshes.new("Tuna_BodyM")
    bm.to_mesh(tm); bm.free()
    tbody = bpy.data.objects.new("Tuna_Body", tm)
    bpy.context.collection.objects.link(tbody)
    tbody.data.materials.append(m_back); set_smooth(tbody); tbody.parent = tuna
    add_beveled_box("Tuna_Belly", (0.58, 1.80, 0.38), (0, 0.0, -0.22), m_belly, 0.16, 3, parent=tuna)
    add_beveled_box("Tuna_TailTop", (0.08, 0.55, 0.58), (0, 1.48, 0.24), m_fin, 0.02, 2, rot=(math.radians(32), 0, 0), parent=tuna)
    add_beveled_box("Tuna_TailBot", (0.08, 0.55, 0.58), (0, 1.48, -0.24), m_fin, 0.02, 2, rot=(math.radians(-32), 0, 0), parent=tuna)
    add_beveled_box("Tuna_Dorsal", (0.08, 0.72, 0.36), (0, 0.05, 0.56), m_fin, 0.02, 2, rot=(math.radians(-18), 0, 0), parent=tuna)
    for sx in (-0.30, 0.30):
        add_cylinder(f"Tuna_Eye_{sx}", 0.10, 0.06, (sx, -0.78, 0.12), m_eye, segs=12, bevel_w=0.02, rot=(0, math.pi / 2, 0), parent=tuna)
    export_glb(tuna, os.path.join(OUT_CHAR_DIR, "king_tuna_v3.glb"))

    # 3. Gleaming Golden Speed-Wrapped Tuna Feast Bowl!
    clear_scene()
    bowl = bpy.data.objects.new("TunaBowl_v3", None)
    bpy.context.collection.objects.link(bowl)
    m_gold = make_pbr_mat("Bowl_Gold", (255, 206, 46), roughness=0.18, metallic=0.88, emission_255=(255, 198, 40), emission_strength=0.25)
    m_tuna = make_pbr_mat("Bowl_Meat", (252, 128, 114), roughness=0.45)
    m_herb = make_pbr_mat("Bowl_Herb", (84, 214, 92), roughness=0.55)
    add_cylinder("Bowl_Base", 0.42, 0.26, (0, 0, 0.13), m_gold, segs=20, bevel_w=0.05, parent=bowl)
    add_cylinder("Bowl_Feast", 0.36, 0.16, (0, 0, 0.28), m_tuna, segs=18, bevel_w=0.06, parent=bowl)
    add_beveled_box("Bowl_Garnish", (0.18, 0.18, 0.10), (0, 0, 0.38), m_herb, 0.03, 2, parent=bowl)
    export_glb(bowl, os.path.join(OUT_CHAR_DIR, "tuna_bowl_v3.glb"))


def main():
    export_gary_ep3()
    export_briggs()
    export_chloe()
    export_sterling_raincoat()
    export_rival_mayor()
    export_props()
    print("[OK] Exported complete Episode 3 3D cast & prop GLB library!")


if __name__ == "__main__":
    main()
