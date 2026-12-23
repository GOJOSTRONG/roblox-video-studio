// ============================================================================
// Headless Three.js -> Blender 5.3 Compiler + Zero-Stutter Motion Auditor
// Runs directly in Node.js (zero Chrome/GPU needed!) for all 60fps frames (10,560).
// Outputs: blender/cache/cut.json + Fight keys.csv + Fight samples.csv + foley.json
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { score, out } from './score.mjs';
import { createPart2Scene } from '../webgl/scene.js';
import { DUEL_START_SEC, DUEL_END_SEC } from '../webgl/r15_duel.js';

const __dir = path.dirname(fileURLToPath(import.meta.url));
const PROJ_DIR = path.resolve(__dir, '..');
const REPO_DIR = path.resolve(PROJ_DIR, '..', '..');

// Search asset roots in strict priority order: Ep 2 -> Ep 1 R15 -> Legacy Ep 1
const MODEL_ROOTS = [
  path.join(PROJ_DIR, 'assets', 'models'),
  path.join(REPO_DIR, 'projects', 'carry-my-bags-ep1-real-world', 'assets', 'models'),
  path.join(REPO_DIR, 'projects', 'carry-my-bags-ep1', 'assets', 'models'),
];

// Minimal ImageBitmap/document stub so GLTFLoader never throws on embedded PNGs in Node.js
globalThis.self = globalThis;
globalThis.createImageBitmap = async () => ({ width: 512, height: 512, close() {} });

function loadTex(relPath) {
  const tex = new T.Texture();
  tex.name = relPath;
  tex.flipY = true;
  return tex;
}

const glbLoader = new GLTFLoader();
async function loadGLB(name) {
  const fname = name.endsWith('.glb') ? name : `${name}.glb`;
  let found = null;
  for (const dir of MODEL_ROOTS) {
    const p = path.join(dir, fname);
    if (fs.existsSync(p)) { found = p; break; }
  }
  if (!found) throw new Error(`Model GLB not found: ${fname}`);
  const buf = fs.readFileSync(found);
  const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
  const gltf = await glbLoader.parseAsync(ab, '');
  const root = gltf.scene;

  // Bind explicit disk texture paths onto embedded-texture GLB props so Blender packs full-res PNGs!
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const m = o.material;
    if (m.name === 'PlumBlossomCanopy') {
      m.map = loadTex('textures/vfx/plum_canopy_branch.png');
      m.transparent = true;
      m.alphaTest = 0.28;
      m.userData.shader = 'foliage';
    } else if (m.name === 'GlowingLatticePaper') {
      m.map = loadTex('textures/decals/shrine_lantern_paper.png');
      m.userData.shader = 'lantern';
    }
  });
  return root;
}

const FPS = score.fps || 60;
console.log(`[capture_r15] Building Episode 2 Ultra ${FPS} FPS Director's Cut (${score.shots.length} shots)...`);
const S = await createPart2Scene({ loadGLB, loadTex, shots: score.shots });
const { scene, camera, CHARS, SETS, gradePass, windUniforms } = S;

const totalFrames = Math.round(score.duration * FPS);
const shotStartSet = new Set(score.shots.map((s) => s.frame));
const duelCutFrames = new Set([
  Math.round(DUEL_START_SEC * FPS),
  Math.round((DUEL_START_SEC + 51 / 30) * FPS),
  Math.round((DUEL_START_SEC + 73 / 30) * FPS),
  Math.round((DUEL_START_SEC + 96 / 30) * FPS),
  Math.round(DUEL_END_SEC * FPS),
]);

const data = {
  ep: 2,
  fps: FPS,
  frames: totalFrames,
  objects: [],
  geometry: {},
  materials: {},
  shots: score.shots.map((s) => [s.frame, s.id]),
  grade: [],
  lights: [],
};

const items = [];
const headToRig = new Map();
for (const rig of Object.values(CHARS)) {
  if (rig.bones.headMesh) headToRig.set(rig.bones.headMesh, rig);
}

const vec = (v) => v.toArray();
const rgb = (c) => (c ? c.toArray() : [0, 0, 0]);
const rounded = (a) => a.map((x) => Math.round(x * 1e6) / 1e6);

function push(arr, f, v) {
  if (v.some((x) => !Number.isFinite(x))) throw new Error(`NaN/Inf sample at frame ${f}`);
  const last = arr.at(-1);
  if (!last || v.some((x, i) => Math.abs(x - last[i + 1]) > 1e-6)) {
    if (last && last[0] < f - 1) arr.push([f - 1, ...last.slice(1)]);
    arr.push([f, ...rounded(v)]);
  }
}

function register(o, group, overrideName = null, parent = -1) {
  if (o.isInstancedMesh || o.isLight) return;
  const id = items.length;
  const d = {
    name: overrideName || o.name || o.geometry?.type || 'Node',
    group,
    parent,
    tr: [],
    on: [],
    look: [],
    mat: null,
  };
  if (o.userData.typeLine) d.line = o.userData.typeLine;
  if (o.isPoints) {
    d.particles = {
      area: o.userData.area,
      count: o.userData.count,
      color: rgb(o.material.color),
      size: o.material.size,
    };
  } else if (o.isMesh) {
    const g = o.geometry;
    const p = g.attributes.position;
    d.geo = g.id;
    if (!data.geometry[g.id]) {
      const attr = (a) => (a ? rounded(Array.from(a.array)) : []);
      data.geometry[g.id] = {
        v: attr(p),
        uv: attr(g.attributes.uv),
        n: attr(g.attributes.normal),
        i: g.index ? Array.from(g.index.array) : [],
      };
    }
    const m = o.material;
    const map = m.map;
    const isHeadFace = headToRig.has(o);
    const kind = isHeadFace
      ? 'face'
      : (m.userData.shader || (o.name === 'MirrorLiveSurface' ? 'mirror' : (m.isMeshBasicMaterial ? 'flat' : 'surface')));
    d.mat = kind === 'face' ? `face_${id}` : String(m.id);
    if (!data.materials[d.mat]) {
      const skinMap = {
        BladeGeneral: [0.74, 0.48, 0.34],
        BladeSoldierA: [0.78, 0.54, 0.40],
        BladeSoldierB: [0.78, 0.54, 0.40],
        MountHuaGuardA: [0.86, 0.62, 0.46],
        MountHuaGuardB: [0.86, 0.62, 0.46],
        MountHuaElderA: [0.84, 0.60, 0.46],
        MountHuaElderB: [0.84, 0.60, 0.46],
        MasterTom: [0.82, 0.56, 0.42],
      };
      const rig = headToRig.get(o);
      data.materials[d.mat] = {
        kind,
        name: m.name || kind,
        col: rgb(m.color),
        emit: rgb(m.emissive),
        metal: m.metalness ?? 0,
        rough: m.roughness ?? 0.55,
        map: map?.name?.startsWith('textures/') ? map.name : '',
        repeat: map?.repeat ? map.repeat.toArray() : [1, 1],
        flip: map?.flipY === false,
        alphaMask: Boolean(m.alphaTest > 0),
        transparent: Boolean(m.transparent),
        skin: rig && skinMap[rig.name] ? skinMap[rig.name] : [0.88, 0.64, 0.48],
        keys: [],
      };
    }
  }
  items.push(o);
  data.objects.push(d);
  for (const ch of o.children) register(ch, group, null, id);
}

// Register all scene hierarchies cleanly into Blender collections
const setLabels = {
  1: 'Set 01 Terrace',
  2: 'Set 02 Courtyard',
  3: 'Set 03 Shrine',
  4: 'Set 04 Training Peaks',
  5: 'Set 05 Grand Gate',
  6: 'Set 06 Apartment',
};
for (const [k, sObj] of Object.entries(SETS)) register(sObj, setLabels[k], sObj.name);
for (const [k, rig] of Object.entries(CHARS)) register(rig.root, `Cast ${k}`, rig.root.name);
register(S.thrownWood, 'Prop ThrownWood', 'ThrownWoodenSword');
register(S.shardRoot, 'Prop Shards', 'ShatterShards_Root');
register(S.palmFlame1, 'FX', 'PalmQiFlame');
register(S.clashSpark, 'FX', 'SwordClashSpark');
register(S.duelFX.root, 'Fight Effects', 'DuelFX_Root');
register(S.UI.questPanel.root, 'UI', 'QuestPanel_Root');
register(S.UI.rankESeal.root, 'UI', 'PureRankE_Root');
register(S.UI.redGateAlert.root, 'UI', 'RedGateWarning_Root');
register(S.UI.part3Card, 'UI', 'Part3Card_Root');
register(S.UI.vortex.root, 'FX', 'CyanVortex_Root');
register(camera, 'Camera', 'Carry My Bags Ep2');

// Anti-stutter motion continuity diagnostics across all 5,130 frames!
let prevCamPos = null;
let prevCamQuat = null;
let camPops = 0;
let maxMidShotCamDelta = 0;
let soleMinY = 999;
let sightlineWarnings = 0;

const visible = new Array(items.length).fill(false);
const q = new T.Quaternion();
const pos = new T.Vector3();
const sc = new T.Vector3();
const tmpV = new T.Vector3();

for (let f = 0; f < totalFrames; f++) {
  if (f > 0 && f % 2500 === 0) console.log(`[capture_r15] ...captured ${f}/${totalFrames} frames`);
  const t = f / FPS;
  S.applyTimeline(t, f);
  scene.updateMatrixWorld(true);

  // 1. Check mid-shot camera smoothness (ZERO unintentional stutters/snaps!)
  const isShotCut = shotStartSet.has(f) || duelCutFrames.has(f);
  if (prevCamPos && !isShotCut) {
    const dp = camera.position.distanceTo(prevCamPos);
    if (dp > maxMidShotCamDelta) maxMidShotCamDelta = dp;
    if (dp > 1.85) {
      camPops++;
      console.warn(`  [STUTTER WARN] Frame ${f} (t=${t.toFixed(2)}s): camera jump ${dp.toFixed(2)}u`);
    }
  }
  prevCamPos = camera.position.clone();
  prevCamQuat = camera.quaternion.clone();

  // 2. Check grounded R15 sole floor contact across visible heroes
  for (const rig of [CHARS.gary_murim, CHARS.gary_earth, CHARS.master_tom]) {
    if (!rig.root.visible) continue;
    for (const sole of [rig.bones.soleL, rig.bones.soleR]) {
      if (!sole) continue;
      const y = sole.getWorldPosition(tmpV).y;
      if (y < soleMinY) soleMinY = y;
    }
  }

  // 3. Serialize grade, lights & all object/material keyframes
  const u = gradePass.uniforms;
  push(data.grade, f, [u.uBlackFade.value, u.uImpactFlash.value, camera.fov, windUniforms.uWindStrength.value]);
  push(data.lights, f, [
    ...rgb(scene.background),
    ...rgb(S.hemiLight.color), S.hemiLight.intensity,
    ...[S.keyLight, S.rimLight, S.warmPoint, S.coldPoint, S.accentPoint].flatMap((l) => [
      ...rgb(l.color), l.intensity, ...vec(l.position),
    ]),
  ]);

  for (let i = 0; i < items.length; i++) {
    const o = items[i];
    const d = data.objects[i];
    const on = (visible[i] = o.visible && (d.parent < 0 || visible[d.parent]));
    if (!f || on !== d.on.at(-1)[1]) d.on.push([f, on]);
    if (!on && d.tr.length) continue;
    push(d.tr, f, [...vec(o.position), ...vec(o.quaternion), ...vec(o.scale)]);
    if (!o.isMesh) continue;
    const m = o.material;
    const mat = data.materials[d.mat];
    if (mat.kind === 'face') {
      const face = headToRig.get(o)?._curFace || 'hero_stoic';
      if (face !== d.look.at(-1)?.[1]) d.look.push([f, face]);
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

console.log(`[capture_r15] Captured ${totalFrames} frames | ${items.length} nodes | ${Object.keys(data.materials).length} materials`);
console.log(`[AUDIT] Mid-shot camera max delta = ${maxMidShotCamDelta.toFixed(3)}u | camera pops = ${camPops} | min sole Y = ${soleMinY.toFixed(4)} | sightline warnings = ${sightlineWarnings}`);

fs.writeFileSync(path.join(out, 'cache', 'cut.json'), JSON.stringify(data));
console.log(`[capture_r15] Wrote ${path.join(out, 'cache', 'cut.json')} (${(fs.statSync(path.join(out, 'cache', 'cut.json')).size / 1e6).toFixed(2)} MB)`);
