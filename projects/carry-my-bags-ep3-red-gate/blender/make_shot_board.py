"""Render a 24-panel (6x4) Blender 5.3 Cycles Shot Board for REAL Part 3 Red Gate 60fps."""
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
s.cycles.adaptive_threshold = 0.03
r.use_persistent_data = True
r.image_settings.file_format = 'PNG'

STAMPS = [
    (2.5,   "01A Squad + Blue Gate"),
    (5.3,   "01B Briggs Smirk + Sword"),
    (7.1,   "01B Briggs Quote LipSync"),
    (16.8,  "02B Red Gate Override"),
    (28.5,  "03B 12m Sculpted King"),
    (44.5,  "04C Briggs Vault Sword"),
    (53.45, "05C Tank Blasted Tumble!"),
    (54.45, "05D Tank Bounce + Rifts"),
    (63.2,  "06B Briggs Palm Sword!"),
    (74.25, "07A Squad Monster Blast!"),
    (77.2,  "07A Squad Scramble Up"),
    (79.4,  "07C Squad Flee Quote"),
    (93.8,  "08B Briggs Crutch PushUp"),
    (103.5, "09C Sword Snap + Dent"),
    (106.8, "09E Pillar Struggle Up"),
    (111.8, "10A Trying To Stand Up!"),
    (113.0, "10A Knee Collapse!"),
    (116.5, "10B Looming King Doom"),
    (122.4, "11A 11:47 Open Capsule"),
    (128.0, "11B System + Palm Qi"),
    (141.08,"13C REAL Catch + Rings!"),
    (151.14,"14D REAL Crown Kick!"),
    (156.9, "15A M1 Leaping Core Hit"),
    (174.4, "16C Gary Quote LipSync"),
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
    print(f'[ShotBoard] Rendered t={sec:.2f}s f={f:05d} ({label})', flush=True)

pw, ph = imgs[0].size
board = Image.new('RGB', (pw * 6, ph * 4), (8, 10, 16))
for i, im in enumerate(imgs):
    board.paste(im, ((i % 6) * pw, (i // 6) * ph))
out_jpg = qc_dir / 'ep3-blender-shot-board.jpg'
board.save(out_jpg, quality=94)
board.save(root / 'Shot board.jpg', quality=94)
print(f'[ShotBoard DONE] Saved 24-panel REAL Part 3 Cycles QA board -> {out_jpg}', flush=True)
