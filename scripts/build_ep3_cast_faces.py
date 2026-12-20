#!/usr/bin/env python3
"""
Generate 2x supersampled hair-free modular 1024x1024 face & outfit textures for the full Episode 3 cast:
  - Briggs (smug, laugh, shock, dizzy) + purple tux texture
  - Chloe (smug, laugh, shock, confused — with crisp glasses!) + teal jacket texture
  - Sterling (smug, grin, whisper) + yellow raincoat texture
  - Rival Mayor (smug, shock, retired_grin — with monocle!)
  - Gala Cat cute voxel face texture
"""
import math
import os
from PIL import Image, ImageDraw, ImageFilter

STUDIO_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
TEX_DIR = os.path.join(STUDIO_DIR, "assets", "characters", "textures")
os.makedirs(TEX_DIR, exist_ok=True)


def draw_thick_arc(draw, pts, width, fill):
    if len(pts) < 2:
        return
    draw.line(pts, fill=fill, width=width, joint="curve")
    r = width / 2.0
    for px, py in (pts[0], pts[-1]):
        draw.ellipse((px - r, py - r, px + r, py + r), fill=fill)


def make_face(role, expr, size=1024):
    S = size * 2
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im, "RGBA")
    ink = (26, 22, 26, 255)
    lx, rx, ey, by, my = 620, 1428, 1020, 770, 1420

    # Soft cheek blush for Chloe & cute vibes
    if role == "chloe":
        bl = Image.new("RGBA", (S, S), (0, 0, 0, 0))
        bd = ImageDraw.Draw(bl, "RGBA")
        bd.ellipse((340, 1170, 640, 1340), fill=(246, 136, 142, 115))
        bd.ellipse((1408, 1170, 1708, 1340), fill=(246, 136, 142, 115))
        im.alpha_composite(bl.filter(ImageFilter.GaussianBlur(radius=38)))
        d = ImageDraw.Draw(im, "RGBA")

    # --- EYES ---
    if expr == "shock":
        for cx in (lx, rx):
            d.ellipse((cx - 185, ey - 185, cx + 185, ey + 185), fill=(255, 255, 255, 255), outline=ink, width=28)
            d.ellipse((cx - 42, ey - 42, cx + 42, ey + 42), fill=ink)
            d.ellipse((cx - 24, ey - 24, cx - 4, ey - 4), fill=(255, 255, 255, 255))
    elif expr == "dizzy":
        for cx in (lx, rx):
            d.ellipse((cx - 165, ey - 165, cx + 165, ey + 165), fill=(255, 255, 255, 255), outline=ink, width=24)
            d.ellipse((cx - 100, ey - 100, cx + 100, ey + 100), outline=ink, width=20)
            d.ellipse((cx - 40, ey - 40, cx + 40, ey + 40), fill=ink)
    elif expr in ("laugh", "retired_grin"):
        for cx in (lx, rx):
            draw_thick_arc(d, [(cx - 155, ey + 30), (cx - 55, ey - 65), (cx + 55, ey - 65), (cx + 155, ey + 30)], 38, ink)
    else:
        for side, cx in ((-1, lx), (1, rx)):
            ew, eh = (176, 152) if role != "mayor" else (160, 140)
            if expr == "smug":
                eh = int(eh * 0.78)
            d.rounded_rectangle((cx - ew, ey - eh, cx + ew, ey + eh), radius=56, fill=(252, 252, 255, 255))
            dx = 22 if expr == "smug" else 0
            iw, ih = int(ew * 0.75), eh - 8
            iris_c = (46, 32, 68, 255) if role == "briggs" else (36, 30, 34, 255)
            d.rounded_rectangle((cx - iw + dx, ey - ih + 12, cx + iw + dx, ey + ih), radius=48, fill=iris_c)
            d.ellipse((cx - 56 + dx, ey - 40, cx + 56 + dx, ey + 68), fill=(16, 12, 18, 255))
            d.ellipse((cx - 82 + dx, ey - 84, cx - 18 + dx, ey - 20), fill=(255, 255, 255, 255))
            draw_thick_arc(d, [(cx - ew - 16, ey - eh + 14), (cx, ey - eh - 12), (cx + ew + 16, ey - eh + 14)], 36, ink)

    # --- BROWS ---
    brow_c = (118, 122, 134, 255) if role == "sterling" else (48, 36, 56, 255) if role == "briggs" else (72, 48, 36, 255)
    if expr == "smug":
        draw_thick_arc(d, [(lx - 155, by - 22), (lx, by + 18), (lx + 155, by + 56)], 38, brow_c)
        draw_thick_arc(d, [(rx - 155, by + 30), (rx, by - 30), (rx + 155, by - 10)], 38, brow_c)
    elif expr == "shock":
        draw_thick_arc(d, [(lx - 140, by - 20), (lx, by - 88), (lx + 140, by - 36)], 36, brow_c)
        draw_thick_arc(d, [(rx - 140, by - 36), (rx, by - 88), (rx + 140, by - 20)], 36, brow_c)
    elif expr == "confused":
        draw_thick_arc(d, [(lx - 140, by - 40), (lx, by - 76), (lx + 135, by - 10)], 34, brow_c)
        draw_thick_arc(d, [(rx - 135, by + 26), (rx, by + 4), (rx + 140, by + 14)], 34, brow_c)
    else:
        draw_thick_arc(d, [(lx - 145, by + 12), (lx, by - 24), (lx + 145, by + 8)], 34, brow_c)
        draw_thick_arc(d, [(rx - 145, by + 8), (rx, by - 24), (rx + 145, by + 12)], 34, brow_c)

    # --- ROLE SIGNATURE FACE ACCESSORIES (Glasses / Monocle / Mustache!) ---
    if role == "chloe":
        # Crisp sleek dark rectangular glasses!
        g_col = (34, 30, 42, 255)
        d.rounded_rectangle((lx - 235, ey - 195, lx + 225, ey + 205), radius=48, outline=g_col, width=28)
        d.rounded_rectangle((rx - 225, ey - 195, rx + 235, ey + 205), radius=48, outline=g_col, width=28)
        d.line([(lx + 225, ey - 20), (rx - 225, ey - 20)], fill=g_col, width=28)
        # Subtle glass glint
        d.line([(lx - 170, ey - 120), (lx - 90, ey - 165)], fill=(255, 255, 255, 160), width=18)
        d.line([(rx - 170, ey - 120), (rx - 90, ey - 165)], fill=(255, 255, 255, 160), width=18)
    elif role == "mayor":
        # Golden monocle on right eye + fancy handlebar mustache!
        gold = (242, 192, 48, 255)
        d.ellipse((rx - 225, ey - 225, rx + 225, ey + 225), outline=gold, width=24)
        d.line([(rx + 215, ey + 90), (rx + 290, ey + 480)], fill=gold, width=14)
        # Fancy curled mustache above mouth
        mc = (78, 56, 44, 255)
        d.polygon([(1024, my - 90), (850, my - 135), (700, my - 55), (840, my - 25), (1024, my - 45)], fill=mc)
        d.polygon([(1024, my - 90), (1198, my - 135), (1348, my - 55), (1208, my - 25), (1024, my - 45)], fill=mc)
    elif role == "sterling":
        # Distinguished neat silver mustache
        mc = (158, 164, 178, 255)
        d.rounded_rectangle((845, my - 125, 1203, my - 55), radius=34, fill=mc, outline=(90, 96, 110, 255), width=10)

    # --- MOUTH ---
    if expr in ("laugh", "retired_grin"):
        d.chord((790, my - 110, 1258, my + 190), start=0, end=180, fill=(148, 40, 52, 255), outline=ink, width=26)
        d.rectangle((812, my + 24, 1236, my + 74), fill=(255, 255, 255, 255))
        d.line([(790, my + 40), (1258, my + 40)], fill=ink, width=26)
    elif expr == "shock":
        d.ellipse((860, my - 50, 1188, my + 220), fill=(138, 34, 48, 255), outline=ink, width=28)
        d.ellipse((930, my + 100, 1118, my + 205), fill=(242, 120, 130, 255))
    elif expr == "dizzy":
        pts = [(840, my + 44), (902, my - 16), (963, my + 44), (1024, my - 16), (1085, my + 44), (1146, my - 16), (1208, my + 44)]
        draw_thick_arc(d, pts, 30, ink)
    elif expr == "smug":
        d.chord((820, my - 45, 1228, my + 125), start=0, end=180, fill=(255, 255, 255, 255), outline=ink, width=24)
        d.line([(820, my + 40), (1228, my + 40)], fill=ink, width=24)
    else:
        draw_thick_arc(d, [(870, my - 10), (965, my + 44), (1083, my + 44), (1178, my - 10)], 30, ink)

    return im.resize((size, size), Image.Resampling.LANCZOS)


def make_gala_cat_face(size=512):
    S = size * 2
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im, "RGBA")
    ink = (26, 22, 28, 255)
    for cx in (320, 704):
        d.rounded_rectangle((cx - 105, 360, cx + 105, 610), radius=42, fill=(255, 255, 255, 255), outline=ink, width=16)
        d.rounded_rectangle((cx - 75, 395, cx + 75, 595), radius=32, fill=ink)
        d.ellipse((cx - 52, 415, cx - 10, 460), fill=(255, 255, 255, 255))
    # Pink nose & :3 mouth
    d.polygon([(475, 625), (549, 625), (512, 675)], fill=(255, 146, 178, 255))
    d.arc((415, 650, 515, 755), start=10, end=170, fill=ink, width=18)
    d.arc((509, 650, 609, 755), start=10, end=170, fill=ink, width=18)
    return im.resize((size, size), Image.Resampling.LANCZOS)


def main():
    specs = {
        "briggs": ["smug", "laugh", "shock", "dizzy"],
        "chloe": ["smug", "laugh", "shock", "confused"],
        "sterling": ["smug", "grin", "whisper"],
        "mayor": ["smug", "shock", "retired_grin"],
    }
    for role, exprs in specs.items():
        for ex in exprs:
            make_face(role, ex, 1024).save(os.path.join(TEX_DIR, f"{role}_face_{ex}.png"))
    make_gala_cat_face(512).save(os.path.join(TEX_DIR, "gala_cat_face.png"))
    print(f"[OK] Generated Episode 3 cast facial textures in {TEX_DIR}")


if __name__ == "__main__":
    main()
