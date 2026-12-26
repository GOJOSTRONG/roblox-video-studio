#!/usr/bin/env python3
"""
38-Expression Character Emotion Library & PurrfectPhone Texture Generator (BlockSpin Buffet)
===========================================================================================
ZERO 2D floating emoticons — every beat is driven by expressive 512x512 RGBA anime-Roblox
3D facial expressions mapped onto the beveled HeadMesh front UV:
  - Gary (10):         starving_swirl, hangry_shake, sad_cracker, shock_ko, annoyed_glare,
                       cake_sparkle, struggle_grit, locked_in, fierce_focus, epic_grin
  - Briggs (7):        smug_critic, laugh_mock, arrogant_bet, confident_pro,
                       confused_uhoh, panic_sweat, dish_horror_jawdrop
  - Captain Hooks (4): pirate_smug, pirate_laugh, pirate_focus, pirate_shock
  - Alchemist Zara (4):zara_mysterious, zara_focus, zara_smug_win, zara_amazed
  - Baker Tom (5):     tom_warm_grin, tom_focus, tom_hype_win, tom_impressed, tom_shock
  - Madam Pearl (4):   pearl_smile, pearl_focus, pearl_delight, pearl_gasp
  - Bacon Bob (4):     bob_farm_grin, bob_focus, bob_win_cheer, bob_shock
Plus 7 food-festival PurrfectPhone backs (visual prop only — never spoken in script!).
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
INK = (18, 16, 26, 255)
WHITE = (252, 252, 255, 255)
DARK_MOUTH = (54, 22, 32, 255)
TONGUE = (230, 82, 98, 255)
SWEAT = (92, 208, 255, 255)
TEAR = (126, 220, 255, 238)
GOLD_GLOW = (255, 212, 62)
CYAN_GLOW = (46, 232, 255)
MINT_GLOW = (94, 245, 192)
ROSE_GLOW = (255, 118, 164)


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


def add_blush(im, col=(246, 134, 144, 88), y=316):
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
    pts = []
    for i in range(8):
        ang = i * math.pi / 4.0
        r = r_out if i % 2 == 0 else r_in
        pts.append((cx + math.cos(ang) * r, cy + math.sin(ang) * r))
    d.polygon(pts, fill=(*col, 255), outline=INK)


def draw_eyes_swirl(d, cy=246):
    """Comical dizzy starving spiral eyes!"""
    for cx in (172, 340):
        d.ellipse((cx - 52, cy - 52, cx + 52, cy + 52), fill=WHITE, outline=INK, width=8)
        pts = []
        for k in range(36):
            ang = k * 0.42
            rad = 4 + k * 1.15
            pts.append((cx + math.cos(ang) * rad, cy + math.sin(ang) * rad))
        d.line(pts, fill=INK, width=7, joint="curve")


def draw_eyes_round(d, iris_col=(48, 138, 232), pupil_r=14, eye_r=50, glow_col=None,
                    pinpoint=False, look_dx=0, look_dy=0, star=False, asymmetric=False, lashes=False):
    cy = 246
    for idx, cx in enumerate((172, 340)):
        er = eye_r + (6 if (asymmetric and idx == 1) else (-6 if (asymmetric and idx == 0) else 0))
        if glow_col:
            d.ellipse((cx - er - 16, cy - er - 16, cx + er + 16, cy + er + 16), fill=(*glow_col, 108))
        d.ellipse((cx - er, cy - er, cx + er, cy + er), fill=WHITE, outline=INK, width=8)
        px, py = cx + look_dx, cy + look_dy
        if pinpoint:
            d.ellipse((px - 10, py - 10, px + 10, py + 10), fill=INK)
            d.ellipse((px - 22, py - 22, px + 22, py + 22), outline=(42, 46, 62, 125), width=3)
        else:
            ir = int(er * 0.58)
            d.ellipse((px - ir, py - ir, px + ir, py + ir), fill=(*iris_col, 255), outline=INK, width=5)
            d.ellipse((px - pupil_r, py - pupil_r, px + pupil_r, py + pupil_r), fill=INK)
            d.ellipse((px - ir + 7, py - ir + 6, px - ir + 22, py - ir + 21), fill=WHITE)
            d.ellipse((px + 6, py + 7, px + 14, py + 15), fill=(255, 255, 255, 215))
            if star:
                draw_star(d, px, py, 22, 9, GOLD_GLOW)
        if lashes:
            s = -1 if idx == 0 else 1
            d.line([(cx + s * (er - 6), cy - 22), (cx + s * (er + 16), cy - 34)], fill=INK, width=7)
            d.line([(cx + s * (er - 2), cy - 8), (cx + s * (er + 14), cy - 14)], fill=INK, width=6)


def draw_eyes_sharp(d, iris_col=(0, 224, 255), glow_col=None, tilt=10, half_lid=True, look_dx=0, lashes=False):
    cy = 248
    for side, cx in ((-1, 174), (1, 338)):
        w, h = 58, 44
        if glow_col:
            d.rounded_rectangle((cx - w - 12, cy - h - 4, cx + w + 12, cy + h + 12), radius=24, fill=(*glow_col, 102))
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
        if lashes:
            d.line([(cx + side * (w - 4), cy - 14), (cx + side * (w + 14), cy - 26)], fill=INK, width=7)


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


def draw_brows(d, style="normal", col=INK):
    if style == "worried":
        d.line([(114, 188), (224, 158)], fill=col, width=11)
        d.line([(398, 188), (288, 158)], fill=col, width=11)
    elif style == "shock":
        d.arc((112, 126, 224, 190), start=200, end=340, fill=col, width=10)
        d.arc((288, 126, 400, 190), start=200, end=340, fill=col, width=10)
    elif style == "fierce":
        d.line([(106, 160), (228, 198)], fill=col, width=14)
        d.line([(406, 160), (284, 198)], fill=col, width=14)
    elif style == "smug":
        d.line([(110, 174), (226, 194)], fill=col, width=12)
        d.arc((284, 146, 406, 206), start=200, end=336, fill=col, width=12)
    elif style == "confused":
        d.line([(112, 190), (222, 166)], fill=col, width=12)
        d.arc((286, 134, 404, 194), start=200, end=340, fill=col, width=12)
    elif style == "stoic":
        d.line([(110, 180), (230, 186)], fill=col, width=13)
        d.line([(402, 180), (282, 186)], fill=col, width=13)
    elif style == "happy":
        d.arc((118, 150, 226, 202), start=200, end=340, fill=col, width=10)
        d.arc((286, 150, 394, 202), start=200, end=340, fill=col, width=10)


def draw_mouth(d, style="smile", drool=False):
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
    elif style == "lip_smile":
        d.chord((204, 326, 308, 386), start=10, end=170, fill=(224, 72, 108, 255), outline=INK, width=7)
    if drool:
        d.rounded_rectangle((290, 368, 312, 424), radius=10, fill=(140, 224, 255, 225), outline=INK, width=4)


def draw_mustache(d, col=(82, 54, 34, 255), y_off=0):
    d.polygon([(256, 324 + y_off), (190, 336 + y_off), (176, 354 + y_off), (224, 354 + y_off), (256, 342 + y_off)], fill=col, outline=INK)
    d.polygon([(256, 324 + y_off), (322, 336 + y_off), (336, 354 + y_off), (288, 354 + y_off), (256, 342 + y_off)], fill=col, outline=INK)


def build_all_faces():
    saved = []

    def save(name, im):
        p = os.path.join(TEX_DIR, f"{name}.png")
        im.save(p)
        saved.append((name, p))

    # ==================== GARY (10 comedy + hype expressions!) ====================
    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_swirl(d); draw_brows(d, "worried"); draw_mouth(d, "wobbly_nervous", drool=True)
    draw_sweat_drop(d, 412, 196, 1.1)
    save("gary_starving_swirl", add_blush(im, (230, 140, 148, 70)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_wince(d); draw_brows(d, "worried"); draw_mouth(d, "grit")
    draw_sweat_drop(d, 414, 192, 1.12); draw_sweat_drop(d, 102, 208, 0.90)
    save("gary_hangry_shake", add_blush(im))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(62, 150, 238), eye_r=48, look_dy=12)
    d.ellipse((134, 286, 174, 316), fill=TEAR); d.ellipse((338, 286, 378, 316), fill=TEAR)
    draw_brows(d, "worried"); draw_mouth(d, "sad_frown")
    save("gary_sad_cracker", add_blush(im))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, eye_r=56, pinpoint=True); draw_brows(d, "shock"); draw_mouth(d, "shock_o")
    draw_sweat_drop(d, 412, 190, 1.12); draw_sweat_drop(d, 100, 208, 0.85)
    save("gary_shock_ko", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(52, 164, 242), tilt=14, half_lid=True, look_dx=10)
    draw_brows(d, "fierce"); draw_mouth(d, "grit")
    save("gary_annoyed_glare", add_blush(im, (242, 108, 118, 92)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(255, 196, 48), glow_col=GOLD_GLOW, eye_r=56, star=True)
    draw_brows(d, "happy"); draw_mouth(d, "laugh_open", drool=True)
    save("gary_cake_sparkle", add_blush(im, (252, 140, 152, 115)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(58, 160, 238), tilt=12, half_lid=True)
    draw_brows(d, "worried"); draw_mouth(d, "grit")
    draw_sweat_drop(d, 414, 190, 1.15); draw_sweat_drop(d, 100, 206, 0.92)
    save("gary_struggle_grit", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(255, 206, 46), glow_col=GOLD_GLOW, tilt=8, half_lid=True)
    draw_brows(d, "stoic"); draw_mouth(d, "stoic_line")
    save("gary_locked_in", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(255, 224, 62), glow_col=GOLD_GLOW, tilt=15, half_lid=True)
    draw_brows(d, "fierce"); draw_mouth(d, "smirk")
    save("gary_fierce_focus", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(48, 208, 255), glow_col=GOLD_GLOW, eye_r=52, star=True)
    draw_brows(d, "happy"); draw_mouth(d, "big_grin")
    save("gary_epic_grin", add_blush(im, (250, 134, 146, 102)))

    # ==================== FOOD CRITIC BRIGGS (7 rich expressions!) ====================
    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(182, 82, 248), tilt=8, half_lid=True)
    draw_brows(d, "smug"); draw_mouth(d, "smirk")
    save("briggs_smug_critic", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_happy_arc(d, laugh=True, tears=True); draw_brows(d, "smug"); draw_mouth(d, "laugh_open")
    save("briggs_laugh_mock", add_blush(im, (242, 124, 136, 78)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(196, 86, 255), eye_r=48, star=True)
    draw_brows(d, "smug"); draw_mouth(d, "big_grin")
    save("briggs_arrogant_bet", add_blush(im, (240, 130, 140, 62)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(196, 90, 255), tilt=12, half_lid=True)
    draw_brows(d, "fierce"); draw_mouth(d, "smirk")
    save("briggs_confident_pro", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(182, 82, 248), eye_r=50, asymmetric=True, look_dx=-8)
    draw_brows(d, "confused"); draw_mouth(d, "wobbly_nervous"); draw_sweat_drop(d, 412, 198, 0.98)
    save("briggs_confused_uhoh", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(182, 82, 248), eye_r=55, pinpoint=True)
    draw_brows(d, "shock"); draw_mouth(d, "grit")
    draw_sweat_drop(d, 412, 190, 1.18); draw_sweat_drop(d, 102, 210, 0.92)
    save("briggs_panic_sweat", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, eye_r=60, pinpoint=True); draw_brows(d, "shock"); draw_mouth(d, "jaw_drop")
    draw_sweat_drop(d, 416, 184, 1.24); draw_sweat_drop(d, 98, 200, 0.98)
    d.ellipse((128, 294, 164, 326), fill=TEAR); d.ellipse((348, 294, 384, 326), fill=TEAR)
    save("briggs_dish_horror_jawdrop", im)

    # ==================== CAPTAIN HOOKS (4 pirate expressions!) ====================
    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(62, 178, 196), tilt=10, half_lid=True)
    draw_brows(d, "smug"); draw_mouth(d, "smirk")
    save("hooks_pirate_smug", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_happy_arc(d, laugh=True); draw_brows(d, "happy"); draw_mouth(d, "laugh_open")
    save("hooks_pirate_laugh", add_blush(im, (238, 134, 128, 72)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(68, 208, 224), tilt=14, half_lid=True)
    draw_brows(d, "fierce"); draw_mouth(d, "big_grin")
    save("hooks_pirate_focus", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, eye_r=56, pinpoint=True); draw_brows(d, "shock"); draw_mouth(d, "jaw_drop")
    save("hooks_pirate_shock", im)

    # ==================== ALCHEMIST ZARA (4 mystical expressions!) ====================
    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(168, 92, 255), glow_col=MINT_GLOW, tilt=6, half_lid=True, lashes=True)
    draw_brows(d, "smug"); draw_mouth(d, "smirk")
    save("zara_mysterious", add_blush(im, (236, 132, 180, 68)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(82, 232, 212), glow_col=MINT_GLOW, tilt=12, half_lid=True, lashes=True)
    draw_brows(d, "fierce"); draw_mouth(d, "stoic_line")
    save("zara_focus", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_happy_arc(d, laugh=True); draw_brows(d, "happy"); draw_mouth(d, "lip_smile")
    save("zara_smug_win", add_blush(im, (242, 138, 186, 88)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(168, 92, 255), eye_r=54, star=True, lashes=True)
    draw_brows(d, "shock"); draw_mouth(d, "shock_o")
    save("zara_amazed", im)

    # ==================== BAKER TOM (5 warm master-chef expressions!) ====================
    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(118, 76, 44), eye_r=46)
    draw_brows(d, "happy"); draw_mustache(d, (88, 56, 36, 255)); draw_mouth(d, "big_grin")
    save("tom_warm_grin", add_blush(im, (244, 146, 138, 74)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(255, 188, 52), glow_col=GOLD_GLOW, tilt=12, half_lid=True)
    draw_brows(d, "fierce"); draw_mustache(d, (88, 56, 36, 255)); draw_mouth(d, "smirk")
    save("tom_focus", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_happy_arc(d, laugh=True); draw_brows(d, "happy")
    draw_mustache(d, (88, 56, 36, 255)); draw_mouth(d, "laugh_open")
    save("tom_hype_win", add_blush(im, (248, 138, 136, 94)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(255, 204, 62), eye_r=52, star=True)
    draw_brows(d, "happy"); draw_mustache(d, (88, 56, 36, 255)); draw_mouth(d, "big_grin")
    save("tom_impressed", add_blush(im, (244, 146, 138, 66)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, eye_r=56, pinpoint=True)
    draw_brows(d, "shock"); draw_mustache(d, (88, 56, 36, 255), y_off=-10); draw_mouth(d, "shock_o")
    save("tom_shock", im)

    # ==================== MADAM PEARL (4 royal foodie expressions!) ====================
    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(48, 166, 162), eye_r=46, lashes=True)
    draw_brows(d, "happy"); draw_mouth(d, "lip_smile")
    save("pearl_smile", add_blush(im, (250, 146, 168, 86)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(52, 192, 186), tilt=8, half_lid=True, lashes=True)
    draw_brows(d, "fierce"); draw_mouth(d, "smirk")
    save("pearl_focus", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(52, 198, 192), glow_col=ROSE_GLOW, eye_r=50, star=True, lashes=True)
    draw_brows(d, "happy"); draw_mouth(d, "laugh_open")
    save("pearl_delight", add_blush(im, (252, 136, 168, 102)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(48, 166, 162), eye_r=54, pinpoint=True, lashes=True)
    draw_brows(d, "shock"); draw_mouth(d, "shock_o")
    save("pearl_gasp", im)

    # ==================== BACON BOB (4 jolly farmer expressions!) ====================
    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, iris_col=(72, 154, 78), eye_r=46)
    draw_brows(d, "happy"); draw_mouth(d, "big_grin")
    save("bob_farm_grin", add_blush(im, (244, 142, 132, 82)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_sharp(d, iris_col=(72, 178, 82), tilt=8, half_lid=True)
    draw_brows(d, "fierce"); draw_mouth(d, "smirk")
    save("bob_focus", im)

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_happy_arc(d, laugh=True); draw_brows(d, "happy"); draw_mouth(d, "laugh_open")
    save("bob_win_cheer", add_blush(im, (248, 134, 132, 98)))

    im = new_face(); d = ImageDraw.Draw(im)
    draw_eyes_round(d, eye_r=54, pinpoint=True); draw_brows(d, "shock"); draw_mouth(d, "shock_o")
    save("bob_shock", im)

    return saved


def build_purrfectphone_textures():
    """Visual PurrfectPhone backs matching each chef/character's storybook art palette."""
    editions = {
        "gary":   ("#3888d8", "#1f4b82", "#ffe28a", True),
        "briggs": ("#6b2f98", "#f2c842", "#fff0a6", False),
        "hooks":  ("#20345c", "#d8a434", "#98e8ff", False),
        "zara":   ("#5c348c", "#4ee2d4", "#d6b8ff", False),
        "tom":    ("#d93844", "#f8f4ec", "#ffe08c", False),
        "pearl":  ("#2c8e8c", "#f0729e", "#ffd2e4", False),
        "bob":    ("#d6542c", "#345e9e", "#ffe28a", False),
        "cat":    ("#7e8490", "#d9323e", "#fff4c8", False),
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
        sub = "CHEF PRO" if key in ("tom", "briggs", "cat") else ("CLASSIC" if key == "gary" else "EDITION")
        bb2 = d.textbbox((0, 0), sub, font=f_sub)
        tw2 = bb2[2] - bb2[0]
        d.text(((W - tw2) // 2, 774), sub, fill=glow, font=f_sub)
        if cracked:
            d.line([(460, 960), (392, 872), (328, 846), (264, 786)], fill=(230, 245, 255, 190), width=5)
            d.line([(392, 872), (430, 810), (464, 774)], fill=(230, 245, 255, 165), width=3)
        p = os.path.join(TEX_DIR, f"purrfectphone_back_{key}.png")
        im.save(p)
        paths.append((f"phone_{key}", p))
    return paths


def build_qa_sheet(face_list, phone_list):
    cols = 6
    cell = 180
    items = face_list + phone_list
    rows = (len(items) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * cell, rows * cell), (24, 24, 34))
    d = ImageDraw.Draw(sheet)
    f = load_font(14)
    for idx, (name, p) in enumerate(items):
        r, c = divmod(idx, cols)
        x0, y0 = c * cell, r * cell
        bg = (244, 208, 176) if not name.startswith("phone_") else (34, 40, 58)
        d.rectangle((x0 + 6, y0 + 6, x0 + cell - 6, y0 + cell - 26), fill=bg)
        im = Image.open(p).convert("RGBA")
        im.thumbnail((cell - 20, cell - 36))
        px = x0 + (cell - im.width) // 2
        py = y0 + 10 + (cell - 36 - im.height) // 2
        sheet.paste(im, (px, py), im)
        d.text((x0 + 8, y0 + cell - 22), name[:22], fill=(240, 244, 255), font=f)
    out = os.path.join(QC_DIR, "textures-qa-sheet.png")
    sheet.save(out)
    print(f"[OK] Generated {len(face_list)} faces + {len(phone_list)} PurrfectPhone backs -> {out}")


if __name__ == "__main__":
    faces = build_all_faces()
    phones = build_purrfectphone_textures()
    build_qa_sheet(faces, phones)
