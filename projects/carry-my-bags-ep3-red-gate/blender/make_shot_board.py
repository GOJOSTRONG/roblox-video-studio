"""Render a 24-panel (6x4) Blender 5.3 Cycles Shot Board for Part 3 Red Gate Ultra 60fps."""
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
    (2.2,   "01A Squad + Blue Gate"),
    (7.2,   "01B Briggs Swagger HalfLid"),
    (12.2,  "02A Blood-Crimson Flip"),
    (16.8,  "02B Red Gate Override"),
    (26.5,  "03A Aerial Colosseum"),
    (30.4,  "03B 12m Goblin King Roar"),
    (39.0,  "04A Squad Charge Lanes"),
    (53.2,  "05C Shield Split Half"),
    (64.2,  "06B Briggs 10-Slash Sparks"),
    (76.5,  "07B Squad Panic Flee"),
    (103.5, "09C Dent + Broken Blade"),
    (116.5, "10B Looming Cleaver Doom"),
    (122.8, "11A 11:47 Capsule Wake"),
    (127.0, "11B Gold Qi Palm Curl"),
    (132.5, "12A Red Siren Window"),
    (135.8, "12C Night Alley Dash"),
    (141.1, "13C Barehand Catch Flash"),
    (147.8, "14B Vault Over Shoulder"),
    (151.3, "14D Crown Kick Launch"),
    (155.1, "15A 4-Dash Evasion"),
    (156.9, "15A M1 Heavy Right"),
    (158.8, "15C Qi Core Detonation"),
    (168.5, "16A Dawn Core + Pack"),
    (173.4, "16C Carry My Bags Smirk"),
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
    d.text((10, 8), f't={sec:.1f}s | {label}', fill=(255, 224, 96))
    imgs.append(im)
    print(f'[ShotBoard] Rendered t={sec:.1f}s f={f:05d} ({label})', flush=True)

pw, ph = imgs[0].size
board = Image.new('RGB', (pw * 6, ph * 4), (8, 10, 16))
for i, im in enumerate(imgs):
    board.paste(im, ((i % 6) * pw, (i // 6) * ph))
out_jpg = qc_dir / 'ep3-blender-shot-board.jpg'
board.save(out_jpg, quality=94)
board.save(root / 'Shot board.jpg', quality=94)
print(f'[ShotBoard DONE] Saved 24-panel Part 3 Cycles QA board -> {out_jpg}', flush=True)
