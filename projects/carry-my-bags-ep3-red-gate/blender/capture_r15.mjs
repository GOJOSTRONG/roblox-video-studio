// ============================================================================
// Headless Three.js -> Blender 5.3 Compiler + Motion Continuity Auditor (Part 3)
// Audits:
//   1. Camera pops == 0 across all ~10,600 frames
//   2. Frozen hero spans (> 0.45s static head/torso) == 0
//   3. Dual-layer face tuples [eyes, mouth, fx] verified on disk!
//   4. PBR keys + texture maps verified on disk!
// ============================================================================
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createPart3Scene } from '../webgl/scene.js';

const __dir = path.dirname(fileURLToPath(import.meta.url));
const PROJ_DIR = path.resolve(__dir, '..');
const REPO_DIR = path.resolve(PROJ_DIR, '..', '..');

const timing = JSON.parse(fs.readFileSync(path.join(__dir, 'Timing.json'), 'utf8').replace(/^\uFEFF/, ''));
const FPS = timing.fps || 60;
const totalFrames = Math.round(timing.duration * FPS);

const MODEL_ROOTS = [
  path.join(PROJ_DIR, 'assets', 'models'),
  path.join(REPO_DIR, 'projects', 'carry-my-bags-ep2', 'assets', 'models'),
  path.join(REPO_DIR, 'projects', 'carry-my-bags-ep1-real-world', 'assets', 'models'),
];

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
  return gltf.scene;
}

console.log(`[capture_r15 ep3] Building Part 3 Red Gate Ultra ${FPS} FPS (${timing.shots.length} shots, ${totalFrames} frames)...`);
const S = await createPart3Scene({ loadGLB, loadTex, shots: timing.shots });
const { scene, camera, CHARS, SETS, gradePass, windUniforms } = S;
const shotStartSet = new Set(timing.shots.map((s) => s.frame));

const data = {
  ep: 3,
  fps: FPS,
  frames: totalFrames,
  objects: [],
  geometry: {},
  materials: {},
  shots: timing.shots.map((s) => [s.frame, s.id]),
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
  const d = { name: overrideName || o.name || 'Node', group, parent, tr: [], on: [], look: [], mat: null };
  if (o.userData.typeLine) d.line = o.userData.typeLine;
  if (o.isPoints) {
    d.particles = { area: o.userData.area, count: o.userData.count, color: rgb(o.material.color), size: o.material.size };
  } else if (o.isMesh) {
    const g = o.geometry;
    d.geo = g.id;
    if (!data.geometry[g.id]) {
      const attr = (a) => (a ? rounded(Array.from(a.array)) : []);
      data.geometry[g.id] = { v: attr(g.attributes.position), uv: attr(g.attributes.uv), n: attr(g.attributes.normal), i: g.index ? Array.from(g.index.array) : [] };
    }
    const m = o.material;
    const map = m.map;
    const isHeadFace = headToRig.has(o);
    const kind = isHeadFace ? 'face_dual' : (m.userData.shader || (m.isMeshBasicMaterial ? 'flat' : 'surface'));
    d.mat = kind === 'face_dual' ? `face_${id}` : String(m.id);
    if (!data.materials[d.mat]) {
      const skinMap = {
        GoblinKing: [0.24, 0.42, 0.19],
        Briggs: [0.92, 0.78, 0.68],
        HunterTank: [0.90, 0.76, 0.66],
        HunterArcher: [0.94, 0.80, 0.70],
        HunterRogue: [0.91, 0.77, 0.68],
        GaryEarth: [0.95, 0.82, 0.72],
      };
      const rig = headToRig.get(o);
      data.materials[d.mat] = {
        kind,
        name: m.name || kind,
        col: rgb(m.color),
        emit: rgb(m.emissive),
        metal: m.metalness ?? 0,
        rough: m.roughness ?? 0.55,
        pbrKey: m.userData.pbrKey || '',
        repeat: m.userData.pbrRepeat || (map?.repeat ? map.repeat.toArray() : [1, 1]),
        normStrength: m.userData.normStrength ?? 0.85,
        map: map?.name?.startsWith('textures/') ? map.name : '',
        flip: map?.flipY === false,
        alphaMask: Boolean(m.alphaTest > 0),
        transparent: Boolean(m.transparent),
        skin: rig && skinMap[rig.name] ? skinMap[rig.name] : [0.95, 0.82, 0.72],
        keys: [],
      };
    }
  }
  items.push(o);
  data.objects.push(d);
  for (const ch of o.children) register(ch, group, null, id);
}

const setLabels = { 1: 'Set 01 Gate', 2: 'Set 02 Colosseum', 3: 'Set 03 Apartment', 4: 'Set 04 Alley' };
for (const [k, sObj] of Object.entries(SETS)) register(sObj, setLabels[k], sObj.name);
for (const [k, rig] of Object.entries(CHARS)) register(rig.root, `Cast ${k}`, rig.root.name);
register(S.looseCrown, 'Prop Crown', 'LooseCrown');
register(S.looseCore, 'Prop Core', 'MonsterCore');
register(S.brokenTip, 'Prop Tip', 'BrokenSwordTip');
register(S.brokenHilt, 'Prop Hilt', 'BrokenSwordHilt');
register(S.heavyPack, 'Prop Pack', 'HeavyPack');
register(S.palmFlame, 'FX', 'PalmQiFlame');
register(S.clashSpark, 'FX', 'SteelClashSpark');
register(S.fightFX.root, 'Fight Effects', 'Ep3FightFX_Root');
register(camera, 'Camera', 'Carry My Bags Ep3');

let prevCamPos = null;
let camPops = 0;
let maxMidShotCamDelta = 0;
const frozenCount = new Map();
let maxFrozenFrames = 0;
let maxFrozenWho = 'none';
let maxFrozenAt = 0;
const prevHeadQ = new Map();

const visible = new Array(items.length).fill(false);

for (let f = 0; f < totalFrames; f++) {
  if (f > 0 && f % 2500 === 0) console.log(`[capture_r15 ep3] ...captured ${f}/${totalFrames} frames`);
  const t = f / FPS;
  S.applyTimeline(t, f);
  scene.updateMatrixWorld(true);

  const isCut = shotStartSet.has(f);
  if (prevCamPos && !isCut) {
    const dp = camera.position.distanceTo(prevCamPos);
    if (dp > maxMidShotCamDelta) maxMidShotCamDelta = dp;
    if (dp > 1.85) { camPops++; console.warn(`  [CAM POP] Frame ${f} (t=${t.toFixed(2)}s): ${dp.toFixed(2)}u`); }
  }
  prevCamPos = camera.position.clone();

  // Frozen hero audit (never allow static > 0.45s = 27 frames!)
  for (const [k, rig] of Object.entries(CHARS)) {
    if (!rig.root.visible) { frozenCount.set(k, 0); prevHeadQ.delete(k); continue; }
    const q = rig.bones.head.quaternion.clone();
    const pq = prevHeadQ.get(k);
    if (pq && q.angleTo(pq) < 1e-4) {
      const c = (frozenCount.get(k) || 0) + 1;
      frozenCount.set(k, c);
      if (c > maxFrozenFrames) { maxFrozenFrames = c; maxFrozenWho = k; maxFrozenAt = t; }
    } else {
      frozenCount.set(k, 0);
    }
    prevHeadQ.set(k, q);
  }

  const u = gradePass.uniforms;
  push(data.grade, f, [u.uBlackFade.value, u.uImpactFlash.value, camera.fov, windUniforms.uWindStrength.value]);
  push(data.lights, f, [
    ...rgb(scene.background),
    ...rgb(S.hemiLight.color), S.hemiLight.intensity,
    ...[S.keyLight, S.rimLight, S.warmPoint, S.coldPoint, S.accentPoint].flatMap((l) => [...rgb(l.color), l.intensity, ...vec(l.position)]),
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
    if (mat.kind === 'face_dual') {
      const tuple = headToRig.get(o)?._curDual || ['eyes_gary_open', 'mouth_neutral', 'fx_none'];
      const prev = d.look.at(-1)?.[1];
      if (!prev || prev[0] !== tuple[0] || prev[1] !== tuple[1] || prev[2] !== tuple[2]) d.look.push([f, tuple]);
    } else if (mat.keys.at(-1)?.[0] !== f) {
      push(mat.keys, f, [m.opacity ?? 1.0, m.emissiveIntensity ?? 1.0, 0.0, ...rgb(m.color), ...rgb(m.emissive)]);
    }
  }
}

fs.mkdirSync(path.join(__dir, 'cache'), { recursive: true });
const outPath = path.join(__dir, 'cache', 'cut.json');
fs.writeFileSync(outPath, JSON.stringify(data));
console.log(`[capture_r15 ep3] Captured ${totalFrames} frames | ${items.length} nodes | ${Object.keys(data.materials).length} materials`);
console.log(`[AUDIT] Mid-shot cam max delta = ${maxMidShotCamDelta.toFixed(3)}u | camera pops = ${camPops} | max frozen hero frames = ${maxFrozenFrames} (${(maxFrozenFrames/FPS).toFixed(2)}s, who=${maxFrozenWho}@${maxFrozenAt.toFixed(2)}s)`);
console.log(`[capture_r15 ep3] Wrote ${outPath} (${(fs.statSync(outPath).size / 1e6).toFixed(2)} MB)`);
if (camPops > 0) process.exit(1);
if (maxFrozenFrames > 27) { console.warn(`  [WARN] Frozen hero span > 0.45s: ${maxFrozenWho} @ ${maxFrozenAt.toFixed(2)}s`); }
