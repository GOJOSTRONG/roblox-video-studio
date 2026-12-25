// ============================================================================
// Part 3 v2 Unified 60 FPS Studio Capture Engine (`capture_ep3_real.mjs`)
// ============================================================================
// Compiles our rebuilt v2 R15 articulated human rigs, 215-node articulated
// Goblin King, all 5 rebuilt weapons (recurve bow + V-string + flaming arrows,
// twin daggers, gilded/snapping sword, braced/splitting shield, 1.0x notched
// cleaver), clean Full-PBR sets, Cycles-fast Qi VFX, and Audio-First exact
// speaker-only lip-sync into `cache/cut.json` (10,620 frames @ 60fps).
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createR15Rig } from '../../../assets/engine/r15_rig.js';
import { createGoblinKingRig } from './combat_physics.mjs';
import { buildAllSetsV2 } from './sets_v2.mjs';
import { buildAllQiVFX } from './vfx_qi.mjs';
import { evaluateEp3Frame } from './choreography_ep3.mjs';

const __file = fileURLToPath(import.meta.url);
const __ep3BlenderDir = path.dirname(__file);
const EP3_PROJ_DIR = path.resolve(__ep3BlenderDir, '..');
const REPO_DIR = path.resolve(EP3_PROJ_DIR, '..', '..');
const MODELS_V2_DIR = path.join(EP3_PROJ_DIR, 'assets', 'models_v2');

const timing = JSON.parse(fs.readFileSync(path.join(__ep3BlenderDir, 'Timing.json'), 'utf8'));
const FPS = Number(timing.fps || 60);
const totalFrames = Math.round(timing.duration * FPS);

// Load Audio-First speaker-tagged word timestamps & extract exact audio hit cues!
const voWordsPath = path.join(EP3_PROJ_DIR, 'assets', 'audio', 'vo-words.json');
let voWords = [];
let allVoWords = [];
const cues = { crownKick: 149.55 };
if (fs.existsSync(voWordsPath)) {
  const voMeta = JSON.parse(fs.readFileSync(voWordsPath, 'utf8'));
  allVoWords = voMeta.words || [];
  voWords = allVoWords.filter((w) => w.quote && w.speaker && w.speaker !== 'narrator');
  // Sync Plum-Blossom crown kick directly onto the spoken word "flying" in Scene 14!
  const flyWord = allVoWords.find((w) => w.start >= 147.0 && w.end <= 153.5 && /flying/i.test(w.text));
  if (flyWord) cues.crownKick = Math.max(149.0, Math.min(151.5, flyWord.start - 0.12));
  console.log(`[capture_ep3_v2] Loaded ${voWords.length} quoted lip-sync words | synced crownKick=${cues.crownKick.toFixed(2)}s`);
} else {
  console.warn(`[capture_ep3_v2] WARNING: vo-words.json not found yet (dry-run mode)`);
}

// Headless browser shims for Three.js GLTFLoader + TextureLoader in Node.js
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({ width: 512, height: 512, close() {} });

T.TextureLoader.prototype.load = function (url, done) {
  const tex = new T.Texture();
  tex.name = url.split('/assets/').at(-1);
  if (done) queueMicrotask(() => done(tex));
  return tex;
};

const gltfLoader = new GLTFLoader();
async function loadModelV2(filename) {
  const full = path.join(MODELS_V2_DIR, filename);
  const b = fs.readFileSync(full);
  const gltf = await gltfLoader.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '');
  return gltf.scene;
}

function findNode(root, predicate) {
  let out = null;
  root.traverse((o) => { if (!out && predicate(o)) out = o; });
  return out;
}

// ---------------------------------------------------------------------------
// Build Unified Scene, Cast, Boss, Weapons, Sets & Qi VFX
// ---------------------------------------------------------------------------
const scene = new T.Scene();
scene.background = new T.Color(0x090b12);
const camera = new T.PerspectiveCamera(52, 1080 / 1920, 0.08, 240);
scene.add(camera);

const lights = {
  hemi: new T.HemisphereLight(0x3a4868, 0x161214, 0.72),
  key: new T.DirectionalLight(0xffdfc2, 1.65),
  rim: new T.DirectionalLight(0x62b4ff, 1.45),
  warm: new T.PointLight(0xff7224, 0.0, 42),
  cold: new T.PointLight(0x32d4ff, 0.0, 42),
  accent: new T.PointLight(0xff3848, 0.0, 42),
};
for (const l of Object.values(lights)) scene.add(l);

const texLoader = new T.TextureLoader();
const { sets, refs: setRefs } = buildAllSetsV2(scene, texLoader);
const vfx = buildAllQiVFX(scene);

console.log(`[capture_ep3_v2] Loading 5x R15 articulated human cast, 215-node Goblin King & rebuilt hero weapons...`);
const gary = createR15Rig(await loadModelV2('hero_hunter_r15.glb'), 'hero_hunter');
const briggs = createR15Rig(await loadModelV2('hunter_leader_r15.glb'), 'hunter_leader');
const tank = createR15Rig(await loadModelV2('hunter_tank_r15.glb'), 'hunter_tank');
const rogue = createR15Rig(await loadModelV2('hunter_rogue_r15.glb'), 'hunter_rogue');
const archer = createR15Rig(await loadModelV2('hunter_archer_r15.glb'), 'hunter_archer');
const gk = createGoblinKingRig(await loadModelV2('goblin_king_v2.glb'));

for (const r of [gary, briggs, tank, rogue, archer]) scene.add(r.root);
scene.add(gk.root);

const chars = {
  gary, briggs, tank, rogue, archer,
  briggsPauldronIntact: findNode(briggs.root, (o) => o.name === 'Briggs_Pauldron_Intact'),
  briggsPauldronDented: findNode(briggs.root, (o) => o.name === 'Briggs_Pauldron_Dented'),
};

// Load all rebuilt hero weapons & story props!
const props = {
  hunter_sword: await loadModelV2('hunter_sword_v2.glb'),
  broken_sword_hilt: await loadModelV2('broken_sword_hilt_v2.glb'),
  broken_sword_tip: await loadModelV2('broken_sword_tip_v2.glb'),
  tower_shield: await loadModelV2('tower_shield_v2.glb'),
  rogue_dagger_L: await loadModelV2('rogue_dagger_v2.glb'),
  rogue_dagger_R: await loadModelV2('rogue_dagger_v2.glb'),
  ranger_bow: await loadModelV2('ranger_bow_v2.glb'),
  goblin_cleaver: await loadModelV2('goblin_cleaver_v2.glb'),
  goblin_crown_loose: await loadModelV2('goblin_crown_loose_v2.glb'),
  monster_core: await loadModelV2('monster_core_v2.glb'),
  heavy_pack: await loadModelV2('heavy_pack_v2.glb'),
  game_capsule: await loadModelV2('game_capsule_v2.glb'),
  flightArrows: [await loadModelV2('fire_arrow_v2.glb'), await loadModelV2('fire_arrow_v2.glb')],
};
props.shieldHalfL = findNode(props.tower_shield, (o) => o.name === 'ShieldHalf_L');
props.shieldHalfR = findNode(props.tower_shield, (o) => o.name === 'ShieldHalf_R');
props.capsuleLid = findNode(props.game_capsule, (o) => o.name === 'Capsule_LidPivot');
props.cleaverCatchSocket = findNode(props.goblin_cleaver, (o) => o.name === 'Cleaver_CatchSocket');

// Tag flame meshes on arrows so Blender applies upgraded fire shader!
for (const ar of [props.ranger_bow, ...props.flightArrows]) {
  ar.traverse((o) => {
    if (o.isMesh && o.name && o.name.includes('Flame')) {
      o.material.userData.shader = 'flame';
    }
  });
}

const bowRefs = {
  limbU: findNode(props.ranger_bow, (o) => o.name === 'Bow_LimbU'),
  limbD: findNode(props.ranger_bow, (o) => o.name === 'Bow_LimbD'),
  strU: findNode(props.ranger_bow, (o) => o.name === 'Bow_StringUpper'),
  strD: findNode(props.ranger_bow, (o) => o.name === 'Bow_StringLower'),
  nockPoint: findNode(props.ranger_bow, (o) => o.name === 'Bow_NockPoint'),
  nockedArrow: findNode(props.ranger_bow, (o) => o.name === 'Bow_NockedArrow'),
};

gk.attachCleaver(props.goblin_cleaver);
for (const k of ['hunter_sword', 'broken_sword_hilt', 'broken_sword_tip', 'tower_shield', 'rogue_dagger_L', 'rogue_dagger_R', 'ranger_bow', 'goblin_crown_loose', 'monster_core', 'heavy_pack', 'game_capsule']) {
  scene.add(props[k]);
}
for (const ar of props.flightArrows) scene.add(ar);

// ---------------------------------------------------------------------------
// Dual-Layer CahBoo Face Mapper + Exact Speaker-Only Lip-Sync (ZERO Flapping!)
// ---------------------------------------------------------------------------
function blink(t, openEye, blinkEye, period = 3.1, offset = 0.0) {
  const cyc = (t + offset) % period;
  return cyc > period - 0.115 ? blinkEye : openEye;
}
function cleanWord(s) { return (s || '').toLowerCase().replace(/[^a-z0-9']+/g, ''); }

function activeSpeakerMouth(role, t) {
  for (let i = 0; i < voWords.length; i++) {
    const w = voWords[i];
    if (t < w.start || t > w.end) continue;
    const match =
      (role === 'hunter_leader' && w.speaker === 'briggs') ||
      (role === 'hero_hunter' && w.speaker === 'gary') ||
      ((role === 'hunter_archer' || role === 'hunter_rogue') && w.speaker === 'squad');
    if (!match) continue;
    const dur = Math.max(0.05, w.end - w.start);
    const prog = (t - w.start) / dur;
    if (prog > 0.68) return role === 'hunter_archer' || role === 'hunter_rogue' ? 'mouth_gasp_terror' : 'mouth_smirk';
    const cw = cleanWord(w.text);
    if (role === 'hunter_archer' || role === 'hunter_rogue') return 'mouth_wide_shout';
    if (/[ou]/.test(cw) && cw.length <= 4) return 'mouth_o_small';
    if (role === 'hunter_leader' && /go|gold|easy/.test(cw)) return 'mouth_grin_open';
    return 'mouth_mid_open';
  }
  return null;
}

function resolveDualFace(role, origKey, t) {
  let eyes = 'eyes_gary_open';
  let mouth = 'mouth_neutral';
  let fx = 'fx_none';

  if (role === 'hero_hunter') {
    switch (origKey) {
      case 'hero_closed':    eyes = 'eyes_gary_blink'; mouth = 'mouth_neutral'; break;
      case 'hero_soften':    eyes = blink(t, 'eyes_gary_open', 'eyes_gary_blink', 3.2, 0.3); mouth = 'mouth_neutral'; break;
      case 'hero_calm':      eyes = blink(t, 'eyes_gary_gold_open', 'eyes_gary_gold_blink', 3.2, 0.5); mouth = 'mouth_smirk'; fx = 'fx_qi_gold_flare'; break;
      case 'hero_glow_eyes': eyes = 'eyes_gary_gold_fierce'; mouth = 'mouth_frown_strain'; fx = 'fx_qi_gold_flare'; break;
      case 'hero_battle':    eyes = 'eyes_gary_gold_fierce'; mouth = 'mouth_grit_teeth'; fx = 'fx_qi_gold_flare'; break;
      case 'hero_payback':   eyes = blink(t, 'eyes_gary_gold_half_lid', 'eyes_gary_gold_blink', 3.1, 0.2); mouth = 'mouth_smirk'; fx = 'fx_qi_gold_flare'; break;
      default:               eyes = 'eyes_gary_gold_open'; mouth = 'mouth_neutral'; fx = 'fx_qi_gold_flare'; break;
    }
  } else if (role === 'hunter_leader') {
    switch (origKey) {
      case 'briggs_swagger': eyes = blink(t, 'eyes_briggs_half_lid', 'eyes_briggs_blink', 3.0, 0.1); mouth = 'mouth_smirk'; break;
      case 'briggs_shock':   eyes = 'eyes_briggs_shock'; mouth = 'mouth_gasp_terror'; fx = 'fx_sweat'; break;
      case 'briggs_grit':    eyes = 'eyes_briggs_fierce'; mouth = 'mouth_grit_teeth'; fx = 'fx_sweat'; break;
      case 'briggs_bruised': eyes = 'eyes_briggs_strain'; mouth = 'mouth_grit_teeth'; fx = 'fx_bruise_dust'; break;
      case 'briggs_flinch':  eyes = 'eyes_briggs_strain'; mouth = 'mouth_gasp_terror'; fx = 'fx_bruise_dust'; break;
      case 'briggs_terror':  eyes = 'eyes_briggs_terror'; mouth = 'mouth_gasp_terror'; fx = 'fx_terror_shadow'; break;
      case 'briggs_stunned': eyes = blink(t, 'eyes_briggs_shock', 'eyes_briggs_blink', 3.5, 0.7); mouth = 'mouth_o_small'; fx = 'fx_bruise_dust'; break;
      default:               eyes = 'eyes_briggs_open'; mouth = 'mouth_neutral'; break;
    }
  } else if (role === 'hunter_tank') {
    if (origKey === 'tank_panic') { eyes = 'eyes_tank_terror'; mouth = 'mouth_gasp_terror'; fx = 'fx_sweat'; }
    else { eyes = blink(t, 'eyes_tank_fierce', 'eyes_tank_blink', 3.4, 0.4); mouth = 'mouth_grit_teeth'; }
  } else if (role === 'hunter_archer') {
    if (origKey === 'archer_panic') { eyes = 'eyes_archer_terror'; mouth = 'mouth_gasp_terror'; fx = 'fx_terror_shadow'; }
    else { eyes = blink(t, 'eyes_archer_narrow', 'eyes_archer_blink', 3.3, 0.6); mouth = 'mouth_neutral'; }
  } else if (role === 'hunter_rogue') {
    if (origKey === 'rogue_panic') { eyes = 'eyes_rogue_shock'; mouth = 'mouth_gasp_terror'; fx = 'fx_sweat'; }
    else { eyes = blink(t, 'eyes_rogue_half_lid', 'eyes_rogue_blink', 3.1, 0.8); mouth = 'mouth_smirk'; }
  }

  const spkMouth = activeSpeakerMouth(role, t);
  if (spkMouth) mouth = spkMouth;
  return { tuple: [eyes, mouth, fx], speaking: Boolean(spkMouth) };
}

// ---------------------------------------------------------------------------
// Register Scene Graph for Blender 5.3 Compilation
// ---------------------------------------------------------------------------
const data = {
  ep: 3,
  fps: FPS,
  frames: totalFrames,
  objects: [],
  geometry: {},
  materials: {},
  shots: timing.shots.map((s) => [s.frame, s.id]),
  camCuts: timing.shots.map((s) => s.frame),
  grade: [],
  lights: [],
};

const headMeta = new Map([
  [gary.bones.headMesh,   { rig: gary,   role: 'hero_hunter' }],
  [briggs.bones.headMesh, { rig: briggs, role: 'hunter_leader' }],
  [tank.bones.headMesh,   { rig: tank,   role: 'hunter_tank' }],
  [rogue.bones.headMesh,  { rig: rogue,  role: 'hunter_rogue' }],
  [archer.bones.headMesh, { rig: archer, role: 'hunter_archer' }],
]);
const skinByRole = {
  hero_hunter:   [0.94, 0.81, 0.70],
  hunter_leader: [0.92, 0.77, 0.65],
  hunter_tank:   [0.90, 0.75, 0.64],
  hunter_rogue:  [0.93, 0.78, 0.69],
  hunter_archer: [0.93, 0.78, 0.67],
};

const items = [];
const registeredSet = new Set();
const vec = (v) => v.toArray();
const rgb = (c) => (c ? c.toArray() : [0, 0, 0]);
const rounded = (a) => a.map((x) => Math.round(x * 1e6) / 1e6);

function push(arr, f, v) {
  if (v.some((x) => !Number.isFinite(x))) throw Error(`NaN/Inf sample at frame ${f}`);
  const last = arr.at(-1);
  if (!last || v.some((x, i) => Math.abs(x - last[i + 1]) > 1e-6)) {
    if (last && last[0] < f - 1) arr.push([f - 1, ...last.slice(1)]);
    arr.push([f, ...rounded(v)]);
  }
}

function register(o, group, name, parent = -1, forceWorldRoot = false) {
  if (!o || o.isLight || registeredSet.has(o)) return;
  registeredSet.add(o);
  const id = items.length;
  const d = { name: name || o.name || o.geometry?.type || 'Pivot', group, parent, tr: [], on: [], look: [], mat: null };
  if (forceWorldRoot) d._worldRoot = true;
  if (o.userData.typeLine) d.line = o.userData.typeLine;
  if (o.isPoints) {
    d.particles = { area: o.userData.area, count: o.userData.count, color: rgb(o.material.color), size: o.material.size };
  } else if (o.isMesh) {
    const g = o.geometry;
    const p = g.attributes.position;
    d.geo = g.id;
    if (!data.geometry[g.id]) {
      const attr = (a) => (a ? rounded(Array.from(a.array)) : []);
      data.geometry[g.id] = { v: attr(p), uv: attr(g.attributes.uv), n: attr(g.attributes.normal), i: g.index ? Array.from(g.index.array) : [] };
    }
    const m = o.material;
    const hm = headMeta.get(o);
    const kind = hm ? 'face_dual' : (m.userData.shader || (m.isMeshBasicMaterial ? 'flat' : 'surface'));
    d.mat = kind === 'face_dual' ? `face_${id}` : String(m.id);
    if (!data.materials[d.mat]) {
      data.materials[d.mat] = {
        kind,
        name: m.name || kind,
        col: rgb(m.color),
        emit: rgb(m.emissive),
        metal: m.metalness ?? 0,
        rough: m.roughness ?? 0.55,
        map: m.map?.name?.startsWith('textures/') ? m.map.name : '',
        normal: m.normalMap?.name?.startsWith('textures/') ? m.normalMap.name : '',
        roughMap: m.roughnessMap?.name?.startsWith('textures/') ? m.roughnessMap.name : '',
        aoMap: m.aoMap?.name?.startsWith('textures/') ? m.aoMap.name : '',
        normStrength: m.normalScale?.x ?? 1.0,
        repeat: m.map?.repeat ? m.map.repeat.toArray() : [1, 1],
        flip: kind === 'face_dual' ? true : (m.map?.flipY === false),
        alphaMask: Boolean(m.alphaTest > 0),
        transparent: Boolean(m.transparent),
        skin: hm ? skinByRole[hm.role] : [0.94, 0.81, 0.70],
        keys: [],
      };
    }
  }
  items.push(o);
  data.objects.push(d);
  // Dynamic props are registered separately as world-root objects so reparenting between hands & world exports seamlessly!
  for (const ch of o.children) {
    if (dynamicPropSet.has(ch)) continue;
    register(ch, group, null, id, false);
  }
}

const dynamicPropList = [
  ['hunter_sword', props.hunter_sword],
  ['broken_sword_hilt', props.broken_sword_hilt],
  ['broken_sword_tip', props.broken_sword_tip],
  ['tower_shield', props.tower_shield],
  ['rogue_dagger_L', props.rogue_dagger_L],
  ['rogue_dagger_R', props.rogue_dagger_R],
  ['ranger_bow', props.ranger_bow],
  ['goblin_cleaver', props.goblin_cleaver],
  ['goblin_crown_loose', props.goblin_crown_loose],
  ['monster_core', props.monster_core],
  ['heavy_pack', props.heavy_pack],
  ['game_capsule', props.game_capsule],
  ['fire_arrow_0', props.flightArrows[0]],
  ['fire_arrow_1', props.flightArrows[1]],
];
const dynamicPropSet = new Set(dynamicPropList.map(([, o]) => o));

// Register sets, cast, dynamic world-decomposed props, Qi VFX & camera!
const setNames = ['', 'Gate plaza', 'Obsidian arena', 'Apartment'];
for (const [k, o] of Object.entries(sets)) if (setNames[k]) register(o, `Set ${k.padStart(2, '0')} ${setNames[k]}`, setNames[k]);
for (const [k, ch] of [['hero_hunter', gary], ['hunter_leader', briggs], ['hunter_tank', tank], ['hunter_rogue', rogue], ['hunter_archer', archer], ['goblin_king', gk]]) {
  register(ch.root, `Cast ${k}`, k);
}
for (const [k, o] of dynamicPropList) register(o, `Prop ${k}`, k, -1, true);
register(vfx.root, 'Qi VFX', 'Qi_Combat_VFX');
register(camera, 'Camera', 'Carry My Bags Ep3');

// ---------------------------------------------------------------------------
// Capture All 10,620 Frames @ 60 FPS!
// ---------------------------------------------------------------------------
const ctx = { scene, camera, sets, setRefs, chars, gk, props, bowRefs, vfx, lights, cues };
const shotStartSet = new Set(timing.shots.map((s) => s.frame));
const visible = new Array(items.length).fill(false);
const pos = new T.Vector3();
const q = new T.Quaternion();
const sc = new T.Vector3();

let prevCamPos = null;
let camPops = 0;
let maxMidShotDelta = 0;
const speakerFrames = { hunter_leader: 0, hero_hunter: 0, hunter_archer: 0, hunter_rogue: 0 };
const allDualNames = new Set();

function isAncestorVisible(o) {
  let cur = o;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

for (let f = 0; f < totalFrames; f++) {
  if (f > 0 && f % 2500 === 0) console.log(`[capture_ep3_v2] ...captured ${f}/${totalFrames} frames`);
  const t = f / FPS;
  const fr = evaluateEp3Frame(ctx, t, f);
  scene.updateMatrixWorld(true);

  const isCut = shotStartSet.has(f);
  if (prevCamPos && !isCut) {
    const dp = camera.position.distanceTo(prevCamPos);
    if (dp > 1.8) {
      shotStartSet.add(f);
      data.camCuts.push(f);
      camPops++;
    } else if (dp > maxMidShotDelta) {
      maxMidShotDelta = dp;
    }
  }
  prevCamPos = camera.position.clone();

  push(data.grade, f, [fr.blackFade, fr.impactFlash, fr.fov, 1.0]);
  push(data.lights, f, [
    ...rgb(scene.background),
    ...rgb(lights.hemi.color), lights.hemi.intensity,
    ...[lights.key, lights.rim, lights.warm, lights.cold, lights.accent].flatMap((l) => [...rgb(l.color), l.intensity, ...vec(l.position)]),
  ]);

  for (let i = 0; i < items.length; i++) {
    const o = items[i];
    const d = data.objects[i];
    const on = (visible[i] = d._worldRoot ? isAncestorVisible(o) : (o.visible && (d.parent < 0 || visible[d.parent])));
    if (!f || on !== d.on.at(-1)[1]) d.on.push([f, on]);
    if (!on && d.tr.length) continue;
    if (d._worldRoot) {
      o.matrixWorld.decompose(pos, q, sc);
      push(d.tr, f, [...vec(pos), ...vec(q), ...vec(sc)]);
    } else {
      push(d.tr, f, [...vec(o.position), ...vec(o.quaternion), ...vec(o.scale)]);
    }
    if (!o.isMesh) continue;
    const m = o.material;
    const mat = data.materials[d.mat];
    if (mat.kind === 'face_dual') {
      const hm = headMeta.get(o);
      const res = resolveDualFace(hm.role, hm.rig._curFace || 'hero_calm', t);
      if (res.speaking && speakerFrames[hm.role] !== undefined) speakerFrames[hm.role]++;
      for (const nm of res.tuple) allDualNames.add(nm);
      const prev = d.look.at(-1)?.[1];
      if (!prev || prev[0] !== res.tuple[0] || prev[1] !== res.tuple[1] || prev[2] !== res.tuple[2]) {
        d.look.push([f, res.tuple]);
      }
    } else if (mat.keys.at(-1)?.[0] !== f) {
      push(mat.keys, f, [
        m.opacity ?? 1.0,
        m.emissiveIntensity ?? 1.0,
        0.0,
        ...rgb(m.color),
        ...rgb(m.emissive),
      ]);
    }
  }
}

// Strip internal helper field before writing JSON
for (const d of data.objects) delete d._worldRoot;

// Verify every referenced dual-face PNG exists on disk!
const missingDual = [...allDualNames].filter(
  (n) =>
    !fs.existsSync(path.join(EP3_PROJ_DIR, 'assets', 'textures', 'faces', 'dual', `${n}.png`)) &&
    !fs.existsSync(path.join(REPO_DIR, 'assets', 'textures', 'faces', 'dual', `${n}.png`)),
);
if (missingDual.length) throw Error(`Missing dual-face PNGs: ${missingDual.join(', ')}`);

const outCache = path.join(EP3_PROJ_DIR, 'blender', 'cache');
fs.mkdirSync(outCache, { recursive: true });
const outPath = path.join(outCache, 'cut.json');
fs.writeFileSync(outPath, JSON.stringify(data));
console.log(`[capture_ep3_v2] Captured ${totalFrames} frames @ ${FPS}fps | ${items.length} nodes | ${Object.keys(data.materials).length} materials`);
console.log(`[LIP-SYNC AUDIT] Quoted speaker lip-sync active frames (0 during narration!):`, speakerFrames);
console.log(`[DUAL FACE AUDIT] ${allDualNames.size} unique dual-layer sprites verified on disk (0 missing)`);
console.log(`[CONTINUITY AUDIT] max continuous cam delta=${maxMidShotDelta.toFixed(3)}u | clean camera cuts=${data.camCuts.length} (incl. ${camPops} action sub-cuts)`);
console.log(`[capture_ep3_v2] Wrote ${outPath} (${(fs.statSync(outPath).size / 1e6).toFixed(2)} MB)`);
