"""Build native Blender 5.3 Cycles Mount Hua.blend from Option B x A capture_r15.mjs cut.json."""
import bpy, math, json, random, sys
from pathlib import Path
from mathutils import Vector, Quaternion
import numpy as np

TOOLS = Path(__file__).resolve().parent
EP = int(sys.argv[sys.argv.index('--') + 1]) if '--' in sys.argv else 2
ROOT = TOOLS if EP == 2 else (TOOLS / '../../carry-my-bags-ep3-red-gate/blender').resolve()
TITLE = 'Mount Hua' if EP == 2 else 'Red Gate'
REPO = ROOT.parents[2]

# Search asset roots in strict priority order: Ep 2 -> Global Library -> Ep 1 R15 -> Legacy Ep 1
ASSET_ROOTS = [
    ROOT.parent / 'assets',
    REPO / 'assets',
    REPO / 'projects' / 'carry-my-bags-ep1-real-world' / 'assets',
    REPO / 'projects' / 'carry-my-bags-ep1' / 'assets',
]

def find_asset(rel_path):
    for r in ASSET_ROOTS:
        p = r / rel_path
        if p.exists():
            return p
    raise FileNotFoundError(f"Asset not found in any root: {rel_path}")

CUT = json.loads((ROOT / 'cache' / 'cut.json').read_text(encoding='utf-8'))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0

s = bpy.context.scene
s.name = TITLE
s.frame_start = 0
s.frame_end = CUT['frames'] - 1

r = s.render
r.fps = int(CUT.get('fps', 60))
r.resolution_x = 1080
r.resolution_y = 1920
r.resolution_percentage = 100
r.engine = 'CYCLES'
s.cycles.device = 'CPU'
s.cycles.samples = 14
s.cycles.max_bounces = 2
s.cycles.diffuse_bounces = 1
s.cycles.glossy_bounces = 1
s.cycles.transmission_bounces = 2
s.cycles.transparent_max_bounces = 4
s.cycles.volume_bounces = 0
s.cycles.use_denoising = True
s.cycles.sample_clamp_indirect = 4.0
s.cycles.use_adaptive_sampling = True
s.cycles.adaptive_threshold = 0.03
r.use_persistent_data = True
r.image_settings.file_format = 'PNG'
r.filepath = '//frames/CMB_'

s.view_settings.view_transform = 'AgX'
s.view_settings.look = 'AgX - Medium High Contrast'
s.view_settings.exposure = 0.42
s.sync_mode = 'AUDIO_SYNC'
r.use_sequencer = False

review_flac = ROOT / 'Review.flac'
if review_flac.exists():
    s.sequence_editor_create().strips.new_sound('Carry My Bags Ep2 | master audio', str(review_flac), 1, 0)

for i, (f, label) in enumerate(CUT['shots']):
    s.timeline_markers.new(f'{i + 1:02}  {label}', frame=f)

cols = {}
def coll(name):
    if name not in cols:
        col = bpy.data.collections.new('COL_' + name)
        upper = coll(name.split()[0]) if ' ' in name else s.collection
        upper.children.link(col)
        cols[name] = col
    return cols[name]

def obj(group, name, data=None, parent=None):
    o = bpy.data.objects.new(name, data)
    coll(group).objects.link(o)
    o.parent = parent
    if data is None:
        o.empty_display_size = 0.16
        o.empty_display_type = 'PLAIN_AXES'
    return o

stage = obj('Stage', 'Stage | source Y up')
stage.rotation_euler.x = math.pi / 2

cuts = set(f for f, _ in CUT['shots'])

def animate(owner, path, keys, step=False):
    v = keys[0][1]
    setattr(owner, path, v)
    if len(keys) < 2:
        return
    multi = isinstance(v, (list, tuple))
    idb = owner.id_data
    full = owner.path_from_id(path) if owner != idb else path
    for i in range(len(v) if multi else 1):
        values = [(f, float(x[i] if multi else x)) for f, x in keys]
        if all(x == values[0][1] for _, x in values):
            continue
        keep = [values[0]]
        for j in range(1, len(values) - 1):
            if values[j - 1][1] == values[j][1] == values[j + 1][1]:
                continue
            keep.append(values[j])
        keep.append(values[-1])
        idb.keyframe_insert(data_path=full, index=i if multi else -1, frame=keep[0][0])
        a = idb.animation_data.action
        a.name = 'AN_' + idb.name[:57]
        fc = a.fcurve_ensure_for_datablock(idb, full, index=i)
        pts = fc.keyframe_points
        pts.add(len(keep) - 1)
        pts.foreach_set('co', np.asarray(keep, dtype='f').ravel())
        for pt in pts:
            pt.interpolation = 'CONSTANT'
        if not step:
            for j, pt in enumerate(pts):
                if j + 1 < len(keep) and keep[j + 1][0] in cuts:
                    continue
                pt.interpolation = 'BEZIER'
                pt.handle_left_type = pt.handle_right_type = 'AUTO_CLAMPED'
        fc.update()

def node(tree, typ, x, y):
    n = tree.nodes.new(typ)
    n.location = (x, y)
    return n

def setup(name):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = node(nt, 'ShaderNodeOutputMaterial', 660, 0)
    b = node(nt, 'ShaderNodeBsdfPrincipled', 300, 0)
    nt.links.new(b.outputs[0], out.inputs[0])
    return mat, nt, b.inputs

def image(nt, rel_path, x, y, data=False):
    n = node(nt, 'ShaderNodeTexImage', x, y)
    n.image = bpy.data.images.load(str(find_asset(rel_path)), check_existing=True)
    if data:
        n.image.colorspace_settings.name = 'Non-Color'
    return n

def faces(nt, b, d, skin_rgb):
    src = None
    glow_power = None
    unique_exprs = list(dict.fromkeys(k for _, k in d['look'])) or ['hero_stoic']
    for j, expr in enumerate(unique_exprs):
        tex = image(nt, f'textures/faces/{expr}.png', -1500, -j * 320)
        tex.extension = 'CLIP'
        skin = node(nt, 'ShaderNodeMixRGB', -1170, -j * 320)
        skin.inputs[1].default_value = (*skin_rgb, 1.0)
        nt.links.new(tex.outputs[1], skin.inputs[0])
        nt.links.new(tex.outputs[0], skin.inputs[2])
        # Boost glowing golden eyes emission cleanly in Cycles AgX so Fog Glow halos pop!
        if expr in ('gary_eyes_gold', 'gary_gold_grit', 'gary_gold_smirk', 'gary_gold_battle_shout', 'gary_gold_blink', 'hero_glow_eyes'):
            sep = node(nt, 'ShaderNodeSeparateColor', -1170, -j * 320 - 260)
            nt.links.new(tex.outputs[0], sep.inputs[0])
            # Golden iris pixels have high Red (>0.82) & Green (>0.55) & low Blue (<0.42)
            sub_rb = node(nt, 'ShaderNodeMath', -960, -j * 320 - 280)
            sub_rb.operation = 'SUBTRACT'
            nt.links.new(sep.outputs[0], sub_rb.inputs[0])
            nt.links.new(sep.outputs[2], sub_rb.inputs[1])
            gt = node(nt, 'ShaderNodeMath', -760, -j * 320 - 280)
            gt.operation = 'GREATER_THAN'
            nt.links.new(sub_rb.outputs[0], gt.inputs[0])
            gt.inputs[1].default_value = 0.32
            mul_a = node(nt, 'ShaderNodeMath', -560, -j * 320 - 280)
            mul_a.operation = 'MULTIPLY'
            nt.links.new(gt.outputs[0], mul_a.inputs[0])
            nt.links.new(tex.outputs[1], mul_a.inputs[1])
            p_add = node(nt, 'ShaderNodeMath', -220, -j * 320 - 260)
            p_add.operation = 'MULTIPLY_ADD'
            nt.links.new(mul_a.outputs[0], p_add.inputs[0])
            animate(p_add.inputs[1], 'default_value', [(f, 2.8 if key == expr else 0.0) for f, key in d['look']], True)
            p_add.inputs[2].default_value = 0.09
            if glow_power is None:
                glow_power = p_add.outputs[0]
            else:
                mx = node(nt, 'ShaderNodeMath', 40, -j * 220 - 240)
                mx.operation = 'MAXIMUM'
                nt.links.new(glow_power, mx.inputs[0])
                nt.links.new(p_add.outputs[0], mx.inputs[1])
                glow_power = mx.outputs[0]

        if src is None:
            src = skin.outputs[0]
        else:
            sw = node(nt, 'ShaderNodeMixRGB', -880 + j * 110, -j * 200)
            nt.links.new(src, sw.inputs[1])
            nt.links.new(skin.outputs[0], sw.inputs[2])
            animate(sw.inputs[0], 'default_value', [(f, float(key == expr)) for f, key in d['look']], True)
            src = sw.outputs[0]

    nt.links.new(src, b['Base Color'])
    nt.links.new(src, b['Emission Color'])
    b['Emission Strength'].default_value = 0.09
    if glow_power is not None:
        nt.links.new(glow_power, b['Emission Strength'])
    b['Roughness'].default_value = 0.54

def energy(nt, b, m):
    k = m['kind']
    uv = node(nt, 'ShaderNodeTexCoord', -1350, 100)
    tex = node(nt, 'ShaderNodeTexNoise', -855, 170)
    tex.noise_dimensions = '4D'
    tex.inputs['Scale'].default_value = 3.4 if k != 'water' else 11.0
    tex.inputs['Detail'].default_value = 4.0
    tex.inputs['Distortion'].default_value = 1.4
    total_f = CUT['frames']
    dur_sec = total_f / float(CUT.get('fps', 60))
    animate(tex.inputs['W'], 'default_value', [(0, 0.0), (total_f // 2, dur_sec * 0.5), (total_f, dur_sec)])
    link = nt.links.new
    link(uv.outputs['UV'], tex.inputs['Vector'])
    ramp = node(nt, 'ShaderNodeValToRGB', -265, 130)
    a, z = ramp.color_ramp.elements
    link(tex.outputs[0], ramp.inputs[0])
    col = m['col']
    a.position = 0.25
    a.color = (0.004, 0.006, 0.015, 1.0)
    z.position = 0.72
    z.color = (*col, 1.0)
    power = 1.8
    if k == 'gate':
        wave = node(nt, 'ShaderNodeTexWave', -585, -180)
        wave.wave_type = 'RINGS'
        wave.rings_direction = 'Z'
        wave.inputs['Scale'].default_value = 3.2
        wave.inputs['Distortion'].default_value = 6.5
        wave.inputs['Detail'].default_value = 5.0
        animate(wave.inputs['Phase Offset'], 'default_value', [(0, 0.0), (total_f // 2, dur_sec * 3.74), (total_f, dur_sec * 7.48)])
        sub = node(nt, 'ShaderNodeVectorMath', -1080, -180)
        sub.operation = 'SUBTRACT'
        sub.inputs[1].default_value = (0.5, 0.5, 0.0)
        link(uv.outputs['UV'], sub.inputs[0])
        link(sub.outputs[0], wave.inputs[0])
        mul = node(nt, 'ShaderNodeMath', -390, -100)
        mul.operation = 'MULTIPLY'
        link(wave.outputs[0], mul.inputs[0])
        link(tex.outputs[0], mul.inputs[1])
        link(mul.outputs[0], ramp.inputs[0])
        a.position = 0.06
        z.position = 0.65
        power = 3.2
    elif k == 'flame':
        a.color = (0.85, 0.06, 0.005, 1.0)
        ramp.color_ramp.elements.new(0.50).color = (1.0, 0.34, 0.02, 1.0)
        z.color = (1.0, 0.88, 0.28, 1.0)
        power = 4.5
        sep = node(nt, 'ShaderNodeSeparateXYZ', -900, -350)
        link(uv.outputs['UV'], sep.inputs[0])
        fade = node(nt, 'ShaderNodeMath', -340, -345)
        fade.operation = 'SUBTRACT'
        link(tex.outputs[0], fade.inputs[0])
        sc = node(nt, 'ShaderNodeMath', -610, -390)
        sc.operation = 'MULTIPLY'
        sc.inputs[1].default_value = 0.68
        link(sep.outputs[1], sc.inputs[0])
        link(sc.outputs[0], fade.inputs[1])
        alp = node(nt, 'ShaderNodeMath', -88, -265)
        alp.operation = 'MULTIPLY'
        alp.use_clamp = True
        alp.inputs[1].default_value = 5.5
        link(fade.outputs[0], alp.inputs[0])
        link(alp.outputs[0], b['Alpha'])
    elif k == 'water':
        bump = node(nt, 'ShaderNodeBump', -110, -200)
        bump.inputs['Strength'].default_value = 0.22
        bump.inputs['Distance'].default_value = 0.04
        link(tex.outputs[0], bump.inputs['Height'])
        link(bump.outputs[0], b['Normal'])
        b['Roughness'].default_value = 0.10
        b['Metallic'].default_value = 0.72
        b['Emission Color'].default_value = (0.02, 0.09, 0.16, 1.0)
        b['Emission Strength'].default_value = 0.14
    if k != 'water':
        link(ramp.outputs[0], b['Emission Color'])
        b['Emission Strength'].default_value = power
    link(ramp.outputs[0], b['Base Color'])

materials = {}
def material(d):
    key = str(d['mat'])
    if key in materials:
        return materials[key]
    m = CUT['materials'][key]
    k = m['kind']
    mat, nt, b = setup('MAT_' + (Path(m['map']).stem or m['name']))
    materials[key] = mat
    col = m['col']
    mat.diffuse_color = (*col, 1.0)
    b['Base Color'].default_value = (*col, 1.0)
    b['Roughness'].default_value = m['rough']
    b['Metallic'].default_value = m['metal']
    link = nt.links.new

    if k == 'face':
        skin_rgb = m.get('skin', [0.88, 0.64, 0.48])
        mat.diffuse_color = (*skin_rgb, 1.0)
        faces(nt, b, d, skin_rgb)
        return mat

    rows = m['keys']
    if k == 'mirror':
        b['Metallic'].default_value = 1.0
        b['Roughness'].default_value = 0.025
        b['Base Color'].default_value = (0.98, 0.87, 0.78, 1.0)
    elif k in ('flame', 'water', 'gate'):
        energy(nt, b, m)
    elif m['map']:
        tex = image(nt, m['map'], -600, 350)
        link(tex.outputs[0], b['Base Color'])
        # Crisp RGBA alpha cutout for AI icons, sculpted plum blossom foliage & hanging scrolls!
        if m.get('transparent') or m.get('alphaMask') or k in ('panel', 'foliage') or any(t in m['map'] for t in ('/icons/', '/vfx/', '/decals/')):
            if k != 'lantern':
                link(tex.outputs[1], b['Alpha'])
        if k in ('panel', 'lantern'):
            link(tex.outputs[0], b['Emission Color'])
            if rows:
                animate(b['Emission Strength'], 'default_value', [(r[0], max(0.35, r[2])) for r in rows])
            else:
                b['Emission Strength'].default_value = 1.65
        elif max(m['emit']) > 0 and rows:
            link(tex.outputs[0], b['Emission Color'])
            animate(b['Emission Strength'], 'default_value', [(r[0], r[2]) for r in rows])
    elif k == 'flat':
        if rows:
            animate(b['Base Color'], 'default_value', [(r[0], r[4:7] + [1.0]) for r in rows])
            animate(b['Emission Color'], 'default_value', [(r[0], r[7:10] + [1.0]) for r in rows])
            animate(b['Emission Strength'], 'default_value', [(r[0], max(0.8, r[2])) for r in rows])
            animate(b['Alpha'], 'default_value', [(r[0], r[1]) for r in rows])
        else:
            b['Emission Color'].default_value = (*col, 1.0)
            b['Emission Strength'].default_value = 2.0
    else:
        if rows:
            animate(b['Base Color'], 'default_value', [(r[0], r[4:7] + [1.0]) for r in rows])
            if max(m['emit']) > 0 or any(r[2] > 0.01 for r in rows):
                animate(b['Emission Color'], 'default_value', [(r[0], r[7:10] + [1.0]) for r in rows])
                animate(b['Emission Strength'], 'default_value', [(r[0], r[2] * 1.4) for r in rows])
            if m.get('transparent') or any(r[1] < 0.99 for r in rows):
                animate(b['Alpha'], 'default_value', [(r[0], r[1]) for r in rows])
    return mat

def mesh(d):
    g = CUT['geometry'][str(d['geo'])]
    me = bpy.data.meshes.new(d['name'])
    v = np.asarray(g['v'], dtype='f').reshape((-1, 3))
    indices = np.array(g['i'] or range(len(v))).reshape((-1, 3))
    me.from_pydata(v.tolist(), [], indices.tolist())
    me.update()
    if g['uv']:
        uv = np.asarray(g['uv'], dtype='f').reshape((-1, 2))
        m = CUT['materials'][str(d['mat'])]
        if m['flip']:
            uv[:, 1] = 1.0 - uv[:, 1]
        uv *= m['repeat']
        me.uv_layers.new().data.foreach_set('uv', uv[indices.ravel()].ravel())
    if g['n']:
        me.polygons.foreach_set('use_smooth', np.ones(len(me.polygons), dtype=bool))
        me.normals_split_custom_set_from_vertices(np.asarray(g['n']).reshape((-1, 3)).tolist())
    me.materials.append(material(d))
    return me

def transform(o, d):
    rows = d['tr']
    if not rows:
        return
    o.rotation_mode = 'QUATERNION'
    animate(o, 'location', [(r[0], r[1:4]) for r in rows])
    rot = []
    for row in rows:
        q = Quaternion([row[7], *row[4:7]])
        if rot and row[0] not in cuts and q.dot(Quaternion(rot[-1][1])) < 0:
            q.negate()
        rot.append((row[0], tuple(q)))
    animate(o, 'rotation_quaternion', rot)
    animate(o, 'scale', [(r[0], r[8:11]) for r in rows])

def visibility(o, d):
    if not d['on']:
        return
    for prop in ('hide_viewport', 'hide_render'):
        animate(o, prop, [(f, not on) for f, on in d['on']], True)

font = bpy.data.fonts.load(str(REPO / 'assets' / 'fonts' / 'LilitaOne-Regular.ttf'))
def lettering(info):
    label = info['label']
    data = bpy.data.curves.new('Lettering ' + label, 'FONT')
    data.body = label
    data.font = font
    data.align_x = 'CENTER'
    data.align_y = 'CENTER'
    data.size = min(info['height'] * 1.28, info['width'] / max(0.55, 0.56 * len(label)))
    data.extrude = 0.018 if label == 'E' else 0.005
    data.bevel_depth = 0.005 if label == 'E' else 0.0015
    m, nt, b = setup('MAT_Type ' + label)
    m.diffuse_color = (*info['color'], 1.0)
    b['Base Color'].default_value = m.diffuse_color
    b['Emission Color'].default_value = m.diffuse_color
    b['Emission Strength'].default_value = max(0.08, info['power'])
    data.materials.append(m)
    return data

objects = []
for idx, d in enumerate(CUT['objects']):
    group = d['group']
    parent = stage if d['parent'] == -1 else objects[d['parent']]
    if group == 'Camera':
        data = bpy.data.cameras.new('Portrait | variable lens')
        data.sensor_fit = 'VERTICAL'
        data.sensor_height = 36
        data.clip_start = 0.055
        data.clip_end = 240
        animate(data, 'lens', [(r[0], 18.0 / math.tan(math.radians(r[3]) / 2.0)) for r in CUT['grade']])
    elif 'line' in d:
        data = lettering(d['line'])
    elif 'geo' in d:
        data = mesh(d)
    else:
        data = None
    o = obj(group, d['name'], data, parent)
    objects.append(o)
    transform(o, d)
    visibility(o, d)
    if group == 'Camera':
        s.camera = o
    if 'line' in d:
        o.visible_shadow = False
    if 'geo' in d and CUT['materials'][str(d['mat'])]['kind'] in ('flame', 'flat', 'panel', 'gate'):
        o.visible_shadow = False

print('Built', len(objects), 'nodes', flush=True)

# World & 3-point + accent Cycles lighting rig
lights = CUT['lights']
world = s.world = bpy.data.worlds.new('Horizon | Mount Hua')
world.use_nodes = True
nt = world.node_tree
bg = nt.nodes.get('Background')
ambient = node(nt, 'ShaderNodeBackground', -250, 380)
lp = node(nt, 'ShaderNodeLightPath', -500, 0)
mix = node(nt, 'ShaderNodeMixShader', 300, 390)
nt.links.new(lp.outputs[0], mix.inputs[0])
nt.links.new(ambient.outputs[0], mix.inputs[1])
nt.links.new(bg.outputs[0], mix.inputs[2])
nt.links.new(mix.outputs[0], nt.nodes.get('World Output').inputs[0])
animate(bg.inputs[0], 'default_value', [(r[0], r[1:4] + [1.0]) for r in lights])
animate(ambient.inputs[0], 'default_value', [(r[0], r[4:7] + [1.0]) for r in lights])
animate(ambient.inputs[1], 'default_value', [(r[0], r[7] * 0.56) for r in lights])

for i, name in enumerate(['Key', 'Edge', 'Amber', 'Cyan', 'Accent']):
    a = 8 + i * 7
    ldata = bpy.data.lights.new(name, 'SUN' if i < 2 else 'POINT')
    lo = obj('Lighting', name, ldata, stage)
    animate(ldata, 'color', [(r[0], r[a:a + 3]) for r in lights])
    animate(ldata, 'energy', [(r[0], r[a + 3] * [1.15, 1.45, 22, 22, 26][i]) for r in lights])
    animate(lo, 'location', [(r[0], r[a + 4:a + 7]) for r in lights])
    if i < 2:
        ldata.angle = 0.18 if not i else 0.12
        lo.rotation_mode = 'QUATERNION'
        animate(lo, 'rotation_quaternion', [(r[0], tuple(Vector(r[a + 4:a + 7]).to_track_quat('Z', 'Y'))) for r in lights])
    else:
        ldata.shadow_soft_size = 0.52
        ldata.specular_factor = 0.10
        lo.visible_glossy = False

# Soft portrait camera bounce fill so eyes remain expressive in every shadow/night shot
ld = bpy.data.lights.new('Portrait bounce', 'AREA')
ld.shape = 'DISK'
ld.size = 5.0
ld.energy = 78.0
ld.color = (1.0, 0.89, 0.78)
fill = obj('Lighting', 'Portrait bounce', ld, s.camera)
fill.visible_glossy = False
fill.location = (-1.4, 1.4, 0.35)
fill.rotation_euler = (0.18, -0.20, 0.0)

# Attach Fog Glow + 2-Frame B&W Impact Compositor + Looping Atmospheric Motes
exec(compile((TOOLS / 'effects.py').read_text(encoding='utf-8-sig'), 'effects.py', 'exec'))

for sheet in ('Fight keys.csv', 'Fight samples.csv'):
    p = ROOT / sheet
    if p.exists():
        bpy.data.texts.new(sheet).write(p.read_text(encoding='utf-8'))

bpy.ops.file.pack_all()
out_blend = ROOT / (TITLE + '.blend')
bpy.ops.wm.save_as_mainfile(filepath=str(out_blend), compress=True)
print(f'Saved Option B x A native Blender 5.3 scene -> {out_blend} ({out_blend.stat().st_size / 1e6:.2f} MB)', flush=True)
