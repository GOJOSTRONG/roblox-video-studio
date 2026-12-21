#!/usr/bin/env python3
"""
High-Contrast Bold-Ink Anime-Roblox Face Generator (v5 — NoahRants Style)
==========================================================================
Generates ultra-crisp 512x512 RGBA transparent face decals matching the viral
"In This Town" Anime-Roblox look (dJiDdRuP96g):
  - Bold black ink outlines (6-9px), bright pure-white expressive sclera,
    dramatic pinpoint-pupil shock eyes, stoic half-lidded commander eyes,
    awakened glowing cyan/gold eyes, and clean expressive anime brows & mouths!

Outputs into: assets/characters/textures/v5/
"""

import math
import os
from PIL import Image, ImageDraw, ImageFilter

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_DIR = os.path.join(REPO_ROOT, "assets", "characters", "textures", "v5")
os.makedirs(OUT_DIR, exist_ok=True)

S = 512
INK = (18, 16, 22, 255)
WHITE = (252, 252, 255, 255)
RED_TONGUE = (210, 68, 76, 255)
MOUTH_DARK = (48, 22, 28, 255)


def new_canvas():
    return Image.new("RGBA", (S, S), (0, 0, 0, 0))


def draw_cheek_blush(im, color=(235, 130, 128, 70), y=318):
    ov = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for cx in (122, 390):
        d.ellipse((cx - 42, y - 20, cx + 42, y + 20), fill=color)
    ov = ov.filter(ImageFilter.GaussianBlur(10))
    return Image.alpha_composite(im, ov)


def draw_wide_shock_eyes(d, pupil_r=11, eye_r=54, iris_col=None, glow_col=None):
    """Iconic NoahRants big round white anime eyes with dramatic pinpoint/glowing pupils!"""
    cy = 242
    for cx in (172, 340):
        # Soft outer glow if awakened
        if glow_col:
            d.ellipse((cx - eye_r - 12, cy - eye_r - 12, cx + eye_r + 12, cy + eye_r + 12), fill=(*glow_col, 90))
        # Crisp black outline + pure white sclera
        d.ellipse((cx - eye_r, cy - eye_r, cx + eye_r, cy + eye_r), fill=WHITE, outline=INK, width=9)
        if iris_col:
            ir = int(eye_r * 0.54)
            d.ellipse((cx - ir, cy - ir, cx + ir, cy + ir), fill=(*iris_col, 255), outline=INK, width=5)
            d.ellipse((cx - pupil_r, cy - pupil_r, cx + pupil_r, cy + pupil_r), fill=INK)
            # Crisp anime specular highlight dot
            d.ellipse((cx - ir + 8, cy - ir + 8, cx - ir + 22, cy - ir + 22), fill=WHITE)
        else:
            # Classic ultra-shocked pinpoint pupil + subtle ring
            d.ellipse((cx - pupil_r, cy - pupil_r, cx + pupil_r, cy + pupil_r), fill=INK)
            d.ellipse((cx - pupil_r - 14, cy - pupil_r - 14, cx + pupil_r + 14, cy + pupil_r + 14), outline=(40, 42, 52, 110), width=3)


def draw_stoic_commander_eyes(d, iris_col=(110, 198, 255), pupil_r=13, sharp_angle=0):
    """Iconic NoahRants hq2 Commander half-lidded sharp rectangular/almond anime eyes!"""
    cy = 246
    for side, cx in ((-1, 174), (1, 338)):
        w, h = 58, 44
        # Eye white box with rounded corners
        d.rounded_rectangle((cx - w, cy - h + 6, cx + w, cy + h), radius=18, fill=WHITE, outline=INK, width=8)
        # Iris + pupil
        ir = 28
        d.ellipse((cx - ir, cy - ir + 8, cx + ir, cy + ir + 8), fill=(*iris_col, 255), outline=INK, width=5)
        d.ellipse((cx - pupil_r, cy - pupil_r + 8, cx + pupil_r, cy + pupil_r + 8), fill=INK)
        d.ellipse((cx - 16, cy - 10, cx - 4, cy + 2), fill=WHITE)
        # Heavy upper anime eyelid bar (creates cold authority / half-lidded stare!)
        y_in = cy - h + 18 + sharp_angle
        y_out = cy - h + 10 - sharp_angle
        p_left = (cx - w - 6, y_out if side < 0 else y_in)
        p_right = (cx + w + 6, y_in if side < 0 else y_out)
        d.polygon([
            (p_left[0], p_left[1] - 26),
            (p_right[0], p_right[1] - 26),
            p_right,
            p_left,
        ], fill=(0, 0, 0, 0))
        d.line([p_left, p_right], fill=INK, width=13)


def draw_brows(d, style="shock", col=INK):
    if style == "shock":
        d.arc((112, 134, 224, 196), start=200, end=340, fill=col, width=10)
        d.arc((288, 134, 400, 196), start=200, end=340, fill=col, width=10)
    elif style == "fierce":
        d.line([(106, 166), (228, 198)], fill=col, width=14)
        d.line([(406, 166), (284, 198)], fill=col, width=14)
    elif style == "stoic":
        d.line([(108, 182), (232, 188)], fill=col, width=13)
        d.line([(404, 182), (280, 188)], fill=col, width=13)
    elif style == "smug":
        d.line([(110, 174), (228, 192)], fill=col, width=12)
        d.arc((284, 154, 406, 212), start=200, end=335, fill=col, width=12)
    elif style == "serene":
        d.arc((118, 152, 228, 206), start=205, end=335, fill=col, width=9)
        d.arc((284, 152, 394, 206), start=205, end=335, fill=col, width=9)


def draw_mouth(d, style="shock_o"):
    if style == "shock_o":
        d.rounded_rectangle((226, 338, 286, 396), radius=24, fill=MOUTH_DARK, outline=INK, width=8)
        d.ellipse((238, 368, 274, 392), fill=RED_TONGUE)
    elif style == "grit":
        d.rounded_rectangle((188, 344, 324, 392), radius=16, fill=WHITE, outline=INK, width=8)
        d.line([(194, 368), (318, 368)], fill=INK, width=5)
        for gx in (224, 256, 288):
            d.line([(gx, 348), (gx, 388)], fill=INK, width=4)
    elif style == "stoic_frown":
        d.line([(212, 364), (300, 358)], fill=INK, width=9)
        d.line([(242, 384), (272, 384)], fill=(70, 56, 52, 160), width=5)
    elif style == "smirk":
        d.arc((198, 322, 326, 384), start=12, end=142, fill=INK, width=9)
    elif style == "smile":
        d.arc((206, 322, 306, 378), start=15, end=165, fill=INK, width=8)
    elif style == "royal_smirk":
        d.arc((194, 324, 324, 386), start=10, end=145, fill=(176, 26, 56, 255), width=11)
        d.arc((194, 324, 324, 386), start=12, end=140, fill=INK, width=4)


def draw_beard_stubble(d, col=(84, 76, 74, 240), hi=(165, 162, 162, 220)):
    """Clean stylized commander beard/goatee for Valley Tom v5."""
    # Jawline chin beard
    d.polygon([
        (134, 310), (154, 398), (206, 434), (306, 434),
        (358, 398), (378, 310), (350, 312), (334, 382),
        (296, 404), (216, 404), (178, 382), (162, 312),
    ], fill=col, outline=INK)
    # Mustache
    d.arc((184, 324, 328, 388), start=192, end=348, fill=col, width=18)
    # Silver commander streaks
    for sx in (188, 256, 324):
        d.line([(sx, 392), (sx, 424)], fill=hi, width=6)


def build_all():
    # 1. King Gary (v5) — Awakened Wide-Eyed Glowing Cyan Power Face + Shocked Crowd Face
    im = new_canvas()
    im = draw_cheek_blush(im, (238, 138, 132, 65))
    d = ImageDraw.Draw(im)
    draw_wide_shock_eyes(d, pupil_r=10, eye_r=54, iris_col=(118, 226, 255), glow_col=(80, 220, 255))
    draw_brows(d, "fierce", col=(142, 102, 42, 255))
    draw_mouth(d, "grit")
    im.save(os.path.join(OUT_DIR, "gary_v5_awakened.png"))

    im = new_canvas()
    im = draw_cheek_blush(im, (238, 140, 134, 60))
    d = ImageDraw.Draw(im)
    draw_wide_shock_eyes(d, pupil_r=11, eye_r=56, iris_col=(156, 228, 255), glow_col=(100, 210, 255))
    draw_brows(d, "shock", col=(142, 102, 42, 255))
    draw_mouth(d, "shock_o")
    im.save(os.path.join(OUT_DIR, "gary_v5_shock.png"))

    # 2. Valley Tom (v5) — Stoic Silver Commander Face (hq2.jpg exact authority!)
    im = new_canvas()
    d = ImageDraw.Draw(im)
    draw_beard_stubble(d)
    draw_stoic_commander_eyes(d, iris_col=(96, 198, 255), pupil_r=12, sharp_angle=3)
    draw_brows(d, "stoic", col=(72, 74, 84, 255))
    draw_mouth(d, "stoic_frown")
    im.save(os.path.join(OUT_DIR, "tom_v5_commander.png"))

    # 3. Prince Briggs (v5) — Fierce Wide-Eyed Crimson-Glare Rival Face
    im = new_canvas()
    d = ImageDraw.Draw(im)
    draw_wide_shock_eyes(d, pupil_r=12, eye_r=50, iris_col=(236, 82, 52), glow_col=(255, 64, 52))
    draw_brows(d, "fierce", col=INK)
    draw_mouth(d, "grit")
    im.save(os.path.join(OUT_DIR, "briggs_v5_fierce.png"))

    # 4. Queen Evelyn (v5) — Piercing Sovereign Violet Anime Face
    im = new_canvas()
    im = draw_cheek_blush(im, (232, 128, 152, 65))
    d = ImageDraw.Draw(im)
    draw_stoic_commander_eyes(d, iris_col=(172, 62, 232), pupil_r=13, sharp_angle=7)
    # Sharp winged eyeliner
    d.line([(114, 212), (96, 198)], fill=INK, width=9)
    d.line([(398, 212), (416, 198)], fill=INK, width=9)
    draw_brows(d, "smug", col=(48, 16, 68, 255))
    draw_mouth(d, "royal_smirk")
    im.save(os.path.join(OUT_DIR, "stepmom_v5_sovereign.png"))

    # 5. Academy Bystander Shock Face (hq3.jpg classic huge pinpoint-pupil anime shock!)
    im = new_canvas()
    d = ImageDraw.Draw(im)
    draw_wide_shock_eyes(d, pupil_r=9, eye_r=58, iris_col=None)
    draw_brows(d, "shock", col=INK)
    draw_mouth(d, "shock_o")
    im.save(os.path.join(OUT_DIR, "crowd_v5_shock.png"))

    print(f"[OK] Generated 6 NoahRants-style v5 Anime-Roblox faces in {os.path.relpath(OUT_DIR, REPO_ROOT)}")


if __name__ == "__main__":
    build_all()
