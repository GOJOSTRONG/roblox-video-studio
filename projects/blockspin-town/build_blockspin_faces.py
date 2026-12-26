#!/usr/bin/env python3
"""
32-Expression Character Emotion Library & PurrfectPhone Texture Generator (v6)
Replaces ALL 2D floating emoticons with rich, varied, dynamic 3D facial expressions:
  - Gary (12): clumsy_sweat, shock_ko, sad_penny, determined_14, sweat_focus_16,
               close_heartbreak_18, nervous, annoyed_glare, struggle_grit,
               locked_in, fierce_focus, epic_grin
  - Briggs (7): smug_bully, laugh_mock, arrogant_bet, confident_pro,
                confused_uhoh, panic_sweat, jaw_drop_shock
  - Mayor Sterling (5): proud_flex, announcer_grin, skeptical, amazed_wow, jaw_drop
  - Commander Tom (4): stoic_pro, focused_play, intrigued_brow, impressed_salute
  - Sir Yellow Man (4): casual_grin, focused_play, hype_win, shocked
"""
import os
from PIL import Image, ImageDraw, ImageFilter, ImageFont

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
TEX_DIR = os.path.join(PROJ_DIR, "assets", "textures")
QC_DIR = os.path.join(PROJ_DIR, "qc")
os.makedirs(TEX_DIR, exist_ok=True)
os.makedirs(QC_DIR, exist_ok=True)

S = 512
INK = (18, 16, 24, 255)
WHITE = (252, 252, 255, 255)
DARK_MOUTH = (52, 22, 30, 255)
TONGUE = (224, 78, 92, 255)
SWEAT = (92, 206, 255, 255)
TEAR = (120, 218, 255, 235)
CYAN_GLOW = (0, 242, 255)
GOLD_GLOW = (255, 214, 64)


def load_font(size):
    for p in (
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
        "/system/fonts/Roboto-Bold.ttf",
        "/data/data/com.termux/files/usr/share/fonts/TTF/DejaVuSans-Bold.ttf",
    ):
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def new_face():
    return Image.new("RGBA", (S, S), (0, 0, 0, 0))


def add_blush(im, col=(242, 132, 138, 84), y=316):
    ov = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for cx in (122, 390):
        d.ellipse((cx - 44, y - 20, cx + 44, y + 20), fill=col)
    ov = ov.filter(ImageFilter.GaussianBlur(10))
    return Image.alpha_composite(im, ov)


def draw_sweat_drop(d, x, y, sc=1.0):
    r = int(20 * sc)
    d.polygon([(x, y - int(34 * sc)), (x + r, y + int(4 * sc)), (x - r, y + int(4 * sc))], fill=SWEAT, outline=INK)
    d.ellipse((x - r, y - int(8 * sc), x + r, y + int(28 * sc)), fill=SWEAT, outline=INK, width=5)
    d.ellipse((x - int(8 * sc), y - int(2 * sc), x - int(1 * sc), y + int(10 * sc)), fill=WHITE)


def draw_star(d, cx, cy, r_out, r_in, col=GOLD_GLOW):
    import math
    pts = []
    for i in range(8):
        ang = i * math.pi / 4.0
        r = r_out if i % 2 == 0 else r_in
        pts.append((cx + math.cos(ang) * r, cy + math.sin(ang) * r))
    d.polygon(pts, fill=(*col, 255), outline=INK)


def draw_eyes_round(d, iris_col=(48, 138, 232), pupil_r=14, eye_r=50, glow_col=None,
                    pinpoint=False, look_dx=0, look_dy=0, star=False, asymmetric=False):
    cy = 246
    for idx, cx in enumerate((172, 340)):
        er = eye_r + (6 if (asymmetric and idx == 1) else (-6 if (asymmetric and idx == 0) else 0))
        if glow_col:
            d.ellipse((cx - er - 14, cy - er - 14, cx + er + 14, cy + er + 14), fill=(*glow_col, 100))
        d.ellipse((cx - er, cy - er, cx + er, cy + er), fill=WHITE, outline=INK, width=8)
        px, py = cx + look_dx, cy + look_dy
        if pinpoint:
            d.ellipse((px - 10, py - 10, px + 10, py + 10), fill=INK)
            d.ellipse((px - 22, py - 22, px + 22, py + 22), outline=(42, 46, 62, 120), width=3)
        else:
            ir = int(er * 0.58)
            d.ellipse((px - ir, py - ir, px + ir, py + ir), fill=(*iris_col, 255), outline=INK, width=5)
            d.ellipse((px - pupil_r, py - pupil_r, px + pupil_r, py + pupil_r), fill=INK)
            d.ellipse((px - ir + 7, py - ir + 6, px - ir + 22, py - ir + 21), fill=WHITE)
            d.ellipse((px + 6, py + 7, px + 14, py + 15), fill=(255, 255, 255, 210))
            if star:
                draw_star(d, px, py, 20, 8, GOLD_GLOW)


def draw_eyes_sharp(d, iris_col=(0, 224, 255), glow_col=None, tilt=10, half_lid=True, look_dx=0):
    cy = 248
    for side, cx in ((-1, 174), (1, 338)):
        w, h = 58, 44
        if glow_col:
            d.rounded_rectangle((cx - w - 12, cy - h - 4, cx + w + 12, cy + h + 12), radius=24, fill=(*glow_col, 95))
        d.rounded_rectangle((cx - w, cy - h + 4, cx + w, cy + h), radius=18, fill=WHITE, outline=INK, width=8)
        ir = 27
        px = cx + look_dx
        d.ellipse((px - ir, cy - ir + 8, px + ir, cy + ir + 8), fill=(*iris_col, 255), outline=INK, width=5)
        d.ellipse((px - 12, cy - 12 + 8, px + 12, cy + 12 + 8), fill=INK)
        d.ellipse((px - 17, cy - 10, px - 4, cy + 3), fill=WHITE)
        if half_lid:
            y_in = cy - h + 16 + tilt
            y_out = cy - h + 8 - tilt // 2
            pl = (cx - w - 6, y_out if side < 0 else y_in)
            pr = (cx + w + 6, y_in if side < 0 else y_out)
            d.polygon([(pl[0], pl[1] - 28), (pr[0], pr[1] - 28), pr, pl], fill=(0, 0, 0, 0))
            d.line([pl, pr], fill=INK, width=12)


def draw_eyes_happy_arc(d, y=246, w=50, laugh=False, tears=False):
    for cx in (172, 340):
        d.arc((cx - w, y - 34, cx + w, y + 34), start=195, end=345, fill=INK, width=13)
        if laugh:
            d.line([(cx - w + 4, y + 2), (cx - w - 12, y + 14)], fill=INK, width=7)
            d.line([(cx + w - 4, y + 2), (cx + w + 12, y + 14)], fill=INK, width=7)
    if tears:
        d.ellipse((94, y + 4, 132, y + 32), fill=TEAR, outline=INK, width=4)
        d.ellipse((380, y + 4, 418, y + 32), fill=TEAR, outline=INK, width=4)


def draw_eyes_wince(d, y=248):
    d.line([(130, y - 28), (210, y), (130, y + 28)], fill=INK, width=13, joint="curve")
    d.line([(382, y - 28), (302, y), (382, y + 28)], fill=INK, width=13, joint="curve")


def draw_brows(d, style="normal"):
    if style == "worried":
        d.line([(114, 188), (224, 158)], fill=INK, width=11)
        d.line([(398, 188), (288, 158)], fill=INK, width=11)
    elif style == "shock":
        d.arc((112, 126, 224, 190), start=200, end=340, fill=INK, width=10)
        d.arc((288, 126, 400, 190), start=200, end=340, fill=INK, width=10)
    elif style == "fierce":
        d.line([(106, 160), (228, 198)], fill=INK, width=14)
        d.line([(406, 160), (284, 198)], fill=INK, width=14)
    elif style == "smug":
        d.line([(110, 174), (226, 194)], fill=INK, width=12)
        d.arc((284, 146, 406, 206), start=200, end=336, fill=INK, width=12)
    elif style == "skeptical":
        d.line([(112, 184), (224, 180)], fill=INK, width=12)
        d.arc((286, 132, 404, 196), start=200, end=340, fill=INK, width=12)
    elif style == "confused":
        d.line([(112, 190), (222, 166)], fill=INK, width=12)
        d.arc((286, 134, 404, 194), start=200, end=340, fill=INK, width=12)
    elif style == "stoic":
        d.line([(110, 180), (230, 186)], fill=INK, width=13)
        d.line([(402, 180), (282, 186)], fill=INK, width=13)
    elif style == "happy":
        d.arc((118, 150, 226, 202), start=200, end=340, fill=INK, width=10)
        d.arc((286, 150, 394, 202), start=200, end=340, fill=INK, width=10)


def draw_mouth(d, style="smile"):
    if style == "smile":
        d.arc((202, 314, 310, 384), start=16, end=164, fill=INK, width=10)
    elif style == "big_grin":
        d.chord((182, 314, 330, 416), start=0, end=180, fill=WHITE, outline=INK, width=8)
        d.line([(182, 365), (330, 365)], fill=INK, width=8)
    elif style == "laugh_open":
        d.chord((174, 310, 338, 428), start=0, end=180, fill=DARK_MOUTH, outline=INK, width=8)
        d.rectangle((194, 356, 318, 376), fill=WHITE, outline=INK, width=4)
        d.ellipse((212, 388, 300, 422), fill=TONGUE)
        d.line([(174, 368), (338, 368)], fill=INK, width=7)
    elif style == "smirk":
        d.arc((206, 328, 322, 386), start=8, end=132, fill=INK, width=11)
        d.line([(316, 344), (332, 330)], fill=INK, width=9)
    elif style == "wobbly_nervous":
        pts = [(202, 364), (220, 350), (238, 368), (256, 350), (274, 368), (292, 350), (310, 364)]
        d.line(pts, fill=INK, width=10, joint="curve")
    elif style == "sad_frown":
        d.arc((208, 352, 304, 412), start=198, end=342, fill=INK, width=10)
    elif style == "grit":
        d.rounded_rectangle((196, 342, 316, 392), radius=16, fill=WHITE, outline=INK, width=8)
        d.line([(202, 367), (310, 367)], fill=INK, width=6)
        for gx in (228, 256, 284):
            d.line([(gx, 346), (gx, 388)], fill=INK, width=5)
    elif style == "jaw_drop":
        d.rounded_rectangle((202, 326, 310, 438), radius=34, fill=DARK_MOUTH, outline=INK, width=9)
        d.rectangle((218, 332, 294, 352), fill=WHITE)
        d.ellipse((220, 394, 292, 430), fill=TONGUE)
    elif style == "shock_o":
        d.ellipse((222, 336, 290, 408), fill=DARK_MOUTH, outline=INK, width=8)
        d.ellipse((238, 376, 274, 400), fill=TONGUE)
    elif style == "stoic_line":
        d.line([(216, 364), (296, 360)], fill=INK, width=10)


def draw_mustache(d, col=(218, 212, 206, 255), y_off=0):
    d.polygon([(256, 328 + y_off), (192, 338 + y_off), (178, 356 + y_off), (222, 356 + y_off), (256, 344 + y_off)], fill=col, outline=INK)
    d.polygon([(256, 328 + y_off), (320, 338 + y_off), (334, 356 + y_off), (290, 356 + y_off), (256, 344 + y_off)], fill=col, outline=INK)


def build_all_faces():
    saved = []

    def save(name, im):
        p = os.path.join(TEX_DIR, f"{name}.png")
        im.save(p)
        saved.append((name, p))

    # ==================== GARY (12 rich expressions!) ====================
    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_wince(d); draw_brows(d, "worried"); draw_mouth(d, "wobbly_nervous"); draw_sweat_drop(d, 412, 198, 1.05)
    save("gary_clumsy_sweat", add_blush(im))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, eye_r=56, pinpoint=True); draw_brows(d, "shock"); draw_mouth(d, "shock_o")
    draw_sweat_drop(d, 412, 192, 1.12); draw_sweat_drop(d, 102, 210, 0.85)
    save("gary_shock_ko", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(62, 150, 238), eye_r=48, look_dy=10)
    d.ellipse((134, 286, 174, 314), fill=TEAR); d.ellipse((338, 286, 378, 314), fill=TEAR)
    draw_brows(d, "worried"); draw_mouth(d, "sad_frown")
    save("gary_sad_penny", add_blush(im))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(48, 158, 245), eye_r=48); draw_brows(d, "fierce"); draw_mouth(d, "smirk")
    save("gary_determined_14", add_blush(im, (242, 132, 138, 60)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(36, 192, 255), tilt=10, half_lid=True); draw_brows(d, "fierce")
    draw_mouth(d, "grit"); draw_sweat_drop(d, 410, 196, 1.0)
    save("gary_sweat_focus_16", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(62, 150, 238), eye_r=54, look_dy=4)
    d.ellipse((128, 286, 166, 324), fill=TEAR); d.ellipse((346, 286, 384, 324), fill=TEAR)
    draw_brows(d, "shock"); draw_mouth(d, "shock_o")
    save("gary_close_heartbreak_18", add_blush(im))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(62, 150, 238), eye_r=52, pinpoint=True, look_dx=10)
    draw_brows(d, "shock"); draw_mouth(d, "wobbly_nervous"); draw_sweat_drop(d, 412, 196, 1.1)
    save("gary_nervous", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(52, 164, 242), tilt=14, half_lid=True, look_dx=10)
    draw_brows(d, "fierce"); draw_mouth(d, "grit")
    save("gary_annoyed_glare", add_blush(im, (240, 108, 118, 92)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(58, 160, 238), tilt=12, half_lid=True)
    draw_brows(d, "worried"); draw_mouth(d, "grit")
    draw_sweat_drop(d, 414, 190, 1.15); draw_sweat_drop(d, 100, 206, 0.92)
    save("gary_struggle_grit", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(0, 235, 255), glow_col=CYAN_GLOW, tilt=8, half_lid=True)
    draw_brows(d, "stoic"); draw_mouth(d, "stoic_line")
    save("gary_locked_in", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(0, 245, 255), glow_col=CYAN_GLOW, tilt=14, half_lid=True)
    draw_brows(d, "fierce"); draw_mouth(d, "smirk")
    save("gary_fierce_focus", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(0, 206, 255), glow_col=GOLD_GLOW, eye_r=50, star=True)
    draw_brows(d, "happy"); draw_mouth(d, "big_grin")
    save("gary_epic_grin", add_blush(im, (248, 134, 146, 100)))

    # ==================== BRIGGS (7 rich expressions!) ====================
    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(182, 82, 248), tilt=8, half_lid=True); draw_brows(d, "smug"); draw_mouth(d, "smirk")
    save("briggs_smug_bully", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_happy_arc(d, laugh=True, tears=True); draw_brows(d, "smug"); draw_mouth(d, "laugh_open")
    save("briggs_laugh_mock", add_blush(im, (240, 124, 136, 78)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(196, 86, 255), eye_r=48, star=True); draw_brows(d, "smug"); draw_mouth(d, "big_grin")
    save("briggs_arrogant_bet", add_blush(im, (240, 130, 140, 62)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(196, 90, 255), tilt=12, half_lid=True); draw_brows(d, "fierce"); draw_mouth(d, "smirk")
    save("briggs_confident_pro", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(182, 82, 248), eye_r=50, asymmetric=True, look_dx=-8)
    draw_brows(d, "confused"); draw_mouth(d, "wobbly_nervous"); draw_sweat_drop(d, 412, 198, 0.95)
    save("briggs_confused_uhoh", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(182, 82, 248), eye_r=55, pinpoint=True)
    draw_brows(d, "shock"); draw_mouth(d, "grit")
    draw_sweat_drop(d, 412, 190, 1.18); draw_sweat_drop(d, 102, 210, 0.92)
    save("briggs_panic_sweat", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, eye_r=60, pinpoint=True); draw_brows(d, "shock"); draw_mouth(d, "jaw_drop")
    draw_sweat_drop(d, 416, 184, 1.22); draw_sweat_drop(d, 98, 200, 0.95)
    save("briggs_jaw_drop_shock", im)

    # ==================== MAYOR STERLING (5 rich expressions!) ====================
    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(72, 118, 178), eye_r=46, star=True)
    draw_brows(d, "happy"); draw_mustache(d); draw_mouth(d, "big_grin")
    save("sterling_proud_flex", add_blush(im, (240, 140, 140, 62)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_happy_arc(d, laugh=True); draw_brows(d, "happy"); draw_mustache(d); draw_mouth(d, "laugh_open")
    save("sterling_announcer_grin", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(72, 118, 178), eye_r=44, look_dx=-8)
    draw_brows(d, "skeptical"); draw_mustache(d); draw_mouth(d, "smirk")
    save("sterling_skeptical", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(72, 140, 224), eye_r=54, star=True)
    draw_brows(d, "shock"); draw_mouth(d, "shock_o"); draw_mustache(d, y_off=-8)
    save("sterling_amazed_wow", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, eye_r=58, pinpoint=True)
    draw_brows(d, "shock"); draw_mouth(d, "jaw_drop"); draw_mustache(d, y_off=-12)
    draw_sweat_drop(d, 414, 192, 1.05)
    save("sterling_jaw_drop", im)

    # ==================== COMMANDER TOM (4 rich expressions!) ====================
    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(255, 198, 66), glow_col=GOLD_GLOW, tilt=4, half_lid=True)
    draw_brows(d, "stoic"); draw_mouth(d, "stoic_line")
    save("tom_stoic_pro", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(255, 214, 72), glow_col=GOLD_GLOW, tilt=12, half_lid=True)
    draw_brows(d, "fierce"); draw_mouth(d, "smirk")
    save("tom_focused_play", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(255, 206, 72), eye_r=48, look_dx=-6)
    draw_brows(d, "skeptical"); draw_mouth(d, "smile")
    save("tom_intrigued_brow", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(255, 220, 92), glow_col=GOLD_GLOW, tilt=2, half_lid=True)
    draw_brows(d, "happy"); draw_mouth(d, "big_grin")
    save("tom_impressed_salute", add_blush(im, (240, 146, 146, 56)))

    # ==================== SIR YELLOW MAN (4 rich expressions!) ====================
    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(62, 168, 96), eye_r=46); draw_brows(d, "happy"); draw_mouth(d, "big_grin")
    save("yellow_casual_grin", add_blush(im))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(62, 188, 108), tilt=8, half_lid=True); draw_brows(d, "fierce"); draw_mouth(d, "smirk")
    save("yellow_focused_play", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_happy_arc(d, laugh=True); draw_brows(d, "happy"); draw_mouth(d, "laugh_open")
    save("yellow_hype_win", add_blush(im, (248, 134, 144, 96)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, eye_r=54, pinpoint=True); draw_brows(d, "shock"); draw_mouth(d, "shock_o")
    save("yellow_shocked", im)

    return saved


def build_purrfectphone_textures():
    editions = {
        "gary":   ("#3888d8", "#1f4b82", "#8ce8ff", True),
        "briggs": ("#f2c94c", "#8a42c4", "#fff0a6", False),
        "mayor":  ("#2f3e66", "#d8b048", "#ffe484", False),
        "tom":    ("#1a1e2e", "#e5b83c", "#ffd868", False),
        "yellow": ("#38c972", "#1f6840", "#b8ffd4", False),
        "cat":    ("#f38732", "#38a242", "#fff0c2", False),
    }
    f_brand = load_font(54)
    f_sub = load_font(28)
    paths = []

    for key, (bg1, accent, glow, cracked) in editions.items():
        W, H = 512, 1024
        im = Image.new("RGBA", (W, H), bg1)
        d = ImageDraw.Draw(im)
        d.polygon([(0, 120), (W, 0), (W, 240), (0, 380)], fill=(255, 255, 255, 36))
        d.polygon([(0, 680), (W, 540), (W, 690), (0, 840)], fill=(255, 255, 255, 24))
        d.rounded_rectangle((14, 14, W - 14, H - 14), radius=46, outline=accent, width=16)
        d.rounded_rectangle((46, 48, 224, 248), radius=34, fill=(18, 22, 32, 255), outline=glow, width=6)
        for lx, ly in ((96, 98), (96, 196), (174, 148)):
            d.ellipse((lx - 34, ly - 34, lx + 34, ly + 34), fill=(36, 44, 64, 255), outline=(140, 160, 195, 255), width=5)
            d.ellipse((lx - 18, ly - 18, lx + 18, ly + 18), fill=(10, 14, 24, 255))
            d.ellipse((lx - 9, ly - 11, lx - 1, ly - 3), fill=(120, 220, 255, 220))
        d.ellipse((158, 78, 190, 110), fill=(255, 244, 196, 255))
        cx, cy = W // 2, 466
        d.ellipse((cx - 108, cy - 108, cx + 108, cy + 108), fill=(16, 20, 32, 170), outline=glow, width=8)
        d.ellipse((cx - 46, cy - 12, cx + 46, cy + 56), fill=glow)
        for tx, ty in ((-54, -36), (-18, -58), (18, -58), (54, -36)):
            d.ellipse((cx + tx - 18, cy + ty - 22, cx + tx + 18, cy + ty + 22), fill=glow)
        d.rounded_rectangle((32, 622, W - 32, 742), radius=24, fill=(14, 18, 30, 225), outline=glow, width=6)
        bb = d.textbbox((0, 0), "PurrfectPhone", font=f_brand)
        tw = bb[2] - bb[0]
        d.text(((W - tw) // 2, 650), "PurrfectPhone", fill=(255, 255, 255, 255), font=f_brand)
        sub = "PRO MAX" if key in ("briggs", "tom") else ("CLASSIC" if key == "gary" else "EDITION")
        bb2 = d.textbbox((0, 0), sub, font=f_sub)
        tw2 = bb2[2] - bb2[0]
        d.text(((W - tw2) // 2, 774), sub, fill=glow, font=f_sub)
        if cracked:
            d.line([(460, 960), (392, 872), (328, 846), (264, 786)], fill=(230, 245, 255, 190), width=5)
            d.line([(392, 872), (430, 810), (464, 774)], fill=(230, 245, 255, 165), width=3)
            d.line([(328, 846), (294, 906)], fill=(230, 245, 255, 150), width=3)
        p = os.path.join(TEX_DIR, f"purrfectphone_back_{key}.png")
        im.save(p)
        paths.append((f"phone_{key}", p))
    return paths


def build_qa_sheet(face_list, phone_list):
    cols = 6
    cell = 180
    items = face_list + phone_list
    rows = (len(items) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell, rows * cell), (22, 26, 38))
    d = ImageDraw.Draw(sheet)
    f = load_font(15)
    for idx, (name, p) in enumerate(items):
        r, c = divmod(idx, cols)
        x0, y0 = c * cell, r * cell
        bg = (242, 206, 174) if not name.startswith("phone_") else (34, 40, 58)
        d.rectangle((x0 + 6, y0 + 6, x0 + cell - 6, y0 + cell - 26), fill=bg)
        im = Image.open(p).convert("RGBA")
        im.thumbnail((cell - 20, cell - 36))
        px = x0 + (cell - im.width) // 2
        py = y0 + 10 + (cell - 36 - im.height) // 2
        sheet.paste(im, (px, py), im)
        d.text((x0 + 10, y0 + cell - 22), name[:20], fill=(235, 240, 255), font=f)
    out = os.path.join(QC_DIR, "textures-qa-sheet.png")
    sheet.save(out)
    print(f"[OK] Generated {len(face_list)} faces + {len(phone_list)} PurrfectPhone backs -> {out}")


if __name__ == "__main__":
    faces = build_all_faces()
    phones = build_purrfectphone_textures()
    build_qa_sheet(faces, phones)
