#!/usr/bin/env python3
"""
Upgrade the 2 weak Dual-Layer Face sprites identified by our Visual QC audit:
  1. fx_bruise_dust.png  -> Replace cute rosy-pink ovals with gritty battle-worn
                            charcoal soot smudges + angular cheek scratches!
  2. mouth_grit_teeth.png -> Replace rigid 2x6 chessboard rectangle with a fierce,
                             tapered anime clenched-teeth snarl!
"""
import os
from PIL import Image, ImageDraw, ImageFilter

DUAL_DIR = os.path.join(
    os.path.dirname(os.path.abspath(__file__)),
    "assets", "textures", "faces", "dual",
)


def build_gritty_bruise_dust():
    W = H = 512
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    # Soft charcoal/ash smudge layer
    smudge = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(smudge)
    # Left cheek ash/dust smudge (asymmetric, organic — zero pink blush!)
    sd.polygon([(92, 286), (146, 276), (170, 304), (132, 326), (86, 312)], fill=(48, 42, 40, 118))
    sd.ellipse((104, 294, 152, 324), fill=(62, 50, 44, 96))
    # Right cheekbone scrape + brow soot
    sd.polygon([(354, 292), (416, 284), (424, 314), (376, 328), (344, 312)], fill=(52, 44, 42, 122))
    sd.polygon([(346, 178), (402, 168), (412, 192), (358, 198)], fill=(44, 38, 38, 92))
    smudge = smudge.filter(ImageFilter.GaussianBlur(radius=9))
    im.alpha_composite(smudge)

    # Crisp anime battle scratches (dark brown-crimson hatch strokes)
    d = ImageDraw.Draw(im)
    scratches = [
        ((106, 294), (154, 304), (58, 32, 30, 210), 4),
        ((114, 308), (146, 315), (72, 36, 34, 180), 3),
        ((362, 298), (410, 290), (58, 32, 30, 215), 4),
        ((370, 311), (402, 305), (78, 38, 34, 175), 3),
        ((358, 182), (394, 176), (52, 30, 28, 175), 3),
    ]
    for p0, p1, col, w in scratches:
        d.line([p0, p1], fill=col, width=w)
    out = os.path.join(DUAL_DIR, "fx_bruise_dust.png")
    im.save(out)
    print(f"[FACE UPGRADE] Saved gritty battle bruise/soot -> {out}")


def build_anime_grit_teeth():
    W = H = 512
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # Tapered, slightly curved fierce anime clenched-teeth outline (NO brick grid!)
    outer = [
        (194, 370), (218, 358), (256, 355), (294, 358), (318, 370),
        (308, 388), (284, 396), (256, 398), (228, 396), (204, 388),
    ]
    d.polygon(outer, fill=(248, 250, 255, 255))
    # Subtle warm shadow along upper gum edge inside mouth
    d.polygon([(204, 370), (224, 361), (256, 359), (288, 361), (308, 370), (294, 374), (256, 372), (218, 374)],
              fill=(226, 232, 242, 255))
    # Crisp dark anime ink border (thick at corners, clean bite curve through center)
    d.line(outer + [outer[0]], fill=(18, 20, 28, 255), width=7, joint="curve")
    # Curved center clench line (slightly dipped in middle — dynamic, not flat!)
    d.line([(204, 375), (232, 377), (256, 378), (280, 377), (308, 375)], fill=(22, 24, 34, 245), width=4)
    # Only subtle canine/corner hints (NOT a 6-column chessboard!)
    d.line([(228, 363), (226, 389)], fill=(38, 42, 56, 150), width=3)
    d.line([(284, 363), (286, 389)], fill=(38, 42, 56, 150), width=3)
    d.line([(256, 360), (256, 374)], fill=(38, 42, 56, 110), width=2)

    out = os.path.join(DUAL_DIR, "mouth_grit_teeth.png")
    im.save(out)
    print(f"[FACE UPGRADE] Saved tapered anime grit teeth -> {out}")


if __name__ == "__main__":
    build_gritty_bruise_dust()
    build_anime_grit_teeth()
