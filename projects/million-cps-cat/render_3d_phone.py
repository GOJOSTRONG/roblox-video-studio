#!/usr/bin/env python3
"""
High-Quality 3D Animated Roblox Plot-Twist Renderer (Pillow 3D + Roblox PBR/Bloom + Karaoke + FFmpeg).
Combines all workspace skills:
  - edge-tts-voiceover     : Pause-accurate higher-pitch voiceover + WordBoundary JSON (vo-words.json)
  - roblox-3d-graphics-sfx : Official Roblox PBR-style textures (Grass+Studs, Cobblestone, WoodPlanks,
                             Fabric, Suit, Denim, Gold Metal, Crimson Basalt), BloomEffect, SunRaysEffect,
                             ColorCorrectionEffect, and event-synced Roblox Simulator/Story SFX
  - 3d-scene-architect     : Right-handed 3D camera choreography, 3-point + rim lighting, distance fog
  - intelligent-3d-backgrounds : 5-layer atmospheric sky domes + celestial anchors + feathered panorama
  - karaoke-captions       : Container-less oversized bold display captions (Lilita One) with active-word
                             color highlight & bounce pop synced to voice word timestamps
  - onscreen-text-hygiene  : Zero camera POV HUDs, zero clue/role labels, 100% diegetic + spoken captions
"""

import argparse
import json
import math
import multiprocessing as mp
import os
import shutil
import subprocess
import sys
import time
from PIL import Image, ImageDraw, ImageFont

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
STUDIO_DIR = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
SKILLS_DIR = os.path.join(STUDIO_DIR, ".agents", "skills")
HOME_SKILLS = os.path.expanduser("~/.agents/skills")

for p in [
    os.path.join(HOME_SKILLS, "3d-scene-architect", "scripts"),
    os.path.join(HOME_SKILLS, "intelligent-3d-backgrounds", "scripts"),
    os.path.join(SKILLS_DIR, "roblox-3d-graphics-sfx", "scripts"),
    os.path.join(SKILLS_DIR, "karaoke-captions", "scripts"),
]:
    if p not in sys.path:
        sys.path.insert(0, p)

from scene3d_kit import Scene3D, rot_xyz, smoothstep, lerp
from bg_world_builder import build_world_backdrop
from roblox_textures import (
    make_stud_tile,
    make_fabric_cardigan,
    make_denim_tex,
    make_suit_tex,
    make_hoodie_tex,
    apply_roblox_post_fx,
)
from generate_roblox_sfx import render_sfx_stem
from karaoke_renderer import build_karaoke_chunks, draw_karaoke_captions

# Render crisp 720x1280 3D frames -> FFmpeg Lanczos scales cleanly to Full HD 1080x1920
RW, RH = 720, 1280
OUT_W, OUT_H = 1080, 1920
FPS = 24

SPRITE_DIR = os.path.join(PROJ_DIR, "assets", "sprites")
AUDIO_DIR = os.path.join(PROJ_DIR, "assets", "audio")
FONT_LILITA = os.path.join(STUDIO_DIR, "assets", "fonts", "LilitaOne-Regular.ttf")
BGM_GEN = os.path.join(SKILLS_DIR, "suspense-bgm-sfx", "scripts", "generate_suspense_bgm.py")
VO_WAV = os.path.join(AUDIO_DIR, "vo-timed.wav")
VO_JSON = os.path.join(AUDIO_DIR, "vo-words.json")
OUT_MP4 = os.path.join(STUDIO_DIR, "export", "shorts-9x16", "million-cps-cat.mp4")
ANDROID_COPY = "/sdcard/Download/million-cps-cat.mp4"
ANDROID_COPY_3D = "/sdcard/Download/million-cps-cat-3d.mp4"


def pick_font(candidates, size):
    for p in candidates:
        if p and os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


DISPLAY_FONTS = [FONT_LILITA, "/system/fonts/Roboto-Black.ttf", "/system/fonts/DroidSans-Bold.ttf"]
MONO_FONTS = ["/system/fonts/DroidSansMono.ttf", "/system/fonts/CutiveMono.ttf"]

F_BIG = pick_font(DISPLAY_FONTS, 44)
F_HUGE = pick_font(DISPLAY_FONTS, 60)
F_TAG = pick_font(DISPLAY_FONTS, 24)
F_SIGN_SM = pick_font(DISPLAY_FONTS, 19)
F_MONO = pick_font(MONO_FONTS, 19)
F_MONO_LG = pick_font(MONO_FONTS, 34)


def tile_pbr_slab(tile_im: Image.Image, nx: int = 4, ny: int = 4) -> Image.Image:
    """Repeat a 128x128 Roblox PBR stud tile into a large perspective-mapped floor texture."""
    tw, th = tile_im.size
    out = Image.new("RGBA", (tw * nx, th * ny))
    for iy in range(ny):
        for ix in range(nx):
            out.paste(tile_im, (ix * tw, iy * th))
    return out


def add_textured_roblox_ground(sc: Scene3D, floor_slab: Image.Image, z_far=18.0, x_half=10.0, y=0.0):
    """
    Add fine-sliced perspective-mapped Roblox PBR stud floor quads starting safely
    in front of the camera near plane (cam_z + 0.45) so near quads NEVER clip out!
    """
    z_start = sc.cam_pos[2] + 0.45
    # Slice into 2.4-unit depth strips for rock-solid near-plane stability + crisp perspective studs
    zs = []
    cur = z_start
    while cur < z_far:
        nxt = min(z_far, cur + (2.4 if cur < 6.0 else 4.0))
        zs.append((cur, nxt))
        cur = nxt
    for z0, z1 in zs:
        for x0, x1 in [(-x_half, 0.0), (0.0, x_half)]:
            pts = [(x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0)]
            sc.add_quad(pts, (80, 80, 80), outline=None, tex=floor_slab, cull=False)


# ==============================================================================
# ARTICULATED 3D ROBLOX CHARACTERS, CATS & PROPS (WITH PBR MATERIALS!)
# ==============================================================================
def draw_3d_protagonist(sc, pos, yaw, t, face_tex, cardigan_tex, denim_tex, walk=0.0, arm_raise=0.0, lean_x=0.0, tremble=0.0):
    x, y, z = pos
    if tremble > 0:
        x += math.sin(t * 56.0) * tremble
    bob = abs(math.sin(t * 7.5)) * 0.12 * walk + math.sin(t * 2.8) * 0.03
    sc.add_shadow(x, z, 0.78, y=0.02, alpha=105)

    def place(ox, oy, oz, size, col, rx=0.0, ry=0.0, rz=0.0, ftex=None, fcols=None):
        p = rot_xyz((ox, oy, oz), lean_x, yaw, 0.0)
        sc.add_box((x + p[0], y + bob + p[1], z + p[2]), size, rot=(rx + lean_x, ry + yaw, rz),
                   color=col, front_tex=ftex, face_colors=fcols)

    leg_sw = math.sin(t * 7.5) * 0.45 * walk
    # Textured Dark Charcoal Denim Jeans + Crisp White Sneakers
    place(-0.27, 0.56, 0.0, (0.46, 1.06, 0.50), (42, 46, 54), rx=leg_sw, ftex=denim_tex, fcols={"bottom": (244, 247, 252)})
    place( 0.27, 0.56, 0.0, (0.46, 1.06, 0.50), (42, 46, 54), rx=-leg_sw, ftex=denim_tex, fcols={"bottom": (244, 247, 252)})
    # Woven Blue-Checkered Cardigan Fabric Torso
    place(0.0, 1.62, 0.0, (1.06, 1.12, 0.56), (175, 208, 248), ftex=cardigan_tex)
    # Articulated Arms (offset slightly for natural R15 acting)
    l_arm_rx = -leg_sw * 0.85 - arm_raise * 2.15
    r_arm_rx =  leg_sw * 0.85 - arm_raise * 2.38
    place(-0.78, 1.60 + arm_raise * 0.35, -arm_raise * 0.25, (0.42, 1.02, 0.44), (165, 202, 245), rx=l_arm_rx, ftex=cardigan_tex)
    place( 0.78, 1.60 + arm_raise * 0.40, -arm_raise * 0.25, (0.42, 1.02, 0.44), (165, 202, 245), rx=r_arm_rx, ftex=cardigan_tex)
    # 3D Head with Real Purrfect Harvest Expression Texture + Layered Messy Hair + Chunky White Headphones
    head_yaw = math.sin(t * 1.9) * 0.05
    place(0.0, 2.58, 0.0, (0.94, 0.86, 0.86), (245, 202, 158), ry=head_yaw, ftex=face_tex)
    place(0.0, 3.04, 0.04, (1.06, 0.36, 0.98), (222, 190, 154), ry=head_yaw)
    place(-0.36, 2.86, -0.34, (0.30, 0.22, 0.24), (212, 178, 140), ry=head_yaw)
    place( 0.32, 2.88, -0.34, (0.34, 0.20, 0.24), (218, 184, 146), ry=head_yaw)
    place(-0.56, 2.58, 0.0, (0.22, 0.48, 0.44), (248, 250, 254), ry=head_yaw)
    place( 0.56, 2.58, 0.0, (0.22, 0.48, 0.44), (248, 250, 254), ry=head_yaw)
    place( 0.0,  3.20, 0.0, (1.18, 0.14, 0.22), (240, 244, 250), ry=head_yaw)


def draw_3d_mayor(sc, pos, yaw, t, face_tex, suit_tex, wood_tex, kneeling=False, hand_shake=0.0, hat_pos=None):
    x, y, z = pos
    sc.add_shadow(x, z, 0.98, y=0.02, alpha=115)

    def place(ox, oy, oz, size, col, rx=0.0, ry=0.0, rz=0.0, ftex=None):
        p = rot_xyz((ox, oy, oz), 0.0, yaw, 0.0)
        sc.add_box((x + p[0], y + p[1], z + p[2]), size, rot=(rx, ry + yaw, rz), color=col, front_tex=ftex)

    if not kneeling:
        place(-0.32, 0.65, 0.0, (0.52, 1.25, 0.54), (18, 24, 38))
        place( 0.32, 0.65, 0.0, (0.52, 1.25, 0.54), (18, 24, 38))
        place(0.0, 1.90, 0.0, (1.28, 1.32, 0.64), (28, 38, 56), ftex=suit_tex)
        sh = math.sin(t * 50.0) * hand_shake
        place(-0.92 + sh, 1.82, -0.10, (0.46, 1.15, 0.48), (28, 38, 56))
        place(-0.92 + sh, 1.16, -0.10, (0.48, 0.30, 0.50), (112, 70, 42))  # Mud-caked hand
        place( 0.92 + sh, 1.82, -0.10, (0.46, 1.15, 0.48), (28, 38, 56))
        place( 0.92 + sh, 1.16, -0.10, (0.48, 0.30, 0.50), (112, 70, 42))  # Mud-caked hand
        # WoodPlanks Farm Hoe + Metallic Blade
        place( 1.05 + sh, 1.55, -0.25, (0.15, 2.55, 0.15), (133, 77, 14), ftex=wood_tex)
        place( 1.36 + sh, 2.78, -0.25, (0.64, 0.24, 0.20), (176, 190, 208))
        # Head + Metallic Golden Top Hat
        place(0.0, 3.04, 0.0, (1.02, 0.94, 0.94), (245, 202, 158), ftex=face_tex)
        place(0.0, 3.58, 0.0, (1.44, 0.16, 1.36), (255, 206, 52))
        place(0.0, 3.98, 0.0, (0.94, 0.72, 0.90), (245, 162, 16))
        place(0.0, 3.74, 0.0, (0.98, 0.16, 0.94), (225, 36, 44))
    else:
        sh = math.sin(t * 36.0) * 0.04
        place(0.0, 0.28, 0.22, (1.28, 0.52, 1.15), (18, 24, 38))
        place(0.0, 1.18, 0.0, (1.26, 1.24, 0.64), (28, 38, 56), rx=0.22, ftex=suit_tex)
        place(-0.74, 1.10, -0.35, (0.46, 0.85, 0.46), (145, 98, 66), rx=-0.6)
        place( 0.74, 1.10, -0.35, (0.46, 0.85, 0.46), (145, 98, 66), rx=-0.6)
        place(sh, 2.18, -0.18, (1.06, 0.98, 0.98), (222, 230, 242), rx=0.18, ftex=face_tex)
        if hat_pos:
            hx, hy, hz, hrot = hat_pos
            sc.add_box((hx, hy, hz), (1.30, 0.16, 1.20), rot=(0.4, yaw + hrot, 0.8), color=(255, 206, 52))
            sc.add_box((hx + 0.18, hy + 0.26, hz), (0.86, 0.62, 0.84), rot=(0.4, yaw + hrot, 0.8), color=(245, 162, 16))


def draw_3d_rival(sc, pos, yaw, t, face_tex, hoodie_tex, laughing=False, shocked=False, tremble=0.0):
    x, y, z = pos
    if tremble > 0:
        x += math.sin(t * 50.0) * tremble
    hop = abs(math.sin(t * 8.0)) * 0.22 if laughing else 0.0
    lean = -0.28 if shocked else (0.12 if laughing else 0.0)
    sc.add_shadow(x, z, 0.78, y=0.02, alpha=100)

    def place(ox, oy, oz, size, col, rx=0.0, ftex=None):
        p = rot_xyz((ox, oy, oz), lean, yaw, 0.0)
        sc.add_box((x + p[0], y + hop + p[1], z + p[2]), size, rot=(rx + lean, yaw, 0.0), color=col, front_tex=ftex)

    place(-0.28, 0.55, 0.0, (0.46, 1.08, 0.48), (30, 27, 75))
    place( 0.28, 0.55, 0.0, (0.46, 1.08, 0.48), (30, 27, 75))
    place(0.0, 1.62, 0.0, (1.08, 1.12, 0.58), (147, 51, 234), ftex=hoodie_tex)
    r_rx = -1.35 if laughing else (-2.1 if shocked else 0.0)
    l_rx = -2.1 if shocked else 0.15
    place(-0.78, 1.62, 0.0, (0.42, 1.02, 0.44), (168, 85, 247), rx=l_rx)
    place( 0.78, 1.62, -0.22 if laughing else 0.0, (0.42, 1.02, 0.44), (168, 85, 247), rx=r_rx)
    place(0.0, 2.58, 0.0, (0.94, 0.88, 0.88), (245, 202, 158), ftex=face_tex)
    place(0.0, 3.08, 0.0, (1.02, 0.30, 0.94), (30, 27, 75))
    place(-0.30, 3.28, -0.15, (0.28, 0.26, 0.28), (30, 27, 75))
    place( 0.25, 3.30,  0.05, (0.30, 0.28, 0.28), (30, 27, 75))


def draw_3d_cat(sc, pos, scale, yaw, tilt_z, t, body_col, ear_col, face_tex, bounce=0.0, horror=False):
    x, y, z = pos
    hop = abs(math.sin(t * 4.5 + x)) * bounce
    sc.add_shadow(x, z, 0.80 * scale, y=0.02, alpha=max(35, int(110 - hop * 55)))
    s = scale

    def place(ox, oy, oz, sz, col, rx=0.0, ry=0.0, rz=0.0, ftex=None, unlit=False):
        p = rot_xyz((ox * s, oy * s, oz * s), 0.0, yaw, tilt_z)
        sc.add_box((x + p[0], y + hop + p[1], z + p[2]),
                   (sz[0] * s, sz[1] * s, sz[2] * s),
                   rot=(rx, ry + yaw, rz + tilt_z), color=col, front_tex=ftex, unlit=unlit)

    paw_y = 0.16 + (0.06 if hop > 0.15 else 0.0)
    for px in (-0.36, 0.36):
        for pz in (-0.34, 0.34):
            place(px, paw_y, pz, (0.28, 0.30, 0.28), ear_col)
    place(0.0, 0.82, 0.0, (1.28, 1.18, 1.22), body_col, ftex=face_tex, unlit=horror)
    place(-0.42, 1.54, -0.10, (0.34, 0.36, 0.26), ear_col)
    place( 0.42, 1.54, -0.10, (0.34, 0.36, 0.26), ear_col)
    wag = math.sin(t * (2.0 if horror else 7.2)) * 0.45
    place(0.0, 0.92, 0.78, (0.24, 0.68, 0.24), ear_col, rx=0.55, rz=wag)
    if not horror:
        place(0.0, 0.28, -0.66, (0.24, 0.24, 0.22), (255, 224, 66), unlit=True)


def draw_3d_egg(sc, pos, scale, yaw, tilt_z, col_main, col_band, crack_glow=False):
    x, y, z = pos
    s = scale
    sc.add_shadow(x, z, 0.68 * s, y=0.02, alpha=95)
    layers = [
        (0.28, (0.86, 0.42, 0.86), col_band),
        (0.76, (1.10, 0.62, 1.10), col_main),
        (1.26, (0.90, 0.46, 0.90), col_band),
        (1.58, (0.56, 0.26, 0.56), col_main),
    ]
    for ly, sz, col in layers:
        p = rot_xyz((0.0, ly * s, 0.0), 0.0, yaw, tilt_z)
        sc.add_box((x + p[0], y + p[1], z + p[2]),
                   (sz[0] * s, sz[1] * s, sz[2] * s),
                   rot=(0.0, yaw, tilt_z), color=col, unlit=crack_glow)
    if crack_glow:
        # Neon emissive golden fissures (triggers Roblox BloomEffect!)
        for k in range(3):
            p = rot_xyz(((-0.18 + k * 0.18) * s, (0.55 + k * 0.30) * s, -0.58 * s), 0.0, yaw, tilt_z)
            sc.add_box((x + p[0], y + p[1], z + p[2]), (0.16 * s, 0.36 * s, 0.16 * s),
                       rot=(0.0, yaw, tilt_z + 0.3), color=(255, 250, 175), unlit=True)


def draw_3d_tree(sc, x, z, wood_tex, scale=1.0):
    s = scale
    sc.add_box((x, 1.3 * s, z), (0.65 * s, 2.6 * s, 0.65 * s), color=(124, 77, 50), front_tex=wood_tex)
    sc.add_box((x, 3.1 * s, z), (2.4 * s, 1.7 * s, 2.4 * s), color=(46, 162, 68))
    sc.add_box((x, 4.2 * s, z), (1.5 * s, 1.0 * s, 1.5 * s), color=(70, 204, 92))


# ==============================================================================
# TEXTURE HELPERS
# ==============================================================================
def make_hero_face_tex(idx):
    sp = Image.open(os.path.join(SPRITE_DIR, f"mc-expr-{idx}.png")).convert("RGBA")
    return sp.crop((74, 76, 182, 148)).resize((144, 128), Image.Resampling.LANCZOS)


def make_cat_face_tex(filename):
    sp = Image.open(os.path.join(SPRITE_DIR, filename)).convert("RGBA")
    w, h = sp.size
    return sp.crop((int(w * 0.10), int(h * 0.24), int(w * 0.90), int(h * 0.84))).resize((160, 144), Image.Resampling.LANCZOS)


def make_simple_face(kind):
    im = Image.new("RGBA", (144, 128), (245, 202, 158, 255))
    if kind == "mayor_cry":
        im = Image.new("RGBA", (144, 128), (222, 230, 242, 255))
    d = ImageDraw.Draw(im)
    if kind == "mayor_tired":
        d.arc((24, 52, 58, 70), 10, 170, fill=(124, 45, 18, 195), width=4)
        d.arc((86, 52, 120, 70), 10, 170, fill=(124, 45, 18, 195), width=4)
        d.ellipse((34, 38, 50, 56), fill=(15, 23, 42, 255))
        d.ellipse((94, 38, 110, 56), fill=(15, 23, 42, 255))
        d.line((44, 92, 100, 92), fill=(15, 23, 42, 255), width=6)
        d.ellipse((116, 22, 130, 42), fill=(56, 189, 248, 255))
    elif kind == "mayor_cry":
        d.ellipse((24, 30, 60, 66), fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=4)
        d.ellipse((38, 45, 46, 53), fill=(15, 23, 42, 255))
        d.ellipse((84, 30, 120, 66), fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=4)
        d.ellipse((98, 45, 106, 53), fill=(15, 23, 42, 255))
        d.rounded_rectangle((32, 66, 52, 122), radius=8, fill=(56, 189, 248, 235))
        d.rounded_rectangle((92, 66, 112, 122), radius=8, fill=(56, 189, 248, 235))
        d.ellipse((50, 88, 94, 112), fill=(15, 23, 42, 255))
    elif kind == "rival_smug":
        d.line((24, 32, 56, 44), fill=(15, 23, 42, 255), width=6)
        d.line((120, 32, 88, 44), fill=(15, 23, 42, 255), width=6)
        d.ellipse((34, 46, 50, 62), fill=(15, 23, 42, 255))
        d.ellipse((94, 46, 110, 62), fill=(15, 23, 42, 255))
        d.chord((34, 68, 110, 112), 0, 180, fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=5)
    elif kind == "rival_shock":
        d.ellipse((24, 30, 60, 66), fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=4)
        d.ellipse((38, 44, 46, 52), fill=(15, 23, 42, 255))
        d.ellipse((84, 30, 120, 66), fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=4)
        d.ellipse((98, 44, 106, 52), fill=(15, 23, 42, 255))
        d.ellipse((52, 74, 92, 116), fill=(15, 23, 42, 255))
    return im


def make_wood_sign_tex(wood_base: Image.Image):
    """Authentic Roblox WoodPlanks signboard texture."""
    im = wood_base.resize((280, 150), Image.Resampling.LANCZOS).copy()
    d = ImageDraw.Draw(im)
    d.rectangle((4, 4, 275, 145), outline=(74, 42, 16, 255), width=8)
    d.text((140, 34), "TOWN FARM RULE", font=F_TAG, fill=(255, 226, 98, 255), anchor="mm", stroke_width=3, stroke_fill=(40, 18, 5, 255))
    d.text((140, 76), "10 CPS = 1 CROP / DAY", font=F_SIGN_SM, fill=(255, 248, 228, 255), anchor="mm", stroke_width=2, stroke_fill=(40, 18, 5, 255))
    d.text((140, 114), "KEEP THEM PURRING.", font=F_SIGN_SM, fill=(255, 188, 166, 255), anchor="mm", stroke_width=2, stroke_fill=(40, 18, 5, 255))
    return im


def draw_text(d, xy, txt, font, fill=(255, 255, 255), stroke=(0, 0, 0), sw=4, anchor="mm"):
    d.text((xy[0] + 2, xy[1] + 4), txt, font=font, fill=(0, 0, 0, 190), stroke_width=sw, stroke_fill=(0, 0, 0, 180), anchor=anchor)
    d.text(xy, txt, font=font, fill=fill, stroke_width=sw, stroke_fill=stroke, anchor=anchor)


def prepare_audio_mix(segs, duration):
    """Generate beat-synced Suspense BGM + Event-Synced Roblox SFX stem and mix cleanly with vo-timed.wav."""
    sm = {s["id"]: s for s in segs}
    sil_start = sm["drop"]["start"]
    sil_end = sm["drop"]["end"]
    t_riser = sm["s11"]["start"]
    t_decoy = sm["s13"]["start"]
    t_unease = sm["s16"]["start"]
    t_kitten = sm["r05"]["start"]
    t_feed = sm["r08"]["start"]
    callbacks = [t_feed + 0.08, t_feed + 0.85, t_feed + 1.62]

    bgm_wav = os.path.join(AUDIO_DIR, "suspense-bgm-timed.wav")
    sfx_wav = os.path.join(AUDIO_DIR, "roblox-sfx-timed.wav")
    master_wav = os.path.join(AUDIO_DIR, "master-mix-timed.wav")

    print(f"[audio 1/3] Synthesizing beat-synced suspense BGM ({duration:.2f}s)...")
    subprocess.run([
        sys.executable, BGM_GEN,
        "--out", bgm_wav,
        "--duration", f"{duration:.3f}",
        "--riser-start", f"{t_riser:.2f}",
        "--decoy-hit", f"{t_decoy:.2f}",
        "--unease-start", f"{t_unease:.2f}",
        "--silence-start", f"{sil_start:.3f}",
        "--silence-end", f"{sil_end:.3f}",
        "--boom-time", f"{sil_end + 0.04:.3f}",
        "--kitten-snap", f"{t_kitten:.2f}",
        "--callbacks", ",".join(f"{c:.2f}" for c in callbacks),
    ], check=True)

    print("[audio 2/3] Synthesizing event-synced Roblox Simulator & Horror SFX stem...")
    events = [
        {"type": "cat_purr_chime", "t": sm["s01"]["start"] + 1.4, "gain": 0.65},
        {"type": "cat_purr_chime", "t": sm["s03"]["end"] - 0.55, "gain": 0.60},
        {"type": "whoosh",         "t": sm["s04"]["start"] - 0.12, "gain": 0.55},
        {"type": "whoosh",         "t": sm["s07"]["start"] - 0.12, "gain": 0.55},
        {"type": "coin_clink",     "t": sm["s07"]["start"] + 1.35, "gain": 0.78},
        {"type": "coin_clink",     "t": sm["s08"]["start"] + 1.45, "gain": 0.72},
        {"type": "pop_5k",         "t": sm["s10"]["start"] + 1.35, "gain": 0.80},
        {"type": "gacha_spin",     "t": sm["s12"]["start"] + 0.25, "dur": max(2.2, sm["s13"]["start"] - sm["s12"]["start"] - 0.45), "gain": 0.72},
        {"type": "egg_crack",      "t": sm["s13"]["start"] - 0.35, "gain": 0.85},
        {"type": "egg_crack",      "t": sm["s13"]["start"] - 0.16, "gain": 0.90},
        {"type": "mythic_hatch",   "t": sm["s13"]["start"] + 0.03, "gain": 0.92},
        {"type": "cat_purr_chime", "t": sm["s15"]["start"] + 0.95, "gain": 0.70},
        {"type": "mayor_thud",     "t": sm["s18"]["start"] + 0.95, "gain": 0.88},
        {"type": "twist_boom",     "t": sil_end + 0.04, "gain": 0.95},
        {"type": "purr_stop",      "t": sm["r05"]["end"] - 0.70, "gain": 0.78},
        {"type": "purr_stop",      "t": sm["r07"]["start"] + 0.12, "gain": 0.82},
        {"type": "shutter_flash",  "t": callbacks[0], "gain": 0.85},
        {"type": "shutter_flash",  "t": callbacks[1], "gain": 0.85},
        {"type": "shutter_flash",  "t": callbacks[2], "gain": 0.92},
    ]
    sfx_stats = render_sfx_stem(duration, events, [(sil_start, sil_end)], sfx_wav)
    print(f"  SFX stem: {sfx_stats['events']} Roblox hits, peak {sfx_stats['peak_dbfs']} dBFS")

    print("[audio 3/3] Mastering Voiceover + Roblox SFX + Suspense BGM (-14 LUFS)...")
    subprocess.run([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-i", VO_WAV,
        "-i", bgm_wav,
        "-i", sfx_wav,
        "-filter_complex",
        (
            "[0:a]aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-14:TP=-1.5:LRA=11[vo];"
            "[1:a]aresample=48000,volume=0.36[bg];"
            "[2:a]aresample=48000,volume=0.68[sfx];"
            "[vo][bg][sfx]amix=inputs=3:duration=first:normalize=0,alimiter=limit=0.94[out]"
        ),
        "-map", "[out]", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2",
        master_wav,
    ], check=True)
    return master_wav


_WORKER_RENDER_FN = None


def _render_frame_bytes(fidx: int) -> bytes:
    return _WORKER_RENDER_FN(fidx / FPS).tobytes()


def main():
    global _WORKER_RENDER_FN
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview-sheet", help="Render 6 key 3D frames into a contact sheet PNG and exit")
    ap.add_argument("--reuse-audio", action="store_true", help="Reuse existing master-mix-timed.wav if present")
    ap.add_argument("--workers", type=int, default=6, help="Parallel render workers")
    args = ap.parse_args()

    with open(VO_JSON, encoding="utf-8") as f:
        vo_data = json.load(f)
    segs = vo_data["segments"]
    sm = {s["id"]: s for s in segs}
    total_dur = float(vo_data["duration"])

    # Exact pause-accurate story cue boundaries directly from vo-words.json!
    t_mayor = sm["s04"]["start"]
    t_plaza = sm["s07"]["start"]
    t_hatch_5k = sm["s10"]["start"]
    t_odds = sm["s11"]["start"]
    t_decoy = sm["s13"]["start"]
    t_silent_bully = sm["s16"]["start"]
    t_mayor_cry = sm["s18"]["start"]
    sil_start = sm["drop"]["start"]
    sil_end = sm["drop"]["end"]
    t_sundown = sm["r03"]["start"]
    t_kitten = sm["r05"]["start"]
    t_smile = sm["r07"]["start"]
    t_feed = sm["r08"]["start"]
    t_loop = sm["r09"]["start"]

    # Build word-synced karaoke chunks (zero container, big bold font!)
    karaoke_chunks = build_karaoke_chunks(vo_data["words"], max_words=4, max_chars=20)

    # Pre-build official Roblox PBR surface textures (4x1 aspect matches 10x2.5 world floor strips -> perfectly circular studs!)
    wood_tile = make_stud_tile(128, (148, 96, 52), mode="wood", seed=11)
    grass_slab = tile_pbr_slab(make_stud_tile(128, (74, 186, 76), mode="grass", seed=7), 4, 1)
    cobble_slab = tile_pbr_slab(make_stud_tile(128, (94, 106, 124), mode="cobble", seed=19), 4, 1)
    plaza_slab = tile_pbr_slab(make_stud_tile(128, (76, 56, 108), mode="cobble", seed=23), 4, 1)
    gold_slab = tile_pbr_slab(make_stud_tile(128, (176, 122, 28), mode="gold_metal", seed=31), 4, 1)
    dark_slab = tile_pbr_slab(make_stud_tile(128, (42, 50, 66), mode="cobble", seed=41), 4, 1)
    crimson_slab = tile_pbr_slab(make_stud_tile(128, (46, 12, 18), mode="crimson_void", seed=53), 4, 1)

    cardigan_tex = make_fabric_cardigan(128)
    denim_tex = make_denim_tex(96)
    suit_tex = make_suit_tex(128)
    hoodie_tex = make_hoodie_tex(128)
    sign_tex = make_wood_sign_tex(wood_tile)

    hero_faces = [make_hero_face_tex(i) for i in range(7)]
    cat_pink_tex = make_cat_face_tex("cat-pink.png")
    cat_gold_tex = make_cat_face_tex("cat-gold.png")
    cat_gal_tex = make_cat_face_tex("cat-galaxy.png")
    cat_hor_tex = make_cat_face_tex("cat-galaxy-horror.png")
    mayor_tired = make_simple_face("mayor_tired")
    mayor_cry = make_simple_face("mayor_cry")
    rival_smug = make_simple_face("rival_smug")
    rival_shock = make_simple_face("rival_shock")

    logo_sp = Image.open(os.path.join(SPRITE_DIR, "logo.png")).convert("RGBA")
    logo_sp = logo_sp.resize((330, int(330 * logo_sp.height / logo_sp.width)), Image.Resampling.LANCZOS)
    pano_path = os.path.join(SPRITE_DIR, "town-bg.png")

    # Pre-bake intelligent 5-layer atmospheric sky domes & horizons once for blazing speed!
    bg_day = build_world_backdrop("roblox_sunny_farm", RW, RH, t=1.2, pan_x=0.0, panorama_path=pano_path)
    bg_mayor = build_world_backdrop("roblox_royal_plaza", RW, RH, t=1.5, pan_x=0.1)
    bg_plaza = build_world_backdrop("cyberpunk_neon_alley", RW, RH, t=2.0, pan_x=0.0)
    bg_gold = build_world_backdrop("gacha_golden_sanctuary", RW, RH, t=1.0, pan_x=0.0)
    bg_cold = build_world_backdrop("starlight_forest", RW, RH, t=1.0, pan_x=0.0)
    bg_crimson = build_world_backdrop("crimson_horror_void", RW, RH, t=1.5, pan_x=0.0)
    bg_black = Image.new("RGBA", (RW, RH), (4, 5, 8, 255))

    def render_frame(t: float) -> Image.Image:
        # ==============================================================
        # SCENE 1 (0 -> t_mayor): PURRFECT HARVEST 3D SUNNY FARM + SIGN + CATS
        # ==============================================================
        if t < t_mayor:
            frame = bg_day.copy()
            prog = t / max(0.1, t_mayor)
            cam_x = -2.2 + prog * 3.8
            cam_y = 3.7 - prog * 0.75
            cam_z = -7.6 + prog * 1.4
            sc = Scene3D(RW, RH, (cam_x, cam_y, cam_z), (0.0, 1.45, 2.2), fov_deg=48, preset="cozy_daylight")
            add_textured_roblox_ground(sc, grass_slab)

            draw_3d_tree(sc, -5.2, 8.8, wood_tile, 1.1)
            draw_3d_tree(sc,  5.4, 9.2, wood_tile, 1.2)
            for wi in range(4):
                sway = math.sin(t * 3.0 + wi) * 0.08
                wx = -3.6 + wi * 0.65
                sc.add_box((wx, 0.55, 1.5), (0.34, 1.1, 0.34), rot=(0, 0, sway), color=(245, 184, 46))
                sc.add_box((wx, 1.18, 1.5), (0.38, 0.28, 0.38), rot=(0, 0, sway), color=(255, 232, 108))

            # Physical 3D WoodPlanks Town Farm Rule Signboard
            sc.add_box((-2.5, 1.1, 4.2), (0.28, 2.2, 0.28), color=(110, 68, 32), front_tex=wood_tile)
            sc.add_box((-2.5, 2.65, 4.2), (2.75, 1.48, 0.28), rot=(0, 0.26, 0), color=(146, 94, 48), front_tex=sign_tex)

            hx = -0.65 + math.sin(t * 1.15) * 0.52
            draw_3d_protagonist(sc, (hx, 0.0, 2.4), yaw=0.24, t=t, face_tex=hero_faces[0],
                                cardigan_tex=cardigan_tex, denim_tex=denim_tex, walk=1.0)
            draw_3d_cat(sc, (1.55, 0.0, 2.1), 0.95, yaw=-0.35 + math.sin(t * 1.6) * 0.25, tilt_z=0.0, t=t,
                        body_col=(255, 132, 186), ear_col=(244, 92, 160), face_tex=cat_pink_tex, bounce=0.65)
            draw_3d_cat(sc, (3.1, 0.0, 3.6), 0.90, yaw=-0.55 + math.cos(t * 1.4) * 0.25, tilt_z=0.0, t=t + 0.5,
                        body_col=(251, 191, 36), ear_col=(217, 119, 6), face_tex=cat_gold_tex, bounce=0.55)
            sc.add_particles(t, count=14, seed=17, bounds=(-4.5, 4.5, 0.8, 5.5, 0.5, 7.5), color=(255, 182, 210), size=0.14, rise_speed=-0.65)
            sc.render(frame)

            if t < 3.4:
                frame.paste(logo_sp, (RW // 2 - logo_sp.width // 2, 95), logo_sp)
            if 1.0 < t < 4.5:
                d = ImageDraw.Draw(frame, "RGBA")
                draw_text(d, (515, int(680 - (t - 1.0) * 32)), "+10 CPS!", F_BIG, (255, 232, 72), (120, 53, 15), 4)

            rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.42, bloom_threshold=205, bloom_radius=12,
                                       contrast=1.07, saturation=1.14, vignette_strength=0.15, sun_rays=True)

        # ==============================================================
        # SCENE 2 (t_mayor -> t_plaza): 3D 100,000 CPS MAYOR + SHAKING MUDDY HANDS
        # ==============================================================
        elif t < t_plaza:
            lt = t - t_mayor
            prog = lt / max(0.1, t_plaza - t_mayor)
            frame = bg_mayor.copy()
            if prog < 0.54:
                p = smoothstep(0.0, 1.0, prog / 0.54)
                cam_pos = (1.5 - p * 1.5, 1.9 + p * 0.55, -7.2 + p * 1.5)
                target = (0.0, 2.1, 2.2)
            else:
                p = smoothstep(0.0, 1.0, (prog - 0.54) / 0.46)
                cam_pos = (-p * 0.45, 2.2 - p * 0.72, -5.7 + p * 2.15)
                target = (0.35 * p, 1.50 - p * 0.25, 2.2)

            sc = Scene3D(RW, RH, cam_pos, target, fov_deg=46, preset="golden_heroic")
            add_textured_roblox_ground(sc, cobble_slab)
            shake = 0.08 if prog > 0.42 else 0.02
            draw_3d_mayor(sc, (0.0, 0.0, 2.4), yaw=0.05, t=t, face_tex=mayor_tired, suit_tex=suit_tex,
                          wood_tex=wood_tile, kneeling=False, hand_shake=shake)
            draw_3d_cat(sc, (2.3, 0.8 + math.sin(t * 2.5) * 0.22, 2.8), 1.05, yaw=-0.4 + math.sin(t) * 0.2,
                        tilt_z=0.0, t=t, body_col=(251, 191, 36), ear_col=(217, 119, 6), face_tex=cat_gold_tex, bounce=0.0)
            bow = min(0.68, lt * 0.45)
            for vx, vcol in [(-2.6, (16, 185, 129)), (2.8, (14, 165, 233))]:
                sc.add_box((vx, 0.5, 1.2), (0.8, 1.0, 0.5), color=(30, 41, 59))
                sc.add_box((vx, 1.4, 1.0 - bow * 0.3), (0.9, 1.0, 0.5), rot=(bow, 0, 0), color=vcol)
                sc.add_box((vx, 2.15 - bow * 0.35, 0.7 - bow * 0.5), (0.78, 0.78, 0.78), rot=(bow, 0, 0), color=(245, 202, 158))
            sc.add_particles(t, count=14, seed=29, bounds=(-4.0, 4.0, 0.6, 5.2, 0.8, 7.5), color=(255, 224, 128), size=0.12, rise_speed=0.5)
            sc.render(frame)

            # Clean diegetic floating Roblox stat header (no heavy clutter)
            d = ImageDraw.Draw(frame, "RGBA")
            draw_text(d, (360, 145), "MAYOR", F_TAG, (253, 230, 138), (20, 14, 8), 4)
            draw_text(d, (360, 196), "100,000 CPS", F_HUGE, (255, 224, 72), (110, 44, 6), 6)

            rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.52, bloom_threshold=195, bloom_radius=14,
                                       contrast=1.10, saturation=1.08, vignette_strength=0.28, sun_rays=True)

        # ==============================================================
        # SCENE 3 (t_plaza -> t_decoy): 10TH BIRTHDAY EGG PLAZA (RARE vs 1G COMMON!)
        # ==============================================================
        elif t < t_decoy:
            lt = t - t_plaza
            frame = bg_plaza.copy()
            if lt < 2.8:
                cam_pos = (0.0, 3.2, -8.5 + lt * 0.3)
                target = (0.0, 1.6, 2.2)
            elif t < t_odds:
                p = smoothstep(0.0, 1.0, (lt - 2.8) / 1.4)
                cam_pos = (-2.0 * p, 2.3, -6.2)
                target = (-1.5 * p, 1.8, 2.2)
            else:
                p = smoothstep(0.0, 1.0, (t - t_odds) / 1.1)
                push = smoothstep(0.0, 1.0, (t - t_odds) / max(0.5, t_decoy - t_odds))
                cam_pos = (-2.0 + 4.0 * p + math.sin(t * 2.5) * 0.30 * push, 2.2 - 0.35 * push, -6.2 + 2.4 * push)
                target = (-1.5 + 3.4 * p, 1.55, 2.2)

            sc = Scene3D(RW, RH, cam_pos, target, fov_deg=48, preset="neon_plaza")
            add_textured_roblox_ground(sc, plaza_slab)
            # Textured Roblox Pedestals
            sc.add_box((-1.9, 0.35, 2.2), (2.4, 0.7, 2.2), color=(126, 34, 206), front_tex=hoodie_tex)
            sc.add_box(( 1.9, 0.35, 2.2), (2.4, 0.7, 2.2), color=(92, 84, 78), front_tex=wood_tile)

            draw_3d_rival(sc, (-2.6, 0.7, 2.5), yaw=0.35, t=t, face_tex=rival_smug, hoodie_tex=hoodie_tex, laughing=True)
            if t < t_hatch_5k + 0.6:
                draw_3d_egg(sc, (-1.1, 1.15 + math.sin(t * 4.0) * 0.16, 1.9), 0.78, yaw=t * 1.9, tilt_z=0.0,
                            col_main=(208, 148, 255), col_band=(138, 43, 226))
                for si in range(5):
                    ang = t * 2.8 + si * (2 * math.pi / 5.0)
                    sc.add_box((-1.1 + math.cos(ang) * 1.05, 1.7 + math.sin(ang * 2) * 0.25, 1.9 + math.sin(ang) * 1.05),
                               (0.22, 0.22, 0.22), rot=(ang, ang, 0), color=(255, 236, 98), unlit=True)
            else:
                draw_3d_cat(sc, (-1.1, 0.72, 1.9), 0.85, yaw=0.25 + math.sin(t * 2) * 0.2, tilt_z=0.0, t=t,
                            body_col=(255, 132, 186), ear_col=(244, 92, 160), face_tex=cat_pink_tex, bounce=0.48)

            face_idx = 2 if t >= t_odds else 1
            draw_3d_protagonist(sc, (2.6, 0.7, 2.5), yaw=-0.35, t=t, face_tex=hero_faces[face_idx],
                                cardigan_tex=cardigan_tex, denim_tex=denim_tex, walk=0.0,
                                lean_x=0.10 if face_idx == 1 else 0.0, tremble=0.035 if face_idx == 2 else 0.0)
            egg_tilt, egg_glow, egg_sc = 0.0, False, 0.74
            if t >= t_odds:
                ep = smoothstep(0.0, 1.0, (t - t_odds) / max(0.3, t_decoy - t_odds))
                egg_tilt = math.sin(t * 38.0) * (0.14 + 0.36 * ep)
                egg_sc = 0.74 + 0.28 * ep
                egg_glow = ep > 0.30
            draw_3d_egg(sc, (1.2, 0.72, 1.9), egg_sc, yaw=t * (0.8 + (4.5 if egg_glow else 0.0)),
                        tilt_z=egg_tilt, col_main=(214, 211, 209), col_band=(120, 113, 108), crack_glow=egg_glow)
            sc.render(frame)

            d = ImageDraw.Draw(frame, "RGBA")
            if t < t_odds:
                draw_text(d, (360, 150), "10TH BIRTHDAY EGG CEREMONY", F_TAG, (255, 224, 90), (45, 16, 75), 4)
            else:
                draw_text(d, (360, 152), "1 IN 1,000,000,000,000", F_BIG, (255, 232, 82), (120, 48, 8), 5)

            rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.68, bloom_threshold=185, bloom_radius=16,
                                       contrast=1.12, saturation=1.18, vignette_strength=0.28)

        # ==============================================================
        # SCENE 4 (t_decoy -> sil_start): 1,000,000 CPS EXPLOSION -> MAYOR CRIES!
        # ==============================================================
        elif t < sil_start:
            lt = t - t_decoy
            if t < t_mayor_cry + 0.45:
                frame = bg_gold.copy()
                orbit = lt * 0.55
                sh = math.sin(lt * 64.0) * 0.26 if lt < 0.5 else 0.0
                cam_pos = (math.sin(orbit) * 2.2 + sh, 2.5, -6.8 + math.cos(orbit) * 0.7)
                sc = Scene3D(RW, RH, cam_pos, (0.0, 2.0, 2.2), fov_deg=50, preset="gacha_climax")
                add_textured_roblox_ground(sc, gold_slab)

                # Neon Sky-Piercing Golden Roblox Beam!
                sc.add_box((0.0, 4.2, 3.6), (2.4, 10.0, 0.35), color=(255, 252, 210), outline=None, unlit=True)

                # Exploding 3D Eggshell Shards!
                if lt < 2.6:
                    for k in range(20):
                        ang = k * (2 * math.pi / 20.0)
                        rad = 0.8 + lt * (3.3 + (k % 3) * 0.8)
                        vy = 2.2 + lt * (2.6 - (k % 4) * 0.5) - 2.4 * lt * lt
                        if vy > 0.1:
                            col = (255, 245, 148) if k % 2 == 0 else (238, 236, 234)
                            sc.add_box((math.cos(ang) * rad, vy, 2.0 + math.sin(ang) * rad),
                                       (0.28, 0.28, 0.28), rot=(lt * 7 + k, lt * 5, k), color=col, unlit=True)

                gal_y = 1.6 + math.sin(lt * 3.2) * 0.25
                draw_3d_cat(sc, (0.0, gal_y, 2.2), 1.38, yaw=math.sin(lt * 1.4) * 0.55, tilt_z=0.0, t=t,
                            body_col=(49, 46, 129), ear_col=(56, 208, 255), face_tex=cat_gal_tex, bounce=0.0, horror=False)
                for si in range(6):
                    ang = lt * 3.2 + si * (math.pi / 3.0)
                    sc.add_box((math.cos(ang) * 1.9, gal_y + 0.9 + math.sin(ang * 2) * 0.3, 2.2 + math.sin(ang) * 1.9),
                               (0.26, 0.26, 0.26), rot=(ang, ang * 1.4, 0), color=(255, 240, 102), unlit=True)

                draw_3d_rival(sc, (-2.6, 0.0, 2.4), yaw=0.45, t=t, face_tex=rival_shock, hoodie_tex=hoodie_tex, shocked=True)
                f_idx = 4 if t >= t_silent_bully else 3
                draw_3d_protagonist(sc, (2.5, 0.0, 2.2), yaw=-0.45, t=t, face_tex=hero_faces[f_idx],
                                    cardigan_tex=cardigan_tex, denim_tex=denim_tex, walk=0.0,
                                    arm_raise=1.0 if f_idx == 3 else 0.35)
                sc.render(frame)

                d = ImageDraw.Draw(frame, "RGBA")
                draw_text(d, (360, 175), "1,000,000 CPS", F_HUGE, (255, 236, 92), (140, 56, 6), 6)

                rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.95, bloom_threshold=175, bloom_radius=18,
                                           contrast=1.14, saturation=1.22, vignette_strength=0.18, sun_rays=True)
                if lt < 0.38:
                    rgb = Image.blend(rgb, Image.new("RGB", (RW, RH), (255, 255, 255)), max(0.0, 1.0 - lt / 0.38))
            else:
                # Mayor Collapses onto Knees in Tears (Cold Shock Mood!)
                mt = t - (t_mayor_cry + 0.45)
                frame = bg_cold.copy()
                cam_pos = (0.4 - mt * 0.14, 2.0 - min(0.4, mt * 0.14), -5.6 + min(1.5, mt * 0.55))
                sc = Scene3D(RW, RH, cam_pos, (0.0, 1.4, 2.2), fov_deg=46, preset="cold_unease")
                add_textured_roblox_ground(sc, dark_slab)
                hat_y = 0.25 + abs(math.sin(mt * 5.0)) * max(0.0, 0.9 - mt * 0.52)
                draw_3d_mayor(sc, (0.0, 0.0, 2.2), yaw=0.05, t=t, face_tex=mayor_cry, suit_tex=suit_tex,
                              wood_tex=wood_tile, kneeling=True, hat_pos=(1.1 + min(1.0, mt * 0.55), hat_y, 1.6, mt * 2.5))
                draw_3d_protagonist(sc, (2.4, 0.0, 3.6), yaw=-0.55, t=t, face_tex=hero_faces[5],
                                    cardigan_tex=cardigan_tex, denim_tex=denim_tex)
                sc.render(frame)
                rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.30, bloom_threshold=210, bloom_radius=12,
                                           contrast=1.18, saturation=0.72, vignette_strength=0.40)

        # ==============================================================
        # SCENE 5 (sil_start -> sil_end): 0.65s PITCH-BLACK HARD SILENCE DROP
        # ==============================================================
        elif t < sil_end:
            frame = bg_black.copy()
            d = ImageDraw.Draw(frame, "RGBA")
            lt = t - sil_start
            sc_e = 1.0 + lt * 0.08
            rx, ry = int(76 * sc_e), int(44 * sc_e)
            d.ellipse((230 - rx, 580 - ry, 230 + rx, 580 + ry), fill=(241, 245, 249, 255), outline=(0, 0, 0, 255), width=6)
            d.ellipse((222, 572, 238, 588), fill=(2, 6, 23, 255))
            d.ellipse((490 - rx, 580 - ry, 490 + rx, 580 + ry), fill=(241, 245, 249, 255), outline=(0, 0, 0, 255), width=6)
            d.ellipse((482, 572, 498, 588), fill=(2, 6, 23, 255))
            rgb = frame.convert("RGB")

        # ==============================================================
        # SCENE 6 (sil_end -> total_dur): CRIMSON HORROR TWIST + PREDATOR CAT + 3D VISUAL FLASHES
        # ==============================================================
        else:
            lt = t - sil_end
            frame = bg_crimson.copy()

            if t < t_kitten:
                cam_pos = (math.sin(lt * 0.7) * 0.75, 2.2, -6.4 + lt * 0.15)
                sc = Scene3D(RW, RH, cam_pos, (0.0, 1.75, 2.5), fov_deg=48, preset="crimson_horror")
                add_textured_roblox_ground(sc, crimson_slab)
                sc.add_particles(t, count=18, seed=71, bounds=(-4.2, 4.2, 0.2, 6.2, 1.5, 8.0), color=(255, 68, 68), size=0.14, rise_speed=1.35)
                draw_3d_mayor(sc, (-1.4, 0.0, 2.6), yaw=0.35, t=t, face_tex=mayor_cry, suit_tex=suit_tex, wood_tex=wood_tile, kneeling=True)
                draw_3d_protagonist(sc, (1.5, 0.0, 2.6), yaw=-0.35, t=t, face_tex=hero_faces[6],
                                    cardigan_tex=cardigan_tex, denim_tex=denim_tex, tremble=0.055)
                sc.render(frame)

                if t >= t_sundown:
                    d = ImageDraw.Draw(frame, "RGBA")
                    secs_left = max(42, 59 - int(t - t_sundown))
                    draw_text(d, (360, 155), "100,000 CROPS NEEDED", F_BIG, (255, 206, 206), (130, 14, 24), 5)
                    draw_text(d, (360, 212), f"SUNDOWN  00:59:{secs_left:02d}", F_MONO_LG, (255, 58, 68), (20, 4, 8), 4)

                rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.78, bloom_threshold=165, bloom_radius=16,
                                           contrast=1.22, saturation=1.12, vignette_strength=0.45)
                if lt < 0.35:
                    rgb = Image.blend(rgb, Image.new("RGB", (RW, RH), (225, 28, 38)), max(0.0, 0.72 * (1.0 - lt / 0.35)))

            elif t < t_feed or t >= t_loop:
                kt = t - t_kitten
                is_horror = t >= t_smile - 0.15
                sh = math.sin(t * 62.0) * (0.15 if is_horror else 0.0)
                cat_z = 2.6 - min(2.3, max(0.0, kt - 2.4) * 0.52)
                sc = Scene3D(RW, RH, (sh, 1.9 + math.sin(t * 1.2) * 0.08, -4.6), (0.0, 1.6, cat_z), fov_deg=50, preset="crimson_horror")
                add_textured_roblox_ground(sc, crimson_slab)
                sc.add_particles(t, count=22, seed=83, bounds=(-4.0, 4.0, 0.2, 6.2, 1.0, 7.5), color=(255, 62, 68), size=0.15, rise_speed=1.7)
                draw_3d_rival(sc, (-2.3, 0.0, 3.8), yaw=0.35, t=t, face_tex=rival_shock, hoodie_tex=hoodie_tex, shocked=True, tremble=0.08)
                draw_3d_protagonist(sc, (2.3, 0.0, 3.5), yaw=-0.35, t=t, face_tex=hero_faces[6],
                                    cardigan_tex=cardigan_tex, denim_tex=denim_tex, walk=0.3, lean_x=-0.12, tremble=0.07)

                turn_yaw = max(0.0, 0.65 - kt * 0.24)
                tilt = min(0.24, max(0.0, (kt - 1.4) * 0.12))
                cat_sc = 1.48 + min(0.56, max(0.0, kt - 2.6) * 0.16)
                if not is_horror:
                    draw_3d_cat(sc, (0.0, 0.25, cat_z), cat_sc, yaw=turn_yaw, tilt_z=tilt, t=t,
                                body_col=(49, 46, 129), ear_col=(56, 208, 255), face_tex=cat_gal_tex, bounce=0.0, horror=False)
                else:
                    draw_3d_cat(sc, (0.0, 0.25, cat_z), cat_sc, yaw=0.0, tilt_z=tilt, t=t,
                                body_col=(108, 12, 26), ear_col=(255, 48, 62), face_tex=cat_hor_tex, bounce=0.0, horror=True)
                sc.render(frame)
                rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.92, bloom_threshold=155, bloom_radius=18,
                                           contrast=1.24, saturation=1.18, vignette_strength=0.46)

            else:
                # 3x PURE VISUAL 3D CALLBACK FLASHES (Zero meta-text labels — pure cinema!)
                ft = t - t_feed
                if ft < 0.80:
                    # Flash 1: Tight Crimson Zoom on Physical 3D Town Farm Rule Signboard!
                    sc = Scene3D(RW, RH, (-1.8, 2.65, 1.2), (-2.5, 2.65, 4.2), fov_deg=44, preset="crimson_horror")
                    add_textured_roblox_ground(sc, crimson_slab)
                    sc.add_box((-2.5, 1.1, 4.2), (0.28, 2.2, 0.28), color=(110, 68, 32), front_tex=wood_tile)
                    sc.add_box((-2.5, 2.65, 4.2), (2.75, 1.48, 0.28), rot=(0, 0.15, 0), color=(146, 94, 48), front_tex=sign_tex)
                    sc.render(frame)
                elif ft < 1.60:
                    # Flash 2: Tight Crimson Zoom on Mayor's Shaking Muddy Hands & Farm Hoe!
                    sc = Scene3D(RW, RH, (0.15, 1.45, -1.6), (0.25, 1.35, 2.4), fov_deg=42, preset="crimson_horror")
                    add_textured_roblox_ground(sc, crimson_slab)
                    draw_3d_mayor(sc, (0.0, 0.0, 2.4), yaw=0.04, t=t, face_tex=mayor_tired, suit_tex=suit_tex,
                                  wood_tex=wood_tile, kneeling=False, hand_shake=0.11)
                    sc.render(frame)
                else:
                    # Flash 3: Extreme Close-Up of Smiling Crimson 1,000,000 CPS Predator Cat!
                    sc = Scene3D(RW, RH, (0.0, 1.5, -2.5), (0.0, 1.4, 1.4), fov_deg=48, preset="crimson_horror")
                    add_textured_roblox_ground(sc, crimson_slab)
                    draw_3d_cat(sc, (0.0, 0.2, 1.4), 1.95, yaw=0.0, tilt_z=0.18, t=t,
                                body_col=(108, 12, 26), ear_col=(255, 48, 62), face_tex=cat_hor_tex, bounce=0.0, horror=True)
                    sc.render(frame)
                rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.95, bloom_threshold=160, bloom_radius=18,
                                           contrast=1.28, saturation=1.15, tint_rgb=(255, 180, 185), vignette_strength=0.52)

        # ==============================================================
        # CONTAINER-LESS BIG BOLD KARAOKE CAPTIONS (SYNCED TO VOICE WORDS!)
        # ==============================================================
        rgba_final = rgb.convert("RGBA")
        draw_karaoke_captions(
            rgba_final,
            t,
            karaoke_chunks,
            y_center=int(RH * 0.77),
            font_size=56,
            font_path=FONT_LILITA,
            upper=True,
        )
        return rgba_final.convert("RGB")

    # Quick 6-frame inspection mode
    if args.preview_sheet:
        sample_ts = [1.3, t_mayor + 5.0, t_odds + 2.8, t_decoy + 2.2, t_sundown + 1.2, t_smile + 0.35]
        sheet = Image.new("RGB", (360 * 3, 640 * 2), (10, 12, 18))
        for idx, ts in enumerate(sample_ts):
            im = render_frame(ts).resize((360, 640), Image.Resampling.LANCZOS)
            sheet.paste(im, ((idx % 3) * 360, (idx // 3) * 640))
        sheet.save(args.preview_sheet)
        print(f"[ok] Saved 3D preview sheet -> {args.preview_sheet} (dur={total_dur:.2f}s, sil={sil_start:.2f}..{sil_end:.2f}s)")
        return

    # Full HD Parallel Render
    t0 = time.time()
    master_wav = os.path.join(AUDIO_DIR, "master-mix-timed.wav")
    if args.reuse_audio and os.path.exists(master_wav) and os.path.getsize(master_wav) > 100000:
        print(f"[audio] Reusing pre-mixed {master_wav}")
    else:
        master_wav = prepare_audio_mix(segs, total_dur)
    total_frames = int(round(total_dur * FPS))
    os.makedirs(os.path.dirname(OUT_MP4), exist_ok=True)
    n_workers = max(1, min(args.workers, os.cpu_count() or 1))
    print(f"[render] Rendering {total_frames} high-quality 3D Roblox frames on {n_workers} CPU cores ({RW}x{RH} -> {OUT_W}x{OUT_H} @ {FPS}fps)...")

    proc = subprocess.Popen([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{RW}x{RH}", "-r", str(FPS), "-i", "pipe:0",
        "-i", master_wav,
        "-map", "0:v:0", "-map", "1:a:0",
        "-vf", f"scale={OUT_W}:{OUT_H}:flags=lanczos",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
        "-shortest", "-movflags", "+faststart",
        OUT_MP4,
    ], stdin=subprocess.PIPE)

    # Pre-warm caches before fork so every worker inherits cached vignette & sunrays overlays!
    _ = render_frame(0.0)
    _WORKER_RENDER_FN = render_frame
    ctx = mp.get_context("fork")
    with ctx.Pool(processes=n_workers) as pool:
        for fidx, raw in enumerate(pool.imap(_render_frame_bytes, range(total_frames), chunksize=12)):
            proc.stdin.write(raw)
            if fidx % 200 == 0:
                print(f"  rendered {fidx}/{total_frames} frames ({int(100 * fidx / total_frames)}%)...", flush=True)

    proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise SystemExit(f"ffmpeg failed with exit code {rc}")

    for dest in (ANDROID_COPY, ANDROID_COPY_3D):
        try:
            shutil.copy2(OUT_MP4, dest)
            print(f"[ok] Copied to {dest}")
        except Exception as e:
            print(f"[warn] Copy to {dest} failed: {e}")

    print(f"[DONE] Rendered {OUT_MP4} ({os.path.getsize(OUT_MP4)/(1024*1024):.2f} MB) in {time.time()-t0:.1f}s!")


if __name__ == "__main__":
    main()
