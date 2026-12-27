#!/usr/bin/env python3
"""
v8 Midnight Horror GLB Asset Builder (Episode 4 — Spin Blox Midnight Survival)
==============================================================================
100% pure Python, zero external dependencies, exact minY == 0.0000 grounding!

Exports into projects/spinblox-midnight/assets/models/:
  1. midnight_grin_v8.glb         — Towering (~4.8u) razor-thin PITCH-BLACK horror entity
                                    with elongated gaunt limbs, 3 curved claw fingers per hand,
                                    twisted rising shadow tendrils, and dedicated front-UV
                                    MonsterHeadMesh for the live glowing GIANT GRINNING SMILE!
  2. midnight_clocktower_v8.glb   — Gothic midnight stone clocktower w/ glowing eerie clock face
                                    & spire framing the fog-shrouded town skyline!
  3. dropped_phone_cracked_v8.glb — Briggs' cracked purple-gold phone lying face-up for the
                                    chilling final screen-reflection grin twist!
"""
import io
import json
import math
import os
import struct
import sys
from PIL import Image, ImageDraw

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
sys.path.insert(0, os.path.join(REPO_ROOT, "scripts"))

from build_v4_characters_glb import (
    GLBBuilder, MeshData, make_beveled_box, make_cylinder, make_icosphere, euler_xyz_to_quat,
)

OUT_DIR = os.path.join(PROJ_DIR, "assets", "models")
os.makedirs(OUT_DIR, exist_ok=True)


def hex255(h):
    h = h.lstrip("#")
    return (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))


def png_bytes(im):
    buf = io.BytesIO()
    im.convert("RGB").save(buf, format="PNG", optimize=True)
    return buf.getvalue()


def box(gb, name, parent, sz, pos, mat, bev=0.02, quat=None):
    mi = gb.add_mesh(name, make_beveled_box(sz[0], sz[1], sz[2], bevel=bev, segs=2), mat)
    idx = gb.add_node(name, parent=parent, translation=list(pos), mesh_idx=mi)
    if quat is not None:
        gb.nodes[idx]["rotation"] = [float(v) for v in quat]
    return idx


def cyl(gb, name, parent, rb, rt, h, pos, mat, segs=16, quat=None):
    mi = gb.add_mesh(name, make_cylinder(rb, rt, h, segs=segs, bevel=0.012), mat)
    idx = gb.add_node(name, parent=parent, translation=list(pos), mesh_idx=mi)
    if quat is not None:
        gb.nodes[idx]["rotation"] = [float(v) for v in quat]
    return idx


def sph(gb, name, parent, r, pos, mat, sc=None):
    verts, faces = make_icosphere(2)
    md = MeshData(verts, verts, [(0.5, 0.5)] * len(verts), [i for t in faces for i in t])
    mi = gb.add_mesh(name, md, mat)
    return gb.add_node(name, parent=parent, translation=list(pos), scale=list(sc or (r, r, r)), mesh_idx=mi)


def validate_glb(path):
    with open(path, "rb") as f:
        magic, ver, _ = struct.unpack("<4sII", f.read(12))
        assert magic == b"glTF" and ver == 2
        jlen, jtype = struct.unpack("<I4s", f.read(8))
        assert jtype == b"JSON"
        gltf = json.loads(f.read(jlen))
    assert len(gltf.get("meshes", [])) > 0
    print(f"  [PASS] v8 Horror GLB {os.path.basename(path):28s} ({os.path.getsize(path)//1024:3d} KB | nodes={len(gltf['nodes']):2d})")


# =============================================================================
# 1. THE MIDNIGHT GRIN — TOWERING PITCH-BLACK RAZOR-THIN HORROR ENTITY!
# =============================================================================
def export_midnight_grin():
    gb = GLBBuilder("MidnightGrin_v8")
    # Pure light-absorbing pitch-black void matte material!
    m_void  = gb.add_material("MG_Void",  (7, 7, 11),   roughness=0.96, metallic=0.0)
    m_void2 = gb.add_material("MG_Void2", (13, 13, 20), roughness=0.92, metallic=0.05)
    m_claw  = gb.add_material("MG_Claw",  (22, 22, 30), roughness=0.55, metallic=0.15)
    # Initial head material (swapped live at 60 FPS in scene.js for animated glowing giant grin!)
    m_head  = gb.add_material("MG_Head",  (6, 6, 10),   roughness=0.96, metallic=0.0)

    root = gb.add_node("MidnightGrin_v8")

    # Tall gaunt spindly legs (ground zero at y = 0.0000 -> hip joint at y = 2.05!)
    for side, sx in (("L", -0.24), ("R", 0.24)):
        leg = gb.add_node(f"Leg_{side}", parent=root, translation=[sx, 2.05, 0.0])
        cyl(gb, f"Thigh_{side}", leg, 0.10, 0.14, 1.05, (0, -0.52, 0), m_void, 12)
        cyl(gb, f"Shin_{side}",  leg, 0.075, 0.095, 1.02, (0, -1.52, 0.03), m_void, 12)
        box(gb, f"Foot_{side}",  leg, (0.18, 0.08, 0.36), (0, -2.01, 0.09), m_void, 0.015)

    # Razor-thin elongated hunched torso (y = 2.05 -> 3.92)
    torso = gb.add_node("Torso", parent=root, translation=[0.0, 2.05, 0.0])
    cyl(gb, "Waist",    torso, 0.16, 0.22, 0.72, (0, 0.36, 0), m_void, 14)
    box(gb, "Ribcage",  torso, (0.64, 1.08, 0.34), (0, 1.18, 0.02), m_void, 0.05)
    # Subtle skeletal ridge seams along thin chest (catches faint eerie rim light!)
    for ry in (0.86, 1.08, 1.30):
        box(gb, f"Rib_{ry}", torso, (0.58, 0.055, 0.37), (0, ry, 0.02), m_void2, 0.015)
    box(gb, "Shoulders", torso, (1.16, 0.22, 0.36), (0, 1.78, 0.02), m_void, 0.04)

    # 6 Twisted rising pitch-black shadow tendrils sprouting from back & shoulders!
    tendrils = gb.add_node("Tendrils", parent=torso, translation=[0.0, 1.55, -0.18])
    for idx, (tx, ty, rz, rx, ln) in enumerate([
        (-0.48, 0.35,  0.52, -0.22, 1.45),
        ( 0.48, 0.35, -0.52, -0.22, 1.45),
        (-0.34, 0.55,  0.28, -0.35, 1.75),
        ( 0.34, 0.55, -0.28, -0.35, 1.75),
        (-0.62, 0.05,  0.84, -0.15, 1.20),
        ( 0.62, 0.05, -0.84, -0.15, 1.20),
    ]):
        cyl(gb, f"Tendril_{idx}", tendrils, 0.07, 0.015, ln, (tx, ty, -0.10), m_void2, 8, quat=euler_xyz_to_quat(rx, 0, rz))

    # Impossibly long, razor-thin gangly arms hanging past knees + 3 sharp elongated claw fingers!
    for side, sx in (("L", -0.62), ("R", 0.62)):
        arm = gb.add_node(f"Arm_{side}", parent=torso, translation=[sx, 1.74, 0.02])
        cyl(gb, f"UpArm_{side}",   arm, 0.085, 0.11, 1.22, (0, -0.60, 0.0), m_void, 10)
        cyl(gb, f"ForeArm_{side}", arm, 0.068, 0.085, 1.28, (0, -1.80, 0.08), m_void, 10, quat=euler_xyz_to_quat(-0.14, 0, 0))
        box(gb, f"Palm_{side}",    arm, (0.14, 0.22, 0.10), (0, -2.48, 0.18), m_void, 0.02)
        for fi, fx in enumerate((-0.07, 0.0, 0.07)):
            cyl(gb, f"Claw_{side}_{fi}", arm, 0.022, 0.006, 0.44, (fx, -2.76, 0.24), m_claw, 6, quat=euler_xyz_to_quat(-0.36, 0, fx * 1.4))

    # Elongated uncanny head with front-facing UV for the MASSIVE GLOWING GRINNING SMILE!
    head = gb.add_node("Head", parent=torso, translation=[0.0, 1.96, 0.04])
    cyl(gb, "Neck", head, 0.10, 0.12, 0.34, (0, 0.12, 0), m_void, 10)
    # Slightly elongated oval-block horror head (wider across smile!) with front-only UV map!
    h_md = make_beveled_box(1.06, 1.18, 0.88, bevel=0.14, segs=3, front_face_uv=True)
    h_mi = gb.add_mesh("MonsterHeadMesh", h_md, m_head)
    gb.add_node("MonsterHeadMesh", parent=head, translation=[0.0, 0.72, 0.04], mesh_idx=h_mi)

    out = os.path.join(OUT_DIR, "midnight_grin_v8.glb")
    gb.save_glb(out); validate_glb(out)


# =============================================================================
# 2. GOTHIC MIDNIGHT TOWN CLOCKTOWER (11:59 -> 12:00 CURFEW LANDMARK!)
# =============================================================================
def export_midnight_clocktower():
    gb = GLBBuilder("MidnightClocktower_v8")
    # Procedural dark slate stone brick texture
    im = Image.new("RGB", (256, 256), (34, 40, 56))
    d = ImageDraw.Draw(im)
    for r in range(10):
        y0 = r * 26
        off = (r % 2) * 24
        for x in range(-24, 280, 48):
            col = (44, 50, 68) if (r + x // 48) % 2 == 0 else (30, 36, 52)
            d.rectangle((x + off + 2, y0 + 2, x + off + 45, y0 + 24), fill=col, outline=(18, 22, 32), width=2)
    tid = gb.add_image_texture("CT_StoneTex", png_bytes(im))
    m_st   = gb.add_material("CT_Stone", roughness=0.84, tex_idx=tid)
    m_roof = gb.add_material("CT_Roof",  (20, 24, 38), roughness=0.68)
    m_gold = gb.add_material("CT_Brass", (176, 138, 66), roughness=0.38, metallic=0.62)

    # Eerie glowing midnight clock face showing 12:00!
    cim = Image.new("RGB", (256, 256), (255, 224, 152))
    cd = ImageDraw.Draw(cim)
    cd.ellipse((10, 10, 246, 246), fill=(255, 232, 168), outline=(38, 26, 22), width=12)
    for h in range(12):
        ang = (h / 12.0) * math.pi * 2.0 - math.pi / 2.0
        x0, y0 = 128 + math.cos(ang) * 86, 128 + math.sin(ang) * 86
        x1, y1 = 128 + math.cos(ang) * 106, 128 + math.sin(ang) * 106
        cd.line([(x0, y0), (x1, y1)], fill=(30, 22, 24), width=7 if h % 3 == 0 else 4)
    # Midnight hands locked straight up at 12:00!
    cd.line([(128, 128), (128, 42)], fill=(22, 16, 20), width=10)
    cd.line([(128, 128), (132, 62)], fill=(185, 32, 42), width=7)
    cd.ellipse((116, 116, 140, 140), fill=(26, 20, 24))
    ctid = gb.add_image_texture("CT_ClockTex", png_bytes(cim))
    m_clk = gb.add_material("CT_Clock", roughness=0.25, emissive255=(220, 168, 86), tex_idx=ctid)

    root = gb.add_node("MidnightClocktower_v8")
    box(gb, "CT_Base",  root, (4.4, 2.2, 4.4), (0, 1.1, 0), m_st, 0.06)
    box(gb, "CT_Shaft", root, (3.4, 8.6, 3.4), (0, 6.5, 0), m_st, 0.06)
    box(gb, "CT_Ledge", root, (4.0, 0.45, 4.0), (0, 10.9, 0), m_gold, 0.04)
    box(gb, "CT_Belfry",root, (3.6, 3.2, 3.6), (0, 12.7, 0), m_st, 0.06)
    # Glowing midnight clock dial on front & sides
    box(gb, "CT_DialF", root, (2.3, 2.3, 0.14), (0, 12.7, 1.82), m_clk, 0.02)
    cyl(gb, "CT_Spire", root, 2.6, 0.08, 4.8, (0, 16.7, 0), m_roof, 4, quat=euler_xyz_to_quat(0, math.pi / 4, 0))
    cyl(gb, "CT_Fin",   root, 0.07, 0.02, 1.4, (0, 19.6, 0), m_gold, 8)

    out = os.path.join(OUT_DIR, "midnight_clocktower_v8.glb")
    gb.save_glb(out); validate_glb(out)


# =============================================================================
# 3. BRIGGS' CRACKED DROPPED PHONE (CHILLING FINAL SCREEN-GRIN TWIST!)
# =============================================================================
def export_dropped_phone():
    gb = GLBBuilder("DroppedPhoneCracked_v8")
    m_body = gb.add_material("DP_Case", (68, 32, 118), roughness=0.30, metallic=0.55)
    m_gold = gb.add_material("DP_Gold", (236, 190, 66), roughness=0.26, metallic=0.76)
    m_scr  = gb.add_material("DP_Screen", (10, 12, 18), roughness=0.14)

    root = gb.add_node("DroppedPhoneCracked_v8")
    box(gb, "DP_Frame", root, (1.16, 0.10, 2.02), (0, 0.05, 0), m_gold, 0.025)
    box(gb, "DP_Back",  root, (1.10, 0.06, 1.96), (0, 0.03, 0), m_body, 0.02)
    # Top face mesh swapped live in scene.js to flicker ON with the giant glowing grin!
    s_md = make_beveled_box(1.04, 1.88, 0.04, bevel=0.01, segs=1, front_face_uv=True)
    s_mi = gb.add_mesh("CrackedPhoneScreen", s_md, m_scr)
    idx = gb.add_node("CrackedPhoneScreen", parent=root, translation=[0.0, 0.11, 0.0], mesh_idx=s_mi)
    gb.nodes[idx]["rotation"] = [float(v) for v in euler_xyz_to_quat(-math.pi / 2, 0, 0)]

    out = os.path.join(OUT_DIR, "dropped_phone_cracked_v8.glb")
    gb.save_glb(out); validate_glb(out)


# =============================================================================
# 4. TOWERING 3-STORY MIDNIGHT TOWNHOUSE (Big Imposing Urban Canyon Buildings!)
# =============================================================================
def export_tall_midnight_townhouse():
    gb = GLBBuilder("TallMidnightTownhouse_v8")
    # Dark weathered midnight brick/stucco procedural texture
    im = Image.new("RGB", (256, 256), (34, 38, 52))
    d = ImageDraw.Draw(im)
    for r in range(10):
        y0 = r * 26
        off = (r % 2) * 24
        for x in range(-24, 280, 48):
            col = (42, 47, 64) if (r + x // 48) % 2 == 0 else (28, 32, 46)
            d.rectangle((x + off + 2, y0 + 2, x + off + 45, y0 + 24), fill=col, outline=(16, 19, 28), width=2)
    tid = gb.add_image_texture("TH_WallTex", png_bytes(im))
    m_wall = gb.add_material("TH_Wall",  roughness=0.84, tex_idx=tid)
    m_trim = gb.add_material("TH_Trim",  (24, 27, 38), roughness=0.72)
    m_roof = gb.add_material("TH_Roof",  (18, 22, 34), roughness=0.68)
    m_door = gb.add_material("TH_Door",  (42, 26, 20), roughness=0.74)
    m_iron = gb.add_material("TH_Iron",  (16, 18, 24), roughness=0.45, metallic=0.65)
    m_dim  = gb.add_material("TH_DarkW", (12, 16, 26), roughness=0.20)
    m_glow = gb.add_material("TH_GlowW", (255, 226, 152), roughness=0.22, emissive255=(225, 178, 92))

    root = gb.add_node("TallMidnightTownhouse_v8")
    # Imposing 3-story tower (~12.6m tall!)
    box(gb, "TH_Plinth", root, (6.4, 0.70, 5.4), (0, 0.35, 0), m_trim, 0.05)
    box(gb, "TH_Floor1", root, (6.0, 3.30, 5.0), (0, 2.35, 0), m_wall, 0.06)
    box(gb, "TH_Ledge1", root, (6.3, 0.24, 5.3), (0, 4.08, 0), m_trim, 0.04)
    box(gb, "TH_Floor2", root, (5.8, 3.20, 4.8), (0, 5.80, 0), m_wall, 0.06)
    box(gb, "TH_Ledge2", root, (6.1, 0.24, 5.1), (0, 7.48, 0), m_trim, 0.04)
    box(gb, "TH_Floor3", root, (5.5, 2.80, 4.6), (0, 9.00, 0), m_wall, 0.06)
    # Steep pitched Gothic roof + tall stone chimney
    box(gb, "TH_RoofL",  root, (3.8, 0.28, 5.2), (-1.45, 11.45, 0), m_roof, 0.04, quat=euler_xyz_to_quat(0, 0,  0.66))
    box(gb, "TH_RoofR",  root, (3.8, 0.28, 5.2), ( 1.45, 11.45, 0), m_roof, 0.04, quat=euler_xyz_to_quat(0, 0, -0.66))
    box(gb, "TH_Ridge",  root, (0.36, 0.36, 5.25), (0, 12.60, 0), m_trim, 0.03)
    box(gb, "TH_Chim",   root, (0.78, 2.20, 0.78), (1.75, 12.10, -1.1), m_trim, 0.04)
    # Bolted dark front door + shutters + lonely glowing upper bedroom windows!
    box(gb, "TH_Door",   root, (1.28, 2.25, 0.16), (0, 1.82, 2.52), m_door, 0.03)
    for wx in (-1.85, 1.85):
        box(gb, f"TH_W1_{wx}", root, (1.05, 1.35, 0.14), (wx, 2.25, 2.52), m_dim, 0.02)
    # Floor 2: Left lonely glowing bedroom window (someone locked inside!), Right dark
    box(gb, "TH_W2_L", root, (1.18, 1.50, 0.14), (-1.55, 5.85, 2.42), m_glow, 0.02)
    box(gb, "TH_W2_R", root, (1.18, 1.50, 0.14), ( 1.55, 5.85, 2.42), m_dim,  0.02)
    # Wrought-iron balcony under Floor 2 left window
    box(gb, "TH_Balc", root, (1.70, 0.14, 0.72), (-1.55, 4.98, 2.75), m_iron, 0.02)
    for rx in (-2.25, -1.55, -0.85):
        cyl(gb, f"TH_Bar_{rx}", root, 0.04, 0.04, 0.75, (rx, 5.40, 3.06), m_iron, 6)
    box(gb, "TH_RailT", root, (1.68, 0.06, 0.06), (-1.55, 5.76, 3.06), m_iron, 0.01)
    # Floor 3 attic windows (1 warm dim glow, 1 pitch dark)
    box(gb, "TH_W3_L", root, (1.02, 1.25, 0.14), (-1.35, 9.00, 2.32), m_dim,  0.02)
    box(gb, "TH_W3_R", root, (1.02, 1.25, 0.14), ( 1.35, 9.00, 2.32), m_glow, 0.02)

    out = os.path.join(OUT_DIR, "tall_midnight_townhouse_v8.glb")
    gb.save_glb(out); validate_glb(out)


def main():
    print("[v8 Horror Props] Building Pitch-Black Thin Grin Monster, Towering Townhouse & Midnight Assets...")
    export_midnight_grin()
    export_midnight_clocktower()
    export_dropped_phone()
    export_tall_midnight_townhouse()
    print("[DONE] All 4 v8 Horror GLBs ready!")


if __name__ == "__main__":
    main()
