"""Render a 24-panel (6x4) Blender 5.3 Cycles Shot Board for Episode 4: The Shattered Crystal."""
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

seg = {x['id']: x for x in timing['script']}
drops = timing['drops']
def mid(sid, frac=0.5):
    a, b = float(seg[sid]['start']), float(seg[sid]['end'])
    return a + (b - a) * frac

STAMPS = [
    (mid('e4_s01_doors', 0.65),    "01A Doors Open"),
    (mid('e4_s01_pack', 0.55),     "01B Briggs 80kg Pack"),
    (mid('e4_s02_core', 0.65),     "02A Golden Core Counter"),
    (mid('e4_s02_crowd', 0.60),    "02B Hall Crowd + Stairs"),
    (mid('e4_s03_vance', 0.60),    "03A Vance Descends"),
    (mid('e4_s03_accuse', 0.50),   "03B Vance Accuses"),
    (mid('e4_s04_defend', 0.50),   "04B Briggs Defends"),
    (mid('e4_s04_dare', 0.55),     "04D Point To Crystal"),
    (mid('e4_s05_palm', 0.70),     "05B Palm On Sapphire"),
    (mid('e4_s05_e12', 0.72),      "05C Rank E-12 Readout"),
    (mid('e4_s06_mock', 0.45),     "06B Vance Laughs"),
    (mid('e4_s06_kael', 0.55),     "06C Kael Storm Halberd"),
    (mid('e4_s06_shove', 0.60),    "06D Briggs Shoved"),
    (mid('e4_s07_qi', 0.65),       "07C Spear At Throat"),
    (drops['crystal'][1] + 0.16,   "08A Crystal Explodes"),
    (mid('e4_s08_seal', 0.55),     "08B 5-Petal Gold Seal"),
    (seg['e4_s09_catch']['start'] + 0.56, "09B Two-Finger Catch"),
    (mid('e4_s09_surge', 0.50),    "09C Gold Qi Surge"),
    (mid('e4_s10_vault', 0.36),    "10B Blade-Vault Flip"),
    (mid('e4_s11_dome', 0.72),     "11A Violet Storm Dome"),
    (mid('e4_s11_palm', 0.56),     "11C Helical Gold Palm"),
    (mid('e4_s12_shatter', 0.62),  "12A Halberd Shatter Skid"),
    (mid('e4_s14_heir', 0.45),     "14B Chairman Balcony"),
    (mid('e4_s16_tom', 0.86),      "16B Midnight Gold Eyes"),
]

imgs = []
for sec, tag in STAMPS:
    f = min(s.frame_end, max(0, round(sec * fps)))
    s.frame_set(f)
    fp = tmp_dir / f'f_{f:05d}.png'
    r.filepath = str(fp)
    bpy.ops.render.render(write_still=True)
    im = Image.open(fp).convert('RGB')
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, im.width, 34), fill=(10, 14, 24))
    d.text((10, 8), f't={sec:.2f}s | {tag}', fill=(255, 224, 96))
    imgs.append(im)
    print(f'[ShotBoard Ep4] Rendered t={sec:.2f}s f={f:05d} ({tag})', flush=True)

pw, ph = imgs[0].size
board = Image.new('RGB', (pw * 6, ph * 4), (8, 10, 16))
for i, im in enumerate(imgs):
    board.paste(im, ((i % 6) * pw, (i // 6) * ph))
out_jpg = qc_dir / 'ep4-blender-shot-board.jpg'
board.save(out_jpg, quality=94)
board.save(root / 'Shot board.jpg', quality=94)
print(f'[ShotBoard Ep4 DONE] Saved 24-panel Episode 4 Cycles QA board -> {out_jpg}', flush=True)
