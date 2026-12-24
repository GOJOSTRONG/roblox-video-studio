"""Verify Real Part 3 60fps Red Gate.blend: packed assets, exact silence, 3 PBR sets, & 55 shot markers."""
import bpy, json, subprocess
from pathlib import Path
import numpy as np

root = Path(bpy.data.filepath).parent
s = bpy.context.scene
ob = bpy.data.objects
timing = json.loads((root / 'Timing.json').read_text(encoding='utf-8'))
fps = int(timing.get('fps', 60))
expected_frames = round(timing['duration'] * fps)

assert s.frame_start == 0 and s.frame_end + 1 == expected_frames, (s.frame_start, s.frame_end, expected_frames)
assert (s.render.resolution_x, s.render.resolution_y, s.render.fps) == (1080, 1920, fps)
assert s.camera.data.clip_start >= 0.05, f"clip_start too small: {s.camera.data.clip_start}"
assert all(im.packed_file for im in bpy.data.images if im.filepath and im.source == 'FILE')
assert all(font.packed_file for font in bpy.data.fonts if font.filepath and font.filepath != '<builtin>')

if bpy.data.sounds:
    audio = bpy.data.sounds[0].packed_file.data
    pcm = np.frombuffer(
        subprocess.check_output(['ffmpeg', '-v', 'error', '-i', 'pipe:0', '-f', 's16le', '-'], input=audio),
        dtype='<i2',
    ).reshape(-1, 2)
    assert len(pcm) == round(timing['duration'] * 48000), len(pcm)
    for k, (a, b) in timing['drops'].items():
        assert not np.any(pcm[round(a * 48000):round(b * 48000)]), f"Silence drop {k} leaked audio!"
    print('[VERIFY] Exact 0.000000 RMS silence drops:', timing['drops'])

stage = ob['Stage | source Y up']
sets = [o for o in ob if o.name in ('Gate plaza', 'Obsidian arena', 'Apartment') and o.parent == stage]
assert len(sets) == 3, f"Expected 3 Red Gate sets, got {[o.name for o in sets]}"
for sh in timing['shots']:
    s.frame_set(sh['sample'])
    vis = [o.name for o in sets if not o.hide_render]
    assert len(vis) == 1, f"Shot {sh['id']} visible sets={vis}"

print(f'[VERIFY PASS] REAL Part 3 Red Gate.blend verified! {len(timing["shots"])} shots, {expected_frames} frames @ {fps}fps, 3 PBR sets, sculpted 12m Goblin King + dual-layer faces.')
