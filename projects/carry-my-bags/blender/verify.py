"""Reopen the saved file and check editorial timing, compiled transforms and interactions."""
import bpy, math, json
from pathlib import Path
from mathutils import Vector
from bpy_extras.object_utils import world_to_camera_view
root=Path(__file__).resolve().parent
s=bpy.context.scene
cut=json.loads((root/'cache/cut.json').read_text())
assert [s.frame_start,s.frame_end,s.render.fps]==[0,4151,30]
assert len(s.timeline_markers)==56
assert sorted(m.frame for m in s.timeline_markers)==[j[0] for j in cut['shots']]
assert all(x.packed_file for x in [*bpy.data.images,*bpy.data.sounds] if x.name!='Render Result')
assert len(bpy.data.sounds)==1
assert len({id1.name for id1 in bpy.data.actions})>200
o=bpy.data.objects
pt=lambda name:o[name].matrix_world.translation
get=lambda n:next(d for d in cut['objects'] if d['name']==n)
tr=lambda d,f:next(row for row in reversed(d['tr']) if row[0]<=f)
cam=get('Carry My Bags')
shards=[o['Shard_'+str(i)] for i in range(18)]
def low(name):
    ob=o[name]
    return min((ob.matrix_world@Vector(p)).z for p in ob.bound_box)
def dist_to_line(pos,a,b):
    v=b-a
    return (pos-(a+v*min(1,max(0,(pos-a).dot(v)/v.length_squared)))).length
checks={}
def measure(key,v):
    checks.setdefault(key,[]).append(v)
frames=set(range(2748,2773))|set(range(90,106))|set(range(3839,3905,3))|set(range(3352,3472,4))
frames.update([0,9,20,78,79,80,84,88,1190,1199,1238,1576,2061,2371,2375,2385,2409,2952,2970,3490,3491,3508,3550,3844,3945,4000,4100,4151])
for (start,_),(end,_) in zip(cut['shots'],cut['shots'][1:]+[[4152,'']]):
    frames.update([start,(start+end)//2,end-1])
for f in sorted(frames):
    s.frame_set(f)
    actual=s.camera.matrix_local
    raw=tr(cam,f)
    assert all(math.isfinite(v) for row in actual for v in row)
    measure('Camera position error', (actual.translation-Vector(raw[1:4])).length)
    measure('Camera quaternion error',1-abs(actual.to_quaternion().dot(__import__('mathutils').Quaternion([raw[7],*raw[4:7]]))))
    assert any(not ob.hide_render and ob.type=='MESH' for ob in o)
    loc=s.camera.matrix_world.translation
    ray=s.camera.matrix_world.to_quaternion()@Vector((0,0,-1))
    near,hit,_,_,target,_=s.ray_cast(bpy.context.evaluated_depsgraph_get(),loc,ray,distance=.60)
    if near:print('Foreground',f,target.name,round((hit-loc).length,2))
    if 2748<=f<=2772:
        assert all(p.hide_render==(f<2768) for p in shards)
        assert o['IntactBody'].hide_render==(f>=2768)
        measure('Sword grip to captain socket',(pt('Grip.001')-pt('EnemyCaptain_HandSocket_R')).length)
        if f<2768:
            measure('Blade line to catching palm',dist_to_line(pt('HeroMartial_HandSocket_L'),pt('Grip.001'),pt('IntactTip')))
    if 91<=f<153:
        mid=(pt('HeroHunter_HandSocket_L')+pt('HeroHunter_HandSocket_R'))/2
        measure('Pack center to hand midpoint',(mid-pt('heavy_pack')).length)
    if 3844<=f<=4000:
        measure('Core center to grip',(pt('HeroHunter_HandSocket_R')-pt('monster_core')).length)
    if 3352<=f<3461:
        measure('Approach lower sole height',min(low('HeroHunter_Sole_L'),low('HeroHunter_Sole_R')))
    if f in [1199,2952,2970,4100]:
        measure('Capsule hinge angle',o['Capsule_LidPivot'].matrix_local.to_quaternion().angle)
    if f in (2375,2385,2409):
        measure('Stone hinge angle',o['Boulder_Left'].matrix_local.to_quaternion().angle)
    if f in [91,96,3930,3945,4000]:
        mark=world_to_camera_view(s,s.camera,pt('heavy_pack' if f<200 else 'monster_core'))
        print('Screen',f,round(mark.x*1080),round((1-mark.y)*1920))
    if f==3490:
        p=o['ToweringMonster_BreastPlate']
        print('Monster contact local',p.matrix_world.inverted()@pt('HeroHunter_HandSocket_R'),p.dimensions)
print('Frames sampled',len(frames))
print('Packed textures and sound',len(bpy.data.images),len(bpy.data.sounds))
print('Meshes',len(bpy.data.meshes),'triangles',sum(sum(len(p.vertices)-2 for p in m.polygons) for m in bpy.data.meshes))
print('Actions',len(bpy.data.actions),'materials',len(bpy.data.materials))
for name,v in checks.items():print(name,round(min(v),6),round(max(v),6))
assert max(checks['Camera position error'])<.0001
assert max(checks['Camera quaternion error'])<.00001
assert max(checks['Sword grip to captain socket'])<.1
assert max(checks['Blade line to catching palm'])<.12
assert max(checks['Pack center to hand midpoint'])<.12
assert max(checks['Core center to grip'])<.42
assert max(map(abs,checks['Approach lower sole height']))<.001
assert len([ob for ob in o if ob.animation_data and ob.animation_data.nla_tracks])>=7
print('PASS')
