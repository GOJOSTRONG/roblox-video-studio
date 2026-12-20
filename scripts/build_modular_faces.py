#!/usr/bin/env python3
"""
Modular 4-Layer 2D Face & Stylized PBR Outfit Texture Generator (2x Supersampled -> 1024x1024).

Generates:
  - Hair-free modular Gary v3 faces (neutral, smirk, star, shock, blink, talk_B, talk_D, talk_E)
  - 4x2 modular UV-offset face atlas (gary_face_atlas_4x2.png) for Blender/Three.js lip-sync
  - High-res woven sky-blue checkered cardigan texture (gary_cardigan_1024.png)
  - High-res charcoal twill denim texture (gary_denim_1024.png)
  - Cosmic Galaxy Kitten emissive fur & face textures (cosmic_cat_fur_1024.png, cosmic_cat_face_1024.png)
"""

import math
import os
import random
from PIL import Image, ImageDraw, ImageFilter

STUDIO_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TEX_DIR = os.path.join(STUDIO_DIR, "assets", "characters", "textures")
os.makedirs(TEX_DIR, exist_ok=True)


def _aa_canvas(size=1024, bg=(0, 0, 0, 0)):
    return Image.new("RGBA", (size * 2, size * 2), bg)


def _finish(img, size=1024):
    return img.resize((size, size), Image.Resampling.LANCZOS)


def draw_star(draw, cx, cy, r_outer, r_inner, points=4, fill=(255, 224, 64, 255), outline=(45, 24, 10, 255), width=8):
    coords = []
    for i in range(points * 2):
        ang = -math.pi / 2 + i * math.pi / points
        r = r_outer if i % 2 == 0 else r_inner
        coords.append((cx + math.cos(ang) * r, cy + math.sin(ang) * r))
    draw.polygon(coords, fill=fill, outline=outline, width=width)


def draw_thick_arc(draw, pts, width, fill):
    if len(pts) < 2:
        return
    draw.line(pts, fill=fill, width=width, joint="curve")
    r = width / 2.0
    for px, py in (pts[0], pts[-1]):
        draw.ellipse((px - r, py - r, px + r, py + r), fill=fill)


def render_gary_face(expr="neutral", size=1024, transparent_bg=True):
    """
    Draw crisp hair-free Gary anime-Roblox facial features inside the safe center 70% zone.
    Canvas coords are 2048x2048 (2x supersampled), center=(1024, 1024).
    """
    S = size * 2
    bg = (0, 0, 0, 0) if transparent_bg else (246, 200, 160, 255)
    im = Image.new("RGBA", (S, S), bg)
    d = ImageDraw.Draw(im, "RGBA")

    ink = (28, 22, 24, 255)
    brow_col = (94, 62, 42, 255)
    iris_dark = (32, 26, 30, 255)
    iris_warm = (88, 62, 54, 255)
    blush = (242, 138, 126, 105)

    # Soft warm cheek blush ovals (positioned cleanly beneath wider eyes)
    blush_layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    bd = ImageDraw.Draw(blush_layer, "RGBA")
    bd.ellipse((310, 1185, 650, 1365), fill=(242, 132, 118, 125))
    bd.ellipse((1398, 1185, 1738, 1365), fill=(242, 132, 118, 125))
    blush_layer = blush_layer.filter(ImageFilter.GaussianBlur(radius=42))
    im.alpha_composite(blush_layer)
    d = ImageDraw.Draw(im, "RGBA")

    # Bigger, bolder expressive anime eyes cleanly below bangs!
    lx, rx = 620, 1428
    ey = 1040

    # --- LAYER 1: EYES ---
    if expr in ("neutral", "talk_B", "talk_D", "talk_E", "smirk"):
        for side, cx in ((-1, lx), (1, rx)):
            # Bold readable Purrfect Harvest anime eyes (~1.55x larger for mobile Shorts!)
            ew, eh = 192, 176
            if expr == "smirk":
                eh = 136
            # Crisp white sclera
            d.rounded_rectangle((cx - ew, ey - eh, cx + ew, ey + eh), radius=64, fill=(252, 252, 255, 255))
            # Dark glossy iris (slightly shifted for smug look)
            dx = 22 if expr == "smirk" else 0
            iw, ih = 148, eh - 10
            d.rounded_rectangle((cx - iw + dx, ey - ih + 14, cx + iw + dx, ey + ih), radius=56, fill=iris_dark)
            # Warm espresso-brown lower iris highlight crescent
            d.rounded_rectangle((cx - iw + 28 + dx, ey + 24, cx + iw - 28 + dx, ey + ih - 14), radius=34, fill=(104, 70, 56, 255))
            # Deep glossy pupil center
            d.ellipse((cx - 68 + dx, ey - 48, cx + 68 + dx, ey + 84), fill=(16, 12, 16, 255))
            # Big crisp white specular catchlights (upper-left + lower-right sparkle!)
            d.ellipse((cx - 96 + dx, ey - 104, cx - 22 + dx, ey - 30), fill=(255, 255, 255, 255))
            d.ellipse((cx + 34 + dx, ey + 42, cx + 68 + dx, ey + 76), fill=(255, 255, 255, 235))
            # Thick expressive upper lash line + gentle outer wing
            lash_top = ey - eh - (6 if expr != "smirk" else -12)
            pts = [
                (cx - ew - (26 if side == -1 else 0), lash_top + (34 if side == -1 else 12)),
                (cx - ew * 0.45, lash_top - 12),
                (cx + ew * 0.45, lash_top - 12),
                (cx + ew + (26 if side == 1 else 0), lash_top + (34 if side == 1 else 12)),
            ]
            draw_thick_arc(d, pts, 42, ink)
            # Subtle bottom eyelid line
            d.arc((cx - ew + 18, ey - eh + 28, cx + ew - 18, ey + eh + 14), start=22, end=158, fill=(92, 64, 52, 185), width=14)

    elif expr == "blink":
        for cx in (lx, rx):
            pts = [(cx - 175, ey + 10), (cx - 65, ey + 52), (cx + 65, ey + 52), (cx + 175, ey + 10)]
            draw_thick_arc(d, pts, 36, ink)

    elif expr == "star":
        for cx in (lx, rx):
            d.ellipse((cx - 196, ey - 196, cx + 196, ey + 196), fill=(24, 22, 38, 255), outline=ink, width=20)
            draw_star(d, cx, ey, 168, 62, points=4, fill=(255, 220, 48, 255), outline=(255, 250, 180, 255), width=10)
            d.ellipse((cx - 32, ey - 32, cx + 32, ey + 32), fill=(255, 255, 240, 255))

    elif expr == "shock":
        for cx in (lx, rx):
            d.ellipse((cx - 196, ey - 196, cx + 196, ey + 196), fill=(255, 255, 255, 255), outline=ink, width=28)
            d.ellipse((cx - 42, ey - 42, cx + 42, ey + 42), fill=ink)
            d.ellipse((cx - 26, ey - 26, cx - 4, ey - 4), fill=(255, 255, 255, 255))

    # --- LAYER 2: EYEBROWS ---
    by = 785
    if expr in ("neutral", "blink", "talk_B", "talk_D", "talk_E"):
        draw_thick_arc(d, [(lx - 150, by + 16), (lx, by - 20), (lx + 145, by + 6)], 30, brow_col)
        draw_thick_arc(d, [(rx - 145, by + 6), (rx, by - 20), (rx + 150, by + 16)], 30, brow_col)
    elif expr == "smirk":
        draw_thick_arc(d, [(lx - 150, by - 12), (lx, by + 12), (lx + 150, by + 48)], 36, brow_col)
        draw_thick_arc(d, [(rx - 145, by + 22), (rx, by - 36), (rx + 150, by - 6)], 36, brow_col)
    elif expr in ("star", "shock"):
        draw_thick_arc(d, [(lx - 145, by - 26), (lx, by - 82), (lx + 135, by - 38)], 34, brow_col)
        draw_thick_arc(d, [(rx - 135, by - 38), (rx, by - 82), (rx + 145, by - 26)], 34, brow_col)

    # --- CUTE TINY ANIME NOSE TICK ---
    draw_thick_arc(d, [(1018, 1218), (1038, 1254), (1012, 1272)], 18, (132, 88, 62, 215))

    # --- LAYER 3: MOUTH ---
    my = 1435
    if expr in ("neutral", "blink"):
        draw_thick_arc(d, [(890, my - 16), (965, my + 34), (1083, my + 34), (1158, my - 16)], 30, ink)
    elif expr == "smirk":
        draw_thick_arc(d, [(860, my + 12), (1000, my + 48), (1145, my - 4), (1220, my - 64)], 34, ink)
    elif expr == "talk_B":
        d.rounded_rectangle((875, my - 48, 1173, my + 78), radius=48, fill=(140, 42, 52, 255), outline=ink, width=24)
        d.rounded_rectangle((908, my - 36, 1140, my - 4), radius=14, fill=(255, 255, 255, 255))
        d.ellipse((945, my + 18, 1103, my + 68), fill=(238, 118, 126, 255))
    elif expr == "talk_D":
        d.chord((825, my - 125, 1223, my + 165), start=0, end=180, fill=(142, 38, 48, 255), outline=ink, width=24)
        d.line([(825, my + 20), (1223, my + 20)], fill=ink, width=24)
        d.ellipse((915, my + 75, 1133, my + 158), fill=(242, 120, 128, 255))
    elif expr == "talk_E":
        d.ellipse((925, my - 64, 1123, my + 136), fill=(132, 36, 48, 255), outline=ink, width=26)
        d.ellipse((966, my + 56, 1082, my + 124), fill=(238, 118, 128, 255))
    elif expr == "star":
        d.ellipse((890, my - 58, 1158, my + 178), fill=(156, 42, 56, 255), outline=ink, width=28)
        d.ellipse((938, my + 68, 1110, my + 166), fill=(244, 124, 134, 255))
    elif expr == "shock":
        pts = [
            (840, my + 48), (902, my - 14), (963, my + 48),
            (1024, my - 14), (1085, my + 48), (1146, my - 14), (1208, my + 48),
        ]
        draw_thick_arc(d, pts, 32, ink)

    # --- LAYER 4: COMIC OVERLAYS ---
    if expr == "shock":
        # Glossy blue anime sweat drop on right temple
        sx, sy = 1525, 810
        drop_pts = [(sx, sy - 92), (sx + 58, sy + 20), (sx, sy + 72), (sx - 58, sy + 20)]
        d.polygon(drop_pts, fill=(84, 198, 255, 255))
        d.ellipse((sx - 56, sy - 10, sx + 56, sy + 88), fill=(84, 198, 255, 255), outline=(28, 72, 124, 255), width=12)
        d.line([(sx, sy - 92), (sx + 54, sy + 18)], fill=(28, 72, 124, 255), width=12)
        d.line([(sx, sy - 92), (sx - 54, sy + 18)], fill=(28, 72, 124, 255), width=12)
        d.ellipse((sx - 26, sy + 2, sx - 4, sy + 36), fill=(235, 250, 255, 240))

    return _finish(im, size)


def make_cardigan_texture(size=1024, with_front_placket=True):
    """Crisp Purrfect Harvest pastel-blue & cream checkered cardigan with woven knit micro-grain."""
    im = Image.new("RGBA", (size, size), (242, 247, 253, 255))
    d = ImageDraw.Draw(im, "RGBA")

    # 8x8 bright gingham-checker plaid (clean, matches mc-full.png!)
    n = 8
    cell = size // n
    c_blue = (138, 186, 238, 255)
    c_deep = (104, 158, 222, 255)
    c_cream = (242, 246, 252, 255)
    for iy in range(n):
        for ix in range(n):
            col = c_blue if (ix + iy) % 2 == 0 else c_cream
            d.rectangle((ix * cell, iy * cell, (ix + 1) * cell, (iy + 1) * cell), fill=col)
            if (ix + iy) % 2 == 0:
                d.rectangle((ix * cell + 4, iy * cell + 4, (ix + 1) * cell - 4, (iy + 1) * cell - 4),
                            outline=(168, 206, 246, 130), width=3)

    # Subtle woven knit horizontal & vertical rib lines
    for y in range(0, size, 8):
        a = 18 if (y // 8) % 2 == 0 else 8
        d.line([(0, y), (size, y)], fill=(70, 96, 130, a), width=2)
    for x in range(0, size, 12):
        d.line([(x, 0), (x, size)], fill=(255, 255, 255, 20), width=2)

    # Clean ribbed cardigan hem/cuff band along bottom
    hem_h = int(size * 0.10)
    d.rectangle((0, size - hem_h, size, size), fill=c_deep)
    for x in range(0, size, 14):
        d.line([(x, size - hem_h), (x, size)], fill=(84, 134, 200, 150), width=4)

    if with_front_placket:
        # Center cardigan opening placket + crisp white V-neck inner shirt (front torso ONLY!)
        cx = size // 2
        v_top = 0
        v_bot = int(size * 0.30)
        v_w = int(size * 0.15)
        d.polygon([(cx - v_w, v_top), (cx + v_w, v_top), (cx, v_bot)], fill=(252, 253, 255, 255))
        d.line([(cx - v_w, v_top), (cx, v_bot), (cx + v_w, v_top)], fill=(104, 158, 222, 255), width=26)
        d.rectangle((cx - 18, v_bot - 6, cx + 18, size), fill=(116, 168, 228, 255), outline=(84, 132, 196, 185), width=3)
        for by in (int(size * 0.44), int(size * 0.62), int(size * 0.80)):
            d.ellipse((cx - 14, by - 14, cx + 14, by + 14), fill=(84, 124, 176, 170))
            d.ellipse((cx - 10, by - 10, cx + 10, by + 10), fill=(246, 250, 255, 255))
        # Cute small golden cat-badge pin on left chest!
        px, py = int(size * 0.72), int(size * 0.28)
        d.ellipse((px - 26, py - 24, px + 26, py + 24), fill=(255, 204, 64, 255), outline=(145, 92, 24, 255), width=5)
        d.polygon([(px - 22, py - 14), (px - 10, py - 38), (px - 2, py - 18)], fill=(255, 204, 64, 255))
        d.polygon([(px + 22, py - 14), (px + 10, py - 38), (px + 2, py - 18)], fill=(255, 204, 64, 255))

    return im


def make_denim_texture(size=1024):
    """Dark charcoal-slate woven denim twill with realistic subtle grain and hem stitch."""
    im = Image.new("RGBA", (size, size), (42, 46, 56, 255))
    d = ImageDraw.Draw(im, "RGBA")
    rng = random.Random(77)

    # Subtle diagonal denim twill texture
    for y in range(0, size, 6):
        shade = 40 + rng.randint(-6, 8)
        d.line([(0, y), (size, y)], fill=(shade, shade + 4, shade + 12, 255), width=3)
    for x in range(0, size, 10):
        shade = 52 + rng.randint(-8, 10)
        d.line([(x, 0), (x, size)], fill=(shade, shade + 5, shade + 14, 90), width=2)

    # Subtle cuffed hem stitch near bottom
    hem = int(size * 0.88)
    d.rectangle((0, hem, size, size), fill=(34, 38, 48, 255))
    for x in range(12, size, 28):
        d.line([(x, hem + 12), (x + 16, hem + 12)], fill=(140, 148, 164, 180), width=4)
    return im


def make_cosmic_cat_textures(size=1024):
    """Vibrant Cosmic Galaxy Kitten fur + glowing emissive face matching Purrfect Harvest art."""
    # 1. Galaxy Nebula Fur
    fur = Image.new("RGBA", (size, size), (24, 18, 86, 255))
    d = ImageDraw.Draw(fur, "RGBA")
    rng = random.Random(101)

    # Multi-layer nebula clouds (indigo, electric cyan, neon magenta, royal blue)
    neb = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    nd = ImageDraw.Draw(neb, "RGBA")
    blobs = [
        (220, 260, 320, (56, 128, 255, 180)),
        (780, 280, 310, (176, 54, 248, 175)),
        (512, 540, 380, (36, 198, 255, 165)),
        (260, 820, 300, (164, 42, 232, 185)),
        (780, 780, 300, (48, 112, 255, 175)),
    ]
    for bx, by, br, col in blobs:
        nd.ellipse((bx - br, by - br, bx + br, by + br), fill=col)
    neb = neb.filter(ImageFilter.GaussianBlur(radius=95))
    fur.alpha_composite(neb)
    d = ImageDraw.Draw(fur, "RGBA")

    # Constellation lines
    const_pts = [(160, 210), (310, 160), (420, 290), (680, 190), (830, 260), (760, 410)]
    for i in range(0, len(const_pts) - 1):
        if i == 2:
            continue
        d.line([const_pts[i], const_pts[i + 1]], fill=(148, 238, 255, 145), width=4)
    for px, py in const_pts:
        draw_star(d, px, py, 16, 6, 4, fill=(225, 252, 255, 255), outline=(90, 210, 255, 200), width=2)

    # Twinkling starfield dust
    for _ in range(180):
        sx, sy = rng.randint(10, size - 10), rng.randint(10, size - 10)
        sr = rng.choice([2, 3, 4, 6])
        col = rng.choice([(255, 255, 255, 240), (140, 245, 255, 230), (255, 215, 255, 220)])
        d.ellipse((sx - sr, sy - sr, sx + sr, sy + sr), fill=col)

    # 2. Cosmic Cat Face (built on top of galaxy fur!)
    face = fur.copy()
    fd = ImageDraw.Draw(face, "RGBA")

    # Glowing cyan happy-cute anime cat eyes (2x crisp look)
    lx, rx, ey = 315, 709, 505
    for cx in (lx, rx):
        # Soft outer cyan glow
        glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        gd = ImageDraw.Draw(glow, "RGBA")
        gd.rounded_rectangle((cx - 115, ey - 105, cx + 115, ey + 105), radius=48, fill=(56, 230, 255, 200))
        glow = glow.filter(ImageFilter.GaussianBlur(radius=24))
        face.alpha_composite(glow)
        fd = ImageDraw.Draw(face, "RGBA")

        # Main luminous cyan eye shape with cute crescent bottom cut
        fd.rounded_rectangle((cx - 94, ey - 84, cx + 94, ey + 84), radius=40, fill=(108, 244, 255, 255), outline=(220, 252, 255, 255), width=8)
        fd.rounded_rectangle((cx - 72, ey - 58, cx + 72, ey + 64), radius=30, fill=(185, 252, 255, 255))
        # Cute star glint inside eye
        draw_star(fd, cx - 26, ey - 24, 28, 10, 4, fill=(255, 255, 255, 255), outline=(255, 255, 255, 255), width=2)
        # Smiling cheek cutout arc at bottom of eye
        fd.pieslice((cx - 88, ey + 34, cx + 88, ey + 150), start=190, end=350, fill=(32, 34, 118, 255))

    # Cute neon-pink heart/triangle nose + glowing `:3` cat mouth!
    nx, ny = 512, 625
    fd.polygon([(nx - 34, ny - 18), (nx + 34, ny - 18), (nx, ny + 26)], fill=(255, 130, 215, 255), outline=(255, 225, 248, 255), width=5)
    # Cute `:3` smile
    fd.arc((nx - 88, ny + 8, nx + 2, ny + 92), start=10, end=170, fill=(165, 248, 255, 255), width=14)
    fd.arc((nx - 2, ny + 8, nx + 88, ny + 92), start=10, end=170, fill=(165, 248, 255, 255), width=14)
    # Soft magenta cheek sparkles
    for cx in (225, 799):
        fd.ellipse((cx - 40, 620, cx + 40, 668), fill=(255, 108, 210, 155))

    return fur, face


def main():
    exprs = ["neutral", "talk_B", "talk_D", "talk_E", "blink", "smirk", "star", "shock"]
    atlas = Image.new("RGBA", (2048, 1024), (0, 0, 0, 0))
    for idx, name in enumerate(exprs):
        im = render_gary_face(name, size=1024, transparent_bg=True)
        im.save(os.path.join(TEX_DIR, f"gary_face_{name}.png"))
        # Place into 4x2 atlas (512x512 per tile)
        tile = im.resize((512, 512), Image.Resampling.LANCZOS)
        col, row = idx % 4, idx // 4
        atlas.paste(tile, (col * 512, row * 512))
    atlas.save(os.path.join(TEX_DIR, "gary_face_atlas_4x2.png"))

    cardigan = make_cardigan_texture(1024, with_front_placket=True)
    cardigan.save(os.path.join(TEX_DIR, "gary_cardigan_1024.png"))
    cardigan_plaid = make_cardigan_texture(1024, with_front_placket=False)
    cardigan_plaid.save(os.path.join(TEX_DIR, "gary_cardigan_plaid_1024.png"))

    denim = make_denim_texture(1024)
    denim.save(os.path.join(TEX_DIR, "gary_denim_1024.png"))

    cat_fur, cat_face = make_cosmic_cat_textures(1024)
    cat_fur.save(os.path.join(TEX_DIR, "cosmic_cat_fur_1024.png"))
    cat_face.save(os.path.join(TEX_DIR, "cosmic_cat_face_1024.png"))

    print(f"[OK] Generated modular Gary v3 & Cosmic Cat textures in {TEX_DIR}")


if __name__ == "__main__":
    main()
