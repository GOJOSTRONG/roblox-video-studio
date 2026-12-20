#!/usr/bin/env python3
"""
Episode 2 — High-Quality 3D Roblox "In This Town" Story Renderer:
  "In This Town, Everybody Parties Except Me — HUSS! HUSS! HUSS!"
  (Purrfect Harvest / Mayor Gary Universe)

Imports all upgraded 3D character rigs (Gary's sandy-blonde anime hair + curved white headphones,
Briggs's spiky anime hair, Chloe's layered brunette bob, Sterling's silver hair, pointed triangular
3D cat ears) from Ep1 and adds brand-new Episode 2 Gala props, 3D sets, and animations:
  - Neon Cat Gala Town Square (glowing disco tile floor, VIP party stage + mic stand, Town Hall
    Clocktower ticking to 12:00, live plaza Jumbotron screen, dancing neon townsfolk)
  - Gary's Midnight Spotlight Barn (rustic wood planks, single golden overhead cone, 11:58 clock,
    towering stacks of speed-wrapped golden tuna bowls, Dual Golden Spatulas, HUSS motion bursts!)
  - New costumes & props: Briggs's Purple Gala Tuxedo + Bowtie + 25,000 CPS Diamond Cat,
    Retired Sterling's Tropical Retirement Shirt + Black Shades + Lemonade Cup,
    Chloe's Live-Stream Scanner Tablet (and smoking 5,000,000 CPS exploded tablet!)
  - 2,500-Cat Midnight Tsunami pouring onto Briggs's VIP stage + Golden Feast Toss Climax!
  - Chipmunk-pitched voiceover (+38Hz..+50Hz + 1.10x sparkle) + real studio SFX kit + BGM
  - Container-less oversized Lilita One karaoke captions synced to WordBoundary timestamps
  - 100% onscreen-text-hygiene compliant (zero camera/debug/clue labels)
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
from PIL import Image, ImageDraw, ImageFont

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
STUDIO_DIR = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
EP1_DIR = os.path.join(STUDIO_DIR, "projects", "million-cps-cat")
SKILLS_DIR = os.path.join(STUDIO_DIR, ".agents", "skills")
HOME_SKILLS = os.path.expanduser("~/.agents/skills")
SUITE_TPL = os.path.join(SKILLS_DIR, "roblox-shorts-skill-suite", "template")
SUITE_TREES = os.path.join(SUITE_TPL, "textures", "trees")
SUITE_SFX = os.path.join(SUITE_TPL, "audio", "sfx-kit")

for p in [
    EP1_DIR,
    os.path.join(SKILLS_DIR, "3d-scene-architect", "scripts"),
    os.path.join(SKILLS_DIR, "intelligent-3d-backgrounds", "scripts"),
    os.path.join(SKILLS_DIR, "roblox-3d-graphics-sfx", "scripts"),
    os.path.join(SKILLS_DIR, "karaoke-captions", "scripts"),
    os.path.join(HOME_SKILLS, "3d-scene-architect", "scripts"),
    os.path.join(HOME_SKILLS, "intelligent-3d-backgrounds", "scripts"),
]:
    if os.path.isdir(p) and p not in sys.path:
        sys.path.insert(0, p)

import render_3d_v2 as ep1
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

SPRITE_DIR = os.path.join(EP1_DIR, "assets", "sprites")
AUDIO_DIR = os.path.join(PROJ_DIR, "assets", "audio")
FONT_LILITA = os.path.join(STUDIO_DIR, "assets", "fonts", "LilitaOne-Regular.ttf")
BGM_GEN = os.path.join(SKILLS_DIR, "suspense-bgm-sfx", "scripts", "generate_suspense_bgm.py")
VO_WAV = os.path.join(AUDIO_DIR, "vo-ep2-chipmunk.wav")
VO_JSON = os.path.join(AUDIO_DIR, "vo-words-ep2.json")
OUT_MP4 = os.path.join(STUDIO_DIR, "export", "shorts-9x16", "ep2-huss-gala.mp4")
ANDROID_COPY = "/sdcard/Download/ep2-huss-gala-gary-3d.mp4"


def pick_font(size):
    for p in [FONT_LILITA, "/system/fonts/Roboto-Black.ttf", "/system/fonts/DroidSans-Bold.ttf"]:
        if p and os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


F_BIG = pick_font(46)
F_HUGE = pick_font(64)
F_TAG = pick_font(26)
F_SIGN = pick_font(20)
F_SIGN_SM = pick_font(17)


# ==============================================================================
# EPISODE 2 CUSTOM TEXTURES & PROPS (TUXEDO, TROPICAL SHIRT, TUNA BOWLS, PLAQUES)
# ==============================================================================
def make_purple_tux_tex(size=128):
    im = Image.new("RGBA", (size, size), (88, 28, 135, 255))
    d = ImageDraw.Draw(im)
    # Crisp white dress shirt V-neck + purple sparkling tux lapels + gold bowtie!
    d.polygon([(size * 0.34, 0), (size * 0.66, 0), (size * 0.50, size * 0.56)], fill=(248, 250, 255, 255))
    d.polygon([(size * 0.24, 0), (size * 0.36, 0), (size * 0.50, size * 0.56), (size * 0.38, size * 0.56)], fill=(126, 34, 206, 255))
    d.polygon([(size * 0.76, 0), (size * 0.64, 0), (size * 0.50, size * 0.56), (size * 0.62, size * 0.56)], fill=(126, 34, 206, 255))
    # Gold bowtie & buttons
    d.polygon([(size * 0.38, size * 0.14), (size * 0.50, size * 0.20), (size * 0.38, size * 0.26)], fill=(255, 214, 52, 255))
    d.polygon([(size * 0.62, size * 0.14), (size * 0.50, size * 0.20), (size * 0.62, size * 0.26)], fill=(255, 214, 52, 255))
    d.ellipse((size * 0.46, size * 0.16, size * 0.54, size * 0.24), fill=(255, 240, 128, 255))
    for by in (0.64, 0.78):
        d.ellipse((size * 0.46, size * by, size * 0.54, size * (by + 0.08)), fill=(255, 214, 52, 255))
    # Sparkle dots on tux
    for sx, sy in [(0.16, 0.28), (0.84, 0.35), (0.18, 0.72), (0.80, 0.80)]:
        d.ellipse((size * sx - 3, size * sy - 3, size * sx + 3, size * sy + 3), fill=(232, 180, 255, 255))
    return im


def make_tropical_shirt_tex(size=128):
    im = Image.new("RGBA", (size, size), (14, 165, 233, 255))
    d = ImageDraw.Draw(im)
    # Bright sunny tropical flowers & palm leaves for retired Sterling!
    for fx, fy, col in [(26, 28, (255, 224, 66)), (96, 36, (255, 112, 166)),
                        (38, 92, (255, 146, 72)), (92, 94, (255, 224, 66)), (64, 60, (74, 222, 128))]:
        d.ellipse((fx - 12, fy - 12, fx + 12, fy + 12), fill=col + (255,))
        d.ellipse((fx - 5, fy - 5, fx + 5, fy + 5), fill=(255, 255, 255, 255))
    d.line((size // 2, 0, size // 2, size), fill=(224, 242, 254, 255), width=4)
    return im


def make_gala_clock_tex(is_midnight=False):
    im = Image.new("RGBA", (144, 144), (255, 250, 234, 255))
    d = ImageDraw.Draw(im)
    ring_col = (239, 68, 68, 255) if is_midnight else (212, 152, 24, 255)
    d.ellipse((6, 6, 138, 138), fill=(255, 252, 238, 255), outline=ring_col, width=9)
    # 12 tick marks
    for k in range(12):
        a = k * (math.pi / 6.0) - math.pi / 2.0
        d.line((72 + math.cos(a) * 48, 72 + math.sin(a) * 48, 72 + math.cos(a) * 57, 72 + math.sin(a) * 57),
               fill=(30, 34, 46, 255), width=3)
    if is_midnight:
        d.line((72, 72, 72, 22), fill=(220, 38, 38, 255), width=7)
        d.line((72, 72, 72, 30), fill=(220, 38, 38, 255), width=6)
    else:
        # 11:58 dramatic ticking!
        d.line((72, 72, 66, 30), fill=(20, 24, 34, 255), width=7)
        d.line((72, 72, 58, 24), fill=(220, 38, 38, 255), width=5)
    d.ellipse((65, 65, 79, 79), fill=(220, 38, 38, 255))
    return im


def make_rule_plaque_tex(wood_im):
    im = wood_im.resize((280, 140), Image.Resampling.LANCZOS).copy()
    d = ImageDraw.Draw(im)
    d.rectangle((5, 5, 274, 134), outline=(74, 42, 16, 255), width=7)
    d.text((140, 32), "GALA RULE #1", font=F_TAG, fill=(255, 226, 82, 255), anchor="mm", stroke_width=3, stroke_fill=(40, 18, 5, 255))
    d.text((140, 74), "AT 12:00 MIDNIGHT BELL", font=F_SIGN, fill=(255, 248, 228, 255), anchor="mm", stroke_width=2, stroke_fill=(40, 18, 5, 255))
    d.text((140, 108), "MAYOR FEEDS EVERY CAT!", font=F_SIGN, fill=(125, 211, 252, 255), anchor="mm", stroke_width=2, stroke_fill=(40, 18, 5, 255))
    return im


def make_invite_scroll_tex():
    im = Image.new("RGBA", (260, 140), (254, 243, 199, 255))
    d = ImageDraw.Draw(im)
    d.rectangle((6, 6, 253, 133), outline=(217, 119, 6, 255), width=8)
    d.text((130, 34), "MEGA GALA INVITE", font=F_SIGN, fill=(146, 64, 14, 255), anchor="mm")
    d.text((130, 76), "10,000 CATS", font=F_BIG, fill=(220, 38, 38, 255), anchor="mm", stroke_width=3, stroke_fill=(255, 255, 255, 255))
    d.text((130, 112), "NEXT FRIDAY - 12:00", font=F_SIGN_SM, fill=(30, 41, 59, 255), anchor="mm")
    return im


def make_diamond_cat_face_tex():
    base = ep1.make_cat_face_tex("cat-pink.png").convert("RGBA")
    # Tint sparkling icy-cyan diamond hue for Briggs's 25,000 CPS Diamond Cat!
    px = base.load()
    for y in range(base.height):
        for x in range(base.width):
            r, g, b, a = px[x, y]
            # Keep dark eyes & white highlights crisp while turning pink fur icy diamond blue!
            if r > 140 and b > 100 and r > g + 15:
                px[x, y] = (int(g * 0.85), min(255, int(r * 0.92 + 20)), min(255, int(r * 1.0 + 30)), a)
    return base


def make_briggs_dizzy_face():
    im = Image.new("RGBA", (144, 128), (245, 202, 158, 255))
    d = ImageDraw.Draw(im)
    # Dizzy spiral X-eyes + wavy fainted mouth!
    for cx in (42, 102):
        d.line((cx - 16, 36, cx + 16, 64), fill=(15, 23, 42, 255), width=6)
        d.line((cx + 16, 36, cx - 16, 64), fill=(15, 23, 42, 255), width=6)
    d.arc((44, 82, 100, 108), 180, 360, fill=(15, 23, 42, 255), width=6)
    d.ellipse((116, 22, 130, 42), fill=(56, 189, 248, 255))
    return im


def make_sterling_shock_face():
    im = Image.new("RGBA", (144, 128), (245, 202, 158, 255))
    d = ImageDraw.Draw(im)
    d.ellipse((24, 30, 58, 64), fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=4)
    d.ellipse((37, 43, 45, 51), fill=(15, 23, 42, 255))
    d.ellipse((86, 30, 120, 64), fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=4)
    d.ellipse((99, 43, 107, 51), fill=(15, 23, 42, 255))
    d.ellipse((50, 74, 94, 114), fill=(15, 23, 42, 255))
    return im


# ==============================================================================
# EPISODE 2 CUSTOM 3D PROPS & CHARACTER EXTENSIONS
# ==============================================================================
def draw_tuna_bowl(sc, pos, scale=1.0, yaw=0.0, glow=True):
    """Gleaming speed-wrapped Golden Tuna Feast Bowl!"""
    x, y, z = pos
    s = scale
    sc.add_box((x, y + 0.16 * s, z), (0.68 * s, 0.28 * s, 0.68 * s), rot=(0, yaw, 0),
               color=(250, 204, 21), unlit=glow, outline=(120, 62, 10))
    # Pink tuna mound + golden ribbon wrapper on top
    sc.add_box((x, y + 0.34 * s, z), (0.50 * s, 0.16 * s, 0.50 * s), rot=(0, yaw + 0.3, 0),
               color=(255, 138, 174), unlit=True, outline=(120, 40, 65))
    sc.add_box((x, y + 0.44 * s, z), (0.20 * s, 0.12 * s, 0.20 * s), rot=(0, yaw, 0),
               color=(255, 245, 165), unlit=True, outline=(140, 80, 10))


def draw_gary_ep2(sc, pos, yaw, t, face_tex, cardigan_tex, denim_tex,
                  huss_mode=False, hold_spatulas=False, wear_mayor_hat=True,
                  slide_lean=0.0, walk=0.0):
    """Gary with Ep1 upgraded sandy-blonde hair + curved white headphones + HUSS rapid-wrap arm combos!"""
    x, y, z = pos
    if huss_mode:
        # Rapid 3-beat intense HUSS crossover bounce & shoulder pump!
        beat = math.sin(t * 24.0)
        x += beat * 0.16
        yaw += math.sin(t * 16.0) * 0.18
        arm_r = 0.55 + abs(math.sin(t * 28.0)) * 0.45
    else:
        arm_r = 0.0
    ep1.draw_3d_gary(
        sc, (x, y, z), yaw=yaw, t=t,
        face_tex=face_tex, cardigan_tex=cardigan_tex, denim_tex=denim_tex,
        walk=walk, arm_raise=arm_r, lean_x=slide_lean,
        wear_mayor_hat=wear_mayor_hat, hold_hoe=False, hold_coin=False,
    )
    if hold_spatulas:
        # Dual gleaming Golden Spatulas flashing left & right during HUSS!
        sw = math.sin(t * 28.0) * 0.55 if huss_mode else 0.1
        for side in (-1.0, 1.0):
            p = rot_xyz((side * 0.92, 1.95 + (0.28 if huss_mode else 0.0), -0.68), slide_lean, yaw, 0.0)
            sc.add_box((x + p[0], y + p[1], z + p[2]), (0.12, 0.95, 0.12),
                       rot=(0.4 + sw * side, yaw, side * 0.3), color=(255, 214, 52), unlit=True)
            p2 = rot_xyz((side * 0.98, 2.42 + (0.28 if huss_mode else 0.0), -0.82), slide_lean, yaw, 0.0)
            sc.add_box((x + p2[0], y + p2[1], z + p2[2]), (0.34, 0.42, 0.08),
                       rot=(0.4 + sw * side, yaw, side * 0.3), color=(255, 245, 165), unlit=True)


def draw_sterling_party(sc, pos, yaw, t, face_tex, tropical_tex,
                        sunglasses=True, hold_lemonade=True, spit_prog=0.0):
    """Retired Mayor Sterling in bright tropical shirt, silver hair, black shades & cold lemonade!"""
    ep1.draw_3d_mayor(
        sc, pos, yaw=yaw, t=t, face_tex=face_tex, suit_tex=tropical_tex, wood_tex=tropical_tex,
        walk=0.0, has_hat=False, sunglasses=sunglasses, arm_cheer=(spit_prog > 0.05), hold_hoe=False,
    )
    x, y, z = pos
    if hold_lemonade and spit_prog <= 0.05:
        p = rot_xyz((0.92, 1.95, -0.65), 0.0, yaw, 0.0)
        sc.add_box((x + p[0], y + p[1], z + p[2]), (0.30, 0.44, 0.30), rot=(0, yaw, 0),
                   color=(255, 232, 72), unlit=True)
        sc.add_box((x + p[0], y + p[1] + 0.32, z + p[2]), (0.07, 0.28, 0.07), rot=(0, yaw, 0.25),
                   color=(244, 63, 94), unlit=True)
    elif spit_prog > 0.05:
        # Flying lemonade cup & yellow droplets flying out in comic shock!
        fy = 2.0 + spit_prog * 1.4 - 1.6 * spit_prog * spit_prog
        p = rot_xyz((1.05 + spit_prog * 0.8, max(0.3, fy), -0.85 - spit_prog * 0.6), 0.0, yaw, 0.0)
        sc.add_box((x + p[0], y + p[1], z + p[2]), (0.30, 0.42, 0.30), rot=(spit_prog * 3.0, yaw, spit_prog * 2.0),
                   color=(255, 232, 72), unlit=True)
        for k in range(5):
            dp = rot_xyz((0.0 + (k - 2) * 0.18, 2.85 + math.sin(k) * 0.15, -0.75 - spit_prog * (0.9 + k * 0.25)), 0, yaw, 0)
            sc.add_box((x + dp[0], y + dp[1], z + dp[2]), (0.14, 0.14, 0.14), color=(255, 240, 105), unlit=True)


def draw_stray_cat_mini(sc, x, y, z, yaw, seed, t, golden=False):
    """Fast cute blocky stray cat with pointed triangular ears for the 2,500-cat Midnight Tsunami!"""
    palettes = [
        ((255, 148, 198), (244, 92, 160)),
        ((251, 191, 36),  (217, 119, 6)),
        ((148, 163, 184), (100, 116, 139)),
        ((251, 146, 60),  (234, 88, 12)),
        ((192, 132, 252), (147, 51, 234)),
        ((56, 189, 248),  (14, 165, 233)),
    ]
    bcol, ecol = ((255, 224, 72), (255, 186, 32)) if golden else palettes[seed % len(palettes)]
    phase = seeded_float(seed, 3) * 6.28
    hop = abs(math.sin(t * 7.2 + phase)) * (0.45 if golden else 0.32)
    sc.add_box((x, y + hop + 0.42, z), (0.76, 0.68, 0.72), rot=(0, yaw, 0), color=bcol, unlit=golden)
    # Pointed triangular ears
    for side in (-1.0, 1.0):
        ep = rot_xyz((side * 0.24, 0.76, -0.05), 0, yaw, 0)
        ep1.add_3d_spike(sc, (x + ep[0], y + hop + ep[1], z + ep[2]), 0.26, 0.34, 0.20,
                         rot=(0.05, 0, -side * 0.16), parent_rot=(0, yaw, 0),
                         color=ecol, front_inner_col=(255, 206, 230), unlit=True)
    # Cute bright eyes on front
    for ex in (-0.16, 0.16):
        ep = rot_xyz((ex, 0.48, -0.38), 0, yaw, 0)
        sc.add_box((x + ep[0], y + hop + ep[1], z + ep[2]), (0.12, 0.14, 0.04), rot=(0, yaw, 0),
                   color=(255, 255, 255) if golden else (20, 24, 38), unlit=True)


def make_citizen_smile_face():
    im = Image.new("RGBA", (96, 88), (245, 202, 158, 255))
    d = ImageDraw.Draw(im)
    d.ellipse((22, 24, 34, 38), fill=(15, 23, 42, 255))
    d.ellipse((62, 24, 74, 38), fill=(15, 23, 42, 255))
    d.arc((28, 44, 68, 72), 10, 170, fill=(15, 23, 42, 255), width=5)
    return im


def draw_party_citizen(sc, x, z, yaw, seed, t, face_tex, state="cheer"):
    """Expressive smiling party townsfolk with bright outfits & real smiling faces!"""
    palettes = [
        ((16, 185, 129), (30, 41, 59), (68, 44, 28)),
        ((59, 130, 246), (51, 65, 85), (24, 24, 30)),
        ((244, 63, 94),  (30, 41, 59), (212, 168, 72)),
        ((245, 158, 11), (45, 55, 72), (34, 26, 22)),
        ((168, 85, 247), (30, 27, 75), (112, 58, 34)),
        ((6, 182, 212),  (38, 48, 66), (48, 36, 28)),
    ]
    top_c, leg_c, hair_c = palettes[seed % len(palettes)]
    phase = seeded_float(seed, 1) * 6.28
    hop = abs(math.sin(t * 7.2 + phase)) * 0.24
    arm_up = -2.15 if state == "cheer" else -0.55
    sc.add_shadow(x, z, 0.62, y=0.02, alpha=80)

    def place(ox, oy, oz, sz, col, rx=0.0, ftex=None):
        p = rot_xyz((ox, oy, oz), 0.0, yaw, 0.0)
        sc.add_box((x + p[0], hop + p[1], z + p[2]), sz, rot=(rx, yaw, 0.0), color=col, front_tex=ftex)

    place(-0.21, 0.50, 0.0, (0.38, 0.96, 0.40), leg_c)
    place( 0.21, 0.50, 0.0, (0.38, 0.96, 0.40), leg_c)
    place(0.0, 1.44, 0.0, (0.90, 0.98, 0.48), top_c)
    place(-0.62, 1.44 + (0.24 if arm_up < -1.0 else 0.0), 0.0, (0.34, 0.88, 0.36), top_c, rx=arm_up)
    place( 0.62, 1.44 + (0.24 if arm_up < -1.0 else 0.0), 0.0, (0.34, 0.88, 0.36), top_c, rx=arm_up)
    place(0.0, 2.30, 0.0, (0.80, 0.76, 0.76), (245, 202, 158), ftex=face_tex)
    place(0.0, 2.70, 0.04, (0.88, 0.24, 0.84), hair_c)
    place(0.0, 2.38, 0.38, (0.84, 0.58, 0.18), hair_c)


def draw_barn_interior_set(sc, planks_tex, wood_tex, clock_tex, t):
    """Gary's Midnight Spotlight Barn: full-height warm plank wall, rafters, glowing 11:58 clock, barn window!"""
    sc.add_box((0.0, 4.8, 5.4), (16.0, 10.2, 0.4), color=(122, 74, 38), front_tex=planks_tex)
    # Left & right angled barn walls + overhead rafters
    sc.add_box((-6.2, 4.8, 2.4), (0.4, 10.2, 7.6), color=(104, 62, 30), front_tex=wood_tex)
    sc.add_box(( 6.2, 4.8, 2.4), (0.4, 10.2, 7.6), color=(104, 62, 30), front_tex=wood_tex)
    # Glowing Barn Window showing neon night gala outside!
    sc.add_box((-3.1, 3.5, 5.15), (2.2, 2.0, 0.16), color=(96, 42, 168), unlit=True)
    sc.add_box((-3.1, 3.5, 5.05), (2.3, 0.16, 0.18), color=(92, 54, 24))
    sc.add_box((-3.1, 3.5, 5.05), (0.16, 2.1, 0.18), color=(92, 54, 24))
    # Glowing 11:58 Countdown Wall Clock!
    sc.add_box((2.9, 4.15, 5.12), (1.75, 1.75, 0.18), color=(255, 250, 234), front_tex=clock_tex, unlit=True)
    # Wooden Prep Table loaded with towering speed-wrapped Golden Tuna Bowls!
    sc.add_box((0.0, 0.72, 2.9), (4.4, 1.44, 1.4), color=(156, 98, 48), front_tex=planks_tex)
    for bi in range(5):
        bx = -1.6 + bi * 0.80
        draw_tuna_bowl(sc, (bx, 1.44, 2.75), scale=0.82, yaw=t * 0.5 + bi, glow=True)
        if bi in (0, 2, 4):
            draw_tuna_bowl(sc, (bx, 1.90, 2.75), scale=0.76, yaw=-t * 0.4 + bi, glow=True)


def draw_gala_stage(sc, planks_tex, stone_tex, t):
    """Neon Purple & Gold VIP Cat Gala Stage with gleaming golden mic stand & disco pillars!"""
    sc.add_box((0.0, 0.42, 3.5), (7.6, 0.84, 3.4), color=(108, 38, 178), front_tex=stone_tex)
    sc.add_box((0.0, 0.86, 1.85), (7.7, 0.14, 0.18), color=(255, 224, 66), unlit=True)
    # Neon disco arch pillars framing the stage
    for side in (-1.0, 1.0):
        pulse = (232, 121, 249) if int(t * 4) % 2 == 0 else (56, 224, 255)
        sc.add_box((side * 3.5, 2.9, 4.9), (0.45, 4.4, 0.45), color=pulse, unlit=True)
    sc.add_box((0.0, 5.1, 4.9), (7.6, 0.42, 0.45), color=(255, 214, 52), unlit=True)
    # Golden microphone stand center-left of stage
    sc.add_box((-0.65, 1.68, 2.35), (0.10, 1.65, 0.10), color=(226, 232, 240))
    sc.add_box((-0.65, 2.58, 2.35), (0.24, 0.24, 0.24), color=(255, 224, 66), unlit=True)


# ==============================================================================
# AUDIO MIXER (CHIPMUNK VO + STUDIO SFX KIT + SIMULATOR SFX + DYNAMIC BGM)
# ==============================================================================
def prepare_audio_mix_ep2(segs, duration):
    sm = {s["id"]: s for s in segs}
    sil_start = sm["drop"]["start"]
    sil_end = sm["drop"]["end"]

    bgm_wav = os.path.join(AUDIO_DIR, "bgm-ep2.wav")
    sfx_sim = os.path.join(AUDIO_DIR, "sfx-sim-ep2.wav")
    sfx_all = os.path.join(AUDIO_DIR, "sfx-all-ep2.wav")
    master_wav = os.path.join(AUDIO_DIR, "master-mix-ep2.wav")

    print(f"[audio 1/3] Synthesizing dynamic Neon Gala -> Midnight Climax BGM ({duration:.2f}s, silence {sil_start:.2f}..{sil_end:.2f}s)...")
    subprocess.run([
        sys.executable, BGM_GEN,
        "--out", bgm_wav,
        "--duration", f"{duration:.3f}",
        "--riser-start", f"{sm['e09b']['start']:.2f}",
        "--decoy-hit", f"{sm['e10']['start']:.2f}",
        "--unease-start", f"{sm['e10']['start'] + 0.5:.2f}",
        "--silence-start", f"{sil_start:.3f}",
        "--silence-end", f"{sil_end:.3f}",
        "--boom-time", f"{sil_end + 0.02:.3f}",
        "--kitten-snap", f"{sm['e14a']['start']:.2f}",
        "--callbacks", f"{sm['e15']['start']:.2f},{sm['e17a']['start']:.2f}",
    ], check=True)

    print("[audio 2/3] Layering Roblox Simulator SFX + 3-beat HUSS whooshes & Midnight Bell hits...")
    sim_events = [
        {"type": "pop_5k",         "t": sm["e04"]["start"] + 1.4, "gain": 0.72},
        {"type": "coin_clink",     "t": sm["e07"]["start"] + 1.8, "gain": 0.78},
        {"type": "gacha_spin",     "t": sm["e09b"]["start"] + 1.0, "dur": max(1.8, sil_start - sm["e09b"]["start"] - 1.2), "gain": 0.65},
        {"type": "egg_crack",      "t": sm["e11"]["start"] + 0.02, "gain": 0.95},
        {"type": "mythic_hatch",   "t": sm["e14a"]["start"] + 0.05, "gain": 0.92},
        {"type": "cat_purr_chime", "t": sm["e16"]["start"] + 1.2, "gain": 0.80},
        {"type": "pop_5k",         "t": sm["e17a"]["start"] + 0.8, "gain": 0.88},
    ]
    render_sfx_stem(duration, sim_events, [(sil_start, sil_end)], sfx_sim)

    # Sharp 3-beat HUSS whoosh/hit combos + comic Gala SFX from real studio sfx-kit WAVs!
    kit_hits = [
        # Huss #1 (3-beat combo!)
        ("whoosh-1.wav", sm["e01b"]["start"],        0.85),
        ("whoosh-2.wav", sm["e01b"]["start"] + 0.34, 0.88),
        ("hit.wav",      sm["e01b"]["start"] + 0.68, 0.90),
        ("pop.wav",      sm["e03"]["start"],         0.68),
        # Huss #2 (3-beat combo!)
        ("whoosh-1.wav", sm["e06"]["start"],         0.85),
        ("whoosh-2.wav", sm["e06"]["start"] + 0.32,  0.88),
        ("snap.wav",     sm["e06"]["start"] + 0.64,  0.90),
        ("camera.wav",   sm["e08a"]["start"] + 0.4,  0.76),
        ("click.wav",    sm["e09a"]["start"] + 0.2,  0.70),
        ("drop.wav",     sm["e10"]["start"] + 0.2,   0.82),
        # Midnight Dong!
        ("ting.wav",     sm["e11"]["start"] + 0.02,  0.96),
        ("break.wav",    sm["e13"]["start"] + 0.9,   0.84),
        # Barn doors blast open + Huss #3 climax combo!
        ("hit.wav",      sm["e14a"]["start"] + 0.35, 0.92),
        ("whoosh-1.wav", sm["e15"]["start"],         0.92),
        ("whoosh-2.wav", sm["e15"]["start"] + 0.32,  0.94),
        ("whoosh-3.wav", sm["e15"]["start"] + 0.64,  0.96),
        ("break.wav",    sm["e17a"]["start"] + 0.6,  0.86),
        ("drop.wav",     sm["e17a"]["start"] + 2.1,  0.78),
        ("ting.wav",     sm["e17b"]["start"],        0.72),
        # Loop Huss #4!
        ("whoosh-1.wav", sm["e18b"]["start"],        0.85),
        ("whoosh-2.wav", sm["e18b"]["start"] + 0.32, 0.88),
        ("snap.wav",     sm["e18b"]["start"] + 0.64, 0.90),
    ]
    ep1.overlay_kit_sfx(sfx_sim, kit_hits, [(sil_start, sil_end)], sfx_all)

    print("[audio 3/3] Mastering Chipmunk Voiceover (-14 LUFS) + Studio SFX + Dynamic BGM...")
    subprocess.run([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-i", VO_WAV,
        "-i", bgm_wav,
        "-i", sfx_all,
        "-filter_complex",
        (
            "[0:a]aresample=48000,aformat=channel_layouts=stereo,loudnorm=I=-14:TP=-1.5:LRA=11[vo];"
            "[1:a]aresample=48000,volume=0.28[bg];"
            "[2:a]aresample=48000,volume=0.72[sfx];"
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

    # Exact Episode 2 story cut anchors from vo-words-ep2.json
    t_huss1    = sm["e01b"]["start"]
    t_party    = sm["e02"]["start"]
    t_rule     = sm["e03"]["start"]
    t_sterling = sm["e04"]["start"]
    t_lemonade = sm["e05"]["start"]
    t_huss2    = sm["e06"]["start"]
    t_briggs   = sm["e07"]["start"]
    t_chloe    = sm["e08a"]["start"]
    t_mic      = sm["e09a"]["start"]
    t_spit     = sm["e10"]["start"]
    sil_start  = sm["drop"]["start"]
    sil_end    = sm["drop"]["end"]
    t_dong     = sm["e11"]["start"]
    t_tsunami  = sm["e12a"]["start"]
    t_broke    = sm["e13"]["start"]
    t_barnopen = sm["e14a"]["start"]
    t_slide    = sm["e14b"]["start"]
    t_huss3    = sm["e15"]["start"]
    t_golden   = sm["e16"]["start"]
    t_explode  = sm["e17a"]["start"]
    t_grinned  = sm["e17b"]["start"]
    t_invite   = sm["e18a"]["start"]
    t_loop     = sm["e18b"]["start"]

    karaoke_chunks = build_karaoke_chunks(vo_data["words"], max_words=4, max_chars=20)

    # Load real photographic PBR textures from roblox-shorts-skill-suite
    plaza_tile  = ep1.load_suite_tex("tiles.jpg",  (128, 128), tint_rgb=(130, 88, 225), add_studs=True, brightness=1.08, sat=1.35)
    barn_tile   = ep1.load_suite_tex("planks.jpg", (128, 128), tint_rgb=(195, 138, 86), add_studs=False, brightness=0.95)
    gold_tile   = ep1.load_suite_tex("stone.jpg",  (128, 128), tint_rgb=(255, 206, 74), add_studs=True, brightness=1.22, sat=1.40)
    brick_tex   = ep1.load_suite_tex("brick.jpg",  (128, 128), tint_rgb=(210, 128, 122), brightness=1.02)
    stone_tex   = ep1.load_suite_tex("stone.jpg",  (128, 128), tint_rgb=(188, 194, 215), brightness=1.08)
    planks_tex  = ep1.load_suite_tex("planks.jpg", (128, 128), tint_rgb=(210, 154, 102), brightness=1.02)
    wood_tex    = ep1.load_suite_tex("wood.jpg",   (128, 128), tint_rgb=(176, 124, 78), brightness=0.98)

    plaza_slab = ep1.tile_slab(plaza_tile, 4, 1)
    barn_slab  = ep1.tile_slab(barn_tile,  4, 1)
    gold_slab  = ep1.tile_slab(gold_tile,  4, 1)

    tree_leaf = Image.open(os.path.join(SUITE_TREES, "island_tree_01-0.png")).convert("RGBA")

    cardigan_tex = make_fabric_cardigan(128)
    denim_tex    = make_denim_tex(96)
    suit_tex     = make_suit_tex(128)
    tux_tex      = make_purple_tux_tex(128)
    tropical_tex = make_tropical_shirt_tex(128)
    chloe_jacket = make_hoodie_tex(128, (14, 155, 170))

    clock_1158 = make_gala_clock_tex(is_midnight=False)
    clock_1200 = make_gala_clock_tex(is_midnight=True)
    rule_plaque = make_rule_plaque_tex(planks_tex)
    invite_tex  = make_invite_scroll_tex()

    gary_faces    = [ep1.make_hero_face_tex(i) for i in range(7)]
    cat_pink_tex  = ep1.make_cat_face_tex("cat-pink.png")
    cat_gold_tex  = ep1.make_cat_face_tex("cat-gold.png")
    cat_gal_tex   = ep1.make_cat_face_tex("cat-galaxy.png")
    cat_diam_tex  = make_diamond_cat_face_tex()

    mayor_tired   = ep1.make_char_face("mayor_tired")
    mayor_grin    = ep1.make_char_face("mayor_grin")
    mayor_shock   = make_sterling_shock_face()
    briggs_smug   = ep1.make_char_face("briggs_smug")
    briggs_shock  = ep1.make_char_face("briggs_shock")
    briggs_dizzy  = make_briggs_dizzy_face()
    chloe_laugh   = ep1.make_char_face("chloe_laugh")
    chloe_shock   = ep1.make_char_face("chloe_shock")
    cit_face      = make_citizen_smile_face()

    # Pre-bake rich Episode 2 atmospheric sky domes
    bg_gala    = build_world_backdrop("cyberpunk_neon_alley", RW, RH, t=1.2, pan_x=0.0)
    bg_barn    = Image.new("RGBA", (RW, RH), (74, 46, 26, 255))
    bg_royal   = build_world_backdrop("roblox_royal_plaza", RW, RH, t=1.6, pan_x=0.0)
    bg_climax  = build_world_backdrop("gacha_golden_sanctuary", RW, RH, t=1.0, pan_x=0.0)
    bg_black   = Image.new("RGBA", (RW, RH), (4, 6, 12, 255))

    def render_frame(t: float) -> Image.Image:
        # ==============================================================
        # ACT 1A (0 -> t_huss1): NEON CAT GALA PARTY ESTABLISH
        # ==============================================================
        if t < t_huss1:
            p = t / max(0.1, t_huss1)
            frame = bg_gala.copy()
            cam_pos = (-1.6 + p * 3.2, 3.2 - p * 0.4, -8.2 + p * 1.1)
            sc = Scene3D(RW, RH, cam_pos, (0.0, 2.1, 2.8), fov_deg=50, preset="neon_plaza")
            ep1.add_textured_ground(sc, plaza_slab)
            ep1.draw_3d_town_hall(sc, 0.0, 12.0, brick_tex, stone_tex, clock_1158)
            draw_gala_stage(sc, planks_tex, stone_tex, t)
            ep1.add_photo_tree(sc, tree_leaf, -6.2, 8.2, 6.8)
            ep1.add_photo_tree(sc, tree_leaf,  6.2, 8.2, 6.8)

            # Party crowd dancing wildly under neon disco beams with smiling party faces!
            for idx_c, (cx, cz, cyaw) in enumerate([(-3.2, 1.8, 0.32), (-1.4, 1.4, 0.12), (1.4, 1.4, -0.12),
                                                    (3.2, 1.8, -0.32), (-4.4, 4.4, 0.40), (4.4, 4.4, -0.40)]):
                draw_party_citizen(sc, cx, cz, cyaw, seed=idx_c + 12, t=t, face_tex=cit_face, state="cheer")
            ep1.draw_3d_cat(sc, (0.0, 1.0, 2.6), 0.95, yaw=math.sin(t * 2) * 0.3, tilt_z=0, t=t,
                            body_col=(255, 132, 186), ear_col=(244, 92, 160), face_tex=cat_pink_tex, bounce=0.55)
            sc.add_particles(t, count=18, seed=11, bounds=(-4.5, 4.5, 1.0, 6.0, 0.5, 8.0), color=(232, 121, 249), size=0.14, rise_speed=-0.7)
            ep1.render_scene_with_billboards(sc, frame)
            d = ImageDraw.Draw(frame, "RGBA")
            ep1.draw_text(d, (360, 148), "CAT GALA NIGHT", F_BIG, (255, 224, 66), (70, 18, 120), 5)
            rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.65, bloom_threshold=185, contrast=1.12, saturation=1.22, vignette_strength=0.22)

        # ==============================================================
        # ACT 1B (t_huss1 -> t_rule): HUSS! HUSS! HUSS! MIDNIGHT BARN GRIND!
        # ==============================================================
        elif t < t_rule:
            frame = bg_barn.copy()
            if t < t_party:  # Rapid 3-snap anime close-up cuts on Gary HUSSING!
                sub = int((t - t_huss1) / max(0.1, (t_party - t_huss1) / 3.0)) % 3
                cam_specs = [
                    ((-1.1, 2.4, -4.1), (0.2, 2.0, 1.9)),
                    (( 1.2, 2.3, -4.0), (0.1, 2.0, 1.9)),
                    (( 0.0, 2.6, -3.9), (0.15, 2.1, 1.9)),
                ]
                cam_pos, target = cam_specs[sub]
                huss_on = True
            else:  # Wide moody spotlight barn shot (All 500 citizens dancing while I'm locked inside my barn!)
                p = (t - t_party) / max(0.1, t_rule - t_party)
                cam_pos = (-0.8 + p * 1.6, 2.6, -5.8 + p * 0.8)
                target = (0.0, 2.1, 2.2)
                huss_on = True

            sc = Scene3D(RW, RH, cam_pos, target, fov_deg=48, preset="golden_heroic")
            ep1.add_textured_ground(sc, barn_slab, x_half=18.0)
            draw_barn_interior_set(sc, planks_tex, wood_tex, clock_1158, t)
            # Single golden spotlight shaft over Gary!
            sc.add_box((0.0, 4.4, 2.2), (2.2, 8.2, 0.25), color=(255, 242, 180), outline=None, unlit=True)
            draw_gary_ep2(sc, (-0.25, 0.0, 1.8), yaw=0.08, t=t, face_tex=gary_faces[4],
                          cardigan_tex=cardigan_tex, denim_tex=denim_tex, huss_mode=huss_on, hold_spatulas=True, wear_mayor_hat=True)
            ep1.draw_3d_cat(sc, (1.55, 2.05 + math.sin(t * 3.5) * 0.18, 2.6), 0.96, yaw=-0.35, tilt_z=0, t=t,
                            body_col=(49, 46, 129), ear_col=(56, 208, 255), face_tex=cat_gal_tex, glow=True)
            sc.add_particles(t, count=14, seed=21, bounds=(-3.0, 3.0, 1.0, 4.5, 0.5, 4.5), color=(255, 224, 72), size=0.14, rise_speed=1.1)
            ep1.render_scene_with_billboards(sc, frame)
            d = ImageDraw.Draw(frame, "RGBA")
            if t < t_party:
                ep1.draw_text(d, (360, 170), "HUSS! HUSS! HUSS!", F_HUGE, (255, 232, 66), (120, 34, 8), 6)
            rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.62, bloom_threshold=186, contrast=1.14, saturation=1.16, vignette_strength=0.28, sun_rays=True)

        # ==============================================================
        # ACT 1C (t_rule -> t_lemonade): GALA RULE #1 PLAQUE & STERLING'S 90,000G FLASHBACK
        # ==============================================================
        elif t < t_lemonade:
            frame = bg_royal.copy()
            if t < t_sterling:  # Unobstructed close-up on GALA RULE #1 wooden plaque & ticking clocktower!
                p = (t - t_rule) / max(0.1, t_sterling - t_rule)
                cam_pos = (0.0, 2.05, -2.8 + p * 0.5)
                target = (0.0, 1.95, 2.6)
                sc = Scene3D(RW, RH, cam_pos, target, fov_deg=48, preset="golden_heroic")
                ep1.add_textured_ground(sc, plaza_slab)
                ep1.draw_3d_town_hall(sc, 0.0, 10.6, brick_tex, stone_tex, clock_1158)
                # Wooden sign post holding GALA RULE #1 right in clear foreground!
                sc.add_box((-1.15, 0.9, 2.65), (0.22, 1.8, 0.22), color=(112, 68, 32))
                sc.add_box(( 1.15, 0.9, 2.65), (0.22, 1.8, 0.22), color=(112, 68, 32))
                sc.add_box((0.0, 2.05, 2.60), (2.75, 1.38, 0.16), color=(138, 86, 40), front_tex=rule_plaque)
                ep1.render_scene_with_billboards(sc, frame)
            else:  # Comic flashback: Tired Mayor Sterling clutching empty 90,000G vault surrounded by hungry cats!
                p = (t - t_sterling) / max(0.1, t_lemonade - t_sterling)
                cam_pos = (-1.0 + p * 2.0, 2.35, -6.2 + p * 0.6)
                target = (0.0, 1.9, 2.4)
                sc = Scene3D(RW, RH, cam_pos, target, fov_deg=48, preset="golden_heroic")
                ep1.add_textured_ground(sc, plaza_slab)
                ep1.draw_3d_town_hall(sc, 0.0, 11.4, brick_tex, stone_tex, clock_1200)
                ep1.draw_3d_mayor(sc, (0.0, 0.0, 2.4), yaw=0.05, t=t, face_tex=mayor_tired, suit_tex=suit_tex,
                                  wood_tex=wood_tex, has_hat=True, hand_shake=0.08, hold_hoe=False)
                # Empty open gold treasure chest beside Sterling!
                sc.add_box((-2.1, 0.55, 2.2), (1.35, 0.95, 0.95), rot=(0, 0.35, 0), color=(138, 78, 28))
                sc.add_box((-2.1, 1.06, 2.2), (1.20, 0.12, 0.80), rot=(0, 0.35, 0), color=(24, 24, 34))
                for ci in range(6):
                    draw_stray_cat_mini(sc, -3.0 + ci * 1.2, 0.0, 1.2 + (ci % 2) * 1.8, (ci - 2.5) * -0.2, ci + 3, t)
                ep1.render_scene_with_billboards(sc, frame)
                d = ImageDraw.Draw(frame, "RGBA")
                ep1.draw_text(d, (360, 158), "-90,000 GOLD", F_HUGE, (248, 113, 113), (68, 12, 18), 6)
            rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.48, bloom_threshold=195, contrast=1.10, saturation=1.12, vignette_strength=0.22)

        # ==============================================================
        # ACT 1D (t_lemonade -> t_briggs): RETIRED STERLING CHILLING -> GARY HUSS #2!
        # ==============================================================
        elif t < t_briggs:
            if t < t_huss2 - 1.2:  # Sterling lounging in tropical shirt & shades sipping lemonade!
                frame = bg_gala.copy()
                p = (t - t_lemonade) / max(0.1, (t_huss2 - 1.2) - t_lemonade)
                sc = Scene3D(RW, RH, (-0.5 + p * 1.0, 2.4, -4.8), (0.0, 2.2, 2.2), fov_deg=46, preset="neon_plaza")
                ep1.add_textured_ground(sc, plaza_slab)
                ep1.draw_3d_town_hall(sc, 0.0, 11.8, brick_tex, stone_tex, clock_1158)
                draw_sterling_party(sc, (0.0, 0.0, 2.2), yaw=-0.12, t=t, face_tex=mayor_grin, tropical_tex=tropical_tex, sunglasses=True, hold_lemonade=True)
                for idx_c, (cx, cz, cyaw) in enumerate([(-2.6, 3.6, 0.30), (2.6, 3.6, -0.30)]):
                    draw_party_citizen(sc, cx, cz, cyaw, seed=idx_c + 20, t=t, face_tex=cit_face, state="cheer")
                ep1.render_scene_with_billboards(sc, frame)
            else:  # Smash cut back to Gary wrapping tuna towers at lightspeed + HUSS #2!
                frame = bg_barn.copy()
                sub = int(t * 4.5) % 2
                cam_pos = (-1.1 if sub == 0 else 1.1, 2.35, -4.1)
                sc = Scene3D(RW, RH, cam_pos, (0.1, 2.0, 2.0), fov_deg=48, preset="golden_heroic")
                ep1.add_textured_ground(sc, barn_slab, x_half=18.0)
                draw_barn_interior_set(sc, planks_tex, wood_tex, clock_1158, t)
                draw_gary_ep2(sc, (-0.25, 0.0, 1.8), yaw=0.1, t=t, face_tex=gary_faces[4],
                              cardigan_tex=cardigan_tex, denim_tex=denim_tex, huss_mode=True, hold_spatulas=True, wear_mayor_hat=True)
                ep1.draw_3d_cat(sc, (1.55, 2.05 + math.sin(t * 4) * 0.18, 2.6), 0.96, yaw=-0.35, tilt_z=0, t=t,
                                body_col=(49, 46, 129), ear_col=(56, 208, 255), face_tex=cat_gal_tex, glow=True)
                ep1.render_scene_with_billboards(sc, frame)
                if t >= t_huss2:
                    d = ImageDraw.Draw(frame, "RGBA")
                    ep1.draw_text(d, (360, 168), "HUSS! HUSS! HUSS!", F_HUGE, (255, 232, 66), (120, 34, 8), 6)
            rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.58, bloom_threshold=190, contrast=1.12, saturation=1.18, vignette_strength=0.22)

        # ==============================================================
        # ACT 2 (t_briggs -> sil_start): BRIGGS IN PURPLE TUX -> CHLOE MOCKS -> BRIGGS TAKES MIC -> STERLING SPITS LEMONADE!
        # ==============================================================
        elif t < sil_start:
            frame = bg_gala.copy()
            if t < t_chloe:  # 2A: Briggs flexing Purple Tux + unobstructed 25,000 CPS Diamond Cat on glowing VIP stage!
                p = (t - t_briggs) / max(0.1, t_chloe - t_briggs)
                cam_pos = (-0.6 + p * 1.0, 2.70, -5.8 + p * 0.4)
                target = (0.1, 2.25, 2.5)
            elif t < t_mic:  # 2B: Chloe livestreaming scanner laughing + mocking Gary!
                p = (t - t_chloe) / max(0.1, t_mic - t_chloe)
                cam_pos = (1.8 - p * 0.4, 2.4, -4.6)
                target = (2.2, 2.0, 2.2)
            elif t < t_spit:  # 2C: Briggs grabbing golden microphone smirking & promising to pay!
                p = (t - t_mic) / max(0.1, t_spit - t_mic)
                cam_pos = (-0.8, 2.55, -4.4 + p * 0.7)
                target = (-0.6, 2.35, 2.5)
            else:  # 2D: Tight shock cut on Sterling spitting lemonade yelling "You didn't count the cats!"
                p = (t - t_spit) / max(0.1, sil_start - t_spit)
                cam_pos = (-3.0, 2.45, -2.8 + p * 0.4)
                target = (-3.2, 2.35, 2.0)

            sc = Scene3D(RW, RH, cam_pos, target, fov_deg=48, preset="neon_plaza")
            ep1.add_textured_ground(sc, plaza_slab)
            ep1.draw_3d_town_hall(sc, 0.0, 12.6, brick_tex, stone_tex, clock_1158)
            draw_gala_stage(sc, planks_tex, stone_tex, t)
            ep1.add_photo_tree(sc, tree_leaf, -6.2, 8.0, 6.6)
            ep1.add_photo_tree(sc, tree_leaf,  6.2, 8.0, 6.6)

            # Briggs in sparkling Purple Gala Tuxedo on the VIP stage!
            ep1.draw_3d_briggs(sc, (-0.95, 0.84, 2.6), yaw=0.14, t=t, face_tex=briggs_smug,
                               hoodie_tex=tux_tex, laughing=(t >= t_mic))
            # Tiny silver gourmet platter + 50kG pouch on stage beside Briggs
            sc.add_box((0.10, 1.00, 2.1), (0.85, 0.14, 0.65), color=(226, 232, 240), unlit=True)
            sc.add_box((0.10, 1.20, 2.1), (0.34, 0.24, 0.34), color=(255, 214, 52), unlit=True)
            # Briggs's 25,000 CPS Sparkling Diamond Cat — 100% UNOBSTRUCTED right beside Briggs on stage!
            ep1.draw_3d_cat(sc, (0.95, 0.88, 2.75), 0.98, yaw=-0.22, tilt_z=0, t=t,
                            body_col=(125, 211, 252), ear_col=(56, 189, 248), face_tex=cat_diam_tex, bounce=0.38, glow=True)
            # Chloe waving glowing scanner & laughing cleanly to the right (zero overlap on Diamond Cat!)
            ep1.draw_3d_chloe(sc, (2.65, 0.0, 1.9), yaw=-0.30, t=t, face_tex=chloe_laugh, jacket_tex=chloe_jacket, waving=(t >= t_chloe))
            # Retired Sterling on left — chilling until t_spit, then spitting lemonade in total shock!
            spit_p = max(0.0, (t - t_spit) / max(0.2, sil_start - t_spit)) if t >= t_spit else 0.0
            draw_sterling_party(sc, (-3.2, 0.0, 2.0), yaw=0.40, t=t,
                                face_tex=mayor_shock if t >= t_spit else mayor_grin,
                                tropical_tex=tropical_tex, sunglasses=(t < t_spit), hold_lemonade=True, spit_prog=spit_p)

            for idx_c, (cx, cz, cyaw) in enumerate([(-4.6, 5.2, 0.4), (4.6, 5.2, -0.4)]):
                draw_party_citizen(sc, cx, cz, cyaw, seed=idx_c + 40, t=t, face_tex=cit_face, state="laugh" if t >= t_chloe else "cheer")
            ep1.render_scene_with_billboards(sc, frame)
            d = ImageDraw.Draw(frame, "RGBA")
            if t < t_chloe:
                ep1.draw_text(d, (360, 155), "25,000 CPS DIAMOND CAT", F_BIG, (125, 211, 252), (30, 16, 82), 5)
            rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.64, bloom_threshold=186, contrast=1.12, saturation=1.20, vignette_strength=0.22)

        # ==============================================================
        # SILENCE DROP (sil_start -> sil_end): 0.55s DEAD SILENCE — CLOCK HITS 12:00 & COSMIC CAT EYES GLOW!
        # ==============================================================
        elif t < sil_end:
            frame = bg_black.copy()
            lt = t - sil_start
            sc = Scene3D(RW, RH, (0.0, 2.55, -4.15 + lt * 0.45), (0.0, 2.55, 2.0), fov_deg=44, preset="gacha_climax")
            # Glowing Midnight 12:00 Clock cleanly separated above floating Cosmic Galaxy Kitten in pure black spotlight!
            sc.add_box((0.0, 4.18, 2.3), (1.72, 1.72, 0.16), color=(255, 250, 234), front_tex=clock_1200, unlit=True)
            ep1.draw_3d_cat(sc, (0.0, 0.95, 1.9), 1.18, yaw=0.0, tilt_z=0.0, t=t,
                            body_col=(49, 46, 129), ear_col=(56, 208, 255), face_tex=cat_gal_tex, glow=True)
            ep1.render_scene_with_billboards(sc, frame)
            rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.88, bloom_threshold=172, contrast=1.18, saturation=1.22, vignette_strength=0.45)

        # ==============================================================
        # ACT 3A (sil_end -> t_barnopen): DONG! 2,500 CAT TSUNAMI OVERWHELMS BRIGGS'S STAGE!
        # ==============================================================
        elif t < t_barnopen:
            lt = t - sil_end
            frame = bg_gala.copy()
            if t < t_tsunami:  # Midnight Bell shockwave over Town Hall Clocktower!
                sh = math.sin(lt * 70.0) * 0.25 if lt < 0.5 else 0.0
                cam_pos, target = (sh, 3.4, -7.8), (0.0, 4.0, 5.0)
            elif t < t_broke:  # Wide jaw-dropping reveal of Cosmic Beacon + 2,500-Cat Tsunami flooding Briggs's stage!
                p = (t - t_tsunami) / max(0.1, t_broke - t_tsunami)
                cam_pos = (-1.2 + p * 2.4, 3.0, -7.8 + p * 0.8)
                target = (0.0, 2.0, 2.4)
            else:  # Tight comedy panic: Briggs broke (0G) & Chloe covering ears while cats swarm!
                p = (t - t_broke) / max(0.1, t_barnopen - t_broke)
                cam_pos = (0.2 + math.sin(t * 28.0) * 0.10, 2.5, -5.0 + p * 0.6)
                target = (0.2, 2.1, 2.5)

            sc = Scene3D(RW, RH, cam_pos, target, fov_deg=50, preset="neon_plaza")
            ep1.add_textured_ground(sc, plaza_slab)
            ep1.draw_3d_town_hall(sc, 0.0, 12.6, brick_tex, stone_tex, clock_1200)
            draw_gala_stage(sc, planks_tex, stone_tex, t)

            # Sky-piercing Cosmic Galaxy Beacon summoning 2,500 cats!
            sc.add_box((0.0, 5.4, 4.6), (1.8, 10.5, 0.30), color=(125, 211, 252), outline=None, unlit=True)
            ep1.draw_3d_cat(sc, (0.0, 3.9 + math.sin(t * 3.5) * 0.2, 4.2), 1.18, yaw=math.sin(t * 1.6) * 0.4, tilt_z=0, t=t,
                            body_col=(49, 46, 129), ear_col=(56, 208, 255), face_tex=cat_gal_tex, glow=True)

            # Shocked Briggs & Chloe trapped on the stage!
            ep1.draw_3d_briggs(sc, (-1.1, 0.84, 2.8), yaw=0.25, t=t, face_tex=briggs_shock, hoodie_tex=tux_tex, shocked=True)
            ep1.draw_3d_chloe(sc, (1.55, 0.84, 2.8), yaw=-0.25, t=t, face_tex=chloe_shock, jacket_tex=chloe_jacket, shocked=True, drop_prog=0.0)

            # MASSIVE TSUNAMI OF HUNGRY COLORFUL STRAY CATS POURING ACROSS THE PLAZA & STAGE!
            cat_grid = [
                (-3.4, 0.0, 1.2), (-2.2, 0.0, 1.0), (-1.0, 0.0, 0.8), (0.2, 0.0, 1.0), (1.4, 0.0, 0.9), (2.6, 0.0, 1.1), (3.6, 0.0, 1.4),
                (-3.0, 0.0, 2.6), (-2.2, 0.84, 2.0), (-0.2, 0.84, 1.9), (0.8, 0.84, 2.0), (2.6, 0.84, 2.1), (3.4, 0.0, 2.8),
                (-3.8, 0.0, 4.2), (3.8, 0.0, 4.2),
            ]
            for idx_k, (kx, ky, kz) in enumerate(cat_grid):
                draw_stray_cat_mini(sc, kx, ky, kz, (idx_k - 7) * -0.06, idx_k + 50, t, golden=False)

            ep1.render_scene_with_billboards(sc, frame)
            d = ImageDraw.Draw(frame, "RGBA")
            if t < t_broke:
                ep1.draw_text(d, (360, 158), "2,500 HUNGRY CATS!", F_HUGE, (255, 224, 66), (95, 16, 130), 6)
            else:
                ep1.draw_text(d, (360, 158), "WALLET: 0 GOLD", F_HUGE, (248, 113, 113), (68, 12, 18), 6)
            rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.72, bloom_threshold=182, contrast=1.14, saturation=1.20, vignette_strength=0.22)
            if lt < 0.25:
                rgb = Image.blend(rgb, Image.new("RGB", (RW, RH), (255, 250, 220)), max(0.0, 1.0 - lt / 0.25))

        # ==============================================================
        # ACT 3B (t_barnopen -> t_explode): GARY SLIDES IN -> HUSS! HUSS! HUSS! GOLDEN FEAST TOSS!
        # ==============================================================
        elif t < t_explode:
            lt = t - t_barnopen
            frame = bg_climax.copy()
            if t < t_huss3:  # Barn doors blast open -> Gary sliding in with giant Golden Tower of Tuna Feasts!
                p = lt / max(0.1, t_huss3 - t_barnopen)
                cam_pos = (-1.6 + p * 2.2, 2.45, -6.2 + p * 0.8)
                target = (0.0, 2.1, 2.3)
            elif t < t_golden:  # Ultra-hype 3-cut HUSS! HUSS! HUSS! bowl toss climax (clean framing!)
                sub = int((t - t_huss3) / max(0.1, (t_golden - t_huss3) / 3.0)) % 3
                cam_pos, target = [((-1.5, 2.35, -5.0), (0.0, 2.1, 2.2)),
                                   (( 1.5, 2.40, -5.0), (0.0, 2.1, 2.2)),
                                   (( 0.0, 2.65, -5.4), (0.0, 2.2, 2.2))][sub]
            else:  # Wide golden celebration: flying tuna bowls & every single cat glowing golden!
                p = (t - t_golden) / max(0.1, t_explode - t_golden)
                cam_pos = (0.0, 3.0 + p * 0.4, -7.8)
                target = (0.0, 2.1, 2.4)

            sc = Scene3D(RW, RH, cam_pos, target, fov_deg=50, preset="gacha_climax")
            ep1.add_textured_ground(sc, gold_slab)
            ep1.draw_3d_town_hall(sc, 0.0, 12.8, brick_tex, stone_tex, clock_1200)
            sc.add_box((0.0, 4.8, 3.6), (2.4, 10.6, 0.35), color=(255, 252, 212), outline=None, unlit=True)

            # Gary sliding in with Golden Mayor Hat + Curved White Headphones + Dual Golden Spatulas!
            gx = lerp(-2.2, 0.0, smoothstep(0.0, 1.0, lt / 1.4)) if t < t_huss3 else 0.0
            draw_gary_ep2(sc, (gx, 0.0, 2.1), yaw=0.05, t=t, face_tex=gary_faces[3],
                          cardigan_tex=cardigan_tex, denim_tex=denim_tex,
                          huss_mode=(t >= t_huss3), hold_spatulas=True, wear_mayor_hat=True, slide_lean=0.14 if t < t_huss3 else 0.0)

            # Giant Golden Feast Cart / Tower beside Gary!
            sc.add_box((gx + 1.85, 0.65, 2.4), (1.7, 1.25, 1.3), color=(234, 179, 8), unlit=True)
            for ti in range(4):
                draw_tuna_bowl(sc, (gx + 1.85, 1.30 + ti * 0.44, 2.4), scale=0.88, yaw=t * 1.5 + ti, glow=True)

            # Flying Golden Tuna Bowls rocketing cleanly to the left & right flanks (never blocking Gary's face/hat!)
            if t >= t_huss3:
                ft = t - t_huss3
                for bi in range(6):
                    side_s = -1.0 if bi % 2 == 0 else 1.0
                    prog = ((ft * 1.6 + bi * 0.27) % 1.0)
                    bx = side_s * (1.7 + prog * 2.4)
                    by = 2.6 + math.sin(prog * math.pi) * 2.1
                    bz = 2.4 + (bi % 3 - 1) * 0.6
                    draw_tuna_bowl(sc, (bx, by, bz), scale=0.70, yaw=t * 5 + bi, glow=True)

            # Floating Cosmic Galaxy Kitten cleanly inside the frame + Cats transforming GOLDEN and purring!
            ep1.draw_3d_cat(sc, (-1.65, 2.75 + math.sin(t * 3.5) * 0.18, 3.0), 1.08, yaw=0.30, tilt_z=0, t=t,
                            body_col=(49, 46, 129), ear_col=(56, 208, 255), face_tex=cat_gal_tex, glow=True)
            is_gold = (t >= t_golden)
            for idx_k, (kx, kz) in enumerate([(-3.2, 1.2), (-1.7, 1.0), (1.6, 1.0), (3.1, 1.3), (-2.8, 3.8), (2.8, 3.8)]):
                draw_stray_cat_mini(sc, kx, 0.0, kz, (idx_k - 2.5) * -0.15, idx_k + 70, t, golden=is_gold)

            sc.add_particles(t, count=18, seed=77, bounds=(-4.5, 4.5, 0.8, 5.8, 0.5, 7.5), color=(255, 236, 92), size=0.16, rise_speed=1.1)
            ep1.render_scene_with_billboards(sc, frame)
            d = ImageDraw.Draw(frame, "RGBA")
            if t_huss3 <= t < t_golden:
                ep1.draw_text(d, (360, 165), "HUSS! HUSS! HUSS!", F_HUGE, (255, 236, 82), (120, 38, 6), 6)
            elif t >= t_golden:
                ep1.draw_text(d, (360, 165), "2,500 CATS FED!", F_HUGE, (255, 236, 82), (120, 48, 6), 6)
            rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.82, bloom_threshold=180, contrast=1.14, saturation=1.22, vignette_strength=0.16, sun_rays=True)

        # ==============================================================
        # ACT 4 (t_explode -> total_dur): 5,000,000 CPS EXPLOSION -> STERLING GRINS -> 10,000 CATS LOOP!
        # ==============================================================
        else:
            if t < t_grinned:  # Chloe's exploding 5,000,000 CPS scanner + dizzy Briggs on tuna cans + proud Sterling!
                frame = bg_climax.copy()
                p = (t - t_explode) / max(0.1, t_grinned - t_explode)
                cam_pos = (-0.6 + p * 1.2, 2.45, -6.6 + p * 0.4)
                sc = Scene3D(RW, RH, cam_pos, (0.0, 2.0, 2.4), fov_deg=48, preset="cozy_daylight")
                ep1.add_textured_ground(sc, gold_slab)
                ep1.draw_3d_town_hall(sc, 0.0, 12.2, brick_tex, stone_tex, clock_1200)
                # Dizzy Briggs collapsed on shiny empty tuna cans (left)!
                for ci in range(4):
                    sc.add_box((-2.5 + ci * 0.35, 0.22, 2.3 + (ci % 2) * 0.3), (0.36, 0.24, 0.36), color=(190, 204, 222))
                ep1.draw_3d_briggs(sc, (-2.1, 0.24, 2.5), yaw=0.35, t=t, face_tex=briggs_dizzy, hoodie_tex=tux_tex, shocked=True)
                # Shocked Chloe holding sparking exploded tablet (center)!
                ep1.draw_3d_chloe(sc, (0.2, 0.0, 2.5), yaw=0.05, t=t, face_tex=chloe_shock, jacket_tex=chloe_jacket, shocked=True)
                sc.add_particles(t, count=14, seed=88, bounds=(-0.4, 1.2, 1.6, 3.2, 1.5, 2.6), color=(56, 224, 255), size=0.16, rise_speed=1.3)
                # Proud Sterling grinning in black shades (right)!
                draw_sterling_party(sc, (2.3, 0.0, 2.3), yaw=-0.35, t=t, face_tex=mayor_grin, tropical_tex=tropical_tex, sunglasses=True, hold_lemonade=True)
                ep1.render_scene_with_billboards(sc, frame)
                d = ImageDraw.Draw(frame, "RGBA")
                ep1.draw_text(d, (360, 162), "5,000,000 CPS!", F_HUGE, (56, 224, 255), (24, 20, 78), 6)
            elif t < t_invite:  # Tight comedic mic-drop close-up on Sterling grinning: "That boy really hussed."
                frame = bg_climax.copy()
                p = (t - t_grinned) / max(0.1, t_invite - t_grinned)
                sc = Scene3D(RW, RH, (0.0, 2.75, -3.2 + p * 0.35), (0.0, 2.65, 2.0), fov_deg=44, preset="cozy_daylight")
                ep1.add_textured_ground(sc, gold_slab)
                ep1.draw_3d_town_hall(sc, 0.0, 11.4, brick_tex, stone_tex, clock_1200)
                draw_sterling_party(sc, (0.0, 0.0, 2.0), yaw=0.05, t=t, face_tex=mayor_grin, tropical_tex=tropical_tex, sunglasses=True, hold_lemonade=True)
                ep1.render_scene_with_billboards(sc, frame)
            else:  # Finale + Seamless Loop: 10,000 CATS Mega Gala Invite drops -> Gary smirks & HUSSES!
                frame = bg_barn.copy()
                p = (t - t_invite) / max(0.1, total_dur - t_invite)
                sc = Scene3D(RW, RH, (0.0, 2.4, -5.5 + p * 0.6), (0.1, 2.1, 2.0), fov_deg=48, preset="golden_heroic")
                ep1.add_textured_ground(sc, barn_slab, x_half=18.0)
                draw_barn_interior_set(sc, planks_tex, wood_tex, clock_1158, t)
                draw_gary_ep2(sc, (-1.15, 0.0, 1.9), yaw=0.22, t=t,
                              face_tex=gary_faces[4] if t >= t_loop else gary_faces[5],
                              cardigan_tex=cardigan_tex, denim_tex=denim_tex,
                              huss_mode=(t >= t_loop), hold_spatulas=True, wear_mayor_hat=True)
                # Giant floating Golden Invitation Scroll ("MEGA GALA INVITE: 10,000 CATS") with clean spacing!
                sc.add_box((1.55, 2.30 + math.sin(t * 4.0) * 0.10, 2.1), (2.2, 1.25, 0.14),
                           rot=(0, -0.16, 0), color=(254, 243, 199), front_tex=invite_tex, unlit=True)
                ep1.draw_3d_cat(sc, (0.25, 3.65 + math.sin(t * 3.2) * 0.16, 2.8), 1.0, yaw=0.0, tilt_z=0, t=t,
                                body_col=(49, 46, 129), ear_col=(56, 208, 255), face_tex=cat_gal_tex, glow=True)
                ep1.render_scene_with_billboards(sc, frame)
                if t >= t_loop:
                    d = ImageDraw.Draw(frame, "RGBA")
                    ep1.draw_text(d, (360, 162), "HUSS! HUSS! HUSS!", F_HUGE, (255, 232, 66), (120, 34, 8), 6)
            rgb = apply_roblox_post_fx(frame.convert("RGB"), bloom_intensity=0.58, bloom_threshold=190, contrast=1.10, saturation=1.18, vignette_strength=0.18, sun_rays=True)

        # ==============================================================
        # CONTAINER-LESS BIG BOLD KARAOKE CAPTIONS (SYNCED TO CHIPMUNK VOICE!)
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

    # GATE 2: 9-Frame Pre-Render Contact Sheet across all key Episode 2 scenes!
    if args.gate2_sheet:
        sample_ts = [
            1.2,                 # 1. Neon Cat Gala Party Establish
            t_huss1 + 0.45,      # 2. HUSS! HUSS! HUSS! Gary in Midnight Spotlight Barn
            t_rule + 1.5,        # 3. GALA RULE #1 Wooden Plaque & Clocktower
            t_lemonade + 0.9,    # 4. Retired Sterling chilling in tropical shirt & shades + lemonade
            t_briggs + 1.6,      # 5. Briggs in Purple Tux + 25,000 CPS Diamond Cat + Chloe
            sil_start + 0.28,    # 6. 0.55s Dead Silence Drop: 12:00 Clock + Cosmic Cat Spotlight
            t_tsunami + 3.8,     # 7. 2,500-Cat Tsunami swarming Briggs's VIP stage!
            t_huss3 + 0.45,      # 8. HUSS! HUSS! HUSS! Gary sliding in & tossing Golden Tuna Feasts!
            t_invite + 1.8,      # 9. 10,000 CATS Mega Gala Invite Finale & Loop!
        ]
        sheet = Image.new("RGB", (360 * 3, 640 * 3), (10, 12, 18))
        for idx, ts in enumerate(sample_ts):
            im = render_frame(ts).resize((360, 640), Image.Resampling.LANCZOS)
            d = ImageDraw.Draw(im)
            d.rectangle((8, 8, 125, 34), fill=(10, 14, 24))
            d.text((14, 13), f"SHOT {idx + 1} ({ts:.1f}s)", fill=(255, 224, 66))
            sheet.paste(im, ((idx % 3) * 360, (idx // 3) * 640))
        os.makedirs(os.path.dirname(os.path.abspath(args.gate2_sheet)), exist_ok=True)
        sheet.save(args.gate2_sheet)
        print(f"[ok] Saved 9-frame Episode 2 Gate 2 Sheet -> {args.gate2_sheet} (dur={total_dur:.2f}s, sil={sil_start:.2f}..{sil_end:.2f}s)")
        return

    # Full Parallel HD Render
    t0 = time.time()
    master_wav = os.path.join(AUDIO_DIR, "master-mix-ep2.wav")
    if args.reuse_audio and os.path.exists(master_wav) and os.path.getsize(master_wav) > 100000:
        print(f"[audio] Reusing pre-mixed {master_wav}")
    else:
        master_wav = prepare_audio_mix_ep2(segs, total_dur)

    total_frames = int(round(total_dur * FPS))
    os.makedirs(os.path.dirname(OUT_MP4), exist_ok=True)
    n_workers = max(1, min(args.workers, os.cpu_count() or 1))
    print(f"[render] Rendering {total_frames} Episode 2 3D Roblox frames on {n_workers} CPU cores...")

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
        try:
            shutil.copy2(OUT_MP4, ANDROID_COPY)
            print(f"[ok] Copied to {ANDROID_COPY}")
        except Exception as e:
            print(f"[warn] Copy to {ANDROID_COPY} failed: {e}")

    print(f"[DONE] Rendered {OUT_MP4} ({os.path.getsize(OUT_MP4)/(1024*1024):.2f} MB) in {time.time()-t0:.1f}s!")


if __name__ == "__main__":
    main()
