#!/usr/bin/env python3
"""
Episode 4: The Shattered Crystal — PBR Marble/Gold/Carpet/Crystal Textures,
Diegetic World Decals & New Dual-Layer CahBoo Faces (`build_ep4_textures.py`)
=============================================================================
Zero numpy dependency — runs identically on Android Termux and GitHub Actions!
Produces:
  1. 4 brand-new 512x512 seamless PBR sets (`_col`, `_rgh`, `_nrm`, `_ao`):
     - `guild_white_marble`
     - `guild_gold_trim`
     - `royal_crimson_carpet`
     - `sapphire_crystal_veins`
  2. 4 diegetic world graphics (100% in-world, zero meta/clue text):
     - `retest_e12.png`           (cold grey Guild scanner readout: RANK E / POWER 12)
     - `retest_err.png`           (overloaded fracture readout: ERROR / ???)
     - `chairman_seal_dossier.png`(5-petal Mount Hua Association archive diagram)
     - `clock_0000.png`           (midnight 00:00 apartment wall clock)
  3. Dual-layer CahBoo face sprites in `assets/textures/faces/dual/`:
     - Copies all reusable Gary/Briggs/Mouth/FX sprites from Ep 3's upgraded kit
     - Generates crisp 4x-supersampled eye sprites for Vance, Kael, Chairman, Clerk, Master Tom!
"""
import math
import os
import random
import shutil
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
sys.path.insert(0, os.path.join(REPO_ROOT, "scripts"))

from build_dual_layer_face_kit import draw_eyes_layer

PBR_DIR = os.path.join(PROJ_DIR, "assets", "textures", "pbr")
DECAL_DIR = os.path.join(PROJ_DIR, "assets", "textures", "decals")
DUAL_DIR = os.path.join(PROJ_DIR, "assets", "textures", "faces", "dual")
EP3_DUAL_DIR = os.path.join(REPO_ROOT, "projects", "carry-my-bags-ep3-red-gate", "assets", "textures", "faces", "dual")
GLOBAL_DUAL_DIR = os.path.join(REPO_ROOT, "assets", "textures", "faces", "dual")

os.makedirs(PBR_DIR, exist_ok=True)
os.makedirs(DECAL_DIR, exist_ok=True)
os.makedirs(DUAL_DIR, exist_ok=True)

S = 512


def fbm_gray(rng, size=S):
    acc = [0.0] * (size * size)
    for freq, amp in ((6, 0.44), (12, 0.26), (24, 0.16), (48, 0.09), (96, 0.05)):
        small = Image.new("L", (freq, freq))
        small.putdata([rng.randrange(256) for _ in range(freq * freq)])
        up = list(small.resize((size, size), Image.Resampling.BICUBIC).getdata())
        for i, v in enumerate(up):
            acc[i] += (v / 255.0) * amp
    lo, hi = min(acc), max(acc)
    span = max(1e-6, hi - lo)
    return [(v - lo) / span for v in acc]


def height_img_to_normal(h_img, strength=2.8):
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


def save_pbr_set(name, col_im, h_im, r_im, ao_im, norm_str=2.6):
    nrm_im = height_img_to_normal(h_im.filter(ImageFilter.GaussianBlur(radius=1.1)), strength=norm_str)
    col_im.save(os.path.join(PBR_DIR, f"{name}_col.png"))
    r_im.save(os.path.join(PBR_DIR, f"{name}_rgh.png"))
    ao_im.filter(ImageFilter.GaussianBlur(radius=1.4)).save(os.path.join(PBR_DIR, f"{name}_ao.png"))
    nrm_im.save(os.path.join(PBR_DIR, f"{name}_nrm.png"))
    print(f"  [PBR] {name} (col/rgh/ao/nrm)", flush=True)


def build_pbr_maps():
    # 1. SUNLIT GUILD WHITE MARBLE (warm ivory marble + subtle gold-slate veins + inlaid tile grout)
    rng = random.Random(401)
    n1 = fbm_gray(rng, S)
    n2 = fbm_gray(rng, S)
    col, h, r, ao = [], [], [], []
    for y in range(S):
        yf = y / float(S)
        row = y * S
        gy = min(y % 256, 256 - (y % 256))
        for x in range(S):
            xf = x / float(S)
            v1, v2 = n1[row + x], n2[row + x]
            # Organic marble veining
            wave = abs(math.sin((xf * 3.0 + yf * 2.0 + v1 * 2.4) * math.pi))
            vein = max(0.0, 1.0 - wave * 5.2) ** 1.8
            gold_vein = max(0.0, 1.0 - abs(math.sin((xf * 2.0 - yf * 3.0 + v2 * 2.1) * math.pi)) * 8.0) ** 2.2
            gx = min(x % 256, 256 - (x % 256))
            grout = 1.0 if (gx < 3 or gy < 3) else 0.0

            base_r = 238 - vein * 48 - grout * 54 + (v2 - 0.5) * 14
            base_g = 232 - vein * 46 - grout * 52 + (v2 - 0.5) * 12
            base_b = 222 - vein * 40 - grout * 46 + (v2 - 0.5) * 10
            # Subtle royal gold-ochre mineral vein
            base_r = base_r * (1 - gold_vein * 0.45) + 218 * (gold_vein * 0.45)
            base_g = base_g * (1 - gold_vein * 0.45) + 184 * (gold_vein * 0.45)
            base_b = base_b * (1 - gold_vein * 0.45) + 106 * (gold_vein * 0.45)

            col.append((int(max(0, min(255, base_r))), int(max(0, min(255, base_g))), int(max(0, min(255, base_b)))))
            hv = 0.72 - grout * 0.52 - vein * 0.08 + (v1 - 0.5) * 0.06
            h.append(int(max(0, min(255, hv * 255))))
            rv = 58 + grout * 150 + vein * 36 + (v2 - 0.5) * 20
            r.append(int(max(24, min(245, rv))))
            ao.append(int(max(115, min(255, 244 - grout * 92 - vein * 16))))

    col_im = Image.new("RGB", (S, S)); col_im.putdata(col)
    h_im = Image.new("L", (S, S)); h_im.putdata(h)
    r_im = Image.new("L", (S, S)); r_im.putdata(r)
    ao_im = Image.new("L", (S, S)); ao_im.putdata(ao)
    save_pbr_set("guild_white_marble", col_im, h_im, r_im, ao_im, norm_str=2.2)

    # 2. ROYAL GUILD GOLD TRIM (fluted brushed guild brass-gold)
    rng = random.Random(402)
    n = fbm_gray(rng, S)
    col, h, r, ao = [], [], [], []
    for y in range(S):
        yf = y / float(S)
        row = y * S
        rib = 0.5 + 0.5 * math.sin(yf * 16.0 * math.pi)
        for x in range(S):
            xf = x / float(S)
            nv = n[row + x]
            brush = 0.5 + 0.5 * math.sin((xf * 180.0 + nv * 1.8) * math.pi)
            hv = 0.42 + 0.36 * rib + (brush - 0.5) * 0.08 + (nv - 0.5) * 0.10
            sh = 0.80 + 0.28 * hv
            col.append((int(min(255, 232 * sh)), int(min(255, 186 * sh)), int(min(255, 72 * sh))))
            h.append(int(max(0, min(255, hv * 255))))
            r.append(int(max(32, min(140, 56 + (1 - rib) * 34 + (nv - 0.5) * 22))))
            ao.append(int(max(135, min(255, 210 + rib * 42))))
    col_im = Image.new("RGB", (S, S)); col_im.putdata(col)
    h_im = Image.new("L", (S, S)); h_im.putdata(h)
    r_im = Image.new("L", (S, S)); r_im.putdata(r)
    ao_im = Image.new("L", (S, S)); ao_im.putdata(ao)
    save_pbr_set("guild_gold_trim", col_im, h_im, r_im, ao_im, norm_str=3.0)

    # 3. ROYAL CRIMSON VELVET CARPET (deep crimson weave + woven gold runner borders!)
    rng = random.Random(403)
    n = fbm_gray(rng, S)
    col, h, r, ao = [], [], [], []
    for y in range(S):
        yf = y / float(S)
        row = y * S
        wy = math.sin(yf * 256.0 * math.pi)
        for x in range(S):
            xf = x / float(S)
            nv = n[row + x]
            weave = 0.5 + 0.25 * math.sin(xf * 256.0 * math.pi) * wy
            # Woven gold border stripes near x = 0.06..0.11 and 0.89..0.94
            edge_dist = min(xf, 1.0 - xf)
            is_gold = (0.045 <= edge_dist <= 0.085) or (0.105 <= edge_dist <= 0.122)
            # Subtle central damask diamond motif
            damask = 0.5 + 0.5 * math.sin((xf * 10.0 + yf * 10.0) * math.pi) * math.sin((xf * 10.0 - yf * 10.0) * math.pi)
            if is_gold:
                sh = 0.84 + 0.24 * weave + (nv - 0.5) * 0.10
                col.append((int(min(255, 224 * sh)), int(min(255, 178 * sh)), int(min(255, 68 * sh))))
                r.append(132)
            else:
                sh = 0.78 + 0.18 * weave + 0.14 * damask + (nv - 0.5) * 0.12
                col.append((int(min(255, 134 * sh)), int(min(255, 24 * sh)), int(min(255, 38 * sh))))
                r.append(int(max(175, min(246, 214 + (nv - 0.5) * 28))))
            hv = 0.5 + (weave - 0.5) * 0.28 + (0.12 if is_gold else damask * 0.08)
            h.append(int(max(0, min(255, hv * 255))))
            ao.append(int(max(145, min(255, 224 + (hv - 0.5) * 44))))
    col_im = Image.new("RGB", (S, S)); col_im.putdata(col)
    h_im = Image.new("L", (S, S)); h_im.putdata(h)
    r_im = Image.new("L", (S, S)); r_im.putdata(r)
    ao_im = Image.new("L", (S, S)); ao_im.putdata(ao)
    save_pbr_set("royal_crimson_carpet", col_im, h_im, r_im, ao_im, norm_str=2.4)

    # 4. SAPPHIRE CRYSTAL VEINS (luminous faceted crystal surface for the Awakening Monolith)
    rng = random.Random(404)
    n = fbm_gray(rng, S)
    col, h, r, ao = [], [], [], []
    for y in range(S):
        yf = y / float(S)
        row = y * S
        for x in range(S):
            xf = x / float(S)
            nv = n[row + x]
            facet = abs(math.sin((xf * 5.0 + yf * 3.0) * math.pi)) * 0.55 + abs(math.cos((xf * 3.0 - yf * 6.0) * math.pi)) * 0.45
            shimmer = max(0.0, 1.0 - abs(math.sin((xf * 7.0 + yf * 4.0 + nv * 1.6) * math.pi)) * 6.5)
            col.append((
                int(max(0, min(255, 36 + facet * 52 + shimmer * 110))),
                int(max(0, min(255, 138 + facet * 76 + shimmer * 95))),
                int(max(0, min(255, 214 + facet * 38 + shimmer * 40))),
            ))
            h.append(int(max(0, min(255, (0.35 + facet * 0.55) * 255))))
            r.append(int(max(14, min(92, 26 + (1 - facet) * 44))))
            ao.append(int(max(170, min(255, 226 + facet * 28))))
    col_im = Image.new("RGB", (S, S)); col_im.putdata(col)
    h_im = Image.new("L", (S, S)); h_im.putdata(h)
    r_im = Image.new("L", (S, S)); r_im.putdata(r)
    ao_im = Image.new("L", (S, S)); ao_im.putdata(ao)
    save_pbr_set("sapphire_crystal_veins", col_im, h_im, r_im, ao_im, norm_str=3.4)


def load_bold_font(size):
    candidates = [
        os.path.join(REPO_ROOT, "assets", "fonts", "LilitaOne-Regular.ttf"),
        "/system/fonts/Roboto-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
        "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


def draw_five_petal_emblem(d, cx, cy, r_outer, fill_rgb, outline_rgb, width=8):
    """Draw a crisp iconic 5-petal Mount Hua plum blossom emblem."""
    # Outer circular meridian ring
    d.ellipse((cx - r_outer - 22, cy - r_outer - 22, cx + r_outer + 22, cy + r_outer + 22), outline=outline_rgb, width=width)
    d.ellipse((cx - r_outer - 38, cy - r_outer - 38, cx + r_outer + 38, cy + r_outer + 38), outline=(*outline_rgb[:3], 150), width=max(3, width // 2))
    # 5 notched plum petals radially around center
    for k in range(5):
        ang = -math.pi * 0.5 + k * (math.tau / 5.0)
        px = cx + math.cos(ang) * (r_outer * 0.56)
        py = cy + math.sin(ang) * (r_outer * 0.56)
        pr = r_outer * 0.40
        d.ellipse((px - pr, py - pr, px + pr, py + pr), fill=fill_rgb, outline=outline_rgb, width=width)
        # Subtle petal tip notch line
        nx = cx + math.cos(ang) * (r_outer * 0.94)
        ny = cy + math.sin(ang) * (r_outer * 0.94)
        ix = cx + math.cos(ang) * (r_outer * 0.68)
        iy = cy + math.sin(ang) * (r_outer * 0.68)
        d.line([(nx, ny), (ix, iy)], fill=outline_rgb, width=max(4, width - 2))
    # Central stamen ring
    cr = r_outer * 0.22
    d.ellipse((cx - cr, cy - cr, cx + cr, cy + cr), fill=outline_rgb, outline=fill_rgb, width=max(3, width // 2))


def build_diegetic_decals():
    # 1. Cold grey Hunter Guild Awakening Scanner readout (`retest_e12.png`)
    im = Image.new("RGBA", (512, 320), (14, 20, 32, 224))
    d = ImageDraw.Draw(im, "RGBA")
    d.rounded_rectangle((10, 10, 502, 310), radius=24, fill=(18, 26, 40, 232), outline=(124, 148, 176, 255), width=7)
    d.rounded_rectangle((22, 22, 490, 298), radius=16, outline=(74, 96, 122, 200), width=3)
    f_big = load_bold_font(124)
    f_sub = load_bold_font(48)
    f_top = load_bold_font(28)
    d.text((256, 48), "HUNTER REGISTRY", fill=(142, 162, 186, 235), font=f_top, anchor="mm")
    d.line([(46, 74), (466, 74)], fill=(96, 118, 142, 200), width=3)
    d.text((256, 152), "RANK E", fill=(208, 216, 226, 255), font=f_big, anchor="mm")
    d.text((256, 248), "POWER : 12", fill=(164, 178, 196, 255), font=f_sub, anchor="mm")
    im.save(os.path.join(DECAL_DIR, "retest_e12.png"))

    # 2. Fractured golden overload readout (`retest_err.png`) right before crystal detonation!
    im2 = Image.new("RGBA", (512, 320), (32, 16, 12, 236))
    d2 = ImageDraw.Draw(im2, "RGBA")
    d2.rounded_rectangle((10, 10, 502, 310), radius=24, fill=(44, 22, 14, 240), outline=(255, 202, 64, 255), width=8)
    d2.text((256, 52), "OVERLOAD", fill=(255, 110, 74, 255), font=load_bold_font(34), anchor="mm")
    d2.text((256, 156), "ERROR", fill=(255, 214, 72, 255), font=load_bold_font(114), anchor="mm")
    d2.text((256, 248), "POWER : ???", fill=(255, 238, 156, 255), font=load_bold_font(48), anchor="mm")
    # Jagged gold fracture veins across scanner panel
    d2.line([(40, 290), (165, 195), (270, 212), (430, 82)], fill=(255, 234, 112, 255), width=6)
    d2.line([(165, 195), (120, 78)], fill=(255, 208, 72, 230), width=4)
    im2.save(os.path.join(DECAL_DIR, "retest_err.png"))

    # 3. Chairman's Association Dossier Tablet (`chairman_seal_dossier.png`) — matching 5-petal Mount Hua Seal!
    im3 = Image.new("RGBA", (512, 512), (10, 14, 24, 255))
    d3 = ImageDraw.Draw(im3, "RGBA")
    d3.rounded_rectangle((12, 12, 500, 500), radius=26, fill=(14, 20, 34, 255), outline=(228, 184, 72, 255), width=8)
    d3.rounded_rectangle((28, 28, 484, 484), radius=18, outline=(96, 136, 182, 180), width=3)
    d3.text((256, 60), "SEAL ARCHIVE 00", fill=(238, 196, 86, 255), font=load_bold_font(30), anchor="mm")
    d3.line([(54, 88), (458, 88)], fill=(228, 184, 72, 200), width=3)
    draw_five_petal_emblem(d3, 256, 258, 118, (255, 186, 48, 235), (255, 240, 168, 255), width=7)
    # Minimal stylized data lines at bottom
    for ly, lw in ((418, 320), (442, 240), (464, 290)):
        d3.rounded_rectangle((256 - lw // 2, ly, 256 + lw // 2, ly + 10), radius=5, fill=(120, 178, 232, 190))
    im3.save(os.path.join(DECAL_DIR, "chairman_seal_dossier.png"))

    # 4. Midnight Apartment Wall Clock (`clock_0000.png`)
    im4 = Image.new("RGBA", (512, 256), (14, 16, 22, 255))
    d4 = ImageDraw.Draw(im4, "RGBA")
    d4.rounded_rectangle((10, 10, 502, 246), radius=22, fill=(10, 12, 18, 255), outline=(58, 66, 84, 255), width=8)
    d4.text((256, 128), "00:00", fill=(255, 62, 68, 255), font=load_bold_font(150), anchor="mm")
    im4.save(os.path.join(DECAL_DIR, "clock_0000.png"))
    print(f"  [DECALS] Saved 4 diegetic decals -> {DECAL_DIR}", flush=True)


def build_ep4_dual_faces():
    # First copy all existing upgraded Ep 3 dual-layer sprites (Gary, Briggs, upgraded curved mouths & fx!)
    copied = 0
    for src_dir in (GLOBAL_DUAL_DIR, EP3_DUAL_DIR):
        if os.path.isdir(src_dir):
            for fn in os.listdir(src_dir):
                if fn.endswith(".png"):
                    shutil.copy2(os.path.join(src_dir, fn), os.path.join(DUAL_DIR, fn))
                    copied += 1

    # Generate brand-new CahBoo-matched eye layers for Ep 4 cast!
    new_palettes = [
        ("vance",    (178, 128, 56),  None,            True,  False),
        ("kael",     (112, 134, 248), (128, 92, 255),  True,  False),
        ("chairman", (184, 198, 218), None,            True,  False),
        ("clerk",    (118, 96, 82),   None,            False, False),
        ("tom",      (92, 224, 255),  (74, 220, 255),  True,  False),
    ]
    styles = ["open", "half_lid", "narrow", "fierce", "shock", "terror", "blink", "happy_squint", "strain", "glance_l", "glance_r"]
    created = 0
    for who, iris, glow, heavy, goblin in new_palettes:
        for st in styles:
            lx = -46 if st == "glance_l" else (46 if st == "glance_r" else 0)
            im = draw_eyes_layer(st, iris, glow, look_x=lx, heavy_brows=heavy, goblin=goblin)
            sm = im.resize((512, 512), Image.Resampling.LANCZOS)
            sm.save(os.path.join(DUAL_DIR, f"eyes_{who}_{st}.png"), "PNG")
            created += 1
    print(f"  [FACES] Copied {copied} shared layers + created {created} brand-new Ep 4 eye sprites -> {DUAL_DIR}", flush=True)


def main():
    print("=== Building Episode 4 PBR Maps, Diegetic Decals & Dual-Layer Faces ===")
    build_pbr_maps()
    build_diegetic_decals()
    build_ep4_dual_faces()
    print("=== EPISODE 4 TEXTURE & FACE KIT COMPLETE ===")


if __name__ == "__main__":
    main()
