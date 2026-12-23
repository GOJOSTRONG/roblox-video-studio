#!/usr/bin/env python3
"""
Reusable Modular Anime-Roblox Eye & Mouth Expression Sprite Library (v1)
========================================================================
Generates 26 high-contrast, 4x-supersampled (2048 -> 512px) transparent RGBA
facial reaction sprites into BOTH:
  - assets/textures/faces/library/          (global reusable library for all future episodes!)
  - projects/carry-my-bags-ep2-mount-hua/assets/textures/faces/

Supports full expressive acting: natural blinking, talking/shouting mouths,
mocking laughter, smug sneers, cold glares, impact winces, battle roars,
wide-eyed disbelief, horrified recoil, and blazing golden Qi flares!
"""
import os
import shutil
from PIL import Image, ImageDraw, ImageFilter

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
LIB_DIR = os.path.join(REPO_ROOT, "assets", "textures", "faces", "library")
EP2_DIR = os.path.join(REPO_ROOT, "projects", "carry-my-bags-ep2-mount-hua", "assets", "textures", "faces")
os.makedirs(LIB_DIR, exist_ok=True)
os.makedirs(EP2_DIR, exist_ok=True)

W = 2048
INK = (16, 16, 22, 255)
WHITE = (252, 253, 255, 255)
LID_SHADE = (212, 220, 232, 255)
MOUTH_DARK = (74, 24, 30, 255)
TONGUE = (168, 48, 58, 255)
SILVER = (224, 230, 240, 255)
SILVER_EDGE = (172, 182, 198, 255)


def new_hi():
    return Image.new("RGBA", (W, W), (0, 0, 0, 0))


def draw_nose(d, col=(184, 166, 158, 210), y0=1095, y1=1205):
    d.polygon([(1024, y0), (1054, y1), (994, y1)], fill=col)


def draw_eyes(d, im, style, iris_rgb, glow_rgb=None, pupil_scale=1.0, look_x=0):
    if glow_rgb:
        gl = new_hi()
        gd = ImageDraw.Draw(gl, "RGBA")
        for cx in (655, 1393):
            gd.ellipse((cx - 310, 770, cx + 310, 1280), fill=(*glow_rgb, 145))
        gl = gl.filter(ImageFilter.GaussianBlur(radius=64))
        im.alpha_composite(gl)
        d = ImageDraw.Draw(im, "RGBA")

    if style == "blink":
        for cx in (655, 1393):
            d.arc((cx - 210, 945, cx + 210, 1110), start=12, end=168, fill=INK, width=48)
            d.line([(cx - 205, 1030), (cx - 245, 1005)], fill=INK, width=28)
            d.line([(cx + 205, 1030), (cx + 245, 1005)], fill=INK, width=28)
        return d

    if style == "happy_squint":
        for cx in (655, 1393):
            d.arc((cx - 210, 910, cx + 210, 1120), start=192, end=348, fill=INK, width=48)
        return d

    if style == "strain":
        # Intense "> <" clamped effort / impact wince
        d.line([(470, 905), (845, 1005), (470, 1105)], fill=INK, width=50, joint="curve")
        d.line([(1578, 905), (1203, 1005), (1578, 1105)], fill=INK, width=50, joint="curve")
        for cx in (655, 1393):
            d.line([(cx - 120, 1150), (cx + 120, 1140)], fill=(140, 106, 98, 185), width=18)
        return d

    for side, cx in ((-1, 655), (1, 1393)):
        ew = 222
        eh = 212 if style in ("shock", "horrified") else (138 if style in ("sneer", "narrow") else 174)
        cy = 1005
        d.rounded_rectangle((cx - ew, cy - eh, cx + ew, cy + eh), radius=46, fill=WHITE,
                            outline=INK if style in ("shock", "horrified") else None, width=20)
        d.rectangle((cx - ew + 6, cy - eh + 6, cx + ew - 6, cy - eh + 52), fill=LID_SHADE)

        ir = int((76 if style == "horrified" else (90 if style == "shock" else 130)) * pupil_scale)
        dx = look_x
        d.ellipse((cx - ir + dx, cy - ir + 10, cx + ir + dx, cy + ir + 10), fill=(*iris_rgb, 255), outline=INK, width=22)

        if glow_rgb and iris_rgb[0] > 220 and iris_rgb[1] > 160:
            # Blazing multi-ring golden Qi iris matching Ep 1 gary_eyes_gold!
            d.ellipse((cx - int(ir * 0.76) + dx, cy - int(ir * 0.76) + 10, cx + int(ir * 0.76) + dx, cy + int(ir * 0.76) + 10),
                      fill=(255, 228, 68, 255))
            d.ellipse((cx - 46 + dx, cy - 36, cx + 46 + dx, cy + 56), fill=(255, 255, 248, 255), outline=(240, 152, 16, 255), width=12)
        else:
            pr = max(28, int(ir * 0.44))
            d.ellipse((cx - pr + dx, cy - pr + 10, cx + pr + dx, cy + pr + 10), fill=INK)

        # Specular highlights
        d.ellipse((cx - int(ir * 0.65) + dx, cy - int(ir * 0.58), cx - int(ir * 0.24) + dx, cy - int(ir * 0.16)), fill=WHITE)
        d.ellipse((cx + int(ir * 0.25) + dx, cy + int(ir * 0.22), cx + int(ir * 0.48) + dx, cy + int(ir * 0.45)), fill=WHITE)

        # Upper lid geometry
        if style in ("fierce", "cold"):
            y_out = cy - eh - 12
            y_in = cy - eh + (62 if style == "fierce" else 36)
            p1 = (cx - ew - 24, y_out if side < 0 else y_in)
            p2 = (cx + ew + 24, y_in if side < 0 else y_out)
            d.polygon([(p1[0], p1[1] - 110), (p2[0], p2[1] - 110), p2, p1], fill=(0, 0, 0, 0))
            d.line([p1, p2], fill=INK, width=48)
        elif style in ("shock", "horrified"):
            d.line([(cx - ew - 16, cy - eh + 18), (cx, cy - eh - 26), (cx + ew + 16, cy - eh + 18)], fill=INK, width=42)
            d.line([(cx - 140, cy + eh + 42), (cx + 140, cy + eh + 42)], fill=(142, 112, 110, 200), width=16)
        else:
            d.line([(cx - ew - 22, cy - eh + 14), (cx + ew + 22, cy - eh + 14)], fill=INK, width=46)
        d.line([(cx - ew + 22, cy + eh + 6), (cx + ew - 22, cy + eh + 6)], fill=INK, width=22)
    return d


def draw_brows(d, style, col=INK, outline=None):
    def poly(pts):
        d.polygon(pts, fill=col, outline=outline, width=10 if outline else 0)

    if style == "fierce":
        poly([(390, 650), (885, 780), (865, 865), (375, 735)])
        poly([(1658, 650), (1163, 780), (1183, 865), (1673, 735)])
        d.line([(972, 775), (972, 885)], fill=INK, width=18)
        d.line([(1076, 775), (1076, 885)], fill=INK, width=18)
    elif style == "cold":
        poly([(395, 685), (875, 755), (860, 830), (380, 760)])
        poly([(1653, 685), (1173, 755), (1188, 830), (1668, 760)])
    elif style == "smug":
        poly([(390, 740), (885, 795), (865, 875), (380, 815)])
        poly([(1165, 775), (1410, 660), (1655, 730), (1630, 815), (1410, 755), (1185, 855)])
    elif style in ("shock", "horrified"):
        poly([(385, 650), (650, 505), (875, 595), (850, 685), (650, 602), (415, 735)])
        poly([(1663, 650), (1398, 505), (1173, 595), (1198, 685), (1398, 602), (1633, 735)])
    elif style == "calm":
        poly([(405, 725), (870, 710), (865, 782), (400, 795)])
        poly([(1643, 725), (1178, 710), (1183, 782), (1648, 795)])
    elif style == "happy":
        poly([(405, 695), (650, 635), (865, 695), (850, 765), (650, 710), (420, 765)])
        poly([(1643, 695), (1398, 635), (1183, 695), (1198, 765), (1398, 710), (1628, 765)])


def draw_mouth(d, style, y_off=0):
    my = 1480 + y_off
    if style == "stoic":
        d.line([(885, my), (1163, my)], fill=INK, width=32)
    elif style == "smirk":
        d.line([(865, my + 24), (1055, my + 12), (1215, my - 58)], fill=INK, width=32)
    elif style == "grit":
        d.rounded_rectangle((775, my - 72, 1273, my + 78), radius=44, fill=WHITE, outline=INK, width=28)
        d.line([(795, my + 3), (1253, my + 3)], fill=INK, width=18)
        for gx in (895, 980, 1068, 1153):
            d.line([(gx, my - 64), (gx, my + 70)], fill=INK, width=16)
    elif style == "shout":
        # Fierce wide-open combat battle shout / war roar!
        d.rounded_rectangle((755, my - 115, 1293, my + 170), radius=72, fill=MOUTH_DARK, outline=INK, width=30)
        d.rounded_rectangle((795, my - 98, 1253, my - 32), radius=18, fill=WHITE)
        d.rounded_rectangle((825, my + 108, 1223, my + 152), radius=14, fill=WHITE)
        d.ellipse((865, my + 16, 1183, my + 120), fill=TONGUE)
    elif style == "laugh":
        # Wide open arrogant mocking laugh (D-shaped grin!)
        d.chord((760, my - 190, 1288, my + 175), start=0, end=180, fill=MOUTH_DARK, outline=INK, width=30)
        d.line([(760, my - 8), (1288, my - 8)], fill=INK, width=30)
        d.rectangle((792, my - 4, 1256, my + 48), fill=WHITE)
        d.ellipse((875, my + 68, 1173, my + 162), fill=TONGUE)
    elif style == "gasp":
        d.ellipse((880, my - 92, 1168, my + 132), fill=MOUTH_DARK, outline=INK, width=30)
        d.ellipse((922, my + 42, 1126, my + 120), fill=TONGUE)
    elif style == "horrified":
        d.rounded_rectangle((825, my - 98, 1223, my + 168), radius=96, fill=MOUTH_DARK, outline=INK, width=30)
        d.rounded_rectangle((868, my - 76, 1180, my - 22), radius=18, fill=WHITE)
        d.ellipse((902, my + 68, 1146, my + 154), fill=TONGUE)
    elif style == "fang_sneer":
        d.polygon([(760, my - 20), (1050, my - 50), (1320, my - 135), (1270, my + 35), (960, my + 75), (780, my + 45)],
                  fill=WHITE, outline=INK, width=26)
        d.line([(810, my + 10), (1275, my - 65)], fill=INK, width=16)
        for gx in (910, 1020, 1135):
            d.line([(gx, my - 40), (gx + 10, my + 50)], fill=INK, width=14)
    elif style == "warm_smile":
        d.arc((835, my - 90, 1213, my + 70), start=15, end=165, fill=INK, width=32)


def draw_beard(d, style="elder_silver"):
    if style == "elder_silver":
        d.polygon([(745, 1390), (1024, 1300), (1303, 1390), (1235, 1490), (1024, 1410), (813, 1490)],
                  fill=SILVER, outline=SILVER_EDGE, width=10)
        d.polygon([(895, 1690), (1153, 1690), (1065, 1955), (1024, 2005), (983, 1955)],
                  fill=SILVER, outline=SILVER_EDGE, width=10)
    elif style == "goatee_dark":
        d.polygon([(940, 1685), (1108, 1685), (1024, 1855)], fill=(28, 22, 26, 255))
    elif style == "guard_stubble":
        d.polygon([(880, 1695), (1168, 1695), (1120, 1795), (928, 1795)], fill=(48, 42, 46, 220))


def draw_scar(d):
    d.line([(470, 620), (610, 1290)], fill=(142, 54, 58, 195), width=26)
    d.line([(482, 620), (622, 1290)], fill=(210, 118, 118, 120), width=10)


def make_face(name, eye_style, iris_rgb, brow_style, mouth_style, glow_rgb=None,
              brow_col=INK, brow_edge=None, beard=None, scar=False, look_x=0, y_mouth=0):
    im = new_hi()
    d = ImageDraw.Draw(im, "RGBA")
    if scar:
        draw_scar(d)
    d = draw_eyes(d, im, eye_style, iris_rgb, glow_rgb=glow_rgb, look_x=look_x)
    draw_brows(d, brow_style, col=brow_col, outline=brow_edge)
    draw_nose(d)
    if beard == "elder_silver":
        # Draw mouth cleanly between mustache & goatee!
        draw_mouth(d, mouth_style, y_off=55 + y_mouth)
        draw_beard(d, beard)
    else:
        draw_mouth(d, mouth_style, y_off=y_mouth)
        if beard:
            draw_beard(d, beard)

    out512 = im.resize((512, 512), Image.Resampling.LANCZOS)
    for dst in (LIB_DIR, EP2_DIR):
        out512.save(os.path.join(dst, f"{name}.png"), "PNG")
    return out512


def main():
    GOLD = (255, 184, 18)
    GOLD_GLOW = (255, 204, 48)
    SLATE = (74, 98, 128)
    AMBER = (132, 86, 44)
    CRIMSON = (224, 34, 42)
    CRIM_GLOW = (240, 42, 42)

    specs = [
        # --- GARY HERO SUITE (9 reusable reactions!) ---
        ("gary_blink",            "blink",        SLATE,   "calm",     "stoic"),
        ("gary_cold_glare",       "cold",         SLATE,   "cold",     "stoic"),
        ("gary_disbelief",        "shock",        SLATE,   "shock",    "gasp"),
        ("gary_wince_strain",     "strain",       SLATE,   "fierce",   "grit"),
        ("gary_calm_smirk",       "cold",         SLATE,   "smug",     "smirk"),
        ("gary_gold_smirk",       "cold",         GOLD,    "smug",     "smirk",     GOLD_GLOW),
        ("gary_gold_grit",        "fierce",       GOLD,    "fierce",   "grit",      GOLD_GLOW),
        ("gary_gold_battle_shout","fierce",       GOLD,    "fierce",   "shout",     GOLD_GLOW),
        ("gary_gold_blink",       "blink",        GOLD,    "cold",     "stoic",     GOLD_GLOW),

        # --- MASTER TOM SUITE (5 reusable reactions!) ---
        ("tom_narrow_eyes",       "narrow",       AMBER,   "cold",     "stoic",     None, SILVER, SILVER_EDGE, "elder_silver"),
        ("tom_laugh_hearty",      "happy_squint", AMBER,   "happy",    "laugh",     None, SILVER, SILVER_EDGE, "elder_silver"),
        ("tom_proud_smile",       "cold",         AMBER,   "happy",    "warm_smile",None, SILVER, SILVER_EDGE, "elder_silver"),
        ("tom_battle_shout",      "fierce",       AMBER,   "fierce",   "shout",     None, SILVER, SILVER_EDGE, "elder_silver"),
        ("tom_blink",             "blink",        AMBER,   "calm",     "stoic",     None, SILVER, SILVER_EDGE, "elder_silver"),

        # --- MOUNT HUA ELDERS SUITE (4 reusable reactions!) ---
        ("elder_sneer",           "sneer",        AMBER,   "smug",     "smirk",     None, SILVER, SILVER_EDGE, "elder_silver", False, 24),
        ("elder_laugh_mock",      "happy_squint", AMBER,   "smug",     "laugh",     None, SILVER, SILVER_EDGE, "elder_silver"),
        ("elder_shock",           "shock",        AMBER,   "shock",    "gasp",      None, SILVER, SILVER_EDGE, "elder_silver"),
        ("elder_terrified",       "horrified",    AMBER,   "horrified","horrified", None, SILVER, SILVER_EDGE, "elder_silver"),

        # --- ARMORED GUARDS & DISCIPLES SUITE (4 reusable reactions!) ---
        ("guard_scowl",           "fierce",       (66,76,94), "fierce","stoic",     None, INK, None, "guard_stubble"),
        ("guard_laugh_mock",      "happy_squint", (66,76,94), "smug",  "laugh",     None, INK, None, "guard_stubble"),
        ("guard_shock",           "shock",        (66,76,94), "shock", "gasp",      None, INK, None, "guard_stubble"),
        ("disciple_roar",         "fierce",       SLATE,      "fierce","shout"),

        # --- BLADE SECT GENERAL & ARMORED SOLDIERS SUITE (4 reusable reactions!) ---
        ("general_arrogant",      "fierce",       CRIMSON, "fierce",   "fang_sneer",CRIM_GLOW, INK, None, "goatee_dark", True),
        ("general_roar_battle",   "fierce",       CRIMSON, "fierce",   "shout",     CRIM_GLOW, INK, None, "goatee_dark", True),
        ("general_horrified_r15", "horrified",    CRIMSON, "horrified","horrified", None,      INK, None, "goatee_dark", True),
        ("soldier_shock_recoil",  "horrified",    CRIMSON, "shock",    "horrified", None,      INK, None, "guard_stubble"),
    ]

    imgs = []
    for sp in specs:
        im = make_face(*sp)
        imgs.append((sp[0], im))
    print(f"[EXPRESSION KIT OK] Generated {len(imgs)} reusable 512px sprites -> {LIB_DIR} & {EP2_DIR}")

    # Build a crisp contact sheet on warm skin tone for visual inspection!
    cols = 7
    rows = (len(imgs) + cols - 1) // cols
    cell = 200
    sheet = Image.new("RGB", (cols * cell, rows * cell), (238, 202, 176))
    sd = ImageDraw.Draw(sheet)
    for i, (name, im) in enumerate(imgs):
        cx, cy = (i % cols) * cell, (i // cols) * cell
        thumb = im.resize((cell - 16, cell - 28), Image.Resampling.LANCZOS)
        sheet.paste(thumb, (cx + 8, cy + 4), thumb)
        sd.rectangle((cx, cy + cell - 24, cx + cell, cy + cell), fill=(18, 22, 32))
        sd.text((cx + 6, cy + cell - 18), name[:22], fill=(255, 228, 120))
    qc_out = "/data/data/com.termux/files/home/.gemini/antigravity-cli/brain/47a9d93f-8e7f-4d59-b9cc-8797da35e00d/scratch/reusable_expression_kit_qc.jpg"
    os.makedirs(os.path.dirname(qc_out), exist_ok=True)
    sheet.save(qc_out, quality=92)
    print(f"[QC SHEET] {qc_out}")


if __name__ == "__main__":
    main()
