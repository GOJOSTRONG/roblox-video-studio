"""Check the saved native timeline, packed mix, contacts and world continuity."""
import bpy, json, subprocess
from pathlib import Path
from mathutils import Vector
import numpy as np
root=Path(bpy.data.filepath).parent
s=bpy.context.scene
ob=bpy.data.objects
timing=json.loads((root/'Timing.json').read_text())
ep=timing['ep']
assert s.frame_start==0 and s.frame_end+1==timing['duration']*30
assert (s.render.resolution_x,s.render.resolution_y,s.render.fps)==(1080,1920,30)
assert sorted((m.frame,m.name.split()[-1]) for m in s.timeline_markers)==[(shot['frame'],shot['id']) for shot in timing['shots']]
assert all(im.packed_file for im in bpy.data.images if im.filepath and im.source=='FILE')
assert all(font.packed_file for font in bpy.data.fonts if font.filepath and font.filepath!='<builtin>')
audio=bpy.data.sounds[0].packed_file.data
pcm=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i','pipe:0','-f','s16le','-'],input=audio),dtype='<i2').reshape(-1,2)
assert len(pcm)==timing['duration']*48000
for a,b in timing['drops'].values():
    assert not np.any(pcm[round(a*48000):round(b*48000)])
print('Packed images, font, audio and exact silence',timing['drops'])
def world(name,v=(0,0,0)):
    return ob[name].matrix_world@Vector(v)
def point(name,v=(0,0,0)):
    return ob['Stage | source Y up'].matrix_world.inverted()@world(name,v)
def near(p,q,d=.005):
    assert (p-q).length<d,(s.frame_current,p,q)
def show(name):assert not ob[name].hide_render,(name,s.frame_current)
for name in ['HeroHunter_Hair']+(['HeroMountHua_Hair'] if ep==2 else []):
    for piece in ob[name].children_recursive:
        if piece.type!='MESH' or piece.name.endswith('PrinceClasp'):continue
        r,g,b=piece.active_material.diffuse_color[:3]
        assert (r>g>b and r>.4) if 'Hunter' in name else max(r,g,b)<.06,piece.name
sets=[o for o in bpy.data.collections['COL_Set'].all_objects if o.parent==ob['Stage | source Y up']]
for shot in timing['shots']:
    s.frame_set(shot['sample'])
    if shot['id']!='16B' or ep!=2:
        assert sum(not o.hide_render for o in sets)==1,(shot['id'],[o.name for o in sets if not o.hide_render])
    assert not s.camera.hide_render
print('Camera and stage samples',len(timing['shots']))
if ep==2:
    assert len([o for o in ob if o.name.startswith('Blade rank ')])==25
    assert len([o for o in ob if o.name.startswith('Hua rank ')])==8
    s.frame_set(1446)
    show('wooden_sword')
    grip=(point('HeroMountHua_HandSocket_L')+point('HeroMountHua_HandSocket_R'))/2
    near(grip+Vector((0,.14,0)),point('wooden_sword',(0,1.84,0)))
    s.frame_set(4010)
    show('Sword_Intact')
    start=[world('HeroMountHua_Sole_'+side) for side in 'LR']
    near(point('shatter_blade',(0,2.9,0)),point('HeroMountHua_HandSocket_L')+Vector((0,.13,0)))
    for f in (4020,4025,4040):
        s.frame_set(f)
        assert ob['Sword_Intact'].hide_render
        for side,v in zip('LR',start):near(world('HeroMountHua_Sole_'+side),v)
        assert sum(o.name.startswith('Shard_') and not o.hide_render for o in ob)==18
    s.frame_set(5040)
    show('HeroHunter_Hair')
    print('Verified wooden catch, steel intercept, feet, 18 fragments and return to Earth')
else:
    s.frame_set(1598)
    assert (world('ShieldHalf_L')-world('ShieldHalf_R')).length>1
    for f in (4230,4234,4260,4313):
        s.frame_set(f)
        near(point('goblin_cleaver',(0,-.8,0)),point('GoblinKing_Hand_R'))
        near(point('goblin_cleaver',(1.1,4,0)),point('HeroHunter_HandSocket_R')+Vector((0,.24,0)))
    s.frame_set(4534)
    show('goblin_crown_loose')
    assert ob['GoblinKing_CrownPivot'].hide_render
    near(point('HeroHunter_Leg_R',(0,-1.92,0)),Vector((.72,12.44,-.84)),.07)
    s.frame_set(4740)
    near(point('HeroHunter_HandSocket_R'),point('GoblinKing_ChestCore')+Vector((0,0,.42)))
    print('Verified shield split, cleaver grip and catch, crown release, palm strike')
exec(compile(Path(__file__).with_name('fight-check.py').read_text(encoding='utf-8-sig'),'fight-check.py','exec'))
print('Episode',ep,'PASS')
