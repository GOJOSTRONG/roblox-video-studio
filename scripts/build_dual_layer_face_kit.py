#!/usr/bin/env python3
"""
Reusable Dual-Layer Split Eyes + Mouth + FX Face Sprite Kit (v1 — Zero Z-Fighting!)
==================================================================================
Generates 4x-supersampled (2048 -> 512px) transparent RGBA modular layers for
Blender 5.3 Cycles shader-node compositing (single Head mesh, ZERO floating quads,
independent blinking, glances, and syllable-synced lip-sync!):
  - Layer 1 (eyes_*.png):  Bold-ink minimalist eyes + brows (CahBoo-inspired clarity!)
  - Layer 2 (mouth_*.png): 11 independent mouth shapes for live lip-sync + comedy/action contrast
  - Layer 3 (fx_*.png):    Optional bruise/dust, sweat drop, golden Qi cheek glow, terror shadow

Outputs to BOTH:
  - assets/textures/faces/dual/  (global reusable library for Part 3+!)
  - projects/carry-my-bags-ep3-red-gate/assets/textures/faces/dual/
And saves a crisp visual QC contact sheet for immediate read_file inspection.
"""
import os
import shutil
from PIL import Image, ImageDraw, ImageFilter

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
LIB_DIR = os.path.join(REPO_ROOT, "assets", "textures", "faces", "dual")
EP3_DIR = os.path.join(REPO_ROOT, "projects", "carry-my-bags-ep3-red-gate", "assets", "textures", "faces", "dual")
os.makedirs(LIB_DIR, exist_ok=True)
os.makedirs(EP3_DIR, exist_ok=True)

W = 2048
OUT = 512
INK = (16, 16, 22, 255)
WHITE = (252, 253, 255, 255)
LID_SHADE = (206, 214, 228, 255)
MOUTH_DARK = (64, 20, 26, 255)
TONGUE = (224, 96, 114, 255)
BRUISE = (128, 72, 86, 168)
SWEAT = (142, 212, 255, 232)


def new_hi():
    return Image.new("RGBA", (W, W), (0, 0, 0, 0))


def save_layer(im, name):
    small = im.resize((OUT, OUT), Image.Resampling.LANCZOS)
    p1 = os.path.join(LIB_DIR, f"{name}.png")
    p2 = os.path.join(EP3_DIR, f"{name}.png")
    small.save(p1, "PNG")
    shutil.copy2(p1, p2)
    return small


def draw_eyes_layer(style, iris_rgb, glow_rgb=None, look_x=0, look_y=0, heavy_brows=False, goblin=False):
    im = new_hi()
    d = ImageDraw.Draw(im, "RGBA")

    if glow_rgb:
        alpha_glow = 70 if style in ("blink", "happy_squint") else 155
        gl = new_hi()
        gd = ImageDraw.Draw(gl, "RGBA")
        for cx in (655, 1393):
            gd.ellipse((cx - 300, 760, cx + 300, 1240), fill=(*glow_rgb, alpha_glow))
        gl = gl.filter(ImageFilter.GaussianBlur(radius=62))
        im.alpha_composite(gl)
        d = ImageDraw.Draw(im, "RGBA")

    if style == "blink":
        for cx in (655, 1393):
            d.arc((cx - 210, 940, cx + 210, 1100), start=12, end=168, fill=INK, width=52)
            d.line([(cx - 208, 1022), (cx - 252, 995)], fill=INK, width=30)
            d.line([(cx + 208, 1022), (cx + 252, 995)], fill=INK, width=30)
        draw_brows(d, "calm", heavy=heavy_brows, goblin=goblin)
        return im

    if style == "happy_squint":
        for cx in (655, 1393):
            d.arc((cx - 210, 895, cx + 210, 1110), start=192, end=348, fill=INK, width=52)
        draw_brows(d, "happy", heavy=heavy_brows, goblin=goblin)
        return im

    if style == "strain":
        d.line([(455, 885), (848, 995), (455, 1105)], fill=INK, width=56, joint="curve")
        d.line([(1593, 885), (1200, 995), (1593, 1105)], fill=INK, width=56, joint="curve")
        draw_brows(d, "fierce", heavy=heavy_brows, goblin=goblin)
        return im

    # Bold-ink readable minimalist anime eyes (crystal-clear at Shorts scale!)
    for side, cx in ((-1, 655), (1, 1393)):
        ew = 236 if goblin else 222
        if style in ("shock", "terror"):
            eh = 216
        elif style == "half_lid":
            eh = 118
        elif style == "narrow":
            eh = 136
        else:
            eh = 176
        cy = 1000
        d.rounded_rectangle(
            (cx - ew, cy - eh, cx + ew, cy + eh),
            radius=58 if not goblin else 40,
            fill=(28, 22, 16, 255) if goblin else WHITE,
            outline=INK,
            width=26 if goblin else 20,
        )
        if not goblin:
            d.rectangle((cx - ew + 10, cy - eh + 10, cx + ew - 10, cy - eh + 56), fill=LID_SHADE)

        ir = 82 if style == "terror" else (96 if style == "shock" else (142 if goblin else 132))
        dx, dy = look_x, look_y
        if glow_rgb and (goblin or (iris_rgb[0] > 215 and iris_rgb[1] > 165)):
            # Fiery blazing iris (Gary golden Qi OR Goblin King blazing yellow!)
            d.ellipse((cx - ir + dx, cy - ir + 8 + dy, cx + ir + dx, cy + ir + 8 + dy), fill=(*iris_rgb, 255), outline=INK, width=22)
            d.ellipse((cx - int(ir * 0.72) + dx, cy - int(ir * 0.72) + 8 + dy, cx + int(ir * 0.72) + dx, cy + int(ir * 0.72) + 8 + dy),
                      fill=(255, 236, 98, 255))
            if goblin:
                # Slit predator pupil!
                d.ellipse((cx - 28 + dx, cy - int(ir * 0.78) + 8 + dy, cx + 28 + dx, cy + int(ir * 0.78) + 8 + dy), fill=INK)
            else:
                d.ellipse((cx - 46 + dx, cy - 38 + dy, cx + 46 + dx, cy + 54 + dy), fill=(255, 255, 248, 255), outline=(235, 148, 20, 255), width=12)
        else:
            d.ellipse((cx - ir + dx, cy - ir + 8 + dy, cx + ir + dx, cy + ir + 8 + dy), fill=(*iris_rgb, 255), outline=INK, width=22)
            pr = max(32, int(ir * 0.48))
            d.ellipse((cx - pr + dx, cy - pr + 8 + dy, cx + pr + dx, cy + pr + 8 + dy), fill=INK)

        # Crisp anime specular highlights
        d.ellipse((cx - int(ir * 0.64) + dx, cy - int(ir * 0.56) + dy, cx - int(ir * 0.22) + dx, cy - int(ir * 0.14) + dy), fill=WHITE)
        d.ellipse((cx + int(ir * 0.24) + dx, cy + int(ir * 0.20) + dy, cx + int(ir * 0.48) + dx, cy + int(ir * 0.44) + dy), fill=WHITE)

        # Upper lid styling (flush with eye top — zero hairline white gap!)
        if style == "half_lid":
            d.rectangle((cx - ew - 16, cy - eh - 22, cx + ew + 16, cy - eh + 36), fill=INK)
        elif style in ("fierce", "narrow"):
            y_out = cy - eh - 14
            y_in = cy - eh + (68 if style == "fierce" else 34)
            p1 = (cx - ew - 24, y_out if side < 0 else y_in)
            p2 = (cx + ew + 24, y_in if side < 0 else y_out)
            d.line([p1, p2], fill=INK, width=56)
        else:
            d.line([(cx - ew - 20, cy - eh + 14), (cx + ew + 20, cy - eh + 14)], fill=INK, width=52)

        if style in ("shock", "terror"):
            d.line([(cx - 145, cy + eh + 42), (cx + 145, cy + eh + 42)], fill=(128, 98, 98, 210), width=18)

    brow_map = {
        "open": "calm",
        "half_lid": "smug",
        "narrow": "cold",
        "fierce": "fierce",
        "shock": "shock",
        "terror": "shock",
        "glance_l": "cold",
        "glance_r": "cold",
    }
    draw_brows(d, brow_map.get(style, "calm"), heavy=heavy_brows, goblin=goblin)

    # Subtle minimalist nose mark (anchors face proportions without clutter)
    if goblin:
        d.polygon([(945, 1140), (1024, 1275), (1103, 1140)], fill=(22, 46, 20, 220))
    else:
        d.polygon([(1024, 1125), (1052, 1220), (998, 1220)], fill=(166, 134, 120, 195))
    return im


def draw_brows(d, style, heavy=False, goblin=False):
    t = 22 if heavy else 0
    col = (18, 26, 16, 255) if goblin else INK
    if style == "fierce":
        d.polygon([(365, 620 - t), (885, 765), (860, 862 + t // 2), (348, 720)], fill=col)
        d.polygon([(1683, 620 - t), (1163, 765), (1188, 862 + t // 2), (1700, 720)], fill=col)
        d.line([(972, 768), (972, 878)], fill=col, width=20)
        d.line([(1076, 768), (1076, 878)], fill=col, width=20)
    elif style == "cold":
        d.polygon([(385, 668 - t // 2), (875, 742), (858, 826 + t // 2), (370, 754)], fill=col)
        d.polygon([(1663, 668 - t // 2), (1173, 742), (1190, 826 + t // 2), (1678, 754)], fill=col)
    elif style == "smug":
        d.polygon([(382, 735), (882, 788), (860, 868), (368, 814)], fill=col)
        d.polygon([(1168, 768), (1412, 650), (1662, 718), (1638, 804), (1412, 744), (1188, 848)], fill=col)
    elif style == "shock":
        d.polygon([(375, 642), (650, 492), (880, 588), (852, 680), (650, 594), (408, 732)], fill=col)
        d.polygon([(1673, 642), (1398, 492), (1168, 588), (1196, 680), (1398, 594), (1640, 732)], fill=col)
    elif style == "happy":
        d.polygon([(395, 690), (650, 622), (870, 688), (852, 762), (650, 702), (412, 762)], fill=col)
        d.polygon([(1653, 690), (1398, 622), (1178, 688), (1196, 762), (1398, 702), (1636, 762)], fill=col)
    else:
        d.polygon([(395, 708 - t // 2), (875, 698), (868, 778 + t // 2), (390, 788)], fill=col)
        d.polygon([(1653, 708 - t // 2), (1173, 698), (1180, 778 + t // 2), (1658, 788)], fill=col)


def draw_mouth_layer(style):
    im = new_hi()
    d = ImageDraw.Draw(im, "RGBA")
    my = 1495
    if style == "neutral":
        d.line([(890, my), (1158, my)], fill=INK, width=38)
    elif style == "smirk":
        d.line([(855, my + 24), (1058, my + 16), (1228, my - 58)], fill=INK, width=38)
    elif style == "frown_strain":
        d.arc((845, my - 10, 1203, my + 150), start=198, end=342, fill=INK, width=38)
    elif style == "o_small":
        d.ellipse((932, my - 58, 1116, my + 98), fill=MOUTH_DARK, outline=INK, width=30)
        d.ellipse((962, my + 22, 1086, my + 86), fill=TONGUE)
    elif style == "mid_open":
        d.chord((825, my - 140, 1223, my + 135), start=0, end=180, fill=MOUTH_DARK, outline=INK, width=30)
        d.line([(825, my - 4), (1223, my - 4)], fill=INK, width=30)
        d.rectangle((858, my, 1190, my + 40), fill=WHITE)
        d.ellipse((905, my + 56, 1143, my + 122), fill=TONGUE)
    elif style == "grin_open":
        # CahBoo-signature crisp D-grin!
        d.chord((758, my - 195, 1290, my + 175), start=0, end=180, fill=MOUTH_DARK, outline=INK, width=32)
        d.line([(758, my - 10), (1290, my - 10)], fill=INK, width=32)
        d.rectangle((792, my - 6, 1256, my + 48), fill=WHITE)
        d.ellipse((872, my + 68, 1176, my + 160), fill=TONGUE)
    elif style == "grit_teeth":
        d.rounded_rectangle((775, my - 72, 1273, my + 78), radius=46, fill=WHITE, outline=INK, width=30)
        d.line([(795, my + 3), (1253, my + 3)], fill=INK, width=18)
        for gx in (895, 980, 1068, 1153):
            d.line([(gx, my - 64), (gx, my + 70)], fill=INK, width=16)
    elif style == "wide_shout":
        d.rounded_rectangle((752, my - 120, 1296, my + 172), radius=76, fill=MOUTH_DARK, outline=INK, width=32)
        d.rounded_rectangle((792, my - 102, 1256, my - 34), radius=18, fill=WHITE)
        d.rounded_rectangle((828, my + 110, 1220, my + 154), radius=14, fill=WHITE)
        d.ellipse((868, my + 16, 1180, my + 120), fill=TONGUE)
    elif style == "gasp_terror":
        d.rounded_rectangle((828, my - 98, 1220, my + 168), radius=98, fill=MOUTH_DARK, outline=INK, width=32)
        d.rounded_rectangle((872, my - 76, 1176, my - 22), radius=18, fill=WHITE)
        d.ellipse((906, my + 68, 1142, my + 152), fill=TONGUE)
    elif style == "mock_laugh":
        d.polygon([(745, my - 12), (1024, my - 28), (1303, my - 12), (1245, my + 168), (803, my + 168)],
                  fill=MOUTH_DARK, outline=INK, width=32)
        d.rectangle((802, my + 2, 1246, my + 48), fill=WHITE)
        d.ellipse((878, my + 72, 1170, my + 156), fill=TONGUE)
    elif style == "fang_roar":
        # Colossal Goblin King tusked roar!
        d.rounded_rectangle((610, my - 148, 1438, my + 210), radius=68, fill=(48, 14, 18, 255), outline=INK, width=34)
        # Upper row teeth + twin lower giant ivory tusks!
        for tx in (720, 880, 1040, 1200):
            d.polygon([(tx, my - 134), (tx + 96, my - 134), (tx + 48, my - 46)], fill=WHITE, outline=INK, width=16)
        d.polygon([(665, my + 194), (795, my + 194), (725, my - 68)], fill=(252, 244, 220, 255), outline=INK, width=20)
        d.polygon([(1253, my + 194), (1383, my + 194), (1323, my - 68)], fill=(252, 244, 220, 255), outline=INK, width=20)
        d.ellipse((835, my + 42, 1213, my + 186), fill=(196, 52, 68, 255))
    elif style == "fang_snarl":
        d.rounded_rectangle((650, my - 72, 1398, my + 112), radius=42, fill=(44, 16, 18, 255), outline=INK, width=30)
        d.polygon([(685, my + 98), (795, my + 98), (732, my - 98)], fill=(252, 244, 220, 255), outline=INK, width=18)
        d.polygon([(1253, my + 98), (1363, my + 98), (1316, my - 98)], fill=(252, 244, 220, 255), outline=INK, width=18)
        for tx in (855, 995, 1135):
            d.rectangle((tx, my - 56, tx + 78, my + 6), fill=WHITE, outline=INK, width=14)
    return im


def draw_fx_layer(style):
    im = new_hi()
    d = ImageDraw.Draw(im, "RGBA")
    if style == "sweat":
        d.polygon([(1565, 595), (1648, 795), (1482, 795)], fill=SWEAT, outline=INK, width=18)
        d.chord((1482, 705, 1648, 875), start=0, end=180, fill=SWEAT, outline=INK, width=18)
        d.ellipse((1518, 760, 1558, 818), fill=WHITE)
    elif style == "bruise_dust":
        # Clean stylized scuffs & cheek band-aid — YPP advertiser-friendly (zero blood/gore!)
        for box in ((340, 1180, 560, 1295), (1440, 1245, 1640, 1365)):
            d.ellipse(box, fill=BRUISE)
        d.line([(420, 1230), (540, 1215)], fill=(96, 62, 66, 210), width=16)
        d.line([(1465, 1300), (1595, 1318)], fill=(96, 62, 66, 210), width=16)
        # Small cheek dust mark
        d.ellipse((1360, 1140, 1465, 1190), fill=(110, 96, 86, 150))
        d.filter if False else None
    elif style == "terror_shadow":
        # Vertical manga dread lines across upper forehead
        for lx in range(280, 1780, 82):
            ln = 280 + ((lx * 13) % 210)
            d.rectangle((lx, 0, lx + 24, ln), fill=(26, 28, 48, 125))
    elif style == "qi_gold_flare":
        gl = new_hi()
        gd = ImageDraw.Draw(gl, "RGBA")
        for cx in (655, 1393):
            gd.ellipse((cx - 330, 810, cx + 330, 1210), fill=(255, 212, 62, 135))
        gl = gl.filter(ImageFilter.GaussianBlur(radius=68))
        im.alpha_composite(gl)
    return im


def build_all():
    thumbs = []
    # Eye palettes for the Part 3 cast
    palettes = [
        ("gary",      (74, 142, 224),  None,            False, False),
        ("gary_gold", (255, 198, 48),  (255, 218, 68),  False, False),
        ("briggs",    (194, 138, 46),  None,            True,  False),
        ("tank",      (108, 128, 152), None,            True,  False),
        ("archer",    (62, 168, 108),  None,            False, False),
        ("rogue",     (138, 92, 196),  None,            False, False),
        ("goblin",    (255, 184, 34),  (255, 152, 24),  True,  True),
    ]
    styles_human = ["open", "half_lid", "narrow", "fierce", "shock", "terror", "blink", "happy_squint", "strain", "glance_l", "glance_r"]
    styles_goblin = ["fierce", "shock", "blink", "strain"]

    eye_count = 0
    for who, iris, glow, heavy, goblin in palettes:
        st_list = styles_goblin if goblin else styles_human
        for st in st_list:
            lx = -46 if st == "glance_l" else (46 if st == "glance_r" else 0)
            im = draw_eyes_layer(st, iris, glow, look_x=lx, heavy_brows=heavy, goblin=goblin)
            name = f"eyes_{who}_{st}"
            sm = save_layer(im, name)
            eye_count += 1
            if (who in ("gary", "gary_gold", "briggs", "goblin") and st in ("open", "half_lid", "fierce", "shock", "blink", "strain")):
                thumbs.append((name, sm, (196, 166, 144) if not goblin else (68, 104, 52)))

    mouth_styles = [
        "neutral", "smirk", "frown_strain", "o_small", "mid_open",
        "grin_open", "grit_teeth", "wide_shout", "gasp_terror",
        "mock_laugh", "fang_roar", "fang_snarl",
    ]
    for ms in mouth_styles:
        sm = save_layer(draw_mouth_layer(ms), f"mouth_{ms}")
        thumbs.append((f"mouth_{ms}", sm, (214, 184, 162)))

    fx_styles = ["none", "sweat", "bruise_dust", "terror_shadow", "qi_gold_flare"]
    for fs in fx_styles:
        save_layer(draw_fx_layer(fs), f"fx_{fs}")

    # Visual QC sheet (6 columns) for direct read_file inspection!
    tw = 240
    cols = 6
    rows = (len(thumbs) + cols - 1) // cols
    sheet = Image.new("RGB", (tw * cols, tw * rows), (24, 28, 38))
    sd = ImageDraw.Draw(sheet)
    for i, (label, layer, bg) in enumerate(thumbs):
        tile = Image.new("RGBA", (tw, tw), (*bg, 255))
        tile.alpha_composite(layer.resize((tw, tw), Image.Resampling.LANCZOS))
        x0, y0 = (i % cols) * tw, (i // cols) * tw
        sheet.paste(tile.convert("RGB"), (x0, y0))
        sd.rectangle((x0, y0, x0 + tw, y0 + 22), fill=(12, 14, 22))
        sd.text((x0 + 6, y0 + 5), label, fill=(255, 224, 96))

    qc_path = os.path.join(REPO_ROOT, "projects", "carry-my-bags-ep3-red-gate", "qc", "dual_face_kit_qc.jpg")
    os.makedirs(os.path.dirname(qc_path), exist_ok=True)
    sheet.save(qc_path, quality=92)
    print(f"[DUAL FACE KIT] Saved {eye_count} eye layers + {len(mouth_styles)} mouth layers + {len(fx_styles)} fx layers -> {LIB_DIR}")
    print(f"[QC SHEET] {qc_path} ({sheet.width}x{sheet.height})")


if __name__ == "__main__":
    build_all()
