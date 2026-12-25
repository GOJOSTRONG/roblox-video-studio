"""Render a 24-panel (6x4) Blender 5.3 Cycles Shot Board for Part 3 v2 Overhaul (R15 + Qi VFX)."""
import bpy, json
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(bpy.data.filepath).parent
timing = json.loads((root / 'Timing.json').read_text(encoding='utf-8'))
fps = int(timing.get('fps', 60))
qc_dir = root.parent / 'qc'
qc_dir.mkdir(parents=True, exist_ok=True)
tmp_dir = qc_dir / 'shot_board_frames'
tmp_dir.mkdir(parents=True, exist_ok=True)

s = bpy.context.scene
r = s.render
r.resolution_percentage = 35
s.cycles.samples = 10
s.cycles.use_denoising = True
s.cycles.use_adaptive_sampling = True
s.cycles.adaptive_threshold = 0.035
r.use_persistent_data = True
r.image_settings.file_format = 'PNG'

STAMPS = [
    (2.50,   "01A V-Form + Twin Daggers"),
    (7.10,   "01B Briggs Quote LipSync"),
    (13.60,  "02A Portal Shut + Sealed"),
    (25.50,  "03A Magma + Smoke Rise"),
    (34.80,  "03C Sculpted Boss Roar"),
    (38.00,  "04A Rogue Daggers Strike"),
    (39.90,  "04B Recurve Bow V-Draw!"),
    (40.25,  "04B Flaming Arrow Flight"),
    (45.18,  "04D Rubble Vault Wrist Hit"),
    (53.04,  "05C Unobstructed Split!"),
    (63.40,  "06B Shin X-Slash + Arc"),
    (73.85,  "07A Backhand + Rubble"),
    (80.50,  "07C Locked Gate Panic"),
    (85.14,  "08A Blade-on-Blade Clash"),
    (93.50,  "08C Blade-Lock R15 Kneel"),
    (102.66, "09C Blade Snap + Dent!"),
    (104.25, "09C Cracked Pillar Slam"),
    (111.80, "10A Struggle Unobstructed"),
    (122.40, "11A Steam + Sit-Up Exit"),
    (127.60, "11B Helical Golden Qi!"),
    (141.10, "13C Cyan Flash Catch!"),
    (149.65, "14D Plum-Blossom Kick!"),
    (155.35, "15A True Low Slide!"),
    (158.18, "15C Exit Qi Beam + Dawn"),
]

imgs = []
for sec, label in STAMPS:
    f = min(s.frame_end, max(0, round(sec * fps)))
    s.frame_set(f)
    fp = tmp_dir / f'f_{f:05d}.png'
    r.filepath = str(fp)
    bpy.ops.render.render(write_still=True)
    im = Image.open(fp).convert('RGB')
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, im.width, 34), fill=(10, 14, 24))
    d.text((10, 8), f't={sec:.2f}s | {label}', fill=(255, 224, 96))
    imgs.append(im)
    print(f'[ShotBoard v2] Rendered t={sec:.2f}s f={f:05d} ({label})', flush=True)

pw, ph = imgs[0].size
board = Image.new('RGB', (pw * 6, ph * 4), (8, 10, 16))
for i, im in enumerate(imgs):
    board.paste(im, ((i % 6) * pw, (i // 6) * ph))
out_jpg = qc_dir / 'ep3-blender-shot-board.jpg'
board.save(out_jpg, quality=94)
board.save(root / 'Shot board.jpg', quality=94)
print(f'[ShotBoard v2 DONE] Saved 24-panel Part 3 v2 Cycles QA board -> {out_jpg}', flush=True)
