#!/usr/bin/env python3
"""
Procedural 512x512 Emotional Face & Fabric Texture Generator for 'The Empty Bus Stop'.
Uses pure Pillow (zero external deps) and matches Sterling_v3_HeadMesh UV coordinates exactly.

Outputs into projects/the-empty-bus-stop/assets/textures/:
  - Arthur faces: arthur_warm.png, arthur_tired.png, arthur_gentle_sad.png, arthur_blink.png, arthur_closed_smile.png
  - Milo faces:   milo_happy.png, milo_blink.png, milo_eating.png, milo_worried.png, milo_teary.png, milo_peaceful.png
  - PBR maps:     milo_fur.png, scarf_knit.png
  - QA contact sheet: projects/the-empty-bus-stop/qc/textures-qa-sheet.png
"""
import math
import os
import random
from PIL import Image, ImageDraw, ImageFilter

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
TEX_DIR = os.path.join(PROJ_DIR, "assets", "textures")
QC_DIR = os.path.join(PROJ_DIR, "qc")
os.makedirs(TEX_DIR, exist_ok=True)
os.makedirs(QC_DIR, exist_ok=True)


def draw_arthur_face(expr):
    """512x512 transparent RGBA face overlay calibrated to Sterling_v3_HeadMesh UVs."""
    im = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)

    brow_col = (130, 138, 152, 255)
    lid_col = (26, 24, 28, 255)
    iris_col = (34, 28, 26, 255)
    must_fill = (162, 168, 180, 255)
    must_edge = (86, 92, 104, 255)

    # Soft warm aged-cheek blush
    blush = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    bd = ImageDraw.Draw(blush)
    blush_a = 42 if expr in ("warm", "closed_smile") else 24
    bd.ellipse((86, 288, 178, 336), fill=(224, 136, 126, blush_a))
    bd.ellipse((334, 288, 426, 336), fill=(224, 136, 126, blush_a))
    blush = blush.filter(ImageFilter.GaussianBlur(14))
    im = Image.alpha_composite(im, blush)
    d = ImageDraw.Draw(im)

    # Gentle eye bags / age lines on tired & gentle_sad
    if expr in ("tired", "gentle_sad"):
        d.arc((114, 272, 198, 304), 15, 165, fill=(138, 108, 98, 145), width=4)
        d.arc((314, 272, 398, 304), 15, 165, fill=(138, 108, 98, 145), width=4)

    # Eyebrows (expressive kindly tilt)
    if expr in ("warm", "closed_smile"):
        d.line([(108, 196), (154, 184), (200, 192)], fill=brow_col, width=12, joint="curve")
        d.line([(312, 192), (358, 184), (404, 196)], fill=brow_col, width=12, joint="curve")
    elif expr == "tired":
        d.line([(108, 198), (158, 194), (202, 200)], fill=brow_col, width=12, joint="curve")
        d.line([(310, 200), (354, 194), (404, 198)], fill=brow_col, width=12, joint="curve")
    elif expr == "gentle_sad":
        # Inner brows angled upward (classic compassionate sadness)
        d.line([(106, 204), (154, 194), (202, 178)], fill=brow_col, width=12, joint="curve")
        d.line([(310, 178), (358, 194), (406, 204)], fill=brow_col, width=12, joint="curve")
    else:  # blink
        d.line([(108, 196), (156, 188), (202, 194)], fill=brow_col, width=12, joint="curve")
        d.line([(310, 194), (356, 188), (404, 196)], fill=brow_col, width=12, joint="curve")

    # Eyes
    if expr == "blink":
        d.arc((112, 240, 200, 276), 10, 170, fill=lid_col, width=9)
        d.arc((312, 240, 400, 276), 10, 170, fill=lid_col, width=9)
    elif expr == "closed_smile":
        # Warm happy upward-curved closed eyes
        d.arc((112, 232, 200, 282), 195, 345, fill=lid_col, width=10)
        d.arc((312, 232, 400, 282), 195, 345, fill=lid_col, width=10)
    else:
        for cx in (156, 356):
            # Soft sclera
            d.rounded_rectangle((cx - 42, 224, cx + 42, 282), radius=14, fill=(248, 250, 255, 255))
            # Iris
            top_y = 232 if expr == "tired" else 226
            d.rounded_rectangle((cx - 32, top_y, cx + 32, 280), radius=14, fill=iris_col)
            # Pupil
            d.ellipse((cx - 14, 244, cx + 14, 272), fill=(12, 10, 14, 255))
            # Warm catchlight
            d.ellipse((cx - 22, top_y + 5, cx - 6, top_y + 21), fill=(255, 255, 255, 255))
            if expr == "gentle_sad":
                # Subtle glistening lower eye shine
                d.ellipse((cx + 8, 265, cx + 20, 275), fill=(215, 238, 255, 220))
            # Upper eyelid
            d.line([(cx - 46, top_y), (cx, top_y - 6), (cx + 46, top_y)], fill=lid_col, width=9, joint="curve")

    # Kindly silver mustache
    d.rounded_rectangle((208, 322, 304, 348), radius=12, fill=must_fill, outline=must_edge, width=4)

    # Mouth
    if expr in ("warm", "closed_smile"):
        d.arc((212, 344, 300, 392), 15, 165, fill=lid_col, width=8)
    elif expr == "tired":
        d.arc((224, 356, 288, 384), 20, 160, fill=lid_col, width=7)
    elif expr == "gentle_sad":
        d.arc((220, 352, 292, 386), 18, 162, fill=lid_col, width=7)
    else:
        d.arc((218, 348, 294, 386), 18, 162, fill=lid_col, width=7)

    return im


def draw_milo_face(expr):
    """512x512 rich ginger-tabby face canvas mapped onto CatRig3D's front face plane."""
    # Warm ginger tabby fur background
    im = Image.new("RGBA", (512, 512), (235, 142, 62, 255))
    d = ImageDraw.Draw(im)

    stripe = (176, 82, 24, 255)
    cream = (252, 232, 204, 255)
    ink = (34, 20, 16, 255)

    # Forehead ginger tabby "M" stripes
    d.rounded_rectangle((236, 12, 276, 118), radius=16, fill=stripe)
    d.polygon([(176, 18), (212, 18), (232, 112), (198, 118)], fill=stripe)
    d.polygon([(336, 18), (300, 18), (280, 112), (314, 118)], fill=stripe)
    # Cheek tabby stripes
    for y in (290, 336):
        d.rounded_rectangle((12, y, 86, y + 22), radius=10, fill=stripe)
        d.rounded_rectangle((426, y, 500, y + 22), radius=10, fill=stripe)

    # Soft cream muzzle & chin patch
    d.ellipse((150, 292, 362, 466), fill=cream)
    d.ellipse((188, 266, 324, 376), fill=cream)

    # Soft cheek blush
    blush = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
    bd = ImageDraw.Draw(blush)
    bd.ellipse((78, 304, 158, 352), fill=(248, 132, 126, 95))
    bd.ellipse((354, 304, 434, 352), fill=(248, 132, 126, 95))
    blush = blush.filter(ImageFilter.GaussianBlur(12))
    im = Image.alpha_composite(im, blush)
    d = ImageDraw.Draw(im)

    # Expressive big soulful Roblox-anime cat eyes
    if expr in ("blink", "peaceful"):
        for cx in (154, 358):
            if expr == "peaceful":
                d.arc((cx - 52, 212, cx + 52, 280), 10, 170, fill=ink, width=13)
            else:
                d.line([(cx - 50, 248), (cx + 50, 248)], fill=ink, width=12)
    elif expr == "eating":
        # Happy ^_^ squint eyes while eating Arthur's last tuna!
        for cx in (154, 358):
            d.arc((cx - 50, 206, cx + 50, 276), 195, 345, fill=ink, width=14)
    else:
        for side, cx in ((-1, 154), (1, 358)):
            # Big dark espresso-amber soulful cat eye
            d.rounded_rectangle((cx - 54, 172, cx + 54, 296), radius=34, fill=(38, 22, 16, 255))
            # Warm golden-amber lower iris crescent
            d.pieslice((cx - 46, 186, cx + 46, 290), 15, 165, fill=(214, 134, 42, 255))
            # Deep dark pupil
            d.ellipse((cx - 28, 204, cx + 28, 266), fill=(16, 10, 12, 255))
            # Twin glossy star-bright catchlights
            d.ellipse((cx - 34, 188, cx - 8, 216), fill=(255, 255, 255, 255))
            d.ellipse((cx + 14, 256, cx + 30, 272), fill=(255, 250, 236, 235))

            if expr in ("worried", "teary"):
                # Slanted soft upper-inner worried eyelids
                if side == -1:
                    d.polygon([(cx - 58, 166), (cx + 58, 166), (cx - 58, 212)], fill=(235, 142, 62, 255))
                    d.line([(cx - 56, 210), (cx + 54, 172)], fill=ink, width=10)
                else:
                    d.polygon([(cx - 58, 166), (cx + 58, 166), (cx + 58, 212)], fill=(235, 142, 62, 255))
                    d.line([(cx - 54, 172), (cx + 56, 210)], fill=ink, width=10)

            if expr == "teary":
                # Glistening translucent blue-white tear welling at lower lid + tiny teardrop!
                tear = Image.new("RGBA", (512, 512), (0, 0, 0, 0))
                td = ImageDraw.Draw(tear)
                td.ellipse((cx - 42, 272, cx + 42, 304), fill=(175, 228, 255, 215))
                if side == -1:
                    td.polygon([(cx - 22, 294), (cx - 34, 336), (cx - 10, 336)], fill=(175, 228, 255, 210))
                    td.ellipse((cx - 34, 326, cx - 10, 350), fill=(195, 238, 255, 225))
                im = Image.alpha_composite(im, tear)
                d = ImageDraw.Draw(im)

    # Pink triangle cat nose
    d.polygon([(234, 316), (278, 316), (256, 344)], fill=(238, 128, 142, 255), outline=ink)

    # Expressive cat mouth
    if expr in ("happy", "eating", "peaceful", "blink"):
        d.line([(256, 344), (256, 366)], fill=ink, width=8)
        d.arc((206, 342, 258, 386), 10, 165, fill=ink, width=8)
        d.arc((254, 342, 306, 386), 15, 170, fill=ink, width=8)
        if expr == "eating":
            d.ellipse((240, 366, 272, 396), fill=(218, 92, 108, 255), outline=ink, width=5)
    else:
        # Soft upturned worried cat mouth
        d.line([(256, 344), (256, 362)], fill=ink, width=7)
        d.arc((220, 360, 292, 392), 200, 340, fill=ink, width=8)

    # Crisp whiskers
    for wy, dy in ((322, -10), (350, 2), (378, 14)):
        d.line([(30, wy + dy), (128, wy)], fill=(96, 56, 34, 215), width=6)
        d.line([(384, wy), (482, wy + dy)], fill=(96, 56, 34, 215), width=6)

    return im.convert("RGB")


def make_milo_fur():
    """512x512 warm ginger tabby striped fur texture."""
    im = Image.new("RGB", (512, 512), (232, 138, 58))
    d = ImageDraw.Draw(im)
    rng = random.Random(42)
    # Soft wavy tabby bands
    for y in range(28, 512, 64):
        pts = [(x, y + int(math.sin(x * 0.025) * 10)) for x in range(0, 520, 16)]
        d.line(pts, fill=(182, 86, 26), width=20, joint="curve")
    # Subtle soft fur brushstrokes
    for _ in range(1800):
        x = rng.randint(0, 511)
        y = rng.randint(0, 511)
        c = rng.choice([(245, 168, 92), (210, 114, 42), (168, 76, 22)])
        d.line([(x, y), (x + rng.randint(-3, 3), y + rng.randint(6, 16))], fill=c, width=2)
    return im.filter(ImageFilter.GaussianBlur(0.8))


def make_scarf_knit():
    """512x512 cozy hand-knitted crimson wool scarf texture."""
    im = Image.new("RGB", (512, 512), (188, 28, 42))
    d = ImageDraw.Draw(im)
    # Ribbed herringbone wool weave + soft cream/gold trim stripe
    for x in range(0, 512, 16):
        shade = (158, 20, 32) if (x // 16) % 2 == 0 else (206, 38, 52)
        d.rectangle((x, 0, x + 15, 512), fill=shade)
        for y in range(0, 512, 20):
            d.line([(x + 2, y + 4), (x + 8, y + 14), (x + 14, y + 4)], fill=(124, 14, 24), width=2)
            d.line([(x + 3, y + 2), (x + 8, y + 11), (x + 13, y + 2)], fill=(232, 74, 86), width=2)
    # Subtle warm gold woven stripe accent
    for y in (44, 456):
        d.rectangle((0, y, 512, y + 14), fill=(228, 178, 92))
    return im.filter(ImageFilter.GaussianBlur(0.4))


def main():
    saved = []
    arthur_exprs = ["warm", "tired", "gentle_sad", "blink", "closed_smile"]
    milo_exprs = ["happy", "blink", "eating", "worried", "teary", "peaceful"]

    tiles = []
    for e in arthur_exprs:
        im = draw_arthur_face(e)
        p = os.path.join(TEX_DIR, f"arthur_face_{e}.png")
        im.save(p, "PNG")
        saved.append(p)
        # Composite onto Arthur's warm skin tone for QA visibility
        prev = Image.new("RGBA", (512, 512), (240, 204, 176, 255))
        prev = Image.alpha_composite(prev, im).convert("RGB")
        tiles.append((f"arthur_{e}", prev))

    for e in milo_exprs:
        im = draw_milo_face(e)
        p = os.path.join(TEX_DIR, f"milo_face_{e}.png")
        im.save(p, "PNG")
        saved.append(p)
        tiles.append((f"milo_{e}", im))

    fur = make_milo_fur()
    fur.save(os.path.join(TEX_DIR, "milo_fur.png"), "PNG")
    tiles.append(("milo_fur", fur))

    scarf = make_scarf_knit()
    scarf.save(os.path.join(TEX_DIR, "scarf_knit.png"), "PNG")
    tiles.append(("scarf_knit", scarf))

    # Build QA contact sheet (5 cols x 3 rows)
    cols, rows = 5, 3
    tw = 220
    sheet = Image.new("RGB", (cols * tw, rows * tw), (22, 24, 30))
    sd = ImageDraw.Draw(sheet)
    for idx, (lbl, tim) in enumerate(tiles):
        r, c = divmod(idx, cols)
        sheet.paste(tim.resize((tw - 10, tw - 30), Image.Resampling.LANCZOS), (c * tw + 5, r * tw + 5))
        sd.text((c * tw + 10, r * tw + tw - 22), lbl, fill=(240, 240, 245))
    qa_path = os.path.join(QC_DIR, "textures-qa-sheet.png")
    sheet.save(qa_path, "PNG")
    print(f"[DONE] Generated {len(saved) + 2} textures + QA sheet -> {qa_path}")


if __name__ == "__main__":
    main()
