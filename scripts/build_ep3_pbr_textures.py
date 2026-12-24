#!/usr/bin/env python3
"""
Pure-Python + Pillow Painted Clothing/Armor PBR Texture & Halo Hair Sheen Generator
===================================================================================
Zero numpy dependency — runs identically on Android Termux and GitHub Actions!
Saves 5 crisp tailored PBR garment sets (`_col`, `_rgh`, `_nrm`, `_ao`) + 5
UGC-style anisotropic anime halo hair textures into:
  projects/carry-my-bags-ep3-red-gate/assets/textures/pbr/
"""
import math
import os
import random
from PIL import Image, ImageDraw, ImageFilter

REPO_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT_DIR = os.path.join(REPO_ROOT, "projects", "carry-my-bags-ep3-red-gate", "assets", "textures", "pbr")
os.makedirs(OUT_DIR, exist_ok=True)
S = 512


def fbm_gray(rng, size=S):
    """Multi-octave periodic-ish noise via Pillow bicubic upsampling."""
    acc = [0.0] * (size * size)
    for freq, amp in ((8, 0.45), (16, 0.25), (32, 0.16), (64, 0.10), (128, 0.04)):
        small = Image.new("L", (freq, freq))
        small.putdata([rng.randrange(256) for _ in range(freq * freq)])
        up = list(small.resize((size, size), Image.Resampling.BICUBIC).getdata())
        for i, v in enumerate(up):
            acc[i] += (v / 255.0) * amp
    lo, hi = min(acc), max(acc)
    span = max(1e-6, hi - lo)
    return [(v - lo) / span for v in acc]


def height_img_to_normal(h_img, strength=3.0):
    px = h_img.load()
    w, h = h_img.size
    out = Image.new("RGB", (w, h))
    op = out.load()
    for y in range(h):
        ym = (y - 1) % h
        yp = (y + 1) % h
        for x in range(w):
            xm = (x - 1) % w
            xp = (x + 1) % w
            dx = ((px[xp, y] - px[xm, y]) / 255.0) * strength
            dy = ((px[x, yp] - px[x, ym]) / 255.0) * strength
            nx, ny, nz = -dx, dy, 1.0
            ln = math.sqrt(nx * nx + ny * ny + nz * nz) + 1e-8
            op[x, y] = (
                int(max(0, min(255, ((nx / ln) * 0.5 + 0.5) * 255))),
                int(max(0, min(255, ((ny / ln) * 0.5 + 0.5) * 255))),
                int(max(0, min(255, ((nz / ln) * 0.5 + 0.5) * 255))),
            )
    return out


def make_garment_pbr(name, base_rgb, trim_rgb, accent_rgb, stitch_rgb, metallic_style=False, seed=42):
    rng = random.Random(seed)
    n = fbm_gray(rng, S)
    col_data, h_data, r_data, ao_data = [], [], [], []
    r_base = 96.0 if metallic_style else 188.0

    for y in range(S):
        yf = y / float(S)
        sy = math.sin(yf * 256.0 * math.pi)
        fold_y = 0.08 * math.sin(yf * 9.0 * math.pi)
        row_off = y * S
        for x in range(S):
            xf = x / float(S)
            nv = n[row_off + x]
            if metallic_style:
                brushed = 0.5 + 0.5 * math.sin((xf * 180.0 + nv * 2.5) * math.pi) * 0.16
                hv = max(0.0, min(1.0, 0.48 + (nv - 0.5) * 0.28 + (brushed - 0.5) * 0.08))
            else:
                weave = 0.5 + 0.22 * math.sin(xf * 256.0 * math.pi) * sy
                fold = fold_y + 0.05 * math.cos(xf * 6.0 * math.pi + nv * 1.4)
                hv = max(0.0, min(1.0, 0.50 + (nv - 0.5) * 0.18 + (weave - 0.5) * 0.14 + fold))
            shade = 0.86 + 0.28 * hv
            col_data.append((
                int(max(0, min(255, base_rgb[0] * shade))),
                int(max(0, min(255, base_rgb[1] * shade))),
                int(max(0, min(255, base_rgb[2] * shade))),
            ))
            h_data.append(int(hv * 255))
            r_data.append(int(max(28, min(240, r_base + (nv - 0.5) * 48))))
            ao_data.append(int(max(120, min(255, 226 + (hv - 0.5) * 58))))

    col_im = Image.new("RGB", (S, S)); col_im.putdata(col_data)
    h_im = Image.new("L", (S, S)); h_im.putdata(h_data)
    r_im = Image.new("L", (S, S)); r_im.putdata(r_data)
    ao_im = Image.new("L", (S, S)); ao_im.putdata(ao_data)

    cd, hd, rd, aod = ImageDraw.Draw(col_im), ImageDraw.Draw(h_im), ImageDraw.Draw(r_im), ImageDraw.Draw(ao_im)

    # Center placket / armor seam + accent line
    cd.rectangle((S // 2 - 22, 0, S // 2 + 22, S), fill=trim_rgb)
    cd.line([(S // 2, 0), (S // 2, S)], fill=accent_rgb, width=8)
    hd.rectangle((S // 2 - 22, 0, S // 2 + 22, S), fill=176)
    hd.line([(S // 2, 0), (S // 2, S)], fill=92, width=10)
    rd.rectangle((S // 2 - 22, 0, S // 2 + 22, S), fill=88 if metallic_style else 155)
    aod.line([(S // 2 - 26, 0), (S // 2 - 26, S)], fill=150, width=10)
    aod.line([(S // 2 + 26, 0), (S // 2 + 26, S)], fill=150, width=10)

    # Waist hem + chest yoke bands + stitched seams
    for by in (128, 396):
        cd.rectangle((0, by - 12, S, by + 12), fill=trim_rgb)
        hd.rectangle((0, by - 12, S, by + 12), fill=185)
        aod.rectangle((0, by + 12, S, by + 24), fill=142)
        for sx in range(14, S, 24):
            cd.line([(sx, by - 20), (sx + 10, by - 20)], fill=stitch_rgb, width=3)
            cd.line([(sx, by + 20), (sx + 10, by + 20)], fill=stitch_rgb, width=3)

    # Subtle battle scratches / fabric creases & rivets
    for _ in range(18):
        rx = rng.randint(24, S - 24)
        ry = rng.randint(24, S - 24)
        ln = rng.randint(18, 56)
        ang = rng.uniform(-0.8, 0.8)
        ex = int(rx + ln * math.cos(ang))
        ey = int(ry + ln * math.sin(ang))
        if metallic_style:
            cd.line([(rx, ry), (ex, ey)], fill=tuple(min(255, c + 42) for c in base_rgb), width=2)
            hd.line([(rx, ry), (ex, ey)], fill=72, width=2)
            rd.line([(rx, ry), (ex, ey)], fill=48, width=2)
        else:
            cd.line([(rx, ry), (ex, ey)], fill=tuple(max(0, c - 18) for c in base_rgb), width=4)
            hd.line([(rx, ry), (ex, ey)], fill=104, width=4)

    for rx in (44, S - 44):
        for ry in (128, 396):
            cd.ellipse((rx - 9, ry - 9, rx + 9, ry + 9), fill=accent_rgb, outline=(24, 24, 30), width=2)
            hd.ellipse((rx - 9, ry - 9, rx + 9, ry + 9), fill=232)
            rd.ellipse((rx - 9, ry - 9, rx + 9, ry + 9), fill=46)

    nrm_im = height_img_to_normal(h_im.filter(ImageFilter.GaussianBlur(radius=1.2)), strength=3.2)

    col_im.save(os.path.join(OUT_DIR, f"{name}_col.png"))
    r_im.save(os.path.join(OUT_DIR, f"{name}_rgh.png"))
    ao_im.filter(ImageFilter.GaussianBlur(radius=1.5)).save(os.path.join(OUT_DIR, f"{name}_ao.png"))
    nrm_im.save(os.path.join(OUT_DIR, f"{name}_nrm.png"))
    print(f"  [PBR] {name} (col/rgh/ao/nrm)", flush=True)


def make_hair_halo_texture(name, base_rgb, hi_rgb, dark_rgb):
    data = []
    for y in range(S):
        yf = y / float(S)
        shade = 0.72 + 0.32 * math.sin(yf * math.pi)
        for x in range(S):
            xf = x / float(S)
            strands = 0.5 + 0.30 * math.sin(xf * 74.0 * math.pi) + 0.20 * math.sin(xf * 168.0 * math.pi + 1.3)
            band = 0.39 + 0.032 * math.sin(xf * 12.0 * math.pi)
            halo = math.exp(-(((yf - band) / 0.075) ** 2)) * (0.62 + 0.38 * strands)
            c0 = (dark_rgb[0] * (1 - strands) + base_rgb[0] * strands) * shade
            c1 = (dark_rgb[1] * (1 - strands) + base_rgb[1] * strands) * shade
            c2 = (dark_rgb[2] * (1 - strands) + base_rgb[2] * strands) * shade
            data.append((
                int(max(0, min(255, c0 * (1 - halo * 0.75) + hi_rgb[0] * halo * 0.88))),
                int(max(0, min(255, c1 * (1 - halo * 0.75) + hi_rgb[1] * halo * 0.88))),
                int(max(0, min(255, c2 * (1 - halo * 0.75) + hi_rgb[2] * halo * 0.88))),
            ))
    im = Image.new("RGB", (S, S))
    im.putdata(data)
    im.save(os.path.join(OUT_DIR, f"hair_{name}_halo.png"))
    print(f"  [HAIR] hair_{name}_halo.png", flush=True)


def main():
    make_garment_pbr("gary_earth_jacket",   (66, 78, 94),   (44, 52, 66),   (56, 189, 248),  (118, 134, 156), metallic_style=False, seed=11)
    make_garment_pbr("briggs_hunter_armor", (28, 38, 62),   (18, 24, 42),   (238, 192, 68),  (98, 118, 152),  metallic_style=True,  seed=22)
    make_garment_pbr("squad_tank_armor",    (68, 76, 92),   (40, 46, 58),   (196, 208, 226), (138, 152, 174), metallic_style=True,  seed=33)
    make_garment_pbr("squad_archer_coat",   (42, 74, 54),   (64, 44, 28),   (218, 168, 76),  (124, 148, 118), metallic_style=False, seed=44)
    make_garment_pbr("squad_rogue_garb",    (42, 34, 56),   (26, 20, 36),   (168, 108, 232), (104, 86, 128),  metallic_style=False, seed=55)

    make_hair_halo_texture("blonde",   (232, 186, 68),  (255, 242, 182), (168, 118, 28))
    make_hair_halo_texture("brown",    (82, 54, 40),    (176, 128, 94),  (40, 24, 16))
    make_hair_halo_texture("charcoal", (44, 48, 60),    (128, 138, 162), (20, 22, 30))
    make_hair_halo_texture("auburn",   (118, 52, 38),   (214, 132, 92),  (58, 24, 18))
    make_hair_halo_texture("silver",   (196, 204, 222), (248, 250, 255), (118, 126, 148))
    print(f"[PBR KIT DONE] Saved 5 garment PBR sets + 5 halo hair textures -> {OUT_DIR}", flush=True)


if __name__ == "__main__":
    main()
