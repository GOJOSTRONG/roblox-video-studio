#!/data/data/com.termux/files/usr/bin/env python3
"""
Procedural High-Quality Roblox PBR-Inspired Texture & Post-Processing Library.
Generates tileable Roblox Enum.Material textures (Grass+Studs, Cobblestone, WoodPlanks,
Neon Gold, Cosmic ForceField, Woven Fabric, Dark Crimson Masonry) and applies
Roblox Lighting post-processing (BloomEffect, SunRaysEffect, ColorCorrectionEffect, Vignette).
"""

import math
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter


def _hash2(x: int, y: int, seed: int = 1337) -> float:
    n = (x * 374761393 + y * 668265263 + seed * 1442695041) & 0x7FFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0x7FFFFFFF
    return (n ^ (n >> 16)) / 2147483647.0


def make_stud_tile(size=128, base_rgb=(78, 192, 78), alt_rgb=None, mode="grass", seed=7):
    """
    Generate a crisp Roblox BasePart top texture with authentic raised circular bevelled studs
    plus material micro-detail (grass blades, cobblestone mortar, metallic sheen, or crimson basalt).
    """
    im = Image.new("RGBA", (size, size), base_rgb + (255,))
    d = ImageDraw.Draw(im)
    r0, g0, b0 = base_rgb

    if mode == "grass":
        # Roblox Grass material: layered sunlit turf blades + subtle soil speckles
        for i in range(180):
            gx = int(_hash2(i, 1, seed) * size)
            gy = int(_hash2(i, 2, seed) * size)
            gh = 5 + int(_hash2(i, 3, seed) * 9)
            delta = int((_hash2(i, 4, seed) - 0.45) * 42)
            col = (max(0, min(255, r0 + delta)), max(0, min(255, g0 + delta + 6)), max(0, min(255, b0 + delta // 2)), 255)
            d.line([(gx, gy), (gx + (1 if i % 2 else -1), gy - gh)], fill=col, width=2)
    elif mode == "cobble":
        # Roblox Cobblestone masonry blocks with mortar lines + surface grit
        mortar = (max(0, r0 - 34), max(0, g0 - 34), max(0, b0 - 30), 255)
        d.rectangle((0, 0, size, size), fill=mortar)
        rows = [(0, 42, [0, 62, 128]), (42, 86, [0, 32, 96, 128]), (86, 128, [0, 68, 128])]
        bi = 0
        for y0, y1, xs in rows:
            for j in range(len(xs) - 1):
                bi += 1
                delta = int((_hash2(bi, 9, seed) - 0.5) * 28)
                col = (max(0, min(255, r0 + delta)), max(0, min(255, g0 + delta)), max(0, min(255, b0 + delta)), 255)
                hi = (min(255, col[0] + 22), min(255, col[1] + 22), min(255, col[2] + 24), 255)
                d.rounded_rectangle((xs[j] + 3, y0 + 3, xs[j + 1] - 3, y1 - 3), radius=6, fill=col)
                d.line([(xs[j] + 6, y0 + 5), (xs[j + 1] - 6, y0 + 5)], fill=hi, width=2)
    elif mode == "wood":
        # Roblox WoodPlanks: horizontal planks with bevel highlights & grain streaks
        for p in range(4):
            y0 = p * (size // 4)
            y1 = (p + 1) * (size // 4)
            delta = int((_hash2(p, 21, seed) - 0.5) * 26)
            col = (max(0, min(255, r0 + delta)), max(0, min(255, g0 + delta)), max(0, min(255, b0 + delta)), 255)
            d.rectangle((0, y0, size, y1), fill=col)
            d.line([(0, y0 + 1), (size, y0 + 1)], fill=(min(255, col[0] + 28), min(255, col[1] + 22), min(255, col[2] + 14), 255), width=2)
            d.line([(0, y1 - 2), (size, y1 - 2)], fill=(max(0, col[0] - 42), max(0, col[1] - 34), max(0, col[2] - 24), 255), width=3)
            for s in range(14):
                gy = y0 + 4 + int(_hash2(p * 20 + s, 5, seed) * (size // 4 - 8))
                gx = int(_hash2(p * 20 + s, 6, seed) * size)
                gl = 18 + int(_hash2(p * 20 + s, 7, seed) * 44)
                d.line([(gx, gy), (gx + gl, gy)], fill=(max(0, col[0] - 18), max(0, col[1] - 15), max(0, col[2] - 10), 190), width=1)
        return im
    elif mode == "gold_metal":
        # Brushed golden tile with diagonal metallic sheen
        for y in range(size):
            sh = int(18 * math.sin((y / size) * math.pi * 2.0))
            d.line([(0, y), (size, y)], fill=(min(255, max(0, r0 + sh)), min(255, max(0, g0 + sh)), min(255, max(0, b0 + sh // 2)), 255))
        d.rectangle((2, 2, size - 3, size - 3), outline=(min(255, r0 + 55), min(255, g0 + 45), min(255, b0 + 20), 255), width=3)
    elif mode == "crimson_void":
        # Cracked dark volcanic basalt with faint glowing crimson veins
        for i in range(12):
            x1 = int(_hash2(i, 1, seed) * size)
            y1 = int(_hash2(i, 2, seed) * size)
            x2 = x1 + int((_hash2(i, 3, seed) - 0.5) * 60)
            y2 = y1 + int((_hash2(i, 4, seed) - 0.5) * 60)
            d.line([(x1, y1), (x2, y2)], fill=(145, 22, 34, 150), width=2)

    # Subtle outer bevel border for crisp Roblox part separation
    d.rectangle((0, 0, size - 1, size - 1), outline=(max(0, r0 - 26), max(0, g0 - 26), max(0, b0 - 24), 170), width=2)

    # Classic 2x2 Roblox Raised Circular Studs with top-left specular crescent & bottom-right shadow!
    step = size // 2
    rad = int(size * 0.145)
    hi_c = (min(255, r0 + 44), min(255, g0 + 44), min(255, b0 + 42), 235)
    top_c = (min(255, r0 + 18), min(255, g0 + 18), min(255, b0 + 18), 235)
    sh_c = (max(0, r0 - 38), max(0, g0 - 38), max(0, b0 - 35), 215)
    for sy in (step // 2, step + step // 2):
        for sx in (step // 2, step + step // 2):
            d.ellipse((sx - rad + 2, sy - rad + 3, sx + rad + 2, sy + rad + 3), fill=sh_c)
            d.ellipse((sx - rad, sy - rad, sx + rad, sy + rad), fill=top_c, outline=hi_c, width=2)
            # Inner classic Roblox stud recessed ring highlight
            ir = max(3, int(rad * 0.52))
            d.arc((sx - ir, sy - ir, sx + ir, sy + ir), start=195, end=330, fill=hi_c, width=2)
    return im


def make_fabric_cardigan(size=128):
    """High-detail Roblox Fabric material for MC's signature blue-and-white checkered cardigan."""
    im = Image.new("RGBA", (size, size), (240, 247, 255, 255))
    d = ImageDraw.Draw(im)
    cell = size // 4
    for r in range(4):
        for c in range(4):
            if (r + c) % 2 == 0:
                d.rectangle((c * cell, r * cell, (c + 1) * cell, (r + 1) * cell), fill=(142, 194, 252, 255))
    # Woven knit cross-hatch texture
    for y in range(0, size, 4):
        d.line([(0, y), (size, y)], fill=(120, 155, 200, 35), width=1)
    for x in range(0, size, 4):
        d.line([(x, 0), (x, size)], fill=(255, 255, 255, 38), width=1)
    # V-neck white undershirt collar + cardigan button placket + tiny cute star pins
    d.polygon([(size * 0.34, 0), (size * 0.66, 0), (size * 0.50, size * 0.28)], fill=(255, 255, 255, 255), outline=(148, 163, 184, 255))
    d.rectangle((size * 0.45, size * 0.25, size * 0.55, size), fill=(224, 238, 255, 255), outline=(120, 145, 180, 255), width=2)
    for by in (int(size * 0.38), int(size * 0.60), int(size * 0.82)):
        d.ellipse((size * 0.47, by, size * 0.53, by + 8), fill=(71, 85, 105, 255))
    return im


def make_denim_tex(size=96):
    """Textured dark charcoal denim jeans matching MC reference artwork."""
    im = Image.new("RGBA", (size, size), (38, 42, 50, 255))
    d = ImageDraw.Draw(im)
    for i in range(180):
        x = int(_hash2(i, 11, 99) * size)
        y = int(_hash2(i, 12, 99) * size)
        d.line([(x, y), (x + 2, y + 6)], fill=(62, 68, 78, 160), width=1)
    d.line([(size // 2, 0), (size // 2, size)], fill=(20, 22, 28, 220), width=3)
    return im


def make_suit_tex(size=128):
    """Mayor's tailored dark navy Roblox suit with gold silk sash & metallic lapel."""
    im = Image.new("RGBA", (size, size), (26, 36, 54, 255))
    d = ImageDraw.Draw(im)
    # Fine pinstripe suit fabric
    for x in range(6, size, 12):
        d.line([(x, 0), (x, size)], fill=(42, 56, 82, 110), width=1)
    # Crisp white shirt + gold Mayor tie/sash
    d.polygon([(40, 0), (88, 0), (64, 52)], fill=(241, 245, 249, 255))
    d.polygon([(56, 4), (72, 4), (78, 92), (64, 112), (50, 92)], fill=(245, 158, 11, 255), outline=(146, 64, 14, 255))
    # Gold lapel badge
    d.ellipse((90, 24, 108, 42), fill=(253, 224, 71, 255), outline=(180, 83, 9, 255), width=2)
    return im


def make_hoodie_tex(size=128, base_rgb=(138, 43, 226)):
    """Rich bully's royal-purple Roblox streetwear hoodie with gold drawstrings & pocket."""
    im = Image.new("RGBA", (size, size), base_rgb + (255,))
    d = ImageDraw.Draw(im)
    r0, g0, b0 = base_rgb
    for y in range(0, size, 4):
        d.line([(0, y), (size, y)], fill=(min(255, r0 + 14), min(255, g0 + 10), min(255, b0 + 18), 45), width=1)
    # Gold drawstrings & kangaroo pocket
    d.line([(48, 0), (46, 44)], fill=(253, 224, 71, 255), width=4)
    d.line([(80, 0), (82, 44)], fill=(253, 224, 71, 255), width=4)
    d.rounded_rectangle((22, 74, 106, 120), radius=10, fill=(max(0, r0 - 24), max(0, g0 - 16), max(0, b0 - 24), 255),
                        outline=(233, 213, 255, 180), width=2)
    return im


_VIGNETTE_CACHE = {}
_SUNRAYS_CACHE = {}


def _get_sunrays_overlay(w: int, h: int, ray_color):
    key = (w, h, ray_color)
    if key in _SUNRAYS_CACHE:
        return _SUNRAYS_CACHE[key]
    ray_layer = Image.new("RGBA", (w // 4, h // 4), (0, 0, 0, 0))
    rd = ImageDraw.Draw(ray_layer)
    rw, rh = ray_layer.size
    for sx, spread, alp in [(rw * 0.18, 22, 34), (rw * 0.42, 30, 26), (rw * 0.72, 24, 24)]:
        rd.polygon([(sx - 8, 0), (sx + 10, 0), (sx + spread + 42, rh), (sx + spread - 12, rh)],
                   fill=ray_color + (alp,))
    out = ray_layer.filter(ImageFilter.GaussianBlur(radius=6)).resize((w, h), Image.Resampling.BILINEAR)
    _SUNRAYS_CACHE[key] = out
    return out


def _get_vignette_mask(w: int, h: int, strength: float):
    key = (w, h, round(strength, 2))
    if key in _VIGNETTE_CACHE:
        return _VIGNETTE_CACHE[key]
    v = Image.new("L", (w // 8, h // 8), 255)
    vw, vh = v.size
    cx, cy = vw * 0.5, vh * 0.46
    max_d = math.hypot(cx, cy)
    for y in range(vh):
        for x in range(vw):
            dist = math.hypot(x - cx, y - cy) / max_d
            val = 255 - int(255 * strength * max(0.0, (dist - 0.52) / 0.48) ** 1.7)
            v.putpixel((x, y), max(30, min(255, val)))
    mask = v.resize((w, h), Image.Resampling.BILINEAR)
    _VIGNETTE_CACHE[key] = mask
    return mask


def apply_roblox_post_fx(frame_rgb: Image.Image, bloom_intensity=0.45, bloom_threshold=195, bloom_radius=12,
                         contrast=1.08, saturation=1.14, tint_rgb=None, vignette_strength=0.22,
                         sun_rays=False, ray_color=(255, 244, 190)):
    """
    Apply authentic Roblox Studio Lighting post-processing stack to a rendered 3D frame:
      1. BloomEffect (Threshold -> Downsampled Gaussian Blur -> Additive Screen Blend)
      2. SunRaysEffect (Optional diagonal additive light shafts)
      3. ColorCorrectionEffect (Contrast + Saturation + TintColor)
      4. Cinematic subtle vignette (cached mask)
    """
    w, h = frame_rgb.size
    out = frame_rgb

    # 1. Roblox BloomEffect
    if bloom_intensity > 0.02:
        small = out.resize((w // 4, h // 4), Image.Resampling.BILINEAR)
        lut = [0 if i < bloom_threshold else int((i - bloom_threshold) * 255 / max(1, 255 - bloom_threshold)) for i in range(256)]
        bright = small.point(lut * 3)
        blurred = bright.filter(ImageFilter.GaussianBlur(radius=max(2, bloom_radius // 3)))
        if abs(bloom_intensity - 1.0) > 0.02:
            blurred = blurred.point(lambda v: int(min(255, v * bloom_intensity)))
        bloom_full = blurred.resize((w, h), Image.Resampling.BILINEAR)
        out = ImageChops.add(out, bloom_full)

    # 2. Roblox SunRaysEffect (cached overlay!)
    if sun_rays:
        ray_layer = _get_sunrays_overlay(w, h, ray_color)
        out = Image.alpha_composite(out.convert("RGBA"), ray_layer).convert("RGB")

    # 3. Roblox ColorCorrectionEffect
    if abs(saturation - 1.0) > 0.02:
        out = ImageEnhance.Color(out).enhance(saturation)
    if abs(contrast - 1.0) > 0.02:
        out = ImageEnhance.Contrast(out).enhance(contrast)
    if tint_rgb is not None:
        tint_img = Image.new("RGB", (w, h), tint_rgb)
        out = Image.blend(out, ImageChops.multiply(out, tint_img), 0.35)

    # 4. Subtle Cached Vignette
    if vignette_strength > 0.02:
        v_full = _get_vignette_mask(w, h, vignette_strength)
        dark = Image.new("RGB", (w, h), (0, 0, 0))
        out = Image.composite(out, dark, v_full)

    return out
