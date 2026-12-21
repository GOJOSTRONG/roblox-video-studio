#!/usr/bin/env python3
"""
CAT KING — Custom Sprite, Expression, Emblem, Scanner & World Texture Builder
==============================================================================
Generates ALL custom 2D sprites & textures for 'In This Town: CAT KING' (v5 style)
and compiles a high-resolution labeled visual review sheet:
  projects/cat-king/qc/sprites-preview-sheet.png

Sprites Generated (projects/cat-king/assets/textures/):
  1. 12 Bold-Ink Anime-Roblox Character Expression Sprites (512x512 RGBA):
       - gary_quiet.png, gary_tender.png, gary_determined.png, gary_king_awakened.png
       - briggs_smug.png, briggs_furious.png, briggs_terror_shock.png
       - evelyn_cold_smirk.png, evelyn_panic_pale.png
       - tom_watchman_stoic.png, tom_commander_proud.png
       - crowd_laugh.png, crowd_shock.png
  2. 5 Glowing 3D Hex Chest Rank Badge Sprites (256x256 RGBA):
       - badge_zero.png ("0.0"), badge_s.png ("S"), badge_ss.png ("SS"),
         badge_sov.png ("SOV"), badge_king.png ("KING" + crown!)
  3. 3 Holographic Academy Crystal Scanner Screens (512x256 RGBA):
       - scanner_9999.png ("POWER: 9999+ OVERFLOW"), scanner_zero.png ("POWER: 0.0 | F"),
         scanner_s_rank.png ("POWER: 4,820 | S-RANK")
  4. 4 Architectural & Prop Detail Textures:
       - stained_glass_crownfall.png (Gothic gold & violet cat-crown stained glass!)
       - founder_plaque_bronze.png ("A BLADE DRAWS PRIDE / A CROWN DRAWS MERCY")
       - coat_fabric_dark.png (subtle tailored trench-coat seam & weave shading!)
       - arena_rune_floor.png (carved colosseum marble with recessed arcane gold rings!)
"""

import math
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
TEX_DIR = os.path.join(PROJ_DIR, "assets", "textures")
QC_DIR = os.path.join(PROJ_DIR, "qc")
os.makedirs(TEX_DIR, exist_ok=True)
os.makedirs(QC_DIR, exist_ok=True)

S = 512
INK = (16, 14, 22, 255)
WHITE = (252, 253, 255, 255)
RED_TONGUE = (214, 68, 78, 255)
MOUTH_DARK = (46, 20, 28, 255)


def load_font(size):
    for p in (
        "/system/fonts/Roboto-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/data/data/com.termux/files/usr/share/fonts/TTF/DejaVuSans-Bold.ttf",
    ):
        if os.path.isfile(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def add_blush(im, col=(238, 134, 134, 68), y=318):
    ov = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for cx in (122, 390):
        d.ellipse((cx - 44, y - 22, cx + 44, y + 22), fill=col)
    ov = ov.filter(ImageFilter.GaussianBlur(11))
    return Image.alpha_composite(im, ov)


def draw_anime_eyes(d, style="wide", iris=(110, 212, 255), glow=None, pupil_r=12):
    cy = 244
    for side, cx in ((-1, 172), (1, 340)):
        if style == "wide_shock":
            r = 56
            if glow:
                d.ellipse((cx - r - 12, cy - r - 12, cx + r + 12, cy + r + 12), fill=(*glow, 95))
            d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=WHITE, outline=INK, width=9)
            if iris:
                ir = 28
                d.ellipse((cx - ir, cy - ir, cx + ir, cy + ir), fill=(*iris, 255), outline=INK, width=5)
            d.ellipse((cx - pupil_r, cy - pupil_r, cx + pupil_r, cy + pupil_r), fill=INK)
            d.ellipse((cx - 24, cy - 24, cx - 10, cy - 10), fill=WHITE)
        elif style == "pinpoint":
            r = 58
            d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=WHITE, outline=INK, width=9)
            # Shock trembling rings + tiny pinpoint pupil!
            d.ellipse((cx - 22, cy - 22, cx + 22, cy + 22), outline=(42, 44, 58, 130), width=3)
            d.ellipse((cx - 9, cy - 9, cx + 9, cy + 9), fill=INK)
        elif style == "awakened_glow":
            r = 55
            # Intense crimson-gold sovereign aura glow around eyes!
            d.ellipse((cx - r - 18, cy - r - 18, cx + r + 18, cy + r + 18), fill=(255, 196, 56, 130))
            d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=(255, 250, 224, 255), outline=INK, width=9)
            # Vertical cat-king golden slit iris!!
            d.ellipse((cx - 32, cy - 32, cx + 32, cy + 32), fill=(255, 188, 34, 255), outline=(186, 46, 20, 255), width=5)
            d.polygon([(cx, cy - 26), (cx + 10, cy), (cx, cy + 26), (cx - 10, cy)], fill=INK)
            d.ellipse((cx - 18, cy - 22, cx - 4, cy - 8), fill=WHITE)
        elif style == "gentle":
            r = 50
            d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=WHITE, outline=INK, width=8)
            d.ellipse((cx - 30, cy - 28, cx + 30, cy + 32), fill=(*iris, 255), outline=INK, width=5)
            d.ellipse((cx - 14, cy - 12, cx + 14, cy + 16), fill=INK)
            d.ellipse((cx - 22, cy - 20, cx - 8, cy - 6), fill=WHITE)
            d.ellipse((cx + 8, cy + 8, cx + 17, cy + 17), fill=WHITE)
        elif style == "stoic":
            w, h = 58, 42
            d.rounded_rectangle((cx - w, cy - h + 6, cx + w, cy + h), radius=18, fill=WHITE, outline=INK, width=8)
            d.ellipse((cx - 26, cy - 18, cx + 26, cy + 34), fill=(*iris, 255), outline=INK, width=5)
            d.ellipse((cx - 12, cy - 4, cx + 12, cy + 20), fill=INK)
            d.ellipse((cx - 16, cy - 10, cx - 4, cy + 2), fill=WHITE)
            d.line([(cx - w - 6, cy - h + 14), (cx + w + 6, cy - h + 14)], fill=INK, width=13)
        elif style == "smug_narrow":
            w, h = 56, 38
            d.rounded_rectangle((cx - w, cy - h + 8, cx + w, cy + h), radius=16, fill=WHITE, outline=INK, width=8)
            d.ellipse((cx - 24, cy - 16, cx + 24, cy + 32), fill=(*iris, 255), outline=INK, width=5)
            d.ellipse((cx - 11, cy - 3, cx + 11, cy + 19), fill=INK)
            d.ellipse((cx - 14, cy - 8, cx - 4, cy + 2), fill=WHITE)
            y_in = cy - h + 22
            y_out = cy - h + 8
            p0 = (cx - w - 6, y_out if side < 0 else y_in)
            p1 = (cx + w + 6, y_in if side < 0 else y_out)
            d.line([p0, p1], fill=INK, width=13)
        elif style == "happy_laugh":
            d.arc((cx - 46, cy - 24, cx + 46, cy + 38), start=195, end=345, fill=INK, width=12)


def draw_brows(d, style="neutral", col=INK):
    if style == "sad":
        d.line([(114, 178), (226, 152)], fill=col, width=10)
        d.line([(398, 178), (286, 152)], fill=col, width=10)
    elif style == "fierce":
        d.line([(106, 162), (228, 198)], fill=col, width=14)
        d.line([(406, 162), (284, 198)], fill=col, width=14)
    elif style == "shock":
        d.arc((112, 128, 226, 192), start=200, end=340, fill=col, width=10)
        d.arc((286, 128, 400, 192), start=200, end=340, fill=col, width=10)
    elif style == "smug":
        d.line([(110, 176), (228, 192)], fill=col, width=12)
        d.arc((284, 148, 406, 208), start=200, end=335, fill=col, width=12)
    elif style == "stoic":
        d.line([(108, 182), (232, 186)], fill=col, width=13)
        d.line([(404, 182), (280, 186)], fill=col, width=13)
    else:
        d.arc((118, 150, 228, 202), start=205, end=335, fill=col, width=9)
        d.arc((284, 150, 394, 202), start=205, end=335, fill=col, width=9)


def draw_mouth(d, style="smile"):
    if style == "smile":
        d.arc((208, 326, 304, 376), start=18, end=162, fill=INK, width=8)
    elif style == "quiet":
        d.line([(222, 358), (290, 358)], fill=INK, width=8)
    elif style == "grit":
        d.rounded_rectangle((188, 342, 324, 390), radius=16, fill=WHITE, outline=INK, width=8)
        d.line([(194, 366), (318, 366)], fill=INK, width=5)
        for gx in (224, 256, 288):
            d.line([(gx, 346), (gx, 386)], fill=INK, width=4)
    elif style == "smirk":
        d.arc((198, 320, 326, 384), start=10, end=142, fill=INK, width=9)
    elif style == "royal_smirk":
        d.arc((194, 322, 324, 386), start=10, end=145, fill=(182, 24, 58, 255), width=11)
        d.arc((194, 322, 324, 386), start=12, end=140, fill=INK, width=4)
    elif style == "shock_o":
        d.rounded_rectangle((222, 336, 290, 404), radius=26, fill=MOUTH_DARK, outline=INK, width=8)
        d.ellipse((236, 372, 276, 398), fill=RED_TONGUE)
    elif style == "laugh_open":
        d.chord((182, 314, 330, 412), start=0, end=180, fill=MOUTH_DARK, outline=INK, width=8)
        d.chord((204, 362, 308, 412), start=180, end=360, fill=RED_TONGUE)
        d.line([(186, 363), (326, 363)], fill=WHITE, width=10)
    elif style == "stoic_frown":
        d.line([(214, 364), (298, 358)], fill=INK, width=9)


def draw_tom_beard(d):
    col = (84, 76, 74, 240)
    hi = (176, 174, 178, 230)
    d.polygon([
        (134, 310), (154, 398), (206, 434), (306, 434),
        (358, 398), (378, 310), (350, 312), (334, 382),
        (296, 404), (216, 404), (178, 382), (162, 312),
    ], fill=col, outline=INK)
    d.arc((184, 324, 328, 388), start=192, end=348, fill=col, width=18)
    for sx in (188, 256, 324):
        d.line([(sx, 392), (sx, 424)], fill=hi, width=6)


def make_face(filename, fn):
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    im = fn(im)
    im.save(os.path.join(TEX_DIR, filename))
    return im


def build_all_faces():
    out = {}
    out["Gary Quiet"] = make_face("gary_quiet.png", lambda im: (
        im := add_blush(im, (236, 138, 134, 52)),
        d := ImageDraw.Draw(im),
        draw_anime_eyes(d, "gentle", (92, 186, 246)),
        draw_brows(d, "sad", (142, 102, 42, 255)),
        draw_mouth(d, "quiet"),
    ) and im)

    out["Gary Tender"] = make_face("gary_tender.png", lambda im: (
        im := add_blush(im, (242, 134, 136, 78)),
        d := ImageDraw.Draw(im),
        draw_anime_eyes(d, "gentle", (96, 198, 255)),
        draw_brows(d, "neutral", (142, 102, 42, 255)),
        draw_mouth(d, "smile"),
    ) and im)

    out["Gary Determined"] = make_face("gary_determined.png", lambda im: (
        im := add_blush(im, (236, 132, 132, 55)),
        d := ImageDraw.Draw(im),
        draw_anime_eyes(d, "wide_shock", (98, 214, 255), glow=(80, 210, 255), pupil_r=11),
        draw_brows(d, "fierce", (142, 102, 42, 255)),
        draw_mouth(d, "grit"),
    ) and im)

    out["Gary CAT KING"] = make_face("gary_king_awakened.png", lambda im: (
        d := ImageDraw.Draw(im),
        draw_anime_eyes(d, "awakened_glow"),
        draw_brows(d, "fierce", (138, 96, 30, 255)),
        draw_mouth(d, "smirk"),
    ) and im)

    out["Briggs Smug"] = make_face("briggs_smug.png", lambda im: (
        d := ImageDraw.Draw(im),
        draw_anime_eyes(d, "smug_narrow", (232, 86, 48)),
        draw_brows(d, "smug", INK),
        draw_mouth(d, "smirk"),
    ) and im)

    out["Briggs Furious"] = make_face("briggs_furious.png", lambda im: (
        d := ImageDraw.Draw(im),
        draw_anime_eyes(d, "wide_shock", (240, 74, 42), glow=(255, 62, 48), pupil_r=11),
        draw_brows(d, "fierce", INK),
        draw_mouth(d, "grit"),
    ) and im)

    out["Briggs Terror"] = make_face("briggs_terror_shock.png", lambda im: (
        d := ImageDraw.Draw(im),
        draw_anime_eyes(d, "pinpoint"),
        draw_brows(d, "shock", INK),
        draw_mouth(d, "shock_o"),
    ) and im)

    out["Evelyn Smirk"] = make_face("evelyn_cold_smirk.png", lambda im: (
        im := add_blush(im, (230, 126, 152, 60)),
        d := ImageDraw.Draw(im),
        draw_anime_eyes(d, "smug_narrow", (184, 52, 240)),
        d.line([(114, 212), (92, 196)], fill=INK, width=9),
        d.line([(398, 212), (420, 196)], fill=INK, width=9),
        draw_brows(d, "smug", (48, 16, 68, 255)),
        draw_mouth(d, "royal_smirk"),
    ) and im)

    out["Evelyn Panic"] = make_face("evelyn_panic_pale.png", lambda im: (
        d := ImageDraw.Draw(im),
        draw_anime_eyes(d, "pinpoint"),
        d.line([(114, 212), (96, 198)], fill=INK, width=8),
        d.line([(398, 212), (416, 198)], fill=INK, width=8),
        draw_brows(d, "shock", (48, 16, 68, 255)),
        draw_mouth(d, "shock_o"),
    ) and im)

    out["Tom Stoic"] = make_face("tom_watchman_stoic.png", lambda im: (
        d := ImageDraw.Draw(im),
        draw_tom_beard(d),
        draw_anime_eyes(d, "stoic", (96, 198, 255)),
        draw_brows(d, "stoic", (72, 74, 84, 255)),
        draw_mouth(d, "stoic_frown"),
    ) and im)

    out["Tom Proud"] = make_face("tom_commander_proud.png", lambda im: (
        d := ImageDraw.Draw(im),
        draw_tom_beard(d),
        draw_anime_eyes(d, "stoic", (112, 218, 255)),
        draw_brows(d, "neutral", (72, 74, 84, 255)),
        draw_mouth(d, "smirk"),
    ) and im)

    out["Crowd Shock"] = make_face("crowd_shock.png", lambda im: (
        d := ImageDraw.Draw(im),
        draw_anime_eyes(d, "pinpoint"),
        draw_brows(d, "shock", INK),
        draw_mouth(d, "shock_o"),
    ) and im)

    out["Crowd Laugh"] = make_face("crowd_laugh.png", lambda im: (
        d := ImageDraw.Draw(im),
        draw_anime_eyes(d, "happy_laugh"),
        draw_brows(d, "neutral", INK),
        draw_mouth(d, "laugh_open"),
    ) and im)

    return out


# =============================================================================
# 2. GLOWING HEX RANK CHEST BADGE SPRITES (0.0 / S / SS / SOV / KING!)
# =============================================================================

def make_hex_badge_sprite(filename, label, border_rgb, bg_rgb, text_rgb, crown=False):
    sz = 256
    im = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    glow = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)

    cx, cy, r = 128, 128, 102
    pts = [(cx + r * math.cos(math.radians(60 * k - 30)), cy + r * math.sin(math.radians(60 * k - 30))) for k in range(6)]
    pts_in = [(cx + (r - 18) * math.cos(math.radians(60 * k - 30)), cy + (r - 18) * math.sin(math.radians(60 * k - 30))) for k in range(6)]

    # Soft outer neon glow
    gd.polygon(pts, outline=(*border_rgb, 255), width=22)
    glow = glow.filter(ImageFilter.GaussianBlur(10))
    im = Image.alpha_composite(im, glow)

    d = ImageDraw.Draw(im)
    d.polygon(pts, fill=(*border_rgb, 255))
    d.polygon(pts_in, fill=(*bg_rgb, 255))
    # Bright crisp inner neon rim
    d.polygon(pts, outline=(255, 255, 255, 220), width=4)

    if crown:
        # Mini golden 3-point royal crown above KING text!
        cpts = [(94, 96), (94, 62), (112, 78), (128, 52), (144, 78), (162, 62), (162, 96)]
        d.polygon(cpts, fill=(255, 224, 78, 255), outline=(140, 62, 12, 255))

    fsize = 64 if len(label) <= 2 else (52 if len(label) == 3 else 44)
    font = load_font(fsize)
    ty = 148 if crown else 128
    # Glow behind text
    tg = Image.new("RGBA", (sz, sz), (0, 0, 0, 0))
    ImageDraw.Draw(tg).text((cx, ty), label, font=font, fill=(*border_rgb, 255), anchor="mm")
    tg = tg.filter(ImageFilter.GaussianBlur(6))
    im = Image.alpha_composite(im, tg)
    d = ImageDraw.Draw(im)
    d.text((cx, ty), label, font=font, fill=(*text_rgb, 255), anchor="mm")
    im.save(os.path.join(TEX_DIR, filename))
    return im


def build_all_badges():
    return {
        "Badge 0.0":  make_hex_badge_sprite("badge_zero.png", "0.0", (120, 128, 146), (22, 24, 32), (190, 198, 214)),
        "Badge S":    make_hex_badge_sprite("badge_s.png",    "S",   (234, 54, 255),  (32, 12, 46), (255, 232, 255)),
        "Badge SS":   make_hex_badge_sprite("badge_ss.png",   "SS",  (255, 210, 56),  (28, 24, 14), (255, 248, 200)),
        "Badge SOV":  make_hex_badge_sprite("badge_sov.png",  "SOV", (255, 32, 76),   (40, 10, 22), (255, 214, 224)),
        "Badge KING": make_hex_badge_sprite("badge_king.png", "KING",(255, 196, 36),  (58, 12, 18), (255, 246, 192), crown=True),
    }


# =============================================================================
# 3. HOLOGRAPHIC CRYSTAL SCANNER SCREENS + WORLD PROP SPRITES
# =============================================================================

def make_scanner_screen(filename, top_lbl, big_val, sub_lbl, accent_rgb):
    w, h = 512, 256
    im = Image.new("RGBA", (w, h), (10, 16, 28, 245))
    d = ImageDraw.Draw(im)
    # Subtle scanlines
    for y in range(0, h, 8):
        d.line([(0, y), (w, y)], fill=(*accent_rgb, 22), width=2)
    # Neon cyber frame
    d.rounded_rectangle((10, 10, w - 10, h - 10), radius=18, outline=(*accent_rgb, 255), width=7)
    d.rounded_rectangle((22, 22, w - 22, h - 22), radius=12, outline=(*accent_rgb, 110), width=2)
    f_top = load_font(28)
    f_big = load_font(94)
    f_sub = load_font(30)
    d.text((w // 2, 48), top_lbl, font=f_top, fill=(*accent_rgb, 235), anchor="mm")
    d.text((w // 2, 134), big_val, font=f_big, fill=(255, 255, 255, 255), anchor="mm")
    d.text((w // 2, 214), sub_lbl, font=f_sub, fill=(*accent_rgb, 255), anchor="mm")
    im.save(os.path.join(TEX_DIR, filename))
    return im


def make_stained_glass():
    w, h = 512, 768
    im = Image.new("RGBA", (w, h), (18, 16, 34, 255))
    d = ImageDraw.Draw(im)
    # Rich jewel-toned diamond mosaic panes (royal crimson, violet, deep cobalt, gold)
    palette = [(62, 24, 108), (32, 58, 126), (112, 24, 62), (168, 112, 28), (44, 34, 96)]
    step = 64
    for j in range(h // step + 1):
        for i in range(w // step + 1):
            col = palette[(i * 3 + j * 5) % len(palette)]
            cx, cy = i * step, j * step
            pts = [(cx, cy - step // 2), (cx + step // 2, cy), (cx, cy + step // 2), (cx - step // 2, cy)]
            d.polygon(pts, fill=(*col, 255), outline=(14, 12, 20, 255))
    # Central glowing golden Crowned Cat Medallion in the stained glass!!
    cx, cy = w // 2, 290
    d.ellipse((cx - 128, cy - 128, cx + 128, cy + 128), fill=(248, 194, 48, 255), outline=(18, 14, 24, 255), width=12)
    d.ellipse((cx - 102, cy - 102, cx + 102, cy + 102), fill=(116, 22, 48, 255), outline=(255, 228, 112, 255), width=6)
    # Stylized cat-head silhouette + mini crown inside medallion
    d.polygon([(cx - 58, cy - 22), (cx - 48, cy - 78), (cx - 16, cy - 42)], fill=(255, 224, 96, 255))
    d.polygon([(cx + 58, cy - 22), (cx + 48, cy - 78), (cx + 16, cy - 42)], fill=(255, 224, 96, 255))
    d.ellipse((cx - 56, cy - 44, cx + 56, cy + 58), fill=(255, 224, 96, 255))
    d.ellipse((cx - 30, cy - 12, cx - 10, cy + 14), fill=(36, 16, 48, 255))
    d.ellipse((cx + 10, cy - 12, cx + 30, cy + 14), fill=(36, 16, 48, 255))
    # Heavy Gothic dark arch frame
    d.rectangle((0, 0, w, 24), fill=(16, 14, 22, 255))
    d.rectangle((0, h - 24, w, h), fill=(16, 14, 22, 255))
    d.rectangle((0, 0, 22, h), fill=(16, 14, 22, 255))
    d.rectangle((w - 22, 0, w, h), fill=(16, 14, 22, 255))
    im.save(os.path.join(TEX_DIR, "stained_glass_crownfall.png"))
    return im


def make_founder_plaque():
    w, h = 512, 256
    im = Image.new("RGBA", (w, h), (78, 58, 28, 255))
    d = ImageDraw.Draw(im)
    d.rectangle((10, 10, w - 10, h - 10), outline=(228, 186, 86, 255), width=8)
    d.rectangle((24, 24, w - 24, h - 24), outline=(156, 118, 46, 255), width=3)
    for rx, ry in ((34, 34), (w - 34, 34), (34, h - 34), (w - 34, h - 34)):
        d.ellipse((rx - 8, ry - 8, rx + 8, ry + 8), fill=(242, 206, 108, 255))
    d.text((w // 2, 62), "FIRST FOUNDER", font=load_font(32), fill=(252, 222, 126, 255), anchor="mm")
    d.line([(96, 88), (w - 96, 88)], fill=(228, 186, 86, 255), width=3)
    d.text((w // 2, 134), "A BLADE DRAWS PRIDE.", font=load_font(26), fill=(248, 232, 182, 255), anchor="mm")
    d.text((w // 2, 178), "A CROWN DRAWS MERCY.", font=load_font(26), fill=(255, 224, 118, 255), anchor="mm")
    im.save(os.path.join(TEX_DIR, "founder_plaque_bronze.png"))
    return im


def make_arena_rune_floor():
    sz = 1024
    im = Image.new("RGBA", (sz, sz), (46, 52, 68, 255))
    d = ImageDraw.Draw(im)
    # Carved marble slabs
    for k in range(0, sz, 128):
        d.line([(k, 0), (k, sz)], fill=(28, 32, 44, 255), width=5)
        d.line([(0, k), (sz, k)], fill=(28, 32, 44, 255), width=5)
    # Recessed golden arcane Colosseum floor circle
    cx, cy = sz // 2, sz // 2
    d.ellipse((cx - 440, cy - 440, cx + 440, cy + 440), outline=(188, 152, 68, 255), width=14)
    d.ellipse((cx - 380, cy - 380, cx + 380, cy + 380), outline=(146, 114, 54, 255), width=8)
    d.ellipse((cx - 210, cy - 210, cx + 210, cy + 210), outline=(212, 174, 82, 255), width=10)
    for i in range(16):
        a = i * math.tau / 16.0
        d.line([(cx + 380 * math.cos(a), cy + 380 * math.sin(a)), (cx + 440 * math.cos(a), cy + 440 * math.sin(a))], fill=(214, 176, 84, 255), width=7)
    im.save(os.path.join(TEX_DIR, "arena_rune_floor.png"))
    return im


def make_coat_fabric():
    sz = 256
    im = Image.new("RGB", (sz, sz), (235, 238, 244))
    d = ImageDraw.Draw(im)
    # Subtle woven twill & tailored stitch seams so coats have rich texture instead of flat plastic!
    for y in range(0, sz, 4):
        c = 226 if (y // 4) % 2 == 0 else 242
        d.line([(0, y), (sz, y)], fill=(c, c, c + 3), width=2)
    d.rectangle((8, 8, sz - 8, sz - 8), outline=(188, 192, 204), width=3)
    d.line([(sz // 2, 0), (sz // 2, sz)], fill=(196, 200, 212), width=3)
    im.save(os.path.join(TEX_DIR, "coat_fabric_weave.png"))
    return im


# =============================================================================
# 4. COMPILE LABELED SPRITES PREVIEW CONTACT SHEET (FOR USER REVIEW FIRST!)
# =============================================================================

def build_sprites_preview_sheet(faces, badges, scanners, world_tex):
    # Clean dark studio contact sheet showing ALL 24 custom sprites clearly labeled!
    cols, rows = 6, 4
    cw, ch = 260, 290
    sheet = Image.new("RGB", (cols * cw, rows * ch + 66), (20, 24, 34))
    sd = ImageDraw.Draw(sheet)
    sd.text((cols * cw // 2, 33), "CAT KING (v5) — CUSTOM SPRITES, FACES, RANK BADGES & WORLD TEXTURES", font=load_font(28), fill=(255, 224, 112), anchor="mm")

    skin_bg = {
        "Gary": (246, 206, 170), "Briggs": (240, 196, 160),
        "Evelyn": (244, 208, 182), "Tom": (228, 188, 158), "Crowd": (242, 202, 168),
    }

    items = []
    for lbl, im in faces.items():
        bgc = next((v for k, v in skin_bg.items() if lbl.startswith(k)), (240, 202, 168))
        card = Image.new("RGBA", (220, 220), (*bgc, 255))
        card = Image.alpha_composite(card, im.resize((220, 220), Image.LANCZOS))
        items.append((lbl, card.convert("RGB")))
    for lbl, im in badges.items():
        card = Image.new("RGBA", (220, 220), (24, 28, 42, 255))
        card = Image.alpha_composite(card, im.resize((220, 220), Image.LANCZOS))
        items.append((lbl, card.convert("RGB")))
    for lbl, im in scanners.items():
        card = Image.new("RGB", (220, 220), (16, 20, 30))
        rs = im.resize((216, 108), Image.LANCZOS)
        card.paste(rs, (2, 56), rs)
        items.append((lbl, card))
    for lbl, im in world_tex.items():
        card = Image.new("RGB", (220, 220), (16, 20, 30))
        im_r = im.convert("RGB")
        im_r.thumbnail((216, 216), Image.LANCZOS)
        card.paste(im_r, ((220 - im_r.width) // 2, (220 - im_r.height) // 2))
        items.append((lbl, card))

    f_lbl = load_font(18)
    for idx, (lbl, card) in enumerate(items[: cols * rows]):
        r, c = divmod(idx, cols)
        x0 = c * cw + 20
        y0 = 66 + r * ch + 14
        sd.rounded_rectangle((x0 - 4, y0 - 4, x0 + 224, y0 + 224), radius=12, fill=(38, 44, 62), outline=(88, 102, 134), width=2)
        sheet.paste(card, (x0, y0))
        sd.text((x0 + 110, y0 + 244), lbl, font=f_lbl, fill=(242, 246, 255), anchor="mm")

    out_path = os.path.join(QC_DIR, "sprites-preview-sheet.png")
    sheet.save(out_path, optimize=True)
    print(f"[OK] Built 24-sprite review sheet -> {out_path} ({os.path.getsize(out_path):,} bytes)")


def main():
    faces = build_all_faces()
    badges = build_all_badges()
    scanners = {
        "Scanner 9999+": make_scanner_screen("scanner_9999.png", "RANK SCANNER", "9999+", "!! OVERFLOW ERROR !!", (255, 198, 42)),
        "Scanner 0.0":   make_scanner_screen("scanner_zero.png", "RANK SCANNER", "0.0", "RANK F  |  ASH STONE", (150, 168, 196)),
        "Scanner S-Rank":make_scanner_screen("scanner_s_rank.png","RANK SCANNER", "4,820", "S-RANK  |  FLAME TIGER", (232, 68, 255)),
    }
    world_tex = {
        "Stained Glass": make_stained_glass(),
        "Founder Plaque": make_founder_plaque(),
        "Arena Runes": make_arena_rune_floor(),
    }
    make_coat_fabric()
    build_sprites_preview_sheet(faces, badges, scanners, world_tex)


if __name__ == "__main__":
    main()
