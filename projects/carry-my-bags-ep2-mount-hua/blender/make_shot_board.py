"""Render a 16-panel Blender 5.3 Cycles Shot Board covering every key Episode 2 hero beat."""
import bpy
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(bpy.data.filepath).parent
qc_dir = root.parent / 'qc'
qc_dir.mkdir(parents=True, exist_ok=True)
tmp_dir = qc_dir / 'shot_board_frames'
tmp_dir.mkdir(parents=True, exist_ok=True)

s = bpy.context.scene
r = s.render
r.resolution_percentage = 35   # crisp 378x672 per panel -> 4x4 grid = 1512x2688!
s.cycles.samples = 8
s.cycles.use_denoising = True
s.cycles.use_adaptive_sampling = True
r.use_persistent_data = True
r.image_settings.file_format = 'PNG'

PANELS = [
    (36,   "01A Ep1 Tom Shock + ????"),
    (110,  "01B Blazing Gold Eyes"),
    (200,  "02A Locked Quest Panel"),
    (310,  "02B Bronze Mirror"),
    (565,  "03B Courtyard Shove"),
    (908,  "04B Shrine + 5-Petal Seal"),
    (1476, "06C Wooden Blade Catch"),
    (1828, "07B Midnight Qi Rings"),
    (2031, "08B Cliff Posts Clash"),
    (2182, "08D Sunset Boulder Split"),
    (2446, "09C Split Plum Petal"),
    (2812, "11A Horned General Slam"),
    (3247, "12B Gate Opens Tom+Gary"),
    (3475, "13C 4-Move R15 Spin Kick"),
    (4033, "14D Barehand Shatter 18"),
    (4435, "15B Decoded Qi Reward"),
    (4860, "16C 11:47 Cracking E"),
    (4980, "16D Red Gate + Gold Eyes"),
]

# Render 16 core panels (4x4) + 2 extra finale panels saved separately for ultra-clear inspection
imgs = []
for f, label in PANELS:
    s.frame_set(f)
    fp = tmp_dir / f'f_{f:04d}.png'
    r.filepath = str(fp)
    bpy.ops.render.render(write_still=True)
    im = Image.open(fp).convert('RGB')
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, im.width, 34), fill=(10, 14, 24))
    d.text((10, 8), f'f={f} | {label}', fill=(255, 224, 96))
    imgs.append(im)
    print(f'[ShotBoard] Rendered f={f:04d} ({label})', flush=True)

# 6x3 landscape contact sheet (2268x2016) so every single one of all 18 panels is crystal clear!
pw, ph = imgs[0].size
cols, rows = 6, 3
board = Image.new('RGB', (pw * cols, ph * rows), (8, 10, 16))
for i, im in enumerate(imgs):
    board.paste(im, ((i % cols) * pw, (i // cols) * ph))

out_jpg = qc_dir / 'ep2-blender-shot-board.jpg'
board.save(out_jpg, quality=92)
board.save(root / 'Shot board.jpg', quality=92)
print(f'[ShotBoard DONE] Saved 18-panel Cycles QA board -> {out_jpg}', flush=True)
