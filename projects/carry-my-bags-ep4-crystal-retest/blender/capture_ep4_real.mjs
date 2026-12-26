// ============================================================================
// Episode 4: The Shattered Crystal — Unified 60 FPS Studio Capture Engine
// ============================================================================
// Compiles our 7x R15 articulated human rigs, 3.6m rune-carved Lightning Halberd
// + shattered halves, 3-state Awakening Crystal + 3D gold 5-petal Mount Hua Seal,
// 24 ballistic sapphire shards, Chairman's Archive Tablet, sunlit Guild Hall +
// enclosed Midnight Apartment sets, Cycles-fast Qi+Lightning VFX, and exact
// speaker-only lip-sync into `cache/cut.json` (~9,800 frames @ 60fps).
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createR15Rig } from '../../../assets/engine/r15_rig.js';
import { collectKaelCapeChains } from './combat_physics.mjs';
import { buildAllSetsEp4 } from './sets_ep4.mjs';
import { buildAllEp4VFX } from './vfx_ep4.mjs';
import { evaluateEp4Frame } from './choreography_ep4.mjs';

const __file = fileURLToPath(import.meta.url);
const __ep4BlenderDir = path.dirname(__file);
const EP4_PROJ_DIR = path.resolve(__ep4BlenderDir, '..');
const REPO_DIR = path.resolve(EP4_PROJ_DIR, '..', '..');
const MODELS_V4_DIR = path.join(EP4_PROJ_DIR, 'assets', 'models_v4');

const timing = JSON.parse(fs.readFileSync(path.join(__ep4BlenderDir, 'Timing.json'), 'utf8'));
const FPS = Number(timing.fps || 60);
const totalFrames = Math.round(timing.duration * FPS);

// Load Audio-First speaker-tagged word timestamps (if present — dry-run works locally too!)
const voWordsPath = path.join(EP4_PROJ_DIR, 'assets', 'audio', 'vo-words.json');
let voWords = [];
if (fs.existsSync(voWordsPath)) {
  const voMeta = JSON.parse(fs.readFileSync(voWordsPath, 'utf8'));
  voWords = (voMeta.words || []).filter((w) => w.quote && w.speaker && w.speaker !== 'narrator');
  console.log(`[capture_ep4] Loaded ${voWords.length} quoted lip-sync words (6 speakers)`);
} else {
  console.log(`[capture_ep4] Note: vo-words.json not found yet (using dry-run speaker timing from Timing.json)`);
  // Synthetic dry-run quote spans from Timing.json so local audit verifies speaker-only lip-sync!
  for (const seg of timing.script) {
    if (!seg.parts) continue;
    let cur = Number(seg.start);
    const span = (Number(seg.end) - Number(seg.start)) / seg.parts.length;
    for (const pt of seg.parts) {
      if (pt.quote && pt.speaker && pt.speaker !== 'narrator') {
        voWords.push({ start: cur + 0.05, end: cur + span - 0.08, speaker: pt.speaker, quote: true, text: pt.text });
      }
      cur += span;
    }
  }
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
async function loadModelV4(filename) {
  const full = path.join(MODELS_V4_DIR, filename);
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
// Build Unified Scene, Cast, Hero Props, Sets & VFX
// ---------------------------------------------------------------------------
const scene = new T.Scene();
scene.background = new T.Color(0xefe6d6);
const camera = new T.PerspectiveCamera(50, 1080 / 1920, 0.08, 240);
scene.add(camera);

const lights = {
  hemi: new T.HemisphereLight(0xfff4e0, 0x423830, 0.92),
  key: new T.DirectionalLight(0xffe8c4, 1.85),
  rim: new T.DirectionalLight(0x8ad0ff, 1.15),
  warm: new T.PointLight(0xffb438, 0.45, 42),
  cold: new T.PointLight(0x36c8ff, 1.35, 42),
  accent: new T.PointLight(0x8852ff, 0.0, 42),
};
for (const l of Object.values(lights)) scene.add(l);

const texLoader = new T.TextureLoader();
const { sets, refs: setRefs } = buildAllSetsEp4(scene, texLoader);
const vfx = buildAllEp4VFX(scene);

console.log(`[capture_ep4] Loading 7x R15 cast + 4x Guild spectators + Lightning Halberd + 3-State Crystal...`);
const gary = createR15Rig(await loadModelV4('hero_hunter_r15.glb'), 'hero_hunter');
const briggs = createR15Rig(await loadModelV4('hunter_leader_r15.glb'), 'hunter_leader');
const vance = createR15Rig(await loadModelV4('guild_boss_r15.glb'), 'guild_boss');
const kael = createR15Rig(await loadModelV4('enforcer_kael_r15.glb'), 'enforcer_kael');
const chairman = createR15Rig(await loadModelV4('chairman_r15.glb'), 'chairman');
const clerk = createR15Rig(await loadModelV4('guild_spectator_r15.glb'), 'guild_clerk');
const tomHolo = createR15Rig(await loadModelV4('master_tom_holo_r15.glb'), 'master_tom');
const spectators = [];
for (let i = 0; i < 4; i++) {
  spectators.push(createR15Rig(await loadModelV4('guild_spectator_r15.glb'), `guild_spectator_${i}`));
}

// Tag Master Tom's non-head body meshes with translucent hologram `ghost` shader!
tomHolo.root.traverse((o) => {
  if (o.isMesh && o !== tomHolo.bones.headMesh) {
    o.material = o.material.clone();
    o.material.transparent = true;
    o.material.opacity = 0.72;
    o.material.userData.shader = 'ghost';
  }
});

for (const r of [gary, briggs, vance, kael, chairman, clerk, tomHolo, ...spectators]) scene.add(r.root);

const chars = {
  gary, briggs, vance, kael, chairman, clerk, tomHolo, spectators,
  briggsPauldronDented: findNode(briggs.root, (o) => o.name === 'Briggs_Pauldron_Dented'),
  kaelCape: collectKaelCapeChains(kael.root),
};

// Load all Episode 4 hero weapons & story props!
const props = {
  lightning_halberd: await loadModelV4('lightning_halberd_v4.glb'),
  halberd_shaft_broken: await loadModelV4('halberd_shaft_broken_v4.glb'),
  halberd_blade_broken: await loadModelV4('halberd_blade_broken_v4.glb'),
  awakening_crystal: await loadModelV4('awakening_crystal_v4.glb'),
  archive_tablet: await loadModelV4('archive_tablet_v4.glb'),
  broken_sword_hilt: await loadModelV4('broken_sword_hilt_v2.glb'),
  monster_core: await loadModelV4('monster_core_v2.glb'),
  heavy_pack: await loadModelV4('heavy_pack_v2.glb'),
  game_capsule: await loadModelV4('game_capsule_v2.glb'),
  crystalShards: [],
};
for (let i = 0; i < 24; i++) props.crystalShards.push(await loadModelV4('crystal_shard_v4.glb'));

// Bind diegetic 5-petal archive dossier texture directly onto `Tablet_Screen`!
const tabletScreen = findNode(props.archive_tablet, (o) => o.name === 'Tablet_Screen');
if (tabletScreen) {
  const tabTex = texLoader.load('/projects/carry-my-bags-ep4-crystal-retest/assets/textures/decals/chairman_seal_dossier.png');
  tabTex.colorSpace = T.SRGBColorSpace;
  tabletScreen.material = new T.MeshBasicMaterial({
    name: 'TabletDossierScreen',
    map: tabTex,
    color: 0xffffff,
    transparent: false,
  });
  tabletScreen.material.userData.shader = 'panel';
}

props.halberdOffHand = findNode(props.lightning_halberd, (o) => o.name === 'Halberd_OffHandSocket');
props.halberdCatch = findNode(props.lightning_halberd, (o) => o.name === 'Halberd_CatchSocket');
props.crystalIntact = findNode(props.awakening_crystal, (o) => o.name === 'Crystal_Intact');
props.crystalCracking = findNode(props.awakening_crystal, (o) => o.name === 'Crystal_Cracking');
props.clue1Pulse = findNode(props.awakening_crystal, (o) => o.name === 'Clue1_PetalPulse');
props.mountHuaSeal = findNode(props.awakening_crystal, (o) => o.name === 'MountHua_CoreSeal');
props.capsuleLid = findNode(props.game_capsule, (o) => o.name === 'Capsule_LidPivot');

for (const k of ['lightning_halberd', 'halberd_shaft_broken', 'halberd_blade_broken', 'awakening_crystal', 'archive_tablet', 'broken_sword_hilt', 'monster_core', 'heavy_pack', 'game_capsule']) {
  scene.add(props[k]);
}
for (const sh of props.crystalShards) scene.add(sh);

// ---------------------------------------------------------------------------
// Dual-Layer CahBoo Face Mapper + Exact Speaker-Only Lip-Sync (6 Speakers!)
// ---------------------------------------------------------------------------
function blink(t, openEye, blinkEye, period = 3.1, offset = 0.0) {
  const cyc = (t + offset) % period;
  return cyc > period - 0.115 ? blinkEye : openEye;
}
function cleanWord(s) { return (s || '').toLowerCase().replace(/[^a-z0-9']+/g, ''); }

const roleToSpeaker = {
  hero_hunter: 'gary',
  hunter_leader: 'briggs',
  guild_boss: 'vance',
  enforcer_kael: 'kael',
  chairman: 'chairman',
  master_tom: 'tom',
};

function activeSpeakerMouth(role, t) {
  const spkName = roleToSpeaker[role];
  if (!spkName) return null;
  for (let i = 0; i < voWords.length; i++) {
    const w = voWords[i];
    if (t < w.start || t > w.end) continue;
    if (w.speaker !== spkName) continue;
    const dur = Math.max(0.05, w.end - w.start);
    const prog = (t - w.start) / dur;
    if (prog > 0.70) return role === 'guild_boss' ? 'mouth_smirk' : 'mouth_neutral';
    const cw = cleanWord(w.text);
    if (/[ou]/.test(cw) && cw.length <= 4) return 'mouth_o_small';
    if (role === 'guild_boss' && /trash|twelve|dog|prove|core/.test(cw)) return 'mouth_mock_laugh';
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
      case 'hero_calm':      eyes = blink(t, 'eyes_gary_open', 'eyes_gary_blink', 3.2, 0.3); mouth = 'mouth_neutral'; break;
      case 'hero_half_lid':  eyes = blink(t, 'eyes_gary_half_lid', 'eyes_gary_blink', 3.1, 0.5); mouth = 'mouth_neutral'; break;
      case 'hero_glow_eyes': eyes = 'eyes_gary_gold_fierce'; mouth = 'mouth_neutral'; fx = 'fx_qi_gold_flare'; break;
      case 'hero_battle':    eyes = 'eyes_gary_gold_fierce'; mouth = 'mouth_grit_teeth'; fx = 'fx_qi_gold_flare'; break;
      default:               eyes = 'eyes_gary_open'; mouth = 'mouth_neutral'; break;
    }
  } else if (role === 'hunter_leader') {
    switch (origKey) {
      case 'briggs_humbled': eyes = blink(t, 'eyes_briggs_narrow', 'eyes_briggs_blink', 3.0, 0.2); mouth = 'mouth_frown_strain'; fx = 'fx_bruise_dust'; break;
      case 'briggs_serious': eyes = blink(t, 'eyes_briggs_open', 'eyes_briggs_blink', 3.2, 0.4); mouth = 'mouth_neutral'; fx = 'fx_bruise_dust'; break;
      case 'briggs_grit':    eyes = 'eyes_briggs_fierce'; mouth = 'mouth_grit_teeth'; fx = 'fx_bruise_dust'; break;
      case 'briggs_flinch':  eyes = 'eyes_briggs_strain'; mouth = 'mouth_gasp_terror'; fx = 'fx_bruise_dust'; break;
      case 'briggs_stunned': eyes = blink(t, 'eyes_briggs_shock', 'eyes_briggs_blink', 3.4, 0.7); mouth = 'mouth_o_small'; fx = 'fx_bruise_dust'; break;
      case 'briggs_proud':   eyes = blink(t, 'eyes_briggs_happy_squint', 'eyes_briggs_blink', 3.3, 0.5); mouth = 'mouth_smirk'; fx = 'fx_bruise_dust'; break;
      default:               eyes = 'eyes_briggs_open'; mouth = 'mouth_neutral'; fx = 'fx_bruise_dust'; break;
    }
  } else if (role === 'guild_boss') {
    switch (origKey) {
      case 'vance_smug':   eyes = blink(t, 'eyes_vance_half_lid', 'eyes_vance_blink', 3.0, 0.1); mouth = 'mouth_smirk'; break;
      case 'vance_narrow': eyes = blink(t, 'eyes_vance_narrow', 'eyes_vance_blink', 3.1, 0.2); mouth = 'mouth_frown_strain'; break;
      case 'vance_laugh':  eyes = 'eyes_vance_happy_squint'; mouth = 'mouth_mock_laugh'; break;
      case 'vance_shock':  eyes = 'eyes_vance_shock'; mouth = 'mouth_gasp_terror'; fx = 'fx_sweat'; break;
      case 'vance_terror': eyes = 'eyes_vance_terror'; mouth = 'mouth_gasp_terror'; fx = 'fx_terror_shadow'; break;
      default:             eyes = 'eyes_vance_half_lid'; mouth = 'mouth_smirk'; break;
    }
  } else if (role === 'enforcer_kael') {
    switch (origKey) {
      case 'kael_fierce': eyes = blink(t, 'eyes_kael_fierce', 'eyes_kael_blink', 3.4, 0.3); mouth = 'mouth_grit_teeth'; break;
      case 'kael_shock':  eyes = 'eyes_kael_shock'; mouth = 'mouth_gasp_terror'; fx = 'fx_sweat'; break;
      case 'kael_strain': eyes = 'eyes_kael_strain'; mouth = 'mouth_grit_teeth'; fx = 'fx_bruise_dust'; break;
      default:            eyes = 'eyes_kael_narrow'; mouth = 'mouth_neutral'; break;
    }
  } else if (role === 'chairman') {
    eyes = blink(t, 'eyes_chairman_narrow', 'eyes_chairman_blink', 3.5, 0.4);
    mouth = 'mouth_neutral';
  } else if (role === 'master_tom') {
    eyes = blink(t, 'eyes_tom_fierce', 'eyes_tom_blink', 3.2, 0.2);
    mouth = 'mouth_frown_strain';
  } else {
    // Guild Clerk & Spectators
    if (origKey === 'clerk_laugh') { eyes = 'eyes_clerk_happy_squint'; mouth = 'mouth_mock_laugh'; }
    else if (origKey === 'clerk_shock') { eyes = 'eyes_clerk_shock'; mouth = 'mouth_o_small'; fx = 'fx_sweat'; }
    else { eyes = blink(t, 'eyes_clerk_open', 'eyes_clerk_blink', 3.4, 0.6); mouth = 'mouth_neutral'; }
  }

  const spkMouth = activeSpeakerMouth(role, t);
  if (spkMouth) mouth = spkMouth;
  return { tuple: [eyes, mouth, fx], speaking: Boolean(spkMouth) };
}

// ---------------------------------------------------------------------------
// Register Scene Graph for Blender 5.3 Compilation
// ---------------------------------------------------------------------------
const data = {
  ep: 4,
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
  [gary.bones.headMesh,     { rig: gary,     role: 'hero_hunter' }],
  [briggs.bones.headMesh,   { rig: briggs,   role: 'hunter_leader' }],
  [vance.bones.headMesh,    { rig: vance,    role: 'guild_boss' }],
  [kael.bones.headMesh,     { rig: kael,     role: 'enforcer_kael' }],
  [chairman.bones.headMesh, { rig: chairman, role: 'chairman' }],
  [clerk.bones.headMesh,    { rig: clerk,    role: 'guild_clerk' }],
  [tomHolo.bones.headMesh,  { rig: tomHolo,  role: 'master_tom' }],
  ...spectators.map((sp, i) => [sp.bones.headMesh, { rig: sp, role: `guild_spectator_${i}` }]),
]);

const skinByRole = {
  hero_hunter:   [0.94, 0.81, 0.70],
  hunter_leader: [0.92, 0.77, 0.65],
  guild_boss:    [0.93, 0.79, 0.70],
  enforcer_kael: [0.92, 0.79, 0.71],
  chairman:      [0.93, 0.81, 0.72],
  guild_clerk:   [0.93, 0.78, 0.68],
  master_tom:    [0.57, 0.92, 1.00],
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

const dynamicPropList = [
  ['lightning_halberd', props.lightning_halberd],
  ['halberd_shaft_broken', props.halberd_shaft_broken],
  ['halberd_blade_broken', props.halberd_blade_broken],
  ['awakening_crystal', props.awakening_crystal],
  ['archive_tablet', props.archive_tablet],
  ['broken_sword_hilt', props.broken_sword_hilt],
  ['monster_core', props.monster_core],
  ['heavy_pack', props.heavy_pack],
  ['game_capsule', props.game_capsule],
  ...props.crystalShards.map((sh, i) => [`crystal_shard_${i}`, sh]),
];
const dynamicPropSet = new Set(dynamicPropList.map(([, o]) => o));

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
        skin: hm ? (skinByRole[hm.role] || [0.93, 0.78, 0.68]) : [0.94, 0.81, 0.70],
        keys: [],
      };
    }
  }
  items.push(o);
  data.objects.push(d);
  for (const ch of o.children) {
    if (dynamicPropSet.has(ch)) continue;
    register(ch, group, null, id, false);
  }
}

const setNames = ['', 'Guild hall', 'Apartment'];
for (const [k, o] of Object.entries(sets)) if (setNames[k]) register(o, `Set ${k.padStart(2, '0')} ${setNames[k]}`, setNames[k]);
for (const [k, ch] of [
  ['hero_hunter', gary], ['hunter_leader', briggs], ['guild_boss', vance],
  ['enforcer_kael', kael], ['chairman', chairman], ['guild_clerk', clerk],
  ['master_tom', tomHolo], ...spectators.map((sp, i) => [`guild_spectator_${i}`, sp]),
]) {
  register(ch.root, `Cast ${k}`, k);
}
for (const [k, o] of dynamicPropList) register(o, `Prop ${k}`, k, -1, true);
register(vfx.root, 'Qi VFX', 'Ep4_Qi_Lightning_VFX');
register(camera, 'Camera', 'Carry My Bags Ep4');

// ---------------------------------------------------------------------------
// Capture All 60fps Frames!
// ---------------------------------------------------------------------------
const ctx = { scene, camera, sets, setRefs, chars, props, vfx, lights };
const shotStartSet = new Set(timing.shots.map((s) => s.frame));
const visible = new Array(items.length).fill(false);
const pos = new T.Vector3();
const q = new T.Quaternion();
const sc = new T.Vector3();

let prevCamPos = null;
let camPops = 0;
let maxMidShotDelta = 0;
const speakerFrames = { hero_hunter: 0, hunter_leader: 0, guild_boss: 0, enforcer_kael: 0, chairman: 0, master_tom: 0 };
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
  if (f > 0 && f % 2500 === 0) console.log(`[capture_ep4] ...captured ${f}/${totalFrames} frames`);
  const t = f / FPS;
  const fr = evaluateEp4Frame(ctx, t, f, timing);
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

for (const d of data.objects) delete d._worldRoot;

const missingDual = [...allDualNames].filter(
  (n) =>
    !fs.existsSync(path.join(EP4_PROJ_DIR, 'assets', 'textures', 'faces', 'dual', `${n}.png`)) &&
    !fs.existsSync(path.join(REPO_DIR, 'assets', 'textures', 'faces', 'dual', `${n}.png`)),
);
if (missingDual.length) throw Error(`Missing dual-face PNGs: ${missingDual.join(', ')}`);

const outCache = path.join(EP4_PROJ_DIR, 'blender', 'cache');
fs.mkdirSync(outCache, { recursive: true });
const outPath = path.join(outCache, 'cut.json');
fs.writeFileSync(outPath, JSON.stringify(data));
console.log(`[capture_ep4] Captured ${totalFrames} frames @ ${FPS}fps | ${items.length} nodes | ${Object.keys(data.materials).length} materials`);
console.log(`[LIP-SYNC AUDIT] Quoted speaker lip-sync active frames (0 during narration!):`, speakerFrames);
console.log(`[DUAL FACE AUDIT] ${allDualNames.size} unique dual-layer sprites verified on disk (0 missing)`);
console.log(`[CONTINUITY AUDIT] max continuous cam delta=${maxMidShotDelta.toFixed(3)}u | clean camera cuts=${data.camCuts.length} (incl. ${camPops} sub-cuts)`);
console.log(`[capture_ep4] Wrote ${outPath} (${(fs.statSync(outPath).size / 1e6).toFixed(2)} MB)`);
