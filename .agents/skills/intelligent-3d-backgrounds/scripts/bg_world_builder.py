#!/data/data/com.termux/files/usr/bin/env python3
"""
Intelligent 3D Multi-Layer Background & World Builder (Zero External Dependencies).
Generates atmospheric, horizon-fogged, parallax-ready 3D backgrounds with:
  - Multi-stop sky domes + sun/moon/blood-eclipse + volumetric light rays
  - Deterministic parallax horizon silhouettes (hills, village spires, skyscrapers, pines)
  - Optional seamless feather-blending of a custom style-reference panorama
  - Distance-fogged 3D perspective floor extending to the bottom edge (zero floor gaps!)
  - Living deterministic ambient particles (petals, sparkles, embers, fireflies) + cinematic vignette
"""

import argparse
import math
import os
import sys
from PIL import Image, ImageDraw

# Allow sibling skill import if desired, while remaining 100% standalone
def _hash01(seed, idx):
    x = ((seed * 374761393) + (idx * 668265263)) & 0xFFFFFFFF
    x = ((x ^ (x >> 13)) * 1274126177) & 0xFFFFFFFF
    x = x ^ (x >> 16)
    return (x & 0xFFFFFF) / 16777216.0


def _lerp_rgb(c1, c2, t):
    t = 0.0 if t < 0.0 else (1.0 if t > 1.0 else t)
    return (
        int(round(c1[0] + (c2[0] - c1[0]) * t)),
        int(round(c1[1] + (c2[1] - c1[1]) * t)),
        int(round(c1[2] + (c2[2] - c1[2]) * t)),
    )


PRESETS = {
    "roblox_sunny_farm": {
        "sky_top": (42, 168, 245),
        "sky_mid": (146, 224, 255),
        "horizon": (222, 246, 255),
        "celestial": ("sun", (255, 240, 145), (255, 252, 220), 0.78, 0.16),
        "rays": (255, 248, 200, 34),
        "far_sil": ("hills", (88, 178, 120), (62, 152, 88)),
        "floor_a": (72, 184, 74),
        "floor_b": (58, 162, 60),
        "stud": (98, 212, 100),
        "particles": ("petals", (255, 165, 202), 22),
        "vignette": 0.16,
    },
    "roblox_royal_plaza": {
        "sky_top": (18, 22, 46),
        "sky_mid": (58, 44, 72),
        "horizon": (164, 112, 58),
        "celestial": ("sun", (255, 204, 102), (255, 236, 178), 0.50, 0.24),
        "rays": (255, 210, 120, 28),
        "far_sil": ("village", (46, 38, 62), (34, 28, 48)),
        "floor_a": (92, 104, 124),
        "floor_b": (74, 84, 104),
        "stud": (120, 134, 156),
        "particles": ("motes", (255, 220, 130), 26),
        "vignette": 0.34,
    },
    "gacha_golden_sanctuary": {
        "sky_top": (48, 22, 92),
        "sky_mid": (148, 86, 28),
        "horizon": (254, 226, 118),
        "celestial": ("pillar", (255, 246, 195), (255, 214, 72), 0.50, 0.28),
        "rays": (255, 244, 175, 52),
        "far_sil": ("spires", (92, 48, 96), (62, 28, 72)),
        "floor_a": (158, 108, 26),
        "floor_b": (128, 84, 18),
        "stud": (205, 148, 46),
        "particles": ("sparkles", (255, 244, 148), 32),
        "vignette": 0.24,
    },
    "crimson_horror_void": {
        "sky_top": (10, 4, 10),
        "sky_mid": (46, 7, 15),
        "horizon": (92, 12, 22),
        "celestial": ("eclipse", (12, 4, 8), (239, 68, 68), 0.50, 0.22),
        "rays": (220, 38, 38, 26),
        "far_sil": ("spires", (26, 6, 12), (16, 4, 8)),
        "floor_a": (30, 8, 14),
        "floor_b": (18, 5, 9),
        "stud": (76, 16, 26),
        "particles": ("embers", (255, 76, 68), 36),
        "vignette": 0.58,
    },
    "cyberpunk_neon_alley": {
        "sky_top": (8, 10, 28),
        "sky_mid": (28, 16, 62),
        "horizon": (110, 28, 116),
        "celestial": ("moon", (56, 189, 248), (192, 132, 252), 0.74, 0.18),
        "rays": (56, 189, 248, 24),
        "far_sil": ("city", (22, 16, 48), (14, 10, 32)),
        "floor_a": (24, 26, 44),
        "floor_b": (18, 20, 36),
        "stud": (56, 189, 248),
        "particles": ("motes", (56, 232, 255), 28),
        "vignette": 0.44,
    },
    "starlight_forest": {
        "sky_top": (7, 14, 30),
        "sky_mid": (16, 38, 64),
        "horizon": (32, 74, 92),
        "celestial": ("moon", (240, 249, 255), (125, 211, 252), 0.26, 0.16),
        "rays": (125, 211, 252, 20),
        "far_sil": ("pines", (16, 44, 52), (10, 28, 36)),
        "floor_a": (22, 58, 48),
        "floor_b": (16, 46, 38),
        "stud": (42, 92, 76),
        "particles": ("fireflies", (190, 255, 130), 28),
        "vignette": 0.42,
    },
    "cozy_sunset_village": {
        "sky_top": (72, 46, 108),
        "sky_mid": (214, 108, 96),
        "horizon": (255, 198, 118),
        "celestial": ("sun", (255, 224, 130), (255, 150, 88), 0.50, 0.34),
        "rays": (255, 208, 128, 36),
        "far_sil": ("village", (94, 52, 72), (62, 34, 54)),
        "floor_a": (118, 138, 66),
        "floor_b": (98, 118, 54),
        "stud": (146, 168, 86),
        "particles": ("motes", (255, 226, 152), 24),
        "vignette": 0.24,
    },
    "dark_interrogation_room": {
        "sky_top": (6, 8, 12),
        "sky_mid": (14, 18, 26),
        "horizon": (24, 30, 42),
        "celestial": ("pillar", (215, 232, 255), (96, 165, 250), 0.50, 0.08),
        "rays": (200, 220, 255, 26),
        "far_sil": ("none", (12, 14, 20), (8, 10, 15)),
        "floor_a": (26, 30, 38),
        "floor_b": (20, 24, 32),
        "stud": (46, 54, 68),
        "particles": ("motes", (190, 210, 235), 20),
        "vignette": 0.64,
    },
}


def build_world_backdrop(preset_name="roblox_sunny_farm", width=720, height=1280, t=0.0,
                         pan_x=0.0, horizon_ratio=0.56, panorama_path=None):
    """Build a complete 5-layer atmospheric 3D background plate as an RGB Image (true RGBA alpha blending)."""
    cfg = PRESETS.get(preset_name, PRESETS["roblox_sunny_farm"])
    hy = int(round(height * horizon_ratio))
    # Use RGB base + RGBA draw mode so Pillow performs true Porter-Duff alpha blending on glows/rays/mist/vignette!
    img = Image.new("RGB", (width, height), cfg["horizon"])
    d = ImageDraw.Draw(img, "RGBA")

    # ------------------------------------------------------------------
    # LAYER 0: Multi-Stop Sky Dome + Celestial Body + Volumetric Rays
    # ------------------------------------------------------------------
    for y in range(hy + 4):
        f = y / max(1, hy)
        if f < 0.55:
            col = _lerp_rgb(cfg["sky_top"], cfg["sky_mid"], f / 0.55)
        else:
            col = _lerp_rgb(cfg["sky_mid"], cfg["horizon"], (f - 0.55) / 0.45)
        d.line([(0, y), (width, y)], fill=col + (255,))

    # Subtle starfield on dark skies
    if sum(cfg["sky_top"]) < 140:
        for si in range(55):
            sx = int((_hash01(17, si * 2) * width + pan_x * 4) % width)
            sy = int(_hash01(17, si * 2 + 1) * hy * 0.82)
            tw = 135 + int(110 * math.sin(t * 2.5 + si))
            sr = 2 if si % 4 == 0 else 1
            d.ellipse((sx - sr, sy - sr, sx + sr, sy + sr), fill=(240, 248, 255, tw))

    ckind, c_inner, c_outer, cx_r, cy_r = cfg["celestial"]
    cx = int(width * cx_r - pan_x * 12)
    cy = int(height * cy_r)
    if ckind in ("sun", "moon", "eclipse"):
        for r_mult, alpha in [(2.6, 28), (1.9, 52), (1.35, 95)]:
            rr = int(width * 0.085 * r_mult)
            d.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), fill=c_outer + (alpha,))
        r_core = int(width * 0.085)
        d.ellipse((cx - r_core, cy - r_core, cx + r_core, cy + r_core), fill=c_inner + (255,))
        if ckind == "eclipse":
            d.ellipse((cx - r_core - 5, cy - r_core - 5, cx + r_core + 5, cy + r_core + 5),
                      outline=c_outer + (255,), width=6)
    elif ckind == "pillar":
        pw = int(width * 0.24)
        for mult, alpha in [(2.0, 24), (1.3, 55), (0.7, 105)]:
            hw = int(pw * 0.5 * mult)
            d.rectangle((cx - hw, 0, cx + hw, hy + 20), fill=c_outer + (alpha,))
        d.rectangle((cx - int(pw * 0.22), 0, cx + int(pw * 0.22), hy + 20), fill=c_inner + (165,))

    # Volumetric light rays fanning down from celestial source
    rc = cfg["rays"]
    for ri in range(5):
        ang = -0.55 + ri * 0.27 + math.sin(t * 0.4 + ri) * 0.03
        bx1 = cx + int(math.sin(ang - 0.08) * height * 0.72)
        bx2 = cx + int(math.sin(ang + 0.08) * height * 0.72)
        d.polygon([(cx, cy), (bx1, hy + 40), (bx2, hy + 40)], fill=rc)

    # ------------------------------------------------------------------
    # LAYER 1: Far Parallax Horizon Silhouettes (Fog-Tinted)
    # ------------------------------------------------------------------
    skind, far_c, near_c = cfg["far_sil"]
    far_c = _lerp_rgb(far_c, cfg["horizon"], 0.42)
    near_c = _lerp_rgb(near_c, cfg["horizon"], 0.22)
    if skind == "hills":
        for layer_idx, (col, amp, freq, shift) in enumerate([(far_c, 95, 0.0045, pan_x * 28), (near_c, 62, 0.0072, pan_x * 58)]):
            pts = [(0, hy + 10)]
            for x in range(0, width + 24, 24):
                yy = hy - int(amp * 0.55 + math.sin((x + shift) * freq + layer_idx * 1.9) * amp * 0.45)
                pts.append((x, yy))
            pts.append((width, hy + 10))
            d.polygon(pts, fill=col + (255,))
    elif skind in ("city", "village", "spires"):
        for layer_idx, (col, cnt, h_max, spd) in enumerate([(far_c, 12, int(height * 0.16), 26), (near_c, 9, int(height * 0.11), 52)]):
            bw = width // cnt + 18
            for bi in range(cnt + 2):
                bx = int((bi * bw - (pan_x * spd) % bw) - bw)
                bh = int(height * 0.04 + _hash01(31 + layer_idx, bi) * h_max)
                d.rectangle((bx, hy - bh, bx + bw - 8, hy + 10), fill=col + (255,))
                if skind == "spires" or (skind == "village" and bi % 2 == 0):
                    d.polygon([(bx - 6, hy - bh), (bx + (bw - 8) // 2, hy - bh - int(bh * 0.36)), (bx + bw - 2, hy - bh)],
                              fill=col + (255,))
                if skind == "city" and layer_idx == 1:
                    for wy in range(hy - bh + 16, hy - 14, 18):
                        if _hash01(99, bi * 31 + wy) > 0.55:
                            wcol = (56, 189, 248, 150) if (bi % 2 == 0) else (232, 121, 249, 150)
                            d.rectangle((bx + 10, wy, bx + bw - 20, wy + 6), fill=wcol)
    elif skind == "pines":
        for layer_idx, (col, step, h_max, spd) in enumerate([(far_c, 52, 165, 25), (near_c, 68, 125, 50)]):
            for x in range(-step, width + step, step):
                px = x - int((pan_x * spd) % step)
                th = int(65 + _hash01(73 + layer_idx, x) * h_max)
                d.polygon([(px, hy - th), (px - step * 0.65, hy + 10), (px + step * 0.65, hy + 10)], fill=col + (255,))

    # ------------------------------------------------------------------
    # LAYER 2: Optional Custom Style-Reference Panorama (Feathered into Horizon!)
    # ------------------------------------------------------------------
    if panorama_path and os.path.exists(panorama_path):
        pano = Image.open(panorama_path).convert("RGBA")
        band_h = int(hy * 0.88)
        scaled_w = max(width + 120, int(round(pano.width * (band_h / max(1, pano.height)))))
        pano = pano.resize((scaled_w, band_h), Image.Resampling.LANCZOS)
        crop_x = int(max(0, min(scaled_w - width, (scaled_w - width) * 0.5 + pan_x * 60)))
        patch = pano.crop((crop_x, 0, crop_x + width, band_h)).copy()
        # Feather top & bottom smoothly into sky/horizon fog so zero hard edge appears!
        mask = Image.new("L", (width, band_h), 255)
        md = ImageDraw.Draw(mask)
        top_f = int(band_h * 0.16)
        bot_f = int(band_h * 0.20)
        for y in range(top_f):
            md.line([(0, y), (width, y)], fill=int(255 * (y / max(1, top_f))))
        for y in range(band_h - bot_f, band_h):
            md.line([(0, y), (width, y)], fill=int(255 * ((band_h - y) / max(1, bot_f))))
        patch.putalpha(mask)
        img.paste(patch, (0, hy - band_h + 12), patch)

    # ------------------------------------------------------------------
    # LAYER 3: Seamless Perspective 3D Ground Plane + Distance Fog
    # ------------------------------------------------------------------
    ground_h = height - hy
    # Draw perspective horizontal depth strips from horizon down to bottom edge!
    rows = 28
    for r in range(rows):
        # Perspective z mapping (nonlinear spacing gives authentic 3D foreshortening!)
        f0 = (r / rows) ** 1.85
        f1 = ((r + 1) / rows) ** 1.85
        y0 = hy + int(f0 * ground_h)
        y1 = hy + int(f1 * ground_h) + 1
        if y1 <= y0:
            continue
        fog = max(0.0, 1.0 - (f0 * 2.1))
        base_col = cfg["floor_a"] if (r % 2 == 0) else cfg["floor_b"]
        col = _lerp_rgb(base_col, cfg["horizon"], fog * 0.85)
        d.rectangle((0, y0, width, y1), fill=col + (255,))

        # Perspective receding vertical tile columns + subtle Roblox studs!
        cols = 8
        spread = 0.35 + f1 * 2.4
        col_w = (width * spread) / cols
        for ci in range(-2, cols + 3):
            x0 = int(width * 0.5 + (ci - cols * 0.5) * col_w - (pan_x * 95 * f1) % max(1.0, col_w))
            x1 = int(x0 + col_w)
            if (ci + r) % 2 == 0:
                c2 = _lerp_rgb(cfg["floor_b"], cfg["horizon"], fog * 0.85)
                d.rectangle((x0, y0, x1, y1), fill=c2 + (255,))
            if r > 6 and cfg.get("stud"):
                sc = _lerp_rgb(cfg["stud"], cfg["horizon"], fog * 0.85)
                mx = (x0 + x1) // 2
                my = (y0 + y1) // 2
                rx = max(2, int(col_w * 0.14))
                ry = max(1, int((y1 - y0) * 0.22))
                d.ellipse((mx - rx, my - ry, mx + rx, my + ry), fill=sc + (210,))

    # Horizon atmospheric mist glow band (soft true alpha blend!)
    mist_h = int(height * 0.09)
    for dy in range(-mist_h, mist_h):
        alpha = int(165 * (1.0 - abs(dy) / mist_h) ** 1.9)
        d.line([(0, hy + dy), (width, hy + dy)], fill=cfg["horizon"] + (alpha,))

    # ------------------------------------------------------------------
    # LAYER 4: Living Deterministic Ambient Particles + Subtle Safe-Zone Scrim + Vignette
    # ------------------------------------------------------------------
    pkind, pcol, pcnt = cfg["particles"]
    for i in range(pcnt):
        bx = _hash01(503, i * 4) * width
        by = _hash01(503, i * 4 + 1) * height
        spd = 35 + _hash01(503, i * 4 + 2) * 90
        sz = 3 + int(_hash01(503, i * 4 + 3) * 6)
        if pkind == "petals":
            px = int((bx - t * spd * 0.65 + math.sin(t * 2 + i) * 24) % width)
            py = int((by + t * spd * 0.9) % height)
            d.ellipse((px - sz, py - sz // 2, px + sz, py + sz // 2), fill=pcol + (210,))
        elif pkind in ("embers", "sparkles"):
            px = int((bx + math.sin(t * 2.2 + i) * 18) % width)
            py = int((by - t * spd) % height)
            d.polygon([(px, py - sz), (px + sz, py), (px, py + sz), (px - sz, py)], fill=pcol + (225,))
        else:  # motes / fireflies
            px = int((bx + math.sin(t * 1.2 + i) * 28) % width)
            py = int((by + math.cos(t * 1.0 + i) * 22) % height)
            d.ellipse((px - sz, py - sz, px + sz, py + sz), fill=pcol + (165,))

    # Subtle bottom caption readability scrim + edge vignette
    vig = cfg["vignette"]
    scrim_top = int(height * 0.72)
    for y in range(scrim_top, height):
        a = int(135 * vig * ((y - scrim_top) / max(1, height - scrim_top)))
        d.line([(0, y), (width, y)], fill=(4, 6, 12, a))
    top_v = int(height * 0.14)
    for y in range(top_v):
        a = int(120 * vig * (1.0 - y / max(1, top_v)))
        d.line([(0, y), (width, y)], fill=(4, 6, 12, a))

    return img


def main():
    ap = argparse.ArgumentParser(description="Intelligent 3D Multi-Layer Background Generator")
    ap.add_argument("--preset", default="roblox_sunny_farm", choices=sorted(PRESETS.keys()))
    ap.add_argument("--width", type=int, default=1080)
    ap.add_argument("--height", type=int, default=1920)
    ap.add_argument("--time", type=float, default=1.5)
    ap.add_argument("--panorama", help="Optional style-reference panorama image to blend seamlessly")
    ap.add_argument("--out", help="Output PNG path")
    ap.add_argument("--demo-sheet", help="Render a 4-preset comparison contact sheet PNG")
    args = ap.parse_args()

    if args.demo_sheet:
        picks = ["roblox_sunny_farm", "roblox_royal_plaza", "gacha_golden_sanctuary", "crimson_horror_void"]
        sheet = Image.new("RGB", (360 * 4, 640), (10, 12, 18))
        for idx, pname in enumerate(picks):
            im = build_world_backdrop(pname, 360, 640, t=args.time, pan_x=0.35).convert("RGB")
            sheet.paste(im, (idx * 360, 0))
        os.makedirs(os.path.dirname(os.path.abspath(args.demo_sheet)), exist_ok=True)
        sheet.save(args.demo_sheet)
        print(f"[ok] Saved 4-preset background demo sheet -> {args.demo_sheet}")
        return

    out = args.out or f"bg-{args.preset}.png"
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    im = build_world_backdrop(args.preset, args.width, args.height, t=args.time, panorama_path=args.panorama)
    im.convert("RGB").save(out)
    print(f"[ok] Saved {args.width}x{args.height} '{args.preset}' backdrop -> {out}")


if __name__ == "__main__":
    main()
