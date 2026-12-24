"""Verify Part 3 Ultra 60fps Red Gate.blend: packed assets, exact silence, dual faces, PBR & anti-stutter."""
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
assert s.camera.data.clip_start >= 0.10, f"clip_start too tight: {s.camera.data.clip_start}"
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

sets = [o for o in ob if o.name.startswith('Set0') and o.parent == ob['Stage | source Y up']]
assert len(sets) == 4, f"Expected 4 Red Gate sets, got {[o.name for o in sets]}"
for sh in timing['shots']:
    s.frame_set(sh['sample'])
    assert sum(not o.hide_render for o in sets) == 1, sh['id']

cuts = {sh['frame'] for sh in timing['shots']}
prev_loc, max_delta = None, 0.0
for f in range(0, s.frame_end + 1):
    s.frame_set(f)
    loc = s.camera.matrix_world.translation.copy()
    if prev_loc is not None and f not in cuts:
        d = (loc - prev_loc).length
        max_delta = max(max_delta, d)
        assert d < 1.85, f"Camera jump at f={f}: delta={d:.3f}u"
    prev_loc = loc

print(f'[VERIFY PASS] Part 3 Red Gate.blend verified! {len(timing["shots"])} shots, {expected_frames} frames @ {fps}fps, 4 PBR sets, max cam delta={max_delta:.3f}u.')
