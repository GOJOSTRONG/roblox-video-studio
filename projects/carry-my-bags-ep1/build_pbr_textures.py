#!/usr/bin/env python3
"""
Procedural PBR Texture Atlas (16 sets = 64 maps), 24 Bold-Ink Elseworld Anime Faces &
5 Crisp Diegetic Holographic System Decals for 'Carry My Bags — Episode 1: The Mount Hua War'.
100% pure Python + Pillow (zero numpy), deterministic.
"""
import math
import os
import random
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageChops

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
TEX_DIR = os.path.join(PROJ_DIR, "assets", "textures")
PBR_DIR = os.path.join(TEX_DIR, "pbr")
FACE_DIR = os.path.join(TEX_DIR, "faces")
DECAL_DIR = os.path.join(TEX_DIR, "decals")
QC_DIR = os.path.join(PROJ_DIR, "qc")
for d in (PBR_DIR, FACE_DIR, DECAL_DIR, QC_DIR):
    os.makedirs(d, exist_ok=True)


def tile_noise(size, seed, scale=16, octaves=3):
    rng = random.Random(seed)
    acc = [0.0] * (size * size)
    amp = 1.0
    total_amp = 0.0
    for oct_i in range(octaves):
        grid = max(4, (size // scale) * (1 << oct_i))
        vals = [rng.randint(0, 255) for _ in range(grid * grid)]
        small = Image.new("L", (grid, grid))
        small.putdata(vals)
        pad = Image.new("L", (grid + 2, grid + 2))
        pad.paste(small, (1, 1))
        pad.paste(small.crop((grid - 1, 0, grid, grid)), (0, 1))
        pad.paste(small.crop((0, 0, 1, grid)), (grid + 1, 1))
        pad.paste(pad.crop((0, grid, grid + 2, grid + 1)), (0, 0))
        pad.paste(pad.crop((0, 1, grid + 2, 2)), (0, grid + 1))
        up = pad.resize((size + int(2 * size / grid), size + int(2 * size / grid)), Image.Resampling.BICUBIC)
        off = int(size / grid)
        crop = up.crop((off, off, off + size, off + size))
        px = crop.tobytes()
        for i in range(size * size):
            acc[i] += px[i] * amp
        total_amp += amp
        amp *= 0.5
    out = bytes(max(0, min(255, int(v / total_amp))) for v in acc)
    img = Image.new("L", (size, size))
    img.frombytes(out)
    return img


def height_to_normal(height_img, strength=3.4):
    w, h = height_img.size
    px = height_img.tobytes()
    out = bytearray(w * h * 3)
    idx = 0
    for y in range(h):
        ym = ((y - 1) % h) * w
        yc = y * w
        yp = ((y + 1) % h) * w
        for x in range(w):
            xm = (x - 1) % w
            xp = (x + 1) % w
            tl, tc, tr = px[ym + xm], px[ym + x], px[ym + xp]
            ml, mr = px[yc + xm], px[yc + xp]
            bl, bc, br = px[yp + xm], px[yp + x], px[yp + xp]
            dx = ((tr + 2 * mr + br) - (tl + 2 * ml + bl)) / 1020.0 * strength
            dy = ((bl + 2 * bc + br) - (tl + 2 * tc + tr)) / 1020.0 * strength
            nx, ny, nz = -dx, -dy, 1.0
            inv = 1.0 / math.sqrt(nx * nx + ny * ny + nz * nz)
            out[idx] = max(0, min(255, int((nx * inv * 0.5 + 0.5) * 255)))
            out[idx + 1] = max(0, min(255, int((ny * inv * 0.5 + 0.5) * 255)))
            out[idx + 2] = max(0, min(255, int((nz * inv * 0.5 + 0.5) * 255)))
            idx += 3
    return Image.frombytes("RGB", (w, h), bytes(out))


def height_to_ao(height_img, contrast=1.40):
    blur = height_img.filter(ImageFilter.GaussianBlur(radius=4))
    hp = height_img.tobytes()
    bp = blur.tobytes()
    out = bytearray(len(hp))
    for i in range(len(hp)):
        diff = (hp[i] - bp[i]) * contrast
        base = 172 + hp[i] * 0.34 + diff * 1.18
        out[i] = max(30, min(255, int(base)))
    img = Image.new("L", height_img.size)
    img.frombytes(bytes(out))
    return img


def colorize_from_noise(noise_img, c_dark, c_light):
    px = noise_img.tobytes()
    out = bytearray(len(px) * 3)
    dr, dg, db = c_dark
    lr, lg, lb = c_light
    j = 0
    for v in px:
        t = v / 255.0
        out[j] = int(dr + (lr - dr) * t)
        out[j + 1] = int(dg + (lg - dg) * t)
        out[j + 2] = int(db + (lb - db) * t)
        j += 3
    return Image.frombytes("RGB", noise_img.size, bytes(out))


def save_pbr_set(name, col_img, height_img, rgh_img, normal_strength=3.4):
    nrm = height_to_normal(height_img, strength=normal_strength)
    ao = height_to_ao(height_img)
    col_512 = col_img.resize((512, 512), Image.Resampling.BICUBIC)
    nrm.resize((512, 512), Image.Resampling.BICUBIC).save(os.path.join(PBR_DIR, f"{name}_nrm.png"), optimize=True)
    rgh_img.resize((512, 512), Image.Resampling.BICUBIC).save(os.path.join(PBR_DIR, f"{name}_rgh.png"), optimize=True)
    ao.resize((512, 512), Image.Resampling.BICUBIC).save(os.path.join(PBR_DIR, f"{name}_ao.png"), optimize=True)
    col_512.save(os.path.join(PBR_DIR, f"{name}_col.png"), optimize=True)
    return col_512


def build_all_pbr():
    S = 256
    previews = []

    # 1. dungeon_stone
    h = Image.new("L", (S, S), 34)
    col = Image.new("RGB", (S, S), (20, 26, 35))
    d, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    rng = random.Random(101)
    for r in range(8):
        y0, bw = r * 32, 64
        off = 32 if (r % 2) else 0
        for c in range(-1, 5):
            x0 = c * bw + off
            d.rounded_rectangle([x0 + 3, y0 + 3, x0 + bw - 3, y0 + 29], radius=4, fill=rng.randint(170, 228))
            tone = rng.randint(48, 78)
            dc.rounded_rectangle([x0 + 3, y0 + 3, x0 + bw - 3, y0 + 29], radius=4, fill=(tone - 5, tone + 2, tone + 14))
    n1 = tile_noise(S, 102, scale=14, octaves=4)
    h = ImageChops.add(h, n1, scale=2, offset=-40).filter(ImageFilter.GaussianBlur(0.75))
    rgh = Image.eval(n1, lambda v: max(85, min(235, int(175 + (v - 128) * 0.28))))
    previews.append(("dungeon_stone", save_pbr_set("dungeon_stone", col, h, rgh, 4.4)))

    # 2. mud_puddle
    n = tile_noise(S, 201, scale=26, octaves=4)
    h_px, c_px, r_px = bytearray(S * S), bytearray(S * S * 3), bytearray(S * S)
    for i, v in enumerate(n.tobytes()):
        if v < 118:
            h_px[i] = 70; c_px[3*i:3*i+3] = bytes((16, 25, 36)); r_px[i] = 14
        else:
            t = (v - 118) / 137.0
            h_px[i] = int(80 + t * 165)
            c_px[3*i:3*i+3] = bytes((int(42 + t*34), int(34 + t*26), int(28 + t*20)))
            r_px[i] = int(165 + t * 75)
    previews.append(("mud_puddle", save_pbr_set("mud_puddle", Image.frombytes("RGB", (S, S), bytes(c_px)),
        Image.frombytes("L", (S, S), bytes(h_px)).filter(ImageFilter.GaussianBlur(0.9)),
        Image.frombytes("L", (S, S), bytes(r_px)), 3.8)))

    # 3. office_tile
    h = Image.new("L", (S, S), 218)
    n = tile_noise(S, 401, scale=8, octaves=3)
    col = ImageChops.blend(Image.new("RGB", (S, S), (214, 220, 226)), colorize_from_noise(n, (186, 192, 200), (236, 240, 244)), 0.42)
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    for k in range(0, S, 64):
        dh.line([(k, 0), (k, S)], fill=62, width=3); dh.line([(0, k), (S, k)], fill=62, width=3)
        dc.line([(k, 0), (k, S)], fill=(116, 124, 134), width=2); dc.line([(0, k), (S, k)], fill=(116, 124, 134), width=2)
    previews.append(("office_tile", save_pbr_set("office_tile", col, h, Image.eval(h, lambda v: 42 if v > 150 else 192), 2.4)))

    # 4. alley_brick
    h, col = Image.new("L", (S, S), 38), Image.new("RGB", (S, S), (26, 28, 35))
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    rng = random.Random(501)
    for row in range(16):
        y0, off = row * 16, 21 if (row % 2) else 0
        for c in range(-1, 8):
            x0 = c * 42 + off
            dh.rectangle([x0+2, y0+2, x0+40, y0+14], fill=rng.randint(172, 226))
            rc = rng.randint(58, 90)
            dc.rectangle([x0+2, y0+2, x0+40, y0+14], fill=(rc, int(rc*0.66), int(rc*0.60)))
    n = tile_noise(S, 502, scale=14, octaves=3)
    wet = tile_noise(S, 503, scale=32, octaves=2).resize((S, S*2)).crop((0, 0, S, S))
    col = ImageChops.multiply(col, colorize_from_noise(n, (138, 148, 168), (255, 255, 255)))
    previews.append(("alley_brick", save_pbr_set("alley_brick", col, h.filter(ImageFilter.GaussianBlur(0.6)),
        Image.eval(wet, lambda v: max(28, min(195, int(155 - v * 0.52)))), 4.0)))

    # 5. noble_wood
    grain = tile_noise(S, 601, scale=10, octaves=3).resize((S*3, S)).crop((0, 0, S, S))
    col = colorize_from_noise(grain, (52, 23, 13), (122, 65, 36))
    h = grain.copy()
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    for x in (0, 64, 128, 192):
        dh.line([(x, 0), (x, S)], fill=36, width=3); dc.line([(x, 0), (x, S)], fill=(28, 13, 7), width=2)
    previews.append(("noble_wood", save_pbr_set("noble_wood", col, h, Image.eval(grain, lambda v: max(66, min(172, int(112 + (v-128)*0.3)))), 2.8)))

    # 6. noble_silk (crimson-gold Mount Hua prince silk)
    n = tile_noise(S, 701, scale=8, octaves=2)
    col = colorize_from_noise(n, (162, 34, 42), (218, 66, 74))
    h = Image.new("L", (S, S), 140)
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    for y in range(16, S, 32):
        for x in range(16, S, 32):
            dh.ellipse([x-10, y-10, x+10, y+10], outline=212, width=2)
            dc.ellipse([x-10, y-10, x+10, y+10], outline=(238, 194, 102), width=2)
    previews.append(("noble_silk", save_pbr_set("noble_silk", col, h.filter(ImageFilter.GaussianBlur(0.8)), Image.new("L", (S, S), 92), 1.9)))

    # 7. mount_hua_jade (sacred white-jade Mount Hua flagstones with subtle blossom-gold mortar!)
    h, col = Image.new("L", (S, S), 48), Image.new("RGB", (S, S), (66, 72, 82))
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    rng = random.Random(751)
    for r in range(4):
        for c in range(4):
            x0, y0 = c * 64, r * 64
            dh.rounded_rectangle([x0+3, y0+3, x0+61, y0+61], radius=4, fill=rng.randint(188, 234))
            g = rng.randint(158, 192)
            dc.rounded_rectangle([x0+3, y0+3, x0+61, y0+61], radius=4, fill=(g, g+6, g+10))
    n = tile_noise(S, 752, scale=14, octaves=4)
    col = ImageChops.multiply(col, colorize_from_noise(n, (186, 192, 200), (255, 255, 255)))
    previews.append(("mount_hua_jade", save_pbr_set("mount_hua_jade", col, h, Image.eval(n, lambda v: max(95, min(200, int(138 + (v-128)*0.3)))), 3.0)))

    # 8. courtyard_stone
    h, col = Image.new("L", (S, S), 44), Image.new("RGB", (S, S), (42, 45, 50))
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    rng = random.Random(801)
    for r in range(4):
        for c in range(4):
            x0, y0 = c * 64, r * 64
            dh.rounded_rectangle([x0+3, y0+3, x0+61, y0+61], radius=3, fill=rng.randint(184, 228))
            g = rng.randint(108, 138)
            dc.rounded_rectangle([x0+3, y0+3, x0+61, y0+61], radius=3, fill=(g, g+2, g+5))
    n = tile_noise(S, 802, scale=12, octaves=4)
    col = ImageChops.multiply(col, colorize_from_noise(n, (172, 176, 184), (255, 255, 255)))
    previews.append(("courtyard_stone", save_pbr_set("courtyard_stone", col, h, Image.eval(n, lambda v: max(135, min(232, int(182 + (v-128)*0.35)))), 3.4)))

    # 9. red_pillar_lacquer
    g = tile_noise(S, 901, scale=16, octaves=3).resize((S, S*3)).crop((0, 0, S, S))
    previews.append(("red_pillar_lacquer", save_pbr_set("red_pillar_lacquer", colorize_from_noise(g, (118, 22, 22), (178, 38, 34)), g,
        Image.eval(g, lambda v: max(42, min(118, int(68 + (v-128)*0.24)))), 1.6)))

    # 10. roof_tile
    h, col = Image.new("L", (S, S), 62), Image.new("RGB", (S, S), (38, 42, 50))
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    for row in range(8):
        y0 = row * 32
        for c in range(8):
            x0 = c * 32
            dh.pieslice([x0, y0-10, x0+32, y0+34], 0, 180, fill=214)
            dc.pieslice([x0, y0-10, x0+32, y0+34], 0, 180, fill=(72, 82, 98))
            dc.arc([x0, y0-10, x0+32, y0+34], 0, 180, fill=(32, 38, 46), width=2)
    previews.append(("roof_tile", save_pbr_set("roof_tile", col, h.filter(ImageFilter.GaussianBlur(0.8)), Image.new("L", (S, S), 140), 4.5)))

    # 11. cliff_granite
    n = tile_noise(S, 1101, scale=18, octaves=4)
    previews.append(("cliff_granite", save_pbr_set("cliff_granite", colorize_from_noise(n, (58, 56, 62), (152, 146, 140)), n,
        Image.eval(n, lambda v: max(158, min(245, int(208 + (v-128)*0.25)))), 5.4)))

    # 12. plum_bark (gnarled dark ancient Mount Hua plum tree bark)
    b = tile_noise(S, 1150, scale=12, octaves=4).resize((S, S*3)).crop((0, 0, S, S))
    previews.append(("plum_bark", save_pbr_set("plum_bark", colorize_from_noise(b, (34, 22, 20), (88, 60, 52)), b,
        Image.eval(b, lambda v: max(170, min(248, int(212 + (v-128)*0.22)))), 4.8)))

    # 13. pack_canvas
    h, col = Image.new("L", (S, S), 128), Image.new("RGB", (S, S), (78, 74, 64))
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    for y in range(0, S, 8):
        for x in range(0, S, 8):
            alt = ((x//8) + (y//8)) % 2
            dh.rectangle([x, y, x+7, y+7], fill=178 if alt else 96)
            dc.rectangle([x, y, x+7, y+7], fill=(86, 82, 70) if alt else (66, 63, 54))
    n = tile_noise(S, 1301, scale=16, octaves=3)
    col = ImageChops.multiply(col, colorize_from_noise(n, (195, 192, 186), (255, 255, 255)))
    previews.append(("pack_canvas", save_pbr_set("pack_canvas", col, h.filter(ImageFilter.GaussianBlur(0.6)), Image.new("L", (S, S), 218), 2.8)))

    # 14. capsule_steel
    streak = tile_noise(S, 1401, scale=12, octaves=3).resize((S, S*3)).crop((0, 0, S, S))
    col = colorize_from_noise(streak, (46, 52, 62), (90, 98, 112))
    h = streak.copy()
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    rng = random.Random(1402)
    for _ in range(14):
        x0, y0 = rng.randint(0, S), rng.randint(0, S)
        x1, y1 = x0 + rng.randint(-36, 36), y0 + rng.randint(-12, 12)
        dh.line([(x0, y0), (x1, y1)], fill=225, width=1); dc.line([(x0, y0), (x1, y1)], fill=(128, 136, 148), width=1)
    previews.append(("capsule_steel", save_pbr_set("capsule_steel", col, h, Image.eval(streak, lambda v: max(70, min(205, int(145 - (v-128)*0.45)))), 2.2)))

    # 15. mountain_pass_rock (scorched battlefield cliff rock for 1,000-vs-200 Mount Hua War)
    n = tile_noise(S, 1501, scale=16, octaves=4)
    previews.append(("mountain_pass_rock", save_pbr_set("mountain_pass_rock", colorize_from_noise(n, (42, 34, 34), (118, 98, 92)), n,
        Image.eval(n, lambda v: max(155, min(244, int(205 + (v-128)*0.28)))), 5.2)))

    # 16. wet_cave_rock
    n = tile_noise(S, 301, scale=16, octaves=4)
    streaks = tile_noise(S, 302, scale=44, octaves=2).resize((S, S*2)).crop((0, 0, S, S))
    h = ImageChops.blend(n, streaks, 0.36)
    previews.append(("wet_cave_rock", save_pbr_set("wet_cave_rock", colorize_from_noise(h, (18, 24, 34), (72, 82, 98)), h,
        Image.eval(streaks, lambda v: max(32, min(220, int(210 - v*0.68)))), 5.0)))

    return previews


def draw_anime_face(
    filename,
    iris_rgb=(54, 72, 98),
    eye_open=1.0,
    pupil_scale=1.0,
    brow_mode="neutral",
    mouth_mode="flat",
    tired_lines=False,
    cheek_bruise=False,
    sweat_drop=False,
    gold_glint=False,
    cyan_glint=False,
    white_beard=False,
    gaze_dx=0,
    gaze_dy=0,
):
    W = 512
    img = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    ink = (20, 17, 23, 255)
    eye_y, eye_dx, ew = 248, 96, 56
    eh = max(18, int(52 * eye_open))

    d.polygon([(256, 268), (249, 296), (261, 296)], fill=(0, 0, 0, 34))
    if tired_lines:
        for s in (-1, 1):
            cx = 256 + s * eye_dx
            d.arc([cx - 48, eye_y + eh - 4, cx + 48, eye_y + eh + 28], 12, 168, fill=(46, 36, 52, 128), width=5)
    if cheek_bruise:
        d.line([(330, 300), (386, 318)], fill=(156, 34, 34, 215), width=6)
        d.line([(342, 316), (376, 328)], fill=(156, 34, 34, 170), width=4)

    if brow_mode in ("closed", "blink", "serene"):
        for s in (-1, 1):
            cx = 256 + s * eye_dx
            if brow_mode in ("closed", "serene"):
                d.arc([cx - 52, eye_y - 10, cx + 52, eye_y + 38], 15, 165, fill=ink, width=11)
            else:
                d.line([(cx - 50, eye_y + 6), (cx, eye_y + 12), (cx + 50, eye_y + 6)], fill=ink, width=12, joint="curve")
    elif brow_mode == "flinch":
        for s in (-1, 1):
            cx = 256 + s * eye_dx
            if s < 0:
                d.line([(cx - 46, eye_y - 22), (cx + 42, eye_y + 4), (cx - 46, eye_y + 28)], fill=ink, width=12, joint="curve")
            else:
                d.line([(cx + 46, eye_y - 22), (cx - 42, eye_y + 4), (cx + 46, eye_y + 28)], fill=ink, width=12, joint="curve")
    else:
        for s in (-1, 1):
            cx = 256 + s * eye_dx
            d.rounded_rectangle([cx - ew, eye_y - eh, cx + ew, eye_y + eh], radius=max(10, eh // 2), fill=(250, 250, 255, 255))
            d.rounded_rectangle([cx - ew + 4, eye_y - eh + 2, cx + ew - 4, eye_y - int(eh * 0.28)], radius=8, fill=(214, 218, 232, 255))
            ir_r = max(12, int(min(ew * 0.62, eh * 0.88) * pupil_scale))
            ir_x, ir_y = cx + gaze_dx, eye_y + int(eh * 0.06) + gaze_dy
            r0, g0, b0 = iris_rgb
            d.ellipse([ir_x - ir_r, ir_y - ir_r, ir_x + ir_r, ir_y + ir_r], fill=(r0, g0, b0, 255), outline=ink, width=4)
            lc_r = max(7, int(ir_r * 0.72))
            d.chord([ir_x - lc_r, ir_y - lc_r + 6, ir_x + lc_r, ir_y + lc_r + 2], 15, 165,
                    fill=(min(255, r0 + 58), min(255, g0 + 62), min(255, b0 + 72), 255))
            pr = max(5, int(ir_r * (0.40 if (gold_glint or cyan_glint) else 0.46)))
            p_col = (255, 214, 72, 255) if gold_glint else ((86, 236, 255, 255) if cyan_glint else (16, 14, 20, 255))
            d.ellipse([ir_x - pr, ir_y - pr, ir_x + pr, ir_y + pr], fill=p_col)
            sp1 = max(5, int(ir_r * 0.28))
            d.ellipse([ir_x - ir_r*0.55 - sp1*0.5, ir_y - ir_r*0.55 - sp1*0.5, ir_x - ir_r*0.55 + sp1*0.8, ir_y - ir_r*0.55 + sp1*0.8], fill=(255, 255, 255, 255))
            d.line([(cx - ew - 4, eye_y - eh + 4), (cx - ew*0.3, eye_y - eh - 4), (cx + ew*0.3, eye_y - eh - 4), (cx + ew + 4, eye_y - eh + 4)], fill=ink, width=13, joint="curve")
            d.line([(cx - ew + 10, eye_y + eh + 2), (cx + ew - 10, eye_y + eh + 2)], fill=ink, width=5)

    by = eye_y - eh - 34
    for s in (-1, 1):
        cx = 256 + s * eye_dx
        x_in, x_out = cx - s * 54, cx + s * 58
        if brow_mode == "tired":
            pts = [(x_in, by + 10), (cx, by + 4), (x_out, by + 16)]
        elif brow_mode == "fierce":
            pts = [(x_in, by + 26), (cx, by + 6), (x_out, by - 12)]
        elif brow_mode in ("shock", "blink"):
            pts = [(x_in, by - 18), (cx, by - 26), (x_out, by - 10)]
        elif brow_mode == "dread":
            pts = [(x_in, by - 18), (cx, by - 6), (x_out, by + 12)]
        elif brow_mode == "smirk":
            pts = [(x_in, by + (12 if s < 0 else 4)), (cx, by + (5 if s < 0 else -4)), (x_out, by + (10 if s < 0 else 2))]
        elif brow_mode == "soften":
            pts = [(x_in, by + 4), (cx, by + 0), (x_out, by + 10)]
        elif brow_mode == "arrogant":
            pts = [(x_in, by + (22 if s > 0 else 10)), (cx, by + (-2 if s > 0 else 0)), (x_out, by + (-16 if s > 0 else -4))]
        elif brow_mode in ("wise", "serene"):
            pts = [(x_in, by + 4), (cx, by - 6), (x_out, by + 6)]
        else:
            pts = [(x_in, by + 6), (cx, by + 2), (x_out, by + 8)]
        bcol = (236, 238, 244, 255) if white_beard else ink
        d.line(pts, fill=bcol, width=15 if white_beard else 13, joint="curve")

    if sweat_drop:
        d.polygon([(396, 178), (382, 214), (410, 214)], fill=(170, 224, 255, 235))
        d.ellipse([382, 200, 410, 228], fill=(170, 224, 255, 235), outline=ink, width=3)

    my = 368
    if mouth_mode == "flat":
        d.line([(218, my), (294, my - 2)], fill=ink, width=9)
    elif mouth_mode == "frown":
        d.arc([212, my - 4, 300, my + 42], 198, 342, fill=ink, width=9)
    elif mouth_mode == "calm":
        d.line([(224, my), (288, my)], fill=ink, width=8)
    elif mouth_mode == "soften":
        d.line([(222, my + 2), (256, my + 4), (292, my - 4)], fill=ink, width=8, joint="curve")
    elif mouth_mode == "smirk":
        d.line([(220, my + 4), (258, my + 3), (300, my - 10)], fill=ink, width=9, joint="curve")
    elif mouth_mode == "sneer":
        d.line([(216, my + 8), (262, my + 2), (312, my - 18)], fill=ink, width=10, joint="curve")
    elif mouth_mode == "gasp":
        d.ellipse([226, my - 18, 286, my + 30], fill=(112, 30, 38, 255), outline=ink, width=8)
    elif mouth_mode == "grit":
        d.rounded_rectangle([206, my - 14, 306, my + 24], radius=10, fill=(252, 252, 255, 255), outline=ink, width=8)
        d.line([(212, my + 5), (300, my + 5)], fill=ink, width=5)
    elif mouth_mode == "laugh":
        d.chord([196, my - 30, 316, my + 44], 0, 180, fill=(138, 34, 44, 255), outline=ink, width=8)
        d.rectangle([206, my + 4, 306, my + 16], fill=(252, 252, 255, 255))
        d.line([(196, my + 6), (316, my + 6)], fill=ink, width=7)
    elif mouth_mode == "terror":
        d.rounded_rectangle([210, my - 14, 302, my + 42], radius=16, fill=(76, 22, 32, 255), outline=ink, width=9)
        d.rectangle([222, my - 10, 290, my + 2], fill=(250, 250, 255, 255))

    if white_beard:
        d.polygon([(192, 354), (256, 336), (320, 354), (302, 382), (256, 366), (210, 382)],
                  fill=(238, 240, 246, 255), outline=(145, 152, 165, 255))
        d.polygon([(214, 388), (298, 388), (274, 478), (256, 496), (238, 478)],
                  fill=(232, 235, 244, 255), outline=(145, 152, 165, 255))

    img.save(os.path.join(FACE_DIR, filename), optimize=True)
    return img


def build_all_faces():
    specs = [
        ("hero_tired.png",        dict(iris_rgb=(46, 62, 84), eye_open=0.76, brow_mode="tired",    mouth_mode="flat",   tired_lines=True)),
        ("hero_stoic.png",        dict(iris_rgb=(42, 58, 82), eye_open=0.78, brow_mode="fierce",   mouth_mode="frown",  tired_lines=True)),
        ("hero_shock.png",        dict(iris_rgb=(46, 68, 96), eye_open=1.12, pupil_scale=0.68, brow_mode="shock", mouth_mode="gasp")),
        ("hero_grit.png",         dict(iris_rgb=(54, 72, 98), eye_open=0.84, brow_mode="fierce",   mouth_mode="grit",   cheek_bruise=True, sweat_drop=True)),
        ("hero_calm.png",         dict(iris_rgb=(58, 78, 108), eye_open=0.78, brow_mode="fierce",  mouth_mode="calm",   gold_glint=True)),
        ("hero_glow_eyes.png",    dict(iris_rgb=(42, 178, 232), eye_open=0.82, brow_mode="fierce", mouth_mode="calm",   cyan_glint=True)),
        ("hero_cultivate.png",    dict(iris_rgb=(58, 78, 108), eye_open=0.76, brow_mode="serene",  mouth_mode="calm")),
        ("hero_closed.png",       dict(iris_rgb=(46, 62, 84), eye_open=0.76, brow_mode="closed",   mouth_mode="flat",   tired_lines=True)),
        ("hero_flinch.png",       dict(iris_rgb=(46, 62, 84), eye_open=0.76, brow_mode="flinch",   mouth_mode="grit",   sweat_drop=True)),
        ("hero_soften.png",       dict(iris_rgb=(54, 74, 102), eye_open=0.84, brow_mode="soften",  mouth_mode="soften", gold_glint=True)),
        ("hero_payback.png",      dict(iris_rgb=(58, 82, 114), eye_open=0.80, brow_mode="smirk",   mouth_mode="smirk",  gold_glint=True)),
        ("briggs_sneer.png",      dict(iris_rgb=(96, 62, 42), eye_open=0.82, brow_mode="arrogant", mouth_mode="sneer")),
        ("bully_mock.png",        dict(iris_rgb=(96, 62, 42), eye_open=0.86, brow_mode="arrogant", mouth_mode="laugh")),
        ("boss_sneer.png",        dict(iris_rgb=(64, 68, 76), eye_open=0.72, brow_mode="arrogant", mouth_mode="frown")),
        ("guard_scowl.png",       dict(iris_rgb=(72, 56, 48), eye_open=0.76, brow_mode="fierce",   mouth_mode="frown")),
        ("disciple_mock.png",     dict(iris_rgb=(66, 60, 74), eye_open=0.84, brow_mode="arrogant", mouth_mode="laugh")),
        ("disciple_shock.png",    dict(iris_rgb=(66, 78, 96), eye_open=1.18, pupil_scale=0.58, brow_mode="shock", mouth_mode="gasp", sweat_drop=True)),
        ("general_laugh.png",     dict(iris_rgb=(172, 42, 34), eye_open=0.88, brow_mode="arrogant", mouth_mode="laugh")),
        ("general_horrified.png", dict(iris_rgb=(142, 48, 42), eye_open=1.20, pupil_scale=0.54, brow_mode="shock", mouth_mode="terror", sweat_drop=True)),
        ("general_blink.png",     dict(iris_rgb=(142, 48, 42), eye_open=1.10, brow_mode="blink",   mouth_mode="terror", sweat_drop=True)),
        ("master_wise.png",       dict(iris_rgb=(132, 78, 38), eye_open=0.68, brow_mode="wise",    mouth_mode="calm",   white_beard=True)),
        ("tom_smirk.png",         dict(iris_rgb=(148, 88, 38), eye_open=0.74, brow_mode="smirk",   mouth_mode="smirk",  white_beard=True, gold_glint=True)),
        ("tom_battle.png",        dict(iris_rgb=(178, 92, 34), eye_open=0.84, brow_mode="fierce",  mouth_mode="grit",   white_beard=True, gold_glint=True)),
        ("soldier_fierce.png",    dict(iris_rgb=(128, 44, 38), eye_open=0.80, brow_mode="fierce",  mouth_mode="grit")),
    ]
    return [(fn, draw_anime_face(fn, **kw)) for fn, kw in specs]


def build_decals():
    # 1. Hunter office ranking monitor
    img = Image.new("RGB", (512, 512), (14, 22, 34))
    d = ImageDraw.Draw(img)
    d.rectangle([16, 16, 496, 496], outline=(56, 148, 220), width=6)
    d.rectangle([32, 32, 480, 96], fill=(24, 52, 86))
    for i, (bw, col) in enumerate([(430,(255,196,56)),(370,(82,198,255)),(310,(82,198,255)),(240,(98,178,140)),(165,(140,152,168)),(38,(226,62,62))]):
        y = 128 + i * 58
        d.rounded_rectangle([46, y, 466, y+36], radius=6, fill=(24, 34, 48))
        d.rounded_rectangle([46, y, 46+bw, y+36], radius=6, fill=col)
    img.save(os.path.join(DECAL_DIR, "ranking_screen.png"), optimize=True)

    # 2. Crimson LOCKED System Panel (Scene 06 moonlit cliff)
    sw = Image.new("RGBA", (512, 384), (20, 6, 12, 232))
    ds = ImageDraw.Draw(sw)
    ds.rounded_rectangle([12, 12, 500, 372], radius=16, outline=(240, 46, 58, 255), width=8)
    for cx, cy, sx, sy in ((22,22,1,1),(490,22,-1,1),(22,362,1,-1),(490,362,-1,-1)):
        ds.line([(cx, cy), (cx + sx*28, cy)], fill=(255, 160, 164, 255), width=6)
        ds.line([(cx, cy), (cx, cy + sy*28)], fill=(255, 160, 164, 255), width=6)
    ds.rounded_rectangle([28, 28, 484, 72], radius=6, fill=(148, 20, 32, 235))
    ds.arc([204, 96, 308, 194], 180, 360, fill=(255, 86, 92, 255), width=18)
    ds.rounded_rectangle([182, 148, 330, 254], radius=14, fill=(215, 36, 48, 255), outline=(255, 210, 210, 255), width=5)
    ds.ellipse([240, 178, 272, 210], fill=(20, 6, 12, 255))
    ds.polygon([(256, 202), (244, 236), (268, 236)], fill=(20, 6, 12, 255))
    ds.rounded_rectangle([88, 282, 424, 344], radius=12, fill=(112, 16, 24, 245), outline=(255, 84, 88, 255), width=5)
    ds.line([(236, 297), (276, 329)], fill=(255, 224, 224, 255), width=9)
    ds.line([(276, 297), (236, 329)], fill=(255, 224, 224, 255), width=9)
    sw.save(os.path.join(DECAL_DIR, "system_window_error.png"), optimize=True)

    # 3. Golden-Cyan UNLOCKED [LOG OUT] System Panel (Scene 15 — clean iconic open padlock + glowing power button!)
    ul = Image.new("RGBA", (512, 384), (8, 22, 36, 236))
    du = ImageDraw.Draw(ul)
    du.rounded_rectangle([12, 12, 500, 372], radius=16, outline=(72, 232, 255, 255), width=8)
    du.rounded_rectangle([26, 26, 486, 74], radius=6, fill=(228, 176, 48, 235))
    # Open gold unlocked shackle + checkmark shield
    du.arc([218, 86, 322, 180], 180, 335, fill=(255, 222, 92, 255), width=16)
    du.rounded_rectangle([182, 148, 330, 248], radius=14, fill=(32, 196, 152, 255), outline=(228, 255, 245, 255), width=5)
    du.line([(218, 198), (248, 226), (298, 172)], fill=(255, 255, 255, 255), width=14, joint="curve")
    # Glowing cyan active LOG OUT button with clean power icon!
    du.rounded_rectangle([78, 276, 434, 348], radius=14, fill=(24, 176, 238, 255), outline=(218, 250, 255, 255), width=6)
    du.arc([232, 290, 280, 338], -50, 230, fill=(255, 255, 255, 255), width=7)
    du.line([(256, 284), (256, 312)], fill=(255, 255, 255, 255), width=7)
    ul.save(os.path.join(DECAL_DIR, "system_logout_unlocked.png"), optimize=True)

    # 4. Real-World Translucent Cyan System Panel (Scene 16 Cliffhanger — plum blossom crest + full glowing power bars!)
    rw = Image.new("RGBA", (512, 384), (6, 24, 42, 215))
    dr = ImageDraw.Draw(rw)
    dr.rounded_rectangle([12, 12, 500, 372], radius=16, outline=(62, 224, 255, 255), width=7)
    for cx, cy, sx, sy in ((24,24,1,1),(488,24,-1,1),(24,360,1,-1),(488,360,-1,-1)):
        dr.line([(cx, cy), (cx + sx*32, cy)], fill=(255, 224, 118, 255), width=6)
        dr.line([(cx, cy), (cx, cy + sy*32)], fill=(255, 224, 118, 255), width=6)
    # 5-petal golden-pink Mount Hua plum-blossom emblem top center!
    for k in range(5):
        ang = k * (math.pi * 2 / 5) - math.pi / 2
        px, py = 256 + math.cos(ang) * 34, 122 + math.sin(ang) * 34
        dr.ellipse([px - 22, py - 22, px + 22, py + 22], fill=(255, 168, 198, 245), outline=(255, 232, 148, 255), width=4)
    dr.ellipse([240, 106, 272, 138], fill=(255, 218, 86, 255))
    # Full blazing golden-cyan ability bars (visually shouting: MAX POWER CARRIED OVER!)
    for idx, (col, wbar) in enumerate([((62, 232, 255, 255), 392), ((255, 206, 68, 255), 392), ((255, 116, 152, 255), 360)]):
        y = 204 + idx * 48
        dr.rounded_rectangle([60, y, 452, y + 28], radius=8, fill=(14, 42, 68, 235), outline=(82, 198, 245, 210), width=3)
        dr.rounded_rectangle([64, y + 4, 64 + wbar - 8, y + 24], radius=6, fill=col)
    rw.save(os.path.join(DECAL_DIR, "system_realworld_sync.png"), optimize=True)

    # 5. Unpaid apartment bills
    bill = Image.new("RGB", (256, 320), (232, 224, 206))
    db = ImageDraw.Draw(bill)
    db.rectangle([18, 22, 238, 56], fill=(192, 44, 44))
    for y in range(84, 270, 26):
        db.rectangle([24, y, 220 if y % 52 else 168, y + 10], fill=(88, 86, 84))
    bill.save(os.path.join(DECAL_DIR, "unpaid_bills.png"), optimize=True)


def build_qa_sheet(pbr_previews, face_previews):
    cell = 160
    sheet = Image.new("RGB", (cell * 8, cell * 5), (18, 20, 28))
    skin = (236, 198, 170)
    for i, (_, im) in enumerate(pbr_previews[:16]):
        r, c = divmod(i, 8)
        sheet.paste(im.resize((cell - 6, cell - 6), Image.Resampling.BICUBIC), (c * cell + 3, r * cell + 3))
    for i, (_, im) in enumerate(face_previews[:24]):
        r, c = divmod(i, 8)
        bg = Image.new("RGBA", (cell - 6, cell - 6), skin + (255,))
        bg.alpha_composite(im.resize((cell - 6, cell - 6), Image.Resampling.BICUBIC))
        sheet.paste(bg.convert("RGB"), (c * cell + 3, (r + 2) * cell + 3))
    out = os.path.join(QC_DIR, "pbr-and-faces-qa.png")
    sheet.save(out, optimize=True)
    print(f"[DONE] Ep 1 built {len(pbr_previews)} PBR sets ({len(pbr_previews)*4} maps), {len(face_previews)} faces, 5 decals -> {out}")


if __name__ == "__main__":
    pbr = build_all_pbr()
    faces = build_all_faces()
    build_decals()
    build_qa_sheet(pbr, faces)
