#!/usr/bin/env python3
"""
Upgraded High-Quality 3D Roblox "In This Town" Story Renderer (v2 — Gary Edition).
Integrates the newly installed roblox-shorts-skill-suite + roblox-in-this-town + workspace skills:
  - Real photographic PBR surface textures from roblox-shorts-skill-suite/template/textures/
    (grass.jpg, cobble.jpg, brick.jpg, planks.jpg, wood.jpg, stone.jpg, shingle.jpg, fabric.jpg)
  - Real transparent high-res photo trees (island_tree_01, fir_a, fir_b) as 3D depth billboards
  - 5 distinct bustling 3D locations with full architecture (barn, Town Hall clocktower, festive
    market booths with striped awnings, golden cosmic arena, sunlit mega-farm)
  - 4 named articulated 3D Roblox characters (Gary with 7 real Purrfect Harvest faces + Golden Mayor
    Top Hat, Briggs in purple streetwear, Chloe with glasses & CPS scanner tablet, Mayor Sterling
    with rusty hoe & cool retirement sunglasses) + 6 reacting background townspeople
  - Fast 1.2-1.8s sub-shot camera cuts (wide -> medium -> tight close-up / prop insert), zero frozen shots
  - Real studio SFX WAV kit (whoosh-1/2/3, pop, ting, snap, break, hit, drop, camera, click) mixed
    with Roblox simulator SFX, suspense-to-triumph BGM, and exact 0.55s silence drop
  - Higher-pitch pause-accurate Edge TTS voiceover (+22Hz) + container-less big Lilita One karaoke captions
  - 100% onscreen-text-hygiene compliant (zero camera POV / clue / role labels)
"""

import argparse
import array
import json
import math
import multiprocessing as mp
import os
import shutil
import subprocess
import sys
import time
import wave
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFont

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
STUDIO_DIR = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
SKILLS_DIR = os.path.join(STUDIO_DIR, ".agents", "skills")
HOME_SKILLS = os.path.expanduser("~/.agents/skills")
SUITE_TPL = os.path.join(SKILLS_DIR, "roblox-shorts-skill-suite", "template")
SUITE_TEX = os.path.join(SUITE_TPL, "textures")
SUITE_TREES = os.path.join(SUITE_TEX, "trees")
SUITE_SFX = os.path.join(SUITE_TPL, "audio", "sfx-kit")

for p in [
    os.path.join(SKILLS_DIR, "3d-scene-architect", "scripts"),
    os.path.join(SKILLS_DIR, "intelligent-3d-backgrounds", "scripts"),
    os.path.join(SKILLS_DIR, "roblox-3d-graphics-sfx", "scripts"),
    os.path.join(SKILLS_DIR, "karaoke-captions", "scripts"),
    os.path.join(HOME_SKILLS, "3d-scene-architect", "scripts"),
    os.path.join(HOME_SKILLS, "intelligent-3d-backgrounds", "scripts"),
]:
    if os.path.isdir(p) and p not in sys.path:
        sys.path.insert(0, p)

from scene3d_kit import Scene3D, rot_xyz, smoothstep, lerp, seeded_float
from bg_world_builder import build_world_backdrop
from roblox_textures import (
    make_fabric_cardigan,
    make_denim_tex,
    make_suit_tex,
    make_hoodie_tex,
    apply_roblox_post_fx,
)
from generate_roblox_sfx import render_sfx_stem
from karaoke_renderer import build_karaoke_chunks, draw_karaoke_captions

RW, RH = 720, 1280
OUT_W, OUT_H = 1080, 1920
FPS = 24
SR = 48000

SPRITE_DIR = os.path.join(PROJ_DIR, "assets", "sprites")
AUDIO_DIR = os.path.join(PROJ_DIR, "assets", "audio")
FONT_LILITA = os.path.join(STUDIO_DIR, "assets", "fonts", "LilitaOne-Regular.ttf")
BGM_GEN = os.path.join(SKILLS_DIR, "suspense-bgm-sfx", "scripts", "generate_suspense_bgm.py")
VO_WAV = os.path.join(AUDIO_DIR, "vo-timed-v2.wav")
VO_JSON = os.path.join(AUDIO_DIR, "vo-words-v2.json")
OUT_MP4 = os.path.join(STUDIO_DIR, "export", "shorts-9x16", "million-cps-cat.mp4")
ANDROID_COPY = "/sdcard/Download/million-cps-cat.mp4"
ANDROID_COPY_V2 = "/sdcard/Download/million-cps-cat-gary-3d.mp4"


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
F_HUGE = pick_font(DISPLAY_FONTS, 62)
F_TAG = pick_font(DISPLAY_FONTS, 24)
F_SIGN_SM = pick_font(DISPLAY_FONTS, 18)
F_MONO = pick_font(MONO_FONTS, 18)


# ==============================================================================
# REAL PHOTOGRAPHIC PBR TEXTURE LOADER (FROM ROBLOX-SHORTS-SKILL-SUITE!)
# ==============================================================================
def load_suite_tex(filename, size=(128, 128), tint_rgb=None, add_studs=False, brightness=1.0, sat=1.0):
    p = os.path.join(SUITE_TEX, filename)
    im = Image.open(p).convert("RGB").resize(size, Image.Resampling.LANCZOS)
    if abs(sat - 1.0) > 0.02:
        im = ImageEnhance.Color(im).enhance(sat)
    if abs(brightness - 1.0) > 0.02:
        im = ImageEnhance.Brightness(im).enhance(brightness)
    if tint_rgb is not None:
        t_im = Image.new("RGB", size, tint_rgb)
        im = Image.blend(im, ImageChops.multiply(im, t_im), 0.55)
    rgba = im.convert("RGBA")
    if add_studs:
        d = ImageDraw.Draw(rgba, "RGBA")
        w, h = size
        step = w // 2
        rad = int(w * 0.13)
        for sy in (step // 2, step + step // 2):
            for sx in (step // 2, step + step // 2):
                d.ellipse((sx - rad + 2, sy - rad + 2, sx + rad + 2, sy + rad + 2), fill=(0, 0, 0, 48))
                d.ellipse((sx - rad, sy - rad, sx + rad, sy + rad), fill=(255, 255, 255, 26), outline=(255, 255, 255, 78), width=2)
    return rgba


def tile_slab(tile_im: Image.Image, nx: int = 4, ny: int = 1) -> Image.Image:
    tw, th = tile_im.size
    out = Image.new("RGBA", (tw * nx, th * ny))
    for iy in range(ny):
        for ix in range(nx):
            out.paste(tile_im, (ix * tw, iy * th))
    return out


def add_textured_ground(sc: Scene3D, floor_slab: Image.Image, z_far=20.0, x_half=11.0, y=0.0):
    z_start = sc.cam_pos[2] + 0.45
    zs = []
    cur = z_start
    while cur < z_far:
        nxt = min(z_far, cur + (2.5 if cur < 7.0 else 4.5))
        zs.append((cur, nxt))
        cur = nxt
    for z0, z1 in zs:
        for x0, x1 in [(-x_half, 0.0), (0.0, x_half)]:
            pts = [(x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0)]
            sc.add_quad(pts, (90, 90, 90), outline=None, tex=floor_slab, cull=False)


def add_photo_tree(sc: Scene3D, tree_im: Image.Image, x: float, z: float, world_h: float = 6.2):
    """Place a real photographic Roblox tree billboard into the Z-sorted 3D scene."""
    pr = sc.project((x, world_h * 0.48, z))
    if pr is None:
        return
    sx, sy, cz = pr
    if cz < 1.2:
        return
    px_h = max(12, int(round((world_h / cz) * sc.focal)))
    px_w = max(12, int(round(px_h * (tree_im.width / max(1, tree_im.height)))))
    if px_w > RW * 2.2 or px_h > RH * 2.2:
        return
    sc.add_shadow(x, z, world_h * 0.24, y=0.02, alpha=70)
    sc.items.append((cz, "billboard", (sx, sy, px_w, px_h, tree_im)))


def render_scene_with_billboards(sc: Scene3D, frame_rgba: Image.Image):
    """Render standard 3D polygons/textures plus Z-sorted photo tree billboards."""
    sc.items.sort(key=lambda item: item[0], reverse=True)
    from scene3d_kit import solve_perspective
    d = ImageDraw.Draw(frame_rgba, "RGBA")
    for _, kind, payload in sc.items:
        if kind == "poly":
            pts, col, outline = payload
            d.polygon(pts, fill=col + (255,), outline=(outline + (255,)) if outline else None)
        elif kind == "shadow":
            pts, alpha = payload
            d.polygon(pts, fill=(8, 12, 20, alpha))
        elif kind == "tex":
            dst_pts, tex_im = payload
            xs = [p[0] for p in dst_pts]
            ys = [p[1] for p in dst_pts]
            min_x = max(0, int(math.floor(min(xs))))
            min_y = max(0, int(math.floor(min(ys))))
            max_x = min(sc.w, int(math.ceil(max(xs))))
            max_y = min(sc.h, int(math.ceil(max(ys))))
            bw, bh = max_x - min_x, max_y - min_y
            if bw < 4 or bh < 4:
                continue
            local_dst = [(px - min_x, py - min_y) for px, py in dst_pts]
            tw, th = tex_im.size
            coeffs = solve_perspective([(0, 0), (tw, 0), (tw, th), (0, th)], local_dst)
            if coeffs:
                warped = tex_im.transform((bw, bh), Image.Transform.PERSPECTIVE, coeffs, Image.Resampling.BILINEAR)
                frame_rgba.paste(warped, (min_x, min_y), warped)
        elif kind == "billboard":
            sx, sy, pw, ph, sp = payload
            rs = sp.resize((pw, ph), Image.Resampling.BILINEAR)
            frame_rgba.paste(rs, (int(round(sx - pw * 0.5)), int(round(sy - ph * 0.5))), rs)


# ==============================================================================
# ARCHITECTURAL 3D ROBLOX SET PIECES (HOUSES, BARN, TOWN HALL, MARKET BOOTHS)
# ==============================================================================
def draw_3d_house(sc, x, z, w, h, d, wall_tex, roof_tex, yaw=0.0, accent=(255, 232, 145)):
    sc.add_box((x, h * 0.5, z), (w, h, d), rot=(0, yaw, 0), color=(185, 110, 95), front_tex=wall_tex)
    # Pitched shingled roof pyramid
    sc.add_pyramid((x, h, z), w + 0.6, h * 0.48, d + 0.6, rot_y=yaw, color=(112, 62, 52))
    # Glowing windows + doorway
    for wx in (-w * 0.28, w * 0.28):
        p = rot_xyz((wx, h * 0.62, -d * 0.52), 0, yaw, 0)
        sc.add_box((x + p[0], p[1], z + p[2]), (w * 0.22, h * 0.24, 0.12), rot=(0, yaw, 0), color=accent, unlit=True)
    dp = rot_xyz((0.0, h * 0.22, -d * 0.52), 0, yaw, 0)
    sc.add_box((x + dp[0], dp[1], z + dp[2]), (w * 0.24, h * 0.44, 0.14), rot=(0, yaw, 0), color=(92, 54, 30))


def draw_3d_town_hall(sc, x, z, brick_tex, stone_tex, clock_tex):
    # Grand stone steps + brick main hall + 4 white Roman pillars + clocktower spire!
    sc.add_box((x, 0.3, z - 2.6), (9.6, 0.6, 2.2), color=(165, 170, 178), front_tex=stone_tex)
    sc.add_box((x, 3.2, z), (9.2, 5.6, 4.6), color=(158, 86, 72), front_tex=brick_tex)
    for px in (-3.6, -1.4, 1.4, 3.6):
        sc.add_box((x + px, 3.0, z - 2.3), (0.55, 5.2, 0.55), color=(238, 242, 248))
    # Pediment + Clocktower
    sc.add_box((x, 6.2, z - 0.3), (9.8, 0.65, 5.2), color=(226, 232, 240))
    sc.add_box((x, 8.2, z), (3.4, 3.6, 3.4), color=(168, 92, 76), front_tex=brick_tex)
    sc.add_box((x, 8.4, z - 1.75), (2.1, 2.1, 0.16), color=(255, 250, 230), front_tex=clock_tex, unlit=True)
    sc.add_pyramid((x, 10.0, z), 3.8, 2.2, 3.8, color=(212, 168, 42))


def draw_3d_market_booth(sc, x, z, planks_tex, awning_col=(220, 48, 56), plaque_tex=None):
    # Wooden booth counter + two poles + striped awning + optional fine-print plaque!
    sc.add_box((x, 0.72, z), (3.1, 1.44, 1.65), color=(146, 94, 48), front_tex=planks_tex)
    sc.add_box((x, 1.48, z), (3.3, 0.14, 1.85), color=(184, 128, 72))
    for px in (-1.42, 1.42):
        sc.add_box((x + px, 2.35, z - 0.68), (0.16, 2.2, 0.16), color=(112, 68, 32))
        sc.add_box((x + px, 2.35, z + 0.68), (0.16, 2.2, 0.16), color=(112, 68, 32))
    # Awning roof
    sc.add_box((x, 3.55, z), (3.5, 0.42, 2.15), rot=(0.14, 0, 0), color=awning_col)
    sc.add_box((x, 3.57, z - 0.02), (1.15, 0.44, 2.18), rot=(0.14, 0, 0), color=(252, 250, 245))
    if plaque_tex is not None:
        sc.add_box((x, 0.74, z - 0.86), (2.2, 0.96, 0.08), color=(120, 74, 34), front_tex=plaque_tex)


def draw_3d_fence(sc, x0, x1, z, wood_tex):
    cx = (x0 + x1) * 0.5
    ln = abs(x1 - x0)
    sc.add_box((cx, 0.85, z), (ln, 0.16, 0.12), color=(146, 96, 52), front_tex=wood_tex)
    sc.add_box((cx, 0.42, z), (ln, 0.16, 0.12), color=(146, 96, 52), front_tex=wood_tex)
    steps = max(2, int(ln / 1.4) + 1)
    for i in range(steps):
        px = lerp(x0, x1, i / max(1, steps - 1))
        sc.add_box((px, 0.60, z), (0.18, 1.2, 0.18), color=(118, 72, 34))


def add_3d_spike(sc, base_pos, w, h, d, rot=(0.0, 0.0, 0.0), parent_rot=(0.0, 0.0, 0.0), tip_offset=(0.0, 0.0),
                 color=(220, 190, 150), front_inner_col=None, outline=(52, 36, 24), unlit=False):
    """3D pointed pyramid/hair-tuft/cat-ear with local rot followed by parent (lean, yaw, tilt) rot."""
    hx, hz = w * 0.5, d * 0.5
    rx, ry, rz = rot
    prx, pry, prz = parent_rot
    bx, by, bz = base_pos
    b_local = [(-hx, 0.0, -hz), (hx, 0.0, -hz), (hx, 0.0, hz), (-hx, 0.0, hz)]
    apex_local = (tip_offset[0], h, tip_offset[1])

    def xf(p):
        rp = rot_xyz(p, rx, ry, rz)
        if prx or pry or prz:
            rp = rot_xyz(rp, prx, pry, prz)
        return (bx + rp[0], by + rp[1], bz + rp[2])

    base = [xf(p) for p in b_local]
    apex = xf(apex_local)
    for i in range(4):
        p0, p1 = base[i], base[(i + 1) % 4]
        sc.add_tri([apex, p1, p0], color, outline=outline, unlit=unlit)

    if front_inner_col is not None:
        # Bright inset triangular inner ear resting just in front of the outer ear face
        ihx = hx * 0.56
        in_p0 = xf((-ihx, h * 0.14, -hz - 0.018))
        in_p1 = xf(( ihx, h * 0.14, -hz - 0.018))
        in_ap = xf((tip_offset[0] * 0.72, h * 0.78, tip_offset[1] * 0.72 - hz * 0.25 - 0.018))
        sc.add_tri([in_ap, in_p1, in_p0], front_inner_col, outline=None, unlit=True)


def add_local_box(sc, center, size, local_rot=(0.0, 0.0, 0.0), parent_rot=(0.0, 0.0, 0.0),
                  color=(248, 251, 255), outline=(84, 96, 118), unlit=False):
    """3D box rotated in local space FIRST, then by parent yaw/lean (keeps arched headphones locked to head!)."""
    hx, hy, hz = size[0] * 0.5, size[1] * 0.5, size[2] * 0.5
    rx, ry, rz = local_rot
    prx, pry, prz = parent_rot
    cx, cy, cz = center
    local_v = [
        (-hx, -hy, -hz), (hx, -hy, -hz), (hx, hy, -hz), (-hx, hy, -hz),
        (-hx, -hy,  hz), (hx, -hy,  hz), (hx, hy,  hz), (-hx, hy,  hz),
    ]
    verts = []
    for lv in local_v:
        rv = rot_xyz(lv, rx, ry, rz)
        if prx or pry or prz:
            rv = rot_xyz(rv, prx, pry, prz)
        verts.append((rv[0] + cx, rv[1] + cy, rv[2] + cz))
    faces = [
        (3, 2, 1, 0), (6, 7, 4, 5), (7, 3, 0, 4),
        (2, 6, 5, 1), (7, 6, 2, 3), (0, 1, 5, 4),
    ]
    for idxs in faces:
        sc.add_quad([verts[i] for i in idxs], color, outline=outline, unlit=unlit)


# ==============================================================================
# 4 NAMED ARTICULATED 3D CHARACTERS + LIVING CROWD CITIZENS
# ==============================================================================
def draw_3d_gary(sc, pos, yaw, t, face_tex, cardigan_tex, denim_tex,
                 walk=0.0, arm_raise=0.0, lean_x=0.0, tremble=0.0,
                 wear_mayor_hat=False, hold_hoe=False, hold_coin=False):
    """Gary: Fluffy layered sandy-blonde anime hair, crisp rounded white headphones, checkered cardigan, denim!"""
    x, y, z = pos
    if tremble > 0:
        x += math.sin(t * 56.0) * tremble
    bob = abs(math.sin(t * 7.5)) * 0.12 * walk + math.sin(t * 2.8) * 0.03
    sc.add_shadow(x, z, 0.78, y=0.02, alpha=105)

    def place(ox, oy, oz, size, col, rx=0.0, ry=0.0, rz=0.0, ftex=None, fcols=None, unlit=False, outline=(20, 18, 22)):
        p = rot_xyz((ox, oy, oz), lean_x, yaw, 0.0)
        sc.add_box((x + p[0], y + bob + p[1], z + p[2]), size, rot=(rx + lean_x, ry + yaw, rz),
                   color=col, front_tex=ftex, face_colors=fcols, unlit=unlit, outline=outline)

    def place_spike(ox, oy, oz, w, h, d, rx=0.0, ry=0.0, rz=0.0, tip_off=(0.0, 0.0),
                    col=(236, 204, 166), unlit=False, outline=(88, 58, 36)):
        p = rot_xyz((ox, oy, oz), lean_x, yaw + ry, 0.0)
        add_3d_spike(sc, (x + p[0], y + bob + p[1], z + p[2]), w, h, d,
                     rot=(rx, 0.0, rz), parent_rot=(lean_x, yaw + ry, 0.0), tip_offset=tip_off,
                     color=col, outline=outline, unlit=unlit)

    def place_hp(ox, oy, oz, size, col, rx=0.0, ry=0.0, rz=0.0, outline=(84, 96, 118), unlit=True):
        p = rot_xyz((ox, oy, oz), lean_x, yaw + ry, 0.0)
        add_local_box(sc, (x + p[0], y + bob + p[1], z + p[2]), size,
                      local_rot=(rx, 0.0, rz), parent_rot=(lean_x, yaw + ry, 0.0),
                      color=col, outline=outline, unlit=unlit)

    leg_sw = math.sin(t * 7.5) * 0.45 * walk
    place(-0.27, 0.56, 0.0, (0.46, 1.06, 0.50), (42, 46, 54), rx=leg_sw, ftex=denim_tex, fcols={"bottom": (244, 247, 252)})
    place( 0.27, 0.56, 0.0, (0.46, 1.06, 0.50), (42, 46, 54), rx=-leg_sw, ftex=denim_tex, fcols={"bottom": (244, 247, 252)})
    place(0.0, 1.62, 0.0, (1.06, 1.12, 0.56), (175, 208, 248), ftex=cardigan_tex)

    l_rx = -leg_sw * 0.85 - arm_raise * 2.15
    r_rx =  leg_sw * 0.85 - (1.2 if (hold_hoe or hold_coin) else arm_raise * 2.38)
    place(-0.78, 1.60 + arm_raise * 0.32, -arm_raise * 0.22, (0.42, 1.02, 0.44), (165, 202, 245), rx=l_rx, ftex=cardigan_tex)
    place( 0.78, 1.60 + arm_raise * 0.36, -0.25 if (hold_hoe or hold_coin) else -arm_raise * 0.22,
           (0.42, 1.02, 0.44), (165, 202, 245), rx=r_rx, ftex=cardigan_tex)

    if hold_coin:
        place(0.84, 1.82, -0.82, (0.36, 0.36, 0.12), (255, 214, 52), ry=t * 3.0, unlit=True)
    if hold_hoe:
        # Giant gleaming Golden Mayor Hoe!
        place(0.95, 1.85, -0.70, (0.16, 2.75, 0.16), (250, 204, 21), unlit=True)
        place(1.30, 3.18, -0.70, (0.76, 0.28, 0.22), (255, 240, 128), unlit=True)

    hy = math.sin(t * 1.9) * 0.04
    # Head base with real Purrfect Harvest face sprite
    place(0.0, 2.58, 0.0, (0.94, 0.86, 0.86), (245, 202, 158), ry=hy, ftex=face_tex)

    # --- FLUFFY MESSY SANDY-BLONDE ANIME HAIR (color-matched to Purrfect Harvest MC reference!) ---
    hair_main = (242, 208, 170)
    hair_warm = (224, 184, 142)
    hair_hi   = (252, 226, 194)
    hair_back = (206, 166, 124)
    hair_out  = (112, 74, 44)

    # Rounded fluffy crown dome + lush back hair (warm sandy blonde, never muddy gray!)
    place(0.0, 2.98, 0.08, (1.02, 0.28, 0.94), hair_main, ry=hy, outline=hair_out, unlit=True)
    place(0.0, 3.14, 0.08, (0.82, 0.18, 0.78), hair_hi,   ry=hy, outline=hair_out, unlit=True)
    place(0.0, 2.66, 0.45, (1.00, 0.76, 0.22), hair_back, ry=hy, outline=hair_out, unlit=True)
    # Soft side-temple hair framing the face behind the headphone earcups
    place(-0.48, 2.74, 0.14, (0.18, 0.44, 0.58), hair_warm, ry=hy, outline=hair_out, unlit=True)
    place( 0.48, 2.74, 0.14, (0.18, 0.44, 0.58), hair_warm, ry=hy, outline=hair_out, unlit=True)

    # 5 Airy Feathered Pointed Anime Bangs draping above Gary's eyes (zero eye coverage!)
    bang_specs = [
        (-0.37, 3.04, -0.43, 0.24, 0.26, 0.14, 0.14,  0.24, hair_warm),
        (-0.18, 3.07, -0.45, 0.24, 0.28, 0.15, 0.10,  0.09, hair_main),
        ( 0.01, 3.08, -0.46, 0.22, 0.34, 0.15, 0.08, -0.04, hair_hi),
        ( 0.20, 3.07, -0.45, 0.24, 0.27, 0.15, 0.10, -0.12, hair_main),
        ( 0.38, 3.04, -0.43, 0.23, 0.25, 0.14, 0.14, -0.24, hair_warm),
    ]
    for bx, by, bz, bw, bh, bd, brx, brz, bcol in bang_specs:
        place_spike(bx, by, bz, bw, bh, bd, rx=math.pi - brx, ry=hy, rz=brz, col=bcol, outline=hair_out, unlit=True)

    # Fluffy messy hair tufts flaring softly outward behind & above the white headphone cups!
    place_spike(-0.46, 2.94,  0.04, 0.26, 0.40, 0.24, rx=0.08,  ry=hy, rz= 1.12, col=hair_main, outline=hair_out, unlit=True)
    place_spike(-0.48, 2.74,  0.22, 0.24, 0.36, 0.24, rx=-0.12, ry=hy, rz= 1.36, col=hair_warm, outline=hair_out, unlit=True)
    place_spike( 0.46, 2.94,  0.04, 0.26, 0.40, 0.24, rx=0.08,  ry=hy, rz=-1.12, col=hair_main, outline=hair_out, unlit=True)
    place_spike( 0.48, 2.74,  0.22, 0.24, 0.36, 0.24, rx=-0.12, ry=hy, rz=-1.36, col=hair_warm, outline=hair_out, unlit=True)

    # Fluffy crown tufts + signature cute curved ahoge cowlick (tucked cleanly under Mayor Hat!)
    if not wear_mayor_hat:
        place_spike(-0.22, 3.18, -0.08, 0.26, 0.26, 0.24, rx=0.10,  ry=hy, rz= 0.48, col=hair_hi,   outline=hair_out, unlit=True)
        place_spike( 0.22, 3.18, -0.06, 0.26, 0.25, 0.24, rx=-0.08, ry=hy, rz=-0.46, col=hair_main, outline=hair_out, unlit=True)
        place_spike( 0.02, 3.22, -0.02, 0.14, 0.34, 0.14, rx=-0.12, ry=hy, rz=-0.26, tip_off=(0.15, 0.0), col=hair_hi, outline=hair_out, unlit=True)

    # --- CRISP WHITE ROUNDED OVER-EAR HEADPHONES (visible curved arch + plush pads, matching mc-full.png!) ---
    hp_white = (250, 252, 255)
    hp_pad   = (204, 214, 228)
    hp_rim   = (224, 232, 244)
    hp_out   = (78, 90, 112)

    # Rounded octagonal over-ear headphone cups (2 overlapped 45°-rotated layers + plush inner pad + bright white outer dome!)
    for side in (-1.0, 1.0):
        # Plush inner ear cushion snug against Gary's head
        place_hp(side * 0.51, 2.52, -0.02, (0.14, 0.44, 0.44), hp_pad, ry=hy, outline=hp_out, unlit=True)
        place_hp(side * 0.51, 2.52, -0.02, (0.13, 0.42, 0.42), hp_pad, rx=0.785, ry=hy, outline=hp_out, unlit=True)
        # Chunky bright-white rounded earcup shell (octagon silhouette!)
        place_hp(side * 0.61, 2.52, -0.02, (0.16, 0.46, 0.46), hp_white, ry=hy, outline=hp_out, unlit=True)
        place_hp(side * 0.61, 2.52, -0.02, (0.15, 0.44, 0.44), hp_white, rx=0.785, ry=hy, outline=hp_out, unlit=True)
        # Sleek raised silver-white outer emblem button
        place_hp(side * 0.69, 2.52, -0.02, (0.06, 0.24, 0.24), hp_rim, ry=hy, outline=hp_out, unlit=True)

    # Smooth 5-segment curved white arched headband clearly visible wrapping OVER & AROUND the hair dome!
    place_hp(-0.57, 2.86, -0.08, (0.13, 0.34, 0.24), hp_white, ry=hy, rz=-0.16, outline=hp_out, unlit=True)
    place_hp( 0.57, 2.86, -0.08, (0.13, 0.34, 0.24), hp_white, ry=hy, rz= 0.16, outline=hp_out, unlit=True)
    place_hp(-0.42, 3.16, -0.10, (0.38, 0.14, 0.24), hp_white, ry=hy, rz= 0.62, outline=hp_out, unlit=True)
    place_hp( 0.42, 3.16, -0.10, (0.38, 0.14, 0.24), hp_white, ry=hy, rz=-0.62, outline=hp_out, unlit=True)
    place_hp( 0.00, 3.30, -0.10, (0.62, 0.14, 0.26), hp_white, ry=hy, outline=hp_out, unlit=True)

    if wear_mayor_hat:
        # Mayor Sterling's Golden Top Hat seated snugly right on Gary's hair & white headphone arch (zero floating gap!)
        place(0.0, 3.34, 0.0, (1.44, 0.16, 1.34), (255, 210, 52), ry=hy)
        place(0.0, 3.74, 0.0, (0.94, 0.68, 0.88), (245, 165, 18), ry=hy)
        place(0.0, 3.50, 0.0, (0.98, 0.15, 0.92), (228, 38, 46), ry=hy)


def draw_3d_mayor(sc, pos, yaw, t, face_tex, suit_tex, wood_tex,
                  walk=0.0, has_hat=True, hat_in_hand=False, sunglasses=False,
                  arm_cheer=False, hand_shake=0.0, hold_hoe=True):
    x, y, z = pos
    bob = abs(math.sin(t * 9.0)) * 0.16 * walk
    sc.add_shadow(x, z, 0.96, y=0.02, alpha=110)

    def place(ox, oy, oz, size, col, rx=0.0, ry=0.0, rz=0.0, ftex=None, unlit=False):
        p = rot_xyz((ox, oy, oz), 0.0, yaw, 0.0)
        sc.add_box((x + p[0], y + bob + p[1], z + p[2]), size, rot=(rx, ry + yaw, rz),
                   color=col, front_tex=ftex, unlit=unlit)

    lsw = math.sin(t * 9.0) * 0.62 * walk
    place(-0.32, 0.65, 0.0, (0.52, 1.25, 0.54), (18, 24, 38), rx=lsw)
    place( 0.32, 0.65, 0.0, (0.52, 1.25, 0.54), (18, 24, 38), rx=-lsw)
    place(0.0, 1.90, 0.0, (1.28, 1.32, 0.64), (28, 38, 56), ftex=suit_tex)

    sh = math.sin(t * 48.0) * hand_shake
    la_rx = -2.35 if arm_cheer else (-lsw * 0.9)
    ra_rx = -2.35 if arm_cheer else (-1.35 if hat_in_hand else (lsw * 0.9))
    place(-0.92 + sh, 1.82 + (0.38 if arm_cheer else 0.0), -0.10, (0.46, 1.15, 0.48), (28, 38, 56), rx=la_rx)
    place( 0.92 + sh, 1.82 + (0.38 if arm_cheer else 0.0), -0.10, (0.46, 1.15, 0.48), (28, 38, 56), rx=ra_rx)

    if hold_hoe and not arm_cheer and not hat_in_hand and walk < 0.1:
        place(1.06 + sh, 1.55, -0.26, (0.15, 2.55, 0.15), (133, 77, 14), ftex=wood_tex)
        place(1.38 + sh, 2.78, -0.26, (0.64, 0.24, 0.20), (176, 190, 208))

    place(0.0, 3.04, 0.0, (1.02, 0.94, 0.94), (245, 202, 158), ftex=face_tex)
    # Distinguished silver-gray combed mayor hair + sideburns (visible especially when hat comes off in Shot 8!)
    m_hair = (212, 218, 228)
    m_hair_dk = (176, 184, 198)
    place(0.0, 3.52, 0.06, (1.06, 0.22, 0.98), m_hair)
    place(0.0, 3.16, 0.48, (1.02, 0.66, 0.18), m_hair_dk)
    place(-0.52, 3.24, 0.12, (0.14, 0.48, 0.68), m_hair_dk)
    place( 0.52, 3.24, 0.12, (0.14, 0.48, 0.68), m_hair_dk)
    if not has_hat:
        # Stylish silver side-swept wave tuft on top when hat is off!
        p_t = rot_xyz((-0.18, 3.58, -0.30), 0.0, yaw, 0.0)
        add_3d_spike(sc, (x + p_t[0], y + bob + p_t[1], z + p_t[2]), 0.36, 0.30, 0.30,
                     rot=(0.15, 0.0, -0.65), parent_rot=(0.0, yaw, 0.0), color=m_hair, outline=(95, 102, 118))
    if sunglasses:
        # Cool black retirement shades!
        place(-0.24, 3.10, -0.50, (0.36, 0.22, 0.10), (14, 16, 22))
        place( 0.24, 3.10, -0.50, (0.36, 0.22, 0.10), (14, 16, 22))
        place( 0.0,  3.12, -0.50, (0.16, 0.08, 0.10), (240, 200, 50))
    if has_hat:
        place(0.0, 3.62, 0.0, (1.44, 0.16, 1.36), (255, 206, 52))
        place(0.0, 4.02, 0.0, (0.94, 0.72, 0.90), (245, 162, 16))
        place(0.0, 3.78, 0.0, (0.98, 0.16, 0.94), (225, 36, 44))
    elif hat_in_hand:
        place(0.95, 2.55, -0.88, (1.36, 0.15, 1.26), (255, 206, 52), unlit=True)
        place(0.95, 2.92, -0.88, (0.88, 0.66, 0.84), (245, 162, 16), unlit=True)


def draw_3d_briggs(sc, pos, yaw, t, face_tex, hoodie_tex,
                   laughing=False, shocked=False, hauling_wheat=False, walk=0.0):
    x, y, z = pos
    hop = abs(math.sin(t * 8.0)) * 0.20 if laughing else abs(math.sin(t * 6.5)) * 0.10 * walk
    lean = -0.25 if shocked else (0.16 if hauling_wheat else (0.10 if laughing else 0.0))
    sc.add_shadow(x, z, 0.78, y=0.02, alpha=100)

    def place(ox, oy, oz, size, col, rx=0.0, ftex=None):
        p = rot_xyz((ox, oy, oz), lean, yaw, 0.0)
        sc.add_box((x + p[0], y + hop + p[1], z + p[2]), size, rot=(rx + lean, yaw, 0.0), color=col, front_tex=ftex)

    lsw = math.sin(t * 6.5) * 0.42 * walk
    place(-0.28, 0.55, 0.0, (0.46, 1.08, 0.48), (30, 27, 75), rx=lsw)
    place( 0.28, 0.55, 0.0, (0.46, 1.08, 0.48), (30, 27, 75), rx=-lsw)
    place(0.0, 1.62, 0.0, (1.08, 1.12, 0.58), (147, 51, 234), ftex=hoodie_tex)
    # Chunky gold flex chain on chest
    place(0.0, 1.98, -0.32, (0.52, 0.12, 0.08), (255, 214, 52))

    la_rx = -1.25 if hauling_wheat else (-2.1 if shocked else 0.15)
    ra_rx = -1.25 if hauling_wheat else (-1.35 if laughing else (-2.1 if shocked else 0.0))
    place(-0.78, 1.62, -0.22 if hauling_wheat else 0.0, (0.42, 1.02, 0.44), (168, 85, 247), rx=la_rx)
    place( 0.78, 1.62, -0.22 if (laughing or hauling_wheat) else 0.0, (0.42, 1.02, 0.44), (168, 85, 247), rx=ra_rx)

    if hauling_wheat:
        # Big golden bundle of wheat Briggs has to carry for Mayor Gary!
        place(0.0, 1.72, -0.82, (1.35, 0.65, 0.65), (245, 192, 48))
        place(0.0, 1.72, -0.82, (0.18, 0.68, 0.68), (165, 92, 34))

    place(0.0, 2.58, 0.0, (0.94, 0.88, 0.88), (245, 202, 158), ftex=face_tex)
    # Sculpted spiky dark-indigo anime hair for Briggs (layered base + angled 3D spikes + back hair!)
    b_hair = (36, 30, 88)
    b_hi   = (62, 48, 138)
    b_out  = (14, 12, 32)
    place(0.0, 3.06, 0.06, (1.02, 0.28, 0.96), b_hair)
    place(0.0, 2.66, 0.45, (0.96, 0.72, 0.20), b_hair)
    place(-0.48, 2.82, 0.12, (0.14, 0.42, 0.62), b_hair)
    place( 0.48, 2.82, 0.12, (0.14, 0.42, 0.62), b_hair)
    for sx, sy, sz, sw, sh, srx, srz, scol in [
        (-0.34, 3.16, -0.18, 0.30, 0.44,  0.18,  0.48, b_hair),
        (-0.10, 3.18, -0.24, 0.32, 0.52,  0.22,  0.18, b_hi),
        ( 0.18, 3.18, -0.20, 0.30, 0.48,  0.16, -0.22, b_hair),
        ( 0.36, 3.14, -0.06, 0.28, 0.40,  0.08, -0.52, b_hi),
        (-0.26, 2.98, -0.45, 0.24, 0.30,  math.pi - 0.15,  0.20, b_hi),
        ( 0.16, 2.98, -0.45, 0.26, 0.32,  math.pi - 0.15, -0.18, b_hair),
    ]:
        sp = rot_xyz((sx, sy, sz), lean, yaw, 0.0)
        add_3d_spike(sc, (x + sp[0], y + hop + sp[1], z + sp[2]), sw, sh, 0.26,
                     rot=(srx, 0.0, srz), parent_rot=(lean, yaw, 0.0), color=scol, outline=b_out)


def draw_3d_chloe(sc, pos, yaw, t, face_tex, jacket_tex, waving=False, shocked=False, drop_prog=0.0):
    """Chloe: Teal varsity jacket, brunette bob hair, black glasses, holding glowing CPS scanner tablet!"""
    x, y, z = pos
    hop = abs(math.sin(t * 7.5)) * 0.14 if waving else 0.0
    sc.add_shadow(x, z, 0.72, y=0.02, alpha=95)

    def place(ox, oy, oz, size, col, rx=0.0, ftex=None, unlit=False):
        p = rot_xyz((ox, oy, oz), 0.0, yaw, 0.0)
        sc.add_box((x + p[0], y + hop + p[1], z + p[2]), size, rot=(rx, yaw, 0.0), color=col, front_tex=ftex, unlit=unlit)

    place(-0.25, 0.54, 0.0, (0.42, 1.02, 0.44), (38, 48, 66))
    place( 0.25, 0.54, 0.0, (0.42, 1.02, 0.44), (38, 48, 66))
    place(0.0, 1.56, 0.0, (1.00, 1.08, 0.52), (14, 165, 180), ftex=jacket_tex)
    la_rx = -2.0 if shocked else 0.1
    ra_rx = -1.9 if shocked else (-1.35 + math.sin(t * 9.0) * 0.25 if waving else -0.75)
    place(-0.72, 1.56, 0.0, (0.38, 0.96, 0.40), (20, 184, 166), rx=la_rx)
    place( 0.72, 1.56, -0.20, (0.38, 0.96, 0.40), (20, 184, 166), rx=ra_rx)
    # Glowing CPS Scanner Tablet (held in hand, or tumbling to the cobbles in shock!)
    if drop_prog <= 0.01:
        place(0.84, 1.78, -0.78, (0.48, 0.62, 0.10), (30, 41, 59))
        place(0.84, 1.78, -0.84, (0.38, 0.48, 0.04), (56, 212, 255), unlit=True)
    else:
        ty = max(0.12, 1.75 - 4.8 * drop_prog * drop_prog)
        p = rot_xyz((0.84, ty, -0.95 - drop_prog * 0.4), 0, yaw, 0)
        sc.add_box((x + p[0], y + p[1], z + p[2]), (0.52, 0.10, 0.64), rot=(0.2, yaw + drop_prog * 2.5, 0.1), color=(56, 212, 255), unlit=True)

    place(0.0, 2.50, 0.0, (0.90, 0.84, 0.84), (242, 200, 162), ftex=face_tex)
    # Layered sculpted brunette bob hair with sweeping bangs, tapered side locks, full back & pink hairpin!
    c_hair = (108, 62, 38)
    c_hi   = (132, 78, 48)
    c_out  = (46, 24, 14)
    place(0.0, 2.94, 0.06, (1.04, 0.30, 0.98), c_hair)
    place(0.0, 3.12, 0.08, (0.86, 0.18, 0.82), c_hi)
    place(0.0, 2.48, 0.44, (1.02, 0.88, 0.24), c_hair)
    place(-0.49, 2.52, 0.08, (0.20, 0.78, 0.76), c_hair)
    place( 0.49, 2.52, 0.08, (0.20, 0.78, 0.76), c_hair)
    # Tapered cheek-framing bob tips + neat angled side-swept bangs sitting cleanly above glasses!
    for sx, sy, sz, sw, sh, srz, scol in [
        (-0.48, 2.18, -0.14, 0.22, 0.34,  0.18, c_hair),
        ( 0.48, 2.18, -0.14, 0.22, 0.34, -0.18, c_hair),
        (-0.28, 2.94, -0.44, 0.26, 0.21,  0.22, c_hi),
        (-0.04, 2.95, -0.45, 0.26, 0.22,  0.08, c_hair),
        ( 0.22, 2.94, -0.44, 0.26, 0.20, -0.18, c_hi),
    ]:
        sp = rot_xyz((sx, sy, sz), 0.0, yaw, 0.0)
        add_3d_spike(sc, (x + sp[0], y + hop + sp[1], z + sp[2]), sw, sh, 0.18,
                     rot=(math.pi - 0.12, 0.0, srz), parent_rot=(0.0, yaw, 0.0), color=scol, outline=c_out)
    place( 0.34, 2.86, -0.47, (0.24, 0.10, 0.08), (255, 112, 166), unlit=True)


def draw_3d_citizen(sc, x, z, yaw, seed, t, state="idle"):
    """Living background townsfolk (distinct seeded outfits, waist-bent bowing / cheering / laughing / gasping!)."""
    palettes = [
        ((16, 185, 129), (30, 41, 59), (245, 202, 158), (68, 44, 28)),
        ((59, 130, 246), (51, 65, 85), (225, 178, 138), (24, 24, 30)),
        ((244, 63, 94),  (30, 41, 59), (250, 212, 175), (212, 168, 72)),
        ((245, 158, 11), (45, 55, 72), (188, 138, 102), (34, 26, 22)),
        ((168, 85, 247), (30, 27, 75), (245, 202, 158), (112, 58, 34)),
        ((6, 182, 212),  (38, 48, 66), (235, 192, 152), (48, 36, 28)),
    ]
    top_c, leg_c, skin_c, hair_c = palettes[seed % len(palettes)]
    phase = seeded_float(seed, 1) * 6.28
    hop = abs(math.sin(t * 7.0 + phase)) * (0.24 if state in ("cheer", "laugh") else 0.02)
    bow = 0.58 if state == "bow" else 0.0
    arm_up = -2.1 if state in ("cheer", "gasp") else (-0.4 if state == "laugh" else (0.35 if state == "bow" else 0.0))
    sc.add_shadow(x, z, 0.62, y=0.02, alpha=80)

    def place_leg(ox, oy, oz, sz, col):
        p = rot_xyz((ox, oy, oz), 0.0, yaw, 0.0)
        sc.add_box((x + p[0], hop + p[1], z + p[2]), sz, rot=(0.0, yaw, 0.0), color=col)

    def place_upper(ox, oy, oz, sz, col, rx=0.0):
        # Pivot upper body cleanly around waist height y=0.98 so legs stay planted flat on the ground!
        rel = rot_xyz((ox, oy - 0.98, oz), bow, yaw, 0.0)
        sc.add_box((x + rel[0], hop + 0.98 + rel[1], z + rel[2]), sz, rot=(rx + bow, yaw, 0.0), color=col)

    place_leg(-0.21, 0.50, 0.0, (0.38, 0.96, 0.40), leg_c)
    place_leg( 0.21, 0.50, 0.0, (0.38, 0.96, 0.40), leg_c)
    place_upper(0.0, 1.44, 0.0, (0.90, 0.98, 0.48), top_c)
    place_upper(-0.62, 1.44 + (0.24 if arm_up < -1.0 else 0.0), 0.0, (0.34, 0.88, 0.36), top_c, rx=arm_up)
    place_upper( 0.62, 1.44 + (0.24 if arm_up < -1.0 else 0.0), 0.0, (0.34, 0.88, 0.36), top_c, rx=arm_up)
    place_upper(0.0, 2.30, 0.0, (0.80, 0.76, 0.76), skin_c)
    place_upper(0.0, 2.70, 0.04, (0.88, 0.24, 0.84), hair_c)
    place_upper(0.0, 2.38, 0.38, (0.84, 0.58, 0.18), hair_c)
    if seed % 2 == 0:
        place_upper(-0.42, 2.36, 0.06, (0.16, 0.54, 0.62), hair_c)
        place_upper( 0.42, 2.36, 0.06, (0.16, 0.54, 0.62), hair_c)


def draw_3d_cat(sc, pos, scale, yaw, tilt_z, t, body_col, ear_col, face_tex, bounce=0.0, glow=False):
    x, y, z = pos
    hop = abs(math.sin(t * 4.8 + x * 1.3)) * bounce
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
    place(0.0, 0.82, 0.0, (1.28, 1.18, 1.22), body_col, ftex=face_tex, unlit=glow)

    # Pointed 3D triangular cat ears tilted outward with vibrant color-matched outer shell + pink/lavender inner-ear triangles!
    inner_col = (232, 148, 255) if glow else (255, 206, 230)
    ear_out = (20, 48, 92) if glow else (76, 28, 44)
    bright_ear = (
        min(255, int(ear_col[0] * 1.08 + 14)),
        min(255, int(ear_col[1] * 1.08 + 14)),
        min(255, int(ear_col[2] * 1.08 + 14)),
    ) if not glow else ear_col
    for side in (-1.0, 1.0):
        ep = rot_xyz((side * 0.42 * s, 1.38 * s, -0.10 * s), 0.0, yaw, tilt_z)
        add_3d_spike(
            sc,
            (x + ep[0], y + hop + ep[1], z + ep[2]),
            w=0.46 * s, h=0.60 * s, d=0.34 * s,
            rot=(0.06, 0.0, -side * 0.18),
            parent_rot=(0.0, yaw, tilt_z),
            tip_offset=(side * 0.06 * s, 0.0),
            color=bright_ear,
            front_inner_col=inner_col,
            outline=ear_out,
            unlit=True,
        )

    wag = math.sin(t * 7.5 + x) * 0.48
    place(0.0, 0.92, 0.78, (0.24, 0.68, 0.24), ear_col, rx=0.55, rz=wag, unlit=glow)
    # Cute collar strap + gleaming centered golden bell!
    collar_col = (147, 51, 234) if not glow else (56, 189, 248)
    place(0.0, 0.26, -0.60, (0.98, 0.16, 0.12), collar_col, unlit=True)
    place(0.0, 0.24, -0.66, (0.21, 0.21, 0.14), (255, 224, 66), unlit=True)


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
        for k in range(3):
            p = rot_xyz(((-0.18 + k * 0.18) * s, (0.55 + k * 0.30) * s, -0.58 * s), 0.0, yaw, tilt_z)
            sc.add_box((x + p[0], y + p[1], z + p[2]), (0.16 * s, 0.36 * s, 0.16 * s),
                       rot=(0.0, yaw, tilt_z + 0.3), color=(255, 252, 185), unlit=True)


# ==============================================================================
# FACE & SIGN TEXTURES
# ==============================================================================
def make_hero_face_tex(idx):
    sp = Image.open(os.path.join(SPRITE_DIR, f"mc-expr-{idx}.png")).convert("RGBA")
    return sp.crop((74, 76, 182, 148)).resize((144, 128), Image.Resampling.LANCZOS)


def make_cat_face_tex(filename):
    sp = Image.open(os.path.join(SPRITE_DIR, filename)).convert("RGBA")
    w, h = sp.size
    return sp.crop((int(w * 0.10), int(h * 0.24), int(w * 0.90), int(h * 0.84))).resize((160, 144), Image.Resampling.LANCZOS)


def make_char_face(kind):
    im = Image.new("RGBA", (144, 128), (245, 202, 158, 255))
    d = ImageDraw.Draw(im)
    if kind == "mayor_tired":
        d.arc((24, 52, 58, 70), 10, 170, fill=(124, 45, 18, 195), width=4)
        d.arc((86, 52, 120, 70), 10, 170, fill=(124, 45, 18, 195), width=4)
        d.ellipse((34, 38, 50, 56), fill=(15, 23, 42, 255))
        d.ellipse((94, 38, 110, 56), fill=(15, 23, 42, 255))
        d.line((46, 92, 98, 92), fill=(15, 23, 42, 255), width=6)
        d.ellipse((116, 22, 130, 42), fill=(56, 189, 248, 255))
    elif kind == "mayor_grin":
        d.arc((28, 32, 58, 56), 190, 350, fill=(15, 23, 42, 255), width=6)
        d.arc((86, 32, 116, 56), 190, 350, fill=(15, 23, 42, 255), width=6)
        d.chord((32, 62, 112, 112), 0, 180, fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=5)
    elif kind == "briggs_smug":
        d.line((24, 32, 56, 44), fill=(15, 23, 42, 255), width=6)
        d.line((120, 32, 88, 44), fill=(15, 23, 42, 255), width=6)
        d.ellipse((34, 46, 50, 62), fill=(15, 23, 42, 255))
        d.ellipse((94, 46, 110, 62), fill=(15, 23, 42, 255))
        d.chord((34, 68, 110, 112), 0, 180, fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=5)
    elif kind == "briggs_shock":
        d.ellipse((24, 30, 60, 66), fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=4)
        d.ellipse((38, 44, 46, 52), fill=(15, 23, 42, 255))
        d.ellipse((84, 30, 120, 66), fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=4)
        d.ellipse((98, 44, 106, 52), fill=(15, 23, 42, 255))
        d.ellipse((52, 74, 92, 116), fill=(15, 23, 42, 255))
    elif kind == "briggs_sweat":
        d.line((26, 42, 56, 36), fill=(15, 23, 42, 255), width=5)
        d.line((118, 42, 88, 36), fill=(15, 23, 42, 255), width=5)
        d.ellipse((34, 46, 50, 62), fill=(15, 23, 42, 255))
        d.ellipse((94, 46, 110, 62), fill=(15, 23, 42, 255))
        d.arc((44, 88, 100, 112), 195, 345, fill=(15, 23, 42, 255), width=6)
        d.ellipse((116, 26, 130, 48), fill=(56, 189, 248, 255))
    elif kind == "chloe_laugh":
        # Glasses + laughing squint eyes!
        d.rectangle((22, 32, 62, 64), outline=(15, 23, 42, 255), width=5)
        d.rectangle((82, 32, 122, 64), outline=(15, 23, 42, 255), width=5)
        d.line((62, 46, 82, 46), fill=(15, 23, 42, 255), width=5)
        d.arc((30, 40, 54, 58), 190, 350, fill=(15, 23, 42, 255), width=5)
        d.arc((90, 40, 114, 58), 190, 350, fill=(15, 23, 42, 255), width=5)
        d.chord((42, 72, 102, 112), 0, 180, fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=5)
    elif kind == "chloe_shock":
        d.rectangle((22, 32, 62, 64), fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=5)
        d.rectangle((82, 32, 122, 64), fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=5)
        d.line((62, 46, 82, 46), fill=(15, 23, 42, 255), width=5)
        d.ellipse((38, 44, 46, 52), fill=(15, 23, 42, 255))
        d.ellipse((98, 44, 106, 52), fill=(15, 23, 42, 255))
        d.ellipse((54, 76, 90, 112), fill=(15, 23, 42, 255))
    return im


def make_clock_tex():
    im = Image.new("RGBA", (128, 128), (255, 250, 234, 255))
    d = ImageDraw.Draw(im)
    d.ellipse((6, 6, 122, 122), fill=(255, 250, 234, 255), outline=(180, 120, 20, 255), width=8)
    d.line((64, 64, 64, 26), fill=(20, 24, 34, 255), width=6)
    d.line((64, 64, 96, 64), fill=(20, 24, 34, 255), width=5)
    d.ellipse((58, 58, 70, 70), fill=(220, 38, 38, 255))
    return im


def make_plaque_tex(wood_im):
    im = wood_im.resize((260, 130), Image.Resampling.LANCZOS).copy()
    d = ImageDraw.Draw(im)
    d.rectangle((4, 4, 255, 125), outline=(74, 42, 16, 255), width=7)
    d.text((130, 34), "COMMON EGG - 1G", font=F_TAG, fill=(255, 226, 98, 255), anchor="mm", stroke_width=3, stroke_fill=(40, 18, 5, 255))
    d.text((130, 72), "UNCAPPED COSMIC ROLL", font=F_SIGN_SM, fill=(255, 248, 228, 255), anchor="mm", stroke_width=2, stroke_fill=(40, 18, 5, 255))
    d.text((130, 102), "1 IN 1,000,000,000,000", font=F_SIGN_SM, fill=(125, 211, 252, 255), anchor="mm", stroke_width=2, stroke_fill=(40, 18, 5, 255))
    return im


def draw_text(d, xy, txt, font, fill=(255, 255, 255), stroke=(0, 0, 0), sw=4, anchor="mm"):
    d.text((xy[0] + 2, xy[1] + 4), txt, font=font, fill=(0, 0, 0, 190), stroke_width=sw, stroke_fill=(0, 0, 0, 180), anchor=anchor)
    d.text(xy, txt, font=font, fill=fill, stroke_width=sw, stroke_fill=stroke, anchor=anchor)


# ==============================================================================
# AUDIO MIXER: REAL STUDIO SFX-KIT WAVS + SIMULATOR SFX + DYNAMIC BGM + VOICEOVER
# ==============================================================================
def overlay_kit_sfx(base_wav_path, kit_hits, silence_windows, out_wav_path):
    """Mix real studio SFX WAV clips from roblox-shorts-skill-suite/template/audio/sfx-kit/ onto base WAV."""
    with wave.open(base_wav_path, "rb") as wf:
        raw = array.array("h", wf.readframes(wf.getnframes()))
    n_frames = len(raw) // 2
    fl = [raw[i * 2] / 32767.0 for i in range(n_frames)]
    fr = [raw[i * 2 + 1] / 32767.0 for i in range(n_frames)]

    for fname, t_sec, gain in kit_hits:
        kp = os.path.join(SUITE_SFX, fname)
        if not os.path.exists(kp):
            continue
        # Decode via ffmpeg to 48kHz stereo PCM
        pcm = subprocess.run(
            ["ffmpeg", "-v", "error", "-i", kp, "-f", "s16le", "-ac", "2", "-ar", str(SR), "-"],
            capture_output=True, check=True
        ).stdout
        arr = array.array("h", pcm)
        kf = len(arr) // 2
        i0 = max(0, int(round(t_sec * SR)))
        for k in range(kf):
            idx = i0 + k
            if idx >= n_frames:
                break
            fl[idx] += (arr[k * 2] / 32767.0) * gain
            fr[idx] += (arr[k * 2 + 1] / 32767.0) * gain

    for s0, s1 in silence_windows:
        a = max(0, int(round(s0 * SR)))
        b = min(n_frames, int(round(s1 * SR)))
        for i in range(a, b):
            fl[i] = 0.0
            fr[i] = 0.0

    out_arr = array.array("h")
    for i in range(n_frames):
        ol = 0.88 * math.tanh(fl[i] / 0.88)
        or_ = 0.88 * math.tanh(fr[i] / 0.88)
        out_arr.append(int(max(-32767, min(32767, round(ol * 32767)))))
        out_arr.append(int(max(-32767, min(32767, round(or_ * 32767)))))
    with wave.open(out_wav_path, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(out_arr.tobytes())


def prepare_audio_mix_v2(segs, duration):
    sm = {s["id"]: s for s in segs}
    sil_start = sm["drop"]["start"]
    sil_end = sm["drop"]["end"]

    bgm_wav = os.path.join(AUDIO_DIR, "bgm-v2.wav")
    sfx_sim = os.path.join(AUDIO_DIR, "sfx-sim-v2.wav")
    sfx_all = os.path.join(AUDIO_DIR, "sfx-all-v2.wav")
    master_wav = os.path.join(AUDIO_DIR, "master-mix-v2.wav")

    # 1. Dynamic upbeat-to-riser-to-triumph BGM with strict 0.55s silence drop before Sterling crowns Gary!
    print(f"[audio 1/3] Synthesizing dynamic Roblox BGM ({duration:.2f}s, silence {sil_start:.2f}..{sil_end:.2f}s)...")
    subprocess.run([
        sys.executable, BGM_GEN,
        "--out", bgm_wav,
        "--duration", f"{duration:.3f}",
        "--riser-start", f"{sm['b10a']['start']:.2f}",
        "--decoy-hit", f"{sm['b11a']['start']:.2f}",
        "--unease-start", f"{sm['b12c']['start']:.2f}",
        "--silence-start", f"{sil_start:.3f}",
        "--silence-end", f"{sil_end:.3f}",
        "--boom-time", f"{sil_end + 0.04:.3f}",
        "--kitten-snap", f"{sm['b14b']['start']:.2f}",
        "--callbacks", f"{sm['b15']['start']:.2f},{sm['b16a']['start']:.2f}",
    ], check=True)

    # 2. Roblox Simulator SFX + Real Studio SFX Kit WAVs!
    print("[audio 2/3] Layering Roblox Simulator SFX + studio sfx-kit WAV hits...")
    sim_events = [
        {"type": "cat_purr_chime", "t": sm["b01a"]["start"] + 1.4, "gain": 0.65},
        {"type": "coin_clink",     "t": sm["b05"]["start"] + 1.1, "gain": 0.78},
        {"type": "coin_clink",     "t": sm["b07"]["start"] + 0.9, "gain": 0.80},
        {"type": "pop_5k",         "t": sm["b07"]["end"] - 1.2, "gain": 0.82},
        {"type": "gacha_spin",     "t": sm["b10b"]["start"] + 0.2, "dur": max(2.0, sm["b11a"]["start"] - sm["b10b"]["start"] - 0.35), "gain": 0.76},
        {"type": "egg_crack",      "t": sm["b11a"]["start"] - 0.08, "gain": 0.92},
        {"type": "mythic_hatch",   "t": sm["b11b"]["start"] + 0.02, "gain": 0.95},
        {"type": "cat_purr_chime", "t": sm["b15"]["start"] + 1.0, "gain": 0.70},
    ]
    render_sfx_stem(duration, sim_events, [(sil_start, sil_end)], sfx_sim)

    kit_hits = [
        ("pop.wav",      sm["b02b"]["start"],       0.65),
        ("whoosh-1.wav", sm["b03"]["start"] - 0.08, 0.62),
        ("whoosh-2.wav", sm["b05"]["start"] - 0.08, 0.62),
        ("drop.wav",     sm["b06"]["end"] - 0.75,   0.70),
        ("snap.wav",     sm["b08b"]["start"],       0.68),
        ("click.wav",    sm["b09b"]["start"],       0.60),
        ("break.wav",    sm["b11a"]["start"],       0.85),
        ("hit.wav",      sm["b12a"]["start"],       0.78),
        ("drop.wav",     sm["b12b"]["start"] + 0.3, 0.75),
        ("ting.wav",     sil_end + 0.05,            0.88),
        ("pop.wav",      sm["b14a"]["start"],       0.72),
        ("whoosh-3.wav", sm["b14b"]["start"] + 0.2, 0.78),
        ("camera.wav",   sm["b15"]["start"],        0.74),
        ("snap.wav",     sm["b16b"]["start"],       0.68),
    ]
    overlay_kit_sfx(sfx_sim, kit_hits, [(sil_start, sil_end)], sfx_all)

    # 3. Mix Voiceover (-14 LUFS) + Real Studio SFX + Dynamic BGM!
    print("[audio 3/3] Mastering Higher-Pitch Voiceover + Studio SFX + Dynamic BGM (-14 LUFS)...")
    subprocess.run([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-i", VO_WAV,
        "-i", bgm_wav,
        "-i", sfx_all,
        "-filter_complex",
        (
            "[0:a]aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-14:TP=-1.5:LRA=11[vo];"
            "[1:a]aresample=48000,volume=0.30[bg];"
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
    ap.add_argument("--gate2-sheet", help="Render 9-frame Gate 2 Pre-Render Contact Sheet and exit")
    ap.add_argument("--reuse-audio", action="store_true")
    ap.add_argument("--workers", type=int, default=6)
    args = ap.parse_args()

    with open(VO_JSON, encoding="utf-8") as f:
        vo_data = json.load(f)
    segs = vo_data["segments"]
    sm = {s["id"]: s for s in segs}
    total_dur = float(vo_data["duration"])

    # Exact story cut anchors from vo-words-v2.json!
    t_mayor = sm["b03"]["start"]
    t_mayor_tired = sm["b04"]["start"]
    t_plaza = sm["b05"]["start"]
    t_gary_poor = sm["b06"]["start"]
    t_briggs = sm["b07"]["start"]
    t_chloe = sm["b08a"]["start"]
    t_smirk = sm["b09a"]["start"]
    t_fineprint = sm["b10a"]["start"]
    t_cosmic_roll = sm["b10b"]["start"]
    t_crack = sm["b11a"]["start"]
    t_million = sm["b11c"]["start"]
    t_freeze = sm["b12a"]["start"]
    t_sterling_walk = sm["b13a"]["start"]
    sil_start = sm["drop"]["start"]
    sil_end = sm["drop"]["end"]
    t_retire = sm["b14a"]["start"]
    t_sprint = sm["b14b"]["start"]
    t_megafarm = sm["b15"]["start"]
    t_briggs_work = sm["b16a"]["start"]

    # Build container-less karaoke word chunks (clean CPS normalization!)
    karaoke_chunks = build_karaoke_chunks(vo_data["words"], max_words=4, max_chars=20)

    # Load REAL photographic PBR textures from roblox-shorts-skill-suite/template/textures/!
    grass_tile = load_suite_tex("grass.jpg", (128, 128), tint_rgb=(110, 245, 110), add_studs=True, brightness=1.18, sat=1.35)
    cobble_tile = load_suite_tex("cobble.jpg", (128, 128), tint_rgb=(195, 205, 220), add_studs=True, brightness=1.08)
    plaza_tile = load_suite_tex("tiles.jpg", (128, 128), tint_rgb=(168, 138, 225), add_studs=True, brightness=1.05, sat=1.2)
    gold_tile = load_suite_tex("stone.jpg", (128, 128), tint_rgb=(255, 204, 72), add_studs=True, brightness=1.25, sat=1.45)
    brick_tex = load_suite_tex("brick.jpg", (128, 128), tint_rgb=(225, 140, 125), brightness=1.05)
    stone_tex = load_suite_tex("stone.jpg", (128, 128), tint_rgb=(210, 215, 225), brightness=1.12)
    planks_tex = load_suite_tex("planks.jpg", (128, 128), tint_rgb=(215, 165, 115), brightness=1.08)
    wood_tex = load_suite_tex("wood.jpg", (128, 128), tint_rgb=(195, 145, 96), brightness=1.05)

    grass_slab = tile_slab(grass_tile, 4, 1)
    cobble_slab = tile_slab(cobble_tile, 4, 1)
    plaza_slab = tile_slab(plaza_tile, 4, 1)
    gold_slab = tile_slab(gold_tile, 4, 1)

    # Load REAL high-res transparent photo trees!
    tree_leaf = Image.open(os.path.join(SUITE_TREES, "island_tree_01-0.png")).convert("RGBA")
    tree_fir = Image.open(os.path.join(SUITE_TREES, "fir_a-0.png")).convert("RGBA")

    cardigan_tex = make_fabric_cardigan(128)
    denim_tex = make_denim_tex(96)
    suit_tex = make_suit_tex(128)
    hoodie_tex = make_hoodie_tex(128, (138, 43, 226))
    chloe_jacket = make_hoodie_tex(128, (14, 155, 170))
    clock_tex = make_clock_tex()
    plaque_tex = make_plaque_tex(planks_tex)

    gary_faces = [make_hero_face_tex(i) for i in range(7)]
    cat_pink_tex = make_cat_face_tex("cat-pink.png")
    cat_gold_tex = make_cat_face_tex("cat-gold.png")
    cat_gal_tex = make_cat_face_tex("cat-galaxy.png")

    mayor_tired = make_char_face("mayor_tired")
    mayor_grin = make_char_face("mayor_grin")
    briggs_smug = make_char_face("briggs_smug")
    briggs_shock = make_char_face("briggs_shock")
    briggs_sweat = make_char_face("briggs_sweat")
    chloe_laugh = make_char_face("chloe_laugh")
    chloe_shock = make_char_face("chloe_shock")

    logo_sp = Image.open(os.path.join(SPRITE_DIR, "logo.png")).convert("RGBA")
    logo_sp = logo_sp.resize((320, int(320 * logo_sp.height / logo_sp.width)), Image.Resampling.LANCZOS)
    pano_path = os.path.join(SPRITE_DIR, "town-bg.png")

    # Pre-bake 5 distinct rich atmospheric sky domes
    bg_farm = build_world_backdrop("roblox_sunny_farm", RW, RH, t=1.2, pan_x=0.0, panorama_path=pano_path)
    bg_mayor = build_world_backdrop("roblox_royal_plaza", RW, RH, t=1.5, pan_x=0.1)
    bg_plaza = build_world_backdrop("cozy_sunset_village", RW, RH, t=1.8, pan_x=0.0)
    bg_gold = build_world_backdrop("gacha_golden_sanctuary", RW, RH, t=1.0, pan_x=0.0)
    bg_black = Image.new("RGBA", (RW, RH), (4, 6, 10, 255))

    def render_frame(t: float) -> Image.Image:
        # ==============================================================
        # PLACE 1 (0 -> t_mayor): GARY'S SUNRISE FARM + REAL PHOTO TREES + BARN + CATS!
        # ==============================================================
        if t < t_mayor:
            frame = bg_farm.copy()
            # 3 dynamic sub-shots inside Place 1 (cut every ~2.3s!)
            if t < sm["b02a"]["start"]:  # Sub-shot 1A: Wide crane sweep over Gary's lush farm
                p = t / max(0.1, sm["b02a"]["start"])
                cam_pos = (-2.4 + p * 3.0, 3.6 - p * 0.7, -7.8 + p * 1.3)
                target = (0.0, 1.5, 2.2)
            elif t < sm["b02b"]["start"]:  # Sub-shot 1B: Tight joyful close-up on bouncy 10 CPS Pink Cat!
                p = (t - sm["b02a"]["start"]) / max(0.1, sm["b02b"]["start"] - sm["b02a"]["start"])
                cam_pos = (1.1 + p * 0.4, 1.6, -2.5 + p * 0.4)
                target = (1.5, 0.9, 2.0)
            else:  # Sub-shot 1C: Hero angle on Royal 5,000 CPS Golden Cat + admiring citizens!
                p = (t - sm["b02b"]["start"]) / max(0.1, t_mayor - sm["b02b"]["start"])
                cam_pos = (3.8 - p * 0.6, 2.0, -2.6 + p * 0.5)
                target = (3.2, 1.4, 3.2)

            sc = Scene3D(RW, RH, cam_pos, target, fov_deg=48, preset="cozy_daylight")
            add_textured_ground(sc, grass_slab)

            # Real 3D Red-Brick Barn + Wooden Fence + Real Photo Trees!
            draw_3d_house(sc, -4.8, 9.6, 4.4, 3.4, 3.8, brick_tex, planks_tex, yaw=0.22)
            draw_3d_fence(sc, -6.5, 6.5, 6.4, wood_tex)
            add_photo_tree(sc, tree_leaf, -5.8, 6.8, 6.6)
            add_photo_tree(sc, tree_leaf,  5.6, 7.6, 7.0)
            add_photo_tree(sc, tree_fir,   1.8, 12.2, 7.8)

            # Golden swaying wheat crop rows (bright sunlit wheat stalks + 2 rows!)
            for row_z in (1.7, 2.8):
                for wi in range(5):
                    sw = math.sin(t * 3.2 + wi + row_z) * 0.08
                    sc.add_box((-3.5 + wi * 0.62, 0.52, row_z), (0.34, 1.04, 0.34), rot=(0, 0, sw), color=(252, 206, 54))
                    sc.add_box((-3.5 + wi * 0.62, 1.14, row_z), (0.40, 0.30, 0.40), rot=(0, 0, sw), color=(255, 240, 128), unlit=True)

            # Gary harvesting happily + bouncing Pink (10 CPS) & Royal Gold (5,000 CPS) Cats + background villager
            draw_3d_gary(sc, (-0.7 + math.sin(t * 1.1) * 0.35, 0.0, 2.3), yaw=0.22, t=t,
                         face_tex=gary_faces[0], cardigan_tex=cardigan_tex, denim_tex=denim_tex, walk=0.8)
            draw_3d_cat(sc, (1.45, 0.0, 2.0), 0.92, yaw=-0.30, tilt_z=0.0, t=t,
                        body_col=(255, 132, 186), ear_col=(244, 92, 160), face_tex=cat_pink_tex, bounce=0.62)
            # Royal pedestal for 5,000 CPS Cat
            sc.add_box((3.2, 0.3, 3.2), (1.7, 0.6, 1.7), color=(225, 210, 175), front_tex=stone_tex)
            draw_3d_cat(sc, (3.2, 0.6, 3.2), 1.02, yaw=-0.45 + math.sin(t * 1.6) * 0.2, tilt_z=0.0, t=t + 0.4,
                        body_col=(251, 191, 36), ear_col=(217, 119, 6), face_tex=cat_gold_tex, bounce=0.40)
            draw_3d_citizen(sc, 5.1, 5.4, yaw=-0.65, seed=1, t=t, state="cheer")
            sc.add_particles(t, count=14, seed=17, bounds=(-4.5, 4.5, 0.8, 5.5, 0.5, 8.0), color=(255, 182, 210), size=0.14, rise_speed=-0.6)
            render_scene_with_billboards(sc, frame)

            d = ImageDraw.Draw(frame, "RGBA")
            if t < 3.0:
                frame.paste(logo_sp, (RW // 2 - logo_sp.width // 2, 86), logo_sp)
            elif t < sm["b02b"]["start"]:
                draw_text(d, (360, 165), "10 CPS", F_HUGE, (255, 224, 66), (110, 42, 10), 5)
            else:
                draw_text(d, (360, 165), "5,000 CPS", F_HUGE, (255, 224, 66), (110, 42, 10), 5)

            rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.40, bloom_threshold=205,
                                       contrast=1.08, saturation=1.15, vignette_strength=0.14, sun_rays=True)

        # ==============================================================
        # PLACE 2 (t_mayor -> t_plaza): MAYOR STERLING'S COBBLESTONE TOWN HALL PLAZA
        # ==============================================================
        elif t < t_plaza:
            frame = bg_mayor.copy()
            if t < t_mayor_tired:  # Sub-shot 2A: Grand Low Hero Angle on Mayor Sterling + Town Hall + 6 Bowing Citizens!
                p = (t - t_mayor) / max(0.1, t_mayor_tired - t_mayor)
                cam_pos = (1.6 - p * 1.4, 2.0 + p * 0.4, -7.8 + p * 1.4)
                target = (0.0, 2.2, 2.5)
            else:  # Sub-shot 2B: Tight Medium Close-Up on Exhausted Sterling wiping sweat + shaking hoe!
                p = (t - t_mayor_tired) / max(0.1, t_plaza - t_mayor_tired)
                cam_pos = (-0.35 + p * 0.6, 2.65, -2.5 + p * 0.5)
                target = (0.15, 2.45, 2.4)

            sc = Scene3D(RW, RH, cam_pos, target, fov_deg=46, preset="golden_heroic")
            add_textured_ground(sc, cobble_slab)
            draw_3d_town_hall(sc, 0.0, 10.5, brick_tex, stone_tex, clock_tex)
            add_photo_tree(sc, tree_leaf, -6.2, 7.4, 6.8)
            add_photo_tree(sc, tree_leaf,  6.2, 7.4, 6.8)

            draw_3d_mayor(sc, (0.0, 0.0, 2.4), yaw=0.04, t=t, face_tex=mayor_tired, suit_tex=suit_tex,
                          wood_tex=wood_tex, has_hat=True, hand_shake=0.07 if t >= t_mayor_tired else 0.02, hold_hoe=True)
            draw_3d_cat(sc, (2.25, 1.15 + math.sin(t * 2.4) * 0.20, 2.6), 1.10, yaw=-0.4 + math.sin(t) * 0.2,
                        tilt_z=0.0, t=t, body_col=(251, 191, 36), ear_col=(217, 119, 6), face_tex=cat_gold_tex, bounce=0.0)

            # 6 Living Townspeople Bowing cleanly at the waist with zero overlap on Sterling or his Cat!
            crowd_spots = [(-2.65, 3.0, 0.55), (-3.85, 4.4, 0.50), (-1.75, 5.2, 0.25),
                           ( 2.85, 4.2, -0.50), ( 4.05, 4.8, -0.55), ( 1.85, 5.4, -0.25)]
            for idx_c, (cx, cz, cyaw) in enumerate(crowd_spots):
                draw_3d_citizen(sc, cx, cz, cyaw, seed=idx_c + 10, t=t, state="bow")
            sc.add_particles(t, count=14, seed=29, bounds=(-4.5, 4.5, 0.6, 5.5, 0.8, 8.0), color=(255, 224, 128), size=0.12, rise_speed=0.45)
            render_scene_with_billboards(sc, frame)

            d = ImageDraw.Draw(frame, "RGBA")
            if t < t_mayor_tired:
                draw_text(d, (360, 138), "MAYOR STERLING", F_TAG, (253, 230, 138), (20, 14, 8), 4)
                draw_text(d, (360, 192), "100,000 CPS", F_HUGE, (255, 224, 72), (110, 44, 6), 6)

            rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.48, bloom_threshold=195,
                                       contrast=1.10, saturation=1.08, vignette_strength=0.26, sun_rays=True)

        # ==============================================================
        # PLACE 3 (t_plaza -> t_crack): 10TH BIRTHDAY EGG CEREMONY MARKET PLAZA!
        # ==============================================================
        elif t < t_crack:
            frame = bg_plaza.copy()
            # Fast multi-angle director cuts across the 10th Birthday Ceremony!
            if t < t_gary_poor:  # 3A: Wide festive plaza establish
                p = (t - t_plaza) / max(0.1, t_gary_poor - t_plaza)
                cam_pos = (-0.5 + p * 1.0, 3.6 - p * 0.4, -8.8 + p * 1.0)
                target = (0.0, 1.8, 2.8)
            elif t < t_briggs:  # 3B: Medium close-up on Gary holding 1 lone coin by dusty Common Booth
                p = (t - t_gary_poor) / max(0.1, t_briggs - t_gary_poor)
                cam_pos = (3.0 - p * 0.35, 2.25, -3.5 + p * 0.4)
                target = (3.15, 1.75, 2.4)
            elif t < t_chloe:  # 3C: Briggs slamming 50,000G + Purple Rare Egg hatching 5,000 CPS Cat!
                p = (t - t_briggs) / max(0.1, t_chloe - t_briggs)
                cam_pos = (-2.6 + p * 0.7, 2.3, -4.4 + p * 0.5)
                target = (-2.1, 1.7, 2.4)
            elif t < t_smirk:  # 3D: Wide two-shot of Chloe waving scanner laughing at Gary (zero cropped faces!)
                p = (t - t_chloe) / max(0.1, t_smirk - t_chloe)
                cam_pos = (1.1 + p * 0.45, 2.25, -5.0 + p * 0.35)
                target = (1.35, 1.85, 2.5)
            elif t < t_fineprint:  # 3E: Low smug hero shot on Briggs -> Gary stepping up!
                p = (t - t_smirk) / max(0.1, t_fineprint - t_smirk)
                cam_pos = (-1.6 + p * 2.8, 1.85, -4.1)
                target = (-1.4 + p * 3.0, 2.0, 2.4)
            elif t < t_cosmic_roll:  # 3F: Crystal-clear unobstructed insert close-up on wooden booth fine-print plaque!
                p = (t - t_fineprint) / max(0.1, t_cosmic_roll - t_fineprint)
                cam_pos = (2.05, 1.38, -0.55 + p * 0.55)
                target = (2.15, 0.98, 3.0)
            else:  # 3G: Intense pushing close-up on Gary's shaking Common Egg igniting gold!
                p = (t - t_cosmic_roll) / max(0.1, t_crack - t_cosmic_roll)
                cam_pos = (2.3 + math.sin(t * 20) * 0.08 * p, 2.1 - p * 0.25, -3.7 + p * 1.1)
                target = (2.35, 1.68, 2.4)

            sc = Scene3D(RW, RH, cam_pos, target, fov_deg=48, preset="neon_plaza")
            add_textured_ground(sc, plaza_slab)

            # Real 3D Market Booths + Background Town Houses + Photo Trees!
            draw_3d_market_booth(sc, -2.4, 3.8, planks_tex, awning_col=(138, 43, 226))
            draw_3d_market_booth(sc,  2.2, 3.8, planks_tex, awning_col=(180, 118, 52), plaque_tex=plaque_tex)
            draw_3d_house(sc, -6.4, 10.6, 4.2, 3.6, 3.8, brick_tex, planks_tex, yaw=0.25)
            draw_3d_house(sc,  6.4, 10.6, 4.2, 3.6, 3.8, stone_tex, planks_tex, yaw=-0.25)
            add_photo_tree(sc, tree_leaf, -5.4, 7.0, 6.2)
            add_photo_tree(sc, tree_leaf,  5.6, 7.0, 6.2)

            # Briggs (left) + gleaming 50,000G gold coin stack right by his hand + Purple Rare Egg -> 5,000 CPS Cat!
            draw_3d_briggs(sc, (-3.0, 0.0, 2.4), yaw=0.32, t=t, face_tex=briggs_smug, hoodie_tex=hoodie_tex, laughing=(t >= t_briggs))
            for ci in range(5):
                sc.add_box((-2.85 + ci * 0.24, 1.66 + (ci % 2) * 0.14, 3.12), (0.24, 0.24, 0.24), color=(255, 214, 52), unlit=True)
            if t < t_briggs + 2.8:
                draw_3d_egg(sc, (-1.4, 1.56 + math.sin(t * 4.0) * 0.14, 3.2), 0.72, yaw=t * 2.0, tilt_z=0.0,
                            col_main=(208, 148, 255), col_band=(138, 43, 226))
            else:
                draw_3d_cat(sc, (-1.4, 1.55, 3.2), 0.80, yaw=0.25, tilt_z=0.0, t=t,
                            body_col=(255, 132, 186), ear_col=(244, 92, 160), face_tex=cat_pink_tex, bounce=0.35)

            # Chloe (center-left) waving CPS scanner & laughing!
            draw_3d_chloe(sc, (-0.15, 0.0, 2.8), yaw=0.28 if t >= t_chloe else -0.15, t=t,
                          face_tex=chloe_laugh, jacket_tex=chloe_jacket, waving=(t >= t_chloe))

            # Gary (right side of Common Booth so the wooden fine-print plaque at x=2.2 is 100% visible!)
            g_face = 2 if t >= t_cosmic_roll else 1
            gary_x = 3.75 if (t_fineprint <= t < t_cosmic_roll) else 3.25
            draw_3d_gary(sc, (gary_x, 0.0, 2.3), yaw=-0.38, t=t, face_tex=gary_faces[g_face],
                         cardigan_tex=cardigan_tex, denim_tex=denim_tex,
                         hold_coin=(t_gary_poor <= t < t_briggs), tremble=0.03 if g_face == 2 else 0.0)

            egg_tilt, egg_glow, egg_sc = 0.0, False, 0.68
            if t >= t_cosmic_roll:
                ep = smoothstep(0.0, 1.0, (t - t_cosmic_roll) / max(0.3, t_crack - t_cosmic_roll))
                egg_tilt = math.sin(t * 40.0) * (0.14 + 0.38 * ep)
                egg_sc = 0.68 + 0.30 * ep
                egg_glow = ep > 0.25
            draw_3d_egg(sc, (1.85, 1.56, 3.15), egg_sc, yaw=t * (0.6 + (4.8 if egg_glow else 0.0)),
                        tilt_z=egg_tilt, col_main=(214, 211, 209), col_band=(120, 113, 108), crack_glow=egg_glow)

            # Crowd laughing around the square!
            for idx_c, (cx, cz, cyaw) in enumerate([(-4.6, 5.8, 0.4), (0.2, 6.2, 0.0), (4.6, 5.8, -0.4)]):
                draw_3d_citizen(sc, cx, cz, cyaw, seed=idx_c + 30, t=t, state="laugh" if t >= t_chloe else "idle")
            render_scene_with_billboards(sc, frame)

            d = ImageDraw.Draw(frame, "RGBA")
            if t < t_gary_poor:
                draw_text(d, (360, 148), "10TH BIRTHDAY EGG CEREMONY", F_TAG, (255, 224, 90), (45, 16, 75), 4)
            elif t >= t_cosmic_roll:
                draw_text(d, (360, 152), "1 IN 1,000,000,000,000", F_BIG, (255, 232, 82), (120, 48, 8), 5)

            rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.65, bloom_threshold=188,
                                       contrast=1.10, saturation=1.16, vignette_strength=0.22)

        # ==============================================================
        # PLACE 4A (t_crack -> sil_start): 1,000,000 CPS COSMIC BEAM + SHOCKED REACTIONS!
        # ==============================================================
        elif t < sil_start:
            lt = t - t_crack
            frame = bg_gold.copy()
            if t < t_freeze:  # 4A: Blinding Cosmic Sky-Beam Explosion + 1,000,000 CPS Galaxy Kitten (clean separation!)
                orbit = lt * 0.42
                sh = math.sin(lt * 65.0) * 0.24 if lt < 0.55 else 0.0
                cam_pos = (math.sin(orbit) * 1.6 + sh, 2.55, -7.8 + math.cos(orbit) * 0.5)
                target = (0.0, 2.35, 2.4)
            elif t < t_sterling_walk:  # 4B: Rapid Reaction Cuts (Briggs froze -> Chloe drops scanner -> Gary star eyes!)
                if t < sm["b12b"]["start"]:
                    cam_pos, target = (-2.9, 2.3, -2.5), (-3.2, 2.3, 2.4)
                elif t < sm["b12c"]["start"]:
                    cam_pos, target = (-1.35, 2.15, -2.6), (-1.55, 1.95, 2.7)
                else:
                    cam_pos, target = (2.15, 2.3, -2.4), (2.55, 2.3, 2.2)
            else:  # 4C: Mayor Sterling walks straight up lifting his golden top hat!
                p = (t - t_sterling_walk) / max(0.1, sil_start - t_sterling_walk)
                cam_pos = (0.6, 2.4, -5.8 + p * 1.4)
                target = (1.4, 2.3, 2.2)

            sc = Scene3D(RW, RH, cam_pos, target, fov_deg=48, preset="gacha_climax")
            add_textured_ground(sc, gold_slab)
            draw_3d_town_hall(sc, 0.0, 12.2, brick_tex, stone_tex, clock_tex)

            # Sky-Piercing Golden Roblox Neon Beam!
            sc.add_box((0.25, 4.6, 3.6), (2.2, 10.8, 0.35), color=(255, 252, 212), outline=None, unlit=True)

            # 24 Exploding 3D Eggshell Shards flying outward!
            if lt < 2.6:
                for k in range(24):
                    ang = k * (2 * math.pi / 24.0)
                    rad = 0.8 + lt * (3.4 + (k % 3) * 0.8)
                    vy = 2.2 + lt * (2.6 - (k % 4) * 0.5) - 2.4 * lt * lt
                    if vy > 0.1:
                        col = (255, 245, 148) if k % 2 == 0 else (240, 238, 235)
                        sc.add_box((math.cos(ang) * rad, vy, 2.0 + math.sin(ang) * rad),
                                   (0.26, 0.26, 0.26), rot=(lt * 7 + k, lt * 5, k), color=col, unlit=True)

            # Levitating 1,000,000 CPS Cosmic Galaxy Kitten floating HIGH above everyone with zero overlap!
            gal_y = 2.65 + math.sin(lt * 3.2) * 0.22
            draw_3d_cat(sc, (0.25, gal_y, 2.4), 1.32, yaw=math.sin(lt * 1.4) * 0.45, tilt_z=0.0, t=t,
                        body_col=(49, 46, 129), ear_col=(56, 208, 255), face_tex=cat_gal_tex, bounce=0.0, glow=True)
            for si in range(6):
                ang = lt * 3.2 + si * (math.pi / 3.0)
                sc.add_box((0.25 + math.cos(ang) * 1.85, gal_y + 0.85 + math.sin(ang * 2) * 0.28, 2.4 + math.sin(ang) * 1.85),
                           (0.24, 0.24, 0.24), rot=(ang, ang * 1.4, 0), color=(255, 240, 102), unlit=True)

            draw_3d_briggs(sc, (-3.25, 0.0, 2.4), yaw=0.45, t=t, face_tex=briggs_shock, hoodie_tex=hoodie_tex, shocked=True)
            drop_p = max(0.0, t - sm["b12b"]["start"]) if t >= sm["b12b"]["start"] else 0.0
            draw_3d_chloe(sc, (-1.55, 0.0, 2.7), yaw=0.25, t=t, face_tex=chloe_shock, jacket_tex=chloe_jacket, shocked=True, drop_prog=drop_p)
            draw_3d_gary(sc, (2.55, 0.0, 2.2), yaw=-0.45, t=t, face_tex=gary_faces[3],
                         cardigan_tex=cardigan_tex, denim_tex=denim_tex, arm_raise=0.95 if t < t_sterling_walk else 0.15)

            if t >= t_sterling_walk:
                sp = smoothstep(0.0, 1.0, (t - t_sterling_walk) / max(0.1, sil_start - t_sterling_walk))
                mx = lerp(-1.2, 1.1, sp)
                draw_3d_mayor(sc, (mx, 0.0, 2.0), yaw=0.45, t=t, face_tex=mayor_grin, suit_tex=suit_tex,
                              wood_tex=wood_tex, walk=(1.0 if sp < 0.75 else 0.0), has_hat=(sp < 0.55), hat_in_hand=(sp >= 0.55), hold_hoe=False)

            for idx_c, (cx, cz, cyaw) in enumerate([(-4.4, 5.2, 0.4), (4.4, 5.2, -0.4)]):
                draw_3d_citizen(sc, cx, cz, cyaw, seed=idx_c + 50, t=t, state="gasp")
            render_scene_with_billboards(sc, frame)

            d = ImageDraw.Draw(frame, "RGBA")
            if t < t_sterling_walk:
                cps_txt = "1,000,000 CPS" if t >= t_million - 0.6 else "100,000+ CPS"
                draw_text(d, (360, 170), cps_txt, F_HUGE, (255, 236, 92), (140, 56, 6), 6)

            rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.88, bloom_threshold=178,
                                       contrast=1.14, saturation=1.20, vignette_strength=0.16, sun_rays=True)
            if lt < 0.35:
                rgb = Image.blend(rgb, Image.new("RGB", (RW, RH), (255, 255, 255)), max(0.0, 1.0 - lt / 0.35))

        # ==============================================================
        # SILENCE DROP (sil_start -> sil_end): 0.55s DRAMATIC HOLD ON GOLDEN HAT DESCENDING ON GARY!
        # ==============================================================
        elif t < sil_end:
            frame = bg_black.copy()
            lt = t - sil_start
            sc = Scene3D(RW, RH, (0.0, 2.75, -3.6 + lt * 0.35), (0.0, 2.65, 1.8), fov_deg=44, preset="golden_heroic")
            # Gary stunned in spotlight below the descending Golden Mayor Top Hat!
            draw_3d_gary(sc, (0.0, 0.0, 1.8), yaw=0.05, t=t, face_tex=gary_faces[5],
                         cardigan_tex=cardigan_tex, denim_tex=denim_tex)
            hat_y = 4.15 - smoothstep(0.0, 1.0, lt / max(0.1, sil_end - sil_start)) * 0.72
            sc.add_box((0.0, hat_y, 1.8), (1.48, 0.16, 1.38), rot=(0, 0.12, 0), color=(255, 212, 52), unlit=True)
            sc.add_box((0.0, hat_y + 0.40, 1.8), (0.96, 0.72, 0.92), rot=(0, 0.12, 0), color=(245, 165, 18), unlit=True)
            sc.add_box((0.0, hat_y + 0.15, 1.8), (1.00, 0.16, 0.96), rot=(0, 0.12, 0), color=(228, 38, 46), unlit=True)
            render_scene_with_billboards(sc, frame)
            rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.85, bloom_threshold=175,
                                       contrast=1.18, saturation=1.18, vignette_strength=0.45)

        # ==============================================================
        # PLACE 4B (sil_end -> t_megafarm): MAYOR GARY CROWNED + STERLING SPRINTS TO RETIREMENT!
        # ==============================================================
        elif t < t_megafarm:
            frame = bg_mayor.copy()
            if t < t_sprint:  # 4D: Close medium on crowned Mayor Gary (holding giant golden hoe!) + cheering Sterling!
                p = (t - sil_end) / max(0.1, t_sprint - sil_end)
                cam_pos = (0.3 - p * 0.6, 2.4, -5.4 + p * 0.6)
                target = (0.4, 2.2, 2.3)
            else:  # 4E: Wide steady shot (look.md rule!) as Sterling puts on shades & SPRINTS across the plaza!
                cam_pos = (0.0, 2.6, -7.8)
                target = (0.0, 2.0, 2.5)

            sc = Scene3D(RW, RH, cam_pos, target, fov_deg=48, preset="cozy_daylight")
            add_textured_ground(sc, cobble_slab)
            draw_3d_town_hall(sc, 0.0, 11.2, brick_tex, stone_tex, clock_tex)
            add_photo_tree(sc, tree_leaf, -5.8, 7.6, 6.6)
            add_photo_tree(sc, tree_leaf,  5.8, 7.6, 6.6)

            # Gary wearing the Golden Mayor Top Hat over his headphones + holding the giant Golden Hoe!
            draw_3d_gary(sc, (0.95, 0.0, 2.3), yaw=-0.22, t=t, face_tex=gary_faces[5],
                         cardigan_tex=cardigan_tex, denim_tex=denim_tex,
                         wear_mayor_hat=True, hold_hoe=(t >= t_retire))
            draw_3d_cat(sc, (2.85, 1.85 + math.sin(t * 3.0) * 0.2, 2.9), 1.08, yaw=-0.35, tilt_z=0.0, t=t,
                        body_col=(49, 46, 129), ear_col=(56, 208, 255), face_tex=cat_gal_tex, bounce=0.0, glow=True)

            # Mayor Sterling cheering -> puts on black sunglasses & SPRINTS off to retirement (fully framed!)
            if t < t_sprint:
                draw_3d_mayor(sc, (-0.85, 0.0, 2.3), yaw=0.35, t=t, face_tex=mayor_grin, suit_tex=suit_tex,
                              wood_tex=wood_tex, has_hat=False, arm_cheer=(t >= t_retire), sunglasses=(t >= t_retire + 1.2), hold_hoe=False)
            else:
                sp = t - t_sprint
                sx = -0.85 - sp * 3.0
                draw_3d_mayor(sc, (sx, 0.0, 2.2), yaw=-1.30, t=t, face_tex=mayor_grin, suit_tex=suit_tex,
                              wood_tex=wood_tex, walk=1.4, has_hat=False, sunglasses=True, arm_cheer=True, hold_hoe=False)

            for idx_c, (cx, cz, cyaw) in enumerate([(-4.0, 5.2, 0.4), (4.2, 5.4, -0.4)]):
                draw_3d_citizen(sc, cx, cz, cyaw, seed=idx_c + 60, t=t, state="cheer")
            render_scene_with_billboards(sc, frame)
            rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.52, bloom_threshold=195,
                                       contrast=1.10, saturation=1.14, vignette_strength=0.18, sun_rays=True)

        # ==============================================================
        # PLACE 5 (t_megafarm -> total_dur): MAYOR GARY'S BUSTLING MEGA-FARM FINALE + LOOP!
        # ==============================================================
        else:
            lt = t - t_megafarm
            frame = bg_farm.copy()
            # Pull-back comedic grand reveal -> pan to Briggs sweating hauling wheat -> Gary smirking in Mayor hat!
            if t < t_briggs_work:
                p = lt / max(0.1, t_briggs_work - t_megafarm)
                cam_pos = (0.0, 2.8 + p * 1.1, -6.2 - p * 2.2)
                target = (0.0, 1.7, 2.5)
            else:
                p = (t - t_briggs_work) / max(0.1, total_dur - t_briggs_work)
                cam_pos = (-1.6 + p * 2.6, 2.6, -6.8 + p * 1.2)
                target = (-0.6 + p * 1.4, 1.8, 2.4)

            sc = Scene3D(RW, RH, cam_pos, target, fov_deg=50, preset="cozy_daylight")
            add_textured_ground(sc, grass_slab)
            draw_3d_house(sc, -5.6, 10.6, 4.6, 3.6, 3.8, brick_tex, planks_tex, yaw=0.22)
            draw_3d_house(sc,  5.8, 10.8, 4.4, 3.4, 3.6, stone_tex, planks_tex, yaw=-0.22)
            draw_3d_fence(sc, -7.0, 7.0, 7.2, wood_tex)
            add_photo_tree(sc, tree_leaf, -6.2, 7.6, 6.8)
            add_photo_tree(sc, tree_leaf,  6.2, 7.6, 6.8)

            # Giant smiling Mayor Gary (smug face + Golden Mayor Hat + Golden Hoe!)
            draw_3d_gary(sc, (1.4, 0.0, 2.4), yaw=-0.25, t=t, face_tex=gary_faces[4],
                         cardigan_tex=cardigan_tex, denim_tex=denim_tex, wear_mayor_hat=True, hold_hoe=True)

            # Sweating Briggs hauling a massive wheat bundle across Gary's farm!
            bx = -2.4 + math.sin(lt * 1.8) * 0.6
            draw_3d_briggs(sc, (bx, 0.0, 2.5), yaw=0.55, t=t, face_tex=briggs_sweat, hoodie_tex=hoodie_tex,
                           hauling_wheat=True, walk=1.0)

            # Giant Floating 1,000,000 CPS Cosmic Galaxy Kitten + Bouncing Cat Sanctuary Swarm (all inside frame!)
            draw_3d_cat(sc, (0.0, 2.15 + math.sin(t * 3.0) * 0.22, 3.8), 1.42, yaw=math.sin(t) * 0.25, tilt_z=0.0, t=t,
                        body_col=(49, 46, 129), ear_col=(56, 208, 255), face_tex=cat_gal_tex, bounce=0.0, glow=True)
            draw_3d_cat(sc, (-0.55, 0.0, 1.2), 0.78, yaw=0.25, tilt_z=0.0, t=t,
                        body_col=(255, 132, 186), ear_col=(244, 92, 160), face_tex=cat_pink_tex, bounce=0.55)
            draw_3d_cat(sc, (2.35, 0.0, 1.55), 0.80, yaw=-0.35, tilt_z=0.0, t=t + 0.5,
                        body_col=(251, 191, 36), ear_col=(217, 119, 6), face_tex=cat_gold_tex, bounce=0.50)

            # Waist-bent bowing / cheering townspeople neatly spaced along the sanctuary fence!
            for idx_c, (cx, cz, cyaw) in enumerate([(-3.6, 5.6, 0.45), (-1.2, 5.9, 0.18), (1.3, 5.9, -0.18), (3.6, 5.6, -0.45)]):
                draw_3d_citizen(sc, cx, cz, cyaw, seed=idx_c + 80, t=t, state="bow" if t >= t_briggs_work else "cheer")
            sc.add_particles(t, count=16, seed=91, bounds=(-5.0, 5.0, 0.8, 5.8, 0.5, 8.0), color=(255, 224, 92), size=0.14, rise_speed=0.7)
            render_scene_with_billboards(sc, frame)

            d = ImageDraw.Draw(frame, "RGBA")
            draw_text(d, (360, 148), "MAYOR GARY", F_TAG, (255, 240, 160), (45, 20, 5), 4)
            draw_text(d, (360, 202), "1,000,000 CPS", F_HUGE, (255, 224, 66), (120, 48, 6), 6)

            rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.48, bloom_threshold=198,
                                       contrast=1.08, saturation=1.18, vignette_strength=0.15, sun_rays=True)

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
            act1_highlight=(255, 226, 54, 255),
            reveal_highlight=(56, 224, 255, 255),
            special_highlight=(255, 226, 54, 255),
        )
        return rgba_final.convert("RGB")

    # GATE 2: 9-Frame Pre-Render Contact Sheet across all 5 places & reactions!
    if args.gate2_sheet:
        sample_ts = [
            1.4,                     # 1. Place 1: Gary's Sunrise Farm + Barn + Photo Trees
            t_mayor + 2.2,           # 2. Place 2: Mayor Sterling + Town Hall + 6 Bowing Citizens
            t_gary_poor + 1.6,       # 3. Place 3: Gary holding 1G coin at Common Booth
            t_briggs + 3.2,          # 4. Place 3: Briggs flexing 50kG + 5k Cat
            t_chloe + 2.0,           # 5. Place 3: Chloe waving CPS scanner laughing at Gary
            t_fineprint + 1.4,       # 6. Place 3: Fine-print Common Egg Plaque close-up
            t_crack + 2.6,           # 7. Place 4: 1,000,000 CPS Cosmic Sky-Beam + Galaxy Cat
            t_sprint + 0.55,         # 8. Place 4: Mayor Gary crowned + Sterling sprinting in shades!
            t_briggs_work + 1.4,     # 9. Place 5: Mayor Gary's Mega-Farm + Briggs hauling wheat!
        ]
        sheet = Image.new("RGB", (360 * 3, 640 * 3), (10, 12, 18))
        for idx, ts in enumerate(sample_ts):
            im = render_frame(ts).resize((360, 640), Image.Resampling.LANCZOS)
            d = ImageDraw.Draw(im)
            # Small subtle shot index badge strictly on the Gate 2 QA contact sheet (never in video!)
            d.rectangle((8, 8, 125, 34), fill=(10, 14, 24))
            d.text((14, 13), f"SHOT {idx + 1} ({ts:.1f}s)", fill=(255, 224, 66))
            sheet.paste(im, ((idx % 3) * 360, (idx // 3) * 640))
        os.makedirs(os.path.dirname(os.path.abspath(args.gate2_sheet)), exist_ok=True)
        sheet.save(args.gate2_sheet)
        print(f"[ok] Saved 9-frame Gate 2 QA Contact Sheet -> {args.gate2_sheet} (dur={total_dur:.2f}s, sil={sil_start:.2f}..{sil_end:.2f}s)")
        return

    # Full Parallel HD Render
    t0 = time.time()
    master_wav = os.path.join(AUDIO_DIR, "master-mix-v2.wav")
    if args.reuse_audio and os.path.exists(master_wav) and os.path.getsize(master_wav) > 100000:
        print(f"[audio] Reusing pre-mixed {master_wav}")
    else:
        master_wav = prepare_audio_mix_v2(segs, total_dur)

    total_frames = int(round(total_dur * FPS))
    os.makedirs(os.path.dirname(OUT_MP4), exist_ok=True)
    n_workers = max(1, min(args.workers, os.cpu_count() or 1))
    print(f"[render] Rendering {total_frames} high-quality 3D Roblox v2 frames on {n_workers} CPU cores...")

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

    if os.path.isdir("/sdcard/Download"):
        for dest in (ANDROID_COPY, ANDROID_COPY_V2):
            try:
                shutil.copy2(OUT_MP4, dest)
                print(f"[ok] Copied to {dest}")
            except Exception as e:
                print(f"[warn] Copy to {dest} failed: {e}")

    print(f"[DONE] Rendered {OUT_MP4} ({os.path.getsize(OUT_MP4)/(1024*1024):.2f} MB) in {time.time()-t0:.1f}s!")


if __name__ == "__main__":
    main()
