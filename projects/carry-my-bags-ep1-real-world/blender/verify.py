"""Reopen and validate the saved Blender edit. Run using --python-exit-code 1."""
import bpy, json, subprocess
from pathlib import Path
from mathutils import Vector
import numpy as np

root=Path(__file__).resolve().parent
timing=json.loads((root/'Timing.json').read_text())
shots=timing['shots']
s=bpy.context.scene
ob=bpy.data.objects
assert (s.render.fps,s.frame_start,s.frame_end)==(30,0,5204)
assert (s.render.resolution_x,s.render.resolution_y,s.render.resolution_percentage)==(1080,1920,100)
assert len(shots)==44 and sorted((m.frame,m.name.split()[-1]) for m in s.timeline_markers)==[(cut['frame'],cut['id']) for cut in shots]
# Check both the viewport swatches and the Cycles colors on the saved rigs.
for prefix,earth in [('HeroHunter',True),('HeroMountHua',False)]:
    hair=ob[prefix+'_Hair']
    tones=set()
    for piece in hair.children_recursive:
        if piece.type!='MESH' or piece.name.endswith('_PrinceClasp'):continue
        material=piece.active_material
        shader=next(n for n in material.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
        base=shader.inputs['Base Color']
        assert not base.is_linked
        r,g,b=base.default_value[:3]
        # Captured shader keys are rounded to six decimal places.
        assert np.allclose((r,g,b),material.diffuse_color[:3],rtol=0,atol=1e-6),piece.name
        assert (r>g>b and r>.4) if earth else max(r,g,b)<.06, piece.name
        tones.add(material.name)
    assert len(tones)==3,tones
for f,earth in [(92,True),(3741,True),(4244,False),(4699,True),(4880,True)]:
    s.frame_set(f)
    assert ob['HeroHunter_Hair'].hide_render!=earth
    assert ob['HeroMountHua_Hair'].hide_render==earth
print('Gary hair verified on Earth, in Murim and on waking')
images=[im for im in bpy.data.images if im.source=='FILE' and im.filepath]
fonts=[font for font in bpy.data.fonts if font.filepath and font.filepath!='<builtin>']
assert images and fonts and all(x.packed_file for x in images+fonts)
snd=bpy.data.sounds[0].packed_file.data
assert s.sequence_editor.strips[0].frame_start==0
pcm=np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i','pipe:0','-f','s16le','-'],input=snd),dtype='<i2').reshape(-1,2)
assert len(pcm)==8328000
silences=[]
for row in timing['script']:
    if not row.get('silence'):continue
    a,b=map(lambda t:round(48000*t),(row['start'],row['end']))
    assert not np.any(pcm[a:b]) and np.any(pcm[a-4800:a]) and np.any(pcm[b:b+4800])
    silences.append(row['id'])
assert len(silences)==3
print('Packed',len(images),'images,',len(fonts),'font, FLAC',len(pcm),'stereo samples. Exact silence',silences)
props=[x.name for x in ob if x.animation_data and x.animation_data.nla_tracks]
assert len(props)>=12,props
print('NLA',props)
sets=[o for o in bpy.data.collections['COL_Set'].all_objects if o.parent and o.parent.name=='Stage | source Y up']
assert len(sets)==10
for i,shot in enumerate(shots):
    a=shot['frame']
    b=shots[i+1]['frame'] if i+1<len(shots) else 5205
    for f in [a,(a+b)//2,b-1]:
        s.frame_set(f)
        assert sum(not x.hide_render for x in sets)==1
        assert not s.camera.hide_render and s.camera.data.lens>0
        camera=s.camera.matrix_world
        direction=camera.to_quaternion()@Vector((0,0,-1))
        hit,_,_,_,blocker,_=s.ray_cast(bpy.context.evaluated_depsgraph_get(),camera.translation,direction,distance=.37)
        assert not hit,(f,blocker.name)
print('44 cuts and 132 camera samples passed')
gold=[]
for f in range(584,678):
    s.frame_set(f)
    if not ob['Hidden vein'].hide_render:gold.append(f)
assert gold==[629,630,631],gold
soles=[ob['HeroHunter_Sole_'+side] for side in 'LR']
def feet():
    return [o.matrix_world@Vector(corner) for o in soles for corner in o.bound_box]
s.frame_set(1556)
start=feet()
assert abs(min(v.z for v in start))<1e-5
for f in range(1557,1614):
    s.frame_set(f)
    assert max((v-w).length for v,w in zip(feet(),start))<1e-5
def local(name,f):
    s.frame_set(f)
    assert not ob[name].hide_render
    return ob[name].matrix_local.copy()
assert local('Steel canteen',2692)!=local('Steel canteen',2743)==local('Steel canteen',2762)
assert local('Capsule_LidPivot',3810)!=local('Capsule_LidPivot',3821)==local('Capsule_LidPivot',4591)
assert local('Capsule_LidPivot',4591)!=local('Capsule_LidPivot',4640)
for name in ['HeroHunter_HeadMesh',s.camera.name]:
    s.frame_set(5148)
    base=ob[name].matrix_world.copy()
    for f in [5160,5185,5203]:
        s.frame_set(f)
        assert ob[name].matrix_world==base
print('Gold pulse, boot lock, canteen stop, lid slam, reopen and final hold passed')
