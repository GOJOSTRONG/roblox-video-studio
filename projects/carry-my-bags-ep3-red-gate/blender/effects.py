# Executed in build_ep3.py namespace.
# v2 Upgrades:
#   - Dual-Glare Compositor Stack (Rich Fog Glow 0.36 + crisp anime impact Streaks 0.12)
#   - High-contrast 2-3f B&W manga impact flashes
#   - Visible FALLING swirling Mount Hua Plum Petals (6x larger, sign = -1!) & glowing magma embers
def grade():
    nt = bpy.data.node_groups.new('RG | lens and impacts', 'CompositorNodeTree')
    s.compositing_node_group = nt
    nt.interface.new_socket(name='Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    output = node(nt, 'NodeGroupOutput', 960, 150)
    base = node(nt, 'CompositorNodeRLayers', -960, 180)

    # Pass 1: Cinematic Fog Glow for Qi palm, Cyan Flash, Plum-Blossom slashes & sunrise rays
    glare = node(nt, 'CompositorNodeGlare', -680, 220)
    glare.inputs['Type'].default_value = 'Fog Glow'
    glare.inputs['Strength'].default_value = 0.36
    glare.inputs['Threshold'].default_value = 1.15
    glare.inputs['Size'].default_value = 0.70

    # Pass 2: Subtle anime star-streak glint on blinding blade clashes & Qi core flares
    streaks = node(nt, 'CompositorNodeGlare', -420, 220)
    streaks.inputs['Type'].default_value = 'Streaks'
    streaks.inputs['Strength'].default_value = 0.12
    streaks.inputs['Threshold'].default_value = 3.5
    streaks.inputs['Size'].default_value = 0.55

    link = nt.links.new
    link(base.outputs[0], glare.inputs[0])
    link(glare.outputs[0], streaks.inputs[0])

    mono = node(nt, 'CompositorNodeRGBToBW', -375, -80)
    link(base.outputs[0], mono.inputs[0])
    invert = node(nt, 'CompositorNodeInvert', -145, -145)
    contrast = node(nt, 'ShaderNodeValToRGB', -375, -340)
    contrast.color_ramp.elements[0].position = 0.045
    contrast.color_ramp.elements[1].position = 0.34
    link(mono.outputs[0], contrast.inputs[0])
    link(contrast.outputs[0], invert.inputs['Color'])
    animate(invert.inputs['Factor'], 'default_value', [(r[0], int(r[2] == 2)) for r in CUT['grade']], True)

    last = streaks.outputs[0]
    for i in range(2):
        switch = node(nt, 'ShaderNodeMix', 140 + 260 * i, 185)
        switch.data_type = 'RGBA'
        link(last, switch.inputs[6])
        if i == 0:
            link(invert.outputs[0], switch.inputs[7])
            animate(switch.inputs[0], 'default_value', [(r[0], int(r[2] > 0)) for r in CUT['grade']], True)
        else:
            switch.inputs[7].default_value = (0, 0, 0, 1)
            animate(switch.inputs[0], 'default_value', [(r[0], r[1]) for r in CUT['grade']])
        last = switch.outputs[2]
    link(last, output.inputs[0])

grade()


def motes():
    """60fps ambient particles: rising magma embers & VISIBLE FALLING swirling Mount Hua petals!"""
    rng = random.Random(909)
    fps_scale = max(1, round(s.render.fps / 30))
    for parent, d in zip(objects, CUT['objects']):
        if 'particles' not in d:
            continue
        info = d['particles']
        name = d['name']
        is_petal = 'Petal' in name
        is_spark = any(x in name for x in ('Sparks', 'Ember', 'Ash', 'Magma'))
        mat, nt, b = setup('MAT_' + name)
        b['Base Color'].default_value = (*info['color'], 1.0)
        b['Emission Color'].default_value = (*info['color'], 1.0)
        b['Emission Strength'].default_value = 3.2 if is_spark else (1.85 if is_petal else 0.75)
        b['Alpha'].default_value = 0.88 if (is_spark or is_petal) else 0.42
        mat.diffuse_color = (*info['color'], 1.0)
        w, h, z = [info['area'][a] for a in 'xyz']
        for layer in range(3):
            verts, tri = [], []
            period = ((140 if is_petal else 84 if is_spark else 320) + layer * 24) * fps_scale
            # Petals FALL gently (`sign = -1`) instead of rising upward!
            sign = -1 if is_petal else 1
            for _ in range(min(110, info['count'] // 3)):
                a = rng.uniform(-w * 0.5, w * 0.5)
                y = rng.uniform(0, h)
                depth = rng.uniform(-z * 0.49, z * 0.35)
                # 6x larger readable 14-22cm curved plum blossom petals (zero invisible 1cm dots!)
                size = rng.uniform(0.11, 0.19) if is_petal else info['size'] * rng.uniform(0.06, 0.14)
                length = size * (1.35 if is_petal else 1.85)
                skew = length * rng.uniform(-0.55, 0.55)
                for sy in (-1, 0, 1):
                    off = len(verts)
                    for x1, y1, z1 in (
                        (a - skew, y - length, depth),
                        (a - size, y, depth - size * 0.7),
                        (a + skew, y + length, depth),
                        (a + size, y, depth + size * 0.7),
                    ):
                        verts.append((x1, y1 + sy * h, z1))
                    tri.append((off, off + 1, off + 2, off + 3))
            me = bpy.data.meshes.new(name)
            me.from_pydata(verts, [], tri)
            o = obj(d['group'], name + ' | layer', me, parent)
            me.materials.append(mat)
            o.visible_shadow = False
            o.visible_diffuse = False
            o.visible_glossy = False
            visibility(o, d)
            times = sorted({
                f for start in range(0, CUT['frames'], period)
                for f in (start, start + period // 4, start + period // 2, start + period * 3 // 4, start + period - 1)
            })
            keys = []
            for f in times:
                p = (f % period) / period
                drift = (0.85 if is_petal else 0.32) * math.sin(p * 2 * math.pi + layer * 1.1)
                keys.append((f, (drift, p * h * sign, 0.0)))
            animate(o, 'location', keys)
            slot = o.animation_data.action
            fc = slot.fcurve_ensure_for_datablock(o, 'location', index=1)
            for pt in fc.keyframe_points:
                pt.interpolation = 'CONSTANT' if round(pt.co.x) % period == period - 1 else 'LINEAR'
            fc.update()

motes()
