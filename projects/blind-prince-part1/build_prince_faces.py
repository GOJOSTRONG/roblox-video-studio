#!/usr/bin/env python3
"""
Custom Respectful Character Faces & Royal Portrait Builder for 'blind-prince-part1'.
Pure Pillow (zero numpy) — generates:
  - Option A Blind & Mute Prince Gary faces (soft serene pale sky-silver misty eyes, closed mute mouth!)
  - Cruel Stepmother Queen faces (fake-sweet smile, icy cold glare, cruel smirk)
  - Hired Forest Mercenary masked faces (bandit half-mask + narrowed fierce eyes / shock)
  - Framed Golden Royal Portrait of King Sterling (continuity with The Empty Bus Stop)
  - 3x3 Visual QA Contact Sheet (qc/textures-qa-sheet.png)
"""
import os
from PIL import Image, ImageDraw, ImageFilter

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
TEX_DIR = os.path.join(PROJ_DIR, "assets", "textures")
QC_DIR = os.path.join(PROJ_DIR, "qc")
os.makedirs(TEX_DIR, exist_ok=True)
os.makedirs(QC_DIR, exist_ok=True)

SZ = 512


def new_face():
    return Image.new("RGBA", (SZ, SZ), (0, 0, 0, 0))


def draw_soft_blush(img, cx, cy, rx=34, ry=16, color=(244, 152, 152, 85)):
    ov = Image.new("RGBA", (SZ, SZ), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=color)
    ov = ov.filter(ImageFilter.GaussianBlur(10))
    return Image.alpha_composite(img, ov)


def make_blind_gary_face(mood="serene"):
    """
    Option A Blind & Mute Prince Gary:
    - Soft, serene pale misty sky-silver eyes (clearly blind yet gentle, luminous, respectful!)
    - Mouth ALWAYS gently closed (mute — communicates through serene smile, listening, touch & silent snaps!)
    """
    img = new_face()
    img = draw_soft_blush(img, 148, 298, 32, 14, (242, 162, 162, 72))
    img = draw_soft_blush(img, 364, 298, 32, 14, (242, 162, 162, 72))
    d = ImageDraw.Draw(img)

    # Eyebrows (expressive, gentle or alert)
    brow_col = (145, 108, 66, 255)
    if mood == "serene" or mood == "smile":
        d.arc([124, 152, 224, 206], 200, 340, fill=brow_col, width=10)
        d.arc([288, 152, 388, 206], 200, 340, fill=brow_col, width=10)
    elif mood == "listen":
        d.arc([122, 142, 224, 202], 200, 340, fill=brow_col, width=10)
        d.arc([288, 148, 390, 208], 200, 340, fill=brow_col, width=10)
    elif mood == "alert":
        d.line([126, 168, 224, 186], fill=brow_col, width=12)
        d.line([386, 168, 288, 186], fill=brow_col, width=12)
    elif mood == "fall":
        d.arc([122, 134, 224, 198], 205, 345, fill=brow_col, width=11)
        d.arc([288, 134, 390, 198], 195, 335, fill=brow_col, width=11)

    # Soft pale misty sky-silver blind eyes (luminous silver-blue iris, no harsh black pupil dot!)
    for ex in (176, 336):
        ey = 236
        # Soft sclera
        rx = 42
        ry = 38 if mood != "fall" else 44
        d.ellipse([ex - rx, ey - ry, ex + rx, ey + ry], fill=(246, 250, 255, 255), outline=(92, 98, 118, 255), width=5)
        # Luminous pale misty sky-silver iris (Option A signature!)
        ir = 29 if mood != "fall" else 26
        d.ellipse([ex - ir, ey - ir, ex + ir, ey + ir], fill=(184, 208, 228, 255), outline=(126, 152, 178, 255), width=4)
        # Inner milky silver mist sheen (gentle unfocused look)
        d.ellipse([ex - 17, ey - 17, ex + 17, ey + 17], fill=(216, 232, 245, 230))
        d.ellipse([ex - 10, ey - 10, ex + 10, ey + 10], fill=(166, 192, 214, 185))
        # Soft catchlights
        d.ellipse([ex - 14, ey - 18, ex - 2, ey - 6], fill=(255, 255, 255, 245))
        d.ellipse([ex + 6, ey + 6, ex + 14, ey + 14], fill=(255, 255, 255, 180))
        # Upper lash line
        d.arc([ex - rx - 2, ey - ry - 2, ex + rx + 2, ey + ry], 195, 345, fill=(66, 62, 74, 255), width=9)

    # Cute subtle nose dot
    d.arc([248, 282, 264, 294], 15, 165, fill=(185, 134, 102, 210), width=4)

    # MUTE PORTRAYAL: Mouth stays gently closed/serene (never speaking!)
    m_col = (128, 78, 66, 255)
    if mood == "smile":
        d.arc([214, 314, 298, 366], 18, 162, fill=m_col, width=8)
    elif mood == "serene" or mood == "listen":
        d.arc([226, 326, 286, 356], 18, 162, fill=m_col, width=7)
    elif mood == "alert":
        d.line([226, 344, 286, 344], fill=m_col, width=8)
    elif mood == "fall":
        # Tense tight closed breath-hold line (mute shock during slip!)
        d.arc([224, 336, 288, 372], 200, 340, fill=m_col, width=8)

    return img


def make_stepmom_face(mood="cold"):
    """Cruel Stepmother Queen: sharp regal lashes, deep plum lipstick, icy violet eyes."""
    img = new_face()
    img = draw_soft_blush(img, 146, 296, 30, 14, (226, 128, 148, 70))
    img = draw_soft_blush(img, 366, 296, 30, 14, (226, 128, 148, 70))
    d = ImageDraw.Draw(img)

    brow_col = (54, 24, 48, 255)
    if mood == "fake_sweet":
        d.arc([120, 152, 224, 204], 200, 340, fill=brow_col, width=10)
        d.arc([288, 152, 392, 204], 200, 340, fill=brow_col, width=10)
    else:
        # Sharp scheming angled brows!
        d.line([118, 158, 226, 186], fill=brow_col, width=11)
        d.line([394, 158, 286, 186], fill=brow_col, width=11)

    for idx, ex in enumerate((174, 338)):
        ey = 236
        # Plum eyeshadow accent
        d.ellipse([ex - 48, ey - 42, ex + 48, ey + 26], fill=(134, 72, 138, 95))
        # Almond sharp sclera
        d.ellipse([ex - 42, ey - 30, ex + 42, ey + 30], fill=(252, 248, 255, 255), outline=(42, 20, 44, 255), width=5)
        # Icy emerald-violet queen iris
        d.ellipse([ex - 23, ey - 23, ex + 23, ey + 23], fill=(92, 46, 142, 255))
        d.ellipse([ex - 11, ey - 11, ex + 11, ey + 11], fill=(26, 12, 38, 255))
        d.ellipse([ex - 12, ey - 14, ex - 3, ey - 5], fill=(255, 255, 255, 245))
        # Winged cat-eye liner!
        d.arc([ex - 46, ey - 34, ex + 46, ey + 28], 190, 350, fill=(28, 12, 30, 255), width=11)
        wing_x = ex - 54 if idx == 0 else ex + 54
        d.line([ex + (-40 if idx == 0 else 40), ey - 8, wing_x, ey - 20], fill=(28, 12, 30, 255), width=9)

    lip_col = (148, 24, 62, 255)
    if mood == "fake_sweet":
        d.arc([204, 308, 308, 370], 14, 166, fill=lip_col, width=11)
    elif mood == "cruel_smirk":
        d.arc([206, 316, 316, 368], 350, 140, fill=lip_col, width=11)
    else:
        d.line([216, 344, 296, 338], fill=lip_col, width=10)

    return img


def make_mercenary_face(mood="glare"):
    """Hired Forest Mercenary: dark charcoal bandit half-mask + fierce narrowed eyes."""
    img = new_face()
    d = ImageDraw.Draw(img)

    # Heavy dark-iron brows
    d.line([112, 162, 228, 194], fill=(28, 24, 26, 255), width=15)
    d.line([400, 162, 284, 194], fill=(28, 24, 26, 255), width=15)

    # Fierce narrowed amber-red eyes
    for ex in (176, 336):
        ey = 234
        ry = 22 if mood == "glare" else 34
        d.ellipse([ex - 40, ey - ry, ex + 40, ey + ry], fill=(248, 244, 236, 255), outline=(22, 18, 22, 255), width=6)
        d.ellipse([ex - 16, ey - 16, ex + 16, ey + 16], fill=(168, 52, 34, 255))
        d.ellipse([ex - 7, ey - 7, ex + 7, ey + 7], fill=(16, 12, 14, 255))
        d.ellipse([ex - 9, ey - 10, ex - 2, ey - 3], fill=(255, 255, 255, 230))

    # Dark cloth bandit half-mask covering lower face!
    d.polygon([(46, 292), (256, 274), (466, 292), (466, 488), (46, 488)], fill=(34, 36, 46, 255), outline=(18, 20, 26, 255))
    d.line([70, 332, 256, 314, 442, 332], fill=(58, 62, 78, 255), width=7)
    d.line([86, 384, 256, 368, 426, 384], fill=(48, 52, 66, 255), width=6)
    return img


def make_king_portrait():
    """HTML-ready Warm Golden Royal Portrait of Late King Sterling (continuity with The Empty Bus Stop!)."""
    img = Image.new("RGBA", (512, 640), (42, 24, 48, 255))
    d = ImageDraw.Draw(img)
    # Ornate gold frame
    d.rectangle([12, 12, 500, 628], outline=(244, 196, 56, 255), width=22)
    d.rectangle([34, 34, 478, 606], outline=(168, 122, 24, 255), width=6)
    # Warm royal crimson backdrop
    d.rectangle([42, 42, 470, 598], fill=(92, 22, 38, 255))
    # King Sterling silhouette & warm bearded smile + golden crown + red royal cloak
    d.polygon([(96, 598), (156, 388), (356, 388), (416, 598)], fill=(178, 28, 46, 255))
    d.rectangle([206, 388, 306, 598], fill=(245, 204, 72, 255))
    d.rounded_rectangle([176, 198, 336, 378], radius=38, fill=(242, 202, 166, 255), outline=(162, 118, 86, 255), width=5)
    # Silver hair & warm mustache/beard
    d.rounded_rectangle([168, 184, 344, 248], radius=24, fill=(216, 222, 232, 255))
    d.arc([204, 304, 308, 364], 10, 170, fill=(216, 222, 232, 255), width=20)
    # Kind smiling eyes
    for ex in (218, 294):
        d.arc([ex - 20, 258, ex + 20, 292], 195, 345, fill=(56, 40, 34, 255), width=8)
    d.arc([226, 308, 286, 342], 18, 162, fill=(116, 66, 54, 255), width=7)
    # Royal Golden Crown
    d.polygon([(174, 200), (186, 124), (224, 168), (256, 110), (288, 168), (326, 124), (338, 200)],
              fill=(248, 204, 54, 255), outline=(166, 118, 18, 255))
    d.ellipse([246, 152, 266, 172], fill=(224, 36, 62, 255))
    return img


def main():
    faces = {
        "gary_blind_serene": make_blind_gary_face("serene"),
        "gary_blind_smile": make_blind_gary_face("smile"),
        "gary_blind_listen": make_blind_gary_face("listen"),
        "gary_blind_alert": make_blind_gary_face("alert"),
        "gary_blind_fall": make_blind_gary_face("fall"),
        "stepmom_fake_sweet": make_stepmom_face("fake_sweet"),
        "stepmom_cold": make_stepmom_face("cold"),
        "stepmom_cruel_smirk": make_stepmom_face("cruel_smirk"),
        "merc_mask_glare": make_mercenary_face("glare"),
        "merc_mask_shock": make_mercenary_face("shock"),
    }
    for name, im in faces.items():
        im.save(os.path.join(TEX_DIR, f"{name}.png"))

    portrait = make_king_portrait()
    portrait.save(os.path.join(TEX_DIR, "king_sterling_portrait.png"))

    # Build 3x3 Visual QA Contact Sheet over warm skin backdrop so faces are 100% inspectable!
    grid = Image.new("RGB", (960, 960), (24, 28, 42))
    sample_keys = [
        "gary_blind_serene", "gary_blind_smile", "gary_blind_alert",
        "gary_blind_fall", "stepmom_fake_sweet", "stepmom_cruel_smirk",
        "merc_mask_glare", "merc_mask_shock", "king_sterling_portrait",
    ]
    for i, k in enumerate(sample_keys):
        r, c = divmod(i, 3)
        tile = Image.new("RGBA", (320, 320), (247, 207, 168, 255) if k != "king_sterling_portrait" else (32, 20, 38, 255))
        src = portrait if k == "king_sterling_portrait" else faces[k]
        tile = Image.alpha_composite(tile, src.resize((320, 320), Image.Resampling.LANCZOS))
        grid.paste(tile.convert("RGB"), (c * 320, r * 320))
    qa_path = os.path.join(QC_DIR, "textures-qa-sheet.png")
    grid.save(qa_path)
    print(f"[DONE] Generated {len(faces)} faces + King Sterling portrait + QA sheet -> {qa_path}")


if __name__ == "__main__":
    main()
