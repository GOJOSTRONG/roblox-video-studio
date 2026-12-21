#!/usr/bin/env python3
"""
Custom Respectful Character Faces Builder for 'blind-prince-part2'.
Pure Pillow (zero numpy) — generates:
  - Option A Blind & Mute Prince Gary faces (unconscious, serene, radiant smile, focused, fearless smirk)
  - Cruel Stepmother Queen faces (fake crocodile tears, cruel smirk, sheer shock!)
  - Rugged Valley Outcast Mister Tom faces (warm weathered beard, gentle smile, proud mentor)
  - Rival Prince Briggs faces (greedy smug smirk, jaw-dropped shock!)
  - 3x4 Visual QA Contact Sheet (qc/textures-qa-sheet.png)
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
    - Soft serene pale misty sky-silver blind eyes (or peacefully closed when unconscious on the shore)
    - Mouth ALWAYS gently closed (mute portrayal — communicates via smile, focus, tactile palms & silent snaps!)
    """
    img = new_face()
    if mood != "unconscious":
        img = draw_soft_blush(img, 148, 298, 32, 14, (242, 162, 162, 76))
        img = draw_soft_blush(img, 364, 298, 32, 14, (242, 162, 162, 76))
    else:
        # Subtle wet river-shore cheek scuff
        img = draw_soft_blush(img, 154, 306, 28, 12, (162, 118, 102, 78))
    d = ImageDraw.Draw(img)

    brow_col = (145, 108, 66, 255)
    if mood in ("serene", "smile"):
        d.arc([124, 150, 224, 204], 200, 340, fill=brow_col, width=10)
        d.arc([288, 150, 388, 204], 200, 340, fill=brow_col, width=10)
    elif mood == "unconscious":
        d.arc([124, 164, 224, 214], 200, 340, fill=brow_col, width=9)
        d.arc([288, 164, 388, 214], 200, 340, fill=brow_col, width=9)
    elif mood == "focus":
        d.line([124, 164, 226, 186], fill=brow_col, width=12)
        d.line([388, 164, 286, 186], fill=brow_col, width=12)
    elif mood == "smirk":
        d.line([124, 168, 224, 184], fill=brow_col, width=11)
        d.arc([286, 144, 388, 198], 200, 336, fill=brow_col, width=11)

    if mood == "unconscious":
        # Gently closed resting eyelids
        for ex in (176, 336):
            d.arc([ex - 42, 220, ex + 42, 264], 15, 165, fill=(76, 62, 64, 255), width=10)
            d.line([ex - 38, 248, ex - 48, 254], fill=(76, 62, 64, 255), width=6)
            d.line([ex + 38, 248, ex + 48, 254], fill=(76, 62, 64, 255), width=6)
    else:
        for ex in (176, 336):
            ey = 236
            rx = 42
            ry = 36 if mood in ("focus", "smirk") else 39
            d.ellipse([ex - rx, ey - ry, ex + rx, ey + ry], fill=(246, 250, 255, 255), outline=(92, 98, 118, 255), width=5)
            ir = 29
            # Subtle brighter electric-silver glow when focusing summoner power!
            iris_col = (192, 224, 248, 255) if mood in ("focus", "smirk") else (184, 208, 228, 255)
            d.ellipse([ex - ir, ey - ir, ex + ir, ey + ir], fill=iris_col, outline=(122, 154, 184, 255), width=4)
            d.ellipse([ex - 17, ey - 17, ex + 17, ey + 17], fill=(224, 238, 252, 235))
            d.ellipse([ex - 10, ey - 10, ex + 10, ey + 10], fill=(166, 196, 222, 185))
            d.ellipse([ex - 14, ey - 18, ex - 2, ey - 6], fill=(255, 255, 255, 248))
            d.ellipse([ex + 6, ey + 6, ex + 14, ey + 14], fill=(255, 255, 255, 185))
            d.arc([ex - rx - 2, ey - ry - 2, ex + rx + 2, ey + ry], 195, 345, fill=(66, 62, 74, 255), width=9)

    d.arc([248, 282, 264, 294], 15, 165, fill=(185, 134, 102, 210), width=4)

    # MUTE PORTRAYAL: Always closed, expressive, zero speech open-mouth!
    m_col = (128, 78, 66, 255)
    if mood == "smile":
        d.arc([204, 306, 308, 368], 14, 166, fill=m_col, width=9)
    elif mood == "serene":
        d.arc([226, 326, 286, 356], 18, 162, fill=m_col, width=7)
    elif mood == "unconscious":
        d.line([232, 342, 280, 342], fill=m_col, width=6)
    elif mood == "focus":
        d.line([224, 342, 288, 342], fill=m_col, width=8)
    elif mood == "smirk":
        d.arc([218, 314, 308, 362], 355, 138, fill=m_col, width=9)

    return img


def make_stepmom_face(mood="fake_cry"):
    """Cruel Stepmother Queen: crocodile tears on Coronation Night, cruel smirk, sheer shock!"""
    img = new_face()
    img = draw_soft_blush(img, 146, 296, 30, 14, (226, 128, 148, 72))
    img = draw_soft_blush(img, 366, 296, 30, 14, (226, 128, 148, 72))
    d = ImageDraw.Draw(img)

    brow_col = (54, 24, 48, 255)
    if mood == "fake_cry":
        # Over-the-top theatrical upturned grief brows!
        d.line([120, 186, 224, 154], fill=brow_col, width=11)
        d.line([392, 186, 288, 154], fill=brow_col, width=11)
    elif mood == "shock":
        # High arched horrified brows!
        d.arc([118, 124, 226, 186], 200, 340, fill=brow_col, width=11)
        d.arc([286, 124, 394, 186], 200, 340, fill=brow_col, width=11)
    else:
        d.line([118, 158, 226, 186], fill=brow_col, width=11)
        d.line([394, 158, 286, 186], fill=brow_col, width=11)

    for idx, ex in enumerate((174, 338)):
        ey = 236
        d.ellipse([ex - 48, ey - 42, ex + 48, ey + 26], fill=(134, 72, 138, 95))
        ry = 40 if mood == "shock" else 30
        d.ellipse([ex - 42, ey - ry, ex + 42, ey + ry], fill=(252, 248, 255, 255), outline=(42, 20, 44, 255), width=5)
        ir = 18 if mood == "shock" else 23
        d.ellipse([ex - ir, ey - ir, ex + ir, ey + ir], fill=(92, 46, 142, 255))
        pr = 8 if mood == "shock" else 11
        d.ellipse([ex - pr, ey - pr, ex + pr, ey + pr], fill=(26, 12, 38, 255))
        d.ellipse([ex - 12, ey - 14, ex - 3, ey - 5], fill=(255, 255, 255, 245))
        d.arc([ex - 46, ey - ry - 4, ex + 46, ey + ry - 2], 190, 350, fill=(28, 12, 30, 255), width=11)
        wing_x = ex - 54 if idx == 0 else ex + 54
        d.line([ex + (-40 if idx == 0 else 40), ey - 8, wing_x, ey - 20], fill=(28, 12, 30, 255), width=9)

        if mood == "fake_cry":
            # Dramatic glistening crocodile teardrops!
            tx = ex - 18 if idx == 0 else ex + 18
            d.polygon([(tx, ey + 26), (tx - 11, ey + 56), (tx + 11, ey + 56)], fill=(142, 218, 255, 225))
            d.ellipse([tx - 11, ey + 46, tx + 11, ey + 68], fill=(142, 218, 255, 225), outline=(88, 168, 228, 230), width=3)
            d.ellipse([tx - 5, ey + 52, tx + 1, ey + 58], fill=(255, 255, 255, 240))

    lip_col = (148, 24, 62, 255)
    if mood == "fake_cry":
        # Theatrical downward pout
        d.arc([212, 328, 300, 382], 200, 340, fill=lip_col, width=11)
    elif mood == "shock":
        # Wide-open terrified gasp!
        d.ellipse([222, 318, 290, 384], fill=(56, 14, 28, 255), outline=lip_col, width=9)
    else:
        d.arc([206, 316, 316, 368], 350, 140, fill=lip_col, width=11)

    return img


def make_valley_tom_face(mood="warm"):
    """Rough-around-the-edges Valley Outcast Mister Tom: kind eyes, thick brows, rugged trimmed beard!"""
    img = new_face()
    img = draw_soft_blush(img, 142, 292, 34, 14, (222, 138, 118, 65))
    img = draw_soft_blush(img, 370, 292, 34, 14, (222, 138, 118, 65))
    d = ImageDraw.Draw(img)

    # Thick rugged salt-and-pepper brows
    brow_col = (94, 82, 74, 255)
    if mood == "gentle":
        d.arc([114, 146, 226, 202], 200, 340, fill=brow_col, width=16)
        d.arc([286, 146, 398, 202], 200, 340, fill=brow_col, width=16)
    elif mood == "proud":
        d.line([114, 162, 226, 174], fill=brow_col, width=16)
        d.line([398, 162, 286, 174], fill=brow_col, width=16)
    else:
        d.line([116, 168, 226, 178], fill=brow_col, width=16)
        d.line([396, 168, 286, 178], fill=brow_col, width=16)

    # Kind weathered warm hazel eyes
    for ex in (176, 336):
        ey = 234
        d.ellipse([ex - 38, ey - 32, ex + 38, ey + 32], fill=(248, 246, 240, 255), outline=(66, 54, 46, 255), width=5)
        d.ellipse([ex - 23, ey - 23, ex + 23, ey + 23], fill=(116, 82, 52, 255))
        d.ellipse([ex - 11, ey - 11, ex + 11, ey + 11], fill=(28, 22, 18, 255))
        d.ellipse([ex - 11, ey - 14, ex - 2, ey - 5], fill=(255, 255, 255, 245))
        d.arc([ex - 40, ey - 34, ex + 40, ey + 32], 195, 345, fill=(56, 44, 38, 255), width=9)

    # Natural sculpted rugged valley beard wrapping jaw & cheeks (warm salt-and-pepper texture!)
    beard_dark = (94, 78, 66, 255)
    beard_mid = (128, 114, 102, 245)
    beard_salt = (174, 168, 160, 210)
    # Full curved jawline & sideburn contour framing the lower face naturally
    d.polygon([
        (92, 254), (124, 258), (138, 318), (174, 344), (256, 354),
        (338, 344), (374, 318), (388, 258), (420, 254),
        (418, 354), (376, 434), (314, 474), (256, 486),
        (198, 474), (136, 434), (94, 354),
    ], fill=beard_dark)
    # Soft layered mid-tone beard depth & salt-and-pepper vertical strokes
    d.polygon([
        (114, 342), (176, 368), (256, 376), (336, 368), (398, 342),
        (368, 424), (308, 462), (256, 472), (204, 462), (144, 424),
    ], fill=beard_mid)
    for bx in range(148, 368, 26):
        d.line([bx, 384, bx + (4 if bx < 256 else -4), 446], fill=beard_salt, width=6)

    # Thick curved warm mustache connecting smoothly into the beard sides!
    d.polygon([
        (146, 346), (178, 308), (226, 298), (256, 312),
        (286, 298), (334, 308), (366, 346),
        (322, 336), (256, 326), (190, 336),
    ], fill=beard_dark)
    d.line([184, 318, 232, 310], fill=beard_salt, width=5)
    d.line([280, 310, 328, 318], fill=beard_salt, width=5)

    # Warm nose bridge
    d.arc([240, 272, 272, 294], 15, 165, fill=(176, 122, 90, 225), width=5)

    # Warm caring smile framed cleanly between mustache and beard!
    if mood in ("gentle", "proud"):
        d.chord([208, 322, 304, 372], 8, 172, fill=(252, 246, 240, 255), outline=(104, 58, 48, 255), width=5)
    else:
        d.arc([218, 330, 294, 364], 18, 162, fill=(104, 58, 48, 255), width=7)

    return img


def make_briggs_face(mood="smug"):
    """Rival Prince Briggs: arrogant greedy coronation smirk & total jaw-dropped shock!"""
    img = new_face()
    img = draw_soft_blush(img, 146, 296, 28, 12, (230, 138, 138, 56))
    img = draw_soft_blush(img, 366, 296, 28, 12, (230, 138, 138, 56))
    d = ImageDraw.Draw(img)

    brow_col = (36, 38, 54, 255)
    if mood == "smug":
        d.line([118, 160, 226, 188], fill=brow_col, width=13)
        d.line([394, 152, 286, 186], fill=brow_col, width=13)
    else:
        d.arc([118, 124, 226, 186], 200, 340, fill=brow_col, width=13)
        d.arc([286, 124, 394, 186], 200, 340, fill=brow_col, width=13)

    for ex in (176, 336):
        ey = 236
        ry = 42 if mood == "shock" else 30
        d.ellipse([ex - 40, ey - ry, ex + 40, ey + ry], fill=(250, 250, 255, 255), outline=(34, 36, 48, 255), width=5)
        ir = 16 if mood == "shock" else 23
        d.ellipse([ex - ir, ey - ir, ex + ir, ey + ir], fill=(168, 86, 36, 255))
        pr = 7 if mood == "shock" else 11
        d.ellipse([ex - pr, ey - pr, ex + pr, ey + pr], fill=(22, 18, 22, 255))
        d.ellipse([ex - 10, ey - 12, ex - 2, ey - 4], fill=(255, 255, 255, 245))
        d.arc([ex - 42, ey - ry - 3, ex + 42, ey + ry], 195, 345, fill=(28, 28, 38, 255), width=10)

    if mood == "smug":
        # Arrogant lopsided smirk showing white glint
        d.arc([204, 314, 318, 372], 348, 146, fill=(104, 52, 46, 255), width=11)
        d.line([236, 354, 294, 344], fill=(255, 252, 248, 240), width=6)
    else:
        # Jaw-dropped shock!
        d.ellipse([214, 314, 298, 396], fill=(56, 20, 26, 255), outline=(108, 52, 48, 255), width=8)
        d.rectangle([232, 322, 280, 336], fill=(252, 250, 248, 255))

    return img


def main():
    faces = {
        "gary_blind_unconscious": make_blind_gary_face("unconscious"),
        "gary_blind_serene": make_blind_gary_face("serene"),
        "gary_blind_smile": make_blind_gary_face("smile"),
        "gary_blind_focus": make_blind_gary_face("focus"),
        "gary_blind_smirk": make_blind_gary_face("smirk"),
        "stepmom_fake_cry": make_stepmom_face("fake_cry"),
        "stepmom_cruel_smirk": make_stepmom_face("cruel_smirk"),
        "stepmom_shock": make_stepmom_face("shock"),
        "tom_warm_beard": make_valley_tom_face("warm"),
        "tom_gentle_smile": make_valley_tom_face("gentle"),
        "tom_proud": make_valley_tom_face("proud"),
        "briggs_smug": make_briggs_face("smug"),
        "briggs_shock": make_briggs_face("shock"),
    }
    for name, im in faces.items():
        im.save(os.path.join(TEX_DIR, f"{name}.png"))

    # 3x4 QA Contact Sheet (12 key expressions over warm skin!)
    keys = [
        "gary_blind_unconscious", "gary_blind_serene", "gary_blind_smile", "gary_blind_smirk",
        "tom_warm_beard", "tom_gentle_smile", "tom_proud", "gary_blind_focus",
        "stepmom_fake_cry", "stepmom_shock", "briggs_smug", "briggs_shock",
    ]
    grid = Image.new("RGB", (1280, 960), (22, 26, 38))
    for i, k in enumerate(keys):
        r, c = divmod(i, 4)
        skin = (232, 186, 148, 255) if k.startswith("tom_") else (247, 207, 168, 255)
        tile = Image.new("RGBA", (320, 320), skin)
        tile = Image.alpha_composite(tile, faces[k].resize((320, 320), Image.Resampling.LANCZOS))
        grid.paste(tile.convert("RGB"), (c * 320, r * 320))
    qa_path = os.path.join(QC_DIR, "textures-qa-sheet.png")
    grid.save(qa_path)
    print(f"[DONE] Generated {len(faces)} Part 2 custom faces + QA sheet -> {qa_path}")


if __name__ == "__main__":
    main()
