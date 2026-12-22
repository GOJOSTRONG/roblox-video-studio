import bpy,sys,time
from pathlib import Path
s=bpy.context.scene
r=s.render
root=Path(__file__).resolve().parent
args=sys.argv[sys.argv.index('--')+1:]
size,samples,folder,frames=args[:4]
s.cycles.samples=int(samples)
r.resolution_percentage=int(size)
r.image_settings.file_format='PNG'
r.use_persistent_data=True
r.use_sequencer=False
if frames=='score':
    import json
    cuts=json.loads((root/'Timing.json').read_text())['shots']
    assert sorted(m.frame for m in s.timeline_markers)==[cut['frame'] for cut in cuts]
    frames=[cut['sample'] for cut in cuts]
elif '-' in frames:
    frames=range(*map(int,frames.split('-')))
else:frames=list(map(int,frames.split(',')))
for f in frames:
    s.frame_set(f)
    r.filepath=str(root/folder/f'{f:04d}.png')
    bpy.ops.render.render(write_still=True)
    print('Review',f,time.time(),flush=True)
