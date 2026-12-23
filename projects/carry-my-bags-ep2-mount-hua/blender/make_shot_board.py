"""Render a 24-panel (6x4) Blender 5.3 Cycles Shot Board showcasing every Ultra 60fps v2 upgrade."""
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
r.resolution_percentage = 35   # crisp 378x672 per panel -> 6x4 grid = 2268x2688!
s.cycles.samples = 10
s.cycles.use_denoising = True
s.cycles.use_adaptive_sampling = True
s.cycles.adaptive_threshold = 0.03
r.use_persistent_data = True
r.image_settings.file_format = 'PNG'

PANELS = [
    (39,    "01A Ep1 Tom Shock + ????"),
    (189,   "01C Blazing Gold Eyes"),
    (558,   "02C Bronze Mirror Prince"),
    (996,   "03B Armored Guard Shove"),
    (1113,  "03C Mocking Elders Laugh"),
    (1575,  "03H Uncapped Grind Smile"),
    (2046,  "04E AI 5-Petal Stone Seal"),
    (3090,  "06E Barehand Wood Catch"),
    (3318,  "06G Tom Hearty Laugh"),
    (3690,  "07C Meridian Break Rings"),
    (4194,  "08C Cliff Posts Clash"),
    (4581,  "08H Sunset Boulder Split"),
    (5085,  "09E Split Plum Petal"),
    (5364,  "10B War-Armored Soldier"),
    (5988,  "11C Horned General Roar"),
    (6564,  "12C Red Gate + Guards"),
    (6852,  "12F Tom & Gary Step Out"),
    (7095,  "13C Vanguard Steel Clash"),
    (7256,  "13E 60fps R15 Spin Kick"),
    (8360,  "14F Barehand 18 Shards"),
    (8472,  "14G General Horrified"),
    (9145,  "15C Decoded Gold Qi Core"),
    (10068, "16F 11:47 Cracking E"),
    (10278, "16G Red Gate + Gold Eyes"),
]

imgs = []
for f, label in PANELS:
    s.frame_set(f)
    fp = tmp_dir / f'f_{f:05d}.png'
    r.filepath = str(fp)
    bpy.ops.render.render(write_still=True)
    im = Image.open(fp).convert('RGB')
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, im.width, 34), fill=(10, 14, 24))
    d.text((10, 8), f'f={f} | {label}', fill=(255, 224, 96))
    imgs.append(im)
    print(f'[ShotBoard] Rendered f={f:05d} ({label})', flush=True)

# 6x4 contact sheet (2268x2688) covering all 24 showcase panels!
pw, ph = imgs[0].size
cols, rows = 6, 4
board = Image.new('RGB', (pw * cols, ph * rows), (8, 10, 16))
for i, im in enumerate(imgs):
    board.paste(im, ((i % cols) * pw, (i // cols) * ph))

out_jpg = qc_dir / 'ep2-blender-shot-board.jpg'
board.save(out_jpg, quality=94)
board.save(root / 'Shot board.jpg', quality=94)
print(f'[ShotBoard DONE] Saved 24-panel Ultra 60fps Cycles QA board -> {out_jpg}', flush=True)
