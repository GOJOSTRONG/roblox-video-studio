# Executed in the build namespace. Each effect is editable in the saved blend.
def grade():
    nt=bpy.data.node_groups.new('CMB | lens and impacts','CompositorNodeTree')
    s.compositing_node_group=nt
    nt.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
    output=node(nt,'NodeGroupOutput',790,150)
    base=node(nt,'CompositorNodeRLayers',-900,180)
    glare=node(nt,'CompositorNodeGlare',-640,180)
    glare.inputs['Type'].default_value='Fog Glow'
    glare.inputs['Strength'].default_value=.125
    glare.inputs['Threshold'].default_value=1.65
    glare.inputs['Size'].default_value=.38
    link=nt.links.new
    link(base.outputs[0],glare.inputs[0])
    mono=node(nt,'CompositorNodeRGBToBW',-375,-50)
    link(base.outputs[0],mono.inputs[0])
    invert=node(nt,'CompositorNodeInvert',-145,-125)
    contrast=node(nt,'ShaderNodeValToRGB',-375,-340)
    contrast.color_ramp.elements[0].position=.045
    contrast.color_ramp.elements[1].position=.34
    link(mono.outputs[0],contrast.inputs[0])
    link(contrast.outputs[0],invert.inputs['Color'])
    animate(invert.inputs['Factor'],'default_value',[(r[0],int(r[2]==2)) for r in CUT['grade']],True)
    last=glare.outputs[0]
    for i in range(2):
        switch=node(nt,'ShaderNodeMix',70+240*i,185)
        switch.data_type='RGBA'
        link(last,switch.inputs[6])
        if i==0:
            link(invert.outputs[0],switch.inputs[7])
            animate(switch.inputs[0],'default_value',[(r[0],int(r[2]>0)) for r in CUT['grade']],True)
        else:
            switch.inputs[7].default_value=(0,0,0,1)
            animate(switch.inputs[0],'default_value',[(r[0],r[1]) for r in CUT['grade']])
        last=switch.outputs[2]
    link(last,output.inputs[0])
grade()


def motes():
    """Tiled depth layers. The two ends of each loop differ by one tile."""
    rng=random.Random(778)
    for parent,d in zip(objects,CUT['objects']):
        if 'particles' not in d:continue
        info=d['particles']
        name=d['name']
        rain='Rain' in name or 'Drips' in name
        spark=any(x in name for x in ('Sparks','Ash','Shards','Embers'))
        leaf='Leaves' in name or 'Petal' in name
        mat,nt,b=setup('MAT_'+name)
        b['Base Color'].default_value=(*info['color'],1)
        b['Emission Color'].default_value=(*info['color'],1)
        b['Emission Strength'].default_value=2.35 if spark else .48
        b['Alpha'].default_value=.8 if spark or leaf else .38
        mat.diffuse_color=(*info['color'],1)
        w,h,z=[info['area'][a] for a in 'xyz']
        fps_scale=max(1,round(s.render.fps/30))
        for layer in range(3):
            verts=[];tri=[]
            period=((17 if rain else 81 if spark else 207 if leaf else 408)+layer*(3 if rain else 21))*fps_scale
            sign=-1 if rain or leaf else 1
            for _ in range(min(110,info['count']//3)):
                a=rng.uniform(-w*.5,w*.5)
                y=rng.uniform(0,h)
                depth=rng.uniform(-z*.49,z*.32)
                size=info['size']*rng.uniform(.045,.125)
                length=.145 if rain else size*(2.85 if leaf else 1.6)
                skew=length*(.12 if rain else rng.uniform(-.63,.63))
                for sy in [-1,0,1]:
                    offset=len(verts)
                    for x1,y1,z1 in ((a-skew,y-length,depth),(a-size,y,depth-size),(a+skew,y+length,depth),(a+size,y,depth+size)):
                        verts.append((x1,y1+sy*h,z1))
                    tri.append((offset,offset+1,offset+2,offset+3))
            me=bpy.data.meshes.new(name)
            me.from_pydata(verts,[],tri)
            o=obj(d['group'],name+' | layer',me,parent)
            me.materials.append(mat)
            o.visible_shadow=False
            visibility(o,d)
            times=sorted({f for start in range(0,CUT["frames"],period) for f in (start,start+period//4,start+period//2,start+period*3//4,start+period-1)})
            keys=[]
            for f in times:
                p=(f%period)/period
                drift=(.02 if rain else .33)*math.sin(p*2*math.pi)
                keys.append((f,(drift,p*h*sign,0.)))
            animate(o,'location',keys)
            slot=o.animation_data.action
            fc=slot.fcurve_ensure_for_datablock(o,'location',index=1)
            for pt in fc.keyframe_points:
                pt.interpolation='CONSTANT' if round(pt.co.x)%period==period-1 else 'LINEAR'
            fc.update()
motes()
