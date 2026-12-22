#!/usr/bin/env python3
"""
Procedural PBR Texture Atlas (14 sets = 56 maps), 22 Bold-Ink Elseworld Anime Faces &
3 Crisp Diegetic Holographic Decals for 'Carry My Bags — Episode 2: The Red Gate & The Goblin King'.
100% pure Python + Pillow (zero numpy), deterministic.
"""
import math
import os
import random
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


def height_to_normal(height_img, strength=3.6):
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


def height_to_ao(height_img, contrast=1.42):
    blur = height_img.filter(ImageFilter.GaussianBlur(radius=4))
    hp = height_img.tobytes()
    bp = blur.tobytes()
    out = bytearray(len(hp))
    for i in range(len(hp)):
        diff = (hp[i] - bp[i]) * contrast
        base = 172 + hp[i] * 0.34 + diff * 1.18
        out[i] = max(28, min(255, int(base)))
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


def save_pbr_set(name, col_img, height_img, rgh_img, normal_strength=3.6):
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

    # 1. dungeon_stone (Gate entrance wall)
    h = Image.new("L", (S, S), 34)
    col = Image.new("RGB", (S, S), (22, 28, 40))
    d, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    rng = random.Random(101)
    for r in range(8):
        y0, bw = r * 32, 64
        off = 32 if (r % 2) else 0
        for c in range(-1, 5):
            x0 = c * bw + off
            d.rounded_rectangle([x0 + 3, y0 + 3, x0 + bw - 3, y0 + 29], radius=4, fill=rng.randint(170, 228))
            tone = rng.randint(52, 82)
            dc.rounded_rectangle([x0 + 3, y0 + 3, x0 + bw - 3, y0 + 29], radius=4, fill=(tone - 4, tone + 4, tone + 16))
    n1 = tile_noise(S, 102, scale=14, octaves=4)
    h = ImageChops.add(h, n1, scale=2, offset=-40).filter(ImageFilter.GaussianBlur(0.75))
    rgh = Image.eval(n1, lambda v: max(85, min(235, int(175 + (v - 128) * 0.28))))
    previews.append(("dungeon_stone", save_pbr_set("dungeon_stone", col, h, rgh, 4.4)))

    # 2. wet_asphalt (Gate plaza / night street)
    n = tile_noise(S, 201, scale=20, octaves=4)
    h_px, c_px, r_px = bytearray(S * S), bytearray(S * S * 3), bytearray(S * S)
    for i, v in enumerate(n.tobytes()):
        if v < 110:
            h_px[i] = 74; c_px[3*i:3*i+3] = bytes((18, 28, 42)); r_px[i] = 16
        else:
            t = (v - 110) / 145.0
            h_px[i] = int(84 + t * 155)
            c_px[3*i:3*i+3] = bytes((int(38 + t*34), int(42 + t*34), int(50 + t*36)))
            r_px[i] = int(155 + t * 80)
    previews.append(("wet_asphalt", save_pbr_set("wet_asphalt", Image.frombytes("RGB", (S, S), bytes(c_px)),
        Image.frombytes("L", (S, S), bytes(h_px)).filter(ImageFilter.GaussianBlur(0.8)),
        Image.frombytes("L", (S, S), bytes(r_px)), 3.8)))

    # 3. obsidian_colosseum (Huge dark cracked colosseum slabs with warm crimson-ember crevices!)
    h = Image.new("L", (S, S), 28)
    col = Image.new("RGB", (S, S), (28, 16, 20))
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    rng = random.Random(301)
    for r in range(4):
        y0 = r * 64
        off = 32 if (r % 2) else 0
        for c in range(-1, 5):
            x0 = c * 64 + off
            dh.rounded_rectangle([x0 + 3, y0 + 3, x0 + 61, y0 + 61], radius=5, fill=rng.randint(172, 224))
            base = rng.randint(40, 62)
            dc.rounded_rectangle([x0 + 3, y0 + 3, x0 + 61, y0 + 61], radius=5, fill=(base + 6, base, base + 4))
    n = tile_noise(S, 302, scale=12, octaves=4)
    col = ImageChops.multiply(col, colorize_from_noise(n, (148, 136, 146), (255, 245, 245)))
    # Add diagonal stress fractures
    for _ in range(10):
        px0, py0 = rng.randint(0, S), rng.randint(0, S)
        px1, py1 = px0 + rng.randint(-70, 70), py0 + rng.randint(-70, 70)
        dh.line([(px0, py0), (px1, py1)], fill=22, width=2)
        dc.line([(px0, py0), (px1, py1)], fill=(64, 24, 18), width=2)
    h = ImageChops.add(h, n, scale=2, offset=-34).filter(ImageFilter.GaussianBlur(0.65))
    rgh = Image.eval(n, lambda v: max(92, min(230, int(146 + (v - 128) * 0.42))))
    previews.append(("obsidian_colosseum", save_pbr_set("obsidian_colosseum", col, h, rgh, 4.6)))

    # 4. magma_basalt (Cracked volcanic colosseum rim with glowing molten orange-red veins!)
    n = tile_noise(S, 401, scale=18, octaves=4)
    h_px, c_px, r_px = bytearray(S * S), bytearray(S * S * 3), bytearray(S * S)
    for i, v in enumerate(n.tobytes()):
        if v < 54:
            # Molten magma fissure!
            f = 1.0 - (v / 54.0)
            h_px[i] = 28
            c_px[3*i:3*i+3] = bytes((int(195 + f * 60), int(58 + f * 120), int(14 + f * 32)))
            r_px[i] = 48
        else:
            t = (v - 54) / 201.0
            h_px[i] = int(95 + t * 155)
            c_px[3*i:3*i+3] = bytes((int(32 + t*34), int(26 + t*26), int(30 + t*28)))
            r_px[i] = int(170 + t * 65)
    previews.append(("magma_basalt", save_pbr_set("magma_basalt", Image.frombytes("RGB", (S, S), bytes(c_px)),
        Image.frombytes("L", (S, S), bytes(h_px)).filter(ImageFilter.GaussianBlur(0.8)),
        Image.frombytes("L", (S, S), bytes(r_px)), 4.8)))

    # 5. stone_pillar (Carved fluted ancient colosseum basalt pillars)
    h = Image.new("L", (S, S), 148)
    col = Image.new("RGB", (S, S), (58, 52, 58))
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    for x in range(0, S, 16):
        dh.rectangle([x + 2, 0, x + 13, S], fill=210)
        dc.rectangle([x + 2, 0, x + 13, S], fill=(74, 66, 72))
        dh.line([(x, 0), (x, S)], fill=48, width=3)
        dc.line([(x, 0), (x, S)], fill=(34, 28, 34), width=2)
    for y in (64, 128, 192):
        dh.line([(0, y), (S, y)], fill=42, width=4)
        dc.line([(0, y), (S, y)], fill=(30, 24, 28), width=3)
    n = tile_noise(S, 501, scale=12, octaves=4)
    col = ImageChops.multiply(col, colorize_from_noise(n, (152, 144, 148), (255, 248, 246)))
    previews.append(("stone_pillar", save_pbr_set("stone_pillar", col, ImageChops.add(h, n, scale=2, offset=-42).filter(ImageFilter.GaussianBlur(0.6)),
        Image.eval(n, lambda v: max(125, min(238, int(186 + (v - 128) * 0.28)))), 4.4)))

    # 6. cracked_arena (Battle-scarred impact crater slabs)
    n = tile_noise(S, 601, scale=14, octaves=4)
    col = colorize_from_noise(n, (38, 30, 34), (82, 68, 70))
    h = n.copy()
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    for k in range(14):
        ang = k * (math.pi * 2 / 14) + 0.12
        x1, y1 = int(128 + math.cos(ang) * 124), int(128 + math.sin(ang) * 124)
        dh.line([(128, 128), (x1, y1)], fill=20, width=3)
        dc.line([(128, 128), (x1, y1)], fill=(22, 14, 16), width=3)
    previews.append(("cracked_arena", save_pbr_set("cracked_arena", col, h.filter(ImageFilter.GaussianBlur(0.7)),
        Image.eval(n, lambda v: max(130, min(240, int(190 + (v - 128) * 0.26)))), 4.8)))

    # 7. apt_wood (Quiet 2:00 bedroom floorboards)
    n = tile_noise(S, 701, scale=24, octaves=4).resize((S * 4, S)).crop((0, 0, S, S))
    col = colorize_from_noise(n, (66, 46, 32), (118, 84, 58))
    h = n.copy()
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    for y in range(0, S, 32):
        dh.line([(0, y), (S, y)], fill=34, width=2)
        dc.line([(0, y), (S, y)], fill=(32, 22, 16), width=2)
    previews.append(("apt_wood", save_pbr_set("apt_wood", col, h, Image.eval(n, lambda v: max(75, min(185, int(124 + (v - 128) * 0.25)))), 2.8)))

    # 8. apt_plaster (Dim quiet bedroom plaster walls)
    n = tile_noise(S, 801, scale=18, octaves=4)
    col = colorize_from_noise(n, (48, 56, 72), (82, 92, 112))
    previews.append(("apt_plaster", save_pbr_set("apt_plaster", col, n, Image.eval(n, lambda v: max(165, min(242, int(204 + (v - 128) * 0.2)))), 2.2)))

    # 9. dark_steel (Forged cleaver / armor iron)
    n = tile_noise(S, 901, scale=10, octaves=4)
    col = colorize_from_noise(n, (42, 46, 56), (118, 126, 142))
    previews.append(("dark_steel", save_pbr_set("dark_steel", col, n, Image.eval(n, lambda v: max(48, min(145, int(88 + (v - 128) * 0.3)))), 3.4)))

    # 10. gold_armor_metal (Briggs's gilded pauldron & armor trim)
    n = tile_noise(S, 1001, scale=12, octaves=3)
    col = colorize_from_noise(n, (164, 124, 34), (242, 206, 88))
    previews.append(("gold_armor_metal", save_pbr_set("gold_armor_metal", col, n, Image.eval(n, lambda v: max(36, min(115, int(68 + (v - 128) * 0.24)))), 2.6)))

    # 11. goblin_scar_hide (Scarred emerald-obsidian boss skin!)
    n = tile_noise(S, 1101, scale=10, octaves=4)
    col = colorize_from_noise(n, (28, 66, 36), (72, 124, 68))
    h = n.copy()
    dh, dc = ImageDraw.Draw(h), ImageDraw.Draw(col)
    rng = random.Random(1102)
    for _ in range(14):
        x0, y0 = rng.randint(12, S - 12), rng.randint(12, S - 12)
        x1, y1 = x0 + rng.randint(-42, 42), y0 + rng.randint(-28, 28)
        dh.line([(x0, y0), (x1, y1)], fill=52, width=3)
        dc.line([(x0, y0), (x1, y1)], fill=(108, 72, 68), width=3)
    previews.append(("goblin_scar_hide", save_pbr_set("goblin_scar_hide", col, h.filter(ImageFilter.GaussianBlur(0.6)),
        Image.eval(n, lambda v: max(115, min(220, int(166 + (v - 128) * 0.25)))), 4.2)))

    # 12. crimson_velvet (Torn Goblin King war-cloak!)
    n = tile_noise(S, 1201, scale=16, octaves=3)
    col = colorize_from_noise(n, (78, 12, 18), (156, 26, 34))
    previews.append(("crimson_velvet", save_pbr_set("crimson_velvet", col, n, Image.eval(n, lambda v: max(165, min(244, int(208 + (v - 128) * 0.2)))), 3.0)))

    # 13. bone_ivory (Tusks, skull pauldrons & cleaver spine)
    n = tile_noise(S, 1301, scale=14, octaves=3)
    col = colorize_from_noise(n, (168, 152, 124), (236, 224, 198))
    previews.append(("bone_ivory", save_pbr_set("bone_ivory", col, n, Image.eval(n, lambda v: max(85, min(175, int(128 + (v - 128) * 0.26)))), 3.0)))

    # 14. rusted_iron (Goblin King's jagged iron war-crown!)
    n = tile_noise(S, 1401, scale=10, octaves=4)
    col = colorize_from_noise(n, (52, 34, 28), (128, 68, 44))
    previews.append(("rusted_iron", save_pbr_set("rusted_iron", col, n, Image.eval(n, lambda v: max(120, min(235, int(178 + (v - 128) * 0.3)))), 4.0)))

    return previews


def draw_anime_face(
    filename,
    iris_rgb=(48, 68, 92),
    eye_open=0.84,
    pupil_scale=0.88,
    brow_mode="neutral",
    mouth_mode="calm",
    tired_lines=False,
    cheek_bruise=False,
    sweat_drop=False,
    gold_glint=False,
    cyan_glint=False,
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
            d.arc([cx - 48, eye_y + eh - 4, cx + 48, eye_y + eh + 28], 12, 168, fill=(46, 36, 52, 134), width=5)
    if cheek_bruise:
        d.line([(326, 296), (388, 316)], fill=(158, 32, 34, 225), width=7)
        d.line([(338, 314), (378, 328)], fill=(158, 32, 34, 180), width=5)
        d.line([(128, 304), (176, 292)], fill=(142, 34, 42, 175), width=5)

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
        if brow_mode == "fierce":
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
        else:
            pts = [(x_in, by + 6), (cx, by + 2), (x_out, by + 8)]
        d.line(pts, fill=ink, width=13, joint="curve")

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
    elif mouth_mode == "shout":
        d.rounded_rectangle([202, my - 20, 310, my + 38], radius=14, fill=(132, 30, 40, 255), outline=ink, width=9)
        d.rectangle([214, my - 14, 298, my - 2], fill=(252, 252, 255, 255))
    elif mouth_mode == "terror":
        d.rounded_rectangle([210, my - 14, 302, my + 42], radius=16, fill=(76, 22, 32, 255), outline=ink, width=9)
        d.rectangle([222, my - 10, 290, my + 2], fill=(250, 250, 255, 255))

    img.save(os.path.join(FACE_DIR, filename), optimize=True)
    return img


def build_all_faces():
    specs = [
        # Gary (Awakened Master in Hunter Jacket — calm, steel-eyed, deadly!)
        ("hero_closed.png",     dict(iris_rgb=(46, 66, 94), eye_open=0.78, brow_mode="serene",   mouth_mode="calm")),
        ("hero_soften.png",     dict(iris_rgb=(54, 78, 108), eye_open=0.84, brow_mode="soften",  mouth_mode="soften", gold_glint=True)),
        ("hero_calm.png",       dict(iris_rgb=(58, 82, 114), eye_open=0.80, brow_mode="fierce",  mouth_mode="calm",   gold_glint=True)),
        ("hero_glow_eyes.png",  dict(iris_rgb=(42, 182, 236), eye_open=0.82, brow_mode="fierce", mouth_mode="calm",   cyan_glint=True)),
        ("hero_battle.png",     dict(iris_rgb=(42, 182, 236), eye_open=0.84, brow_mode="fierce", mouth_mode="grit",   cyan_glint=True)),
        ("hero_payback.png",    dict(iris_rgb=(58, 84, 118), eye_open=0.80, brow_mode="smirk",   mouth_mode="smirk",  gold_glint=True)),
        # Briggs (Full 2-minute emotional arc: cocky swagger -> fierce -> bruised grit -> broken terror -> stunned awe!)
        ("briggs_swagger.png",  dict(iris_rgb=(104, 66, 44), eye_open=0.84, brow_mode="arrogant", mouth_mode="sneer")),
        ("briggs_shout.png",    dict(iris_rgb=(112, 68, 42), eye_open=0.88, brow_mode="fierce",   mouth_mode="shout")),
        ("briggs_grit.png",     dict(iris_rgb=(104, 66, 44), eye_open=0.82, brow_mode="fierce",   mouth_mode="grit",   sweat_drop=True)),
        ("briggs_bruised.png",  dict(iris_rgb=(98, 62, 44),  eye_open=0.78, brow_mode="fierce",   mouth_mode="grit",   cheek_bruise=True, sweat_drop=True, tired_lines=True)),
        ("briggs_flinch.png",   dict(iris_rgb=(98, 62, 44),  eye_open=0.76, brow_mode="flinch",   mouth_mode="grit",   cheek_bruise=True, sweat_drop=True)),
        ("briggs_terror.png",   dict(iris_rgb=(92, 60, 46),  eye_open=1.20, pupil_scale=0.52, brow_mode="dread", mouth_mode="terror", cheek_bruise=True, sweat_drop=True)),
        ("briggs_closed.png",   dict(iris_rgb=(92, 60, 46),  eye_open=0.76, brow_mode="flinch",   mouth_mode="frown",  cheek_bruise=True, sweat_drop=True)),
        ("briggs_stunned.png",  dict(iris_rgb=(98, 68, 52),  eye_open=1.16, pupil_scale=0.58, brow_mode="shock", mouth_mode="gasp",   cheek_bruise=True, sweat_drop=True)),
        # Hunter Squad (Tank, Rogue, Archer)
        ("tank_grit.png",       dict(iris_rgb=(64, 72, 86),  eye_open=0.80, brow_mode="fierce",   mouth_mode="grit")),
        ("tank_panic.png",      dict(iris_rgb=(64, 72, 86),  eye_open=1.18, pupil_scale=0.56, brow_mode="shock", mouth_mode="terror", sweat_drop=True)),
        ("rogue_smirk.png",     dict(iris_rgb=(78, 54, 96),  eye_open=0.82, brow_mode="smirk",    mouth_mode="smirk")),
        ("rogue_panic.png",     dict(iris_rgb=(78, 54, 96),  eye_open=1.18, pupil_scale=0.56, brow_mode="dread", mouth_mode="terror", sweat_drop=True)),
        ("archer_focus.png",    dict(iris_rgb=(46, 92, 74),  eye_open=0.78, brow_mode="fierce",   mouth_mode="calm")),
        ("archer_panic.png",    dict(iris_rgb=(46, 92, 74),  eye_open=1.18, pupil_scale=0.56, brow_mode="shock", mouth_mode="gasp",   sweat_drop=True)),
        # Extra stunned squad survivor face
        ("squad_awe.png",       dict(iris_rgb=(68, 80, 96),  eye_open=1.14, pupil_scale=0.64, brow_mode="shock", mouth_mode="gasp")),
        ("briggs_shock.png",    dict(iris_rgb=(104, 66, 44), eye_open=1.18, pupil_scale=0.56, brow_mode="shock", mouth_mode="gasp",   sweat_drop=True)),
    ]
    return [(fn, draw_anime_face(fn, **kw)) for fn, kw in specs]


def build_decals():
    # 1. Crimson A-RANK RED GATE OVERRIDE holographic wrist/air warning (Iconic skull + red padlock + danger bars — zero leaked jargon!)
    rg = Image.new("RGBA", (512, 384), (24, 4, 10, 238))
    dr = ImageDraw.Draw(rg)
    dr.rounded_rectangle([12, 12, 500, 372], radius=16, outline=(255, 42, 56, 255), width=9)
    for cx, cy, sx, sy in ((24,24,1,1),(488,24,-1,1),(24,360,1,-1),(488,360,-1,-1)):
        dr.line([(cx, cy), (cx + sx*34, cy)], fill=(255, 186, 92, 255), width=6)
        dr.line([(cx, cy), (cx, cy + sy*34)], fill=(255, 186, 92, 255), width=6)
    # Caution hazard header bar
    dr.rounded_rectangle([28, 28, 484, 76], radius=6, fill=(186, 18, 28, 245))
    # Big glowing crimson warning triangle + exclamation mark!
    dr.polygon([(256, 96), (156, 264), (356, 264)], fill=(232, 34, 46, 255), outline=(255, 224, 160, 255), width=8)
    dr.rounded_rectangle([244, 144, 268, 212], radius=6, fill=(255, 245, 235, 255))
    dr.ellipse([242, 224, 270, 252], fill=(255, 245, 235, 255))
    # Bottom A-Rank danger meter maxed crimson!
    dr.rounded_rectangle([62, 290, 450, 342], radius=10, fill=(48, 8, 14, 245), outline=(255, 84, 92, 255), width=5)
    for k in range(8):
        x0 = 74 + k * 46
        dr.rounded_rectangle([x0, 300, x0 + 36, 332], radius=4, fill=(255, 54, 62, 255) if k < 6 else (255, 198, 56, 255))
    rg.save(os.path.join(DECAL_DIR, "red_gate_override.png"), optimize=True)

    # 2. Real-World Translucent Cyan System Panel (Quiet Sc 11 Mount Hua plum blossom crest + full power bars!)
    rw = Image.new("RGBA", (512, 384), (6, 24, 42, 218))
    ds = ImageDraw.Draw(rw)
    ds.rounded_rectangle([12, 12, 500, 372], radius=16, outline=(62, 224, 255, 255), width=7)
    for cx, cy, sx, sy in ((24,24,1,1),(488,24,-1,1),(24,360,1,-1),(488,360,-1,-1)):
        ds.line([(cx, cy), (cx + sx*32, cy)], fill=(255, 224, 118, 255), width=6)
        ds.line([(cx, cy), (cx, cy + sy*32)], fill=(255, 224, 118, 255), width=6)
    for k in range(5):
        ang = k * (math.pi * 2 / 5) - math.pi / 2
        px, py = 256 + math.cos(ang) * 34, 122 + math.sin(ang) * 34
        ds.ellipse([px - 22, py - 22, px + 22, py + 22], fill=(255, 168, 198, 245), outline=(255, 232, 148, 255), width=4)
    ds.ellipse([240, 106, 272, 138], fill=(255, 218, 86, 255))
    for idx, (col, wbar) in enumerate([((62, 232, 255, 255), 392), ((255, 206, 68, 255), 392), ((255, 116, 152, 255), 360)]):
        y = 204 + idx * 48
        ds.rounded_rectangle([60, y, 452, y + 28], radius=8, fill=(14, 42, 68, 235), outline=(82, 198, 245, 210), width=3)
        ds.rounded_rectangle([64, y + 4, 64 + wbar - 8, y + 24], radius=6, fill=col)
    rw.save(os.path.join(DECAL_DIR, "system_realworld_sync.png"), optimize=True)

    # 3. C-Rank Blue Hunter Raid Gate Scanner Icon (Sc 01 safe blue ring)
    cr = Image.new("RGBA", (512, 384), (8, 22, 40, 228))
    dc = ImageDraw.Draw(cr)
    dc.rounded_rectangle([12, 12, 500, 372], radius=16, outline=(56, 188, 255, 255), width=8)
    dc.ellipse([166, 68, 346, 248], outline=(82, 224, 255, 255), width=14)
    dc.ellipse([198, 100, 314, 216], fill=(24, 118, 196, 230), outline=(196, 244, 255, 255), width=6)
    dc.rounded_rectangle([84, 286, 428, 336], radius=10, fill=(16, 48, 82, 235), outline=(82, 212, 255, 255), width=4)
    dc.rounded_rectangle([92, 294, 238, 328], radius=6, fill=(72, 218, 255, 255))
    cr.save(os.path.join(DECAL_DIR, "c_rank_board.png"), optimize=True)


def build_qa_sheet(pbr_previews, face_previews):
    cell = 160
    sheet = Image.new("RGB", (cell * 8, cell * 5), (18, 20, 28))
    skin = (236, 198, 170)
    for i, (_, im) in enumerate(pbr_previews[:14]):
        r, c = divmod(i, 8)
        sheet.paste(im.resize((cell - 6, cell - 6), Image.Resampling.BICUBIC), (c * cell + 3, r * cell + 3))
    for i, (_, im) in enumerate(face_previews[:22]):
        r, c = divmod(i, 8)
        bg = Image.new("RGBA", (cell - 6, cell - 6), skin + (255,))
        bg.alpha_composite(im.resize((cell - 6, cell - 6), Image.Resampling.BICUBIC))
        sheet.paste(bg.convert("RGB"), (c * cell + 3, (r + 2) * cell + 3))
    out = os.path.join(QC_DIR, "pbr-and-faces-qa.png")
    sheet.save(out, optimize=True)
    print(f"[DONE] Ep 2 built {len(pbr_previews)} PBR sets ({len(pbr_previews)*4} maps), {len(face_previews)} faces, 3 decals -> {out}")


if __name__ == "__main__":
    pbr = build_all_pbr()
    faces = build_all_faces()
    build_decals()
    build_qa_sheet(pbr, faces)
