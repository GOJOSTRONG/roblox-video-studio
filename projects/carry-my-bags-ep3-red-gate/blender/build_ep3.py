"""
Build Native Blender 5.3 Cycles `Red Gate.blend` (Real Choreography + 60 FPS + Full PBR + Dual-Layer Faces)
=============================================================================================================
Compiles `cache/cut.json` produced by `capture_ep3_real.mjs`:
  - Original 130-node 1 MB sculpted `goblin_king.glb` & clean-hair original human cast!
  - CahBoo Dual-Layer Split Face Shader (`eyes` + `mouth` + `fx` inside ONE Head shader — zero Z-fighting!)
    with selective golden iris emission & speaker-only word-synced lip-sync!
  - Real Full-PBR (`map * aoMap`, `roughnessMap`, `normalMap`) wired onto all `sets.js` environments!
  - All special anime VFX shaders (`gate`, `flame`, `arc`, `panel`, `rays`, `flat`)!
  - Tight camera clip (`clip_start = 0.08`, `clip_end = 240.0`) & clean CONSTANT breaks on `camCuts`!
"""
import bpy, json, math, random, sys
from pathlib import Path
from mathutils import Vector, Quaternion
import numpy as np

TOOLS = Path(__file__).resolve().parent
ROOT = TOOLS
REPO = ROOT.parents[2]
TITLE = 'Red Gate'

ASSET_ROOTS = [
    ROOT.parent / 'assets',
    REPO / 'projects' / 'carry-my-bags-ep2' / 'assets',
    REPO / 'assets',
    REPO / 'projects' / 'carry-my-bags-ep1-real-world' / 'assets',
]


def find_asset(rel_path):
    for r in ASSET_ROOTS:
        p = r / rel_path
        if p.exists():
            return p
    raise FileNotFoundError(f"Asset not found in any root: {rel_path}")


def find_optional_asset(rel_path):
    if not rel_path:
        return None
    for r in ASSET_ROOTS:
        p = r / rel_path
        if p.exists():
            return p
    return None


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
s.cycles.samples = 12
s.cycles.max_bounces = 2
s.cycles.diffuse_bounces = 1
s.cycles.glossy_bounces = 1
s.cycles.transmission_bounces = 0
s.cycles.transparent_max_bounces = 4
s.cycles.volume_bounces = 0
s.cycles.use_denoising = True
s.cycles.sample_clamp_indirect = 3.5
s.cycles.use_adaptive_sampling = True
s.cycles.adaptive_threshold = 0.045
r.use_persistent_data = True
r.image_settings.file_format = 'PNG'
r.filepath = '//frames/RG_'

s.view_settings.view_transform = 'AgX'
s.view_settings.look = 'AgX - Medium High Contrast'
s.view_settings.exposure = 0.44
s.sync_mode = 'AUDIO_SYNC'
r.use_sequencer = False

review_flac = ROOT / 'Review.flac'
if review_flac.exists():
    s.sequence_editor_create().strips.new_sound('Carry My Bags Ep3 | master audio', str(review_flac), 1, 0)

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

shot_cuts = set(f for f, _ in CUT['shots'])
cam_cuts = set(CUT.get('camCuts', list(shot_cuts)))


def animate(owner, path, keys, step=False, cut_set=None):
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
                if cut_set and j + 1 < len(keep) and keep[j + 1][0] in cut_set:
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
    out = node(nt, 'ShaderNodeOutputMaterial', 680, 0)
    b = node(nt, 'ShaderNodeBsdfPrincipled', 300, 0)
    nt.links.new(b.outputs[0], out.inputs[0])
    return mat, nt, b.inputs


def image(nt, rel_path, x, y, data=False):
    n = node(nt, 'ShaderNodeTexImage', x, y)
    n.image = bpy.data.images.load(str(find_asset(rel_path)), check_existing=True)
    if data:
        n.image.colorspace_settings.name = 'Non-Color'
    return n


def _build_layer_switch(nt, keys, slot_idx, prefix_y, glow_eyes=False):
    """Switch among unique RGBA sprite filenames for ONE independent face layer (eyes / mouth / fx)."""
    uniq = list(dict.fromkeys(k[slot_idx] for _, k in keys)) or ['fx_none']
    out_col = None
    out_alp = None
    glow_out = None
    for j, name in enumerate(uniq):
        tex = image(nt, f'textures/faces/dual/{name}.png', -1900, prefix_y - j * 280)
        tex.extension = 'CLIP'
        if glow_eyes and ('gary_gold' in name or 'goblin' in name) and ('blink' not in name):
            sep = node(nt, 'ShaderNodeSeparateColor', -1560, prefix_y - j * 280 - 150)
            nt.links.new(tex.outputs[0], sep.inputs[0])
            sub_rb = node(nt, 'ShaderNodeMath', -1380, prefix_y - j * 280 - 160)
            sub_rb.operation = 'SUBTRACT'
            nt.links.new(sep.outputs[0], sub_rb.inputs[0])
            nt.links.new(sep.outputs[2], sub_rb.inputs[1])
            gt = node(nt, 'ShaderNodeMath', -1210, prefix_y - j * 280 - 160)
            gt.operation = 'GREATER_THAN'
            gt.inputs[1].default_value = 0.28
            nt.links.new(sub_rb.outputs[0], gt.inputs[0])
            mul_a = node(nt, 'ShaderNodeMath', -1040, prefix_y - j * 280 - 160)
            mul_a.operation = 'MULTIPLY'
            nt.links.new(gt.outputs[0], mul_a.inputs[0])
            nt.links.new(tex.outputs[1], mul_a.inputs[1])
            p_add = node(nt, 'ShaderNodeMath', -860, prefix_y - j * 280 - 160)
            p_add.operation = 'MULTIPLY_ADD'
            nt.links.new(mul_a.outputs[0], p_add.inputs[0])
            animate(p_add.inputs[1], 'default_value', [(f, 3.0 if k[slot_idx] == name else 0.0) for f, k in keys], True)
            p_add.inputs[2].default_value = 0.08
            if glow_out is None:
                glow_out = p_add.outputs[0]
            else:
                mx = node(nt, 'ShaderNodeMath', -680, prefix_y - j * 220 - 150)
                mx.operation = 'MAXIMUM'
                nt.links.new(glow_out, mx.inputs[0])
                nt.links.new(p_add.outputs[0], mx.inputs[1])
                glow_out = mx.outputs[0]

        if out_col is None:
            out_col = tex.outputs[0]
            out_alp = tex.outputs[1]
        else:
            mc = node(nt, 'ShaderNodeMixRGB', -1420 + j * 40, prefix_y - j * 140)
            w = [(f, float(k[slot_idx] == name)) for f, k in keys]
            animate(mc.inputs[0], 'default_value', w, True)
            nt.links.new(out_col, mc.inputs[1])
            nt.links.new(tex.outputs[0], mc.inputs[2])
            out_col = mc.outputs[0]

            mix_a = node(nt, 'ShaderNodeMix', -1180 + j * 40, prefix_y - j * 140 - 80)
            mix_a.data_type = 'FLOAT'
            animate(mix_a.inputs[0], 'default_value', w, True)
            nt.links.new(out_alp, mix_a.inputs[2])
            nt.links.new(tex.outputs[1], mix_a.inputs[3])
            out_alp = mix_a.outputs[0]
    return out_col, out_alp, glow_out


def faces_dual(nt, b, d, skin_rgb):
    """Composite skin -> eyes -> mouth -> fx cleanly in ONE shader (zero Z-fighting!)."""
    keys = d['look'] or [[0, ['eyes_gary_open', 'mouth_neutral', 'fx_none']]]
    eyes_c, eyes_a, glow_p = _build_layer_switch(nt, keys, 0, 900, glow_eyes=True)
    mth_c, mth_a, _ = _build_layer_switch(nt, keys, 1, -200, glow_eyes=False)
    fx_c, fx_a, _ = _build_layer_switch(nt, keys, 2, -1300, glow_eyes=False)

    m1 = node(nt, 'ShaderNodeMixRGB', -380, 260)
    m1.inputs[1].default_value = (*skin_rgb, 1.0)
    nt.links.new(eyes_a, m1.inputs[0])
    nt.links.new(eyes_c, m1.inputs[2])

    m2 = node(nt, 'ShaderNodeMixRGB', -180, 180)
    nt.links.new(mth_a, m2.inputs[0])
    nt.links.new(m1.outputs[0], m2.inputs[1])
    nt.links.new(mth_c, m2.inputs[2])

    m3 = node(nt, 'ShaderNodeMixRGB', 20, 100)
    nt.links.new(fx_a, m3.inputs[0])
    nt.links.new(m2.outputs[0], m3.inputs[1])
    nt.links.new(fx_c, m3.inputs[2])

    nt.links.new(m3.outputs[0], b['Base Color'])
    nt.links.new(m3.outputs[0], b['Emission Color'])
    b['Emission Strength'].default_value = 0.08
    if glow_p is not None:
        nt.links.new(glow_p, b['Emission Strength'])
    b['Roughness'].default_value = 0.50


def energy(nt, b, m):
    k = m['kind']
    uv = node(nt, 'ShaderNodeTexCoord', -1350, 100)
    tex = node(nt, 'ShaderNodeTexNoise', -855, 170)
    tex.noise_dimensions = '4D'
    tex.inputs['Scale'].default_value = 3.6 if k != 'water' else 11.0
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
    a.position = 0.22
    a.color = (0.008, 0.004, 0.014, 1.0)
    z.position = 0.72
    z.color = (*col, 1.0)
    power = 2.4
    if k == 'gate':
        wave = node(nt, 'ShaderNodeTexWave', -585, -180)
        wave.wave_type = 'RINGS'
        wave.rings_direction = 'Z'
        wave.inputs['Scale'].default_value = 4.6
        wave.inputs['Distortion'].default_value = 5.2
        wave.inputs['Detail'].default_value = 5.5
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
        power = 3.4
    elif k == 'flame':
        a.color = (0.85, 0.06, 0.005, 1.0)
        ramp.color_ramp.elements.new(0.50).color = (1.0, 0.36, 0.02, 1.0)
        z.color = (1.0, 0.90, 0.30, 1.0)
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
    link(ramp.outputs[0], b['Base Color'])
    link(ramp.outputs[0], b['Emission Color'])
    b['Emission Strength'].default_value = power
    if m.get('keys') and k == 'gate':
        animate(b['Alpha'], 'default_value', [(r[0], min(1.0, max(0.0, r[1]))) for r in m['keys']])


materials = {}
def material(d):
    key = str(d['mat'])
    if key in materials:
        return materials[key]
    m = CUT['materials'][key]
    k = m['kind']
    mname = m['name']
    mat, nt, b = setup('MAT_' + (Path(m['map']).stem or mname))
    materials[key] = mat
    col = m['col']
    mat.diffuse_color = (*col, 1.0)
    b['Base Color'].default_value = (*col, 1.0)
    b['Roughness'].default_value = m['rough']
    b['Metallic'].default_value = m['metal']
    link = nt.links.new
    rows = m['keys']

    if k == 'face_dual':
        skin_rgb = m.get('skin', [0.92, 0.78, 0.68])
        mat.diffuse_color = (*skin_rgb, 1.0)
        faces_dual(nt, b, d, skin_rgb)
        return mat

    if k in ('flame', 'water', 'gate'):
        energy(nt, b, m)
        return mat

    if k in ('arc', 'rays'):
        b['Base Color'].default_value = (*col, 1.0)
        b['Emission Color'].default_value = (*col, 1.0)
        b['Emission Strength'].default_value = 3.8 if k == 'arc' else 1.4
        if rows:
            animate(b['Alpha'], 'default_value', [(r[0], min(1.0, max(0.0, r[1]))) for r in rows])
        else:
            b['Alpha'].default_value = 0.55 if k == 'arc' else 0.20
        return mat

    if m['map'] and find_optional_asset(m['map']):
        tc = image(nt, m['map'], -640, 320)
        # Multiply AO map cleanly into Base Color if present!
        if m.get('aoMap') and find_optional_asset(m['aoMap']):
            tao = image(nt, m['aoMap'], -640, 40, data=True)
            mix_ao = node(nt, 'ShaderNodeMixRGB', -240, 260)
            mix_ao.blend_type = 'MULTIPLY'
            mix_ao.inputs[0].default_value = 0.72
            link(tc.outputs[0], mix_ao.inputs[1])
            link(tao.outputs[0], mix_ao.inputs[2])
            link(mix_ao.outputs[0], b['Base Color'])
        else:
            link(tc.outputs[0], b['Base Color'])

        if m.get('roughMap') and find_optional_asset(m['roughMap']):
            tr = image(nt, m['roughMap'], -640, -220, data=True)
            link(tr.outputs[0], b['Roughness'])

        if m.get('normal') and find_optional_asset(m['normal']):
            tn = image(nt, m['normal'], -640, -480, data=True)
            nm = node(nt, 'ShaderNodeNormalMap', -220, -400)
            nm.inputs['Strength'].default_value = min(1.35, float(m.get('normStrength', 0.95)))
            link(tn.outputs[0], nm.inputs['Color'])
            link(nm.outputs[0], b['Normal'])

        if m.get('transparent') or m.get('alphaMask') or k in ('panel', 'decal') or '/decals/' in m['map']:
            link(tc.outputs[1], b['Alpha'])
        if k in ('panel', 'decal'):
            link(tc.outputs[0], b['Emission Color'])
            b['Emission Strength'].default_value = 1.95
            if rows:
                animate(b['Emission Strength'], 'default_value', [(r[0], max(0.35, 1.7 + r[3] * 1.4)) for r in rows])
        elif max(m['emit']) > 0 and rows:
            link(tc.outputs[0], b['Emission Color'])
            animate(b['Emission Strength'], 'default_value', [(r[0], r[2]) for r in rows])
        return mat

    if k == 'flat':
        if rows:
            animate(b['Base Color'], 'default_value', [(r[0], r[4:7] + [1.0]) for r in rows])
            animate(b['Emission Color'], 'default_value', [(r[0], r[4:7] + [1.0]) for r in rows])
            animate(b['Emission Strength'], 'default_value', [(r[0], max(1.4, r[2] * 2.2)) for r in rows])
            animate(b['Alpha'], 'default_value', [(r[0], min(1.0, max(0.0, r[1]))) for r in rows])
        else:
            b['Emission Color'].default_value = (*col, 1.0)
            b['Emission Strength'].default_value = 2.4
    else:
        if rows:
            animate(b['Base Color'], 'default_value', [(r[0], r[4:7] + [1.0]) for r in rows])
            if max(m['emit']) > 0 or any(r[2] > 0.01 for r in rows):
                animate(b['Emission Color'], 'default_value', [(r[0], r[7:10] + [1.0]) for r in rows])
                animate(b['Emission Strength'], 'default_value', [(r[0], r[2] * 1.45) for r in rows])
            if m.get('transparent') or any(r[1] < 0.99 for r in rows):
                animate(b['Alpha'], 'default_value', [(r[0], min(1.0, max(0.0, r[1]))) for r in rows])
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


def transform(o, d, cut_set=None):
    rows = d['tr']
    if not rows:
        return
    o.rotation_mode = 'QUATERNION'
    animate(o, 'location', [(r[0], r[1:4]) for r in rows], cut_set=cut_set)
    rot = []
    for row in rows:
        q = Quaternion([row[7], *row[4:7]])
        if rot and (not cut_set or row[0] not in cut_set) and q.dot(Quaternion(rot[-1][1])) < 0:
            q.negate()
        rot.append((row[0], tuple(q)))
    animate(o, 'rotation_quaternion', rot, cut_set=cut_set)
    animate(o, 'scale', [(r[0], r[8:11]) for r in rows], cut_set=cut_set)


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
    data.extrude = 0.012
    data.bevel_depth = 0.003
    m, nt, b = setup('MAT_Type ' + label)
    m.diffuse_color = (*info['color'], 1.0)
    b['Base Color'].default_value = m.diffuse_color
    b['Emission Color'].default_value = m.diffuse_color
    b['Emission Strength'].default_value = max(0.1, info['power'])
    data.materials.append(m)
    return data


objects = []
for idx, d in enumerate(CUT['objects']):
    group = d['group']
    parent = stage if d['parent'] == -1 else objects[d['parent']]
    is_cam = (group == 'Camera')
    if is_cam:
        data = bpy.data.cameras.new('Portrait | real choreography')
        data.sensor_fit = 'VERTICAL'
        data.sensor_height = 36
        data.clip_start = 0.08
        data.clip_end = 240.0
        animate(data, 'lens', [(r[0], 18.0 / math.tan(math.radians(r[3]) / 2.0)) for r in CUT['grade']], cut_set=cam_cuts)
    elif 'line' in d:
        data = lettering(d['line'])
    elif 'geo' in d:
        data = mesh(d)
    else:
        data = None
    o = obj(group, d['name'], data, parent)
    objects.append(o)
    transform(o, d, cut_set=cam_cuts if is_cam else shot_cuts)
    visibility(o, d)
    if is_cam:
        s.camera = o
    if 'line' in d:
        o.visible_shadow = False
        o.visible_diffuse = False
        o.visible_glossy = False
    if 'geo' in d and CUT['materials'][str(d['mat'])]['kind'] in ('flame', 'flat', 'panel', 'gate', 'arc', 'rays'):
        o.visible_shadow = False
        o.visible_diffuse = False
        o.visible_glossy = False

print(f'Built {len(objects)} nodes (REAL Red Gate choreography + Full PBR + Dual-Layer faces!)', flush=True)

# World & 3-point + accent Cycles lighting rig
lights = CUT['lights']
world = s.world = bpy.data.worlds.new('Horizon | Red Gate')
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
animate(bg.inputs[0], 'default_value', [(r[0], r[1:4] + [1.0]) for r in lights], cut_set=cam_cuts)
animate(ambient.inputs[0], 'default_value', [(r[0], r[4:7] + [1.0]) for r in lights], cut_set=cam_cuts)
animate(ambient.inputs[1], 'default_value', [(r[0], r[7] * 0.56) for r in lights], cut_set=cam_cuts)

for i, name in enumerate(['Key', 'Edge', 'Amber', 'Cyan', 'Accent']):
    a = 8 + i * 7
    ldata = bpy.data.lights.new(name, 'SUN' if i < 2 else 'POINT')
    lo = obj('Lighting', name, ldata, stage)
    animate(ldata, 'color', [(r[0], r[a:a + 3]) for r in lights], cut_set=cam_cuts)
    animate(ldata, 'energy', [(r[0], r[a + 3] * [1.18, 1.48, 22, 22, 26][i]) for r in lights], cut_set=cam_cuts)
    animate(lo, 'location', [(r[0], r[a + 4:a + 7]) for r in lights], cut_set=cam_cuts)
    if i < 2:
        ldata.angle = 0.16 if not i else 0.12
        lo.rotation_mode = 'QUATERNION'
        animate(lo, 'rotation_quaternion', [(r[0], tuple(Vector(r[a + 4:a + 7]).to_track_quat('Z', 'Y'))) for r in lights], cut_set=cam_cuts)
    else:
        ldata.shadow_soft_size = 0.54
        ldata.specular_factor = 0.12
        lo.visible_glossy = False

# Soft portrait camera bounce fill so eyes stay vivid in dark Red Gate shadows
ld = bpy.data.lights.new('Portrait bounce', 'AREA')
ld.shape = 'DISK'
ld.size = 5.2
ld.energy = 80.0
ld.color = (1.0, 0.90, 0.80)
fill = obj('Lighting', 'Portrait bounce', ld, s.camera)
fill.visible_glossy = False
fill.location = (-1.4, 1.4, 0.35)
fill.rotation_euler = (0.18, -0.20, 0.0)

exec(compile((TOOLS / 'effects.py').read_text(encoding='utf-8-sig'), 'effects.py', 'exec'))

for sheet in ('Fight keys.csv', 'Fight samples.csv'):
    p = ROOT / sheet
    if p.exists():
        bpy.data.texts.new(sheet).write(p.read_text(encoding='utf-8'))

bpy.ops.file.pack_all()
out_blend = ROOT / (TITLE + '.blend')
bpy.ops.wm.save_as_mainfile(filepath=str(out_blend), compress=True)
print(f'Saved REAL Part 3 PBR+DualFace Blender 5.3 scene -> {out_blend} ({out_blend.stat().st_size / 1e6:.2f} MB)', flush=True)
