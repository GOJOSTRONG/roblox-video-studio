#!/usr/bin/env python3
"""
Generate 5 high-contrast, 4x-supersampled (2048 -> 512px) Roblox-Anime face decals
for Carry My Bags — Episode 2: Mount Hua, matching Episode 1's exact UV proportions
and bold-ink visual language (master_tom_shock.png / gary_eyes_gold.png).

Outputs into: projects/carry-my-bags-ep2-mount-hua/assets/textures/faces/
  - general_arrogant.png     : Blade Sect General fierce crimson-eye sneer & battle scar
  - general_horrified_r15.png: Blade Sect General wide-eyed disbelief as his blade shatters
  - elder_sneer.png          : Mount Hua Elder smug half-lidded disdain + silver goatee
  - elder_shock.png          : Mount Hua Elder wide-eyed jaw-drop shock
  - gary_gold_grit.png       : Blazing golden-iris Gary clenching teeth in combat clash
"""
import os
from PIL import Image, ImageDraw, ImageFilter

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(PROJ_DIR, "assets", "textures", "faces")
os.makedirs(OUT_DIR, exist_ok=True)

# Work at 4x supersampling (2048x2048) -> downsample LANCZOS to 512x512
W = 2048
INK = (16, 16, 22, 255)
WHITE = (250, 252, 255, 255)
LID_SHADE = (212, 220, 232, 255)
MOUTH_DARK = (74, 24, 30, 255)
TONGUE = (158, 44, 54, 255)
SILVER_HAIR = (224, 230, 240, 255)
SILVER_OUTLINE = (176, 186, 202, 255)


def new_hi():
    return Image.new("RGBA", (W, W), (0, 0, 0, 0))


def finish(im, name):
    out = im.resize((512, 512), Image.Resampling.LANCZOS)
    path = os.path.join(OUT_DIR, name)
    out.save(path, "PNG")
    print(f"  [FACE] {path}")


def draw_nose_tick(d, col=(180, 166, 162, 210), y0=1090, y1=1200):
    d.polygon([(1024, y0), (1056, y1), (992, y1)], fill=col)


def build_general_arrogant():
    im = new_hi()
    # Crimson eye glow underlayer
    glow = new_hi()
    gd = ImageDraw.Draw(glow, "RGBA")
    for cx in (660, 1388):
        gd.ellipse((cx - 260, 840, cx + 260, 1180), fill=(240, 42, 42, 90))
    glow = glow.filter(ImageFilter.GaussianBlur(radius=48))
    im.alpha_composite(glow)
    d = ImageDraw.Draw(im, "RGBA")

    # Battle scar across right cheek/brow (viewer left)
    d.line([(470, 620), (610, 1290)], fill=(142, 54, 58, 195), width=26)
    d.line([(482, 620), (622, 1290)], fill=(210, 118, 118, 120), width=10)

    # Sharp slanted predatory eyes with glowing crimson irises
    for side, cx in ((-1, 660), (1, 1388)):
        ew, eh = 220, 152
        cy = 1000
        d.rounded_rectangle((cx - ew, cy - eh, cx + ew, cy + eh), radius=42, fill=WHITE)
        d.rectangle((cx - ew, cy - eh, cx + ew, cy - eh + 52), fill=LID_SHADE)
        # Crimson iris + fierce black ring + pinpoint slit pupil
        ir = 106
        d.ellipse((cx - ir, cy - ir + 12, cx + ir, cy + ir + 12), fill=(224, 34, 42, 255), outline=INK, width=22)
        d.ellipse((cx - 64, cy - 52, cx + 64, cy + 76), fill=(255, 110, 66, 255))
        d.ellipse((cx - 38, cy - 26, cx + 38, cy + 50), fill=INK)
        d.ellipse((cx - 72, cy - 54, cx - 26, cy - 8), fill=WHITE)
        d.ellipse((cx + 26, cy + 28, cx + 52, cy + 54), fill=WHITE)
        # Slanted heavy upper lash lid (cuts inward sharply!)
        y_out = cy - eh - 14
        y_in = cy - eh + 68
        p1 = (cx - ew - 24, y_out if side < 0 else y_in)
        p2 = (cx + ew + 24, y_in if side < 0 else y_out)
        d.polygon([(p1[0], p1[1] - 120), (p2[0], p2[1] - 120), p2, p1], fill=(0, 0, 0, 0))
        d.line([p1, p2], fill=INK, width=48)
        d.line([(cx - ew + 24, cy + eh + 6), (cx + ew - 24, cy + eh + 6)], fill=INK, width=22)

    # Thick dark V-angled warlord brows
    d.polygon([(400, 660), (880, 790), (860, 880), (380, 745)], fill=(24, 20, 26, 255))
    d.polygon([(1648, 660), (1168, 790), (1188, 880), (1668, 745)], fill=(24, 20, 26, 255))
    # Furrow lines
    d.line([(970, 780), (970, 890)], fill=INK, width=18)
    d.line([(1078, 780), (1078, 890)], fill=INK, width=18)

    draw_nose_tick(d, col=(160, 128, 120, 210))

    # Arrogant crooked sneering fang grin
    d.polygon([(760, 1460), (1050, 1430), (1320, 1345), (1270, 1515), (960, 1555), (780, 1525)],
              fill=WHITE, outline=INK, width=26)
    d.line([(810, 1490), (1275, 1415)], fill=INK, width=16)
    for gx in (910, 1020, 1135):
        d.line([(gx, 1440), (gx + 10, 1530)], fill=INK, width=14)
    # Dark goatee slash
    d.polygon([(940, 1650), (1108, 1650), (1024, 1820)], fill=(28, 22, 26, 255))
    finish(im, "general_arrogant.png")


def build_general_horrified():
    im = new_hi()
    d = ImageDraw.Draw(im, "RGBA")

    # Battle scar preserved across right cheek/brow for visual continuity!
    d.line([(470, 620), (610, 1290)], fill=(142, 54, 58, 195), width=26)

    # Wide-open horrified eyes with tiny trembling crimson pinprick pupils!
    for side, cx in ((-1, 660), (1, 1388)):
        ew, eh = 228, 216
        cy = 990
        d.rounded_rectangle((cx - ew, cy - eh, cx + ew, cy + eh), radius=54, fill=WHITE, outline=INK, width=22)
        # Tiny constricted crimson iris + micro pupil (pure shock!)
        ir = 76
        d.ellipse((cx - ir, cy - ir, cx + ir, cy + ir), fill=(216, 42, 46, 255), outline=INK, width=18)
        d.ellipse((cx - 32, cy - 32, cx + 32, cy + 32), fill=INK)
        d.ellipse((cx - 50, cy - 48, cx - 20, cy - 18), fill=WHITE)
        # Arched high lid + under-eye shock stress lines
        d.line([(cx - ew - 16, cy - eh + 16), (cx, cy - eh - 28), (cx + ew + 16, cy - eh + 16)], fill=INK, width=42)
        d.line([(cx - 140, cy + eh + 42), (cx + 140, cy + eh + 42)], fill=(138, 112, 110, 200), width=16)

    # Shot-up horrified arched eyebrows
    d.polygon([(395, 670), (650, 520), (880, 610), (855, 695), (650, 612), (425, 745)], fill=(24, 20, 26, 255))
    d.polygon([(1653, 670), (1398, 520), (1168, 610), (1193, 695), (1398, 612), (1623, 745)], fill=(24, 20, 26, 255))

    draw_nose_tick(d, col=(160, 128, 120, 210))

    # Shaking jaw-drop gasp mouth
    d.rounded_rectangle((835, 1390, 1213, 1650), radius=96, fill=MOUTH_DARK, outline=INK, width=30)
    d.rounded_rectangle((875, 1412, 1173, 1468), radius=20, fill=WHITE)
    d.ellipse((905, 1555, 1143, 1638), fill=TONGUE)
    # Goatee
    d.polygon([(945, 1710), (1103, 1710), (1024, 1875)], fill=(28, 22, 26, 255))
    finish(im, "general_horrified_r15.png")


def build_elder_sneer():
    im = new_hi()
    d = ImageDraw.Draw(im, "RGBA")

    # Half-lidded condescending elder eyes
    for side, cx in ((-1, 660), (1, 1388)):
        ew, eh = 216, 132
        cy = 1000
        d.rounded_rectangle((cx - ew, cy - eh, cx + ew, cy + eh), radius=36, fill=WHITE)
        d.rectangle((cx - ew, cy - eh, cx + ew, cy - eh + 56), fill=LID_SHADE)
        # Cold slate-amber iris looking slightly sideways in disdain
        dx = 26
        ir = 90
        d.ellipse((cx - ir + dx, cy - ir + 18, cx + ir + dx, cy + ir + 18), fill=(116, 98, 82, 255), outline=INK, width=18)
        d.ellipse((cx - 42 + dx, cy - 24, cx + 42 + dx, cy + 60), fill=INK)
        d.ellipse((cx - 60 + dx, cy - 40, cx - 22 + dx, cy - 2), fill=WHITE)
        # Heavy flat condescending upper lid
        d.line([(cx - ew - 24, cy - eh + 18), (cx + ew + 24, cy - eh + 32 if side < 0 else cy - eh + 18)], fill=INK, width=44)
        d.line([(cx - ew + 26, cy + eh + 8), (cx + ew - 26, cy + eh + 8)], fill=INK, width=20)
        d.line([(cx - 120, cy + eh + 42), (cx + 120, cy + eh + 42)], fill=(166, 152, 146, 180), width=14)

    # Thick silver-white elder brows (one raised in smug skepticism)
    d.polygon([(390, 740), (885, 795), (865, 880), (380, 820)], fill=SILVER_HAIR, outline=SILVER_OUTLINE, width=10)
    d.polygon([(1165, 780), (1410, 670), (1655, 735), (1630, 820), (1410, 762), (1185, 860)],
              fill=SILVER_HAIR, outline=SILVER_OUTLINE, width=10)

    draw_nose_tick(d, col=(188, 194, 204, 220))

    # Silver elder mustache + smug downward-tilted sneer + long pointed silver beard
    d.polygon([(740, 1410), (1024, 1320), (1308, 1410), (1245, 1510), (1024, 1425), (803, 1510)],
              fill=SILVER_HAIR, outline=SILVER_OUTLINE, width=10)
    d.line([(900, 1545), (1055, 1530), (1190, 1475)], fill=INK, width=28)
    d.polygon([(885, 1635), (1163, 1635), (1075, 1940), (1024, 1995), (973, 1940)],
              fill=SILVER_HAIR, outline=SILVER_OUTLINE, width=10)
    finish(im, "elder_sneer.png")


def build_elder_shock():
    im = new_hi()
    d = ImageDraw.Draw(im, "RGBA")

    # Wide-eyed shocked elder (echoing master_tom_shock.png's crisp readability!)
    for cx in (660, 1388):
        ew, eh = 224, 210
        cy = 965
        d.rounded_rectangle((cx - ew, cy - eh, cx + ew, cy + eh), radius=48, fill=WHITE)
        d.rectangle((cx - ew, cy - eh, cx + ew, cy - eh + 42), fill=LID_SHADE)
        ir = 86
        d.ellipse((cx - ir, cy - ir + 8, cx + ir, cy + ir + 8), fill=(116, 98, 82, 255), outline=INK, width=18)
        d.ellipse((cx - 38, cy - 30, cx + 38, cy + 46), fill=INK)
        d.ellipse((cx - 56, cy - 48, cx - 22, cy - 14), fill=WHITE)
        d.line([(cx - ew - 18, cy - eh + 24), (cx, cy - eh - 22), (cx + ew + 18, cy - eh + 24)], fill=INK, width=42)
        d.line([(cx - ew + 22, cy + eh + 4), (cx + ew - 22, cy + eh + 4)], fill=INK, width=22)

    # Raised shocked silver chevron brows
    d.polygon([(385, 650), (650, 505), (875, 595), (850, 685), (650, 602), (415, 735)],
              fill=SILVER_HAIR, outline=SILVER_OUTLINE, width=10)
    d.polygon([(1663, 650), (1398, 505), (1173, 595), (1198, 685), (1398, 602), (1633, 735)],
              fill=SILVER_HAIR, outline=SILVER_OUTLINE, width=10)

    draw_nose_tick(d, col=(188, 194, 204, 220))

    # Silver mustache + open shocked "O" gasp mouth + silver beard
    d.polygon([(745, 1390), (1024, 1300), (1303, 1390), (1235, 1490), (1024, 1410), (813, 1490)],
              fill=SILVER_HAIR, outline=SILVER_OUTLINE, width=10)
    d.ellipse((890, 1435, 1158, 1650), fill=MOUTH_DARK, outline=INK, width=28)
    d.ellipse((930, 1560, 1118, 1638), fill=TONGUE)
    d.polygon([(895, 1690), (1153, 1690), (1065, 1955), (1024, 2005), (983, 1955)],
              fill=SILVER_HAIR, outline=SILVER_OUTLINE, width=10)
    finish(im, "elder_shock.png")


def build_gary_gold_grit():
    im = new_hi()
    # Blazing golden Qi halo behind both eyes (matches Ep 1 gary_eyes_gold.png!)
    glow = new_hi()
    gd = ImageDraw.Draw(glow, "RGBA")
    for cx in (650, 1398):
        gd.ellipse((cx - 310, 770, cx + 310, 1290), fill=(255, 204, 48, 145))
    glow = glow.filter(ImageFilter.GaussianBlur(radius=66))
    im.alpha_composite(glow)
    d = ImageDraw.Draw(im, "RGBA")

    # Intense golden glowing eyes with narrowed fierce combat lids
    for side, cx in ((-1, 650), (1, 1398)):
        ew, eh = 220, 166
        cy = 1015
        d.rounded_rectangle((cx - ew, cy - eh, cx + ew, cy + eh), radius=46, fill=(255, 252, 240, 255))
        d.rectangle((cx - ew, cy - eh, cx + ew, cy - eh + 48), fill=(224, 210, 182, 255))
        # Blazing multi-ring golden iris + luminous white core (identical to Ep 1 gary_eyes_gold!)
        ir = 136
        d.ellipse((cx - ir, cy - ir + 8, cx + ir, cy + ir + 8), fill=(255, 184, 18, 255), outline=INK, width=22)
        d.ellipse((cx - 104, cy - 96, cx + 104, cy + 112), fill=(255, 224, 62, 255))
        d.ellipse((cx - 50, cy - 42, cx + 50, cy + 58), fill=(255, 255, 248, 255), outline=(240, 152, 16, 255), width=12)
        d.ellipse((cx - 92, cy - 86, cx - 36, cy - 30), fill=WHITE)
        d.ellipse((cx + 38, cy + 36, cx + 68, cy + 66), fill=WHITE)
        # Fierce inward-slanted dark upper eyelid bar
        y_out = cy - eh - 10
        y_in = cy - eh + 46
        p1 = (cx - ew - 24, y_out if side < 0 else y_in)
        p2 = (cx + ew + 24, y_in if side < 0 else y_out)
        d.line([p1, p2], fill=INK, width=48)
        d.line([(cx - ew + 20, cy + eh + 6), (cx + ew - 20, cy + eh + 6)], fill=INK, width=24)

    # Sharp fierce black eyebrows (matches gary_eyes_gold.png)
    d.polygon([(395, 675), (875, 765), (860, 845), (380, 755)], fill=(20, 22, 30, 255))
    d.polygon([(1653, 675), (1173, 765), (1188, 845), (1668, 755)], fill=(20, 22, 30, 255))

    draw_nose_tick(d, col=(198, 172, 158, 220))

    # Determined clenched gritted combat teeth
    d.rounded_rectangle((775, 1410, 1273, 1565), radius=46, fill=WHITE, outline=INK, width=28)
    d.line([(795, 1488), (1253, 1488)], fill=INK, width=18)
    for gx in (895, 980, 1068, 1153):
        d.line([(gx, 1420), (gx, 1555)], fill=INK, width=16)
    finish(im, "gary_gold_grit.png")


if __name__ == "__main__":
    build_general_arrogant()
    build_general_horrified()
    build_elder_sneer()
    build_elder_shock()
    build_gary_gold_grit()
    print("[EP2 FACES OK] Generated 5 crisp anime-Roblox faces.")
