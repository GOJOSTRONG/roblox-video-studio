"""
Build Native Blender 5.3 Cycles `Red Gate.blend` (v2 Overhaul — R15 + Cinema Qi VFX + Full PBR)
===============================================================================================
Compiles `cache/cut.json` produced by `capture_ep3_real.mjs` (v2):
  - 5x Articulated 15-joint R15 humans with 726-vert CahBoo Dual-Layer Faces (`eyes`+`mouth`+`fx`)
  - 215-node Articulated Goblin King (knees, elbows, 3-seg cape, fixed tori, sculpted skulls, cracks)
  - Cycles-Fast Shader-Driven Qi VFX:
      * `arc`        -> UV-tapered anime crescent slash smear x 4D noise + white-hot leading edge!
      * `flame`      -> Honors `m['col']` (Mount Hua Gold / Arrow Fire / Qi Beam) + Fresnel edge fade + vertical scroll!
      * `qi_orb`     -> Fresnel core incandescent Qi orb / lightning bolt / ghost afterimage!
      * `shock_ring` -> Radial feathered energy shockwave disc (zero hard plastic edges!)
      * `star_flare` -> Blinding 4-point anime impact glint!
      * `petal`      -> Translucent rose-pink backlit Mount Hua plum-blossom petals!
      * `smoke`      -> Soft Fresnel billowing mist / volcanic smoke clouds!
      * `gate`       -> Volumetric swirling plasma portal honoring animated Blue->Crimson color!
  - `transparent_max_bounces = 8`, selective `visible_glossy = True` on hero Qi so Qi lights armor/faces!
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
s.cycles.transparent_max_bounces = 6  # Clean multi-layer transparent Qi ribbons & smoke with fast CPU render!
s.cycles.volume_bounces = 0
s.cycles.use_denoising = True
s.cycles.sample_clamp_indirect = 4.0
s.cycles.use_adaptive_sampling = True
s.cycles.adaptive_threshold = 0.042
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


def setup_emissive_transparent(name):
    """Pure Transparent + Emission Mix Shader (zero ugly gray specular highlights on Qi/flames/arcs!)."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = node(nt, 'ShaderNodeOutputMaterial', 700, 0)
    mix = node(nt, 'ShaderNodeMixShader', 440, 0)
    tr = node(nt, 'ShaderNodeBsdfTransparent', 140, 120)
    em = node(nt, 'ShaderNodeEmission', 140, -100)
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(em.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs[0])
    return mat, nt, mix, em


def image(nt, rel_path, x, y, data=False):
    n = node(nt, 'ShaderNodeTexImage', x, y)
    n.image = bpy.data.images.load(str(find_asset(rel_path)), check_existing=True)
    if data:
        n.image.colorspace_settings.name = 'Non-Color'
    return n


def _build_layer_switch(nt, keys, slot_idx, prefix_y, glow_eyes=False):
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
            animate(p_add.inputs[1], 'default_value', [(f, 3.6 if k[slot_idx] == name else 0.0) for f, k in keys], True)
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
    b['Roughness'].default_value = 0.48


def _anim_val(nt, rows, col_idx, default_val, x, y):
    val = node(nt, 'ShaderNodeValue', x, y)
    val.outputs[0].default_value = default_val
    if rows:
        animate(val.outputs[0], 'default_value', [(r[0], min(1.0, max(0.0, r[col_idx]))) for r in rows], cut_set=cam_cuts)
    return val.outputs[0]


def _anim_col(nt, rows, default_rgb, x, y):
    c = node(nt, 'ShaderNodeRGB', x, y)
    c.outputs[0].default_value = (*default_rgb, 1.0)
    if rows:
        animate(c.outputs[0], 'default_value', [(r[0], r[4:7] + [1.0]) for r in rows], cut_set=cam_cuts)
    return c.outputs[0]


def build_vfx_material(mname, m):
    """Build Cycles-fast cinema shader for all special anime Qi/combat/portal VFX kinds!"""
    k = m['kind']
    col = m['col']
    rows = m['keys']
    total_f = CUT['frames']
    dur_sec = total_f / float(CUT.get('fps', 60))

    mat, nt, mix, em = setup_emissive_transparent('MAT_VFX_' + mname)
    link = nt.links.new
    uv = node(nt, 'ShaderNodeTexCoord', -1400, 0)
    sep = node(nt, 'ShaderNodeSeparateXYZ', -1160, 0)
    link(uv.outputs['UV'], sep.inputs[0])

    c_main = _anim_col(nt, rows, col, -620, -280)
    a_anim = _anim_val(nt, rows, 1, 0.9, -220, 320)

    if k == 'arc':
        # UV-tapered anime crescent slash & ribbon smear (white-hot leading edge + ragged noise trail!)
        # Along-arc taper: sin-like bell peaking near leading edge U=0.72
        su1 = node(nt, 'ShaderNodeMapRange', -900, 260)
        su1.interpolation_type = 'SMOOTHSTEP'
        su1.inputs['From Min'].default_value = 0.0
        su1.inputs['From Max'].default_value = 0.28
        link(sep.outputs[0], su1.inputs[0])

        su2 = node(nt, 'ShaderNodeMapRange', -900, 20)
        su2.interpolation_type = 'SMOOTHSTEP'
        su2.inputs['From Min'].default_value = 0.72
        su2.inputs['From Max'].default_value = 1.0
        link(sep.outputs[0], su2.inputs[0])
        su2_inv = node(nt, 'ShaderNodeMath', -760, 20)
        su2_inv.operation = 'SUBTRACT'
        su2_inv.inputs[0].default_value = 1.0
        link(su2.outputs[0], su2_inv.inputs[1])

        u_env = node(nt, 'ShaderNodeMath', -600, 140)
        u_env.operation = 'MULTIPLY'
        link(su1.outputs[0], u_env.inputs[0])
        link(su2_inv.outputs[0], u_env.inputs[1])

        # Radial edge taper (feathered inner V=0 -> razor bright core V=0.85 -> clean outer V=1)
        sv = node(nt, 'ShaderNodeMapRange', -900, -220)
        sv.interpolation_type = 'SMOOTHSTEP'
        sv.inputs['From Min'].default_value = 0.05
        sv.inputs['From Max'].default_value = 0.82
        link(sep.outputs[1], sv.inputs[0])

        # Stretched 4D anime ink-energy streak noise
        mp = node(nt, 'ShaderNodeMapping', -1100, -420)
        mp.inputs['Scale'].default_value = (2.2, 10.0, 1.0)
        link(uv.outputs['UV'], mp.inputs[0])
        ns = node(nt, 'ShaderNodeTexNoise', -860, -420)
        ns.noise_dimensions = '4D'
        ns.inputs['Scale'].default_value = 3.2
        ns.inputs['Detail'].default_value = 3.0
        animate(ns.inputs['W'], 'default_value', [(0, 0.0), (total_f, dur_sec * 2.2)])
        link(mp.outputs[0], ns.inputs[0])

        m_uv = node(nt, 'ShaderNodeMath', -440, 120)
        m_uv.operation = 'MULTIPLY'
        link(u_env.outputs[0], m_uv.inputs[0])
        link(sv.outputs[0], m_uv.inputs[1])

        m_ns = node(nt, 'ShaderNodeMath', -220, 120)
        m_ns.operation = 'MULTIPLY'
        link(m_uv.outputs[0], m_ns.inputs[0])
        link(ns.outputs[0], m_ns.inputs[1])

        a_out = node(nt, 'ShaderNodeMath', 80, 180)
        a_out.operation = 'MULTIPLY'
        a_out.use_clamp = True
        link(m_ns.outputs[0], a_out.inputs[0])
        link(a_anim, a_out.inputs[1])
        # Boost alpha visibility slightly so wispy edges shine clearly
        a_boost = node(nt, 'ShaderNodeMath', 260, 180)
        a_boost.operation = 'MULTIPLY'
        a_boost.use_clamp = True
        a_boost.inputs[1].default_value = 1.65
        link(a_out.outputs[0], a_boost.inputs[0])
        link(a_boost.outputs[0], mix.inputs[0])

        # Two-tone white-hot leading core + tinted outer trail!
        core_mix = node(nt, 'ShaderNodeMixRGB', -180, -160)
        core_mix.inputs[2].default_value = (1.0, 0.98, 0.92, 1.0)
        link(sv.outputs[0], core_mix.inputs[0])
        link(c_main, core_mix.inputs[1])
        link(core_mix.outputs[0], em.inputs[0])
        em.inputs['Strength'].default_value = 9.5

    elif k == 'flame':
        # Multi-color Qi / arrow fire shader honoring `m['col']` + Fresnel edge fade + upward scroll!
        lw = node(nt, 'ShaderNodeLayerWeight', -860, 260)
        lw.inputs['Blend'].default_value = 0.42
        inv_f = node(nt, 'ShaderNodeMath', -620, 260)
        inv_f.operation = 'SUBTRACT'
        inv_f.inputs[0].default_value = 1.0
        link(lw.outputs['Facing'], inv_f.inputs[1])

        ns = node(nt, 'ShaderNodeTexNoise', -860, -120)
        ns.noise_dimensions = '4D'
        ns.inputs['Scale'].default_value = 5.4
        ns.inputs['Detail'].default_value = 4.0
        ns.inputs['Distortion'].default_value = 1.5
        animate(ns.inputs['W'], 'default_value', [(0, 0.0), (total_f, dur_sec * 3.4)])
        link(uv.outputs['UV'], ns.inputs[0])

        v_fade = node(nt, 'ShaderNodeMapRange', -860, -360)
        v_fade.interpolation_type = 'SMOOTHSTEP'
        v_fade.inputs['From Min'].default_value = 0.12
        v_fade.inputs['From Max'].default_value = 1.0
        link(sep.outputs[1], v_fade.inputs[0])
        v_fade_inv = node(nt, 'ShaderNodeMath', -640, -360)
        v_fade_inv.operation = 'SUBTRACT'
        v_fade_inv.inputs[0].default_value = 1.0
        link(v_fade.outputs[0], v_fade_inv.inputs[1])

        m1 = node(nt, 'ShaderNodeMath', -400, 120)
        m1.operation = 'MULTIPLY'
        link(inv_f.outputs[0], m1.inputs[0])
        link(ns.outputs[0], m1.inputs[1])

        m2 = node(nt, 'ShaderNodeMath', -180, 120)
        m2.operation = 'MULTIPLY'
        link(m1.outputs[0], m2.inputs[0])
        link(v_fade_inv.outputs[0], m2.inputs[1])

        m3 = node(nt, 'ShaderNodeMath', 80, 160)
        m3.operation = 'MULTIPLY'
        m3.use_clamp = True
        link(m2.outputs[0], m3.inputs[0])
        link(a_anim, m3.inputs[1])

        m_boost = node(nt, 'ShaderNodeMath', 260, 160)
        m_boost.operation = 'MULTIPLY'
        m_boost.use_clamp = True
        m_boost.inputs[1].default_value = 2.4
        link(m3.outputs[0], m_boost.inputs[0])
        link(m_boost.outputs[0], mix.inputs[0])

        cm = node(nt, 'ShaderNodeMixRGB', -180, -180)
        cm.inputs[2].default_value = (1.0, 0.96, 0.80, 1.0)
        link(inv_f.outputs[0], cm.inputs[0])
        link(c_main, cm.inputs[1])
        link(cm.outputs[0], em.inputs[0])
        em.inputs['Strength'].default_value = 8.5

    elif k in ('qi_orb', 'star_flare'):
        # Incandescent core with silky Fresnel falloff (zero harsh poly edges!)
        lw = node(nt, 'ShaderNodeLayerWeight', -720, 160)
        lw.inputs['Blend'].default_value = 0.35
        inv_f = node(nt, 'ShaderNodeMath', -460, 160)
        inv_f.operation = 'SUBTRACT'
        inv_f.inputs[0].default_value = 1.0
        link(lw.outputs['Facing'], inv_f.inputs[1])

        m_a = node(nt, 'ShaderNodeMath', 80, 160)
        m_a.operation = 'MULTIPLY'
        m_a.use_clamp = True
        if k == 'star_flare':
            m_a.inputs[0].default_value = 0.95
        else:
            link(inv_f.outputs[0], m_a.inputs[0])
        link(a_anim, m_a.inputs[1])
        link(m_a.outputs[0], mix.inputs[0])

        cm = node(nt, 'ShaderNodeMixRGB', -160, -160)
        cm.inputs[2].default_value = (1.0, 0.98, 0.88, 1.0)
        if k == 'star_flare':
            cm.inputs[0].default_value = 0.28
        else:
            link(inv_f.outputs[0], cm.inputs[0])
        link(c_main, cm.inputs[1])
        link(cm.outputs[0], em.inputs[0])
        em.inputs['Strength'].default_value = 6.2 if k == 'star_flare' else 4.8

    elif k == 'shock_ring':
        # True thin band-pass radial shockwave ring (100% transparent inner & outer — ZERO beige wall or keyhole!)
        sub = node(nt, 'ShaderNodeVectorMath', -1120, 160)
        sub.operation = 'DISTANCE'
        sub.inputs[1].default_value = (0.5, 0.5, 0.0)
        link(uv.outputs['UV'], sub.inputs[0])

        r_in = node(nt, 'ShaderNodeMapRange', -860, 260)
        r_in.interpolation_type = 'SMOOTHSTEP'
        r_in.inputs['From Min'].default_value = 0.34
        r_in.inputs['From Max'].default_value = 0.42
        link(sub.outputs['Value'], r_in.inputs[0])

        r_out = node(nt, 'ShaderNodeMapRange', -860, 40)
        r_out.interpolation_type = 'SMOOTHSTEP'
        r_out.inputs['From Min'].default_value = 0.43
        r_out.inputs['From Max'].default_value = 0.50
        link(sub.outputs['Value'], r_out.inputs[0])

        r_out_inv = node(nt, 'ShaderNodeMath', -620, 40)
        r_out_inv.operation = 'SUBTRACT'
        r_out_inv.inputs[0].default_value = 1.0
        link(r_out.outputs[0], r_out_inv.inputs[1])

        band = node(nt, 'ShaderNodeMath', -380, 160)
        band.operation = 'MULTIPLY'
        link(r_in.outputs[0], band.inputs[0])
        link(r_out_inv.outputs[0], band.inputs[1])

        m_a = node(nt, 'ShaderNodeMath', 80, 160)
        m_a.operation = 'MULTIPLY'
        m_a.use_clamp = True
        link(band.outputs[0], m_a.inputs[0])
        link(a_anim, m_a.inputs[1])
        link(m_a.outputs[0], mix.inputs[0])
        link(c_main, em.inputs[0])
        em.inputs['Strength'].default_value = 4.2

    elif k == 'gate':
        # Swirling volumetric plasma portal (NO Looney-Tunes peppermint bullseye!)
        sub = node(nt, 'ShaderNodeVectorMath', -1140, 140)
        sub.operation = 'SUBTRACT'
        sub.inputs[1].default_value = (0.5, 0.5, 0.0)
        link(uv.outputs['UV'], sub.inputs[0])

        dist = node(nt, 'ShaderNodeVectorMath', -880, 260)
        dist.operation = 'LENGTH'
        link(sub.outputs[0], dist.inputs[0])
        edge = node(nt, 'ShaderNodeMapRange', -600, 260)
        edge.interpolation_type = 'SMOOTHSTEP'
        edge.inputs['From Min'].default_value = 0.30
        edge.inputs['From Max'].default_value = 0.50
        link(dist.outputs['Value'], edge.inputs[0])
        edge_inv = node(nt, 'ShaderNodeMath', -380, 260)
        edge_inv.operation = 'SUBTRACT'
        edge_inv.inputs[0].default_value = 1.0
        link(edge.outputs[0], edge_inv.inputs[1])

        ns = node(nt, 'ShaderNodeTexNoise', -880, -60)
        ns.noise_dimensions = '4D'
        ns.inputs['Scale'].default_value = 5.2
        ns.inputs['Detail'].default_value = 5.0
        ns.inputs['Distortion'].default_value = 2.6
        animate(ns.inputs['W'], 'default_value', [(0, 0.0), (total_f, dur_sec * 1.4)])
        link(sub.outputs[0], ns.inputs[0])

        m_a = node(nt, 'ShaderNodeMath', 80, 160)
        m_a.operation = 'MULTIPLY'
        m_a.use_clamp = True
        link(edge_inv.outputs[0], m_a.inputs[0])
        link(a_anim, m_a.inputs[1])
        link(m_a.outputs[0], mix.inputs[0])

        cm = node(nt, 'ShaderNodeMixRGB', -240, -140)
        cm.inputs[1].default_value = (0.04, 0.02, 0.06, 1.0)
        link(ns.outputs[0], cm.inputs[0])
        link(c_main, cm.inputs[2])
        link(cm.outputs[0], em.inputs[0])
        em.inputs['Strength'].default_value = 4.6

    elif k == 'rays':
        # Soft vertical Fresnel volumetric god rays!
        lw = node(nt, 'ShaderNodeLayerWeight', -780, 180)
        lw.inputs['Blend'].default_value = 0.55
        inv_f = node(nt, 'ShaderNodeMath', -520, 180)
        inv_f.operation = 'SUBTRACT'
        inv_f.inputs[0].default_value = 1.0
        link(lw.outputs['Facing'], inv_f.inputs[1])
        v_env = node(nt, 'ShaderNodeMapRange', -780, -80)
        v_env.interpolation_type = 'SMOOTHSTEP'
        v_env.inputs['From Min'].default_value = 0.0
        v_env.inputs['From Max'].default_value = 0.45
        link(sep.outputs[1], v_env.inputs[0])
        m1 = node(nt, 'ShaderNodeMath', -240, 120)
        m1.operation = 'MULTIPLY'
        link(inv_f.outputs[0], m1.inputs[0])
        link(v_env.outputs[0], m1.inputs[1])
        m2 = node(nt, 'ShaderNodeMath', 80, 140)
        m2.operation = 'MULTIPLY'
        m2.use_clamp = True
        link(m1.outputs[0], m2.inputs[0])
        link(a_anim, m2.inputs[1])
        link(m2.outputs[0], mix.inputs[0])
        link(c_main, em.inputs[0])
        em.inputs['Strength'].default_value = 3.2

    elif k == 'smoke':
        # Wispy turbulent Fresnel mist/smoke (broken up by 3D noise — NEVER solid beach balls!)
        lw = node(nt, 'ShaderNodeLayerWeight', -900, 220)
        lw.inputs['Blend'].default_value = 0.42
        inv_f = node(nt, 'ShaderNodeMath', -660, 220)
        inv_f.operation = 'SUBTRACT'
        inv_f.inputs[0].default_value = 1.0
        link(lw.outputs['Facing'], inv_f.inputs[1])
        pw = node(nt, 'ShaderNodeMath', -440, 220)
        pw.operation = 'POWER'
        pw.inputs[1].default_value = 2.6
        link(inv_f.outputs[0], pw.inputs[0])

        ns = node(nt, 'ShaderNodeTexNoise', -900, -80)
        ns.noise_dimensions = '4D'
        ns.inputs['Scale'].default_value = 3.8
        ns.inputs['Detail'].default_value = 5.0
        ns.inputs['Distortion'].default_value = 1.6
        animate(ns.inputs['W'], 'default_value', [(0, 0.0), (total_f, dur_sec * 0.9)])
        link(uv.outputs['Object'], ns.inputs[0])

        n_ramp = node(nt, 'ShaderNodeMapRange', -640, -80)
        n_ramp.interpolation_type = 'SMOOTHSTEP'
        n_ramp.inputs['From Min'].default_value = 0.42
        n_ramp.inputs['From Max'].default_value = 0.78
        link(ns.outputs[0], n_ramp.inputs[0])

        m_f = node(nt, 'ShaderNodeMath', -200, 140)
        m_f.operation = 'MULTIPLY'
        link(pw.outputs[0], m_f.inputs[0])
        link(n_ramp.outputs[0], m_f.inputs[1])

        m_s = node(nt, 'ShaderNodeMath', 0, 140)
        m_s.operation = 'MULTIPLY'
        m_s.inputs[1].default_value = 0.42
        link(m_f.outputs[0], m_s.inputs[0])

        m_a = node(nt, 'ShaderNodeMath', 200, 140)
        m_a.operation = 'MULTIPLY'
        m_a.use_clamp = True
        link(m_s.outputs[0], m_a.inputs[0])
        link(a_anim, m_a.inputs[1])
        link(m_a.outputs[0], mix.inputs[0])
        link(c_main, em.inputs[0])
        em.inputs['Strength'].default_value = 0.65

    elif k == 'ghost':
        # Translucent electric-cyan holographic dash afterimage (pure rim-lit cyan — NEVER solid white blowout!)
        lw = node(nt, 'ShaderNodeLayerWeight', -720, 160)
        lw.inputs['Blend'].default_value = 0.55
        m_a = node(nt, 'ShaderNodeMath', 80, 160)
        m_a.operation = 'MULTIPLY'
        m_a.use_clamp = True
        link(lw.outputs['Facing'], m_a.inputs[0])
        link(a_anim, m_a.inputs[1])
        link(m_a.outputs[0], mix.inputs[0])
        link(c_main, em.inputs[0])
        em.inputs['Strength'].default_value = 1.85

    elif k == 'petal':
        # Soft glowing crimson-to-gold Mount Hua plum-blossom petal (gradient base->tip, zero flat confetti!)
        cm = node(nt, 'ShaderNodeMixRGB', -220, -140)
        cm.inputs[2].default_value = (1.0, 0.86, 0.44, 1.0)
        link(sep.outputs[1], cm.inputs[0])
        link(c_main, cm.inputs[1])
        link(a_anim, mix.inputs[0])
        link(cm.outputs[0], em.inputs[0])
        em.inputs['Strength'].default_value = 2.6

    return mat


VFX_KINDS = {'arc', 'flame', 'qi_orb', 'star_flare', 'shock_ring', 'gate', 'rays', 'smoke', 'petal', 'ghost'}
HERO_GLOSSY_VFX = {'arc', 'flame', 'qi_orb', 'star_flare', 'gate'}

materials = {}
def material(d):
    key = str(d['mat'])
    if key in materials:
        return materials[key]
    m = CUT['materials'][key]
    k = m['kind']
    mname = m['name']

    if k in VFX_KINDS:
        mat = build_vfx_material(mname, m)
        materials[key] = mat
        return mat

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
        skin_rgb = m.get('skin', [0.94, 0.81, 0.70])
        mat.diffuse_color = (*skin_rgb, 1.0)
        faces_dual(nt, b, d, skin_rgb)
        return mat

    if m['map'] and find_optional_asset(m['map']):
        tc = image(nt, m['map'], -640, 320)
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
            link(tn.outputs[0], nm.inputs[0] if 'Color' not in nm.inputs else nm.inputs['Color'])
            link(nm.outputs[0], b['Normal'])
        if m.get('transparent') or m.get('alphaMask') or k == 'panel' or '/decals/' in m['map']:
            link(tc.outputs[1], b['Alpha'])
        if k == 'panel':
            link(tc.outputs[0], b['Emission Color'])
            b['Emission Strength'].default_value = 2.0
            if rows:
                animate(b['Alpha'], 'default_value', [(r[0], min(1.0, max(0.0, r[1]))) for r in rows])
        return mat

    if k == 'flat':
        if rows:
            animate(b['Base Color'], 'default_value', [(r[0], r[4:7] + [1.0]) for r in rows])
            animate(b['Emission Color'], 'default_value', [(r[0], r[4:7] + [1.0]) for r in rows])
            animate(b['Emission Strength'], 'default_value', [(r[0], max(1.6, r[2] * 2.4)) for r in rows])
            animate(b['Alpha'], 'default_value', [(r[0], min(1.0, max(0.0, r[1]))) for r in rows])
        else:
            b['Emission Color'].default_value = (*col, 1.0)
            b['Emission Strength'].default_value = 2.4
    else:
        if rows:
            animate(b['Base Color'], 'default_value', [(r[0], r[4:7] + [1.0]) for r in rows])
            if max(m['emit']) > 0 or any(r[2] > 0.01 for r in rows):
                animate(b['Emission Color'], 'default_value', [(r[0], r[7:10] + [1.0]) for r in rows])
                animate(b['Emission Strength'], 'default_value', [(r[0], r[2] * 1.55) for r in rows])
            if m.get('transparent') or any(r[1] < 0.99 for r in rows):
                animate(b['Alpha'], 'default_value', [(r[0], min(1.0, max(0.0, r[1]))) for r in rows])
        elif max(m['emit']) > 0:
            b['Emission Color'].default_value = (*m['emit'], 1.0)
            b['Emission Strength'].default_value = 1.65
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
        data = bpy.data.cameras.new('Portrait | Ep3 v2 R15')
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
    transform(o, d, cut_set=cam_cuts)
    visibility(o, d)
    if is_cam:
        s.camera = o
    if 'line' in d:
        o.visible_shadow = False
        o.visible_diffuse = False
        o.visible_glossy = False
    if 'geo' in d:
        mk = CUT['materials'][str(d['mat'])]['kind']
        if mk in VFX_KINDS or mk in ('flat', 'panel'):
            o.visible_shadow = False
            o.visible_diffuse = False
            # Keep selective glossy reflections on Hero Qi/Flame/Arc/Portal so Qi gleams on armor & obsidian!
            o.visible_glossy = mk in HERO_GLOSSY_VFX

print(f'Built {len(objects)} nodes (Part 3 v2 R15 + Articulated Boss + Cinema Qi VFX + Full PBR!)', flush=True)

# World Sky (with smooth warm amber-violet sunrise transition in Sc 16!) & 3-point + accent lighting
lights = CUT['lights']
world = s.world = bpy.data.worlds.new('Horizon | Red Gate v2')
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
animate(ambient.inputs[1], 'default_value', [(r[0], r[7] * 0.62) for r in lights], cut_set=cam_cuts)

for i, name in enumerate(['Key', 'Edge', 'Amber', 'Cyan', 'Accent']):
    a = 8 + i * 7
    ldata = bpy.data.lights.new(name, 'SUN' if i < 2 else 'POINT')
    lo = obj('Lighting', name, ldata, stage)
    animate(ldata, 'color', [(r[0], r[a:a + 3]) for r in lights], cut_set=cam_cuts)
    animate(ldata, 'energy', [(r[0], r[a + 3] * [1.22, 1.52, 28, 28, 30][i]) for r in lights], cut_set=cam_cuts)
    animate(lo, 'location', [(r[0], r[a + 4:a + 7]) for r in lights], cut_set=cam_cuts)
    if i < 2:
        ldata.angle = 0.16 if not i else 0.12
        lo.rotation_mode = 'QUATERNION'
        animate(lo, 'rotation_quaternion', [(r[0], tuple(Vector(r[a + 4:a + 7]).to_track_quat('Z', 'Y'))) for r in lights], cut_set=cam_cuts)
    else:
        ldata.shadow_soft_size = 0.58
        ldata.specular_factor = 0.24

ld = bpy.data.lights.new('Portrait bounce', 'AREA')
ld.shape = 'DISK'
ld.size = 5.2
ld.energy = 85.0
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
print(f'Saved Part 3 v2 R15+Qi Cycles scene -> {out_blend} ({out_blend.stat().st_size / 1e6:.2f} MB)', flush=True)
