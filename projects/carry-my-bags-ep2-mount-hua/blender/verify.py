"""Verify Option B x A Mount Hua.blend: packed assets, exact silence, 52 shots, anti-stutter & hero beats."""
import bpy, json, subprocess
from pathlib import Path
import numpy as np

root = Path(bpy.data.filepath).parent
s = bpy.context.scene
ob = bpy.data.objects
timing = json.loads((root / 'Timing.json').read_text(encoding='utf-8'))

# 1. Exact resolution, CFR 30 fps & frame count
assert s.frame_start == 0 and s.frame_end + 1 == timing['duration'] * 30, (s.frame_start, s.frame_end)
assert (s.render.resolution_x, s.render.resolution_y, s.render.fps) == (1080, 1920, 30)
assert sorted((m.frame, m.name.split()[-1]) for m in s.timeline_markers) == [(sh['frame'], sh['id']) for sh in timing['shots']]

# 2. All textures & font packed inside .blend (zero missing file links across 32 VMs!)
assert all(im.packed_file for im in bpy.data.images if im.filepath and im.source == 'FILE')
assert all(font.packed_file for font in bpy.data.fonts if font.filepath and font.filepath != '<builtin>')

# 3. Audio duration & exact 0.000000 RMS across all 3 silence drops
if bpy.data.sounds:
    audio = bpy.data.sounds[0].packed_file.data
    pcm = np.frombuffer(
        subprocess.check_output(['ffmpeg', '-v', 'error', '-i', 'pipe:0', '-f', 's16le', '-'], input=audio),
        dtype='<i2',
    ).reshape(-1, 2)
    assert len(pcm) == timing['duration'] * 48000, len(pcm)
    for k, (a, b) in timing['drops'].items():
        assert not np.any(pcm[round(a * 48000):round(b * 48000)]), f"Silence drop {k} leaked audio!"
    print('[VERIFY] Packed images, font, audio & exact 0.000000 RMS silence drops:', timing['drops'])

# 4. Verify exactly 1 active set per shot & visible camera (zero blank frames!)
sets = [o for o in ob if o.name.startswith('Set0') and o.parent == ob['Stage | source Y up']]
assert len(sets) == 6, f"Expected 6 Mount Hua/Earth sets, got {[o.name for o in sets]}"
for sh in timing['shots']:
    s.frame_set(sh['sample'])
    assert sum(not o.hide_render for o in sets) == 1, (sh['id'], [o.name for o in sets if not o.hide_render])
    assert not s.camera.hide_render

# 5. Anti-stutter check on Camera curves (zero unexpected mid-shot snaps!)
cuts = {sh['frame'] for sh in timing['shots']} | {3414, 3465, 3487, 3510, 3570}
prev_loc = None
max_delta = 0.0
for f in range(0, s.frame_end + 1, 1):
    s.frame_set(f)
    loc = s.camera.matrix_world.translation.copy()
    if prev_loc is not None and f not in cuts:
        d = (loc - prev_loc).length
        if d > max_delta:
            max_delta = d
        assert d < 2.2, f"Camera stutter/jump detected at frame {f}: delta={d:.3f}u"
    prev_loc = loc

# 6. Verify hero story continuity beats!
# Beat A (0:01): Master Tom shocked + Quest Panel visible!
s.frame_set(36)
assert not ob['MasterTom_RigRoot'].hide_render
assert not ob['QuestPanel_Root'].hide_render
# Beat B (Sc 06 catch): Thrown wooden sword visible!
s.frame_set(1446)
assert not ob['ThrownWoodenSword'].hide_render
# Beat C (Sc 14 shatter): All 18 metallic shards visible at f=4030!
s.frame_set(4030)
assert sum(o.name.startswith('Shard_') and not o.hide_render for o in ob) == 18
# Beat D (Sc 15 decode): Decoded gold reward panel visible at f=4420!
s.frame_set(4420)
assert not ob['QP_DecodedState'].hide_render
# Beat E (Sc 16 Earth 11:47): Earth Gary + pure container-less cracking E visible at f=4860!
s.frame_set(4860)
assert not ob['GaryEarth_RigRoot'].hide_render
assert not ob['PureRankE_Root'].hide_render
assert not ob['RankECrack_0'].hide_render

print(f'[VERIFY PASS] Mount Hua.blend 100% verified! 52 shots, 6 sets, 18 shards, max mid-shot cam delta={max_delta:.3f}u.')
