"""Frame-by-frame checks of the baked Blender controls. Runs inside verify.py."""
import csv
from bpy_extras.object_utils import world_to_camera_view
def sheet(name):
    return list(csv.reader(bpy.data.texts[name].as_string().splitlines()))[1:]
keys=sheet('Fight keys.csv')
samples=sheet('Fight samples.csv')
start,end=(3414,3569) if ep==2 else (4620,4721)
assert [int(row[1]) for row in samples]==list(range(start,end+1))
for name,pose,f,absolute,relative,curve,event in keys:
    assert abs(float(absolute)-int(f)/30)<.00006
    if name.startswith('M1'):assert float(relative)<.5
    assert curve in {'inQuad','outCubic','smooth','hold','linear','end'}
sides=['Left','Right']
controls=['Gary.'+name for name in ['Root','Waist','Neck']+
          [side+joint for side in sides for joint in ['Shoulder','Elbow','Wrist','Hip','Knee','Ankle']]]
rotations={name:[] for name in controls}
anchors={}
def foot(side,x=0,z=.05):
    return point('Gary.'+side+'Ankle',(x,-.42,z))
def lock(side,first):
    p=foot(side)
    near(p,anchors.setdefault((side,first),p),.0001)
    assert abs(p.y)<.0001,(s.frame_current,side,p)
holds={int(f) for _,pose,f,_,_,curve,_ in keys if curve=='hold' and pose!='Vanish'}
cache={}
head='Fight Hero'+('MountHua' if ep==2 else 'Hunter')+'_HeadMesh'
def socket(side):return 'Fight Hero'+('MountHua' if ep==2 else 'Hunter')+'_HandSocket_'+side
def along(blade,spot):
    a=point(blade,(0,-.36,0))
    delta=point(blade,(0,3,0))-a
    u=(spot-a).dot(delta)/delta.length_squared
    assert 0<=u<=1,(blade,u)
    near(a+u*delta,spot)
ymin=10
for f in range(start,end+1):
    s.frame_set(f)
    if 3494<=f<3497:
        assert ob[head].hide_render and ob['mount_hua_sword'].hide_render
        continue
    show(head)
    screen=world_to_camera_view(s,s.camera,world(head))
    assert screen.z>0 and 0<screen.x<1 and 0<screen.y<1,(f,'head outside frame',screen)
    for n in controls:
        rotations[n].append(ob[n].rotation_quaternion.copy())
    pose=np.array([np.array(ob[n].matrix_world) for n in controls])
    if f-1 in holds:
        assert np.max(np.abs(cache[f-1]-pose))<.0001,('hold',f)
    cache[f]=pose
    for side in sides:
        y=min(foot(side,x,z).y for x in (-.505,.505) for z in (-.51,.61))
        ymin=min(ymin,y)
        assert y>-.002,(f,side,y)
        if ep==2:
            for a,b in [(3414,3431),(3442,3464),(3487,3490),(3497,3526),(3561,3569)]:
                if a<=f<=b:lock(side,a)
            if 3465<=f<=3486 and side=='Left':lock(side,3465)
        else:
            for a,b in [(4620,4622),(4627,4634),(4639,4646),(4651,4658),(4663,4671),(4721,4721)]:
                if a<=f<=b:lock(side,a)
    if ep==2:
        near(point(socket('R')),point('mount_hua_sword',(0,-.36,0)))
        if f==3425:
            for weapon in ('Vanguard sabre','mount_hua_sword'):
                along(weapon,Vector((.41,4.19,1.17)))
        if f==3451:along('mount_hua_sword',Vector((.08,3.09,3.51)))
        if f==3478:near(foot('Right'),Vector((-.8,2.41,3.89)),.05)
        if f in (3451,3497,3503):
            attacker=ob['sol2' if f==3451 else 'sol3'].matrix_world
            forward=attacker.to_3x3()@Vector((0,0,1))
            assert (world('Gary.Root')-attacker.translation).dot(forward)<-1
            assert (ob['Gary.Root'].matrix_world.to_3x3()@Vector((0,0,1))).dot(forward)>.8
        if f==3503:near(point(socket('R')),Vector((-.2,2.55,2.64)),.06)
        if f==3537:assert point('Gary.Root').y>8 and point('sol3').y>5
        if f==3554:assert point('sol3').y<.8
    else:
        near(point('goblin_cleaver',(0,-.8,0)),point('GoblinKing_Hand_R'))
        for i,key in enumerate([4675,4688,4701,4715]):
            if f in (key,key+1):
                near(point(socket('LR'[i%2])),point('GoblinKing_ChestCore')+Vector((.19*(-1)**i,.19*(i-1),.61)))
for name,qs in rotations.items():
    assert max(1-abs(q.dot(qs[0])) for q in qs)>.0001,name
print('Fight PASS',len(samples),'frames,',len(controls),'moving joints,',len(anchors),'plant tests,',len(holds),'holds, lowest boot',round(ymin,5))
