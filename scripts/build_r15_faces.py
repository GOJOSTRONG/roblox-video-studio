#!/usr/bin/env python3
"""
Expressive Bold-Ink Roblox-Anime Face Suite for R15 Fighters (Azure & Crimson)
==============================================================================
Generates 512x512 RGBA transparent face decals positioned cleanly in the lower
two-thirds of the front head face so short side-swept bangs (Y > 0.94) leave
BOTH eyes and brows 100% unobstructed from front, side, and 3/4 angles.

Expressions generated for BOTH `azure` (lean cyan bladesman) and `crimson`
(broad crimson bruiser):
  - neutral : sharp focused martial eyes, poised mouth
  - blink   : clean closed curved anime eyelids
  - angry   : fierce slanted brows, intense iris glare, snarling battle mouth
  - strain  : clenched wincing eyes, gritted teeth (clash push / heavy landing)
  - hit     : wide impact recoil eyes / squeezed shock + open impact mouth

Outputs into: projects/r15-fight-test-15s/assets/textures/faces/
"""

import os
from PIL import Image, ImageDraw

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_DIR = os.path.join(REPO_ROOT, "projects", "r15-fight-test-15s", "assets", "textures", "faces")
os.makedirs(OUT_DIR, exist_ok=True)

S = 512
INK = (16, 14, 20, 255)
WHITE = (252, 252, 255, 255)
MOUTH_DARK = (52, 20, 26, 255)
TONGUE = (206, 66, 74, 255)


def new_canvas():
    return Image.new("RGBA", (S, S), (0, 0, 0, 0))


def draw_eyes_open(d, iris_col, glow_col, mode="neutral"):
    # Place eye centers slightly lower (cy=262) so bangs stay well clear above brows!
    cy = 262
    for side, cx in ((-1, 172), (1, 340)):
        if mode == "hit":
            r = 52
            d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=WHITE, outline=INK, width=9)
            ir = 24
            d.ellipse((cx - ir, cy - ir, cx + ir, cy + ir), fill=(*iris_col, 255), outline=INK, width=5)
            d.ellipse((cx - 10, cy - 10, cx + 10, cy + 10), fill=INK)
            d.ellipse((cx - 18, cy - 22, cx - 4, cy - 8), fill=WHITE)
        elif mode == "angry":
            w, h = 54, 42
            if glow_col:
                d.rounded_rectangle((cx - w - 8, cy - h - 4, cx + w + 8, cy + h + 8), radius=20, fill=(*glow_col, 72))
            d.rounded_rectangle((cx - w, cy - h + 4, cx + w, cy + h), radius=16, fill=WHITE, outline=INK, width=8)
            ir = 26
            d.ellipse((cx - ir, cy - ir + 6, cx + ir, cy + ir + 6), fill=(*iris_col, 255), outline=INK, width=5)
            d.ellipse((cx - 11, cy - 11 + 6, cx + 11, cy + 11 + 6), fill=INK)
            d.ellipse((cx - 16, cy - 8, cx - 5, cy + 3), fill=WHITE)
            # Sharp inward-angled upper lid cut for fierce glare
            y_in = cy - h + 22
            y_out = cy - h + 4
            p1 = (cx - w - 8, y_out if side < 0 else y_in)
            p2 = (cx + w + 8, y_in if side < 0 else y_out)
            d.polygon([(p1[0], p1[1] - 28), (p2[0], p2[1] - 28), p2, p1], fill=(0, 0, 0, 0))
            d.line([p1, p2], fill=INK, width=13)
        else:
            # Neutral sharp determined eyes
            w, h = 54, 44
            if glow_col:
                d.rounded_rectangle((cx - w - 6, cy - h - 2, cx + w + 6, cy + h + 6), radius=20, fill=(*glow_col, 55))
            d.rounded_rectangle((cx - w, cy - h + 4, cx + w, cy + h), radius=18, fill=WHITE, outline=INK, width=8)
            ir = 27
            d.ellipse((cx - ir, cy - ir + 6, cx + ir, cy + ir + 6), fill=(*iris_col, 255), outline=INK, width=5)
            d.ellipse((cx - 11, cy - 11 + 6, cx + 11, cy + 11 + 6), fill=INK)
            d.ellipse((cx - 17, cy - 10, cx - 5, cy + 2), fill=WHITE)
            # Clean firm upper eyelid bar
            p1 = (cx - w - 5, cy - h + 11)
            p2 = (cx + w + 5, cy - h + 14) if side < 0 else (cx + w + 5, cy - h + 11)
            if side > 0:
                p1 = (cx - w - 5, cy - h + 14)
            d.line([p1, p2], fill=INK, width=11)


def draw_eyes_blink(d):
    cy = 268
    for cx in (172, 340):
        # Smooth downward closed anime blink lashes
        d.arc((cx - 50, cy - 26, cx + 50, cy + 26), start=12, end=168, fill=INK, width=12)
        d.line([(cx - 48, cy + 2), (cx - 56, cy - 6)], fill=INK, width=8)
        d.line([(cx + 48, cy + 2), (cx + 56, cy - 6)], fill=INK, width=8)


def draw_eyes_strain(d):
    cy = 264
    # Intense "> <" clamped anime wince / effort eyes!
    d.line([(122, cy - 24), (218, cy), (122, cy + 24)], fill=INK, width=13, joint="curve")
    d.line([(390, cy - 24), (294, cy), (390, cy + 24)], fill=INK, width=13, joint="curve")
    # Small tension crease lines beneath eyes
    d.line([(146, cy + 34), (194, cy + 30)], fill=(96, 62, 54, 170), width=5)
    d.line([(366, cy + 34), (318, cy + 30)], fill=(96, 62, 54, 170), width=5)


def draw_brows(d, mode="neutral", col=INK):
    if mode == "neutral":
        d.line([(114, 194), (226, 206)], fill=col, width=12)
        d.line([(398, 194), (286, 206)], fill=col, width=12)
    elif mode == "blink":
        d.arc((118, 182, 224, 226), start=195, end=345, fill=col, width=10)
        d.arc((288, 182, 394, 226), start=195, end=345, fill=col, width=10)
    elif mode == "angry":
        d.line([(106, 178), (232, 218)], fill=col, width=15)
        d.line([(406, 178), (280, 218)], fill=col, width=15)
        # Furrowed brow crease between eyes
        d.line([(244, 204), (244, 226)], fill=col, width=6)
        d.line([(268, 204), (268, 226)], fill=col, width=6)
    elif mode == "strain":
        d.line([(112, 188), (230, 224)], fill=col, width=15)
        d.line([(400, 188), (282, 224)], fill=col, width=15)
    elif mode == "hit":
        d.arc((112, 158, 224, 212), start=200, end=340, fill=col, width=11)
        d.arc((288, 158, 400, 212), start=200, end=340, fill=col, width=11)


def draw_mouth(d, mode="neutral"):
    if mode == "neutral":
        d.line([(212, 376), (300, 370)], fill=INK, width=9)
        d.line([(242, 396), (272, 396)], fill=(90, 62, 54, 150), width=5)
    elif mode == "blink":
        d.line([(216, 374), (296, 374)], fill=INK, width=8)
    elif mode == "angry":
        # Fierce shouting / combat battle mouth with teeth ridge
        d.rounded_rectangle((192, 352, 320, 412), radius=18, fill=MOUTH_DARK, outline=INK, width=8)
        d.rectangle((200, 356, 312, 374), fill=WHITE)
        d.line([(196, 374), (316, 374)], fill=INK, width=5)
        d.ellipse((224, 388, 288, 408), fill=TONGUE)
    elif mode == "strain":
        # Tightly clenched gritted teeth
        d.rounded_rectangle((184, 356, 328, 402), radius=14, fill=WHITE, outline=INK, width=8)
        d.line([(190, 379), (322, 379)], fill=INK, width=5)
        for gx in (218, 244, 268, 294):
            d.line([(gx, 360), (gx, 398)], fill=INK, width=4)
    elif mode == "hit":
        # Sharp recoil gasp / impact shock mouth
        d.rounded_rectangle((210, 350, 302, 418), radius=26, fill=MOUTH_DARK, outline=INK, width=9)
        d.rectangle((222, 354, 290, 368), fill=WHITE)
        d.ellipse((230, 390, 282, 414), fill=TONGUE)


def build_character_faces(prefix, iris_col, glow_col, brow_col):
    for mode in ("neutral", "blink", "angry", "strain", "hit"):
        im = new_canvas()
        d = ImageDraw.Draw(im)
        if mode == "blink":
            draw_eyes_blink(d)
        elif mode == "strain":
            draw_eyes_strain(d)
        else:
            draw_eyes_open(d, iris_col, glow_col, mode=mode)
        draw_brows(d, mode=mode, col=brow_col)
        draw_mouth(d, mode=mode)
        out = os.path.join(OUT_DIR, f"{prefix}_{mode}.png")
        im.save(out)


def main():
    build_character_faces(
        "azure",
        iris_col=(82, 212, 255),
        glow_col=(64, 220, 255),
        brow_col=(24, 34, 58, 255),
    )
    build_character_faces(
        "crimson",
        iris_col=(246, 76, 48),
        glow_col=(255, 72, 42),
        brow_col=(42, 16, 20, 255),
    )
    print(f"[FACES OK] Generated 10 R15 combat expression decals in {os.path.relpath(OUT_DIR, REPO_ROOT)}")


if __name__ == "__main__":
    main()
