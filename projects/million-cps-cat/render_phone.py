#!/usr/bin/env python3
"""
On-Device HD 1080x1920 Roblox Plot-Twist Renderer (Pillow -> FFmpeg Pipe).
Renders the Purrfect Harvest '1,000,000 CPS Cat' short directly on Termux Android
using the real extracted reference sprites, 7 MC facial expression portraits,
Cameraman POV viewfinder HUD, kinetic captions, Edge TTS directed voiceovers,
0.60s hard silence drop, and beat-synced suspense BGM.
"""

import math
import os
import subprocess
import sys
import time
from PIL import Image, ImageDraw, ImageFont

W, H = 1080, 1920
FPS = 24
DURATION = 65.85
TOTAL_FRAMES = int(round(DURATION * FPS))

PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
STUDIO_DIR = os.path.abspath(os.path.join(PROJ_DIR, "..", ".."))
SPRITE_DIR = os.path.join(PROJ_DIR, "assets", "sprites")
AUDIO_DIR = os.path.join(PROJ_DIR, "assets", "audio")
OUT_MP4 = os.path.join(STUDIO_DIR, "export", "shorts-9x16", "million-cps-cat.mp4")
ANDROID_COPY = "/sdcard/Download/million-cps-cat.mp4"


def pick_font(candidates, size):
    for p in candidates:
        if os.path.exists(p):
            try:
                return ImageFont.truetype(p, size)
            except Exception:
                pass
    return ImageFont.load_default()


BOLD_CANDIDATES = [
    "/system/fonts/Roboto-Black.ttf",
    "/system/fonts/Roboto-Bold.ttf",
    "/system/fonts/DroidSans-Bold.ttf",
    "/system/fonts/NotoSans-Bold.ttf",
]
MONO_CANDIDATES = [
    "/system/fonts/DroidSansMono.ttf",
    "/system/fonts/CutiveMono.ttf",
    "/system/fonts/RobotoMono-Bold.ttf",
]

F_CAP = pick_font(BOLD_CANDIDATES, 40)
F_BIG = pick_font(BOLD_CANDIDATES, 56)
F_HUGE = pick_font(BOLD_CANDIDATES, 74)
F_TAG = pick_font(BOLD_CANDIDATES, 26)
F_TAG_BIG = pick_font(BOLD_CANDIDATES, 32)
F_SMALL = pick_font(BOLD_CANDIDATES, 20)
F_MONO = pick_font(MONO_CANDIDATES, 23)
F_MONO_SM = pick_font(MONO_CANDIDATES, 18)
F_MONO_LG = pick_font(MONO_CANDIDATES, 46)


def load_sp(name, width=None, height=None):
    im = Image.open(os.path.join(SPRITE_DIR, name)).convert("RGBA")
    if width and not height:
        height = int(round(im.height * (width / im.width)))
        im = im.resize((width, height), Image.Resampling.LANCZOS)
    elif height and not width:
        width = int(round(im.width * (height / im.height)))
        im = im.resize((width, height), Image.Resampling.LANCZOS)
    elif width and height:
        im = im.resize((width, height), Image.Resampling.LANCZOS)
    return im


def paste_center(canvas, im, cx, cy, scale=1.0, angle=0.0, alpha=1.0):
    if alpha <= 0.01 or scale <= 0.01:
        return
    sp = im
    if abs(scale - 1.0) > 0.015:
        nw = max(2, int(round(sp.width * scale)))
        nh = max(2, int(round(sp.height * scale)))
        sp = sp.resize((nw, nh), Image.Resampling.BILINEAR)
    if abs(angle) > 0.3:
        sp = sp.rotate(-angle, resample=Image.Resampling.BICUBIC, expand=True)
    if alpha < 0.99:
        sp = sp.copy()
        a = sp.getchannel("A").point(lambda v: int(v * alpha))
        sp.putalpha(a)
    x = int(round(cx - sp.width / 2))
    y = int(round(cy - sp.height / 2))
    canvas.paste(sp, (x, y), sp)


def draw_outlined_text(draw, xy, text, font, fill=(255, 255, 255), stroke=(0, 0, 0), sw=4, anchor="mm"):
    draw.text(xy, text, font=font, fill=fill, stroke_width=sw, stroke_fill=stroke, anchor=anchor)


def wrap_lines(draw, text, font, max_w):
    words = text.split()
    lines, cur = [], ""
    for w in words:
        test = (cur + " " + w).strip()
        bbox = draw.textbbox((0, 0), test, font=font)
        if bbox[2] - bbox[0] <= max_w or not cur:
            cur = test
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    return lines


def make_gradient(w, h, top_rgb, bot_rgb):
    im = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(im)
    for y in range(h):
        f = y / max(1, h - 1)
        c = tuple(int(top_rgb[i] + (bot_rgb[i] - top_rgb[i]) * f) for i in range(3))
        d.line([(0, y), (w, y)], fill=c)
    return im


def make_studded_baseplate(w, h):
    im = Image.new("RGBA", (w, h), (61, 163, 67, 255))
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, w, 10), fill=(43, 117, 47, 255))
    for y in range(28, h, 48):
        for x in range(24, w, 48):
            d.ellipse((x - 11, y - 11, x + 11, y + 11), fill=(82, 194, 88, 255), outline=(47, 133, 52, 255), width=2)
    return im


def make_cameraman_sprite():
    im = Image.new("RGBA", (220, 290), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    # Legs & Torso
    d.rounded_rectangle((68, 190, 108, 276), radius=6, fill=(30, 41, 59, 255), outline=(2, 6, 23, 255), width=5)
    d.rounded_rectangle((116, 190, 156, 276), radius=6, fill=(30, 41, 59, 255), outline=(2, 6, 23, 255), width=5)
    d.rounded_rectangle((64, 98, 160, 194), radius=8, fill=(51, 65, 85, 255), outline=(2, 6, 23, 255), width=5)
    # Head + Red Cap
    d.rounded_rectangle((74, 24, 150, 94), radius=14, fill=(245, 202, 158, 255), outline=(2, 6, 23, 255), width=5)
    d.rounded_rectangle((70, 14, 166, 34), radius=6, fill=(239, 68, 68, 255), outline=(127, 29, 29, 255), width=4)
    d.ellipse((90, 50, 102, 62), fill=(15, 23, 42, 255))
    d.ellipse((116, 50, 128, 62), fill=(15, 23, 42, 255))
    d.arc((95, 65, 123, 82), start=10, end=170, fill=(15, 23, 42, 255), width=4)
    # Blocky Shoulder Camera
    d.rounded_rectangle((14, 68, 126, 126), radius=8, fill=(15, 23, 42, 255), outline=(100, 116, 139, 255), width=4)
    d.rounded_rectangle((2, 78, 24, 116), radius=4, fill=(56, 189, 248, 255), outline=(15, 23, 42, 255), width=4)
    d.ellipse((92, 80, 106, 94), fill=(239, 68, 68, 255))
    return im


def make_mayor_standing():
    body = Image.new("RGBA", (500, 720), (0, 0, 0, 0))
    d = ImageDraw.Draw(body)
    d.rounded_rectangle((145, 470, 240, 680), radius=10, fill=(15, 23, 42, 255), outline=(2, 6, 23, 255), width=8)
    d.rounded_rectangle((260, 470, 355, 680), radius=10, fill=(15, 23, 42, 255), outline=(2, 6, 23, 255), width=8)
    d.rounded_rectangle((135, 245, 365, 475), radius=14, fill=(30, 41, 59, 255), outline=(2, 6, 23, 255), width=8)
    d.polygon([(215, 250), (285, 250), (262, 380), (238, 380)], fill=(245, 158, 11, 255), outline=(120, 53, 15, 255))
    d.rounded_rectangle((165, 88, 335, 240), radius=24, fill=(245, 202, 158, 255), outline=(2, 6, 23, 255), width=8)
    # Golden Top Hat
    d.rounded_rectangle((125, 72, 375, 100), radius=8, fill=(251, 191, 36, 255), outline=(120, 53, 15, 255), width=7)
    d.rounded_rectangle((172, 8, 328, 78), radius=8, fill=(245, 158, 11, 255), outline=(120, 53, 15, 255), width=7)
    d.rectangle((176, 54, 324, 72), fill=(220, 38, 38, 255))
    # Exhausted eyes & dark circles
    d.arc((192, 154, 236, 174), start=10, end=170, fill=(124, 45, 18, 180), width=5)
    d.arc((264, 154, 308, 174), start=10, end=170, fill=(124, 45, 18, 180), width=5)
    d.ellipse((204, 137, 224, 159), fill=(15, 23, 42, 255))
    d.ellipse((276, 137, 296, 159), fill=(15, 23, 42, 255))
    d.line((214, 196, 286, 196), fill=(15, 23, 42, 255), width=7)
    d.ellipse((308, 126, 324, 146), fill=(56, 189, 248, 255), outline=(3, 105, 161, 255), width=3)

    # Separate Shaking Muddy Hands + Hoe sprite!
    hands = Image.new("RGBA", (500, 720), (0, 0, 0, 0))
    hd = ImageDraw.Draw(hands)
    hd.rounded_rectangle((46, 255, 130, 440), radius=12, fill=(30, 41, 59, 255), outline=(2, 6, 23, 255), width=7)
    hd.rounded_rectangle((370, 255, 454, 440), radius=12, fill=(30, 41, 59, 255), outline=(2, 6, 23, 255), width=7)
    hd.rounded_rectangle((46, 395, 130, 453), radius=10, fill=(245, 202, 158, 255), outline=(2, 6, 23, 255), width=7)
    hd.rounded_rectangle((370, 395, 454, 453), radius=10, fill=(245, 202, 158, 255), outline=(2, 6, 23, 255), width=7)
    hd.rounded_rectangle((52, 426, 124, 448), radius=6, fill=(107, 66, 38, 235))
    hd.rounded_rectangle((376, 426, 448, 448), radius=6, fill=(107, 66, 38, 235))
    hd.rounded_rectangle((404, 220, 426, 610), radius=6, fill=(133, 77, 14, 255), outline=(66, 32, 6, 255), width=5)
    hd.polygon([(415, 215), (485, 240), (472, 272), (415, 250)], fill=(148, 163, 184, 255), outline=(30, 41, 59, 255))
    return body, hands


def make_mayor_crying():
    im = Image.new("RGBA", (580, 700), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((130, 510, 450, 592), radius=14, fill=(15, 23, 42, 255), outline=(2, 6, 23, 255), width=8)
    d.rounded_rectangle((165, 295, 415, 520), radius=16, fill=(30, 41, 59, 255), outline=(2, 6, 23, 255), width=8)
    d.rounded_rectangle((120, 340, 210, 460), radius=14, fill=(245, 202, 158, 255), outline=(2, 6, 23, 255), width=7)
    d.rounded_rectangle((370, 340, 460, 460), radius=14, fill=(245, 202, 158, 255), outline=(2, 6, 23, 255), width=7)
    d.rounded_rectangle((195, 110, 385, 285), radius=28, fill=(226, 232, 240, 255), outline=(2, 6, 23, 255), width=8)
    # Panicked eyes & streaming cyan tears
    d.ellipse((226, 164, 270, 208), fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=5)
    d.ellipse((243, 183, 253, 193), fill=(15, 23, 42, 255))
    d.ellipse((310, 164, 354, 208), fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=5)
    d.ellipse((327, 183, 337, 193), fill=(15, 23, 42, 255))
    d.rounded_rectangle((236, 208, 258, 276), radius=10, fill=(56, 189, 248, 230))
    d.rounded_rectangle((322, 208, 344, 276), radius=10, fill=(56, 189, 248, 230))
    d.ellipse((258, 234, 322, 260), fill=(15, 23, 42, 255))
    # Fallen golden hat on ground
    d.rounded_rectangle((390, 565, 540, 590), radius=6, fill=(251, 191, 36, 255), outline=(120, 53, 15, 255), width=5)
    d.rounded_rectangle((418, 515, 512, 568), radius=6, fill=(245, 158, 11, 255), outline=(120, 53, 15, 255), width=5)
    return im


def make_bully_sprite(shocked=False):
    im = Image.new("RGBA", (300, 310), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((75, 160, 225, 305), radius=12, fill=(147, 51, 234, 255), outline=(15, 23, 42, 255), width=7)
    d.rounded_rectangle((92, 42, 208, 152), radius=20, fill=(245, 202, 158, 255), outline=(15, 23, 42, 255), width=7)
    d.polygon([(88, 58), (114, 12), (138, 44), (162, 10), (186, 44), (214, 20), (216, 64)], fill=(30, 27, 75, 255))
    if not shocked:
        d.line((108, 74, 136, 84), fill=(15, 23, 42, 255), width=6)
        d.line((192, 74, 164, 84), fill=(15, 23, 42, 255), width=6)
        d.ellipse((118, 88, 134, 104), fill=(15, 23, 42, 255))
        d.ellipse((166, 88, 182, 104), fill=(15, 23, 42, 255))
        d.chord((116, 104, 184, 142), start=0, end=180, fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=5)
    else:
        d.ellipse((112, 72, 140, 100), fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=4)
        d.ellipse((122, 82, 130, 90), fill=(15, 23, 42, 255))
        d.ellipse((160, 72, 188, 100), fill=(255, 255, 255, 255), outline=(15, 23, 42, 255), width=4)
        d.ellipse((170, 82, 178, 90), fill=(15, 23, 42, 255))
        d.ellipse((130, 104, 170, 146), fill=(15, 23, 42, 255))
    return im


def make_clue1_sign():
    im = Image.new("RGBA", (330, 290), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle((150, 150, 180, 288), fill=(110, 68, 32, 255), outline=(77, 46, 20, 255), width=4)
    d.rounded_rectangle((8, 8, 322, 156), radius=14, fill=(156, 102, 56, 255), outline=(92, 56, 26, 255), width=7)
    draw_outlined_text(d, (165, 38), "TOWN FARM RULE", F_TAG, (255, 224, 102), (69, 26, 3), 3)
    draw_outlined_text(d, (165, 82), "10 CPS = 1 CROP / DAY", F_MONO_SM, (255, 246, 220), (69, 26, 3), 2)
    draw_outlined_text(d, (165, 122), "KEEP THEM PURRING.", F_MONO_SM, (255, 180, 162), (69, 26, 3), 2)
    return im


def mix_audio():
    out_wav = os.path.join(AUDIO_DIR, "master-mix.wav")
    cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-i", os.path.join(AUDIO_DIR, "vo-act1.mp3"),
        "-f", "lavfi", "-t", "0.60", "-i", "anullsrc=r=48000:cl=stereo",
        "-i", os.path.join(AUDIO_DIR, "vo-reveal.mp3"),
        "-i", os.path.join(AUDIO_DIR, "suspense-bgm.wav"),
        "-filter_complex",
        (
            "[0:a]aresample=48000,aformat=channel_layouts=stereo[v1];"
            "[2:a]aresample=48000,aformat=channel_layouts=stereo[v2];"
            "[v1][1:a][v2]concat=n=3:v=0:a=1,loudnorm=I=-14:TP=-1.5:LRA=11[vo];"
            "[3:a]aresample=48000,volume=0.40[bg];"
            "[vo][bg]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.94[out]"
        ),
        "-map", "[out]", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2",
        out_wav,
    ]
    subprocess.run(cmd, check=True)
    return out_wav


# Exact measured captions aligned to directed voiceover (Act1 0..46.03s | Silence 46.03..46.63s | Reveal 46.63..65.85s)
CAPTIONS = [
    (0.05, 5.48, "In this town, you farm to feed your cats — respect is Cuteness Per Second.", False),
    (5.49, 9.39, "Every 10 CPS costs 1 crop a day to keep them purring.", False),
    (9.40, 16.38, "The Mayor has 100,000 CPS — everyone bows, even with dirty shaking hands.", False),
    (16.39, 19.38, "On your 10th birthday, gold coins buy your Cat Egg.", False),
    (19.39, 26.65, "Rich bullies flexed Rare Eggs and humiliated my 1-coin Common Egg.", False),
    (26.66, 33.87, "Theirs hatched 5,000 CPS... unaware of the 1-in-1-trillion roll.", False),
    (33.88, 40.99, "Mine blasted past 100k — straight to 1,000,000 CPS!!", False),
    (41.00, 42.65, "The bullies dropped silent.", False),
    (42.65, 46.02, "I smiled — until the Mayor fell to his knees crying.", False),
    # 46.03 -> 46.63: HARD SILENCE DROP (NO CAPTIONS)
    (46.68, 51.82, '"My 100,000 CPS cat eats EVERY farm in this town..."', True),
    (51.83, 55.04, '"Yours needs 100,000 crops before sundown."', True),
    (55.04, 61.91, "My 1M CPS kitten stopped purring, looked at the bullies... and SMILED.", True),
    (61.92, 64.63, "Run out of crops — they feed on the town.", True),
    (64.64, 65.85, "AND THAT IS WHY—", True),
]

MC_MOODS = [
    (0.0, 16.39, 0, "CHILL", (56, 189, 248), "ZOOM 1.0x | AF-LOCK"),
    (16.39, 28.50, 1, "HUMILIATED", (192, 132, 252), "ZOOM 1.4x | EGG"),
    (28.50, 33.88, 2, "NERVOUS...", (250, 204, 21), "ZOOM 1.8x | SHAKE"),
    (33.88, 39.50, 3, "1M CPS?!", (253, 224, 71), "ZOOM 2.2x | 1M CPS!"),
    (39.50, 43.00, 4, "SMUG WIN", (74, 222, 128), "ZOOM 1.5x | BULLIES"),
    (43.00, 46.63, 5, "WAIT... WHAT?", (251, 146, 60), "ZOOM 2.4x | MAYOR"),
    (46.63, 66.00, 6, "PURE DREAD", (239, 68, 68), "ZOOM 2.8x | RUN!!"),
]


def main():
    t_start = time.time()
    os.makedirs(os.path.dirname(OUT_MP4), exist_ok=True)
    print("[1/3] Mixing directed Edge TTS voiceovers + 0.60s silence + suspense BGM...")
    master_wav = mix_audio()

    print("[2/3] Preloading Purrfect Harvest sprites & cached Roblox backgrounds...")
    town_pano = load_sp("town-bg.png", height=1260)
    town_dim = town_pano.crop((300, 0, 300 + W, 1260)).resize((W, H), Image.Resampling.BILINEAR)
    baseplate = make_studded_baseplate(W, H - 1180)
    logo = load_sp("logo.png", width=460)
    petals = load_sp("petals.png", width=190)
    sparkles = load_sp("sparkles.png", width=165)
    mc_full = load_sp("mc-full.png", width=310)
    mc_humil = load_sp("mc-full-humiliated.png", width=265)
    mc_smug = load_sp("mc-full-smug.png", width=295)
    mc_dread = load_sp("mc-full-dread.png", width=255)
    cat_pink = load_sp("cat-pink.png", width=220)
    cat_pink_sm = load_sp("cat-pink.png", width=72)
    cat_gold = load_sp("cat-gold.png", width=210)
    cat_galaxy = load_sp("cat-galaxy.png", width=330)
    cat_galaxy_lg = load_sp("cat-galaxy.png", width=460)
    cat_horror_lg = load_sp("cat-galaxy-horror.png", width=460)
    egg_rare = load_sp("egg-rare-purple.png", width=195)
    egg_common = load_sp("egg-common-muddy.png", width=188)
    coins_sm = load_sp("coins.png", width=46)
    bar_purple = load_sp("bar-purple.png", width=800, height=96)
    bar_gold = load_sp("bar-gold.png", width=450, height=54)
    mc_exprs = [load_sp(f"mc-expr-{i}.png", width=152) for i in range(7)]

    camman = make_cameraman_sprite()
    mayor_body, mayor_hands = make_mayor_standing()
    mayor_crying = make_mayor_crying()
    bully_smug = make_bully_sprite(False)
    bully_shock = make_bully_sprite(True)
    clue1_sign = make_clue1_sign()

    # Pre-baked scene background bases for blazing speed
    bg_mayor = Image.blend(town_dim.convert("RGB"), make_gradient(W, H, (24, 28, 44), (10, 12, 18)), 0.72)
    bg_plaza = Image.blend(town_dim.convert("RGB"), make_gradient(W, H, (29, 21, 54), (20, 18, 30)), 0.78)
    bg_gold = make_gradient(W, H, (253, 224, 71), (30, 27, 75))
    bg_dark_mayor = make_gradient(W, H, (30, 41, 59), (7, 8, 12))
    bg_void = make_gradient(W, H, (48, 8, 14), (4, 5, 8))
    bg_black = Image.new("RGB", (W, H), (4, 5, 8))

    print(f"[3/3] Rendering {TOTAL_FRAMES} frames ({W}x{H} @ {FPS}fps) directly to {OUT_MP4} ...")
    ff_cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "pipe:0",
        "-i", master_wav,
        "-map", "0:v:0", "-map", "1:a:0",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
        "-shortest", "-movflags", "+faststart",
        OUT_MP4,
    ]
    proc = subprocess.Popen(ff_cmd, stdin=subprocess.PIPE)

    for fidx in range(TOTAL_FRAMES):
        t = fidx / FPS

        # ================================================================
        # SCENE 1 (0.00 -> 9.40): Purrfect Harvest Sunny Town + Clue 1 Sign + Cameraman
        # ================================================================
        if t < 9.40:
            frame = Image.new("RGB", (W, H), (72, 198, 247))
            pan_x = int(round(650 + (t / 9.40) * 520))
            pano_crop = town_pano.crop((pan_x, 0, pan_x + W, 1260))
            frame.paste(pano_crop, (0, 0))
            frame.paste(baseplate, (0, 1180), baseplate)
            d = ImageDraw.Draw(frame)

            logo_sc = min(1.0, 0.72 + (t / 0.5) * 0.28) if t < 0.5 else 1.0
            paste_center(frame, logo, 585, 365, scale=logo_sc)
            paste_center(frame, petals, 880, int(520 + t * 14), angle=t * 2.0)

            sign_sc = 1.0 + (0.08 * min(1.0, (t - 5.4) / 3.5) if t > 5.4 else 0.0)
            paste_center(frame, clue1_sign, 268, 795, scale=sign_sc)

            paste_center(frame, mc_full, 290, 1185)
            # Bouncing Pink & Gold Cats
            bp = abs(math.sin(t * 3.5)) * 32
            bg = abs(math.sin(t * 3.5 + 0.9)) * 26
            paste_center(frame, cat_pink, 635, int(1150 - bp))
            paste_center(frame, cat_gold, 855, int(1175 - bg))
            paste_center(frame, camman, int(945 - t * 3.5), 1370)

            # Overhead Roblox BillboardGuis
            d.rounded_rectangle((535, 960, 740, 1026), radius=14, fill=(15, 23, 42), outline=(255, 255, 255), width=4)
            draw_outlined_text(d, (637, 993), "CAT +10 CPS", F_TAG, (253, 224, 71), (0, 0, 0), 3)
            d.rounded_rectangle((760, 995, 955, 1055), radius=14, fill=(15, 23, 42), outline=(255, 255, 255), width=4)
            draw_outlined_text(d, (857, 1025), "TABBY +25", F_TAG, (253, 224, 71), (0, 0, 0), 3)
            d.rounded_rectangle((840, 1190, 1045, 1234), radius=10, fill=(15, 23, 42), outline=(239, 68, 68), width=3)
            d.ellipse((1018, 1205, 1032, 1219), fill=(239, 68, 68))
            draw_outlined_text(d, (932, 1212), "CAMERAMAN", F_MONO_SM, (255, 255, 255), (0, 0, 0), 2)

            # Studded Purple & Gold CPS Bar (paste gold fill ON TOP inside purple trough!)
            paste_center(frame, bar_purple, 540, 1595)
            paste_center(frame, bar_gold, 385, 1595)

            if 0.8 < t < 3.2:
                draw_outlined_text(d, (635, int(940 - (t - 0.8) * 35)), "+10 CPS!", F_TAG_BIG, (253, 224, 71), (124, 45, 18), 4)
            if 5.4 < t < 8.0:
                draw_outlined_text(d, (830, int(975 - (t - 5.4) * 35)), "PURR!!", F_TAG_BIG, (251, 113, 133), (80, 7, 36), 4)

        # ================================================================
        # SCENE 2 (9.40 -> 16.39): 100,000 CPS Mayor + Clue 2 Shaking Muddy Hands
        # ================================================================
        elif t < 16.39:
            lt = t - 9.40
            frame = bg_mayor.copy()
            d = ImageDraw.Draw(frame)

            # Badge (clear below MC Reaction PiP!)
            d.rounded_rectangle((225, 385, 855, 528), radius=20, fill=(15, 23, 42), outline=(251, 191, 36), width=6)
            draw_outlined_text(d, (540, 422), "[ TOWN MAYOR ]", F_TAG, (253, 230, 138), (0, 0, 0), 3)
            draw_outlined_text(d, (540, 480), "100,000 CPS", F_BIG, (255, 255, 255), (180, 83, 9), 5)

            paste_center(frame, cat_gold, 875, int(740 - math.sin(lt * 2.2) * 14), scale=1.08)
            dy = int(30 - lt * 8)
            paste_center(frame, mayor_body, 540, 910 + dy)
            shake = (5 if (fidx % 2 == 0) else -5) if lt > 2.8 else 0
            paste_center(frame, mayor_hands, 540 + shake, 910 + dy)

            if lt > 4.0:
                d.rounded_rectangle((295, 920 + dy, 785, 1065 + dy), radius=16, outline=(251, 191, 36), width=5)
                draw_outlined_text(d, (540, 900 + dy), "SHAKING MUDDY HANDS", F_MONO_SM, (253, 224, 71), (0, 0, 0), 3)

            # Bowing blocky villagers
            d.rounded_rectangle((65, 1230, 165, 1350), radius=12, fill=(16, 185, 129), outline=(2, 6, 23), width=6)
            d.rounded_rectangle((128, 1185, 204, 1255), radius=14, fill=(245, 202, 158), outline=(2, 6, 23), width=6)
            d.rounded_rectangle((915, 1230, 1015, 1350), radius=12, fill=(14, 165, 233), outline=(2, 6, 23), width=6)
            d.rounded_rectangle((876, 1185, 952, 1255), radius=14, fill=(245, 202, 158), outline=(2, 6, 23), width=6)

        # ================================================================
        # SCENE 3 (16.39 -> 33.88): 10th Birthday Plaza, Rich Bullies vs Poor MC
        # ================================================================
        elif t < 33.88:
            lt = t - 16.39
            frame = bg_plaza.copy()
            d = ImageDraw.Draw(frame)

            d.rounded_rectangle((110, 382, 970, 452), radius=18, fill=(245, 158, 11), outline=(255, 251, 235), width=6)
            draw_outlined_text(d, (540, 417), "10TH BIRTHDAY EGG CEREMONY", F_TAG_BIG, (69, 26, 3), (255, 251, 235), 2)

            # Top Split Card: Bullies Rare Egg
            d.rounded_rectangle((90, 475, 990, 865), radius=24, fill=(88, 28, 135), outline=(233, 213, 255), width=6)
            draw_outlined_text(d, (120, 510), "BULLY CLASSMATES — RARE EGG", F_TAG, (255, 255, 255), (0, 0, 0), 3, anchor="lm")
            d.rounded_rectangle((740, 488, 965, 546), radius=14, fill=(15, 23, 42), outline=(251, 191, 36), width=4)
            paste_center(frame, coins_sm, 775, 517)
            draw_outlined_text(d, (882, 517), "50,000G", F_TAG, (253, 224, 71), (0, 0, 0), 3)
            paste_center(frame, bully_smug, 240, 715)
            paste_center(frame, egg_rare, 550, int(670 + math.sin(lt * 3.0) * 8))
            paste_center(frame, sparkles, 660, 595)

            if lt >= 10.27:  # 26.66s global
                d.rounded_rectangle((615, 760, 965, 848), radius=16, fill=(15, 23, 42), outline=(192, 132, 252), width=5)
                paste_center(frame, cat_pink_sm, 662, 804)
                draw_outlined_text(d, (830, 804), "5,000 CPS!", F_TAG_BIG, (233, 213, 255), (0, 0, 0), 3)

            # Bottom Split Card: Humiliated MC + 1G Muddy Common Egg
            d.rounded_rectangle((90, 895, 990, 1285), radius=24, fill=(45, 40, 38), outline=(168, 162, 158), width=6)
            draw_outlined_text(d, (120, 930), "MC — COMMON EGG", F_TAG, (214, 211, 209), (0, 0, 0), 3, anchor="lm")
            d.rounded_rectangle((775, 908, 965, 966), radius=14, fill=(15, 23, 42), outline=(168, 162, 158), width=4)
            draw_outlined_text(d, (870, 937), "1 GOLD", F_TAG, (231, 229, 228), (0, 0, 0), 3)
            paste_center(frame, mc_humil, 240, 1125)

            wobble, esc = 0.0, 1.0
            if lt >= 13.0:
                prog = min(1.0, (lt - 13.0) / 4.4)
                wobble = math.sin(lt * 38.0) * (6 + 18 * prog)
                esc = 1.0 + 0.25 * prog
            paste_center(frame, egg_common, 585, 1115, scale=esc, angle=wobble)

            if lt >= 13.0:
                d.rounded_rectangle((120, 770, 960, 912), radius=22, fill=(10, 12, 20), outline=(251, 191, 36), width=6)
                draw_outlined_text(d, (540, 808), "COMMON EGG HIDDEN LUCK ROLL", F_MONO, (253, 230, 138), (0, 0, 0), 2)
                draw_outlined_text(d, (540, 866), "1 IN 1,000,000,000,000", F_BIG, (255, 255, 255), (180, 83, 9), 5)

        # ================================================================
        # SCENE 4 (33.88 -> 46.03): 1,000,000 CPS Decoy Win -> Mayor Collapses Crying!
        # ================================================================
        elif t < 46.03:
            lt = t - 33.88
            if lt < 9.15:  # Decoy Victory!
                frame = bg_gold.copy()
                d = ImageDraw.Draw(frame)
                sx = (10 if fidx % 2 == 0 else -10) if lt < 0.45 else 0
                d.rectangle((340 + sx, 0, 740 + sx, H), fill=(255, 251, 235))
                d.rounded_rectangle((110 + sx, 395, 970 + sx, 555), radius=26, fill=(15, 23, 42), outline=(253, 224, 71), width=8)
                draw_outlined_text(d, (540 + sx, 437), "1 IN 1 TRILLION GALAXY HATCH", F_MONO, (253, 230, 138), (0, 0, 0), 3)
                draw_outlined_text(d, (540 + sx, 503), "1,000,000 CPS", F_HUGE, (255, 255, 255), (180, 83, 9), 6)

                paste_center(frame, sparkles, 240, 780)
                paste_center(frame, sparkles, 840, 780)
                ksc = min(1.06, 0.55 + lt * 0.9)
                paste_center(frame, cat_galaxy, 540 + sx, int(835 - math.sin(lt * 3.0) * 14), scale=ksc)
                if lt > 1.8:
                    paste_center(frame, bully_shock, 200, 1135)
                if lt > 3.5:
                    paste_center(frame, mc_smug, 865, 1110)
                if lt < 0.35:
                    flash = Image.new("RGB", (W, H), (255, 255, 255))
                    frame = Image.blend(frame, flash, max(0.0, 1.0 - lt / 0.35))
            else:  # Mayor Falls to Knees Crying (Clue 3!)
                mt = lt - 9.15
                frame = bg_dark_mayor.copy()
                paste_center(frame, mayor_crying, 540, int(830 + min(30, mt * 15)), scale=0.96 + min(0.16, mt * 0.06))

        # ================================================================
        # SCENE 5 (46.03 -> 46.63): 0.60s HARD SILENCE DROP!
        # ================================================================
        elif t < 46.63:
            frame = bg_black.copy()
            d = ImageDraw.Draw(frame)
            d.ellipse((230, 860, 450, 990), fill=(241, 245, 249), outline=(0, 0, 0), width=8)
            d.ellipse((326, 912, 354, 940), fill=(2, 6, 23))
            d.ellipse((630, 860, 850, 990), fill=(241, 245, 249), outline=(0, 0, 0), width=8)
            d.ellipse((726, 912, 754, 940), fill=(2, 6, 23))

        # ================================================================
        # SCENE 6 (46.63 -> 65.85): TRUE HORROR TWIST + CRIMSON GALAXY CAT + CALLBACKS
        # ================================================================
        else:
            lt = t - 46.63
            frame = bg_void.copy()
            d = ImageDraw.Draw(frame)

            if lt < 8.42:  # Crimson Math Horror + Live Sundown Clock!
                d.rounded_rectangle((110, 415, 970, 595), radius=22, fill=(18, 10, 14), outline=(239, 68, 68), width=6)
                draw_outlined_text(d, (540, 460), "MAYOR'S 100,000 CPS CAT", F_MONO, (252, 165, 165), (0, 0, 0), 2)
                draw_outlined_text(d, (540, 532), "EATS EVERY FARM IN TOWN", F_BIG, (255, 255, 255), (153, 27, 27), 5)

                if lt >= 5.15:
                    secs_left = max(48, 59 - int(lt - 5.15))
                    d.rounded_rectangle((110, 630, 970, 875), radius=22, fill=(18, 10, 14), outline=(239, 68, 68), width=6)
                    draw_outlined_text(d, (540, 674), "YOUR 1,000,000 CPS GALAXY CAT", F_MONO, (252, 165, 165), (0, 0, 0), 2)
                    draw_outlined_text(d, (540, 742), "100,000 CROPS NEEDED", F_BIG, (254, 202, 202), (153, 27, 27), 5)
                    draw_outlined_text(d, (540, 820), f"SUNDOWN: 00:59:{secs_left:02d}", F_MONO_LG, (239, 68, 68), (0, 0, 0), 4)

                if lt < 0.35:
                    red = Image.new("RGB", (W, H), (220, 38, 38))
                    frame = Image.blend(frame, red, max(0.0, 0.70 * (1.0 - lt / 0.35)))

            elif lt < 15.40 or lt >= 17.55:  # Galaxy Cat Stops Purring & Snaps into Crimson Predator Smile!
                kt = lt - 8.42
                d.rounded_rectangle((190, 392, 890, 458), radius=16, fill=(20, 9, 12), outline=(239, 68, 68), width=5)
                draw_outlined_text(d, (540, 425), "[!] PURR: STOPPED | HUNGER: 100%", F_MONO, (248, 113, 113), (0, 0, 0), 2)

                tilt = min(11.0, max(0.0, kt * 2.2))
                ksc = 0.92 + min(0.24, max(0.0, kt * 0.045))
                rx = (7 if fidx % 2 == 0 else -7) if kt > 3.8 else 0
                if kt < 3.6:
                    paste_center(frame, cat_galaxy_lg, 540, 815, scale=ksc, angle=tilt)
                else:
                    paste_center(frame, cat_horror_lg, 540 + rx, 815, scale=ksc, angle=tilt)
                paste_center(frame, mc_dread, 195, 1110)

            else:  # 3x Rapid Crimson-Ringed Clue Callback Flashes!
                if lt < 16.05:
                    cb_k, cb_m = "CLUE #1 — 0:05", '"10 CPS = 1 CROP — KEEP PURRING"'
                elif lt < 16.75:
                    cb_k, cb_m = "CLUE #2 — 0:09", "DIRT UNDER NAILS & SHAKING HANDS"
                else:
                    cb_k, cb_m = "CLUE #3 — 1,000,000 CPS", "FEED ON THE TOWN."
                d.rounded_rectangle((120, 620, 960, 920), radius=26, fill=(24, 11, 14), outline=(239, 68, 68), width=10)
                draw_outlined_text(d, (540, 695), cb_k, F_MONO, (252, 165, 165), (0, 0, 0), 3)
                lines = wrap_lines(d, cb_m, F_BIG, 760)
                for li, line in enumerate(lines):
                    draw_outlined_text(d, (540, 780 + li * 64), line, F_BIG, (255, 255, 255), (153, 27, 27), 5)

        # ================================================================
        # PERSISTENT OVERLAY 1: CAMERAMAN POV VIEWFINDER + LIVE MC REACTION CAM
        # ================================================================
        d = ImageDraw.Draw(frame)
        # Corner viewfinder brackets
        cc = (239, 68, 68) if t >= 46.63 else (255, 255, 255)
        for (x0, y0, dx, dy) in [(48, 96, 56, 56), (1032, 96, -56, 56), (48, 1780, 56, -56), (1032, 1780, -56, -56)]:
            d.line([(x0, y0), (x0 + dx, y0)], fill=cc, width=6)
            d.line([(x0, y0), (x0, y0 + dy)], fill=cc, width=6)

        # Active MC mood & Cameraman Zoom state
        m_idx, m_lbl, m_col, z_lbl, m_start = 0, "CHILL", (56, 189, 248), "ZOOM 1.0x | AF-LOCK", 0.0
        for s0, s1, idx, lbl, col, ztxt in MC_MOODS:
            if s0 <= t < s1:
                m_idx, m_lbl, m_col, z_lbl, m_start = idx, lbl, col, ztxt, s0
                break

        # Top REC Bar
        d.rounded_rectangle((120, 102, 415, 150), radius=10, fill=(15, 23, 42), outline=cc, width=3)
        if int(t * 2) % 2 == 0:
            d.ellipse((136, 117, 154, 135), fill=(239, 68, 68))
        draw_outlined_text(d, (282, 126), "CAMERAMAN POV", F_MONO, (255, 255, 255), (0, 0, 0), 2)

        d.rounded_rectangle((655, 102, 960, 150), radius=10, fill=(15, 23, 42), outline=m_col, width=3)
        draw_outlined_text(d, (807, 126), z_lbl, F_MONO_SM, m_col, (0, 0, 0), 2)

        # Live MC Reaction Cam PiP (compact top-left y=164..364 -> ZERO overlap with scene headers!)
        if not (46.03 <= t < 46.63):
            cam_x = 110 + ((5 if fidx % 2 == 0 else -5) if t >= 55.1 else 0)
            cam_y = 164
            d.rounded_rectangle((cam_x, cam_y, cam_x + 186, cam_y + 204), radius=16, fill=(15, 23, 42), outline=m_col, width=5)
            draw_outlined_text(d, (cam_x + 93, cam_y + 16), "MC REACTION", F_MONO_SM, m_col, (0, 0, 0), 2)
            d.rounded_rectangle((cam_x + 12, cam_y + 30, cam_x + 174, cam_y + 168), radius=10, fill=(30, 41, 59))
            pop_sc = 1.12 - 0.12 * min(1.0, (t - m_start) / 0.25) if (t - m_start) < 0.25 else 1.0
            paste_center(frame, mc_exprs[m_idx], cam_x + 93, cam_y + 100, scale=pop_sc)
            draw_outlined_text(d, (cam_x + 93, cam_y + 186), m_lbl, F_SMALL, m_col, (0, 0, 0), 3)

        # ================================================================
        # PERSISTENT OVERLAY 2: KINETIC ROBLOX CAPTIONS (Clean Lower Safe Band — Zero Face Overlap!)
        # ================================================================
        for c0, c1, ctxt, is_red in CAPTIONS:
            if c0 <= t < c1:
                lines = wrap_lines(d, ctxt, F_CAP, 760)
                lh = 50
                box_h = len(lines) * lh + 30
                cy_top = 1320
                bg_c = (20, 6, 9) if is_red else (10, 12, 20)
                bd_c = (239, 68, 68) if is_red else (255, 255, 255)
                tx_c = (252, 165, 165) if is_red else (255, 255, 255)
                d.rounded_rectangle((110, cy_top, 950, cy_top + box_h), radius=20, fill=bg_c, outline=bd_c, width=5)
                for li, line in enumerate(lines):
                    draw_outlined_text(d, (530, cy_top + 15 + li * lh + lh // 2), line, F_CAP, tx_c, (0, 0, 0), 4)
                break

        proc.stdin.write(frame.tobytes())
        if fidx % 240 == 0:
            pct = int(100 * fidx / TOTAL_FRAMES)
            print(f"  rendered {fidx}/{TOTAL_FRAMES} frames ({pct}%)...", flush=True)

    proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise SystemExit(f"ffmpeg failed with exit code {rc}")

    # Copy to Android Downloads so user can play it directly in Gallery/Files!
    try:
        import shutil
        shutil.copy2(OUT_MP4, ANDROID_COPY)
        print(f"[ok] Copied to {ANDROID_COPY}")
    except Exception as e:
        print(f"[warn] Could not copy to {ANDROID_COPY}: {e}")

    elapsed = time.time() - t_start
    size_mb = os.path.getsize(OUT_MP4) / (1024 * 1024)
    print(f"[DONE] Rendered {OUT_MP4} ({size_mb:.2f} MB) in {elapsed:.1f}s!")


if __name__ == "__main__":
    main()
