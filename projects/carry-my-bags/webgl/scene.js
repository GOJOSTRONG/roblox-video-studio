// ============================================================================
// 'Carry My Bags (Part 1)' — High-Quality 56-Shot Expanded 4-Pillar Engine
// (44 Base Shots + 6 Visual Insert Scenes A-F, 252 Action Keys, 235 Reactions)
//
// Features:
//   - Native 1080x1920 3D support (`glscale=1.0`), 1024x1024 PCFSoftShadowMap
//     dynamically centered on active subject, ACESFilmicToneMapping, restrained
//     0.35x UnrealBloomPass (zero glare whiteout!), dual-layer AO.
//   - Live WebGLRenderTarget planar reflection for Scene 06C Bronze Mirror
//     (accurate horizontal handedness & real-time pose match!).
//   - Rebuilt 4.40x5.60 GameCapsule with real hollow 4-bar glass aperture &
//     parented 0.80-scale sleeper (zero arm/head/lid clipping!).
//   - Restored full-scale ToweringMonster (Torso Y=3.40, 4 separated eyes,
//     pale fangs, dark empty chest socket after ejection, exact ground fall).
//   - Exact 2-frame B&W manga impact art on f2768-2769 (11C) & f3490-3491 (13D).
//   - Beloved Active-Word Karaoke Captions (cat-king / blind-prince style)
//     with clean clause splits, yellow/crimson active-word pop & zero 14D bleed.
//   - 100% pure function of absolute time `t` (deterministic across 20 shards!).
// ============================================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import {
  CinematicGradeAOShader,
  createFlameAuraMaterial,
  applyClothWind,
} from './shaders.js';
import {
  PBRMaterialLibrary,
  buildAllSets,
  updateParticles,
} from './sets.js';

const W = 1080, H = 1920;
const params = new URLSearchParams(location.search);
const GLSCALE = Math.max(0.45, Math.min(1.0, parseFloat(params.get('glscale') || '1.0')));
const GL_W = Math.round(W * GLSCALE);
const GL_H = Math.round(H * GLSCALE);

const outCanvas = document.getElementById('out');
outCanvas.width = W;
outCanvas.height = H;
const ctx = outCanvas.getContext('2d');

const glCanvas = document.createElement('canvas');
glCanvas.width = GL_W;
glCanvas.height = GL_H;

const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true });
renderer.setSize(GL_W, GL_H, false);
renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1018);
scene.fog = new THREE.FogExp2(0x0b1018, 0.018);

const camera = new THREE.PerspectiveCamera(54, W / H, 0.1, 160);

const composer = new EffectComposer(renderer);
composer.setSize(GL_W, GL_H);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(Math.floor(GL_W * 0.35), Math.floor(GL_H * 0.35)),
  0.30, 0.34, 0.94,
);
composer.addPass(bloomPass);
const gradePass = new ShaderPass(CinematicGradeAOShader);
gradePass.uniforms.uResolution.value.set(GL_W, GL_H);
composer.addPass(gradePass);
composer.addPass(new OutputPass());

// Live planar reflection target for Shot 06C Bronze Mirror!
const mirrorRT = new THREE.WebGLRenderTarget(512, 512, {
  minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
  format: THREE.RGBAFormat,
});
const mirrorCamera = new THREE.PerspectiveCamera(42, 1.0, 0.25, 45);
let mirrorSurfaceMesh = null;
let needMirrorPass = false;

// High-Resolution 3-Point Warm/Cold Split Lighting Rig
const hemiLight = new THREE.HemisphereLight(0x9ab8e0, 0x262a36, 0.88);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xdceaff, 1.90);
keyLight.position.set(6, 15, 10);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 1.0;
keyLight.shadow.camera.far = 48;
const SBOX = 12;
keyLight.shadow.camera.left = -SBOX;
keyLight.shadow.camera.right = SBOX;
keyLight.shadow.camera.top = SBOX;
keyLight.shadow.camera.bottom = -SBOX;
keyLight.shadow.bias = -0.0008;
scene.add(keyLight);
scene.add(keyLight.target);

const rimLight = new THREE.DirectionalLight(0x62c4ff, 1.15);
rimLight.position.set(-7, 9, -9);
scene.add(rimLight);

const warmPoint = new THREE.PointLight(0xff7824, 0.0, 26, 1.5);
scene.add(warmPoint);
const coldPoint = new THREE.PointLight(0x38c2ff, 0.0, 26, 1.5);
scene.add(coldPoint);
const accentPoint = new THREE.PointLight(0xffffff, 0.0, 22, 1.5);
scene.add(accentPoint);

// Exact Animation Curves (direction.md: 3u^2 - 2u^3 deliberate, u^3 contact accel, 1-(1-u)^3 fast recovery)
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeIn = (t) => { const c = clamp01(t); return c * c * c; };
const segU = (t, t0, t1) => clamp01((t - t0) / Math.max(0.001, t1 - t0));
const snap = (t, t0, dur) => easeOut(clamp01((t - t0) / Math.max(0.015, dur)));
const snapIn = (t, t0, dur) => easeIn(clamp01((t - t0) / Math.max(0.015, dur)));
const snapInOut = (t, t0, dur) => smooth(clamp01((t - t0) / Math.max(0.015, dur)));
const pulse = (t, tc, width) => Math.exp(-Math.pow((t - tc) / Math.max(0.015, width), 2));

function setCamFOV(fov) {
  if (Math.abs(camera.fov - fov) > 0.01) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
}

// Grounded walk stride with planted sole & minimal vertical hop (direction.md: measured steps!)
function applyWalkStride(rig, t, freq = 8.5, amp = 0.48, baseY = 0, lean = 0.08) {
  const s = Math.sin(t * freq);
  rig.legL.rotation.x = s * amp;
  rig.legR.rotation.x = -s * amp;
  rig.armL.rotation.x = -s * amp * 0.68;
  rig.armR.rotation.x = s * amp * 0.68;
  rig.root.position.y = baseY + Math.abs(s) * 0.08;
  rig.torso.rotation.x = lean + Math.abs(s) * 0.03;
  // Counter-rotate shoulders subtly while head stays level!
  rig.torso.rotation.y = -s * 0.09;
  rig.head.rotation.y = s * 0.07;
}

// Exact 2-frame B&W impact flash helper (f0=1.0 normal B&W, f1=2.0 inverted B&W, f2+=0.0 color)
function evalTwoFrameImpact(t, impactTime) {
  const fCur = Math.round(t * 30);
  const fImp = Math.ceil(impactTime * 30 - 1e-4);
  if (fCur === fImp) return 1.0;
  if (fCur === fImp + 1) return 2.0;
  return 0.0;
}

// ============================================================================
// ASSET LOADER & RIG INSPECTOR
// ============================================================================
const texLoader = new THREE.TextureLoader();
const gltfLoader = new GLTFLoader();
const pbrLib = new PBRMaterialLibrary(texLoader);
const MODELS_BASE = '/projects/carry-my-bags/assets/models';
const FACES_BASE = '/projects/carry-my-bags/assets/textures/faces';

function loadGLB(name) {
  return new Promise((resolve, reject) => {
    gltfLoader.load(`${MODELS_BASE}/${name}.glb`, (gltf) => {
      const root = gltf.scene;
      root.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      resolve(root);
    }, undefined, reject);
  });
}

function makeSkinFaceTexture(img, skinHex = '#ecc6aa') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = skinHex; g.fillRect(0, 0, 512, 512);
  g.drawImage(img, 0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.needsUpdate = true;
  return t;
}

const faceCache = new Map();
function loadFaceImg(fname) {
  return new Promise((resolve, reject) => {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img); img.onerror = reject;
    img.src = `${FACES_BASE}/${fname}.png`;
  });
}

function getRigParts(root) {
  const parts = { root, torsoBaseY: 2.0 };
  root.traverse((o) => {
    if (o.name.endsWith('_Torso')) { parts.torso = o; parts.torsoBaseY = o.position.y; }
    else if (o.name.endsWith('_Head')) parts.head = o;
    else if (o.name.endsWith('_HeadMesh')) parts.headMesh = o;
    else if (o.name.endsWith('_Arm_L')) parts.armL = o;
    else if (o.name.endsWith('_Arm_R')) parts.armR = o;
    else if (o.name.endsWith('_Leg_L')) parts.legL = o;
    else if (o.name.endsWith('_Leg_R')) parts.legR = o;
    else if (o.name.endsWith('_HandSocket_L')) parts.handL = o;
    else if (o.name.endsWith('_HandSocket_R')) parts.handR = o;
    else if (o.name.endsWith('_Jaw')) parts.jaw = o;
    else if (o.name.endsWith('_Pauldron_L')) parts.pauldronL = o;
    else if (o.name.endsWith('_LooseStrapPivot')) parts.looseStrap = o;
    else if (o.name.endsWith('_SashPivot')) parts.sashPivot = o;
    else if (o.name.endsWith('_ChestCore')) parts.chestCore = o;
    else if (o.name.endsWith('_Gaunt_L')) parts.gauntL = o;
    else if (o.name.endsWith('_Gaunt_R')) parts.gauntR = o;
    else if (o.name.endsWith('_StrapBuckle')) parts.strapBuckle = o;
    else if (o.name.endsWith('_Stitch_0')) parts.stitch0 = o;
    else if (o.name.endsWith('_Stitch_1')) parts.stitch1 = o;
  });
  return parts;
}

function setCharFace(parts, faceKey) {
  if (!parts || !parts.headMesh || !faceCache.has(faceKey)) return;
  if (parts._curFace === faceKey) return;
  parts._curFace = faceKey;
  parts.headMesh.material = parts.headMesh.material.clone();
  parts.headMesh.material.map = faceCache.get(faceKey);
  parts.headMesh.material.needsUpdate = true;
}

function resetPose(p) {
  if (!p) return;
  if (p.root.parent !== scene) scene.add(p.root);
  p.root.visible = false;
  p.root.position.set(0, 0, 0);
  p.root.rotation.set(0, 0, 0);
  p.root.scale.set(1, 1, 1);
  if (p.torso) { p.torso.position.set(0, p.torsoBaseY, 0); p.torso.rotation.set(0, 0, 0); }
  if (p.head)  { p.head.rotation.set(0, 0, 0); }
  if (p.armL)  { p.armL.rotation.set(0, 0, 0); }
  if (p.armR)  { p.armR.rotation.set(0, 0, 0); }
  if (p.legL)  { p.legL.rotation.set(0, 0, 0); }
  if (p.legR)  { p.legR.rotation.set(0, 0, 0); }
  if (p.jaw)   { p.jaw.rotation.set(0, 0, 0); }
  if (p.pauldronL) { p.pauldronL.rotation.set(0, 0, 0); p.pauldronL.scale.set(1, 1, 1); }
  if (p.looseStrap) { p.looseStrap.rotation.set(0, 0, 0); }
  if (p.sashPivot) { p.sashPivot.rotation.set(0, 0, 0); }
  if (p.chestCore) { p.chestCore.visible = true; }
  if (p.gauntL && p.gauntL.material) p.gauntL.material.color.setHex(0xffffff);
  if (p.gauntR && p.gauntR.material) p.gauntR.material.color.setHex(0xffffff);
}

function addContactShadow(parent, radius = 1.15) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)'); grad.addColorStop(0.65, 'rgba(0,0,0,0.28)'); grad.addColorStop(1, 'rgba(0,0,0,0.0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI * 0.5; m.position.y = 0.02; m.name = 'ContactShadow'; m.userData.ignoreSightline = true;
  parent.add(m);
  return m;
}

// ============================================================================
// GLOBAL STATE
// ============================================================================
let AUDIO_META = null;
let SEG_MAP = {};
let SETS = null, SHADERS = [], REFS = {};
const CHARS = {};
const PROPS = {};
const windUniforms = { uWindTime: { value: 0 }, uWindStrength: { value: 0.0 } };
let palmFlame1 = null, palmFlame2 = null, palmFlameMat = null;
let activeFocalTarget = new THREE.Vector3(0, 3.0, 0);
let activeSightIgnore = [];
let activeShotLabel = '';
const _tmpVec = new THREE.Vector3();

async function init() {
  try {
    const resp = await fetch('/projects/carry-my-bags/assets/audio/vo-words.json');
    AUDIO_META = await resp.json();
    SEG_MAP = {};
    for (const s of AUDIO_META.segments) SEG_MAP[s.id] = s;

    const faceNames = [
      'hero_tired', 'hero_stoic', 'hero_shock', 'hero_grit', 'hero_calm', 'hero_payback',
      'hero_closed', 'hero_flinch', 'hero_soften', 'hero_parted', 'hero_glance',
      'briggs_sneer', 'briggs_tremble', 'briggs_dread_shut',
      'bully_mock', 'boss_sneer', 'guard_scowl', 'captain_laugh', 'captain_horrified', 'captain_blink',
      'master_wise',
    ];
    const imgs = await Promise.all(faceNames.map(loadFaceImg));
    faceNames.forEach((fn, i) => faceCache.set(fn, makeSkinFaceTexture(imgs[i])));

    const built = buildAllSets(scene, texLoader, pbrLib);
    SETS = built.sets; SHADERS = built.animatedShaders; REFS = built.refs;

    const charList = [
      'hero_hunter', 'hero_martial', 'hunter_leader', 'hunter_bully',
      'employer_boss', 'noble_guard', 'red_master', 'enemy_captain', 'towering_monster',
    ];
    const loadedChars = await Promise.all(charList.map(loadGLB));
    charList.forEach((k, i) => {
      const root = loadedChars[i];
      const shMesh = addContactShadow(root, k === 'towering_monster' ? 3.8 : 1.12);
      scene.add(root);
      CHARS[k] = getRigParts(root);
      CHARS[k].contactShadow = shMesh;
      root.visible = false;
    });
    for (const [clN, srcN] of [['bully2', 'hunter_bully'], ['guard2', 'noble_guard'], ['guard3', 'noble_guard']]) {
      const cl = CHARS[srcN].root.clone(true);
      scene.add(cl); CHARS[clN] = getRigParts(cl); cl.visible = false;
    }

    // Apply vertex cloth wind to robes, sash ribbon, war cape & banners
    CHARS.hero_martial.root.traverse((o) => {
      if (o.isMesh && (o.name.includes('ClothSkirt') || o.name.includes('ClothBack') || o.name.includes('SashRibbon'))) {
        applyClothWind(o, windUniforms);
      }
      if (o.isMesh && (o.name.includes('Gaunt_L') || o.name.includes('Gaunt_R'))) {
        o.material = o.material.clone();
      }
    });
    CHARS.enemy_captain.root.traverse((o) => {
      if (o.isMesh && o.name.includes('ClothCape')) applyClothWind(o, windUniforms);
    });

    const propList = [
      'heavy_pack', 'stained_blade', 'game_capsule', 'bronze_mirror', 'split_boulder',
      'shatter_blade', 'war_banner', 'overturned_car', 'monster_core', 'phone_cam',
      'cave_meal_props', 'road_barrier',
    ];
    const loadedProps = await Promise.all(propList.map(loadGLB));
    propList.forEach((k, i) => { scene.add(loadedProps[i]); loadedProps[i].visible = false; PROPS[k] = loadedProps[i]; });

    // Apply PBR canvas weave onto HeavyPack body & scuffed steel onto GameCapsule base/walls!
    const canvasMat = pbrLib.get('pack_canvas', 2, 2, { nrm: 1.0, ao: 0.7 });
    PROPS.heavy_pack.traverse((o) => {
      if (o.isMesh && o.name === 'Body') o.material = canvasMat;
    });
    const capSteelMat = pbrLib.get('capsule_steel', 2, 2, { nrm: 0.85, roughness: 0.56, metalness: 0.62 });
    PROPS.game_capsule.traverse((o) => {
      if (o.isMesh && o.name === 'Base') o.material = capSteelMat;
      if (o.isMesh && o.name.includes('LidGlass')) {
        o.material = o.material.clone();
        o.material.transparent = true;
        o.material.opacity = 0.20;
        o.material.depthWrite = false;
      }
      if (o.isMesh && (o.name.includes('Glow') || o.name.includes('Gasket'))) {
        o.material = o.material.clone();
      }
    });

    // Attach live planar RenderTarget reflection disc directly onto BronzeMirror!
    const discGeo = new THREE.CircleGeometry(0.90, 32);
    const uvAttr = discGeo.attributes.uv;
    for (let i = 0; i < uvAttr.count; i++) uvAttr.setX(i, 1.0 - uvAttr.getX(i)); // exact horizontal mirror flip!
    const discMat = new THREE.MeshBasicMaterial({ map: mirrorRT.texture, color: 0xf4e4c4 });
    mirrorSurfaceMesh = new THREE.Mesh(discGeo, discMat);
    mirrorSurfaceMesh.position.set(0.0, 2.86, 0.03);
    mirrorSurfaceMesh.name = 'MirrorLiveSurface';
    PROPS.bronze_mirror.add(mirrorSurfaceMesh);

    PROPS.war_banner.traverse((o) => {
      if (o.isMesh && o.name.includes('ClothBanner')) applyClothWind(o, windUniforms);
    });
    // Give Captain's war sword crisp gleaming silver specular edge so 11B Held Steel pops against night sky!
    PROPS.shatter_blade.traverse((o) => {
      if (o.isMesh && (o.name.includes('IntactBody') || o.name.includes('IntactEdge') || o.name.includes('IntactTip') || o.name.startsWith('Shard_'))) {
        o.material = o.material.clone();
        o.material.color.setHex(0xeaf4ff);
        o.material.emissive.setHex(0x283c54);
        o.material.emissiveIntensity = 0.52;
        o.material.metalness = 0.84;
        o.material.roughness = 0.16;
      }
    });
    PROPS.war_banner2 = PROPS.war_banner.clone(true); scene.add(PROPS.war_banner2); PROPS.war_banner2.visible = false;
    PROPS.overturned_car2 = PROPS.overturned_car.clone(true); scene.add(PROPS.overturned_car2); PROPS.overturned_car2.visible = false;
    PROPS.phone_cam2 = PROPS.phone_cam.clone(true); scene.add(PROPS.phone_cam2); PROPS.phone_cam2.visible = false;

    // Sculpted hand-anchored multi-tongue flames (no goofy opaque floating cylinders!)
    palmFlameMat = createFlameAuraMaterial(0xffea9c, 0xff460a); SHADERS.push(palmFlameMat);
    palmFlame1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.34, 1.05, 16, 8, true), palmFlameMat);
    palmFlame2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.22, 0.72, 14, 6, true), palmFlameMat);
    palmFlame1.userData.ignoreSightline = true; palmFlame1.visible = false; scene.add(palmFlame1);
    palmFlame2.userData.ignoreSightline = true; palmFlame2.visible = false; scene.add(palmFlame2);

    window.SCENE_READY = true;
  } catch (e) {
    console.error(e); window.SCENE_ERROR = String(e.stack || e);
  }
}

function seg(id) { return SEG_MAP[id] || { start: 0, end: 1 }; }
function kw(name, fb) { return (AUDIO_META && AUDIO_META.keywords && AUDIO_META.keywords[name] !== undefined) ? AUDIO_META.keywords[name] : fb; }

function getSceneAt(t) {
  const list = AUDIO_META.scenes;
  for (let i = 0; i < list.length; i++) {
    const s = list[i];
    if (t >= s.start && (t < s.end || i === list.length - 1)) {
      const dur = Math.max(0.01, s.end - s.start);
      return { id: s.scene, start: s.start, end: s.end, dt: t - s.start, dur, u: clamp01((t - s.start) / dur) };
    }
  }
  const last = list[list.length - 1];
  return { id: last.scene, start: last.start, end: last.end, dt: 0, dur: 1, u: 1 };
}

function hideEverything() {
  for (const k of Object.keys(SETS)) SETS[k].visible = false;
  for (const k of Object.keys(CHARS)) {
    resetPose(CHARS[k]);
    if (CHARS[k].contactShadow) CHARS[k].contactShadow.visible = true;
  }
  for (const k of Object.keys(PROPS)) {
    PROPS[k].visible = false; PROPS[k].position.set(0, 0, 0); PROPS[k].rotation.set(0, 0, 0); PROPS[k].scale.set(1, 1, 1);
  }
  palmFlame1.visible = false; palmFlame2.visible = false;
  warmPoint.intensity = 0; coldPoint.intensity = 0; accentPoint.intensity = 0;
  gradePass.uniforms.uBlurAmount.value = 0; gradePass.uniforms.uImpactFlash.value = 0;
  gradePass.uniforms.uWhiteFade.value = 0; gradePass.uniforms.uBlackFade.value = 0;
  gradePass.uniforms.uWarmth.value = 0; gradePass.uniforms.uAOStrength.value = 0.28;
  gradePass.uniforms.uVignette.value = 0.26; bloomPass.strength = 0.30;
  windUniforms.uWindStrength.value = 0;
  activeSightIgnore = [];
  needMirrorPass = false;
  setCamFOV(54);
  camera.up.set(0, 1, 0);
  camera.rotation.set(0, 0, 0);
  if (REFS.sc1BootReflect) REFS.sc1BootReflect.visible = false;
  if (REFS.sc1SplashDrops) REFS.sc1SplashDrops.forEach((d) => { d.visible = false; });
  if (REFS.insertCDrop) REFS.insertCDrop.visible = false;
  if (REFS.sc12WindowShadow) REFS.sc12WindowShadow.material.opacity = 0;
  if (REFS.sc12FleeSil) REFS.sc12FleeSil.forEach((s) => { s.visible = false; });
  if (REFS.sc14FloorGlow) REFS.sc14FloorGlow.opacity = 0;
  if (REFS.sc3TileFlash1) REFS.sc3TileFlash1.opacity = 0;
  if (REFS.sc3TileFlash2) REFS.sc3TileFlash2.opacity = 0;
  if (REFS.sc8GlassShards) REFS.sc8GlassShards.forEach((s) => { s.visible = false; });
  if (REFS.sc9DustPuffs) REFS.sc9DustPuffs.forEach((p) => { p.visible = false; });
  if (REFS.sc10HeroArrow) REFS.sc10HeroArrow.visible = false;
  if (REFS.insertFGrain) REFS.insertFGrain.visible = false;
  if (REFS.insertFShadow) REFS.insertFShadow.material.opacity = 0;
}

function setCapsuleGlow(capProp, intensity) {
  capProp.traverse((o) => {
    if (o.isMesh && (o.name.includes('Glow') || o.name.includes('Gasket'))) {
      if (o.material && o.material.emissiveIntensity !== undefined) {
        o.material.emissiveIntensity = intensity;
      }
    }
  });
}

// ============================================================================
// FULL 56-SHOT EXPANDED TIMELINE (44 BASE SHOTS + 6 INSERTS A-F)
// ============================================================================
function applyTimeline(t) {
  hideEverything();
  const sc = getSceneAt(t);
  const { id, u } = sc;

  for (const m of SHADERS) { if (m.uniforms && m.uniforms.uTime) m.uniforms.uTime.value = t; }
  gradePass.uniforms.uTime.value = t;
  windUniforms.uWindTime.value = t;

  const hh = CHARS.hero_hunter, hm = CHARS.hero_martial, ld = CHARS.hunter_leader;
  const b1 = CHARS.hunter_bully, b2 = CHARS.bully2, boss = CHARS.employer_boss;
  const g1 = CHARS.noble_guard, g2 = CHARS.guard2, g3 = CHARS.guard3;
  const mast = CHARS.red_master, cap = CHARS.enemy_captain, mon = CHARS.towering_monster;
  const breath = Math.sin(t * 2.6) * 0.022;

  const aptCutTime = (AUDIO_META && AUDIO_META.apt_cut_time) ? AUDIO_META.apt_cut_time : (AUDIO_META.duration - 2.45);

  // --------------------------------------------------------------------------
  // SCENE 01: THE PACK (01A Puddle->Sneer · 01B Catch @(540,1020) · 01C + Insert A)
  // --------------------------------------------------------------------------
  if (id === 1) {
    SETS[1].visible = true;
    scene.background.setHex(0x0d1726); scene.fog.color.setHex(0x0e192a); scene.fog.density = 0.020;
    hemiLight.color.setHex(0x88b4e0); hemiLight.groundColor.setHex(0x1c2432); hemiLight.intensity = 0.88;
    keyLight.color.setHex(0xc4deff); keyLight.intensity = 1.95; keyLight.position.set(5, 14, 10);
    rimLight.color.setHex(0x42c2ff); rimLight.intensity = 1.45; rimLight.position.set(0, 7, -9);
    coldPoint.color.setHex(0x3ab8f5); coldPoint.intensity = 5.2; coldPoint.position.set(0, 4.4, -4.2);
    gradePass.uniforms.uWarmth.value = -0.42;
    updateParticles(REFS.sc1Mist, t, 'drift');

    const sLine = seg('s01_line'), sNar = seg('s01_nar');
    const throwT = sLine.end - 0.550;   // 2.650s
    const hitT   = throwT + 0.380;      // 3.030s
    const cut1CT = sNar.start + 1.100;  // 5.080s
    const insA0  = sc.end - 2.199;      // 9.400s (Insert A start)
    const insA1  = sc.end - 1.199;      // 10.400s (Insert A end)

    // Clean spacing: Briggs (+2.55, 0.35 in 01A -> steps slightly back/open for throw), Gary (0, 2.55), Bully (-2.85, -1.1)
    hh.root.visible = true; hh.root.position.set(0, 0, 2.55);
    ld.root.visible = true; ld.root.position.set(2.55, 0, -0.85); ld.root.rotation.y = -0.52;
    b1.root.visible = true; setCharFace(b1, 'bully_mock'); b1.root.position.set(-2.95, 0, -1.25); b1.root.rotation.y = 0.54;

    const bag = PROPS.heavy_pack; bag.visible = true; bag.scale.setScalar(0.82);
    const looseStrap = bag.getObjectByName('Pack_LooseStrap');
    if (looseStrap) looseStrap.rotation.set(0, 0, 0);

    // Puddle splash animation at 0.300s!
    REFS.sc1Puddle.uniforms.uSplashAge.value = t >= 0.300 ? (t - 0.300) : -1.0;

    if (t < throwT) {
      // SHOT 01A: Boot to sneer (0.000-2.650s)
      activeShotLabel = '01A';
      ld.root.position.set(2.55, 0, 0.35); ld.root.rotation.y = -0.32;
      setCharFace(ld, t >= kw('trash1', 0.664) - 0.05 ? 'briggs_sneer' : 'boss_sneer');
      // Boot descent (0..0.300s) -> root compression (0.300..0.467s) -> straightens (0.584s)
      const landU = segU(t, 0.000, 0.300);
      const liftY = (1 - easeIn(landU)) * 0.72;
      const comp = t >= 0.300 ? Math.sin(clamp01((t - 0.300) / 0.24) * Math.PI) * 0.14 : 0;
      ld.legR.rotation.x = -(1 - easeIn(landU)) * 0.42;
      ld.root.position.y = liftY - comp * 0.5;
      if (ld.torso) ld.torso.position.y = ld.torsoBaseY - comp;
      // Show upside-down boot reflection cleanly inside puddle before/during landing!
      REFS.sc1BootReflect.visible = t < 0.85;
      REFS.sc1BootReflect.position.set(2.55, -0.02 - liftY * 0.65, 0.35);
      // Water beads leave boot edge at +34ms (0.334s), fan outward!
      if (t >= 0.334 && t < 1.25) {
        const dtS = t - 0.334;
        for (const sp of REFS.sc1SplashDrops) {
          sp.visible = true;
          const r = 0.55 + sp.userData.spd * dtS;
          const y = Math.max(0.03, 0.08 + sp.userData.vy * dtS - 7.8 * dtS * dtS);
          sp.position.set(2.55 + Math.cos(sp.userData.ang) * r, y, 0.35 + Math.sin(sp.userData.ang) * r);
        }
      }
      // Gary flinches away from spray at 0.400s (+100ms)
      const sprayFl = t >= 0.400 ? Math.sin(clamp01((t - 0.400) / 0.45) * Math.PI) : 0;
      setCharFace(hh, sprayFl > 0.25 ? 'hero_flinch' : 'hero_tired');
      hh.head.rotation.y = -sprayFl * 0.28; hh.torso.rotation.z = sprayFl * 0.08;
      // 0.45s before throw: Briggs winds rib cage back then lifts pack high for taut hold!
      const windU = snapInOut(t, throwT - 0.450, 0.380);
      ld.torso.rotation.y = lerp(0.0, -0.52, windU);
      ld.armR.rotation.x = lerp(-0.55, -2.55, windU);
      bag.position.set(lerp(1.75, 2.25, windU), lerp(2.10, 4.05, windU), lerp(0.75, -0.15, windU));
      bag.rotation.set(0, -0.35, lerp(0.05, -0.18, windU));
      if (looseStrap) looseStrap.rotation.x = windU * 0.25;

      // Camera: f0 looks DOWN 12 deg into muddy reflection -> holds through splash -> tilts UP at 0.367s to Briggs's sneer by 0.950s!
      const tiltU = snapInOut(t, 0.367, 0.583);
      const slideU = snapInOut(t, 0.650, 1.550);
      camera.position.set(lerp(0.85, 1.15, slideU), lerp(1.38, 2.65, tiltU), lerp(6.10, 10.60, tiltU));
      activeFocalTarget.set(lerp(2.45, 1.45, slideU), lerp(0.28, 3.65, tiltU), lerp(0.35, -0.10, tiltU));
      accentPoint.color.setHex(0xd8ecff); accentPoint.intensity = 2.6 * tiltU; accentPoint.position.set(2.4, 4.8, 3.2);
    } else if (t < cut1CT) {
      // SHOT 01B: Throw and catch (2.650-5.080s) — ballistic arc -> catch at screen (540, 1020) -> chest gives back!
      activeShotLabel = '01B';
      const flyU = clamp01((t - throwT) / 0.380); // linear X/Z + gravity Y (never eases before contact!)
      const caught = t >= hitT;
      const dtC = Math.max(0, t - hitT);
      // Briggs unwinds hips first then arm follows
      const relU = easeOut(flyU);
      ld.torso.rotation.y = lerp(-0.52, 0.32, relU);
      ld.armR.rotation.x = lerp(-2.55, -0.40, relU);
      setCharFace(ld, t >= hitT + 1.000 ? 'bully_mock' : 'briggs_sneer');
      if (t >= hitT + 1.000) {
        const laughU = snap(t, hitT + 1.000, 0.28);
        ld.head.rotation.x = -0.22 * laughU + Math.sin(t * 18) * 0.08;
        b1.head.rotation.x = -0.14 + Math.cos(t * 16) * 0.08;
      }

      if (!caught) {
        // Midflight: Gary pulls chin back & raises both arms to meet bottom corners!
        const prepU = snap(t, throwT + 0.090, 0.26);
        setCharFace(hh, 'hero_shock');
        hh.head.rotation.x = -0.12 * prepU;
        hh.armL.rotation.x = lerp(-0.18, -1.32, prepU); hh.armL.rotation.z = -0.18 * prepU;
        hh.armR.rotation.x = lerp(-0.18, -1.32, prepU); hh.armR.rotation.z = 0.18 * prepU;
        // True constant-horizontal-speed ballistic arc with gravity parabola!
        const bx = lerp(2.20, 0.0, flyU);
        const bz = lerp(-0.15, 3.45, flyU);
        const by = lerp(3.95, 2.38, flyU) + 4.0 * 0.95 * flyU * (1 - flyU);
        bag.position.set(bx, by, bz);
        bag.rotation.set(flyU * 3.6, -0.25 * (1 - flyU), 0.18 * (1 - flyU));
      } else {
        // 3.030s catch -> +34ms forearms sink -> +100ms sternum hinges 10deg (boots fixed!) -> +234ms loose strap snaps -> +450ms flinch resolves!
        const sinkU = snap(t, hitT + 0.034, 0.12) * (1 - 0.35 * snap(t, hitT + 0.450, 0.35));
        const hingeU = Math.sin(clamp01((dtC - 0.06) / 0.34) * Math.PI); // peaks at +100ms..+200ms!
        const regripU = snap(t, hitT + 1.000, 0.32);
        setCharFace(hh, dtC < 0.450 ? 'hero_flinch' : 'hero_stoic');
        hh.torso.rotation.x = 0.06 + hingeU * 0.22; // 10-12 deg waist hinge!
        hh.head.rotation.x = hingeU * 0.16;
        hh.armL.rotation.x = -1.24 + sinkU * 0.16 - regripU * 0.08; hh.armL.rotation.z = -0.22;
        hh.armR.rotation.x = -1.24 + sinkU * 0.16 + regripU * 0.06; hh.armR.rotation.z = 0.22;
        // Pack arrests cleanly right at chest -> projects near canvas (540, 1020)!
        const compress = Math.sin(clamp01(dtC / 0.14) * Math.PI);
        bag.position.set(0.0, 2.38 - sinkU * 0.24, 3.45 - hingeU * 0.10);
        bag.scale.set(0.82 * (1 + compress * 0.07), 0.82 * (1 - compress * 0.08), 0.82 * (1 + compress * 0.04));
        bag.rotation.set(0.14 + hingeU * 0.12, 0.04, -0.04 * regripU);
        // Loose strap overshoots once at +234ms then settles!
        if (looseStrap) {
          looseStrap.rotation.x = Math.sin(clamp01((dtC - 0.14) / 0.38) * Math.PI * 1.4) * Math.exp(-dtC * 3.8) * 0.95;
        }
      }
      // Subtle 12px dip at 3.130s recovering cleanly over 5 frames (zero residual vibration!)
      const dip = caught ? Math.sin(clamp01((dtC - 0.06) / 0.18) * Math.PI) * 0.10 : 0;
      camera.position.set(0.0, 3.55 - dip, 9.80);
      activeFocalTarget.set(0.0, 3.15 - dip * 0.6, 2.20);
    } else if (t >= insA0 && t < insA1) {
      // INSERT A: The patched strap (9.400-10.400s, f282-311) — 36 deg FOV across Gary's right shoulder!
      activeShotLabel = 'InsertA';
      setCamFOV(36);
      const iaU = segU(t, insA0, insA1);
      // Underlying 01C pose continues seamlessly!
      setCharFace(hh, 'hero_tired');
      hh.root.position.set(0, 0, 2.55);
      const shiftU = snap(t, insA0 + 0.167, 0.22);   // 9.567s load shifts, pale stitches pull taut
      const foreU  = snap(t, insA0 + 0.400, 0.24);   // 9.800s forearm slides under pack
      hh.torso.rotation.x = 0.10 - foreU * 0.03;
      hh.armL.rotation.x = -1.16; hh.armL.rotation.z = -0.22;
      hh.armR.rotation.x = lerp(-1.16, -1.26, foreU); hh.armR.rotation.z = 0.22;
      if (hh.stitch0) hh.stitch0.scale.x = 1.0 + shiftU * 0.22;
      if (hh.stitch1) hh.stitch1.scale.x = 1.0 + shiftU * 0.20;
      bag.position.set(0.0, 2.15 + foreU * 0.08, 3.45);
      // Briggs in soft background right; gate light glints ONCE on Briggs's polished gold insignia at 10.067s!
      ld.root.position.set(1.65, 0, -2.6); ld.root.rotation.y = -0.18;
      const glint = pulse(t, insA0 + 0.667, 0.12);
      accentPoint.color.setHex(0xffe6a0); accentPoint.intensity = glint * 8.5; accentPoint.position.set(1.8, 3.8, -1.2);
      // Camera 18 deg down across Gary's right shoulder, traveling 0.12 units toward strap!
      camera.position.set(lerp(0.88, 0.84, iaU), lerp(4.18, 4.14, iaU), lerp(4.82, 4.70, iaU));
      activeFocalTarget.set(0.42, 3.42, 2.90);
      activeSightIgnore = ['HeroHunter', 'HeavyPack'];
    } else {
      // SHOT 01C: The cost (resumed smoothly after Insert A, strictly relative to cut1CT & insA1!)
      activeShotLabel = '01C';
      const bendU = snapInOut(t, cut1CT + 0.570, 0.90) * (1 - snapInOut(t, cut1CT + 1.860, 0.95));
      const riseU = snapInOut(t, cut1CT + 1.860, 1.15);
      const glanceU = snapInOut(t, cut1CT + 3.140, 0.35) * (1 - snapInOut(t, insA1 - 0.200, 0.30));
      const dropChin = snapInOut(t, insA1 + 0.040, 0.55);

      setCharFace(hh, glanceU > 0.35 ? 'hero_glance' : 'hero_tired');
      hh.root.position.set(0, -bendU * 0.32, 2.55);
      hh.torso.rotation.x = 0.08 + bendU * 0.24 + breath;
      hh.head.rotation.y = glanceU * 0.16; // 8-9 deg head-only glance toward Briggs!
      hh.head.rotation.x = dropChin * 0.24;
      hh.armL.rotation.x = -1.18 + dropChin * 0.06; hh.armL.rotation.z = -0.22;
      hh.armR.rotation.x = -1.18 + dropChin * 0.06; hh.armR.rotation.z = 0.22;
      bag.position.set(0, 2.15 - bendU * 0.36, 3.45);
      // Laughing shapes soft behind hairline
      ld.head.rotation.x = -0.10 + Math.sin(t * 16) * 0.10;
      b1.head.rotation.x = -0.10 + Math.cos(t * 15) * 0.10;

      const pushU = snapInOut(t, cut1CT + 1.860, Math.max(0.5, sc.end - (cut1CT + 1.860)));
      camera.position.set(0.0, lerp(3.88, 4.12, riseU) - bendU * 0.15, lerp(8.30, 6.75, pushU));
      activeFocalTarget.set(0.0, 3.72 - bendU * 0.12 - dropChin * 0.08, 2.45);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 02: LEFT OUT (02A Split Cave + Insert B Missing Share · 02B Blade Lap)
  // --------------------------------------------------------------------------
  else if (id === 2) {
    SETS[2].visible = true;
    scene.background.setHex(0x0a1320); scene.fog.color.setHex(0x0c1524); scene.fog.density = 0.022;
    hemiLight.color.setHex(0x6490c4); hemiLight.groundColor.setHex(0x181c28); hemiLight.intensity = 0.72;
    keyLight.color.setHex(0x92c0f2); keyLight.intensity = 1.15; keyLight.position.set(7, 11, 8);
    rimLight.color.setHex(0x3eb4ff); rimLight.intensity = 1.45; rimLight.position.set(7, 6, -5);
    warmPoint.color.setHex(0xff781e); warmPoint.intensity = 15.5 + Math.sin(t * 17) * 1.4; warmPoint.position.set(-3.4, 2.5, 1.0);
    coldPoint.color.setHex(0x3cb0ff); coldPoint.intensity = 8.5; coldPoint.position.set(4.8, 3.6, 2.6);
    updateParticles(REFS.sc2Sparks, t, 'sparks'); updateParticles(REFS.sc2Drips, t, 'rain');

    const cut2BT = seg('s02_nar2').start; // 17.666s
    const insB0  = sc.start + 1.401;      // 13.000s (Insert B start)
    const insB1  = sc.start + 2.601;      // 14.200s (Insert B end)

    // Warm team on left (Briggs leans first, bully answers delayed — relative to sc.start!)
    const leanU = snapInOut(t, sc.start + 0.700, 0.35);
    const delayLaugh = snapInOut(t, sc.start + 0.880, 0.35);
    ld.root.visible = true; setCharFace(ld, 'bully_mock'); ld.root.position.set(-4.8, 0, -0.7); ld.root.rotation.y = 0.76;
    ld.torso.rotation.x = leanU * 0.14;
    ld.armR.rotation.x = -0.95 + Math.sin(t * 6.0) * 0.25;
    b1.root.visible = true; setCharFace(b1, 'bully_mock'); b1.root.position.set(-1.85, 0, -1.15); b1.root.rotation.y = -0.45;
    b1.torso.rotation.x = delayLaugh * 0.12;
    b1.head.rotation.x = Math.sin(t * 11) * 0.08 * delayLaugh;

    // Cave meal props (Insert B + 02A bowl pass!)
    const meal = PROPS.cave_meal_props; meal.visible = true;
    const mBowl = meal.getObjectByName('Meal_Bowl');
    const mPot  = meal.getObjectByName('Meal_Pot');
    const mPouch = meal.getObjectByName('Meal_Pouch');
    const mCloth = meal.getObjectByName('Meal_Cloth');
    if (mPot) { mPot.position.set(-2.35, 0.88, 0.90); mPot.scale.setScalar(1.0); }
    if (mBowl) mBowl.scale.setScalar(1.0);
    if (mPouch) mPouch.scale.setScalar(1.0);

    // Insert B bowl slide -> 02A bowl pass between hunters (strictly relative to insB0/insB1!)
    const slideBowlU = snapInOut(t, insB0 + 0.200, 0.55);
    const pouchU     = snap(t, insB0 + 0.780, 0.22);
    const passBowlU  = snapInOut(t, insB1 + 1.350, 0.45);
    if (mBowl) {
      if (t < insB1 + 1.00) {
        mBowl.position.set(lerp(-1.35, -2.05, slideBowlU), 0.88, lerp(1.05, 0.72, slideBowlU));
      } else {
        mBowl.position.set(lerp(-2.25, -4.10, passBowlU), 2.35 + Math.sin(passBowlU * Math.PI) * 0.25, -0.35);
      }
    }
    if (mPouch) {
      mPouch.visible = t >= insB0 + 0.75;
      mPouch.position.set(-1.35, lerp(1.45, 0.88, pouchU), 1.05);
    }
    if (REFS.sc2SootRing) REFS.sc2SootRing.visible = slideBowlU > 0.25;
    if (t >= insB0 + 0.15 && t < insB1) {
      b1.armR.rotation.x = lerp(-0.4, -1.25, snapInOut(t, insB0 + 0.15, 0.35));
      b1.armR.rotation.z = lerp(0.0, 0.28, slideBowlU);
    }

    // Gary seated solidly on cold shadow rock right (x=+3.4), uneven shoulders, blade across lap!
    hh.root.visible = true;
    const stopWipe = (t >= insB1 - 0.133 && t < insB1 + 1.840);
    const lookUpU = snapInOut(t, insB1 + 0.110, 0.38) * (1 - snapInOut(t, insB1 + 1.840, 0.32));
    const halfRaise = snap(t, insB1 + 1.450, 0.20) * (1 - snap(t, insB1 + 1.720, 0.24));

    setCharFace(hh, t >= cut2BT ? 'hero_stoic' : 'hero_tired');
    hh.root.position.set(3.4, -0.55, 0.85); hh.root.rotation.y = -0.36;
    hh.legL.rotation.x = -1.35; hh.legR.rotation.x = -1.35;
    hh.torso.rotation.x = 0.22 - lookUpU * 0.08;
    hh.torso.rotation.z = 0.05; // uneven slumped shoulders
    hh.head.rotation.x = 0.24 - lookUpU * 0.28;
    hh.head.rotation.y = -lookUpU * 0.38;
    hh.armL.rotation.x = -0.98 - halfRaise * 0.35; hh.armL.rotation.z = -0.20;

    // Blade scrubbing stroke choreography (pauses in 02A look-up, crisp heavy strokes in 02B!)
    let strokePos = 0.0;
    if (t < cut2BT) {
      strokePos = stopWipe ? 0.15 : Math.sin(t * 7.5) * 0.28;
      hh.armR.rotation.x = -1.00 + strokePos * 0.55;
      hh.armR.rotation.z = 0.26;
    } else {
      // 02B timed strokes relative to cut2BT!
      const s1 = snapInOut(t, cut2BT + 0.600, 0.44);
      const s2 = snapInOut(t, cut2BT + 1.084, 0.45);
      const s3 = snapInOut(t, cut2BT + 1.564, 0.82);
      strokePos = lerp(-0.35, 0.32, s1) - 0.55 * s2 + 0.48 * s3;
      const bladeRock = Math.sin(clamp01((t - (cut2BT + 0.694)) / 0.22) * Math.PI) * 0.06;
      hh.torso.rotation.x = 0.22 + s3 * 0.08;
      hh.armR.rotation.x = -1.02 + strokePos * 0.65;
      hh.armR.rotation.z = 0.28 - strokePos * 0.22;
      const sw = PROPS.stained_blade; sw.visible = true;
      sw.position.set(2.75, 1.68, 1.62); sw.rotation.set(0.16 + bladeRock, 0.38, -1.42);
    }
    const sw = PROPS.stained_blade; sw.visible = true;
    if (t < cut2BT) { sw.position.set(2.75, 1.68, 1.62); sw.rotation.set(0.16, 0.38, -1.42); }
    if (mCloth) {
      mCloth.position.set(2.85 + strokePos * 0.52, 1.78, 1.68);
      mCloth.rotation.set(0.12, 0.35, 0);
    }

    if (t >= insB0 && t < insB1) {
      // INSERT B: The missing share (f390-425) — 48 deg tabletop shot framing warm simmering pot, sliding chipped bowl, soot ring & pouch!
      activeShotLabel = 'InsertB';
      setCamFOV(48);
      // Re-time bowl slide & pouch drop directly relative to insB0 so it's 100% immune to CI TTS drift!
      const bSlide = snapInOut(t, insB0 + 0.20, 0.55);
      const pDrop  = snap(t, insB0 + 0.78, 0.22);
      if (mPot) { mPot.position.set(-2.22, 0.88, 0.86); mPot.scale.setScalar(1.22); }
      if (mBowl) { mBowl.position.set(lerp(-1.35, -1.88, bSlide), 0.88, lerp(1.04, 0.72, bSlide)); mBowl.scale.setScalar(1.26); }
      if (mPouch) { mPouch.visible = t >= insB0 + 0.75; mPouch.position.set(-1.35, lerp(1.48, 0.88, pDrop), 1.04); mPouch.scale.setScalar(1.26); }
      if (REFS.sc2SootRing) REFS.sc2SootRing.visible = bSlide > 0.20;
      b1.root.position.set(-1.90, 0, -1.35); b1.root.rotation.y = 0.08;
      b1.armR.rotation.x = lerp(-0.45, -1.20, snapInOut(t, insB0 + 0.15, 0.30));
      b1.armR.rotation.z = lerp(0.0, 0.24, bSlide);
      warmPoint.intensity = 18.5; warmPoint.position.set(-2.6, 2.3, 1.4);
      accentPoint.color.setHex(0xffb468); accentPoint.intensity = 4.2; accentPoint.position.set(-1.2, 2.1, 2.2);
      // Frame straight across hearth tabletop from left-front (-2.75, 1.88, 2.85) over pot, sliding bowl & soot ring toward campfire/cave!
      camera.position.set(-2.75, 1.88, 2.85);
      activeFocalTarget.set(-1.72, 0.96, 0.92);
      activeSightIgnore = ['Meal_', 'HunterBully', 'CaveMealProps'];
    } else if (t < cut2BT) {
      // SHOT 02A: Two temperatures (11.599-17.666s)
      activeShotLabel = '02A';
      const p = snapInOut(t, sc.start, cut2BT - sc.start);
      camera.position.set(lerp(-0.80, 0.40, p), 4.10, 14.80);
      activeFocalTarget.set(lerp(-0.40, 0.60, p), 2.40, 0.0);
    } else {
      // SHOT 02B: Blade across the lap
      activeShotLabel = '02B';
      const p = snapInOut(t, cut2BT + 0.600, 1.85);
      camera.position.set(lerp(3.15, 2.78, p), 3.05, lerp(7.80, 6.45, p));
      activeFocalTarget.set(3.05, 2.18, 1.25);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 03: DISMISSAL (03A The Throw · 03B On Display · 03C No Witness)
  // --------------------------------------------------------------------------
  else if (id === 3) {
    SETS[3].visible = true;
    scene.background.setHex(0xd6dce4); scene.fog.color.setHex(0xd6dce4); scene.fog.density = 0.011;
    hemiLight.color.setHex(0xf4f7fc); hemiLight.groundColor.setHex(0xa2aab8); hemiLight.intensity = 1.06;
    keyLight.color.setHex(0xffffff); keyLight.intensity = 1.85; keyLight.position.set(2, 16, 8);
    gradePass.uniforms.uWarmth.value = -0.14; gradePass.uniforms.uAOStrength.value = 0.34;

    const s1 = seg('s03_nar1'), sLine = seg('s03_line'), s2 = seg('s03_nar2');
    const pinT   = s1.start;            // 21.620s
    const flingT = s1.start + 0.550;    // 22.170s
    const bounceT= flingT + 0.240;      // 22.410s
    const fl1T   = sLine.start + 0.350; // 25.698s
    const fl2T   = sLine.end + 0.150;   // 27.998s

    const pinU   = snapInOut(t, pinT, 0.42);
    const flingU = snap(t, flingT, 0.22);
    const leanBoss = snapInOut(t, sLine.start + 1.002, 0.40);

    // Employer dominates desk; barely moves after throw except intimidating lean!
    boss.root.visible = true; setCharFace(boss, 'boss_sneer'); boss.root.position.set(0, 0, -2.55);
    boss.armR.rotation.x = t < flingT ? lerp(-0.35, -1.55, pinU) : lerp(-1.55, -0.58, flingU);
    boss.torso.rotation.y = t < flingT ? -0.22 * pinU : lerp(-0.22, 0.16, flingU);
    boss.torso.rotation.x = leanBoss * 0.18;

    // Witness 1 (left) raises phone, pivots heel & leaves; Witness 2 reacts slightly later (never in unison!)
    const exitU = snapInOut(t, s2.start + 0.702, 0.40);
    b1.root.visible = true; setCharFace(b1, 'bully_mock');
    b1.root.position.set(-3.15 - exitU * 1.45, 0, -0.35 - exitU * 0.85);
    b1.root.rotation.y = lerp(0.68, -2.15, exitU);
    b1.armR.rotation.x = lerp(-0.2, -1.35, snap(t, s1.start + 1.880, 0.35)) * (1 - exitU);
    b2.root.visible = true; setCharFace(b2, 'bully_mock');
    b2.root.position.set(3.25, 0, -0.45); b2.root.rotation.y = -0.68;
    b2.armL.rotation.x = lerp(-0.2, -1.35, snap(t, s1.start + 2.430, 0.35));

    // Angled differently so each phone's flash reflects on its own tile!
    PROPS.phone_cam.visible = t >= s1.start + 1.880 && exitU < 0.5;
    PROPS.phone_cam.position.set(-2.38, 3.12, 0.25); PROPS.phone_cam.rotation.set(0.32, 0.78, 0.08);
    PROPS.phone_cam2.visible = t >= s1.start + 2.430;
    PROPS.phone_cam2.position.set(2.48, 3.16, 0.18); PROPS.phone_cam2.rotation.set(0.40, -0.62, -0.10);

    // Localized single-tile phone flashes (NO whole-screen whiteout!)
    const fl1 = pulse(t, fl1T, 0.06);
    const fl2 = pulse(t, fl2T, 0.06);
    REFS.sc3TileFlash1.opacity = fl1 * 0.78;
    REFS.sc3TileFlash2.opacity = fl2 * 0.78;
    accentPoint.color.setHex(0xffffff);
    accentPoint.intensity = Math.max(fl1, fl2) * 7.5;
    accentPoint.position.set(fl1 >= fl2 ? -1.8 : 1.8, 3.0, 1.0);
    bloomPass.strength = 0.28 + Math.max(fl1, fl2) * 0.24;

    // Gary's timed reactions strictly relative to sLine & s2!
    const buckleU = snapInOut(t, sLine.start - 0.150, 0.380);
    const headLag = snapInOut(t, sLine.start - 0.083, 0.380);
    const flinch1 = t >= fl1T && t < fl1T + 0.42 ? Math.sin(clamp01((t - fl1T) / 0.42) * Math.PI) : 0;
    const abortT  = sLine.start + 0.952;
    const abortUp = Math.sin(clamp01((t - abortT) / 0.65) * Math.PI) * (t >= abortT && t < abortT + 0.65 ? 1 : 0);
    const flinch2 = snap(t, fl2T, 0.22) * (1 - snap(t, s2.start, 0.25));
    const searchL = snapInOut(t, s2.start + 0.302, 0.28) * (1 - snapInOut(t, s2.start + 0.802, 0.22));
    const finalDrop = snapInOut(t, s2.start + 0.902, 0.24);
    const coinStopT = s2.start + 1.002;

    hh.root.visible = true;
    const blink1 = t >= fl1T + 0.067 && t < fl1T + 0.22;
    setCharFace(hh, blink1 ? 'hero_closed' : (t < bounceT + 0.35 ? 'hero_shock' : 'hero_stoic'));
    hh.root.position.set(0, lerp(0, -0.88, buckleU), 1.55);
    hh.legL.rotation.x = lerp(0, -1.48, buckleU); hh.legR.rotation.x = lerp(0, -1.36, buckleU);
    hh.torso.rotation.x = lerp(0.04, 0.42, buckleU);
    hh.head.rotation.x = lerp(0.0, 0.30, headLag) - abortUp * 0.22 + finalDrop * 0.22;
    hh.head.rotation.y = (t >= s1.start + 2.470 && t < sLine.start - 0.200 ? -0.35 * snapInOut(t, s1.start + 2.470, 0.28) : 0) - flinch2 * 0.36 - searchL * 0.32;
    hh.armL.rotation.z = -flinch1 * 0.35;
    hh.armR.rotation.x = lerp(-0.18, -1.18, buckleU);

    // Ballistic envelope & coins (last hero coin wobbles upright until Gary's chin drops!)
    const envU = segU(t, flingT, bounceT);
    REFS.sc3Envelope.position.set(lerp(0.15, 0.55, envU), lerp(1.62, 0.04, easeIn(envU)), lerp(-1.20, 0.72, envU));
    REFS.sc3Envelope.rotation.set(0, 0.35 + envU * 2.1, Math.sin(envU * Math.PI) * 0.35);
    for (const c of REFS.sc3Coins) {
      const cp = clamp01((t - (flingT + c.userData.delay * 0.45)) / 0.72);
      const bY = cp < 0.34 ? lerp(1.60, 0.05, easeIn(cp / 0.34)) : (0.05 + Math.max(0, Math.sin(((cp - 0.34) / 0.66) * Math.PI)) * 0.48);
      c.position.set(lerp(0, c.userData.sx, cp), cp >= 1 ? 0.04 : bY, lerp(-1.10, c.userData.sz, cp));
      if (c.userData.isHeroWobble && t >= bounceT && t < coinStopT) {
        const wDecay = clamp01((coinStopT - t) / 6.5);
        c.position.y = 0.14 * wDecay + 0.04 * (1 - wDecay);
        c.rotation.set(Math.PI * 0.5 * wDecay, t * 7.5 * wDecay, Math.sin(t * 14) * 0.35 * wDecay);
      } else {
        c.rotation.set(cp < 0.96 ? t * c.userData.spin * 1.5 : 0, 0, 0);
      }
    }

    if (t < sLine.start) {
      // SHOT 03A: Elevated wide (20.770-25.348s)
      activeShotLabel = '03A';
      camera.position.set(1.20, 5.40, 10.60); activeFocalTarget.set(0.0, 2.80, -0.40);
    } else if (t < s2.start) {
      // SHOT 03B: Steep 31 deg high angle surrounded by ring of shoes (25.348-28.448s)
      activeShotLabel = '03B';
      camera.position.set(0.0, 7.60, 9.80); activeFocalTarget.set(0.0, 2.00, 0.50);
    } else {
      // SHOT 03C: High close-up inside crowd (28.448-29.623s)
      activeShotLabel = '03C';
      const p = snapInOut(t, s2.start, sc.end - s2.start);
      camera.position.set(0.0, lerp(3.40, 3.10, p), lerp(7.20, 5.80, p)); activeFocalTarget.set(0.0, 1.90, 1.40);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 04: THE FIND (04A Alley + Insert C · 04B Latch · 04C Sleeper Inside Rebuilt Capsule!)
  // --------------------------------------------------------------------------
  else if (id === 4) {
    SETS[4].visible = true;
    const sSleep = seg('s04_sleep');
    const inApt = t >= sSleep.start; // 34.881s
    const cut4CT = sSleep.start + (sc.end - sSleep.start) * 0.40; // 36.299s
    const insC0  = sSleep.start - 0.981; // 33.900s (Insert C start)
    const insC1  = sSleep.start - 0.181; // 34.700s (Insert C end)

    REFS.sc4Alley.visible = !inApt; REFS.sc4Apt.visible = inApt;
    const capProp = PROPS.game_capsule; capProp.visible = true;
    const lid = capProp.getObjectByName('Capsule_LidPivot');
    const latch = capProp.getObjectByName('Capsule_LatchPivot');
    if (latch) latch.rotation.set(0, 0, 0);

    hh.root.visible = true;

    if (!inApt) {
      // Rainy Alley setup (04A & Insert C)
      scene.background.setHex(0x0d1726); scene.fog.color.setHex(0x0e192a); scene.fog.density = 0.022;
      hemiLight.color.setHex(0x76a2d6); hemiLight.groundColor.setHex(0x182030); hemiLight.intensity = 0.88;
      keyLight.color.setHex(0x9ac6fa); keyLight.intensity = 1.85; keyLight.position.set(3, 14, 7);
      const gasketPulse = 0.45 + 0.55 * pulse(t, insC0 + 0.333, 0.22);
      setCapsuleGlow(capProp, 0.45 + gasketPulse * 0.65);
      coldPoint.color.setHex(0x3ed0ff); coldPoint.intensity = 5.5 + gasketPulse * 3.5; coldPoint.position.set(1.2, 2.2, -1.6);
      gradePass.uniforms.uWarmth.value = -0.45;
      updateParticles(REFS.sc4Rain, t, 'rain'); updateParticles(REFS.sc4Sparks, t, 'sparks');

      if (lid) { lid.visible = true; lid.rotation.z = 0; }
      capProp.scale.setScalar(0.88);
      capProp.position.set(1.1, 0, -2.2); capProp.rotation.y = 0.42;

      // Gary enters counting pavement joints -> checks empty pocket -> stops hard -> reaches! (strictly relative to sc.start / insC0!)
      const walkU = segU(t, sc.start, sc.start + 3.237);
      const pocketT = sc.start + 1.957;
      const pocketU = Math.sin(clamp01((t - pocketT) / 1.15) * Math.PI) * (t >= pocketT && t < pocketT + 1.15 ? 1 : 0);
      const lookSeam = snapInOut(t, insC0 - 0.400, 0.45);
      const reachU = snapInOut(t, insC0 + 0.400, 0.35);

      setCharFace(hh, walkU > 0.85 ? 'hero_tired' : 'hero_stoic');
      hh.root.position.set(-1.95, 0, lerp(5.20, 0.85, easeOut(walkU)));
      hh.root.rotation.y = Math.PI - 0.55;
      if (walkU < 0.99) {
        applyWalkStride(hh, t, 8.8, 0.48, 0, 0.14);
        hh.head.rotation.x = 0.24; // head dropped against rain
      } else {
        hh.head.rotation.x = lerp(0.24, 0.08, lookSeam);
        hh.armR.rotation.x = -0.95 * reachU;
      }
      if (pocketU > 0.02) { hh.armR.rotation.x = -0.42 * pocketU; hh.armR.rotation.z = -0.18 * pocketU; }

      if (t >= insC0 && t < insC1) {
        // INSERT C: The secondhand machine (f1017-1040) — 32 deg FOV aimed directly at world pos of Capsule_BrassBolt & EmptyRecess!
        activeShotLabel = 'InsertC';
        setCamFOV(32);
        capProp.updateMatrixWorld(true);
        const boltNode = capProp.getObjectByName('Capsule_BrassBolt');
        const boltPos = new THREE.Vector3(2.75, 2.05, -2.90);
        if (boltNode) boltNode.getWorldPosition(boltPos);
        // Raindrop bead runs across chipped paint split beside the bolt!
        const dropU = segU(t, insC0 + 0.133, insC0 + 0.45);
        REFS.insertCDrop.visible = true;
        REFS.insertCDrop.position.set(boltPos.x + 0.06, boltPos.y + lerp(0.06, -0.22, dropU), boltPos.z + 0.24);
        // Gary's frayed sleeve shades the pulsing gasket without touching release tab!
        const shadeU = snapInOut(t, insC0 + 0.467, 0.25);
        hh.root.position.set(boltPos.x - 1.45, 0, boltPos.z + 1.85); hh.root.rotation.y = Math.PI - 0.55;
        hh.armR.rotation.x = lerp(-0.75, -1.18, shadeU);
        const gPulse = 0.55 + 0.95 * pulse(t, insC0 + 0.333, 0.18);
        setCapsuleGlow(capProp, gPulse);
        accentPoint.color.setHex(0x88dcff); accentPoint.intensity = 4.2 + gPulse * 3.0; accentPoint.position.set(boltPos.x + 0.6, boltPos.y + 0.8, boltPos.z + 0.8);
        camera.position.set(boltPos.x + 1.25, boltPos.y + 1.05, boltPos.z + 1.55);
        activeFocalTarget.copy(boltPos).add(new THREE.Vector3(-0.05, -0.05, 0.05));
        activeSightIgnore = ['GameCapsule', 'HeroHunter', 'Wall_', 'Base', 'Lid', 'Capsule_'];
      } else {
        // SHOT 04A: Alley wide
        activeShotLabel = '04A';
        const panU = snapInOut(t, insC0 - 0.180, 0.27);
        camera.position.set(lerp(3.10, 2.05, walkU), 3.75, lerp(8.10, 6.15, walkU));
        activeFocalTarget.set(lerp(-0.95, 0.45, panU), 1.85, lerp(0.25, -1.45, panU));
      }
    } else {
      // Tiny Apartment (04B & 04C)
      const flick = Math.sin(t * 29) > 0.80 ? 0.72 : 1.0;
      scene.background.setHex(0x161a24); scene.fog.color.setHex(0x161a24); scene.fog.density = 0.018;
      hemiLight.color.setHex(0x8294ae); hemiLight.groundColor.setHex(0x202430); hemiLight.intensity = 0.82;
      keyLight.color.setHex(0xffdf9e); keyLight.intensity = 1.55 * flick; keyLight.position.set(0, 7.6, 3.2);
      REFS.aptBulbMat.emissiveIntensity = 1.45 * flick; REFS.aptWindowMat.emissive.setHex(0x183862);
      setCapsuleGlow(capProp, 0.85);
      coldPoint.color.setHex(0x3cc6ff); coldPoint.intensity = 4.2; coldPoint.position.set(0.2, 2.2, 0.4);
      gradePass.uniforms.uWarmth.value = -0.15;

      // Full-size rebuilt 4.40 x 5.60 capsule oriented cleanly across apartment room!
      capProp.position.set(-0.2, 0, -0.2); capProp.rotation.y = Math.PI * 0.5;

      if (t < cut4CT) {
        // SHOT 04B: Apartment — wipe dust -> lift lid to 1.28 rad -> contact spark & wrist recoil (relative to sSleep.start!)
        activeShotLabel = '04B';
        const wipeT  = sSleep.start + 0.300;
        const openT  = sSleep.start + 0.650;
        const sparkT = sSleep.start + 1.200;
        const wipeU = Math.sin(clamp01((t - wipeT) / 0.34) * Math.PI) * (t >= wipeT && t < openT ? 1 : 0);
        const openU = snap(t, openT, 0.350);
        const sparkP = pulse(t, sparkT, 0.08);
        const recoilU = snap(t, sparkT, 0.14);
        if (lid) { lid.visible = true; lid.rotation.z = lerp(0.0, 1.28, openU); }
        setCharFace(hh, sparkP > 0.35 ? 'hero_shock' : 'hero_tired');
        hh.root.position.set(0.0, 0, -3.10); hh.root.rotation.y = 0.08;
        hh.torso.rotation.x = 0.22 - openU * 0.12;
        hh.armR.rotation.x = t < openT ? (-1.05 + wipeU * 0.25) : lerp(-1.05, -1.72, openU) + recoilU * 0.55;
        hh.armR.rotation.z = wipeU * 0.32;
        accentPoint.color.setHex(0x9cecff); accentPoint.intensity = sparkP * 11.0; accentPoint.position.set(0.4, 2.1, -1.8);
        camera.position.set(4.10, 4.30, 7.60); activeFocalTarget.set(-0.1, 2.15, -0.8);
      } else {
        // SHOT 04C: A place to rest (36.299-38.426s) — PARENTED 0.80-scale sleeper cleanly inside 3.80-wide cradle!
        activeShotLabel = '04C';
        coldPoint.intensity = 2.6; bloomPass.strength = 0.24; keyLight.intensity = 1.10;
        if (lid) { lid.visible = true; lid.rotation.z = 1.28; }
        // Parent Gary directly to rebuilt capsule cradle!
        capProp.add(hh.root);
        if (hh.contactShadow) hh.contactShadow.visible = false;
        hh.root.scale.setScalar(0.80);
        const lieU    = snapInOut(t, cut4CT, 0.550);
        const exhaleU = snapInOut(t, cut4CT + 1.08, 0.450);
        const slackU  = snapInOut(t, cut4CT + 1.90, 0.220);
        setCharFace(hh, t >= cut4CT + 1.53 ? 'hero_closed' : 'hero_tired');
        // Rest cleanly ON top of navy pad (Y=0.800 -> hero local Y=1.70 -> heroMinY=+0.804 >= 0.800 & heroMaxY=2.59 <= 2.66!)
        hh.root.position.set(0.0, lerp(2.05, 1.70, lieU) - exhaleU * 0.03, lerp(1.40, 2.24, lieU));
        hh.root.rotation.set(lerp(-0.45, -Math.PI * 0.5, lieU), 0.0, 0.0);
        hh.legL.rotation.x = lerp(-1.10, 0.0, lieU); hh.legR.rotation.x = lerp(-1.10, 0.0, lieU);
        hh.armL.rotation.z = -0.08 - slackU * 0.06;
        hh.armR.rotation.z = 0.08 + slackU * 0.08;
        hh.armR.rotation.y = slackU * 0.25;
        const drift = snapInOut(t, cut4CT, sc.end - cut4CT);
        camera.position.set(lerp(-0.90, -0.35, drift), lerp(5.70, 5.25, drift), lerp(5.90, 4.95, drift));
        activeFocalTarget.set(-0.55, 1.85, -0.20);
        activeSightIgnore = ['GameCapsule', 'Wall_', 'Lid', 'Base', 'HeroHunter'];
      }
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 05: THE PULL (05A Lid Slam inside dim apartment · 05B Overhead Ink Plunge -> 750ms Silence!)
  // --------------------------------------------------------------------------
  else if (id === 5) {
    const sSlam = seg('s05_slam'), sPull = seg('s05_pull');
    const [dStart] = AUDIO_META.drops.pull;
    const inSilence = t >= dStart - 0.015;
    const latchT = sSlam.start;           // 39.576s
    const startRotT = sSlam.start + 0.180;// 39.756s
    const eyesOpenT = sSlam.start + 0.300;// 39.876s
    const sealT = sSlam.start + 0.360;    // 39.936s

    const capProp = PROPS.game_capsule;
    const lid = capProp.getObjectByName('Capsule_LidPivot');
    const latch = capProp.getObjectByName('Capsule_LatchPivot');

    if (t < sPull.start) {
      // SHOT 05A: High oblique close-up (38.426-41.349s) — dim apartment background (NO blinding white void!)
      activeShotLabel = '05A';
      SETS[4].visible = true; REFS.sc4Alley.visible = false; REFS.sc4Apt.visible = true;
      scene.background.setHex(0x0b1220); scene.fog.color.setHex(0x0b1220); scene.fog.density = 0.022;
      hemiLight.color.setHex(0x6e94c2); hemiLight.groundColor.setHex(0x141a26); hemiLight.intensity = 0.78;
      keyLight.color.setHex(0xb4d8ff); keyLight.intensity = 1.45; keyLight.position.set(2, 12, 4);
      REFS.aptBulbMat.emissiveIntensity = 0.35; REFS.aptWindowMat.emissive.setHex(0x122846);
      coldPoint.color.setHex(0x3ac8ff); coldPoint.intensity = 3.8; coldPoint.position.set(0.0, 3.2, -0.4);
      bloomPass.strength = 0.25;

      capProp.visible = true; capProp.position.set(0, 0, 0); capProp.rotation.set(0, 0, 0);
      setCapsuleGlow(capProp, 0.90);
      if (latch) latch.rotation.z = snap(t, latchT, 0.08) * 0.35;
      // Lid accelerates (u^3) from 1.28 rad -> exact 0.00 rad seal at 39.936s!
      const closeU = snapIn(t, startRotT, sealT - startRotT);
      if (lid) { lid.visible = true; lid.rotation.z = lerp(1.28, 0.0, closeU); }

      // Parented 0.80-scale sleeper inside rebuilt cradle — eyes snap open at 39.876s (+120ms)!
      capProp.add(hh.root);
      hh.root.visible = true;
      if (hh.contactShadow) hh.contactShadow.visible = false;
      setCharFace(hh, t < eyesOpenT ? 'hero_closed' : 'hero_shock');
      hh.root.scale.setScalar(0.80);
      const flinchSeal = t >= sealT ? Math.sin(clamp01((t - sealT) / 0.16) * Math.PI) * 0.06 : 0;
      hh.root.position.set(0.0, 1.70 + flinchSeal, 2.24);
      hh.root.rotation.set(-Math.PI * 0.5, 0.0, 0.0);
      hh.armL.rotation.z = -0.10; hh.armR.rotation.z = 0.10;
      if (t >= sSlam.end) hh.head.rotation.y = snapInOut(t, sSlam.end, 0.45) * 0.14;

      // Single crisp vertical kick right on seal impact (39.936s), settling cleanly by 40.100s!
      const vKick = t >= sealT ? Math.sin(clamp01((t - sealT) / 0.16) * Math.PI) * Math.exp(-(t - sealT) * 14) * 0.24 : 0;
      camera.position.set(2.40, 6.45 - vKick, 0.55);
      activeFocalTarget.set(0.0, 1.80, -0.85);
      camera.lookAt(activeFocalTarget);
    } else {
      // SHOT 05B: Overhead plunge locked to fixed center -> ink ridges swallow shell -> pure black silence!
      activeShotLabel = '05B';
      SETS[5].visible = true;
      scene.background.setHex(0x040914); scene.fog.color.setHex(0x040914); scene.fog.density = 0.010;
      hemiLight.color.setHex(0x88d0ff); hemiLight.groundColor.setHex(0x0c182c); hemiLight.intensity = 0.90;
      keyLight.color.setHex(0xb4ebff); keyLight.intensity = 1.65; keyLight.position.set(2, 14, 3);
      coldPoint.color.setHex(0x42d2ff); coldPoint.intensity = 6.0; coldPoint.position.set(0, 4.5, -0.8);
      updateParticles(REFS.sc5Shards, t, 'sparks');

      const pPull = clamp01((t - (sPull.start + 0.21)) / Math.max(0.2, (dStart - 0.04) - (sPull.start + 0.21)));
      REFS.sc5InkMat.uniforms.uProgress.value = pPull;

      capProp.visible = t < sPull.start + 1.80;
      capProp.position.set(0, 0, 0); capProp.rotation.set(0, 0, 0);
      if (lid) { lid.visible = t < sPull.start + 0.35; lid.rotation.z = 0.0; }

      capProp.add(hh.root);
      hh.root.visible = t < dStart - 0.35;
      if (hh.contactShadow) hh.contactShadow.visible = false;
      setCharFace(hh, 'hero_shock');
      hh.root.scale.setScalar(0.80);
      hh.root.position.set(0.0, 1.70, 2.24);
      hh.root.rotation.set(-Math.PI * 0.5, 0.0, 0.0);
      const spreadU = snap(t, sPull.start, 0.25);
      hh.armL.rotation.z = -0.10 - spreadU * 0.22; hh.armR.rotation.z = 0.10 + spreadU * 0.22;

      const roll = easeIn(pPull) * Math.PI * 1.45;
      const camY = lerp(10.5, 6.2, easeOut(pPull));
      camera.position.set(0.0, camY, -0.80);
      activeFocalTarget.set(0.0, 1.70, -0.80);
      camera.rotation.set(-Math.PI * 0.5, 0, roll);
      if (t >= dStart - 0.24) gradePass.uniforms.uBlackFade.value = smooth((t - (dStart - 0.24)) / 0.20);
      if (inSilence) gradePass.uniforms.uBlackFade.value = 1.0;
    }
    activeSightIgnore = ['GameCapsule', 'Lid', 'Wall_', 'Base', 'HeroHunter'];
  }

  // --------------------------------------------------------------------------
  // SCENE 06: A BORROWED BODY (06A First Breath · 06B Whose Hands · 06C LIVE MIRROR!)
  // --------------------------------------------------------------------------
  else if (id === 6) {
    SETS[6].visible = true;
    scene.background.setHex(0x362416); scene.fog.color.setHex(0x442c1a); scene.fog.density = 0.015;
    hemiLight.color.setHex(0xffebb8); hemiLight.groundColor.setHex(0x523420); hemiLight.intensity = 0.96;
    keyLight.color.setHex(0xffd688); keyLight.intensity = 2.15; keyLight.position.set(9, 11, 5);
    warmPoint.color.setHex(0xffc266); warmPoint.intensity = 6.2; warmPoint.position.set(3.4, 4.4, 0.6);
    gradePass.uniforms.uWarmth.value = 0.44;
    updateParticles(REFS.sc6Dust, t, 'drift');

    const sWake = seg('s06_wake'), sMir = seg('s06_mirror');
    const cut6BT = sWake.start + (sWake.end - sWake.start) * 0.55; // 48.088s
    gradePass.uniforms.uBlurAmount.value = Math.max(0, 0.85 * (1.0 - snap(t, sWake.start, 0.55)));

    hm.root.visible = true;
    PROPS.bronze_mirror.visible = true;
    PROPS.bronze_mirror.position.set(2.35, 0, 1.05);
    PROPS.bronze_mirror.rotation.y = -0.92;

    if (t < cut6BT) {
      // SHOT 06A: First breath (45.711-48.088s) — closed eyes -> snap open 45.961s -> torso rises 46.011s -> sits upright 46.431s!
      activeShotLabel = '06A';
      const eyesOpen = t >= sWake.start + 0.250;
      const riseU = snap(t, sWake.start + 0.300, 0.420);
      const settleU = snapInOut(t, sWake.start + 0.720, 0.30);
      const lookRoom = snapInOut(t, sWake.start + 1.440, 0.55);

      setCharFace(hm, eyesOpen ? 'hero_shock' : 'hero_closed');
      hm.root.position.set(-0.4, 0.05, -0.8);
      hm.legL.rotation.x = -1.48; hm.legR.rotation.x = -1.48;
      hm.torso.rotation.x = lerp(-1.12, 0.10, riseU) - settleU * 0.06;
      hm.armL.rotation.x = lerp(-0.08, -0.58, riseU) + lookRoom * 0.16;
      hm.armR.rotation.x = lerp(-0.08, -0.58, riseU) - lookRoom * 0.24;
      hm.head.rotation.y = lookRoom * 0.22;

      camera.position.set(lerp(0.20, 1.60, riseU), lerp(3.60, 4.30, riseU), lerp(5.40, 8.80, riseU));
      activeFocalTarget.set(-0.40, 3.20, -0.80);
    } else if (t < sMir.start) {
      // SHOT 06B: Whose hands (relative to cut6BT & sMir.start!)
      activeShotLabel = '06B';
      const armLU = snapInOut(t, cut6BT + 0.362, 0.40);
      const armRU = snapInOut(t, cut6BT + 0.612, 0.38);
      const rotCuff = snapInOut(t, cut6BT + 1.192, 0.45);
      const lookMir = snapInOut(t, sMir.start - 0.780, 0.45);

      setCharFace(hm, 'hero_shock');
      hm.root.position.set(-0.4, 0.05, -0.8);
      hm.legL.rotation.x = -1.48; hm.legR.rotation.x = -1.48;
      hm.armL.rotation.x = lerp(-0.45, -1.46, armLU) + lookMir * 0.25;
      hm.armL.rotation.z = -0.36; // hands cleanly separated!
      hm.armR.rotation.x = lerp(-0.45, -1.32, armRU) + lookMir * 0.22;
      hm.armR.rotation.z = 0.36;
      hm.armR.rotation.y = rotCuff * 0.55;
      hm.head.rotation.y = lerp(-0.14 * armLU + 0.16 * armRU, 0.42, lookMir);
      camera.position.set(1.80, 3.80, 6.20);
      activeFocalTarget.set(-0.30, 3.30, -0.50);
    } else {
      // SHOT 06C: A chance — LIVE REAL PLANAR REFLECTION IN VERTICAL BRONZE MIRROR!
      activeShotLabel = '06C';
      needMirrorPass = true;
      setCamFOV(48);
      const touchU = snapInOut(t, sMir.start + 0.20, 0.36) * (1 - snapInOut(t, sMir.start + 1.32, 0.38));
      const leanU  = snapInOut(t, sMir.start + 0.74, 0.45);
      const easeSh = snapInOut(t, sMir.start + 1.32, 0.42);
      setCharFace(hm, t >= sMir.start + 1.93 ? 'hero_soften' : (t >= sMir.start + 1.32 ? 'hero_tired' : 'hero_shock'));

      // Ornate bronze mirror centered cleanly in frame; Gary stands left of ray so mirror + LIVE reflected face are 100% unobstructed!
      PROPS.bronze_mirror.position.set(0.95, 0, 0.85);
      PROPS.bronze_mirror.rotation.y = -0.34;
      hm.root.position.set(-2.25 + leanU * 0.14, 0, 2.85);
      hm.root.rotation.y = 2.13;
      hm.torso.rotation.x = leanU * 0.08 - easeSh * 0.04;
      hm.armR.rotation.x = lerp(-0.18, -1.28, touchU);
      hm.armR.rotation.z = -0.28 * touchU;
      hm.head.rotation.z = leanU * 0.06;

      // Bright warm morning bounce light illuminating Gary's face cleanly for the live mirror reflection!
      accentPoint.color.setHex(0xffe0a8); accentPoint.intensity = 7.5; accentPoint.position.set(-0.6, 4.6, 2.2);
      setCamFOV(42);
      camera.position.set(0.28, 3.26, 5.20);
      activeFocalTarget.set(0.92, 2.86, 0.85);
      activeSightIgnore = ['BronzeMirror', 'MirrorLiveSurface', 'HeroMartial'];
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 07: ANOTHER RANK (07A The Lane · 07B Shoulder Check · 07C Restrained Reply)
  // --------------------------------------------------------------------------
  else if (id === 7) {
    SETS[7].visible = true;
    scene.background.setHex(0x88929e); scene.fog.color.setHex(0x909aa6); scene.fog.density = 0.017;
    hemiLight.color.setHex(0xd4dee8); hemiLight.groundColor.setHex(0x5e626c); hemiLight.intensity = 1.12;
    keyLight.color.setHex(0xe2e8f2); keyLight.intensity = 1.45; keyLight.position.set(-4, 15, 8);
    gradePass.uniforms.uWarmth.value = -0.18;
    updateParticles(REFS.sc7Leaves, t, 'leaves');

    const sServ = seg('s07_serv'), sShame = seg('s07_shame');
    const shoveCutT = sServ.start + (sServ.end - sServ.start) * 0.52; // 55.945s
    const shoveHitT = sServ.end - 0.150;                              // 57.290s
    const cut7CT    = sShame.start + 0.550;                           // 58.570s

    // Two background witnesses turning in staggered sequence (+100ms offset, relative to sc.start!)
    const turnW1 = snapInOut(t, sc.start + 1.315, 0.22);
    const turnW2 = snapInOut(t, sc.start + 1.415, 0.22);
    g2.root.visible = true; setCharFace(g2, 'guard_scowl'); g2.root.position.set(-3.2, 0, -3.8); g2.root.rotation.y = 0.22;
    g2.head.rotation.y = turnW1 * 0.45;
    g3.root.visible = true; setCharFace(g3, 'boss_sneer'); g3.root.position.set(3.2, 0, -3.8); g3.root.rotation.y = -0.22;
    g3.head.rotation.y = -turnW2 * 0.45;

    hm.root.visible = true; g1.root.visible = true; setCharFace(g1, 'guard_scowl');

    if (t < shoveCutT) {
      // SHOT 07A: Elevated 22 deg wide courtyard
      activeShotLabel = '07A';
      const p = segU(t, sc.start, shoveCutT);
      setCharFace(hm, 'hero_tired');
      hm.root.position.set(lerp(-5.2, -1.2, p), 0, 1.0); hm.root.rotation.y = Math.PI * 0.5;
      applyWalkStride(hm, t, 8.8, 0.46, 0);
      const gWalk = segU(t, shoveCutT - 0.845, shoveCutT);
      g1.root.position.set(lerp(5.8, 2.3, p), 0, lerp(-1.8, -1.2, gWalk)); g1.root.rotation.y = -Math.PI * 0.5;
      applyWalkStride(g1, t, 9.0, 0.46, 0);
      camera.position.set(-1.80, 8.60, 13.50); activeFocalTarget.set(0.0, 2.80, -1.00);
    } else if (t < cut7CT) {
      // SHOT 07B: Shoulder check (relative to shoveCutT & shoveHitT!)
      activeShotLabel = '07B';
      const appr = segU(t, shoveCutT, shoveHitT);
      const coilU = snapInOut(t, shoveHitT - 0.560, 0.42);
      const shoveU = snap(t, shoveHitT, 0.220);
      const chestU = snap(t, shoveHitT + 0.040, 0.28);
      const catchFoot = snap(t, shoveHitT + 0.380, 0.22);

      g1.root.position.set(lerp(2.3, 0.98, appr), 0, -1.02); g1.root.rotation.y = -0.52;
      g1.torso.rotation.y = lerp(-0.32 * coilU, 0.40, shoveU);
      g1.armR.rotation.x = lerp(-0.20, -1.58, shoveU);

      setCharFace(hm, (t >= shoveHitT && t < shoveHitT + 0.45) ? 'hero_flinch' : 'hero_stoic');
      hm.root.position.set(lerp(-1.2, -0.98, appr) - chestU * 0.72, 0, 0.72 + chestU * 1.38);
      hm.root.rotation.y = lerp(Math.PI * 0.5, 0.28, chestU);
      const sway = Math.sin(clamp01((t - shoveHitT - 0.04) / 0.45) * Math.PI) * (t >= shoveHitT + 0.04 && t < shoveHitT + 0.66 ? 1 : 0);
      hm.torso.rotation.z = sway * 0.34;
      hm.armL.rotation.z = -sway * 0.88; hm.armR.rotation.z = sway * 0.82;
      hm.legL.rotation.x = -catchFoot * 0.32;
      if (hm.sashPivot) hm.sashPivot.rotation.z = sway * 0.45;

      // One-frame delayed camera shift settling cleanly on foot catch!
      const camShift = t >= shoveHitT + 0.034 ? Math.sin(clamp01((t - shoveHitT - 0.034) / 0.34) * Math.PI) * 0.18 : 0;
      camera.position.set(0.40 - camShift, 3.60, 9.60);
      activeFocalTarget.set(-0.40 - camShift * 0.5, 3.00, 0.30);
    } else {
      // SHOT 07C: The insult lands (relative to cut7CT!)
      activeShotLabel = '07C';
      const p = snapInOut(t, cut7CT, sc.end - cut7CT);
      const flinchRec = Math.sin(clamp01((t - (cut7CT + 0.300)) / 0.26) * Math.PI) * (t >= cut7CT + 0.300 && t < cut7CT + 0.560 ? 1 : 0);
      const startAns  = snapInOut(t, cut7CT + 1.080, 0.35) * (1 - snapInOut(t, cut7CT + 1.920, 0.30));
      const lookDown  = snapInOut(t, cut7CT + 2.560, 0.42);

      setCharFace(hm, (t >= cut7CT + 1.080 && t < cut7CT + 1.920) ? 'hero_parted' : 'hero_stoic');
      hm.root.position.set(-1.7, 0, 2.1); hm.root.rotation.y = 0.25;
      hm.head.rotation.y = -flinchRec * 0.12 - startAns * 0.24;
      hm.head.rotation.x = lookDown * 0.32;
      g1.root.position.set(1.8, 0, -1.2); g1.root.rotation.y = -0.4;
      camera.position.set(lerp(-1.20, -1.50, p), 3.70, lerp(8.60, 7.00, p));
      activeFocalTarget.set(-1.70, 3.55 - lookDown * 0.08, 2.00);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 08: LOCKED IN (08A The Warning · 08B Two More Tries · 08C Gravity)
  // --------------------------------------------------------------------------
  else if (id === 8) {
    SETS[8].visible = true;
    scene.background.setHex(0x091120); scene.fog.color.setHex(0x0b1526); scene.fog.density = 0.017;
    hemiLight.color.setHex(0x749ed8); hemiLight.groundColor.setHex(0x141c2a); hemiLight.intensity = 0.80;
    keyLight.color.setHex(0xb4d2ff); keyLight.intensity = 1.48; keyLight.position.set(-5, 14, 6);
    rimLight.color.setHex(0x98c4ff); rimLight.intensity = 1.25; rimLight.position.set(-5, 10, -12);

    const sTrap = seg('s08_trap'), sReal = seg('s08_real');
    const tap1T = sTrap.end - 0.350;  // 66.372s
    const tap2T = sReal.start + 0.450;// 67.622s
    const tap3T = sReal.start + 1.150;// 68.322s
    const cut8CT = sReal.start + 1.164;// 68.336s (f2051 — holds 3rd tap across cut!)
    const breakT = cut8CT + 0.236;     // 68.572s (panel shatters into 16 red glass fragments!)

    const popIn = snap(t, sTrap.start + 0.180, 0.180); // expands 62.656->62.836s
    const redPulse = Math.max(pulse(t, tap1T, 0.11), pulse(t, tap2T, 0.11), pulse(t, tap3T, 0.14));
    const panelBroken = t >= breakT;
    const redFade = panelBroken ? Math.exp(-(t - breakT) * 3.8) : 1.0;

    REFS.sc8WindowMat.uniforms.uGlitch.value = 0.22 + redPulse * 1.15;
    REFS.sc8WindowMat.uniforms.uFlash.value = redPulse * 0.85;
    REFS.sc8PondMat.uniforms.uRedGlow.value = (0.28 + redPulse * 0.72) * redFade;
    warmPoint.color.setHex(0xff242c); warmPoint.intensity = (3.8 + redPulse * 6.5) * redFade; warmPoint.position.set(1.4, 3.5, 2.0);
    bloomPass.strength = 0.30 + redPulse * 0.18;

    hm.root.visible = true;
    const dropHips = snapIn(t, cut8CT + 0.100, 0.280);
    const headDrop = snapIn(t, cut8CT + 0.167, 0.300);
    const hitchSh  = t >= cut8CT + 0.984 ? Math.sin(clamp01((t - (cut8CT + 0.984)) / 0.34) * Math.PI * 2) * 0.04 : 0;

    setCharFace(hm, dropHips > 0.35 ? 'hero_stoic' : (t >= tap2T - 0.18 ? 'hero_grit' : 'hero_shock'));
    hm.root.position.set(-0.65, lerp(0, -0.88, dropHips), 0.35);
    hm.legL.rotation.x = lerp(0, -1.46, dropHips); hm.legR.rotation.x = lerp(0, -1.42, dropHips);
    hm.torso.rotation.x = lerp(0.02, 0.38, dropHips) + hitchSh;
    hm.head.rotation.x = lerp(-0.04, 0.36, headDrop);

    // Search corners -> tap 1 -> tap 2 -> wind back -> tap 3 held flush across cut -> arm drops! (strictly relative!)
    const searchT = sTrap.start + 2.434;
    const searchU = (t >= searchT && t < tap1T - 0.172) ? Math.sin((t - searchT) * 4.5) * 0.16 : 0;
    hm.head.rotation.y = searchU;
    let armReach = 0.0;
    if (t >= sTrap.start && t < tap1T - 0.172) armReach = 0.55 * snap(t, sTrap.start, 0.22);
    else if (t >= tap1T - 0.172 && t < sReal.start) armReach = 0.55 + 0.45 * pulse(t, tap1T, 0.08);
    else if (t >= sReal.start && t < tap2T + 0.268) armReach = 0.62 + 0.38 * pulse(t, tap2T, 0.08);
    else if (t >= tap2T + 0.268 && t < tap3T - 0.122) armReach = lerp(0.62, 0.25, snapInOut(t, tap2T + 0.268, 0.24));
    else if (t >= tap3T - 0.122 && t < breakT) armReach = lerp(0.25, 1.00, snap(t, tap3T - 0.122, 0.12));
    else if (panelBroken) armReach = Math.max(0, 1.0 - snap(t, breakT, 0.22));

    hm.armR.rotation.x = -armReach * 1.48;
    hm.armR.rotation.z = armReach * 0.34; // cleanly stops right at panel plane — zero pass-through!

    REFS.sc8Window.visible = popIn > 0.02 && !panelBroken;
    REFS.sc8Window.scale.setScalar(0.84 * popIn);
    REFS.sc8Window.position.set(1.55, 3.55, 1.45);
    REFS.sc8Window.rotation.y = -0.30;

    // 16 red glass fragments shatter when panel breaks at 68.572s!
    if (panelBroken) {
      const dtB = t - breakT;
      for (const sh of REFS.sc8GlassShards) {
        sh.visible = dtB < 1.25;
        sh.position.set(sh.userData.x0 + sh.userData.vx * dtB, Math.max(0.08, sh.userData.y0 + sh.userData.vy * dtB - 7.5 * dtB * dtB), sh.userData.z0 + sh.userData.vz * dtB);
        sh.rotation.set(dtB * 7.5, dtB * 6.0, dtB * 8.5);
      }
    }

    if (t < sReal.start) {
      activeShotLabel = '08A';
      camera.position.set(-2.40, 3.60, 8.80); activeFocalTarget.set(0.25, 3.30, 0.20);
    } else if (t < cut8CT) {
      activeShotLabel = '08B';
      camera.position.set(1.80, 3.70, 7.60); activeFocalTarget.set(0.20, 3.40, 0.40);
    } else {
      activeShotLabel = '08C';
      const kneeKick = t >= cut8CT + 0.380 ? Math.sin(clamp01((t - (cut8CT + 0.380)) / 0.14) * Math.PI) * 0.09 : 0;
      camera.position.set(2.40, 2.80 - kneeKick, 7.80); activeFocalTarget.set(-0.20, 2.10, 0.40);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 09: THE DECISION (09A + Insert D Tom's Correction · 09B · 09C · 09D Stone Gives)
  // --------------------------------------------------------------------------
  else if (id === 9) {
    SETS[9].visible = true;
    const sSnap = seg('s09_snap'), sTrain = seg('s09_train');
    const caveCutT  = sTrain.start + (sc.end - sTrain.start) * 0.36; // 77.326s
    const splitHitT = sTrain.start + (sc.end - sTrain.start) * 0.68; // 79.108s
    const cut9DT    = splitHitT - 0.200;                             // 78.908s
    const insD0     = sTrain.start - 2.320;                          // 73.000s (Insert D start!)
    const insD1     = sTrain.start - 1.320;                          // 74.000s (Insert D end!)
    const inCave = t >= caveCutT;
    REFS.sc9FireCave.visible = inCave;
    updateParticles(REFS.sc9Embers, t, 'embers');

    // Forearm cotton wraps darken progressively with training grit!
    const gritAmt = clamp01((t - sTrain.start) / 4.0);
    if (hm.gauntL && hm.gauntL.material) hm.gauntL.material.color.setRGB(1 - gritAmt * 0.28, 1 - gritAmt * 0.30, 1 - gritAmt * 0.34);
    if (hm.gauntR && hm.gauntR.material) hm.gauntR.material.color.setRGB(1 - gritAmt * 0.28, 1 - gritAmt * 0.30, 1 - gritAmt * 0.34);

    hm.root.visible = true;
    mast.root.visible = true; setCharFace(mast, 'master_wise');
    // Master Tom nearly motionless with folded arms; gives ONE restrained nod after split!
    mast.root.position.set(4.1, 0, -2.4); mast.root.rotation.y = -0.78;
    mast.armL.rotation.x = -0.78; mast.armL.rotation.z = -0.42;
    mast.armR.rotation.x = -0.78; mast.armR.rotation.z = 0.42;
    if (t >= splitHitT + 1.092) mast.head.rotation.x = Math.sin(clamp01((t - (splitHitT + 1.092)) / 0.42) * Math.PI) * 0.22;

    const boulder = PROPS.split_boulder; boulder.visible = true; boulder.position.set(0, 0, -1.9);
    const bL = boulder.getObjectByName('Boulder_Left');
    const bR = boulder.getObjectByName('Boulder_Right');
    const cGlow = boulder.getObjectByName('Boulder_CrackGlow');
    if (bL) { bL.position.set(-1.40, 0.0, 0); bL.rotation.set(0, 0, 0); }
    if (bR) { bR.position.set(1.40, 0.0, 0); bR.rotation.set(0, 0, 0); }
    if (cGlow) cGlow.visible = false;

    if (t >= insD0 && t < insD1) {
      // INSERT D: Tom's correction (73.000-74.000s, f2190-2219) — low 46 deg shin-height two-shot over stone joint!
      activeShotLabel = 'InsertD';
      setCamFOV(46);
      scene.background.setHex(0x623a2c); scene.fog.color.setHex(0x6e4232); scene.fog.density = 0.014;
      hemiLight.color.setHex(0xffc690); hemiLight.groundColor.setHex(0x3a261e); hemiLight.intensity = 0.96;
      keyLight.color.setHex(0xffb468); keyLight.intensity = 2.15; keyLight.position.set(-5, 9, 6);
      gradePass.uniforms.uWarmth.value = 0.36;

      // Tom's scuffed boot on warm left third (-0.95, 0, 1.20); Gary's loose heel on cool right third (+1.05, 0, 1.20)!
      const tomTurn  = snapInOut(t, insD0 + 0.133, 0.200); // 73.133s turns boot outward 12 deg (0.21 rad)
      const tomSettl = snap(t, insD0 + 0.333, 0.140);      // 73.333s settles into grit
      const garTurn  = snapInOut(t, insD0 + 0.533, 0.220); // 73.533s Gary mirrors 12 deg angle
      const garLand  = snap(t, insD0 + 0.767, 0.133);      // 73.767s heel lands flat!

      mast.root.position.set(-1.15, 0.02 * (1 - tomSettl), 1.32); mast.root.rotation.y = 0.18;
      mast.legR.rotation.x = -0.14; // steps Tom's scuffed training boot clearly forward past robe hem!
      mast.legR.rotation.y = tomTurn * 0.21;
      hm.root.position.set(1.15, 0, 1.20); hm.root.rotation.y = -0.15;
      hm.legL.rotation.x = lerp(0.18, 0.0, garLand);
      hm.legL.rotation.y = -garTurn * 0.21;
      windUniforms.uWindStrength.value = (1 - snap(t, insD0 + 0.900, 0.10)) * 0.45;
      camera.position.set(0.0, 1.56, 5.65);
      activeFocalTarget.set(0.0, 0.56, 1.22);
      activeSightIgnore = ['RedMaster', 'HeroMartial'];
    } else if (t < sTrain.start) {
      // SHOT 09A: Look up (relative to sc.start, kw('snapped') & insD1!)
      activeShotLabel = '09A';
      scene.background.setHex(0x623a2c); scene.fog.color.setHex(0x6e4232); scene.fog.density = 0.015;
      hemiLight.color.setHex(0xffc690); hemiLight.groundColor.setHex(0x3a261e); hemiLight.intensity = 0.95;
      keyLight.color.setHex(0xffb468); keyLight.intensity = 2.15; keyLight.position.set(6, 11, 6);
      gradePass.uniforms.uWarmth.value = 0.40;

      const tremble = t < sc.start + 1.000 ? Math.sin(t * 36) * 0.025 : 0;
      const chinUp  = snapInOut(t, sc.start + 1.350, 0.280);
      const fistUp  = snap(t, sc.start + 1.517, 0.260);
      const tighten = snapInOut(t, kw('snapped', sc.start + 2.72) - 0.39, 0.30);
      const square  = snapInOut(t, insD1 + 0.200, 0.55);

      setCharFace(hm, chinUp > 0.35 ? 'hero_grit' : 'hero_stoic');
      hm.root.position.set(0, 0, 1.2);
      hm.head.rotation.x = lerp(0.46, -0.04, chinUp);
      hm.torso.rotation.y = tighten * 0.10 - square * 0.18;
      hm.armR.rotation.x = lerp(-0.12, -1.32, fistUp) + tremble;
      hm.armR.rotation.z = tighten * 0.14;
      camera.position.set(0.60, 3.60, lerp(8.20, 6.80, chinUp));
      activeFocalTarget.set(0.0, 3.40, 1.20);
    } else if (!inCave) {
      // SHOT 09B: Tom watches (relative to sTrain.start!)
      activeShotLabel = '09B';
      scene.background.setHex(0x623a2c); scene.fog.color.setHex(0x6e4232); scene.fog.density = 0.015;
      hemiLight.color.setHex(0xffc690); hemiLight.groundColor.setHex(0x3a261e); hemiLight.intensity = 0.95;
      keyLight.color.setHex(0xffb468); keyLight.intensity = 2.15; keyLight.position.set(6, 11, 6);
      gradePass.uniforms.uWarmth.value = 0.40;

      setCharFace(hm, 'hero_grit');
      const hit1 = pulse(t, sTrain.start + 0.500, 0.14);
      const hit2 = pulse(t, sTrain.start + 1.230, 0.14);
      const hit3 = pulse(t, sTrain.start + 1.800, 0.14);
      const buckle = snap(t, sTrain.start + 1.900, 0.12);
      hm.root.position.set(0, -buckle * 0.38, 0.92); hm.root.rotation.y = Math.PI;
      hm.armR.rotation.x = -0.65 - (hit1 + hit3) * 1.15;
      hm.armL.rotation.x = -0.65 - hit2 * 1.15;
      hm.torso.rotation.y = (hit1 + hit3 - hit2) * 0.40;
      hm.legL.rotation.x = -buckle * 0.72;
      // 2-frame (+67ms) delayed dust puff at stone seam!
      const dustT = sTrain.start + 0.567;
      if (t >= dustT && t < dustT + 0.563) {
        const dtD = t - dustT;
        for (let i = 0; i < 6; i++) {
          const dp = REFS.sc9DustPuffs[i]; dp.visible = true;
          dp.position.set(dp.userData.vx * dtD * 0.4, 2.1 + dp.userData.vy * dtD * 0.5, -0.75 + dp.userData.vz * dtD * 0.3);
          dp.scale.setScalar(0.5 + dtD * 1.8); dp.material.opacity = Math.max(0, 0.45 - dtD * 0.8);
        }
      }
      camera.position.set(-5.20, 3.60, 7.60); activeFocalTarget.set(0.50, 2.70, -0.80);
    } else {
      // SHOTS 09C (In the cavern) & 09D (Stone gives!)
      scene.background.setHex(0x260d08); scene.fog.color.setHex(0x34120a); scene.fog.density = 0.019;
      hemiLight.color.setHex(0xff9860); hemiLight.groundColor.setHex(0x2e120a); hemiLight.intensity = 0.86;
      keyLight.color.setHex(0xff8e46); keyLight.intensity = 2.05; keyLight.position.set(2, 11, 8);
      // Cool rim separates Master Tom's crimson robe from orange cavern!
      rimLight.color.setHex(0x78b8e8); rimLight.intensity = 1.35; rimLight.position.set(7, 8, -7);
      warmPoint.color.setHex(0xff5e14); warmPoint.intensity = 9.5; warmPoint.position.set(0, 3.0, 0.5);
      gradePass.uniforms.uWarmth.value = 0.48;

      if (t < cut9DT) {
        // SHOT 09C: In the cavern (relative to caveCutT!)
        activeShotLabel = '09C';
        const catchFall = 1 - snapInOut(t, caveCutT + 0.394, 0.48);
        const lookHand  = snapInOut(t, caveCutT + 0.934, 0.22) * (1 - snapInOut(t, caveCutT + 1.224, 0.16));
        const loadSh    = snapInOut(t, caveCutT + 1.274, 0.28);

        setCharFace(hm, 'hero_grit');
        hm.root.position.set(0, -catchFall * 0.55, 1.05); hm.root.rotation.y = Math.PI;
        hm.legL.rotation.x = -catchFall * 0.85;
        hm.torso.rotation.x = catchFall * 0.34;
        hm.torso.rotation.y = -loadSh * 0.55;
        hm.armR.rotation.x = lerp(-1.15 * lookHand, -0.32, loadSh);
        hm.head.rotation.x = lookHand * 0.22;
        camera.position.set(-5.80, 3.70, 8.80); activeFocalTarget.set(0.20, 2.70, -0.60);
      } else {
        // SHOT 09D: Stone gives (strictly relative to splitHitT!)
        activeShotLabel = '09D';
        const punchU = snapIn(t, splitHitT - 0.160, 0.160);
        const recovU = snapInOut(t, splitHitT + 1.092, 0.35);
        setCharFace(hm, t >= splitHitT + 0.15 ? 'hero_calm' : 'hero_grit');
        hm.root.position.set(0, 0, 1.05 - punchU * 0.38); hm.root.rotation.y = Math.PI;
        hm.torso.rotation.y = lerp(-0.55, 0.44, punchU) * (1 - recovU * 0.7);
        hm.armR.rotation.x = lerp(-0.32, -1.80, punchU) * (1 - recovU * 0.45);

        // Focused hand-anchored fist flame (NO ugly giant body aura cylinder!)
        hm.root.updateMatrixWorld(true);
        if (hm.handR) {
          hm.handR.getWorldPosition(_tmpVec);
          palmFlame1.visible = true;
          palmFlame1.position.copy(_tmpVec).add(new THREE.Vector3(0, 0.1, -0.25));
          palmFlame1.rotation.set(-Math.PI * 0.5, 0, 0);
          palmFlame1.scale.setScalar(0.75 * (1 - recovU * 0.6));
        }

        // Hairline crack lights +72ms after contact, halves pivot outward cleanly!
        if (cGlow) cGlow.visible = (t >= splitHitT + 0.072 && t < splitHitT + 0.412);
        const sepU = easeOut(clamp01((t - (splitHitT + 0.112)) / 0.538));
        if (bL) { bL.position.set(-1.40 - sepU * 1.15, 0.0, 0); bL.rotation.z = sepU * 0.62; }
        if (bR) { bR.position.set(1.40 + sepU * 1.15, 0.0, 0); bR.rotation.z = -sepU * 0.62; }

        // Staggered granite fragments launching cleanly after contact
        const dtS = Math.max(0, t - splitHitT);
        for (const rs of REFS.sc9RockShards) {
          const ft = Math.max(0, dtS - rs.userData.delay);
          rs.visible = dtS > 0.03;
          if (rs.visible) {
            rs.position.set(rs.userData.vx * ft, Math.max(0.16, 1.75 + rs.userData.vy * ft - 9.4 * ft * ft), -1.6 + rs.userData.vz * ft);
            rs.rotation.x = ft * 9.0;
          }
        }
        // Receding camera shake starting STRICTLY one frame after contact (79.141s), decaying <1px within 300ms!
        const sh = t >= splitHitT + 0.033 ? Math.exp(-(t - splitHitT - 0.033) * 14) * 0.22 : 0;
        camera.position.set(4.80 + Math.sin(t * 68) * sh, 4.10 + Math.cos(t * 62) * sh, 9.80);
        activeFocalTarget.set(0.20, 2.50, -1.00);
      }
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 10: AT THE GATES (10A Opposing Traffic · 10B The Step · 10C Forward)
  // --------------------------------------------------------------------------
  else if (id === 10) {
    SETS[10].visible = true;
    scene.background.setHex(0x361612); scene.fog.color.setHex(0x461e16); scene.fog.density = 0.017;
    hemiLight.color.setHex(0xe28268); hemiLight.groundColor.setHex(0x2e1412); hemiLight.intensity = 0.88;
    keyLight.color.setHex(0xff9454); keyLight.intensity = 2.15; keyLight.position.set(-6, 13, 8);
    warmPoint.color.setHex(0xff5a18); warmPoint.intensity = 9.0; warmPoint.position.set(5.5, 3.6, -5.0);
    gradePass.uniforms.uWarmth.value = 0.46; windUniforms.uWindStrength.value = 1.45;
    updateParticles(REFS.sc10Ash, t, 'ash');

    const sWar = seg('s10_war'), sStep = seg('s10_step');
    const cut10CT = sStep.start + (sc.end - sStep.start) * 0.55;
    PROPS.war_banner.visible = true; PROPS.war_banner.position.set(-5.8, 0, -6.5);
    PROPS.war_banner2.visible = true; PROPS.war_banner2.position.set(5.8, 0, -6.5);

    // Background arrows high & clear of faces!
    for (const a of REFS.sc10Arrows) {
      const f = (t * 1.15 + Math.abs(a.userData.x0) * 0.17) % 1;
      a.position.set(a.userData.x0, a.userData.y0 + Math.sin(f * Math.PI) * 1.8 - f * 2.2, lerp(a.userData.z0, 8.0, f));
    }

    cap.root.visible = true; setCharFace(cap, 'captain_laugh');
    const capAdv = segU(t, sWar.start + 2.040, sc.end);
    cap.root.position.set(0, 0, lerp(-14.5, -7.2, capAdv)); cap.armR.rotation.x = -1.45;

    // Guards react to horn in staggered sequence (+100ms offset), then sprint on +/-4.8 lanes!
    const g1Head = snap(t, sWar.start + 0.218, 0.14);
    const g2Head = snap(t, sWar.start + 0.318, 0.14);
    const runU   = segU(t, sWar.start + 0.830, sc.end);
    g1.root.visible = true; setCharFace(g1, 'captain_horrified');
    g1.root.position.set(-4.8, 0, lerp(-4.5, 11.5, runU));
    g1.head.rotation.y = (1 - runU) * g1Head * 0.65;
    if (runU > 0.01) applyWalkStride(g1, t, 13.5, 0.80, 0);

    g2.root.visible = true; setCharFace(g2, 'captain_horrified');
    g2.root.position.set(4.8, 0, lerp(-5.8, 9.8, runU));
    g2.head.rotation.y = -(1 - runU) * g2Head * 0.65;
    if (runU > 0.01) applyWalkStride(g2, t + 0.35, 14.8, 0.85, 0); // offset stride phase!

    // Gary holds center until sStep.start, then plants deliberate forward step!
    hm.root.visible = true; setCharFace(hm, 'hero_calm');
    const stepU = segU(t, sStep.start + 0.054, sc.end);
    const hz = lerp(4.8, 2.2, stepU);
    hm.root.position.set(0, 0, hz); hm.root.rotation.y = Math.PI;
    if (stepU > 0.01) applyWalkStride(hm, t, 7.6, 0.44, 0, 0.06);

    if (t < sStep.start) {
      activeShotLabel = '10A';
      const a10T = sWar.end - 0.486;
      if (t >= a10T && t < a10T + 0.60) {
        const af = segU(t, a10T, a10T + 0.60);
        REFS.sc10HeroArrow.visible = true;
        REFS.sc10HeroArrow.position.set(lerp(-7.5, 7.5, af), 6.2, -3.5);
        REFS.sc10HeroArrow.rotation.set(0, Math.PI * 0.5, 0);
      }
      camera.position.set(3.40, 5.80, 13.60); activeFocalTarget.set(0.0, 3.00, -4.50);
    } else if (t < cut10CT) {
      // SHOT 10B: Low rear tracking — arrow passes shoulder, head NEVER flinches!
      activeShotLabel = '10B';
      const a10BT = sStep.start + 0.194;
      if (t >= a10BT && t < a10BT + 0.34) {
        const af = segU(t, a10BT, a10BT + 0.34);
        REFS.sc10HeroArrow.visible = true;
        REFS.sc10HeroArrow.position.set(1.55, 3.85, lerp(-5.5, 8.5, af));
        REFS.sc10HeroArrow.rotation.set(0, 0, 0);
      }
      camera.position.set(2.20, 3.00, hz + 6.40); activeFocalTarget.set(0.0, 3.00, hz - 5.20);
    } else {
      // SHOT 10C: Frontal tracking reverse — warm gate edge sweeps brow, chin rises slightly!
      activeShotLabel = '10C';
      const warmSweep = pulse(t, cut10CT + 0.188, 0.16);
      accentPoint.color.setHex(0xff8c38); accentPoint.intensity = warmSweep * 4.5; accentPoint.position.set(1.6, 4.4, hz - 2.0);
      hm.head.rotation.x = -snapInOut(t, cut10CT + 0.428, 0.20) * 0.08;
      camera.position.set(0.50, 3.50, hz - 6.60); activeFocalTarget.set(0.0, 3.40, hz);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 11: THE CATCH (11A Profile · 11B 650ms Held Steel · 11C 2-Frame B&W Break · 11D Captain!)
  // --------------------------------------------------------------------------
  else if (id === 11) {
    SETS[11].visible = true;
    scene.background.setHex(0x180e14); scene.fog.color.setHex(0x221218); scene.fog.density = 0.017;
    hemiLight.color.setHex(0xa87c7c); hemiLight.groundColor.setHex(0x24161a); hemiLight.intensity = 0.98;
    keyLight.color.setHex(0xffae62); keyLight.intensity = 2.35; keyLight.position.set(8, 12, 7);
    rimLight.color.setHex(0xb4d4ff); rimLight.intensity = 1.55; rimLight.position.set(-6, 8, 6);
    warmPoint.color.setHex(0xff5c18); warmPoint.intensity = 7.2; warmPoint.position.set(-5.5, 3.5, -4.5);
    windUniforms.uWindStrength.value = 1.35;
    updateParticles(REFS.sc10Ash, t, 'embers');

    const [dStart, dEnd] = AUDIO_META.drops.blade; // 91.5993 .. 92.2493
    const cut11DT = dEnd + 0.650;                  // 92.899s
    const afterBreak = t >= dEnd;
    const shT = afterBreak ? clamp01((t - dEnd) / 1.25) : 0;

    // EXACT 2-FRAME B&W MANGA IMPACT ART on f2768-2769 (0.0 on f2770+!)
    gradePass.uniforms.uImpactFlash.value = evalTwoFrameImpact(t, dEnd);

    // Duelists cleanly separated in profile: Gary z=+2.0, Captain z=-2.2!
    hm.root.visible = true; setCharFace(hm, 'hero_calm'); hm.root.position.set(0, 0, 2.0); hm.root.rotation.y = Math.PI;
    cap.root.visible = true; cap.root.position.set(0, 0, -2.2);
    const capBlink = t >= dEnd + 2.800 && t < dEnd + 2.970;
    setCharFace(cap, !afterBreak ? 'captain_laugh' : (capBlink ? 'captain_blink' : 'captain_horrified'));
    g1.root.visible = afterBreak && t < cut11DT; setCharFace(g1, 'captain_horrified'); g1.root.position.set(-4.8, 0, -0.4); g1.root.rotation.y = 1.3;

    // Blade choreography relative to dStart/dEnd (immune to CI TTS drift!)
    const raiseU = snapInOut(t, dStart - 1.80, 0.730);
    const swingU = snapIn(t, dStart - 0.300, 0.270);
    const catchU = snap(t, dStart - 0.140, 0.140);
    const gripYield = snapInOut(t, dStart + 0.140, 0.24) * (afterBreak ? 0 : 1);
    const twistU = afterBreak ? snap(t, dEnd, 0.120) : 0;
    const laughU = t >= sc.start + 1.05 && t < dStart - 1.10 ? Math.sin(clamp01((t - (sc.start + 1.05)) / 1.1) * Math.PI) : 0;
    const slumpU = snapInOut(t, dEnd + 1.23, 0.55);
    const eyesDrop = snapInOut(t, dEnd + 1.85, 0.65);

    cap.head.rotation.x = !afterBreak ? -0.22 * laughU : (0.14 * snapInOut(t, dEnd + 0.57, 0.35) + 0.18 * eyesDrop);
    cap.armR.rotation.x = lerp(-0.65, -2.78, raiseU) + lerp(0.0, 1.56, swingU) + slumpU * 0.42;
    cap.armR.rotation.z = lerp(0.10, 0.34, swingU);
    cap.torso.rotation.y = lerp(-0.42 * raiseU, 0.28, swingU);
    if (afterBreak) cap.torso.rotation.x = -0.18 * Math.exp(-shT * 4.5);

    hm.armL.rotation.x = lerp(-0.22, -1.48, catchU); hm.armL.rotation.z = lerp(0.0, 0.12, catchU);
    hm.armL.rotation.y = twistU * 0.52;

    // Sword anchored cleanly into Captain's hand & caught flush in Gary's outstretched left palm (world x=+1.18) so gleaming silver blade rises prominently in 11B!
    const sb = PROPS.shatter_blade; sb.visible = true;
    const swAngle = lerp(-0.52, 0.94, swingU) + gripYield * 0.04;
    sb.position.set(lerp(1.42, 1.18, swingU), lerp(4.82, 2.55, swingU) - slumpU * 0.35, lerp(-2.05, -0.82, swingU));
    sb.rotation.set(swAngle, -0.36, 0.32);

    const intactNode = sb.getObjectByName('Sword_Intact');
    if (intactNode) intactNode.visible = !afterBreak;
    sb.traverse((o) => {
      if (o.name.startsWith('Shard_')) {
        o.visible = afterBreak;
        if (afterBreak) {
          const idx = parseInt(o.name.split('_')[1], 10);
          const row = Math.floor(idx / 2);
          const col = idx < 16 ? (idx % 2 === 0 ? -0.09 : 0.09) : (idx === 16 ? -0.05 : 0.05);
          const y0 = idx < 16 ? 0.32 + row * 0.32 : (idx === 16 ? 2.98 : 3.04);
          // Fan all 18 shards cleanly away from faces; Shard_7 leads descending eye-line!
          const a = idx === 7 ? 0.42 : (idx * 2.39996);
          const spd = idx === 7 ? 4.2 : (5.4 + (idx % 5) * 1.5);
          o.position.set(col + Math.cos(a) * spd * shT, Math.max(-2.6, y0 + (2.4 + (idx % 4) * 1.2) * shT - 9.8 * shT * shT), Math.sin(a) * spd * shT);
          o.rotation.set(shT * (9 + idx), shT * (7 + idx * 0.5), shT * 11);
        }
      }
    });

    REFS.sc11Shock.material.opacity = (afterBreak && t >= dEnd + 0.067) ? Math.max(0, 0.42 - shT * 0.85) : 0;
    REFS.sc11Shock.scale.setScalar(0.55 + shT * 5.2);

    if (t < dStart) {
      activeShotLabel = '11A';
      camera.position.set(7.20, 3.80, 2.20); activeFocalTarget.set(0.0, 3.20, -0.20);
    } else if (t < dEnd) {
      // SHOT 11B: Tight static side insert during 650ms silence (gleaming blade edge cleanly readable against open palm!)
      activeShotLabel = '11B';
      accentPoint.color.setHex(0xe2f2ff); accentPoint.intensity = 8.5; accentPoint.position.set(1.6, 4.1, 1.1);
      camera.position.set(5.15, 3.86, 2.25); activeFocalTarget.set(0.25, 3.28, 0.08);
    } else if (t < cut11DT) {
      // SHOT 11C: 2-frame B&W impact -> return to color on f2770 -> shards fan out!
      activeShotLabel = '11C';
      const sh = t >= dEnd + 0.067 ? Math.exp(-(t - dEnd - 0.067) * 12) * 0.18 : 0;
      camera.position.set(7.40 + Math.sin(t * 65) * sh, 3.90 + Math.cos(t * 60) * sh, 2.60);
      activeFocalTarget.set(0.0, 3.00, -0.30);
    } else {
      // SHOT 11D: Completely steady unobstructed reaction close-up on terrified Captain!
      activeShotLabel = '11D';
      camera.position.set(2.60, 3.90, 1.00); activeFocalTarget.set(0.0, 3.70, -2.20);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 12: HOME AGAIN (12A Rise · 12B Palm Proof · 12C Window + Insert E The Line Breaks!)
  // --------------------------------------------------------------------------
  else if (id === 12) {
    const sRise = seg('s12_rise'), sGate = seg('s12_gate');
    const cut12BT = sRise.start + (sRise.end - sRise.start) * 0.55; // 99.665s
    const insE0   = sGate.start + 1.857;                            // 103.800s (Insert E start!)
    const insE1   = sGate.start + 3.457;                            // 105.400s (Insert E end!)

    if (t >= insE0 && t < insE1) {
      // INSERT E: The line breaks (103.800-105.400s, f3114-3161) — 58 deg low road barrier shot!
      activeShotLabel = 'InsertE';
      setCamFOV(58);
      SETS[13].visible = true;
      REFS.sc14Rays.visible = false; REFS.sc13Breach.visible = true;
      scene.background.setHex(0x101c30); scene.fog.color.setHex(0x142238); scene.fog.density = 0.015;
      hemiLight.color.setHex(0x7aa8e0); hemiLight.groundColor.setHex(0x1c222e); hemiLight.intensity = 0.86;
      keyLight.color.setHex(0x98c4f8); keyLight.intensity = 1.75; keyLight.position.set(-6, 14, 10);
      const siren = Math.sin(t * 14) > 0;
      accentPoint.color.setHex(siren ? 0x2c78ff : 0xff2c38); accentPoint.intensity = 4.5; accentPoint.position.set(-3, 4, 4);
      updateParticles(REFS.sc13Ash, t, 'embers');

      // Overturned car with spinning wheel jumping on axle when monster foot stomps at 104.200s!
      const stompU = snapIn(t, insE0 + 0.12, 0.28); // lands exact at 104.200s!
      const wheelJump = t >= insE0 + 0.467 ? Math.sin(clamp01((t - (insE0 + 0.467)) / 0.18) * Math.PI) * 0.24 : 0;
      PROPS.overturned_car.visible = true;
      PROPS.overturned_car.position.set(-4.2, 0.90 + wheelJump * 0.5, -2.5);
      PROPS.overturned_car.rotation.set(0.28, 0.52, 2.68);
      const spinW = PROPS.overturned_car.getObjectByName('Car_SpinWheel');
      if (spinW) spinW.rotation.x = t * 14.0;

      // Bending guardrail post (104.000s) + dropped brass insignia under car flashing at 105.067s!
      const bar = PROPS.road_barrier; bar.visible = true;
      bar.position.set(-1.2, 0, 1.2); bar.rotation.y = 0.14;
      const postBend = bar.getObjectByName('Barrier_PostBend');
      if (postBend) postBend.rotation.x = snap(t, insE0 + 0.200, 0.28) * 0.58;
      const badgeFlash = pulse(t, insE0 + 1.267, 0.10);
      warmPoint.color.setHex(0xffd868); warmPoint.intensity = badgeFlash * 7.0; warmPoint.position.set(-1.2, 0.45, 2.4);

      // Massive clawed monster foot stomping directly onto white painted road stripe (x=1.45, z=-3.8) — upper body kept out of frame!
      mon.root.visible = true;
      mon.root.position.set(0.0, lerp(0.85, 0.0, stompU), -3.85);
      if (mon.legR) mon.legR.rotation.x = lerp(-0.32, 0.0, stompU);

      // Hunter 1 vaults bent rail, Hunter 2 starts after him then hesitates looking back!
      const v1 = segU(t, insE0 + 0.50, insE1);
      b1.root.visible = true; setCharFace(b1, 'captain_horrified');
      b1.root.position.set(lerp(-2.2, -5.4, v1), Math.sin(clamp01((t - (insE0 + 0.667)) / 0.36) * Math.PI) * 1.15, lerp(-0.5, 4.2, v1));
      b1.root.rotation.y = -0.65; applyWalkStride(b1, t, 15.0, 0.85, b1.root.position.y);

      const v2 = segU(t, insE0 + 0.72, insE1);
      const hesit = snapInOut(t, insE0 + 0.900, 0.32);
      b2.root.visible = true; setCharFace(b2, 'captain_horrified');
      b2.root.position.set(lerp(2.6, 4.2, v2 * 0.55), 0, lerp(-1.8, 1.4, v2 * 0.55));
      b2.root.rotation.y = lerp(0.25, 2.35, hesit);
      applyWalkStride(b2, t, 11.0 * (1 - hesit * 0.6), 0.55, 0);

      // Low 58 deg camera cleanly just above broken barrier edge so foot, wheel, rail & fleeing hunters are 100% unobstructed!
      const stompShake = t >= insE0 + 0.400 ? Math.exp(-(t - (insE0 + 0.400)) * 14) * 0.12 : 0;
      camera.position.set(-1.65, 1.38 + stompShake, 5.20);
      activeFocalTarget.set(0.55, 1.42, -2.50);
      camera.lookAt(activeFocalTarget);
      activeSightIgnore = ['RoadBarrier', 'Rail_', 'Post_', 'OverturnedCar', 'ToweringMonster', 'HunterBully'];
    } else {
      // Apartment (12A, 12B, 12C)
      SETS[4].visible = true; REFS.sc4Alley.visible = false; REFS.sc4Apt.visible = true;
      scene.background.setHex(0x0f1e34); scene.fog.color.setHex(0x11223a); scene.fog.density = 0.019;
      hemiLight.color.setHex(0x80b0e4); hemiLight.groundColor.setHex(0x1a2232); hemiLight.intensity = 0.86;
      keyLight.color.setHex(0x9ecaf6); keyLight.intensity = 1.55; keyLight.position.set(4, 9, 4);
      REFS.aptBulbMat.emissiveIntensity = 0.32;
      const siren = Math.sin(t * 14) > 0;
      const sirenActive = t >= sGate.start;
      REFS.aptWindowMat.emissive.setHex(sirenActive ? (siren ? 0x2664c6 : 0x942428) : 0x244878);
      REFS.aptWindowMat.emissiveIntensity = sirenActive ? 1.35 : 0.85;
      gradePass.uniforms.uWarmth.value = -0.25;

      const capProp = PROPS.game_capsule; capProp.visible = true;
      capProp.position.set(-1.6, 0, 0.2); capProp.rotation.y = Math.PI * 0.5;
      setCapsuleGlow(capProp, 0.72);
      const lid = capProp.getObjectByName('Capsule_LidPivot');

      hh.root.visible = true;
      if (t < cut12BT) {
        // SHOT 12A: Same machine (96.991-99.665s) — repeats 05A hinge angle, calm eyes open 98.041s -> lid opens 98.161-98.481s -> sits upright 98.421-98.971s!
        activeShotLabel = '12A';
        const lidU = snap(t, sRise.start + 0.120, 0.320); // 98.161 -> 98.481s
        const sitU = snapInOut(t, sRise.start + 0.380, 0.550); // 98.421 -> 98.971s
        if (lid) { lid.visible = true; lid.rotation.z = lerp(0.0, 1.32, lidU); }
        capProp.add(hh.root);
        if (hh.contactShadow) hh.contactShadow.visible = false;
        setCharFace(hh, t >= sRise.start ? 'hero_calm' : 'hero_closed');
        hh.root.scale.setScalar(0.80);
        // Preserves continuous 0.80 scale inside cradle while rising cleanly to upright seated pose!
        hh.root.position.set(0.0, lerp(1.70, 1.80, sitU), lerp(2.24, 1.25, sitU));
        hh.root.rotation.set(lerp(-Math.PI * 0.5, 0.0, sitU), 0.0, 0.0);
        hh.legL.rotation.x = lerp(0.0, -1.42, sitU); hh.legR.rotation.x = lerp(0.0, -1.42, sitU);
        hh.armL.rotation.x = lerp(0.0, 0.35, Math.sin(sitU * Math.PI));
        if (t >= cut12BT - 0.25) hh.head.rotation.x = snapInOut(t, cut12BT - 0.25, 0.22) * 0.22;

        camera.position.set(lerp(3.80, 4.80, sitU), lerp(5.15, 4.35, sitU), lerp(6.80, 6.40, sitU));
        activeFocalTarget.set(-0.60, lerp(1.90, 3.15, sitU), 0.10);
        activeSightIgnore = ['GameCapsule', 'Lid', 'Wall_', 'Base', 'HeroHunter'];
      } else if (t < sGate.start) {
        // SHOT 12B: The proof — forearm rotates palm up, twin flame tongues curl cleanly ABOVE open palm!
        activeShotLabel = '12B';
        if (lid) { lid.visible = true; lid.rotation.z = 1.32; }
        const rotPalm = snapInOut(t, cut12BT + 0.36, 0.38);
        const sparkU  = snap(t, cut12BT + 0.82, 0.22);
        const curlU   = snapInOut(t, cut12BT + 1.12, 0.45);
        setCharFace(hh, t >= sGate.start - 0.58 ? 'hero_soften' : 'hero_calm');
        hh.root.position.set(1.15, 0, -0.55); hh.root.rotation.y = 0.22;
        hh.armR.rotation.x = -1.24; hh.armR.rotation.z = 0.16; hh.armR.rotation.y = rotPalm * 0.42;
        hh.head.rotation.y = 0.18 * curlU;

        hh.root.updateMatrixWorld(true);
        if (hh.handR && sparkU > 0.02) {
          hh.handR.getWorldPosition(_tmpVec);
          palmFlame1.visible = true;
          palmFlame1.position.copy(_tmpVec).add(new THREE.Vector3(0.06, 0.58 * curlU + 0.24, 0.18));
          palmFlame1.rotation.set(0, 0, 0);
          palmFlame1.scale.setScalar(0.22 + curlU * 0.38);
          palmFlame2.visible = curlU > 0.1;
          palmFlame2.position.copy(_tmpVec).add(new THREE.Vector3(-0.14, 0.44 * curlU + 0.20, 0.26));
          palmFlame2.rotation.set(0.16, 0, 0.26);
          palmFlame2.scale.setScalar(0.16 + curlU * 0.28);
        }
        warmPoint.color.setHex(0xff781e); warmPoint.intensity = sparkU * 5.2; warmPoint.position.set(2.35, 3.25, 0.65);
        camera.position.set(3.55, 3.60, 5.20); activeFocalTarget.set(1.30, 3.15, -0.15);
      } else {
        // SHOT 12C: Outside (resumed cleanly after Insert E, relative to sGate.start & insE1!)
        activeShotLabel = '12C';
        if (lid) { lid.visible = true; lid.rotation.z = 1.32; }
        const headTurn = snapInOut(t, sGate.start + 0.350, 0.240);
        const bodyTurn = snapInOut(t, sGate.start + 0.417, 0.280); // shoulders follow head by 2 frames!
        const resolveT = snapInOut(t, insE1 + 0.300, 0.45);
        setCharFace(hh, 'hero_calm');
        hh.root.position.set(1.15, 0, -0.55);
        hh.root.rotation.y = lerp(0.22, 2.55, bodyTurn) + resolveT * 0.22;
        hh.head.rotation.y = lerp(0.0, 0.45, headTurn - bodyTurn * 0.85);
        hh.armR.rotation.x = lerp(-1.24, -0.10, snap(t, sGate.start + 0.484, 0.24));

        // Roar rattles pane -> monster shadow covers window -> tiny hunters flee below!
        const roarT = sGate.start + 1.000;
        const roarVib = t >= roarT && t < roarT + 0.41 ? Math.sin(t * 64) * Math.exp(-(t - roarT) * 8) * 0.09 : 0;
        const shadU = snapInOut(t, sGate.start + 1.437, 0.65);
        REFS.sc12WindowShadow.material.opacity = shadU * 0.72;
        REFS.sc12WindowShadow.position.y = lerp(6.4, 4.7, shadU);
        if (t >= insE1 - 0.700) {
          const fleeU = segU(t, insE1 - 0.700, sc.end - 0.187);
          REFS.sc12FleeSil.forEach((s, i) => { s.visible = true; s.position.x = lerp(3.4 - i * 0.9, 0.4 - i * 0.5, fleeU); });
        }
        const panU = snapInOut(t, sGate.start + 0.350, 0.30);
        camera.position.set(3.20 + roarVib, 3.90 + roarVib * 0.7, 4.80);
        activeFocalTarget.set(lerp(1.25, 2.20, panU), lerp(3.20, 4.35, panU), lerp(-0.20, -6.20, panU));
      }
      camera.lookAt(activeFocalTarget);
    }
  }

  // --------------------------------------------------------------------------
  // SCENE 13: ONE STRIKE (13A Shadow · 13B Calm Walk · 13C 600ms Coil+160ms Ext · 13D 2-Frame B&W + Fall!)
  // --------------------------------------------------------------------------
  else if (id === 13) {
    SETS[13].visible = true;
    REFS.sc14Rays.visible = false; REFS.sc13Breach.visible = true;
    scene.background.setHex(0x101e34); scene.fog.color.setHex(0x14243c); scene.fog.density = 0.015;
    hemiLight.color.setHex(0x7aaae2); hemiLight.groundColor.setHex(0x1c202c); hemiLight.intensity = 0.86;
    keyLight.color.setHex(0x98c6ff); keyLight.intensity = 1.85; keyLight.position.set(-7, 16, 10);
    rimLight.color.setHex(0x7ac4ff); rimLight.intensity = 1.45; rimLight.position.set(8, 10, -10); // cool rim on monster ridges!
    updateParticles(REFS.sc13Ash, t, 'embers');

    PROPS.overturned_car.visible = true; PROPS.overturned_car.position.set(-6.4, 0.9, -4.5); PROPS.overturned_car.rotation.set(0.3, 0.5, 2.65);
    PROPS.overturned_car2.visible = true; PROPS.overturned_car2.position.set(6.8, 0.8, -1.5); PROPS.overturned_car2.rotation.set(-0.2, -0.7, -2.55);
    const bar = PROPS.road_barrier; bar.visible = true; bar.position.set(-4.6, 0, 1.5); bar.rotation.y = 0.25;
    const postBend = bar.getObjectByName('Barrier_PostBend'); if (postBend) postBend.rotation.x = 0.58;

    const sCalm = seg('s13_calm');
    const [dStart, dEnd] = AUDIO_META.drops.strike; // 115.7045 .. 116.3045
    const inSilence = t >= dStart && t < dEnd;
    const hit = t >= dEnd;
    const dtH = Math.max(0, t - dEnd);

    // EXACT 2-FRAME B&W MANGA IMPACT ART on f3490-3491 (color returns cleanly on f3492!)
    gradePass.uniforms.uImpactFlash.value = evalTwoFrameImpact(t, dEnd);

    // Last hunter clears car axle early in 13A
    b1.root.visible = t < sCalm.start - 1.2; setCharFace(b1, 'captain_horrified');
    const flee13 = segU(t, sc.start, sc.start + 3.0);
    b1.root.position.set(lerp(-5.2, -10.5, flee13), 0, lerp(-1.2, 6.5, flee13)); applyWalkStride(b1, t, 14.5, 0.82, 0);

    // Briggs trapped to the side of monster silhouette (+3.8, -2.2) with DENTED LEFT PAULDRON & LOOSENED STRAP!
    ld.root.visible = true; setCharFace(ld, 'briggs_tremble');
    ld.root.position.set(3.85, -0.88, -2.20); ld.root.rotation.set(-0.22, -0.52, 0.16);
    if (ld.pauldronL) { ld.pauldronL.rotation.set(0.24, 0.12, 0.42); ld.pauldronL.scale.set(0.92, 0.86, 1.0); }
    if (ld.looseStrap) ld.looseStrap.rotation.z = -0.35;
    const duckU = snapInOut(t, kw('trash2', sc.start + 2.27), 0.35) * (1 - snapInOut(t, sCalm.start + 0.46, 0.30));
    ld.armL.rotation.x = -1.35 * duckU; // shields face on "trash"!
    ld.head.rotation.x = -0.32 + duckU * 0.25 + Math.sin(t * 22) * 0.03;

    // FULL-SCALE AUTHORED TOWERING MONSTER (Torso Y=3.40 -> maxY=10.875!)
    // Planted completely still until exact punch contact!
    mon.root.visible = true;
    const roar13T = sc.start + 0.900;
    const roarOpen = t >= roar13T && t < roar13T + 1.70 ? Math.sin(clamp01((t - roar13T) / 0.65) * Math.PI) : 0;
    const lookGary = snapInOut(t, sCalm.start + 0.594, 0.35);
    const widenStance = snapInOut(t, sCalm.start + 1.586, 0.85);
    if (!hit) {
      mon.root.position.set(0.0, 0.0, -5.80);
      if (mon.head) {
        mon.head.rotation.x = lerp(0.14, 0.04, lookGary); // dips 8 deg toward Briggs, then looks at Gary!
        mon.head.rotation.y = lerp(-0.34, 0.02, lookGary);
      }
      // Explicitly key jaw & both claws (arrested completely still during 600ms silence 115.705-116.304!)
      if (mon.jaw) mon.jaw.rotation.x = inSilence ? 0.16 : (0.12 + roarOpen * 0.32);
      if (mon.armL) mon.armL.rotation.x = inSilence ? -0.72 : (-0.82 - widenStance * 0.12);
      if (mon.armR) mon.armR.rotation.x = inSilence ? -0.96 : (-1.18 + widenStance * 0.14);
      if (mon.legL) mon.legL.rotation.z = -widenStance * 0.08;
      if (mon.legR) mon.legR.rotation.z = widenStance * 0.08;
    } else {
      // f3490 contact -> f3491 chest yields -> f3496 feet clear asphalt -> back slams asphalt at (-3.15, 1.74, -7.80) clearly visible screen-left!
      const recoilU = snap(t, dEnd + 0.033, 0.16);
      const launchU = easeOut(clamp01((t - (dEnd + 0.215)) / 0.365));
      mon.root.position.set(lerp(0.0, -3.15, launchU), lerp(0.0, 1.74, launchU), lerp(-5.80, -7.80, launchU));
      mon.root.rotation.set(lerp(0.0, -1.42, launchU), lerp(0.0, 0.45, launchU), 0.0);
      if (mon.torso) mon.torso.rotation.x = -0.18 * recoilU * (1 - launchU * 0.6);
      if (mon.jaw) mon.jaw.rotation.x = 0.20;
      if (mon.armL) { mon.armL.rotation.x = -0.45; mon.armL.rotation.z = -0.22; }
      if (mon.armR) { mon.armR.rotation.x = -0.52; mon.armR.rotation.z = 0.22; }
      if (mon.contactShadow) mon.contactShadow.visible = launchU < 0.05;
      if (mon.chestCore) mon.chestCore.visible = t < dEnd + 0.580;
      // Cool moonlit rim light illuminating the fallen 10ft obsidian beast & hollow dark chest cavity!
      coldPoint.color.setHex(0x6ec8ff); coldPoint.intensity = launchU * 14.0; coldPoint.position.set(-3.2, 4.8, -5.6);
    }

    // Core ejects & skids toward Gary at dEnd+0.580s, stopping with polished pale facet up at (0.35, 0.36, 1.55)!
    const core = PROPS.monster_core;
    if (t >= dEnd + 0.580) {
      const skidU = easeOut(clamp01((t - (dEnd + 0.580)) / 0.870));
      core.visible = true;
      core.position.set(lerp(-1.2, 0.35, skidU), 0.36 + Math.max(0, Math.sin(skidU * Math.PI)) * 0.65 * (1 - skidU), lerp(-9.0, 1.55, skidU));
      core.rotation.set(0.28, lerp(4.2, 0.22, skidU), -0.32);
    }

    // Gary's CALM MEASURED WALK relative to sCalm & dStart!
    hh.root.visible = true; setCharFace(hh, 'hero_calm');
    const plantT   = dStart - 0.355;
    const walk13U  = segU(t, sCalm.start, plantT);
    const drawHeat = snapInOut(t, plantT - 0.70, 0.65);
    const hipTurn  = snapInOut(t, dEnd - 0.285, 0.14);
    const extU     = snapIn(t, dEnd - 0.160, 0.160);
    const dropGuard = snapInOut(t, dEnd + 2.40, 0.60);

    const hz = t < sCalm.start ? 7.2 : lerp(7.2, -2.55, walk13U) - (hit ? 0.45 : extU * 0.42);
    const hx = hit ? lerp(0.25, 0.95, snap(t, dEnd + 0.10, 0.35)) : 0.25;
    hh.root.position.set(hx, 0, hz); hh.root.rotation.y = Math.PI;
    if (t >= sCalm.start && t < plantT) {
      applyWalkStride(hh, t, 7.2, 0.42, 0, 0.05);
    }
    hh.torso.rotation.y = t < dStart ? (-0.42 * drawHeat) : lerp(-0.56, 0.44, hit ? 1.0 : Math.max(hipTurn * 0.25, extU)) * (1 - dropGuard * 0.85);
    hh.armR.rotation.x  = t < dStart ? lerp(-0.55, -0.35, drawHeat) : lerp(-0.32, -1.86, hit ? 1.0 : extU * 0.94) * (1 - dropGuard * 0.78);

    // Concentrated hand-anchored fist flame
    hh.root.updateMatrixWorld(true);
    if (t >= sCalm.start && t < dEnd + 2.20 && hh.handR) {
      hh.handR.getWorldPosition(_tmpVec);
      const tight = inSilence ? 0.62 : (hit ? Math.max(0, 1.35 * (1 - dtH * 0.65)) : lerp(0.85, 0.58, drawHeat));
      if (tight > 0.05) {
        palmFlame1.visible = true;
        palmFlame1.position.copy(_tmpVec).add(new THREE.Vector3(0, 0.08, -0.22));
        palmFlame1.rotation.set(-Math.PI * 0.5, 0, 0);
        palmFlame1.scale.setScalar(tight);
      }
    }
    warmPoint.color.setHex(0xff6414);
    warmPoint.intensity = t < sCalm.start ? 0 : (inSilence ? 7.5 : (hit ? Math.max(0, 14.0 * (1 - dtH * 0.65)) : 5.5));
    warmPoint.position.set(-0.2, 3.2, hz - 1.0);
    bloomPass.strength = hit ? Math.max(0.30, 0.54 - dtH * 0.20) : 0.34;

    const shockU = clamp01(dtH / 1.115);
    REFS.sc13Shock.material.opacity = (hit && dtH > 0.067 && shockU < 1.0) ? (1 - shockU) * 0.72 : 0;
    REFS.sc13Shock.scale.setScalar(1.0 + shockU * 12.5);

    for (const db of REFS.sc13Debris) {
      if (!hit) db.position.set(db.userData.x0, 0.22, db.userData.z0);
      else {
        const dtD = Math.min(dtH, db.userData.restT);
        db.position.set(db.userData.x0 + db.userData.vx * dtD, Math.max(0.22, 0.28 + db.userData.vy * dtD - 10.5 * dtD * dtD), db.userData.z0 + db.userData.vz * dtD);
        db.rotation.x = dtD * 7.5;
      }
    }

    if (t < sCalm.start) {
      activeShotLabel = '13A';
      camera.position.set(4.80, 2.80, 6.20); activeFocalTarget.set(0.60, 4.60, -5.20);
    } else if (t < dStart) {
      activeShotLabel = '13B';
      const camZ = lerp(16.26, 6.80, snapInOut(t, sCalm.start, plantT - sCalm.start));
      camera.position.set(3.20, 2.50, camZ); activeFocalTarget.set(0.0, 4.40, -5.80);
    } else if (inSilence) {
      // SHOT 13C: Clean front 3/4 close-up showing Gary's focused face & coiled blazing fist!
      activeShotLabel = '13C';
      camera.position.set(-3.15, 3.72, -5.85); activeFocalTarget.set(0.15, 3.42, hz - 0.15);
      mon.root.visible = false; // behind camera in front 3/4 CU so monster body never clips lens!
    } else {
      // SHOT 13D: Wide elevated impact showing Gary, Briggs AND the entire 10ft felled titan on screen-left!
      activeShotLabel = '13D';
      const kick1 = t >= dEnd + 0.067 ? Math.exp(-(t - dEnd - 0.067) * 10) * 0.28 : 0;
      const kick2 = t >= dEnd + 0.580 ? Math.exp(-(t - dEnd - 0.580) * 14) * 0.16 : 0;
      camera.position.set(5.40 + Math.sin(t * 68) * kick1, 5.15 + Math.cos(t * 62) * (kick1 + kick2), 9.20);
      activeFocalTarget.set(-0.75, 2.35, -5.80);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 14: THE REVERSAL (14A Briggs · 14B + Insert F Core Choice · 14C Payback · 14D Loop!)
  // --------------------------------------------------------------------------
  else {
    const sCore = seg('s14_core'), sPay = seg('s14_payback');
    const insF0 = sCore.start + 2.510; // 126.700s (Insert F start!)
    const insF1 = sCore.start + 3.410; // 127.600s (Insert F end!)
    const endCapsule = t >= aptCutTime;

    if (!endCapsule) {
      SETS[14].visible = true;
      REFS.sc14Rays.visible = true; REFS.sc13Breach.visible = false;
      scene.background.setHex(0x462814); scene.fog.color.setHex(0x58321a); scene.fog.density = 0.015;
      hemiLight.color.setHex(0xffd08e); hemiLight.groundColor.setHex(0x362214); hemiLight.intensity = 0.94;
      keyLight.color.setHex(0xffbc62); keyLight.intensity = 2.25; keyLight.position.set(2, 11, -10);
      warmPoint.color.setHex(0xffb444); warmPoint.intensity = 5.5; warmPoint.position.set(1.2, 3.8, 2.2);
      gradePass.uniforms.uWarmth.value = 0.48; windUniforms.uWindStrength.value = 0.85;
      updateParticles(REFS.sc13Ash, t, 'ash');

      // Fallen monster stays 100% frozen in exact same rest pose (-3.15, 1.74, -7.80) with DARK empty chest socket!
      mon.root.visible = true; mon.root.position.set(-3.15, 1.74, -7.80); mon.root.rotation.set(-1.42, 0.45, 0.0);
      if (mon.jaw) mon.jaw.rotation.x = 0.20;
      if (mon.armL) { mon.armL.rotation.x = -0.45; mon.armL.rotation.z = -0.22; }
      if (mon.armR) { mon.armR.rotation.x = -0.52; mon.armR.rotation.z = 0.22; }
      if (mon.chestCore) mon.chestCore.visible = false;
      if (mon.contactShadow) mon.contactShadow.visible = false;

      // Kneeling trembling Briggs with DENTED LEFT PAULDRON & LOOSENED STRAP preserved!
      const sBriggs = seg('s14_briggs');
      const pickT   = kw('picked', sCore.start + 4.00) - 0.064;
      const smileT  = kw('smiled', sCore.end - 0.58) - 0.085;
      ld.root.visible = true;
      const briggsFlinch = t >= insF0 + 0.333 && t < insF0 + 0.633 ? Math.sin(clamp01((t - (insF0 + 0.333)) / 0.30) * Math.PI) : 0;
      const stopTrem = t >= kw('how', sBriggs.end - 0.33);
      setCharFace(ld, t >= sBriggs.end + 0.25 && t < sCore.start ? 'briggs_dread_shut' : 'briggs_tremble');
      ld.root.position.set(-3.20, -0.88, 3.40); ld.root.rotation.y = 2.35;
      ld.legL.rotation.x = -1.45; ld.legR.rotation.x = -1.45;
      if (ld.pauldronL) { ld.pauldronL.rotation.set(0.24, 0.12, 0.42); ld.pauldronL.scale.set(0.92, 0.86, 1.0); }
      if (ld.looseStrap) ld.looseStrap.rotation.z = -0.35;
      const chinClimb = snapInOut(t, sBriggs.start, 0.60);
      const trem = (!stopTrem && t >= sBriggs.start + 0.90) ? Math.sin(t * 28) * 0.045 : 0;
      ld.head.rotation.x = lerp(-0.08, -0.34, chinClimb) + briggsFlinch * 0.22;
      ld.torso.rotation.z = trem;
      ld.armR.rotation.x = -0.45 - snapInOut(t, sBriggs.start + 0.50, 0.25) * 0.18;

      // Gary's SEPARATED decision -> reach -> pick up -> level-shouldered chest lift @(540,1020) -> turn facet -> smile -> turn away!
      const bendReach = snapInOut(t, pickT - 0.430, 0.430) * (1 - snapInOut(t, pickT + 0.150, 0.400));
      const liftU     = snapInOut(t, pickT + 0.070, 0.480);
      const rotFacet  = snapInOut(t, pickT + 1.640, 0.650);
      const turnHead  = snapInOut(t, sPay.end - 0.150, 0.350);
      const turnBody  = snapInOut(t, sPay.end - 0.083, 0.480);

      hh.root.visible = true;
      const almostSpeak = t >= sCore.start + 1.00 && t < sCore.start + 2.08;
      setCharFace(hh, t >= smileT ? 'hero_payback' : (almostSpeak ? 'hero_parted' : 'hero_calm'));
      hh.root.position.set(0.35, 0, 0.20 - turnBody * 1.45);
      hh.root.rotation.y = lerp(0.0, Math.PI - 0.30, turnBody);
      hh.torso.rotation.x = bendReach * 0.46;
      hh.head.rotation.x = t >= sCore.start + 2.08 && t < pickT + 0.45 ? 0.26 * (1 - liftU) : (t >= sPay.start ? 0.08 : 0.0);
      hh.head.rotation.y = turnHead * 0.45 * (1 - turnBody);
      hh.armR.rotation.x = lerp(-0.18, -1.24, Math.max(bendReach, liftU));
      hh.armR.rotation.z = lerp(0.0, -0.22, liftU);
      hh.armR.rotation.y = lerp(0.0, -0.78, liftU) + rotFacet * 0.25;

      // Core stays on ground until exact hand contact at pickT, then centers cleanly at (540, 1020) matching 01B pack catch!
      const core = PROPS.monster_core; core.visible = true;
      if (t < pickT) {
        core.position.set(0.35, 0.38, 1.55);
        core.rotation.set(0.28, 0.22, -0.32);
      } else {
        hh.root.updateMatrixWorld(true);
        if (hh.handR) {
          hh.handR.getWorldPosition(_tmpVec);
          core.position.copy(_tmpVec).add(new THREE.Vector3(-0.36, 0.10, 0.28));
        } else {
          core.position.set(0.35, lerp(0.38, 2.85, liftU), 1.45 - turnBody * 1.45);
        }
        core.rotation.set(0.18, 0.22 + rotFacet * 1.25, -0.18);
      }
      core.scale.setScalar(0.95);

      if (t < sCore.start) {
        activeShotLabel = '14A';
        camera.position.set(0.60, 2.85, 1.00); activeFocalTarget.set(-3.20, 2.70, 3.40);
      } else if (t >= insF0 && t < insF1) {
        // INSERT F: The choice in the core (f3801-3827) — camera positioned cleanly IN FRONT of Gary's plane (z=1.05 > 0.20) looking past glowing gold crystal UP to trembling Briggs!
        activeShotLabel = 'InsertF';
        setCamFOV(46);
        const gDrop = segU(t, insF0, insF0 + 0.20);
        REFS.insertFGrain.visible = true;
        REFS.insertFGrain.position.set(0.72, lerp(0.45, 0.04, easeIn(gDrop)), 1.32);
        const shPass = snapInOut(t, insF0 + 0.133, 0.18) * (1 - snapInOut(t, insF0 + 0.500, 0.22));
        REFS.insertFShadow.material.opacity = shPass * 0.58;
        REFS.insertFShadow.position.set(lerp(0.55, 0.25, shPass), 0.04, 1.55);
        warmPoint.color.setHex(0xffc248); warmPoint.intensity = 6.5; warmPoint.position.set(0.65, 1.25, 1.35);
        accentPoint.color.setHex(0xffd494); accentPoint.intensity = 6.2; accentPoint.position.set(-1.6, 3.6, 2.0);
        camera.position.set(1.45, 0.84, 1.05);
        activeFocalTarget.set(-2.35, 2.35, 3.35);
        activeSightIgnore = ['MonsterCore', 'Crystal', 'Core', 'Heart', 'HeroHunter', 'HunterLeader'];
      } else if (t < sPay.start) {
        activeShotLabel = '14B';
        const lookCore = snapInOut(t, sCore.start + 2.20, 0.55) * (1 - snapInOut(t, pickT + 0.22, 0.45));
        camera.position.set(-0.45, 2.15, 7.60 + lookCore * 0.55);
        activeFocalTarget.set(0.35, 3.25 - lookCore * 1.15, 0.35);
      } else {
        // SHOT 14C: His words now (132.650-135.923s) — matches Briggs's 01A framing, push ends on "Briggs", still camera for warning!
        activeShotLabel = '14C';
        const pushU = snapInOut(t, sPay.start, kw('briggs', 133.443) + 0.25 - sPay.start);
        camera.position.set(0.25, lerp(3.40, 3.68, pushU), lerp(6.25, 5.40, pushU));
        activeFocalTarget.set(0.35, 3.55, 0.20);
      }
      camera.lookAt(activeFocalTarget);
    } else {
      // SHOT 14D: The unanswered light (135.923-138.373s) — wordless dark apartment push matching opening puddle blue!
      activeShotLabel = '14D';
      SETS[4].visible = true; REFS.sc4Alley.visible = false; REFS.sc4Apt.visible = true;
      scene.background.setHex(0x08101e); scene.fog.color.setHex(0x091222); scene.fog.density = 0.022;
      hemiLight.color.setHex(0x466ea2); hemiLight.groundColor.setHex(0x0c111c); hemiLight.intensity = 0.58;
      keyLight.color.setHex(0x5eaaf8); keyLight.intensity = 1.10; keyLight.position.set(2, 9, 5);
      REFS.aptBulbMat.emissiveIntensity = 0.06; REFS.aptWindowMat.emissive.setHex(0x0e203a); REFS.aptWindowMat.emissiveIntensity = 0.65;

      const capProp = PROPS.game_capsule; capProp.visible = true;
      capProp.position.set(0.2, 0, 0.0); capProp.rotation.y = Math.PI * 0.5;
      const lid = capProp.getObjectByName('Capsule_LidPivot');
      if (lid) { lid.visible = true; lid.rotation.z = 0.10; } // exact 5.7 deg ajar!

      const dt14 = t - aptCutTime;
      const wakeU   = snap(t, aptCutTime + 0.100, 0.35);  // 136.023s pin of cyan wakes
      const pulseU  = pulse(t, aptCutTime + 1.000, 0.22); // 136.923s low hit pulses seam
      const floorU  = snapInOut(t, aptCutTime + 1.627, 0.65); // 137.550s cool reflection reaches floor
      const push14  = snapInOut(t, aptCutTime + 0.100, Math.max(0.5, AUDIO_META.duration - aptCutTime - 0.273));

      setCapsuleGlow(capProp, 0.18 + wakeU * 0.65 + pulseU * 0.85);
      coldPoint.color.setHex(0x38ceff);
      coldPoint.intensity = 1.8 + wakeU * 4.5 + pulseU * 5.2;
      coldPoint.position.set(0.2, 2.3, 0.6);
      REFS.sc14FloorGlow.opacity = floorU * 0.42;
      bloomPass.strength = 0.28 + wakeU * 0.12 + pulseU * 0.14;
      gradePass.uniforms.uWarmth.value = -0.48;

      camera.position.set(lerp(4.40, 3.00, push14), lerp(4.00, 3.00, push14), lerp(8.40, 5.80, push14));
      activeFocalTarget.set(0.20, 1.30, 0.0);
      camera.lookAt(activeFocalTarget);
      activeSightIgnore = ['GameCapsule', 'Lid', 'Wall_', 'Base', 'Glow', 'Gasket'];
    }
  }

  // Keep dynamic 1024x1024 shadow frustum centered crisply on the active subject!
  keyLight.target.position.copy(activeFocalTarget);
  keyLight.target.updateMatrixWorld();
}

// Render real live planar reflection into mirrorRT for Shot 06C (camera positioned directly at mirror plane facing Gary's face & chest!)
function updateLiveMirrorReflection() {
  if (!needMirrorPass || !PROPS.bronze_mirror.visible) return;
  const mir = PROPS.bronze_mirror;
  mir.updateMatrixWorld(true);
  const mPos = new THREE.Vector3(0, 2.86, 0.03).applyMatrix4(mir.matrixWorld);
  const mNorm = new THREE.Vector3(0, 0, 1).transformDirection(mir.matrixWorld).normalize();
  // Place mirror virtual eye right in front of the bronze mirror plane looking straight at Gary's FACE & collar!
  mirrorCamera.position.copy(mPos).addScaledVector(mNorm, 0.14);
  mirrorCamera.fov = 34;
  mirrorCamera.updateProjectionMatrix();
  const hmPos = CHARS.hero_martial.root.position;
  mirrorCamera.lookAt(hmPos.x, hmPos.y + 4.42, hmPos.z);
  mirrorCamera.updateMatrixWorld(true);

  const prevVis = mir.visible;
  mir.visible = false;
  renderer.setRenderTarget(mirrorRT);
  renderer.render(scene, mirrorCamera);
  renderer.setRenderTarget(null);
  mir.visible = prevVis;
}

// ============================================================================
// ACTIVE-WORD KARAOKE CAPTIONS (cat-king / blind-prince style, clause-clean!)
// ============================================================================
function drawKaraokeCaptions(t) {
  const chunks = AUDIO_META && AUDIO_META.karaoke_chunks ? AUDIO_META.karaoke_chunks : [];
  if (!chunks.length) return;
  if (gradePass.uniforms.uBlackFade.value > 0.85) return;
  const aptCutTime = AUDIO_META.apt_cut_time || (AUDIO_META.duration - 2.45);
  if (t >= aptCutTime - 0.03) return; // keep empty 14D room 100% wordless!

  let ch = null;
  for (let i = 0; i < chunks.length; i++) {
    if (t >= chunks[i].start - 0.02 && t <= chunks[i].end) { ch = chunks[i]; break; }
  }
  if (!ch || !ch.words || !ch.words.length) return;

  // Determine active spoken word index inside this clean clause chunk!
  let activeIdx = ch.words.length - 1;
  for (let i = 0; i < ch.words.length; i++) {
    if (t < ch.words[i].start && i > 0) { activeIdx = i - 1; break; }
    if (t >= ch.words[i].start - 0.03 && t <= ch.words[i].end + 0.05) { activeIdx = i; break; }
    if (t < ch.words[i].start && i === 0) { activeIdx = 0; break; }
  }

  const baseFont = 72;
  const cy = 1485;
  const gap = 32;

  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;

  ctx.font = `900 ${baseFont}px "Arial Black", "DejaVu Sans", Impact, sans-serif`;
  const wordTexts = ch.words.map((w) => String(w.text || '').toUpperCase());
  const rawWidths = wordTexts.map((txt) => ctx.measureText(txt).width);
  const rawTotal = rawWidths.reduce((a, b) => a + b, 0) + gap * (wordTexts.length - 1);
  const maxW = W - 156; // keeps >= 78px side margins cleanly inside 912-924px safe zone!
  const fitScale = Math.min(1.0, maxW / Math.max(1, rawTotal));
  const scaledGap = gap * fitScale;
  const widths = rawWidths.map((rw) => rw * fitScale);
  const totalW = widths.reduce((a, b) => a + b, 0) + scaledGap * (wordTexts.length - 1);
  let curX = (W - totalW) / 2;

  const impactRe = /TRASH|DIE|DOG|SNAPPED|SHATTERED|STRIKE|FELL|HOW|CARRY|BAGS|BRIGGS|REAL|SHAME/i;

  for (let i = 0; i < wordTexts.length; i++) {
    const txt = wordTexts[i];
    const isAct = i === activeIdx;
    const cx = curX + widths[i] * 0.5;
    const sc = fitScale * (isAct ? 1.11 : 1.0);
    const liftY = isAct ? -4 : 0;

    ctx.save();
    ctx.translate(cx, cy + liftY);
    ctx.scale(sc, sc);
    ctx.font = `900 ${baseFont}px "Arial Black", "DejaVu Sans", Impact, sans-serif`;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.92)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    ctx.strokeStyle = '#07080d';
    ctx.lineWidth = 18;
    ctx.strokeText(txt, 0, 0);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = isAct ? (impactRe.test(txt) ? '#ff4264' : '#ffe14d') : '#ffffff';
    ctx.fillText(txt, 0, 0);
    ctx.restore();

    curX += widths[i] + scaledGap;
  }
  ctx.restore();
}

// ============================================================================
// AUTOMATED SIGHTLINE + ANTI-GHOST COLLISION + GEOMETRY AUDITS
// ============================================================================
function isWorldVisible(obj) {
  let cur = obj;
  while (cur) { if (!cur.visible) return false; cur = cur.parent; }
  return true;
}

window.auditCameraSightline = (t) => {
  applyTimeline(t);
  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);

  const visChars = Object.entries(CHARS).filter(([, p]) => p.root.visible && p.root.parent === scene);
  for (let i = 0; i < visChars.length; i++) {
    for (let j = i + 1; j < visChars.length; j++) {
      const [nA, pA] = visChars[i], [nB, pB] = visChars[j];
      const dist = Math.hypot(pA.root.position.x - pB.root.position.x, pA.root.position.z - pB.root.position.z);
      if (dist < 1.80) {
        return { clear: false, hit: `GHOST_OVERLAP(${nA}+${nB})`, dist: Number(dist.toFixed(2)), targetDist: 1.80 };
      }
    }
  }

  const origin = camera.position.clone();
  const dir = activeFocalTarget.clone().sub(origin);
  const targetDist = dir.length();
  if (targetDist < 0.05) return { clear: true, hit: null, dist: 0, targetDist: 0 };
  dir.normalize();

  const rc = new THREE.Raycaster(origin, dir, 0.25, Math.max(0.3, targetDist - 1.1));
  rc.camera = camera;
  const hits = rc.intersectObjects(scene.children, true);
  for (const h of hits) {
    const o = h.object;
    if (!o.isMesh || !isWorldVisible(o)) continue;
    if (o.userData && o.userData.ignoreSightline) continue;
    if (o.material && o.material.transparent && o.material.opacity < 0.6) continue;
    const nm = o.name || '';
    if (activeSightIgnore.some((ig) => nm.includes(ig))) continue;
    if (/Hero|Leader|Captain|Monster|Capsule|Lid|Base|Wall_|Glow|Gasket|Boulder|Mirror|Core|Blade|Shard_|Pack|Bedroll|Strap|Buckle|Phone|Bully|Boss|Guard|Master|Meal|Barrier|Car|Tooth|Claw|ContactShadow/i.test(nm)) continue;
    return { clear: false, hit: nm || 'unnamed_mesh', dist: Number(h.distance.toFixed(2)), targetDist: Number(targetDist.toFixed(2)) };
  }
  return { clear: true, hit: null, dist: 0, targetDist: Number(targetDist.toFixed(2)) };
};

// Box3 geometry verification for Rebuilt Capsule Fit & Full-Scale Monster (relative to AUDIO_META!)
window.auditGeometryChecks = () => {
  const report = {};
  // 1. Check sleeping Gary fit inside FULLY CLOSED rebuilt capsule at 05A (sealT + 0.12s)
  applyTimeline(seg('s05_slam').start + 0.48);
  scene.updateMatrixWorld(true);
  const capBox = new THREE.Box3();
  PROPS.game_capsule.traverse((o) => {
    if (o.isMesh && !o.name.includes('HeroHunter') && !o.name.includes('ContactShadow')) {
      capBox.expandByObject(o);
    }
  });
  const heroBox = new THREE.Box3().setFromObject(CHARS.hero_hunter.root);
  report.capsuleClosed = {
    capW: Number((capBox.max.x - capBox.min.x).toFixed(3)),
    capL: Number((capBox.max.z - capBox.min.z).toFixed(3)),
    heroW: Number((heroBox.max.x - heroBox.min.x).toFixed(3)),
    heroMinY: Number(heroBox.min.y.toFixed(3)),
    heroMaxY: Number(heroBox.max.y.toFixed(3)),
    fitsWidth: heroBox.min.x > capBox.min.x + 0.10 && heroBox.max.x < capBox.max.x - 0.10,
    abovePad: heroBox.min.y >= 0.78,
    underClosedLid: heroBox.max.y <= 2.66,
  };
  // 2. Check standing Monster authored height at 13A
  applyTimeline(seg('s13_trap').start + 1.00);
  scene.updateMatrixWorld(true);
  const monStand = new THREE.Box3();
  CHARS.towering_monster.root.traverse((o) => {
    if (o.isMesh && o.name !== 'ContactShadow') monStand.expandByObject(o);
  });
  report.monsterStanding = {
    minY: Number(monStand.min.y.toFixed(3)),
    maxY: Number(monStand.max.y.toFixed(3)),
    fullHeightOk: monStand.max.y > 10.0,
  };
  // 3. Check fallen Monster ground rest at 13D
  applyTimeline(AUDIO_META.drops.strike[1] + 2.20);
  scene.updateMatrixWorld(true);
  const monFall = new THREE.Box3();
  CHARS.towering_monster.root.traverse((o) => {
    if (o.isMesh && o.name !== 'ContactShadow') monFall.expandByObject(o);
  });
  report.monsterFallen = {
    minY: Number(monFall.min.y.toFixed(3)),
    maxY: Number(monFall.max.y.toFixed(3)),
    socketDark: !CHARS.towering_monster.chestCore.visible,
  };
  return report;
};

window.renderFrameJpg = (t, quality = 0.90) => {
  applyTimeline(t);
  updateLiveMirrorReflection();
  composer.render();
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(glCanvas, 0, 0, GL_W, GL_H, 0, 0, W, H);
  drawKaraokeCaptions(t);
  return outCanvas.toDataURL('image/jpeg', quality).split(',')[1];
};

// 4x 9-Panel = 36-Frame Expanded Gate 2 Picks (covering ALL 14 scenes, ALL 6 Inserts A-F, Mirror, Capsule Fit, 2-Frame B&W Impacts & Loop!)
window.getGate2Picks = () => {
  const s1L = seg('s01_line'), s2_2 = seg('s02_nar2'), s3L = seg('s03_line');
  const s4S = seg('s04_sleep'), s5S = seg('s05_slam'), s6W = seg('s06_wake'), s6M = seg('s06_mirror');
  const s7Sv = seg('s07_serv'), s7Sh = seg('s07_shame'), s8R = seg('s08_real');
  const s9Sn = seg('s09_snap'), s9T = seg('s09_train'), s10St = seg('s10_step');
  const [dBl0, dBl1] = AUDIO_META.drops.blade;
  const s12R = seg('s12_rise'), s12G = seg('s12_gate');
  const s13T = seg('s13_trap'), s13C = seg('s13_calm');
  const [dSt0, dSt1] = AUDIO_META.drops.strike;
  const s14B = seg('s14_briggs'), s14C = seg('s14_core'), s14P = seg('s14_payback');
  const dur = AUDIO_META.duration;
  const aptCut = AUDIO_META.apt_cut_time || (dur - 2.45);
  return {
    // Sheet 1: Opening Puddle, Catch, Insert A, Cave + Insert B, Office, Alley + Insert C, Capsule Fit
    sheet1: [
      ['01A Puddle Boot f10',     0.333],
      ['01A Briggs Sneer',        0.950],
      ['01B Pack Catch Flinch',   s1L.end - 0.14],
      ['Insert A Patched Strap',  AUDIO_META.scenes[0].end - 1.80],
      ['Insert B Missing Share',  AUDIO_META.scenes[1].start + 2.00],
      ['02B Blade Lap Stroke',    s2_2.start + 1.05],
      ['03B Phone Flash Kneel',   s3L.start + 0.35],
      ['Insert C Capsule Bolt',   s4S.start - 0.62],
      ['04C Rebuilt Capsule Fit', s4S.start + 2.40],
    ],
    // Sheet 2: Capsule Slam, Ink Pull, Silk Wake, Live Mirror, Courtyard Shove, Moonlit Lock, Cliff Snap, Insert D
    sheet2: [
      ['05A Clear Lid Slam',      s5S.start + 0.36],
      ['05B Overhead Ink Pull',   AUDIO_META.drops.pull[0] - 1.95],
      ['06A Silk Bed Rise',       s6W.start + 0.72],
      ['06C LIVE Bronze Mirror',  s6M.start + 1.25],
      ['07B Shoulder Shove',      s7Sv.end - 0.10],
      ['07C Restrained Reply',    s7Sh.start + 1.40],
      ['08A Red Padlock Panel',   AUDIO_META.scenes[7].start + 1.80],
      ['08C Panel Shatter Kneel', s8R.start + 1.55],
      ['Insert D Tom Boot Grit',  s9T.start - 1.75],
    ],
    // Sheet 3: Boulder Split, War Step, Held Steel, 2-Frame B&W Break, Captain Shock, Return Rise, Palm Flame, Insert E
    sheet3: [
      ['09A Chin Snap Up',        s9Sn.start + 1.35],
      ['09D Boulder Cleaves',     s9T.start + (AUDIO_META.scenes[8].end - s9T.start) * 0.75],
      ['10B War Gate Step',       s10St.start + 0.45],
      ['11B Held Steel Silence',  dBl0 + 0.30],
      ['11C 2-Frame B&W f2768',   Math.ceil(dBl1 * 30 - 1e-4) / 30],
      ['11C Color Shards f2774',  dBl1 + 0.22],
      ['11D Terrified Captain',   dBl1 + 1.45],
      ['12B Sculpted Palm Flame', s12R.end - 0.15],
      ['Insert E Line Breaks',    s12G.start + 2.45],
    ],
    // Sheet 4: Full-Scale Monster, Calm Walk, 600ms Coil, 2-Frame B&W Punch, Fallen Beast, Briggs, Insert F, Core Bookend, Loop
    sheet4: [
      ['13A Full Monster + Briggs', s13T.start + 0.85],
      ['13B Calm Approach Walk',    s13C.start + 2.20],
      ['13C Final Silent Gap',      dSt1 - 0.034],
      ['13D 2-Frame B&W f3490',     Math.ceil(dSt1 * 30 - 1e-4) / 30],
      ['13D Beast Crash Dark Core', dSt1 + 1.25],
      ['14A Briggs Bent Pauldron',  s14B.start + 1.50],
      ['Insert F Choice in Core',   s14C.start + 2.90],
      ['14B Core Lift @(540,1020)', s14C.end - 0.35],
      ['14D Wordless Cyan Loop',    aptCut + 1.85],
    ],
  };
};

init();
