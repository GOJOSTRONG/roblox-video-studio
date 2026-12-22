"""Build the native Blender 5.3 cut from the project score. Run after capture.mjs."""
import bpy, math, json, random, sys
from pathlib import Path
from mathutils import Vector, Quaternion
import numpy as np

ROOT=Path(__file__).resolve().parent
CUT=json.loads((ROOT/'cache/cut.json').read_text())
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
s=bpy.context.scene
s.name='01 | The E-Rank System'
s.frame_start=0
s.frame_end=CUT['frames']-1
r=s.render
r.fps=30
r.resolution_x=1080
r.resolution_y=1920
r.resolution_percentage=100
r.engine='CYCLES'
s.cycles.samples=32
s.cycles.max_bounces=4
s.cycles.diffuse_bounces=2
s.cycles.glossy_bounces=2
s.cycles.use_denoising=True
s.cycles.sample_clamp_indirect=4
s.cycles.use_adaptive_sampling=True
r.use_persistent_data=True
r.image_settings.file_format='PNG'
r.filepath='//frames/CMB_'
s.view_settings.view_transform='AgX'
s.view_settings.look='AgX - Medium High Contrast'
s.view_settings.exposure=.48
s.sync_mode='AUDIO_SYNC'
r.use_sequencer=False
s.sequence_editor_create().strips.new_sound('Carry My Bags | music and effects',str(ROOT/'Review.flac'),1,0)
for i,(f,label) in enumerate(CUT['shots']):
    s.timeline_markers.new(f'{i+1:02}  {label}',frame=f)
cols={}
def coll(name):
    if name not in cols:
        col=bpy.data.collections.new('COL_'+name)
        upper=coll(name.split()[0]) if ' ' in name else s.collection
        upper.children.link(col)
        cols[name]=col
    return cols[name]
def obj(group,name,data=None,parent=None):
    o=bpy.data.objects.new(name,data)
    coll(group).objects.link(o)
    o.parent=parent
    if data is None:
        o.empty_display_size=.18
        o.empty_display_type='PLAIN_AXES'
    return o
stage=obj('Stage','Stage | source Y up')
stage.rotation_euler.x=math.pi/2
def animate(owner,path,keys,step=False):
    # Seed the correct action slot, then fill the curves in bulk.
    v=keys[0][1]
    setattr(owner,path,v)
    if len(keys)<2:return
    multi=isinstance(v,(list,tuple))
    idb=owner.id_data
    full=owner.path_from_id(path) if owner!=idb else path
    for i in range(len(v) if multi else 1):
        values=[(f,float(x[i] if multi else x)) for f,x in keys]
        if all(x==values[0][1] for _,x in values):continue
        keep=[values[0]]
        for j in range(1,len(values)-1):
            if values[j-1][1]==values[j][1]==values[j+1][1]:continue
            keep.append(values[j])
        keep.append(values[-1])
        idb.keyframe_insert(data_path=full,index=i if multi else -1,frame=keep[0][0])
        a=idb.animation_data.action
        a.name='AN_'+idb.name[:57]
        fc=a.fcurve_ensure_for_datablock(idb,full,index=i)
        pts=fc.keyframe_points
        pts.add(len(keep)-1)
        pts.foreach_set('co',np.asarray(keep,dtype='f').ravel())
        # Start stepped. Keep holds on switches and split the action at editorial cuts.
        for pt in pts:pt.interpolation='CONSTANT'
        if not step:
            for j,pt in enumerate(pts):
                if j+1<len(keep) and keep[j+1][0] in cuts:continue
                pt.interpolation='BEZIER'
                pt.handle_left_type=pt.handle_right_type='AUTO_CLAMPED'
        fc.update()
cuts=set(f for f,_ in CUT['shots'])
def node(tree,typ,x,y):
    n=tree.nodes.new(typ)
    n.location=(x,y)
    return n
def setup(name):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    nt=mat.node_tree
    nt.nodes.clear()
    out=node(nt,'ShaderNodeOutputMaterial',660,0)
    b=node(nt,'ShaderNodeBsdfPrincipled',300,0)
    nt.links.new(b.outputs[0],out.inputs[0])
    return mat,nt,b.inputs
def image(nt,path,x,y,data=False):
    n=node(nt,'ShaderNodeTexImage',x,y)
    n.image=bpy.data.images.load(str(ROOT.parents[1]/('carry-my-bags-ep1' if path.endswith('hero_glow_eyes.png') else 'carry-my-bags')/'assets'/path),check_existing=True)
    if data:n.image.colorspace_settings.name='Non-Color'
    return n
def faces(nt,b,d):
    # Expression changes are discrete and stay packed with the blend.
    src=None
    power=None
    for j,expr in enumerate(dict.fromkeys(k for f,k in d['look'])):
        tex=image(nt,'textures/faces/'+expr+'.png',-1500,-j*320)
        skin=node(nt,'ShaderNodeMixRGB',-1170,-j*320)
        skin.inputs[1].default_value=(.84,.565,.403,1)
        nt.links.new(tex.outputs[1],skin.inputs[0])
        nt.links.new(tex.outputs[0],skin.inputs[2])
        if expr=='hero_glow_eyes':
            # Threshold the blue iris ink, leaving the whites, brows and skin alone.
            sep=node(nt,'ShaderNodeSeparateColor',-1170,-j*320-315)
            nt.links.new(tex.outputs[0],sep.inputs[0])
            mask=node(nt,'ShaderNodeMath',-970,-j*320-370)
            mask.operation='SUBTRACT'
            nt.links.new(sep.outputs[2],mask.inputs[0])
            nt.links.new(sep.outputs[0],mask.inputs[1])
            isolate=node(nt,'ShaderNodeMath',-780,-j*320-380)
            isolate.operation='GREATER_THAN'
            nt.links.new(mask.outputs[0],isolate.inputs[0])
            isolate.inputs[1].default_value=.18
            hue=node(nt,'ShaderNodeValToRGB',-730,-j*320-590)
            hue.color_ramp.elements[0].position=.59
            hue.color_ramp.elements[0].color=(1,.21,.003,1)
            hue.color_ramp.elements[1].position=.775
            hue.color_ramp.elements[1].color=(.02,.58,1,1)
            nt.links.new(sep.outputs[1],hue.inputs[0])
            tint=node(nt,'ShaderNodeMixRGB',-375,-j*320-430)
            nt.links.new(isolate.outputs[0],tint.inputs[0])
            nt.links.new(skin.outputs[0],tint.inputs[1])
            nt.links.new(hue.outputs[0],tint.inputs[2])
            skin=tint
            power=node(nt,'ShaderNodeMath',10,-j*320-350)
            power.operation='MULTIPLY_ADD'
            nt.links.new(isolate.outputs[0],power.inputs[0])
            animate(power.inputs[1],'default_value',[(0,0.),(4709,0.),(4710,14.),(4715,4.),(4738,1.65),(4820,2.),(4940,1.77),(5050,1.9),(5204,1.9)])
            power.inputs[2].default_value=.085
        if src is None:src=skin.outputs[0]
        else:
            switch=node(nt,'ShaderNodeMixRGB',-935+j*110,-j*200)
            nt.links.new(src,switch.inputs[1])
            nt.links.new(skin.outputs[0],switch.inputs[2])
            animate(switch.inputs[0],'default_value',[(f,float(key==expr)) for f,key in d['look']],True)
            src=switch.outputs[0]
    nt.links.new(src,b['Base Color'])
    nt.links.new(src,b['Emission Color'])
    b['Emission Strength'].default_value=.085
    if power:nt.links.new(power.outputs[0],b['Emission Strength'])
    b['Roughness'].default_value=.58
def energy(nt,b,m):
    k=m['kind']
    uv=node(nt,'ShaderNodeTexCoord',-1350,100)
    tex=node(nt,'ShaderNodeTexNoise',-855,170)
    tex.noise_dimensions='4D'
    tex.inputs['Scale'].default_value=3.4 if k!='water' else 11
    tex.inputs['Detail'].default_value=4
    tex.inputs['Distortion'].default_value=1.15
    animate(tex.inputs['W'],'default_value',[(0,0.),(2602,86.74),(5204,173.47)])
    link=nt.links.new
    link(uv.outputs['UV'],tex.inputs['Vector'])
    ramp=node(nt,'ShaderNodeValToRGB',-265,130)
    grad=ramp.color_ramp
    a,z=grad.elements
    link(tex.outputs[0],ramp.inputs[0])
    col=m['col']
    a.position=.28
    a.color=(.002,.003,.01,1)
    z.position=.73
    z.color=(*col,1)
    power=1
    if k in ('gate','ink'):
        wave=node(nt,'ShaderNodeTexWave',-585,-180)
        wave.wave_type='RINGS'
        wave.rings_direction='Z'
        wave.inputs['Scale'].default_value=2.5 if k=='gate' else 6
        wave.inputs['Distortion'].default_value=6.5
        wave.inputs['Detail'].default_value=5
        animate(wave.inputs['Phase Offset'],'default_value',[(0,0.),(2602,662.),(5204,1324.)])
        sub=node(nt,'ShaderNodeVectorMath',-1080,-180)
        sub.operation='SUBTRACT'
        sub.inputs[1].default_value=(.5,.5,0)
        link(uv.outputs['UV'],sub.inputs[0])
        link(sub.outputs[0],wave.inputs[0])
        mul=node(nt,'ShaderNodeMath',-390,-100)
        mul.operation='MULTIPLY'
        link(wave.outputs[0],mul.inputs[0])
        link(tex.outputs[0],mul.inputs[1])
        link(mul.outputs[0],ramp.inputs[0])
        a.position=.06
        z.position=.66
        if k=='ink':z.color=(.038,.067,.19,1)
        grad.elements.new(.42).color=tuple(c*.20 for c in z.color[:3])+(1,)
        power=2.3
    if k=='flame':
        a.color=(.78,.018,.001,1)
        grad.elements.new(.53).color=(1,.21,.006,1)
        z.color=(1,.81,.19,1)
        power=4.2
        fade=node(nt,'ShaderNodeMath',-340,-345)
        fade.operation='SUBTRACT'
        sep=node(nt,'ShaderNodeSeparateXYZ',-900,-350)
        link(uv.outputs['UV'],sep.inputs[0])
        link(tex.outputs[0],fade.inputs[0])
        scale=node(nt,'ShaderNodeMath',-610,-390)
        scale.operation='MULTIPLY'
        scale.inputs[1].default_value=.72
        link(sep.outputs[1],scale.inputs[0])
        link(scale.outputs[0],fade.inputs[1])
        alpha=node(nt,'ShaderNodeMath',-88,-265)
        alpha.operation='MULTIPLY'
        alpha.use_clamp=True
        alpha.inputs[1].default_value=6
        link(fade.outputs[0],alpha.inputs[0])
        link(alpha.outputs[0],b['Alpha'])
    if k=='water':
        bump=node(nt,'ShaderNodeBump',-110,-200)
        bump.inputs['Strength'].default_value=.24
        bump.inputs['Distance'].default_value=.045
        link(tex.outputs[0],bump.inputs['Height'])
        link(bump.outputs[0],b['Normal'])
        b['Roughness'].default_value=.12
        b['Metallic'].default_value=.72
        animate(b['Emission Strength'],'default_value',[(f,.08+v*.55) for f,_,_,v,*_ in m['keys']])
        b['Emission Color'].default_value=(.019,.091,.16,1)
    else:
        link(ramp.outputs[0],b['Emission Color'])
        b['Emission Strength'].default_value=power
    link(ramp.outputs[0],b['Base Color'])
materials={}
def material(d):
    key=str(d['mat'])
    if key in materials:return materials[key]
    m=CUT['materials'][key]
    k=m['kind']
    mat,nt,b=setup('MAT_'+(Path(m['map']).stem or m['name']))
    materials[key]=mat
    col=m['col']
    mat.diffuse_color=(*col,1)
    b['Base Color'].default_value=(*col,1)
    b['Roughness'].default_value=m['rough']
    b['Metallic'].default_value=m['metal']
    link=nt.links.new
    if k=='face':
        mat.diffuse_color=(.84,.565,.403,1)
        faces(nt,b,d)
        return mat
    rows=m['keys']
    if k=='mirror':
        b['Metallic'].default_value=1
        b['Roughness'].default_value=.025
        b['Base Color'].default_value=(.99,.87,.78,1)
    elif k in ('flame','water','gate','ink'):
        energy(nt,b,m)
    else:
        if m['map']:
            tex=image(nt,m['map'],-600,350)
            link(tex.outputs[0],b['Base Color'])
            if m.get('normal'):
                nrm=image(nt,m['normal'],-640,-335,True)
                norm=node(nt,'ShaderNodeNormalMap',-220,-325)
                norm.inputs[0].default_value=.53
                link(nrm.outputs[0],norm.inputs[1])
                link(norm.outputs[0],b['Normal'])
                rough=image(nt,m['roughMap'],-645,0,True)
                link(rough.outputs[0],b['Roughness'])
            if '/decals/' in m['map'] and k=='surface':
                link(tex.outputs[1],b['Alpha'])
            if k in ('flat','panel'):
                link(tex.outputs[0],b['Emission Color'])
                animate(b['Emission Strength'],'default_value',[(r[0],.78+r[3]*3) for r in rows])
                link(tex.outputs[1],b['Alpha'])
        elif k in ('flat','rays'):
            b['Emission Color'].default_value=(*col,1)
            b['Emission Strength'].default_value=1.15
        else:
            animate(b['Base Color'],'default_value',[(r[0],r[4:7]+[1]) for r in rows])
            if max(m['emit'])>0:
                animate(b['Emission Color'],'default_value',[(r[0],r[7:10]+[1]) for r in rows])
                animate(b['Emission Strength'],'default_value',[(r[0],r[2]*1.8) for r in rows])
        if not b['Alpha'].is_linked:
            animate(b['Alpha'],'default_value',[(r[0],r[1]*(.16 if k=='rays' else 1)) for r in rows])
    return mat
def mesh(d):
    g=CUT['geometry'][str(d['geo'])]
    me=bpy.data.meshes.new(d['name'])
    v=np.asarray(g['v'],dtype='f').reshape((-1,3))
    indices=np.array(g['i'] or range(len(v))).reshape((-1,3))
    me.from_pydata(v.tolist(),[],indices.tolist())
    me.update()
    if g['uv']:
        uv=np.asarray(g['uv'],dtype='f').reshape((-1,2))
        m=CUT['materials'][str(d['mat'])]
        if m['flip']:uv[:,1]=1-uv[:,1]
        uv*=m['repeat']
        me.uv_layers.new().data.foreach_set('uv',uv[indices.ravel()].ravel())
    if g['n']:
        me.polygons.foreach_set('use_smooth',np.ones(len(me.polygons),dtype=bool))
        me.normals_split_custom_set_from_vertices(np.asarray(g['n']).reshape((-1,3)).tolist())
    me.materials.append(material(d))
    return me
def transform(o,d):
    rows=d['tr']
    o.rotation_mode='QUATERNION'
    animate(o,'location',[(r[0],r[1:4]) for r in rows])
    rot=[]
    for row in rows:
        q=Quaternion([row[7],*row[4:7]])
        if rot and row[0] not in cuts and q.dot(Quaternion(rot[-1][1]))<0:q.negate()
        rot.append((row[0],tuple(q)))
    animate(o,'rotation_quaternion',rot)
    animate(o,'scale',[(r[0],r[8:11]) for r in rows])
def visibility(o,d):
    for prop in ('hide_viewport','hide_render'):
        animate(o,prop,[(f,not on) for f,on in d['on']],True)
font=bpy.data.fonts.load(str(ROOT.parents[2]/'assets/fonts/LilitaOne-Regular.ttf'))
def lettering(info):
    label=info['label']
    data=bpy.data.curves.new('Lettering '+label,'FONT')
    data.body=label
    data.font=font
    data.align_x='CENTER'
    data.align_y='CENTER'
    data.size=min(info['height']*1.32,info['width']/(.58*len(label)))
    data.extrude=.003
    data.bevel_depth=.001
    m,nt,b=setup('MAT_Type '+label)
    m.diffuse_color=(*info['color'],1)
    b['Base Color'].default_value=m.diffuse_color
    b['Emission Color'].default_value=m.diffuse_color
    b['Emission Strength'].default_value=max(.04,info['power'])
    data.materials.append(m)
    return data
objects=[]
for idx,d in enumerate(CUT['objects']):
    group=d['group']
    parent=stage if d['parent']==-1 else objects[d['parent']]
    if group=='Camera':
        data=bpy.data.cameras.new('Portrait | variable lens')
        data.sensor_fit='VERTICAL'
        data.sensor_height=36
        data.clip_start=.055
        data.clip_end=200
        animate(data,'lens',[(r[0],18/math.tan(math.radians(r[3])/2)) for r in CUT['grade']])
    elif 'line' in d:data=lettering(d['line'])
    elif 'geo' in d:data=mesh(d)
    else:data=None
    o=obj(group,d['name'],data,parent)
    objects.append(o)
    transform(o,d)
    visibility(o,d)
    if group=='Camera':s.camera=o
    if 'line' in d:o.visible_shadow=False
    if data is None and group.startswith(('Cast','Prop')):
        o.show_in_front=True
        if parent==stage:
            o.empty_display_type='CIRCLE'
            o.empty_display_size=.65
        elif 'Socket' in o.name or 'Pivot' in o.name:
            o.empty_display_type='SPHERE'
            o.empty_display_size=.12
    if 'geo' in d and CUT['materials'][str(d['mat'])]['kind'] in ('rays','flame','flat'):
        o.visible_shadow=False
print('Built',len(objects),'nodes',flush=True)
lights=CUT['lights']
world=s.world=bpy.data.worlds.new('Horizon | scene lighting')
world.use_nodes=True
nt=world.node_tree
bg=nt.nodes.get('Background')
ambient=node(nt,'ShaderNodeBackground',-250,380)
lp=node(nt,'ShaderNodeLightPath',-500,0)
mix=node(nt,'ShaderNodeMixShader',300,390)
nt.links.new(lp.outputs[0],mix.inputs[0])
nt.links.new(ambient.outputs[0],mix.inputs[1])
nt.links.new(bg.outputs[0],mix.inputs[2])
nt.links.new(mix.outputs[0],nt.nodes.get('World Output').inputs[0])
animate(bg.inputs[0],'default_value',[(r[0],r[1:4]+[1]) for r in lights])
animate(ambient.inputs[0],'default_value',[(r[0],r[4:7]+[1]) for r in lights])
animate(ambient.inputs[1],'default_value',[(r[0],r[7]*.56) for r in lights])
for i,name in enumerate(['Key','Edge','Amber','Cyan','Accent']):
    a=8+i*7
    data=bpy.data.lights.new(name,'SUN' if i<2 else 'POINT')
    o=obj('Lighting',name,data,stage)
    animate(data,'color',[(r[0],r[a:a+3]) for r in lights])
    animate(data,'energy',[(r[0],r[a+3]*[1.65,2.25,30,28,23][i]) for r in lights])
    animate(o,'location',[(r[0],r[a+4:a+7]) for r in lights])
    if i<2:
        data.angle=.19 if not i else .12
        o.rotation_mode='QUATERNION'
        animate(o,'rotation_quaternion',[(r[0],tuple(Vector(r[a+4:a+7]).to_track_quat('Z','Y'))) for r in lights])
    else:
        data.shadow_soft_size=.53
        data.specular_factor=.08
        o.visible_glossy=False
# Large soft travelling camera fill keeps the eyes readable in the roofed sets.
ld=bpy.data.lights.new('Portrait bounce','AREA')
ld.shape='DISK'
ld.size=5
animate(ld,'energy',[(0,145.),(4688,145.),(4689,39.),(5204,39.)])
ld.color=(1,.867,.75)
fill=obj('Lighting','Portrait bounce',ld,s.camera)
fill.visible_glossy=False
fill.location=(-1.6,1.5,.38)
fill.rotation_euler=(.19,-.22,0)
exec(compile((ROOT/'effects.py').read_text(encoding='utf-8-sig'),'effects.py','exec'))
# Clip-sized strips on prop controllers keep their pivot channels together.
for key in ('Capsule_LidPivot','Capsule_LatchPivot','Pack_LooseStrap','Pack','Core','Steel canteen','Case tipping hinge','Frayed strap pivot','Copper tip','Phone','Blade','Cold breakfast'):
    target=bpy.data.objects[key]
    ad=target.animation_data
    if not ad or not ad.action:continue
    act=ad.action
    ad.action=None
    track=ad.nla_tracks.new()
    track.name='Performance | '+key
    strip=track.strips.new(act.name,int(act.frame_range[0]),act)
    strip.extrapolation='HOLD'
    strip.blend_type='REPLACE'
    strip.blend_in=strip.blend_out=0
for ob in objects:
    if ob.type=='EMPTY' and ob.parent==stage and ob.users_collection[0].name.startswith(('COL_Cast','COL_Prop')):
        ob['Control']='Floor root' if ob.users_collection[0].name.startswith('COL_Cast') else 'Prop placement'
notes=bpy.data.texts.new('START HERE | The Real World')
notes.write("""CARRY MY BAGS  /  EPISODE 01    •    THE E-RANK SYSTEM
30 fps  /  0–5204  /  44 cuts  /  15 scenes
Space plays the edit. Use the timeline markers to jump between scenes.
Use F12 for expressions, emission, translucent surfaces and the impact grade.
Show overlays for the shoulder, hip, head, socket and hinge controls.
Character actions are on their local pivots. The major prop performances are
in the NLA editor. The top-level stage converts Y-up rig space to Z-up.
Display type is editable text. The packed soundtrack contains music and
foley only. The companion SRT uses the expanded script as a reading guide.
Review frames
629–631  Gold vein       1566  Catch           2743  Canteen
3280     Scrap lane      3420  Plum mark       3820  Canopy
4210     Mount Hua       4550  11:47           4710  Eyes open
4872     HUD break       5150  Final hold
""")
s.frame_set(4750)
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.region_3d.view_perspective='CAMERA'
            space.region_3d.view_camera_zoom=7
            space.overlay.show_overlays=False
            space.shading.color_type='MATERIAL'
            space.shading.show_cavity=True
            space.shading.cavity_type='WORLD'
            space.shading.light='STUDIO'
            space.clip_end=300
bpy.ops.file.pack_all()
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'The Real World.blend'),compress=True)
print('Saved cut',flush=True)
