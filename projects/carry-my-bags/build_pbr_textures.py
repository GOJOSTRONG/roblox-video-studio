#!/usr/bin/env python3
"""
Procedural PBR Texture Atlas & Bold-Ink Elseworld Anime-Roblox Face Builder
for 'Carry My Bags (Part 1)' — High-Quality 56-Shot Expanded Cut.

Generates:
  - 14 seamless 512x512 PBR texture sets (albedo _col.png, Sobel normal _nrm.png,
    roughness _rgh.png, crevice AO _ao.png), including close-up pack canvas weave
    (Insert A) and scuffed painted capsule steel (Insert C / 04B / 14D).
  - 20 expressive bold-ink anime-Roblox character faces (512x512 RGBA) covering
    every timed micro-reaction in direction.md (one-sided sneer, softening smile,
    parted lips, Briggs trembling, Captain blink, closed eyes, flinch, grit, etc.).
  - 4 crisp diegetic decals (office ranking screens, crimson locked system panel,
    overdue apartment bill, and faded painted white road stripe).
  - Visual QA contact sheet (qc/pbr-and-faces-qa.png).

100% pure Python + Pillow (zero numpy), deterministic, completes in ~4 seconds.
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
    """Fast seamless value noise grayscale image using Pillow bicubic octave layering."""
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
    """Convert grayscale heightfield to RGB tangent-space normal map."""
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
    """Derive micro-crevice Ambient Occlusion from heightfield."""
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
    """Save 512x512 albedo, normal, roughness, and crevice AO maps."""
    nrm = height_to_normal(height_img, strength=normal_strength)
    ao = height_to_ao(height_img)
    col_512 = col_img.resize((512, 512), Image.Resampling.BICUBIC)
    nrm_512 = nrm.resize((512, 512), Image.Resampling.BICUBIC)
    rgh_512 = rgh_img.resize((512, 512), Image.Resampling.BICUBIC)
    ao_512 = ao.resize((512, 512), Image.Resampling.BICUBIC)
    col_512.save(os.path.join(PBR_DIR, f"{name}_col.png"), optimize=True)
    nrm_512.save(os.path.join(PBR_DIR, f"{name}_nrm.png"), optimize=True)
    rgh_512.save(os.path.join(PBR_DIR, f"{name}_rgh.png"), optimize=True)
    ao_512.save(os.path.join(PBR_DIR, f"{name}_ao.png"), optimize=True)
    return col_512


def build_all_pbr():
    S = 256
    previews = []

    # 1. dungeon_stone: staggered mossy cracked wet-blue ashlar masonry
    h = Image.new("L", (S, S), 34)
    d = ImageDraw.Draw(h)
    col = Image.new("RGB", (S, S), (20, 26, 35))
    dc = ImageDraw.Draw(col)
    rng = random.Random(101)
    rows = 8
    rh = S // rows
    for r in range(rows):
        y0 = r * rh
        cols = 4
        bw = S // cols
        off = (bw // 2) if (r % 2) else 0
        for c in range(-1, cols + 1):
            x0 = c * bw + off
            v = rng.randint(170, 228)
            d.rounded_rectangle([x0 + 3, y0 + 3, x0 + bw - 3, y0 + rh - 3], radius=4, fill=v)
            tone = rng.randint(48, 78)
            dc.rounded_rectangle([x0 + 3, y0 + 3, x0 + bw - 3, y0 + rh - 3], radius=4,
                                 fill=(tone - 5, tone + 2, tone + 14))
            # Subtle hairline chisel crack on select stones
            if rng.random() < 0.35:
                cx = x0 + rng.randint(10, bw - 10)
                cy = y0 + rng.randint(6, rh - 6)
                d.line([(cx, cy), (cx + rng.randint(-12, 12), cy + rng.randint(-8, 8))], fill=55, width=1)
    n1 = tile_noise(S, 102, scale=14, octaves=4)
    moss = tile_noise(S, 103, scale=32, octaves=3)
    h = ImageChops.add(h, n1, scale=2, offset=-40).filter(ImageFilter.GaussianBlur(0.75))
    cp, np_, mp = bytearray(col.tobytes()), n1.tobytes(), moss.tobytes()
    rp = bytearray(S * S)
    for i in range(S * S):
        g = (np_[i] - 128) * 0.24
        m = max(0.0, (mp[i] - 158) / 97.0)
        cp[3 * i] = max(0, min(255, int(cp[3 * i] + g - m * 22)))
        cp[3 * i + 1] = max(0, min(255, int(cp[3 * i + 1] + g + m * 38)))
        cp[3 * i + 2] = max(0, min(255, int(cp[3 * i + 2] + g - m * 14)))
        rp[i] = max(80, min(240, int(175 - m * 35 + (np_[i] - 128) * 0.28)))
    col = Image.frombytes("RGB", (S, S), bytes(cp))
    rgh = Image.frombytes("L", (S, S), bytes(rp))
    previews.append(("dungeon_stone", save_pbr_set("dungeon_stone", col, h, rgh, 4.4)))

    # 2. mud_puddle: wet dungeon mud with dark mirror-smooth specular pools
    n = tile_noise(S, 201, scale=26, octaves=4)
    h_px = bytearray(S * S)
    c_px = bytearray(S * S * 3)
    r_px = bytearray(S * S)
    np_ = n.tobytes()
    for i, v in enumerate(np_):
        if v < 118:
            h_px[i] = 70
            c_px[3 * i:3 * i + 3] = bytes((16, 25, 36))
            r_px[i] = 14
        else:
            t = (v - 118) / 137.0
            h_px[i] = int(80 + t * 165)
            c_px[3 * i] = int(42 + t * 34)
            c_px[3 * i + 1] = int(34 + t * 26)
            c_px[3 * i + 2] = int(28 + t * 20)
            r_px[i] = int(165 + t * 75)
    previews.append(("mud_puddle", save_pbr_set(
        "mud_puddle",
        Image.frombytes("RGB", (S, S), bytes(c_px)),
        Image.frombytes("L", (S, S), bytes(h_px)).filter(ImageFilter.GaussianBlur(0.9)),
        Image.frombytes("L", (S, S), bytes(r_px)),
        3.8,
    )))

    # 3. wet_cave_rock: stratified damp slate rock with glistening wet streaks
    n = tile_noise(S, 301, scale=16, octaves=4)
    streaks = tile_noise(S, 302, scale=44, octaves=2).resize((S, S * 2)).crop((0, 0, S, S))
    h = ImageChops.blend(n, streaks, 0.36)
    col = colorize_from_noise(h, (18, 24, 34), (72, 82, 98))
    rgh = Image.eval(streaks, lambda v: max(32, min(220, int(210 - v * 0.68))))
    previews.append(("wet_cave_rock", save_pbr_set("wet_cave_rock", col, h, rgh, 5.0)))

    # 4. office_tile: crisp clinical white-gray corporate terrazzo with sharp central tile seams
    h = Image.new("L", (S, S), 218)
    col = Image.new("RGB", (S, S), (214, 220, 226))
    n = tile_noise(S, 401, scale=8, octaves=3)
    col = ImageChops.blend(col, colorize_from_noise(n, (186, 192, 200), (236, 240, 244)), 0.42)
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    for k in range(0, S, 64):
        dh.line([(k, 0), (k, S)], fill=62, width=3)
        dh.line([(0, k), (S, k)], fill=62, width=3)
        dc.line([(k, 0), (k, S)], fill=(116, 124, 134), width=2)
        dc.line([(0, k), (S, k)], fill=(116, 124, 134), width=2)
    rgh = Image.eval(h, lambda v: 42 if v > 150 else 192)
    previews.append(("office_tile", save_pbr_set("office_tile", col, h, rgh, 2.4)))

    # 5. alley_brick: rain-slick dark urban brick with glossy wet vertical runs
    h = Image.new("L", (S, S), 38)
    col = Image.new("RGB", (S, S), (26, 28, 35))
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    rng = random.Random(501)
    bh, bw = 16, 42
    for row in range(S // bh):
        y0 = row * bh
        off = (bw // 2) if (row % 2) else 0
        for c in range(-1, S // bw + 2):
            x0 = c * bw + off
            dh.rectangle([x0 + 2, y0 + 2, x0 + bw - 2, y0 + bh - 2], fill=rng.randint(172, 226))
            r_c = rng.randint(58, 90)
            dc.rectangle([x0 + 2, y0 + 2, x0 + bw - 2, y0 + bh - 2], fill=(r_c, int(r_c * 0.66), int(r_c * 0.60)))
    n = tile_noise(S, 502, scale=14, octaves=3)
    wet_run = tile_noise(S, 503, scale=32, octaves=2).resize((S, S * 2)).crop((0, 0, S, S))
    col = ImageChops.multiply(col, colorize_from_noise(n, (138, 148, 168), (255, 255, 255)))
    rgh = Image.eval(wet_run, lambda v: max(28, min(195, int(155 - v * 0.52))))
    previews.append(("alley_brick", save_pbr_set("alley_brick", col, h.filter(ImageFilter.GaussianBlur(0.6)), rgh, 4.0)))

    # 6. noble_wood: warm carved mahogany wood panels with fine grain
    grain = tile_noise(S, 601, scale=10, octaves=3).resize((S * 3, S)).crop((0, 0, S, S))
    col = colorize_from_noise(grain, (52, 23, 13), (122, 65, 36))
    h = grain.copy()
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    for x in (0, 64, 128, 192):
        dh.line([(x, 0), (x, S)], fill=36, width=3)
        dc.line([(x, 0), (x, S)], fill=(28, 13, 7), width=2)
    rgh = Image.eval(grain, lambda v: max(66, min(172, int(112 + (v - 128) * 0.3))))
    previews.append(("noble_wood", save_pbr_set("noble_wood", col, h, rgh, 2.8)))

    # 7. noble_silk: warm cream-gold woven brocade silk
    n = tile_noise(S, 701, scale=8, octaves=2)
    col = colorize_from_noise(n, (224, 204, 164), (248, 236, 206))
    h = Image.new("L", (S, S), 140)
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    for y in range(16, S, 32):
        for x in range(16, S, 32):
            dh.ellipse([x - 10, y - 10, x + 10, y + 10], outline=212, width=2)
            dc.ellipse([x - 10, y - 10, x + 10, y + 10], outline=(212, 174, 94), width=2)
    rgh = Image.new("L", (S, S), 98)
    previews.append(("noble_silk", save_pbr_set("noble_silk", col, h.filter(ImageFilter.GaussianBlur(0.8)), rgh, 1.9)))

    # 8. courtyard_stone: weathered traditional flagstones with crisp joints (for 07A & Insert D)
    h = Image.new("L", (S, S), 44)
    col = Image.new("RGB", (S, S), (42, 45, 50))
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    rng = random.Random(801)
    sz = 64
    for r in range(4):
        for c in range(4):
            x0, y0 = c * sz, r * sz
            dh.rounded_rectangle([x0 + 3, y0 + 3, x0 + sz - 3, y0 + sz - 3], radius=3, fill=rng.randint(184, 228))
            g = rng.randint(108, 138)
            dc.rounded_rectangle([x0 + 3, y0 + 3, x0 + sz - 3, y0 + sz - 3], radius=3, fill=(g, g + 2, g + 5))
    n = tile_noise(S, 802, scale=12, octaves=4)
    col = ImageChops.multiply(col, colorize_from_noise(n, (172, 176, 184), (255, 255, 255)))
    rgh = Image.eval(n, lambda v: max(135, min(232, int(182 + (v - 128) * 0.35))))
    previews.append(("courtyard_stone", save_pbr_set("courtyard_stone", col, h, rgh, 3.4)))

    # 9. red_pillar_lacquer: deep vermilion estate pillar lacquer
    g = tile_noise(S, 901, scale=16, octaves=3).resize((S, S * 3)).crop((0, 0, S, S))
    col = colorize_from_noise(g, (118, 22, 22), (178, 38, 34))
    rgh = Image.eval(g, lambda v: max(42, min(118, int(68 + (v - 128) * 0.24))))
    previews.append(("red_pillar_lacquer", save_pbr_set("red_pillar_lacquer", col, g, rgh, 1.6)))

    # 10. roof_tile: scalloped grey East-Asian ceramic roof tiles
    h = Image.new("L", (S, S), 62)
    col = Image.new("RGB", (S, S), (38, 42, 50))
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    for row in range(8):
        y0 = row * 32
        for c in range(8):
            x0 = c * 32
            dh.pieslice([x0, y0 - 10, x0 + 32, y0 + 34], 0, 180, fill=214)
            dc.pieslice([x0, y0 - 10, x0 + 32, y0 + 34], 0, 180, fill=(76, 82, 96))
            dc.arc([x0, y0 - 10, x0 + 32, y0 + 34], 0, 180, fill=(36, 40, 48), width=2)
    rgh = Image.new("L", (S, S), 140)
    previews.append(("roof_tile", save_pbr_set("roof_tile", col, h.filter(ImageFilter.GaussianBlur(0.8)), rgh, 4.5)))

    # 11. cliff_granite: jagged training mountain granite with crisp stone grit & seam
    n = tile_noise(S, 1101, scale=18, octaves=4)
    col = colorize_from_noise(n, (56, 54, 58), (148, 142, 136))
    rgh = Image.eval(n, lambda v: max(158, min(245, int(208 + (v - 128) * 0.25))))
    previews.append(("cliff_granite", save_pbr_set("cliff_granite", col, n, rgh, 5.4)))

    # 12. city_asphalt: cracked urban road asphalt
    n = tile_noise(S, 1201, scale=6, octaves=4)
    col = colorize_from_noise(n, (26, 29, 36), (62, 66, 76))
    h = n.copy()
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    rng = random.Random(1202)
    for _ in range(9):
        x, y = rng.randint(0, S), rng.randint(0, S)
        pts = [(x, y)]
        for _ in range(6):
            x += rng.randint(-28, 28)
            y += rng.randint(-28, 28)
            pts.append((x, y))
        dh.line(pts, fill=10, width=2)
        dc.line(pts, fill=(13, 15, 20), width=2)
    rgh = Image.eval(n, lambda v: max(130, min(235, int(192 + (v - 128) * 0.3))))
    previews.append(("city_asphalt", save_pbr_set("city_asphalt", col, h, rgh, 4.2)))

    # 13. pack_canvas: broad woven military canvas for Insert A close-up!
    h = Image.new("L", (S, S), 128)
    col = Image.new("RGB", (S, S), (78, 74, 64))
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    for y in range(0, S, 8):
        for x in range(0, S, 8):
            alt = ((x // 8) + (y // 8)) % 2
            dh.rectangle([x, y, x + 7, y + 7], fill=178 if alt else 96)
            dc.rectangle([x, y, x + 7, y + 7], fill=(86, 82, 70) if alt else (66, 63, 54))
    n = tile_noise(S, 1301, scale=16, octaves=3)
    col = ImageChops.multiply(col, colorize_from_noise(n, (195, 192, 186), (255, 255, 255)))
    rgh = Image.new("L", (S, S), 218)
    previews.append(("pack_canvas", save_pbr_set("pack_canvas", col, h.filter(ImageFilter.GaussianBlur(0.6)), rgh, 2.8)))

    # 14. capsule_steel: scuffed brushed matte steel with oil grime & hairline scratches (Insert C / 04B / 14D)
    streak = tile_noise(S, 1401, scale=12, octaves=3).resize((S, S * 3)).crop((0, 0, S, S))
    col = colorize_from_noise(streak, (46, 52, 62), (90, 98, 112))
    h = streak.copy()
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    rng = random.Random(1402)
    for _ in range(14):
        x0, y0 = rng.randint(0, S), rng.randint(0, S)
        x1, y1 = x0 + rng.randint(-36, 36), y0 + rng.randint(-12, 12)
        dh.line([(x0, y0), (x1, y1)], fill=225, width=1)
        dc.line([(x0, y0), (x1, y1)], fill=(128, 136, 148), width=1)
    rgh = Image.eval(streak, lambda v: max(70, min(205, int(145 - (v - 128) * 0.45))))
    previews.append(("capsule_steel", save_pbr_set("capsule_steel", col, h, rgh, 2.2)))

    return previews


# ==============================================================================
# BOLD-INK ELSEWORLD ANIME-ROBLOX EXPRESSIVE FACES (512x512 Transparent PNG)
# ==============================================================================
def draw_anime_face(
    filename,
    iris_rgb=(54, 72, 98),
    eye_open=1.0,
    pupil_scale=1.0,
    brow_mode="neutral",   # neutral | tired | fierce | shock | smirk | arrogant | wise | closed | flinch | blink | soften | dread
    mouth_mode="flat",     # flat | frown | gasp | grit | smirk | laugh | terror | calm | parted | sneer | soften | open_dread
    tired_lines=False,
    cheek_bruise=False,
    sweat_drop=False,
    gold_glint=False,
    white_beard=False,
    gaze_dx=0,             # horizontal iris shift (-14..+14)
    gaze_dy=0,             # vertical iris shift (-10..+10)
):
    W = 512
    img = Image.new("RGBA", (W, W), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    ink = (20, 17, 23, 255)

    eye_y = 248
    eye_dx = 96
    ew = 56
    eh = max(18, int(52 * eye_open))

    # Subtle nose bridge shadow
    d.polygon([(256, 268), (249, 296), (261, 296)], fill=(0, 0, 0, 34))

    # Tired under-eye lines (Gary's signature exhausted hunter detail)
    if tired_lines:
        for s in (-1, 1):
            cx = 256 + s * eye_dx
            d.arc([cx - 48, eye_y + eh - 4, cx + 48, eye_y + eh + 28], 12, 168, fill=(46, 36, 52, 128), width=5)

    # Training cheek scratch & bruise
    if cheek_bruise:
        d.line([(330, 300), (386, 318)], fill=(156, 34, 34, 215), width=6)
        d.line([(342, 316), (376, 328)], fill=(156, 34, 34, 170), width=4)
        d.ellipse([120, 298, 178, 328], fill=(120, 62, 68, 76))

    # Eyes
    if brow_mode in ("closed", "blink"):
        for s in (-1, 1):
            cx = 256 + s * eye_dx
            if brow_mode == "closed":
                d.arc([cx - 52, eye_y - 10, cx + 52, eye_y + 38], 15, 165, fill=ink, width=11)
            else:
                # Tight involuntary shock blink line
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
            d.rounded_rectangle([cx - ew, eye_y - eh, cx + ew, eye_y + eh], radius=max(10, eh // 2),
                                fill=(250, 250, 255, 255))
            d.rounded_rectangle([cx - ew + 4, eye_y - eh + 2, cx + ew - 4, eye_y - int(eh * 0.28)],
                                radius=8, fill=(214, 218, 232, 255))
            ir_r = max(12, int(min(ew * 0.62, eh * 0.88) * pupil_scale))
            ir_x = cx + gaze_dx
            ir_y = eye_y + int(eh * 0.06) + gaze_dy
            r0, g0, b0 = iris_rgb
            d.ellipse([ir_x - ir_r, ir_y - ir_r, ir_x + ir_r, ir_y + ir_r], fill=(r0, g0, b0, 255), outline=ink, width=4)
            lc_r = max(7, int(ir_r * 0.72))
            d.chord([ir_x - lc_r, ir_y - lc_r + 6, ir_x + lc_r, ir_y + lc_r + 2], 15, 165,
                    fill=(min(255, r0 + 58), min(255, g0 + 62), min(255, b0 + 72), 255))
            pr = max(5, int(ir_r * (0.46 if not gold_glint else 0.40)))
            p_col = (255, 214, 72, 255) if gold_glint else (16, 14, 20, 255)
            d.ellipse([ir_x - pr, ir_y - pr, ir_x + pr, ir_y + pr], fill=p_col)
            sp1 = max(5, int(ir_r * 0.28))
            d.ellipse([ir_x - ir_r * 0.55 - sp1 * 0.5, ir_y - ir_r * 0.55 - sp1 * 0.5,
                       ir_x - ir_r * 0.55 + sp1 * 0.8, ir_y - ir_r * 0.55 + sp1 * 0.8], fill=(255, 255, 255, 255))
            sp2 = max(3, int(ir_r * 0.14))
            d.ellipse([ir_x + ir_r * 0.35 - sp2, ir_y + ir_r * 0.30 - sp2,
                       ir_x + ir_r * 0.35 + sp2, ir_y + ir_r * 0.30 + sp2], fill=(255, 255, 255, 225))
            d.line([(cx - ew - 4, eye_y - eh + 4), (cx - ew * 0.3, eye_y - eh - 4),
                    (cx + ew * 0.3, eye_y - eh - 4), (cx + ew + 4, eye_y - eh + 4)], fill=ink, width=13, joint="curve")
            d.line([(cx - ew + 10, eye_y + eh + 2), (cx + ew - 10, eye_y + eh + 2)], fill=ink, width=5)

    # Eyebrows
    by = eye_y - eh - 34
    for s in (-1, 1):
        cx = 256 + s * eye_dx
        x_in = cx - s * 54
        x_out = cx + s * 58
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
        elif brow_mode == "wise":
            pts = [(x_in, by + 4), (cx, by - 6), (x_out, by + 6)]
        else:
            pts = [(x_in, by + 6), (cx, by + 2), (x_out, by + 8)]
        bcol = (236, 238, 244, 255) if white_beard else ink
        d.line(pts, fill=bcol, width=15 if white_beard else 13, joint="curve")

    # Sweat drop
    if sweat_drop:
        d.polygon([(396, 178), (382, 214), (410, 214)], fill=(170, 224, 255, 235))
        d.ellipse([382, 200, 410, 228], fill=(170, 224, 255, 235), outline=ink, width=3)

    # Mouth
    my = 368
    if mouth_mode == "flat":
        d.line([(218, my), (294, my - 2)], fill=ink, width=9)
    elif mouth_mode == "frown":
        d.arc([212, my - 4, 300, my + 42], 198, 342, fill=ink, width=9)
    elif mouth_mode == "calm":
        d.line([(224, my), (288, my)], fill=ink, width=8)
    elif mouth_mode == "soften":
        # Almost-smile (06C & 12B): corners barely lift while brows stay guarded
        d.line([(222, my + 2), (256, my + 4), (292, my - 4)], fill=ink, width=8, joint="curve")
    elif mouth_mode == "smirk":
        # Restrained small payback smile (14B/14C)
        d.line([(220, my + 4), (258, my + 3), (300, my - 10)], fill=ink, width=9, joint="curve")
    elif mouth_mode == "sneer":
        # One-sided arrogant sneer (Briggs 01A)
        d.line([(216, my + 8), (262, my + 2), (312, my - 18)], fill=ink, width=10, joint="curve")
    elif mouth_mode == "parted":
        # Barely parted mouth (starting to speak in 07C / 14B)
        d.rounded_rectangle([232, my - 6, 280, my + 12], radius=7, fill=(104, 34, 42, 255), outline=ink, width=7)
    elif mouth_mode == "gasp":
        d.ellipse([226, my - 18, 286, my + 30], fill=(112, 30, 38, 255), outline=ink, width=8)
    elif mouth_mode == "open_dread":
        # Trembling question mouth ("Gary... how?")
        d.rounded_rectangle([222, my - 10, 290, my + 26], radius=12, fill=(92, 26, 36, 255), outline=ink, width=8)
        d.rectangle([232, my - 6, 280, my + 1], fill=(248, 248, 255, 255))
    elif mouth_mode == "grit":
        d.rounded_rectangle([206, my - 14, 306, my + 24], radius=10, fill=(252, 252, 255, 255), outline=ink, width=8)
        d.line([(212, my + 5), (300, my + 5)], fill=ink, width=5)
        for tx in (232, 256, 280):
            d.line([(tx, my - 10), (tx, my + 20)], fill=(180, 182, 192, 255), width=3)
    elif mouth_mode == "laugh":
        d.chord([196, my - 30, 316, my + 44], 0, 180, fill=(138, 34, 44, 255), outline=ink, width=8)
        d.rectangle([206, my + 4, 306, my + 16], fill=(252, 252, 255, 255))
        d.line([(196, my + 6), (316, my + 6)], fill=ink, width=7)
    elif mouth_mode == "terror":
        d.rounded_rectangle([210, my - 14, 302, my + 42], radius=16, fill=(76, 22, 32, 255), outline=ink, width=9)
        d.rectangle([222, my - 10, 290, my + 2], fill=(250, 250, 255, 255))

    # Wise master beard/moustache
    if white_beard:
        d.polygon([(192, 354), (256, 336), (320, 354), (302, 382), (256, 366), (210, 382)],
                  fill=(238, 240, 246, 255), outline=(145, 152, 165, 255))
        d.polygon([(214, 388), (298, 388), (274, 478), (256, 496), (238, 478)],
                  fill=(232, 235, 244, 255), outline=(145, 152, 165, 255))

    out_path = os.path.join(FACE_DIR, filename)
    img.save(out_path, optimize=True)
    return img


def build_all_faces():
    specs = [
        ("hero_tired.png",        dict(iris_rgb=(46, 62, 84), eye_open=0.76, brow_mode="tired",    mouth_mode="flat",       tired_lines=True)),
        ("hero_stoic.png",        dict(iris_rgb=(42, 58, 82), eye_open=0.78, brow_mode="fierce",   mouth_mode="frown",      tired_lines=True)),
        ("hero_shock.png",        dict(iris_rgb=(46, 68, 96), eye_open=1.12, pupil_scale=0.68, brow_mode="shock", mouth_mode="gasp")),
        ("hero_grit.png",         dict(iris_rgb=(54, 72, 98), eye_open=0.84, brow_mode="fierce",   mouth_mode="grit",       cheek_bruise=True, sweat_drop=True)),
        ("hero_calm.png",         dict(iris_rgb=(58, 78, 108), eye_open=0.78, brow_mode="fierce",  mouth_mode="calm",       gold_glint=True)),
        ("hero_payback.png",      dict(iris_rgb=(58, 82, 114), eye_open=0.80, brow_mode="smirk",   mouth_mode="smirk",      gold_glint=True)),
        ("hero_closed.png",       dict(iris_rgb=(46, 62, 84), eye_open=0.76, brow_mode="closed",   mouth_mode="flat",       tired_lines=True)),
        ("hero_flinch.png",       dict(iris_rgb=(46, 62, 84), eye_open=0.76, brow_mode="flinch",   mouth_mode="grit",       sweat_drop=True)),
        ("hero_soften.png",       dict(iris_rgb=(54, 74, 102), eye_open=0.84, brow_mode="soften",  mouth_mode="soften")),
        ("hero_parted.png",       dict(iris_rgb=(52, 72, 98), eye_open=0.80, brow_mode="fierce",   mouth_mode="parted",     gold_glint=True)),
        ("hero_glance.png",       dict(iris_rgb=(46, 62, 84), eye_open=0.78, brow_mode="tired",    mouth_mode="flat",       tired_lines=True, gaze_dx=12)),
        ("briggs_sneer.png",      dict(iris_rgb=(96, 62, 42), eye_open=0.82, brow_mode="arrogant", mouth_mode="sneer")),
        ("briggs_tremble.png",    dict(iris_rgb=(96, 62, 42), eye_open=1.12, pupil_scale=0.62, brow_mode="dread", mouth_mode="open_dread", sweat_drop=True)),
        ("briggs_dread_shut.png", dict(iris_rgb=(96, 62, 42), eye_open=1.08, pupil_scale=0.64, brow_mode="dread", mouth_mode="frown", sweat_drop=True)),
        ("bully_mock.png",        dict(iris_rgb=(96, 62, 42), eye_open=0.86, brow_mode="arrogant", mouth_mode="laugh")),
        ("boss_sneer.png",        dict(iris_rgb=(64, 68, 76), eye_open=0.72, brow_mode="arrogant", mouth_mode="frown")),
        ("guard_scowl.png",       dict(iris_rgb=(72, 56, 48), eye_open=0.76, brow_mode="fierce",   mouth_mode="frown")),
        ("captain_laugh.png",     dict(iris_rgb=(156, 48, 36), eye_open=0.88, brow_mode="arrogant", mouth_mode="laugh")),
        ("captain_horrified.png", dict(iris_rgb=(132, 52, 44), eye_open=1.18, pupil_scale=0.58, brow_mode="shock", mouth_mode="terror", sweat_drop=True)),
        ("captain_blink.png",     dict(iris_rgb=(132, 52, 44), eye_open=1.10, brow_mode="blink",   mouth_mode="terror",     sweat_drop=True)),
        ("master_wise.png",       dict(iris_rgb=(128, 74, 38), eye_open=0.68, brow_mode="wise",    mouth_mode="calm",       white_beard=True)),
    ]
    out = []
    for fname, kw in specs:
        out.append((fname, draw_anime_face(fname, **kw)))
    return out


def build_decals():
    # 1. Hunter office ranking monitor (clean visual rank bars)
    img = Image.new("RGB", (512, 512), (14, 22, 34))
    d = ImageDraw.Draw(img)
    d.rectangle([16, 16, 496, 496], outline=(56, 148, 220), width=6)
    d.rectangle([32, 32, 480, 96], fill=(24, 52, 86))
    bars = [
        (430, (255, 196, 56)),
        (370, (82, 198, 255)),
        (310, (82, 198, 255)),
        (240, (98, 178, 140)),
        (165, (140, 152, 168)),
        (38, (226, 62, 62)),
    ]
    for i, (bw, col) in enumerate(bars):
        y = 128 + i * 58
        d.rounded_rectangle([46, y, 466, y + 36], radius=6, fill=(24, 34, 48))
        d.rounded_rectangle([46, y, 46 + bw, y + 36], radius=6, fill=col)
    img.save(os.path.join(DECAL_DIR, "ranking_screen.png"), optimize=True)

    # 2. Scene 8 floating crimson locked system window (phone-legible padlock + warning icon, zero bloom blowout)
    sw = Image.new("RGBA", (512, 384), (20, 6, 12, 232))
    ds = ImageDraw.Draw(sw)
    ds.rounded_rectangle([12, 12, 500, 372], radius=16, outline=(240, 46, 58, 255), width=8)
    # Corner bracket ticks for locked system corners
    for cx, cy, sx, sy in ((22, 22, 1, 1), (490, 22, -1, 1), (22, 362, 1, -1), (490, 362, -1, -1)):
        ds.line([(cx, cy), (cx + sx * 28, cy)], fill=(255, 160, 164, 255), width=6)
        ds.line([(cx, cy), (cx, cy + sy * 28)], fill=(255, 160, 164, 255), width=6)
    ds.rounded_rectangle([28, 28, 484, 72], radius=6, fill=(148, 20, 32, 235))
    # Clear padlock icon in center so "could not leave" reads instantly at phone size!
    ds.arc([204, 96, 308, 194], 180, 360, fill=(255, 86, 92, 255), width=18)
    ds.rounded_rectangle([182, 148, 330, 254], radius=14, fill=(215, 36, 48, 255), outline=(255, 210, 210, 255), width=5)
    ds.ellipse([240, 178, 272, 210], fill=(20, 6, 12, 255))
    ds.polygon([(256, 202), (244, 236), (268, 236)], fill=(20, 6, 12, 255))
    # Locked exit control bar at bottom (where Gary taps 3 times!)
    ds.rounded_rectangle([88, 282, 424, 344], radius=12, fill=(112, 16, 24, 245), outline=(255, 84, 88, 255), width=5)
    ds.line([(236, 297), (276, 329)], fill=(255, 224, 224, 255), width=9)
    ds.line([(276, 297), (236, 329)], fill=(255, 224, 224, 255), width=9)
    sw.save(os.path.join(DECAL_DIR, "system_window_error.png"), optimize=True)

    # 3. Unpaid bill paper decal (Scene 04B, 12A, 14D)
    bill = Image.new("RGB", (256, 320), (232, 224, 206))
    db = ImageDraw.Draw(bill)
    db.rectangle([18, 22, 238, 56], fill=(192, 44, 44))
    for y in range(84, 270, 26):
        db.rectangle([24, y, 220 if y % 52 else 168, y + 10], fill=(88, 86, 84))
    db.rectangle([136, 244, 224, 286], outline=(192, 44, 44), width=5)
    bill.save(os.path.join(DECAL_DIR, "unpaid_bills.png"), optimize=True)

    # 4. Weathered road lane stripe (for Insert E, 13A, 14A asphalt continuity)
    road = Image.new("RGBA", (256, 512), (0, 0, 0, 0))
    dr = ImageDraw.Draw(road)
    rng = random.Random(444)
    dr.rectangle([92, 0, 164, 512], fill=(224, 220, 208, 215))
    for _ in range(180):
        x, y = rng.randint(88, 168), rng.randint(0, 510)
        r = rng.randint(3, 12)
        dr.ellipse([x - r, y - r, x + r, y + r], fill=(32, 34, 40, rng.randint(90, 190)))
    road.save(os.path.join(DECAL_DIR, "road_stripe.png"), optimize=True)


def build_qa_sheet(pbr_previews, face_previews):
    cell = 180
    sheet = Image.new("RGB", (cell * 7, cell * 5), (18, 20, 28))
    skin = (236, 198, 170)
    for i, (name, im) in enumerate(pbr_previews[:14]):
        r, c = divmod(i, 7)
        sheet.paste(im.resize((cell - 6, cell - 6), Image.Resampling.BICUBIC), (c * cell + 3, r * cell + 3))
    for i, (name, im) in enumerate(face_previews[:21]):
        r, c = divmod(i, 7)
        bg = Image.new("RGBA", (cell - 6, cell - 6), skin + (255,))
        fg = im.resize((cell - 6, cell - 6), Image.Resampling.BICUBIC)
        bg.alpha_composite(fg)
        sheet.paste(bg.convert("RGB"), (c * cell + 3, (r + 2) * cell + 3))
    out = os.path.join(QC_DIR, "pbr-and-faces-qa.png")
    sheet.save(out, optimize=True)
    print(f"[DONE] Saved {len(pbr_previews)} PBR sets ({len(pbr_previews)*4} maps), {len(face_previews)} faces, 4 decals -> {out}")


if __name__ == "__main__":
    if "--faces-only" in sys.argv:
        faces = build_all_faces()
        print(f"[DONE] Rebuilt {len(faces)} faces in {FACE_DIR}")
    else:
        pbr = build_all_pbr()
        faces = build_all_faces()
        build_decals()
        build_qa_sheet(pbr, faces)
