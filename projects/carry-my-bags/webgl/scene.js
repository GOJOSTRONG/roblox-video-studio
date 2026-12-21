// ============================================================================
// 'Carry My Bags (Part 1)' — Rebuilt Thrilling Fast-Action 4-Pillar Three.js Engine
//   - Segment-Locked Editing: 42 crisp Elseworld hard cuts locked 1-to-1 to
//     exact spoken segment timestamps (zero random timing, zero slow-mo drags!)
//   - Snappy Physical Motion: 0.16s-0.45s real anticipation/action/recoil beats,
//     brisk walk/sprint strides, mid-scene facial expression swaps (14 faces!)
//   - Zero Ghost Clipping: Solid character spacing + hand-anchored props +
//     automated Character-to-Character Collision Audit alongside Raycaster QA
//   - Highlighted Capsule Sequence: Sleep in Capsule -> Violent Lid Slam ->
//     Blackout Silence -> Eyes Snap Open & Rise in Silk Bed -> Rise Out of Capsule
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
const GLSCALE = Math.max(0.45, Math.min(1.0, parseFloat(params.get('glscale') || '0.67')));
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
renderer.toneMappingExposure = 1.18;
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
  0.42, 0.38, 0.88,
);
composer.addPass(bloomPass);
const gradePass = new ShaderPass(CinematicGradeAOShader);
gradePass.uniforms.uResolution.value.set(GL_W, GL_H);
composer.addPass(gradePass);
composer.addPass(new OutputPass());

// Motivated 3-Point + Warm/Cold Split Lighting Rig
const hemiLight = new THREE.HemisphereLight(0x9ab8e0, 0x262a36, 0.90);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xdceaff, 1.95);
keyLight.position.set(6, 15, 10);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(512, 512);
keyLight.shadow.camera.near = 1.0;
keyLight.shadow.camera.far = 48;
const SBOX = 16;
keyLight.shadow.camera.left = -SBOX;
keyLight.shadow.camera.right = SBOX;
keyLight.shadow.camera.top = SBOX;
keyLight.shadow.camera.bottom = -SBOX;
keyLight.shadow.bias = -0.001;
scene.add(keyLight);
scene.add(keyLight.target);

const rimLight = new THREE.DirectionalLight(0x62c4ff, 1.15);
rimLight.position.set(-7, 9, -9);
scene.add(rimLight);

const warmPoint = new THREE.PointLight(0xff7824, 0.0, 26, 1.45);
scene.add(warmPoint);
const coldPoint = new THREE.PointLight(0x38c2ff, 0.0, 26, 1.45);
scene.add(coldPoint);
const accentPoint = new THREE.PointLight(0xffffff, 0.0, 22, 1.5);
scene.add(accentPoint);

// Snappy Animation Math Primitives (real physical durations, zero slow-mo!)
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeIn = (t) => { const c = clamp01(t); return c * c * c; };
const snap = (t, t0, dur) => easeOut(clamp01((t - t0) / Math.max(0.02, dur)));
const snapInOut = (t, t0, dur) => smooth(clamp01((t - t0) / Math.max(0.02, dur)));
const pulse = (t, tc, width) => Math.exp(-Math.pow((t - tc) / Math.max(0.02, width), 2));

function applyWalkStride(rig, t, freq = 10.5, amp = 0.65, baseY = 0) {
  const s = Math.sin(t * freq);
  rig.legL.rotation.x = s * amp;
  rig.legR.rotation.x = -s * amp;
  rig.armL.rotation.x = -s * amp * 0.78;
  rig.armR.rotation.x = s * amp * 0.78;
  rig.root.position.y = baseY + Math.abs(s) * 0.14;
  rig.torso.rotation.x = 0.10 + Math.abs(s) * 0.04;
}

// ============================================================================
// ASSET LOADER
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
  const parts = { root };
  root.traverse((o) => {
    if (o.name.endsWith('_Torso')) parts.torso = o;
    else if (o.name.endsWith('_Head')) parts.head = o;
    else if (o.name.endsWith('_HeadMesh')) parts.headMesh = o;
    else if (o.name.endsWith('_Arm_L')) parts.armL = o;
    else if (o.name.endsWith('_Arm_R')) parts.armR = o;
    else if (o.name.endsWith('_Leg_L')) parts.legL = o;
    else if (o.name.endsWith('_Leg_R')) parts.legR = o;
    else if (o.name.endsWith('_HandSocket_L')) parts.handL = o;
    else if (o.name.endsWith('_HandSocket_R')) parts.handR = o;
    else if (o.name.endsWith('_Jaw')) parts.jaw = o;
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
  p.root.visible = false;
  p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0); p.root.scale.set(1, 1, 1);
  if (p.torso) { p.torso.position.set(0, 2.0, 0); p.torso.rotation.set(0, 0, 0); }
  if (p.head)  { p.head.rotation.set(0, 0, 0); }
  if (p.armL)  { p.armL.rotation.set(0, 0, 0); }
  if (p.armR)  { p.armR.rotation.set(0, 0, 0); }
  if (p.legL)  { p.legL.rotation.set(0, 0, 0); }
  if (p.legR)  { p.legR.rotation.set(0, 0, 0); }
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
  m.rotation.x = -Math.PI * 0.5; m.position.y = 0.02; m.userData.ignoreSightline = true;
  parent.add(m);
}

let AUDIO_META = null;
let SEG_MAP = {};
let SETS = null, SHADERS = [], REFS = {};
const CHARS = {};
const PROPS = {};
const windUniforms = { uWindTime: { value: 0 }, uWindStrength: { value: 0.0 } };
let fistFlameMesh = null, fistFlameMat = null;
let heroAuraMesh = null, heroAuraMat = null;
let activeFocalTarget = new THREE.Vector3(0, 3.0, 0);
let activeSightIgnore = [];

async function init() {
  try {
    const resp = await fetch('/projects/carry-my-bags/assets/audio/vo-words.json');
    AUDIO_META = await resp.json();
    SEG_MAP = {};
    for (const s of AUDIO_META.segments) SEG_MAP[s.id] = s;

    const faceNames = [
      'hero_tired', 'hero_stoic', 'hero_shock', 'hero_grit', 'hero_calm', 'hero_payback',
      'hero_closed', 'hero_flinch',
      'bully_mock', 'boss_sneer', 'guard_scowl', 'captain_laugh', 'captain_horrified', 'master_wise',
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
      addContactShadow(root, k === 'towering_monster' ? 3.8 : 1.15);
      scene.add(root);
      CHARS[k] = getRigParts(root);
      root.visible = false;
    });
    for (const [clN, srcN] of [['bully2', 'hunter_bully'], ['guard2', 'noble_guard'], ['guard3', 'noble_guard']]) {
      const cl = CHARS[srcN].root.clone(true);
      scene.add(cl); CHARS[clN] = getRigParts(cl); cl.visible = false;
    }

    CHARS.hero_martial.root.traverse((o) => {
      if (o.isMesh && (o.name.includes('ClothSkirt') || o.name.includes('ClothBack') || o.name.includes('SashRibbon'))) {
        applyClothWind(o, windUniforms);
      }
    });
    CHARS.enemy_captain.root.traverse((o) => {
      if (o.isMesh && o.name.includes('ClothCape')) applyClothWind(o, windUniforms);
    });

    const propList = [
      'heavy_pack', 'stained_blade', 'game_capsule', 'bronze_mirror', 'split_boulder',
      'shatter_blade', 'war_banner', 'overturned_car', 'monster_core', 'phone_cam',
    ];
    const loadedProps = await Promise.all(propList.map(loadGLB));
    propList.forEach((k, i) => { scene.add(loadedProps[i]); loadedProps[i].visible = false; PROPS[k] = loadedProps[i]; });

    PROPS.game_capsule.traverse((o) => {
      if (o.isMesh && o.name.includes('LidGlass')) {
        o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.22;
      }
    });
    PROPS.war_banner.traverse((o) => {
      if (o.isMesh && o.name.includes('ClothBanner')) applyClothWind(o, windUniforms);
    });
    PROPS.war_banner2 = PROPS.war_banner.clone(true); scene.add(PROPS.war_banner2); PROPS.war_banner2.visible = false;
    PROPS.overturned_car2 = PROPS.overturned_car.clone(true); scene.add(PROPS.overturned_car2); PROPS.overturned_car2.visible = false;
    PROPS.phone_cam2 = PROPS.phone_cam.clone(true); scene.add(PROPS.phone_cam2); PROPS.phone_cam2.visible = false;

    fistFlameMat = createFlameAuraMaterial(0xfff6b8, 0xff4608); SHADERS.push(fistFlameMat);
    fistFlameMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.50, 1.45, 16, 8, true), fistFlameMat);
    fistFlameMesh.userData.ignoreSightline = true; fistFlameMesh.visible = false; scene.add(fistFlameMesh);

    heroAuraMat = createFlameAuraMaterial(0xffdc80, 0xff3b08); SHADERS.push(heroAuraMat);
    heroAuraMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.55, 4.2, 20, 10, true), heroAuraMat);
    heroAuraMesh.userData.ignoreSightline = true; heroAuraMesh.visible = false; scene.add(heroAuraMesh);

    window.SCENE_READY = true;
  } catch (e) {
    console.error(e); window.SCENE_ERROR = String(e.stack || e);
  }
}

function seg(id) { return SEG_MAP[id] || { start: 0, end: 1 }; }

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
  for (const k of Object.keys(CHARS)) resetPose(CHARS[k]);
  for (const k of Object.keys(PROPS)) {
    PROPS[k].visible = false; PROPS[k].position.set(0, 0, 0); PROPS[k].rotation.set(0, 0, 0); PROPS[k].scale.set(1, 1, 1);
  }
  fistFlameMesh.visible = false; heroAuraMesh.visible = false;
  warmPoint.intensity = 0; coldPoint.intensity = 0; accentPoint.intensity = 0;
  gradePass.uniforms.uBlurAmount.value = 0; gradePass.uniforms.uImpactFlash.value = 0;
  gradePass.uniforms.uWhiteFade.value = 0; gradePass.uniforms.uBlackFade.value = 0;
  gradePass.uniforms.uWarmth.value = 0; gradePass.uniforms.uAOStrength.value = 0.28;
  gradePass.uniforms.uVignette.value = 0.26; bloomPass.strength = 0.42;
  windUniforms.uWindStrength.value = 0; activeSightIgnore = [];
  camera.up.set(0, 1, 0);
}

// ============================================================================
// SEGMENT-LOCKED FAST-ACTION CHOREOGRAPHY (42 Crisp Cuts, Zero Slow-Mo!)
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
  const breath = Math.sin(t * 2.8) * 0.025;

  // --------------------------------------------------------------------------
  // SCENE 1: THE INSULT (Snappy 0.38s Bag Hurl -> Impact Recoil -> Cold Glare)
  // --------------------------------------------------------------------------
  if (id === 1) {
    SETS[1].visible = true;
    scene.background.setHex(0x101c2e); scene.fog.color.setHex(0x101c2e); scene.fog.density = 0.022;
    hemiLight.color.setHex(0x8cbce8); hemiLight.groundColor.setHex(0x202836); hemiLight.intensity = 0.95;
    keyLight.color.setHex(0xc4e0ff); keyLight.intensity = 2.05; keyLight.position.set(5, 14, 10);
    rimLight.color.setHex(0x46d2ff); rimLight.intensity = 1.65; rimLight.position.set(0, 7, -9);
    coldPoint.color.setHex(0x42ceff); coldPoint.intensity = 7.0; coldPoint.position.set(0, 4.8, -3.5);
    gradePass.uniforms.uWarmth.value = -0.45;
    updateParticles(REFS.sc1Mist, t, 'drift');

    const sLine = seg('s01_line'), sNar = seg('s01_nar');
    const throwT = sLine.end - 0.55;
    const hitT = throwT + 0.38;

    // Wide clean spacing: Briggs (+3.0, -1.2), Bully (-3.0, -1.2), Gary (0, +2.4) — ZERO clipping!
    hh.root.visible = true; hh.root.position.set(0, 0, 2.4);
    ld.root.visible = true; setCharFace(ld, 'bully_mock'); ld.root.position.set(3.0, 0, -1.2); ld.root.rotation.y = -0.58;
    b1.root.visible = true; setCharFace(b1, 'bully_mock'); b1.root.position.set(-3.0, 0, -1.2); b1.root.rotation.y = 0.58;

    const bag = PROPS.heavy_pack; bag.visible = true; bag.scale.setScalar(0.80);

    if (t < throwT) {
      // Cut 1A: Ground-level puddle stomp + Briggs sneering & winding up heavy pack!
      const stomp = snap(t, sc.start, 0.35);
      const windUp = snap(t, throwT - 0.45, 0.40);
      setCharFace(hh, 'hero_tired');
      ld.root.position.y = Math.sin(stomp * Math.PI) * 0.25;
      ld.armR.rotation.x = lerp(-0.8, -2.55, windUp);
      ld.torso.rotation.y = lerp(0, -0.45, windUp);
      b1.head.rotation.x = Math.sin(t * 14) * 0.08;
      bag.position.set(2.3 + windUp * 0.35, 2.6 + windUp * 1.4, -0.7 - windUp * 0.4);
      camera.position.set(lerp(-1.2, 0.4, snapInOut(t, sc.start, throwT - sc.start)), 2.25, 11.4);
      activeFocalTarget.set(1.2, 3.1, -0.4);
    } else if (t < sNar.start + 1.1) {
      // Cut 1B: SNAPPY 0.38s ballistic throw -> HARD IMPACT RECOIL + FLINCH!
      const fly = clamp01((t - throwT) / 0.38);
      const caught = t >= hitT;
      const rec = caught ? Math.exp(-(t - hitT) * 9.5) : 0;
      ld.armR.rotation.x = lerp(-2.55, -0.45, easeOut(fly));
      ld.torso.rotation.y = lerp(-0.45, 0.35, easeOut(fly));
      if (!caught) {
        setCharFace(hh, 'hero_shock');
        hh.armL.rotation.x = lerp(-0.2, -1.25, fly); hh.armR.rotation.x = lerp(-0.2, -1.25, fly);
        bag.position.set(lerp(2.4, 0.0, fly), lerp(3.7, 2.25, fly) + Math.sin(fly * Math.PI) * 1.2, lerp(-0.8, 3.22, fly));
        bag.rotation.set(fly * 3.8, -0.3, 0.2);
      } else {
        setCharFace(hh, (t - hitT) < 0.45 ? 'hero_flinch' : 'hero_stoic');
        hh.root.position.z = 2.4 + (1 - Math.exp(-(t - hitT) * 14)) * 0.35;
        hh.torso.rotation.x = 0.08 + rec * 0.36;
        hh.head.rotation.x = rec * 0.25;
        hh.armL.rotation.x = -1.22; hh.armL.rotation.z = -0.22;
        hh.armR.rotation.x = -1.22; hh.armR.rotation.z = 0.22;
        bag.position.set(0, 2.15 - rec * 0.35, hh.root.position.z + 0.88);
        bag.rotation.set(0.14, 0.06, 0);
      }
      const sh = rec * 0.22;
      camera.position.set(Math.sin(t * 60) * sh, 3.6 + Math.cos(t * 55) * sh, 9.6);
      activeFocalTarget.set(0, 3.3, 2.0);
    } else {
      // Cut 1C: Tight emotional push-in on Gary's tired sharp eyes while Briggs laughs behind!
      const p = snapInOut(t, sNar.start + 1.1, sc.end - (sNar.start + 1.1));
      setCharFace(hh, 'hero_tired');
      hh.root.position.z = 2.75;
      hh.torso.rotation.x = 0.08 + breath;
      hh.armL.rotation.x = -1.18; hh.armL.rotation.z = -0.22;
      hh.armR.rotation.x = -1.18; hh.armR.rotation.z = 0.22;
      bag.position.set(0, 2.10, 3.60);
      ld.head.rotation.x = -0.10 + Math.sin(t * 16) * 0.11;
      ld.armR.rotation.x = -0.9 + Math.sin(t * 8) * 0.2;
      b1.head.rotation.x = -0.10 + Math.cos(t * 15) * 0.11;
      camera.position.set(0, lerp(3.9, 4.15, p), lerp(8.4, 6.8, p));
      activeFocalTarget.set(0, 3.75, 2.4);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 2: LEFT OUT (Wide Warm-vs-Cold Cave -> Hard Cut Brisk Sword Scrubbing)
  // --------------------------------------------------------------------------
  else if (id === 2) {
    SETS[2].visible = true;
    scene.background.setHex(0x0c1522); scene.fog.color.setHex(0x0d1624); scene.fog.density = 0.022;
    hemiLight.color.setHex(0x6e98cc); hemiLight.groundColor.setHex(0x1c202c); hemiLight.intensity = 0.80;
    keyLight.color.setHex(0x98c4f4); keyLight.intensity = 1.25; keyLight.position.set(7, 11, 8);
    rimLight.color.setHex(0x46b8ff); rimLight.intensity = 1.45; rimLight.position.set(7, 6, -5);
    warmPoint.color.setHex(0xff781e); warmPoint.intensity = 16.5 + Math.sin(t * 17) * 1.8; warmPoint.position.set(-3.2, 2.6, 1.0);
    coldPoint.color.setHex(0x42b4ff); coldPoint.intensity = 9.5; coldPoint.position.set(4.8, 3.8, 2.6);
    updateParticles(REFS.sc2Sparks, t, 'sparks'); updateParticles(REFS.sc2Drips, t, 'rain');

    // Warm team joking loudly on left
    ld.root.visible = true; setCharFace(ld, 'bully_mock'); ld.root.position.set(-4.8, 0, -0.9); ld.root.rotation.y = 0.72;
    ld.armR.rotation.x = -1.1 + Math.sin(t * 6.5) * 0.35; ld.head.rotation.x = Math.sin(t * 12) * 0.09;
    b1.root.visible = true; setCharFace(b1, 'bully_mock'); b1.root.position.set(-1.8, 0, -1.4); b1.root.rotation.y = -0.65;
    b1.armL.rotation.x = -0.9 + Math.cos(t * 7.0) * 0.32;

    // Gary seated solidly on damp rock on right (x=+3.4), briskly scrubbing stained blade across lap!
    hh.root.visible = true; setCharFace(hh, t >= seg('s02_nar2').start ? 'hero_stoic' : 'hero_tired');
    hh.root.position.set(3.4, -0.55, 0.85); hh.root.rotation.y = -0.35;
    hh.legL.rotation.x = -1.35; hh.legR.rotation.x = -1.35;
    hh.torso.rotation.x = 0.22; hh.head.rotation.x = 0.24;
    hh.armL.rotation.x = -0.98; hh.armL.rotation.z = -0.20;
    // Brisk rhythmic scrubbing motion (13 rad/s — NOT slow-mo!)
    hh.armR.rotation.x = -1.02 + Math.sin(t * 13.5) * 0.32;
    hh.armR.rotation.z = 0.28 + Math.cos(t * 13.5) * 0.14;
    const sw = PROPS.stained_blade; sw.visible = true;
    sw.position.set(2.75, 1.68, 1.62); sw.rotation.set(0.16, 0.38, -1.42);

    if (t < seg('s02_nar2').start) {
      // Cut 2A: Wide split cave contrasting laughing team & lone Gary
      const p = snapInOut(t, sc.start, seg('s02_nar2').start - sc.start);
      camera.position.set(lerp(-0.8, 0.4, p), 4.1, 14.8);
      activeFocalTarget.set(lerp(-0.4, 0.6, p), 2.4, 0.0);
    } else {
      // Cut 2B: Hard cut tight onto cold shadow Gary briskly scrubbing the sword!
      const p = snapInOut(t, seg('s02_nar2').start, sc.end - seg('s02_nar2').start);
      camera.position.set(lerp(3.2, 2.8, p), 3.1, lerp(8.6, 7.2, p));
      activeFocalTarget.set(3.2, 2.35, 1.0);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 3: THROWN OUT (Snappy Envelope Fling + Fast Coin Scatter -> Phone Flashes -> Kneel Hold)
  // --------------------------------------------------------------------------
  else if (id === 3) {
    SETS[3].visible = true;
    scene.background.setHex(0xdce2ea); scene.fog.color.setHex(0xdce2ea); scene.fog.density = 0.012;
    hemiLight.color.setHex(0xf8faff); hemiLight.groundColor.setHex(0xa8b0bc); hemiLight.intensity = 1.15;
    keyLight.color.setHex(0xffffff); keyLight.intensity = 2.0; keyLight.position.set(2, 16, 8);
    gradePass.uniforms.uWarmth.value = -0.14; gradePass.uniforms.uAOStrength.value = 0.34;

    const s1 = seg('s03_nar1'), sLine = seg('s03_line'), s2 = seg('s03_nar2');
    const flingT = s1.start + 0.55;
    const flingP = snap(t, flingT, 0.24);
    const kneelP = snap(t, sLine.start - 0.15, 0.38);

    boss.root.visible = true; setCharFace(boss, 'boss_sneer'); boss.root.position.set(0, 0, -2.4);
    boss.armR.rotation.x = lerp(-2.2, -0.55, flingP);
    boss.torso.rotation.y = lerp(-0.35, 0.25, flingP);

    b1.root.visible = true; setCharFace(b1, 'bully_mock'); b1.root.position.set(-3.3, 0, -0.5); b1.root.rotation.y = 0.65; b1.armR.rotation.x = -1.35;
    b2.root.visible = true; setCharFace(b2, 'bully_mock'); b2.root.position.set(3.3, 0, -0.5); b2.root.rotation.y = -0.65; b2.armL.rotation.x = -1.35;

    PROPS.phone_cam.visible = true; PROPS.phone_cam.position.set(-2.5, 3.15, 0.15); PROPS.phone_cam.rotation.set(0.35, 0.72, 0);
    PROPS.phone_cam2.visible = true; PROPS.phone_cam2.position.set(2.5, 3.15, 0.15); PROPS.phone_cam2.rotation.set(0.35, -0.72, 0);

    const fl = Math.max(pulse(t, sLine.start + 0.35, 0.10), pulse(t, sLine.end + 0.15, 0.10));
    accentPoint.color.setHex(0xffffff); accentPoint.intensity = fl * 14.0;
    accentPoint.position.set(t < sLine.end ? -2.2 : 2.2, 3.3, 0.4);
    bloomPass.strength = 0.40 + fl * 0.45;

    hh.root.visible = true;
    setCharFace(hh, t < flingT + 0.35 ? 'hero_shock' : 'hero_stoic');
    hh.root.position.set(0, lerp(0, -0.88, kneelP), 1.45);
    hh.legL.rotation.x = lerp(0, -1.45, kneelP); hh.legR.rotation.x = lerp(0, -1.35, kneelP);
    hh.torso.rotation.x = lerp(0.05, 0.44, kneelP); hh.head.rotation.x = lerp(0.0, 0.32, kneelP);
    hh.armR.rotation.x = lerp(-0.2, -1.25, kneelP) + Math.sin(t * 8.0) * 0.18 * kneelP;

    // Fast 0.75s realistic coin scatter!
    const coinP = clamp01((t - flingT) / 0.75);
    REFS.sc3Envelope.position.set(lerp(0.1, 0.75, easeOut(coinP)), lerp(2.8, 0.04, easeOut(coinP)), lerp(-1.2, 0.65, easeOut(coinP)));
    for (const c of REFS.sc3Coins) {
      const cp = clamp01((coinP - c.userData.delay * 0.5) / 0.72);
      c.position.set(lerp(0, c.userData.sx, easeOut(cp)), 0.04 + Math.max(0, Math.sin(cp * Math.PI)) * 1.55, lerp(-1.0, c.userData.sz, easeOut(cp)));
      c.rotation.x = cp < 0.96 ? t * c.userData.spin * 1.6 : 0;
    }

    if (t < sLine.start) {
      // Cut 3A: Medium-high shot of Employer flinging envelope & coins scattering!
      camera.position.set(1.2, 5.4, 10.6); activeFocalTarget.set(0, 2.8, -0.4);
    } else if (t < s2.start) {
      // Cut 3B: High angle looking down on kneeling Gary while camera flashes pop!
      camera.position.set(0, 7.6, 9.8); activeFocalTarget.set(0, 2.0, 0.5);
    } else {
      // Cut 3C: Quiet tight push-in on bowed kneeling Gary ("Nobody defended him.")
      const p = snapInOut(t, s2.start, sc.end - s2.start);
      camera.position.set(0, lerp(3.4, 3.1, p), lerp(7.2, 5.8, p)); activeFocalTarget.set(0, 1.9, 1.4);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 4: THE CAPSULE (Alley Find -> Apt Open Lid -> HIGHLIGHTED SLEEPING IN CAPSULE!)
  // --------------------------------------------------------------------------
  else if (id === 4) {
    SETS[4].visible = true;
    const sFind = seg('s04_find'), sSleep = seg('s04_sleep');
    const inApt = t >= sSleep.start;
    REFS.sc4Alley.visible = !inApt; REFS.sc4Apt.visible = inApt;
    const capProp = PROPS.game_capsule; capProp.visible = true;
    const lid = capProp.getObjectByName('Capsule_LidPivot');

    hh.root.visible = true;
    if (!inApt) {
      // Cut 4A: Rainy alley — brisk walk up & discovery of glowing battered capsule!
      scene.background.setHex(0x101c2e); scene.fog.color.setHex(0x101c2e); scene.fog.density = 0.025;
      hemiLight.color.setHex(0x7ca8dc); hemiLight.groundColor.setHex(0x1c2434); hemiLight.intensity = 0.95;
      keyLight.color.setHex(0xa2ccff); keyLight.intensity = 1.95; keyLight.position.set(3, 14, 7);
      coldPoint.color.setHex(0x3ed0ff); coldPoint.intensity = 10.5 + Math.sin(t * 9) * 1.2; coldPoint.position.set(0.85, 2.2, -1.8);
      gradePass.uniforms.uWarmth.value = -0.45;
      updateParticles(REFS.sc4Rain, t, 'rain'); updateParticles(REFS.sc4Sparks, t, 'sparks');

      if (lid) { lid.visible = true; lid.rotation.z = 0; }
      capProp.position.set(0.9, 0, -2.0); capProp.rotation.y = 0.42;
      const walkP = snap(t, sc.start, 1.05);
      setCharFace(hh, walkP > 0.7 ? 'hero_tired' : 'hero_stoic');
      hh.root.position.set(-1.65, 0, lerp(4.2, 1.35, walkP)); hh.root.rotation.y = Math.PI - 0.52;
      if (walkP < 0.98) applyWalkStride(hh, t, 10.0, 0.55, 0);
      camera.position.set(lerp(2.5, 1.8, walkP), 3.85, lerp(7.4, 6.0, walkP));
      activeFocalTarget.set(-0.1, 1.9, -0.95);
    } else {
      // Apartment setup
      const sleepDur = sc.end - sSleep.start;
      const lieDownT = sSleep.start + sleepDur * 0.40;
      const flick = Math.sin(t * 29) > 0.78 ? 0.65 : 1.0;
      scene.background.setHex(0x181c26); scene.fog.color.setHex(0x181c26); scene.fog.density = 0.020;
      hemiLight.color.setHex(0x889ab4); hemiLight.groundColor.setHex(0x242834); hemiLight.intensity = 0.88;
      keyLight.color.setHex(0xffe2a8); keyLight.intensity = 1.85 * flick; keyLight.position.set(0, 7.5, 3);
      REFS.aptBulbMat.emissiveIntensity = 1.8 * flick; REFS.aptWindowMat.emissive.setHex(0x1c4070);
      coldPoint.color.setHex(0x42ceff); coldPoint.intensity = 9.0; coldPoint.position.set(0.4, 2.0, 0.4);
      gradePass.uniforms.uWarmth.value = -0.15;

      capProp.position.set(0.4, 0, 0.3); capProp.rotation.y = Math.PI * 0.5;

      if (t < lieDownT) {
        // Cut 4B: Tiny apartment — briskly wipes dust & swings lid WIDE OPEN (0.35s)!
        const openP = snap(t, sSleep.start + 0.65, 0.35);
        if (lid) { lid.visible = true; lid.rotation.z = lerp(0, 1.28, openP); }
        setCharFace(hh, 'hero_tired');
        hh.root.position.set(0.1, 0, -1.85); hh.root.rotation.y = 0.08;
        hh.torso.rotation.x = 0.22;
        hh.armR.rotation.x = openP < 0.1 ? -1.05 : lerp(-1.05, -1.65, openP);
        hh.armR.rotation.z = openP < 0.1 ? Math.sin(t * 14) * 0.35 : 0;
        camera.position.set(3.2, 4.1, 7.0);
        activeFocalTarget.set(0.1, 2.1, -0.5);
      } else {
        // Cut 4C: HIGHLIGHTED BEAT — GARY CLIMBS IN, LIES DOWN & SLEEPS PEACEFULLY IN CAPSULE!
        const settleP = snap(t, lieDownT, 0.55);
        coldPoint.intensity = 3.6;
        bloomPass.strength = 0.28;
        keyLight.intensity = 1.15;
        if (lid) { lid.visible = true; lid.rotation.z = 1.28; }
        setCharFace(hh, settleP > 0.72 ? 'hero_closed' : 'hero_tired');
        hh.root.scale.setScalar(0.80);
        hh.root.position.set(lerp(0.6, 2.15, settleP), lerp(0.95, 0.92, settleP), 0.3);
        hh.root.rotation.set(lerp(-0.4, -Math.PI * 0.5, settleP), 0, Math.PI * 0.5);
        hh.armL.rotation.z = -0.18; hh.armR.rotation.z = 0.18;
        hh.torso.position.y = 2.0 + Math.sin(t * 2.2) * 0.03;
        const drift = snapInOut(t, lieDownT, sc.end - lieDownT);
        camera.position.set(lerp(-0.8, -0.3, drift), lerp(4.6, 4.2, drift), lerp(5.4, 4.5, drift));
        activeFocalTarget.set(-0.4, 1.35, 0.3);
      }
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 5: THE PULL (0.18s VIOLENT LID SLAM -> EYES SNAP OPEN -> SPINNING INK PULL -> BLACK!)
  // --------------------------------------------------------------------------
  else if (id === 5) {
    SETS[5].visible = true;
    scene.background.setHex(0x061020); scene.fog.color.setHex(0x061020); scene.fog.density = 0.012;
    hemiLight.color.setHex(0x88d0ff); hemiLight.groundColor.setHex(0x0e1c34); hemiLight.intensity = 0.95;
    keyLight.color.setHex(0xb4ebff); keyLight.intensity = 2.0; keyLight.position.set(2, 14, 3);
    coldPoint.color.setHex(0x48d8ff); coldPoint.intensity = 8.0 + u * 5.0; coldPoint.position.set(0, 4.5, -1.0);
    bloomPass.strength = 0.45 + u * 0.35;
    updateParticles(REFS.sc5Shards, t, 'sparks');

    const sSlam = seg('s05_slam'), sPull = seg('s05_pull');
    const [dStart] = AUDIO_META.drops.pull;
    const inSilence = t >= dStart - 0.04;
    const slamT = sSlam.start + 0.18;
    const slamP = snap(t, slamT, 0.18); // VIOLENT 0.18s SLAM!
    const slamShake = t >= slamT + 0.16 ? Math.exp(-(t - (slamT + 0.16)) * 14) * 0.32 : 0;

    const capProp = PROPS.game_capsule; capProp.visible = t < sPull.start + 1.8;
    capProp.position.set(0, 0, 0);
    const lid = capProp.getObjectByName('Capsule_LidPivot');
    if (lid) {
      lid.visible = t < sPull.start + 0.35;
      lid.rotation.z = lerp(1.25, 0.0, slamP);
    }

    hh.root.visible = t < dStart - 0.35;
    // EYES SNAP WIDE OPEN ON THE EXACT MILLISECOND THE LID SLAMS!
    setCharFace(hh, t < slamT + 0.12 ? 'hero_closed' : 'hero_shock');
    hh.root.scale.setScalar(0.80);
    hh.root.position.set(0, 0.92, 2.02); hh.root.rotation.set(-Math.PI * 0.5, 0, 0);
    hh.armL.rotation.z = -0.14; hh.armR.rotation.z = 0.14;

    if (t < sPull.start) {
      // Cut 5A: Crisp 3/4 side-top shot showing the hinged lid SLAMMING SHUT + Gary's shocked eyes!
      coldPoint.intensity = 4.2;
      bloomPass.strength = 0.30;
      REFS.sc5InkMat.uniforms.uProgress.value = 0;
      camera.position.set(1.8 + Math.sin(t * 70) * slamShake, 5.2 + Math.cos(t * 65) * slamShake, 0.4);
      activeFocalTarget.set(0, 1.35, -1.0);
      camera.lookAt(activeFocalTarget);
    } else {
      // Cut 5B: Top-down inward spin into cyan tunnel & ink-wash mountains!
      const pPull = clamp01((t - sPull.start) / Math.max(0.2, dStart - sPull.start));
      REFS.sc5InkMat.uniforms.uProgress.value = smooth((pPull - 0.20) / 0.65);
      const spin = easeIn(pPull) * Math.PI * 1.45;
      const camY = lerp(9.2, 5.4, easeOut(pPull));
      activeFocalTarget.set(0, 1.35, -0.8);
      camera.position.set(0, camY, -0.8);
      camera.rotation.set(-Math.PI * 0.5, 0, spin);
      if (pPull > 0.72) gradePass.uniforms.uWhiteFade.value = smooth((pPull - 0.72) / 0.22);
    }
    if (inSilence) gradePass.uniforms.uBlackFade.value = 1.0;
    activeSightIgnore = ['LidGlass', 'LidFrame', 'LidRimGlow'];
  }

  // --------------------------------------------------------------------------
  // SCENE 6: WAKING & RISING (Blur->Sharp Eyes Snap Open -> Snappy Sit-Up -> Hands -> Mirror!)
  // --------------------------------------------------------------------------
  else if (id === 6) {
    SETS[6].visible = true;
    scene.background.setHex(0x362416); scene.fog.color.setHex(0x462e1c); scene.fog.density = 0.016;
    hemiLight.color.setHex(0xffe8b8); hemiLight.groundColor.setHex(0x523420); hemiLight.intensity = 1.0;
    keyLight.color.setHex(0xffd88a); keyLight.intensity = 2.35; keyLight.position.set(9, 11, 5);
    warmPoint.color.setHex(0xffc468); warmPoint.intensity = 7.5; warmPoint.position.set(3.5, 4.5, 0.5);
    gradePass.uniforms.uWarmth.value = 0.48;
    updateParticles(REFS.sc6Dust, t, 'drift');

    const sWake = seg('s06_wake'), sMir = seg('s06_mirror');
    const handCutT = sWake.start + (sWake.end - sWake.start) * 0.55;
    gradePass.uniforms.uBlurAmount.value = Math.max(0, 1.0 - snap(t, sWake.start, 0.55));

    hm.root.visible = true;
    PROPS.bronze_mirror.visible = true; PROPS.bronze_mirror.position.set(2.5, 0, 1.1); PROPS.bronze_mirror.rotation.y = -0.68;

    if (t < handCutT) {
      // Cut 6A: HIGHLIGHTED BEAT — Sleeping eyes SNAP OPEN -> BOLTS UPRIGHT in carved silk bed!
      const riseP = snap(t, sWake.start + 0.30, 0.42);
      setCharFace(hm, t < sWake.start + 0.25 ? 'hero_closed' : 'hero_shock');
      hm.root.position.set(-0.4, 0.05, -0.8);
      hm.legL.rotation.x = -1.48; hm.legR.rotation.x = -1.48;
      hm.torso.rotation.x = lerp(-1.15, 0.06, riseP);
      hm.armL.rotation.x = lerp(-0.1, -0.6, riseP); hm.armR.rotation.x = lerp(-0.1, -0.6, riseP);
      camera.position.set(lerp(0.2, 1.6, riseP), lerp(3.6, 4.3, riseP), lerp(5.4, 8.8, riseP));
      activeFocalTarget.set(-0.4, 3.2, -0.8);
    } else if (t < sMir.start) {
      // Cut 6B: Hard cut — raises both unfamiliar noble-robed hands right before his eyes!
      const raiseP = snap(t, handCutT, 0.32);
      setCharFace(hm, 'hero_shock');
      hm.root.position.set(-0.4, 0.05, -0.8);
      hm.legL.rotation.x = -1.48; hm.legR.rotation.x = -1.48;
      hm.armL.rotation.x = lerp(-0.4, -1.45, raiseP); hm.armL.rotation.z = -0.32;
      hm.armR.rotation.x = lerp(-0.4, -1.45, raiseP); hm.armR.rotation.z = 0.32;
      hm.head.rotation.y = Math.sin((t - handCutT) * 3.5) * 0.16;
      camera.position.set(1.8, 3.8, 6.2);
      activeFocalTarget.set(-0.3, 3.3, -0.5);
    } else {
      // Cut 6C: Hard cut — steps briskly up to ornate bronze mirror, stares at his noble reflection!
      const stepP = snap(t, sMir.start, 0.55);
      setCharFace(hm, stepP > 0.65 ? 'hero_tired' : 'hero_shock');
      hm.root.position.set(lerp(-0.6, 0.15, stepP), 0, 0.45); hm.root.rotation.y = 0.85;
      hm.armR.rotation.x = lerp(-0.2, -1.05, stepP); hm.head.rotation.y = 0.14;
      camera.position.set(-2.2, 3.9, 7.6);
      activeFocalTarget.set(1.2, 2.9, 0.75);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 7: SHAME OF THE FAMILY (ZERO GHOST OVERLAP! Crisp Solid Shove + Stumble!)
  // --------------------------------------------------------------------------
  else if (id === 7) {
    SETS[7].visible = true;
    scene.background.setHex(0x88929e); scene.fog.color.setHex(0x909aa6); scene.fog.density = 0.018;
    hemiLight.color.setHex(0xd4dee8); hemiLight.groundColor.setHex(0x5e626c); hemiLight.intensity = 1.15;
    keyLight.color.setHex(0xe2e8f2); keyLight.intensity = 1.45; keyLight.position.set(-4, 15, 8);
    gradePass.uniforms.uWarmth.value = -0.18;
    updateParticles(REFS.sc7Leaves, t, 'leaves');

    const sServ = seg('s07_serv'), sShame = seg('s07_shame');
    const shoveCutT = sServ.start + (sServ.end - sServ.start) * 0.52;
    const shoveHitT = sServ.end - 0.15;

    // Background whispering guards strictly well clear at z = -3.8!
    g2.root.visible = true; setCharFace(g2, 'guard_scowl'); g2.root.position.set(-3.2, 0, -3.8); g2.root.rotation.y = 0.28;
    g3.root.visible = true; setCharFace(g3, 'boss_sneer'); g3.root.position.set(3.2, 0, -3.8); g3.root.rotation.y = -0.28;

    hm.root.visible = true; g1.root.visible = true; setCharFace(g1, 'guard_scowl');

    if (t < shoveCutT) {
      // Cut 7A: High wide establishing courtyard — Gary strides briskly right along clear front lane (z=+1.0)!
      const p = clamp01((t - sc.start) / Math.max(0.2, shoveCutT - sc.start));
      setCharFace(hm, 'hero_tired');
      hm.root.position.set(lerp(-5.2, -1.2, p), 0, 1.0); hm.root.rotation.y = Math.PI * 0.5;
      applyWalkStride(hm, t, 9.5, 0.55, 0);
      // Guard marches from right in clearly separated parallel lane (z=-1.3 -> 2.3 units apart!)
      g1.root.position.set(lerp(5.8, 2.2, p), 0, -1.3); g1.root.rotation.y = -Math.PI * 0.5;
      applyWalkStride(g1, t, 9.5, 0.52, 0);
      camera.position.set(-1.8, 8.6, 13.5); activeFocalTarget.set(0, 2.8, -1.0);
    } else if (t < sShame.start + 0.55) {
      // Cut 7B: SNAPPY SOLID SHOVE — Guard steps cleanly to x=+0.9, z=-0.9 (2.1 units clear of Gary at x=-0.9, z=+0.5!),
      // extends right arm in 0.18s -> Gary winces & stumbles sideways to z=+2.1! ZERO PASS-THROUGH!
      const appr = snap(t, shoveCutT, Math.max(0.2, shoveHitT - shoveCutT));
      const shoveP = snap(t, shoveHitT, 0.22);
      const stumbP = snap(t, shoveHitT + 0.04, 0.36);

      g1.root.position.set(lerp(2.2, 0.95, appr), 0, -0.95); g1.root.rotation.y = -0.55;
      g1.armR.rotation.x = lerp(-0.2, -1.55, shoveP);
      g1.torso.rotation.y = lerp(0, 0.38, shoveP);

      setCharFace(hm, (t >= shoveHitT && t < shoveHitT + 0.45) ? 'hero_flinch' : 'hero_stoic');
      hm.root.position.set(lerp(-1.2, -0.95, appr) - stumbP * 0.75, 0, 0.65 + stumbP * 1.45);
      hm.root.rotation.y = lerp(Math.PI * 0.5, 0.35, stumbP);
      hm.torso.rotation.z = Math.sin(stumbP * Math.PI) * 0.36;
      hm.armL.rotation.z = -Math.sin(stumbP * Math.PI) * 0.95;
      hm.armR.rotation.z = Math.sin(stumbP * Math.PI) * 0.85;

      const sh = t >= shoveHitT ? Math.exp(-(t - shoveHitT) * 12) * 0.20 : 0;
      camera.position.set(0.4 + Math.sin(t * 55) * sh, 3.6 + Math.cos(t * 50) * sh, 9.6);
      activeFocalTarget.set(-0.4, 3.0, 0.3);
    } else {
      // Cut 7C: Tight simmering close-up on Gary steadying himself while guards sneer behind!
      const p = snapInOut(t, sShame.start + 0.55, sc.end - (sShame.start + 0.55));
      setCharFace(hm, 'hero_stoic');
      hm.root.position.set(-1.7, 0, 2.1); hm.root.rotation.y = 0.25;
      g1.root.position.set(1.8, 0, -1.2); g1.root.rotation.y = -0.4;
      camera.position.set(lerp(-1.2, -1.5, p), 3.7, lerp(8.6, 7.0, p));
      activeFocalTarget.set(-1.7, 3.55, 2.0);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 8: NO WAY OUT (Pop-In Glitch Window -> 3 Snappy Jab Taps -> Hard Drop to Knees!)
  // --------------------------------------------------------------------------
  else if (id === 8) {
    SETS[8].visible = true;
    scene.background.setHex(0x0a1222); scene.fog.color.setHex(0x0c1628); scene.fog.density = 0.018;
    hemiLight.color.setHex(0x78a2dc); hemiLight.groundColor.setHex(0x141c2a); hemiLight.intensity = 0.84;
    keyLight.color.setHex(0xb8d4ff); keyLight.intensity = 1.55; keyLight.position.set(6, 14, 6);
    rimLight.color.setHex(0x98c4ff); rimLight.intensity = 1.3; rimLight.position.set(4, 10, -12);

    const sTrap = seg('s08_trap'), sReal = seg('s08_real');
    const tap1T = sTrap.end - 0.35, tap2T = sReal.start + 0.45, tap3T = sReal.start + 1.15;
    const dropT = sReal.start + (sc.end - sReal.start) * 0.46;
    const redPulse = Math.max(pulse(t, tap1T, 0.14), pulse(t, tap2T, 0.14), pulse(t, tap3T, 0.18));
    const popIn = snap(t, sTrap.start + 0.18, 0.18);
    const dropP = snap(t, dropT, 0.28);

    REFS.sc8WindowMat.uniforms.uGlitch.value = 0.35 + redPulse * 1.45;
    REFS.sc8WindowMat.uniforms.uFlash.value = redPulse;
    REFS.sc8PondMat.uniforms.uRedGlow.value = 0.30 + redPulse * 0.90;
    warmPoint.color.setHex(0xff242c); warmPoint.intensity = 4.5 + redPulse * 10.5; warmPoint.position.set(1.2, 3.5, 2.2);
    bloomPass.strength = 0.48 + redPulse * 0.32;

    hm.root.visible = true;
    setCharFace(hm, dropP > 0.4 ? 'hero_stoic' : (t >= tap2T - 0.2 ? 'hero_grit' : 'hero_shock'));
    hm.root.position.set(-0.65, lerp(0, -0.88, dropP), 0.35);
    hm.legL.rotation.x = lerp(0, -1.45, dropP); hm.legR.rotation.x = lerp(0, -1.40, dropP);
    hm.torso.rotation.x = lerp(0.02, 0.38, dropP); hm.head.rotation.x = lerp(-0.04, 0.34, dropP);
    // Crisp jab motions directly on taps 1, 2, 3!
    hm.armR.rotation.x = (1 - dropP) * (-0.95 - redPulse * 0.72);
    hm.armR.rotation.z = (1 - dropP) * (0.28 + redPulse * 0.22);

    REFS.sc8Window.visible = popIn > 0.02;
    REFS.sc8Window.scale.setScalar(0.82 * popIn);
    REFS.sc8Window.position.set(1.35 + Math.sin(t * 70) * redPulse * 0.12, 3.55 + Math.sin(t * 3.0) * 0.08, 1.55);
    REFS.sc8Window.rotation.y = -0.32;

    const dropShake = t >= dropT + 0.22 ? Math.exp(-(t - (dropT + 0.22)) * 12) * 0.18 : 0;
    if (t < sReal.start) {
      // Cut 8A: Medium front shot of moon, pond, Gary, and red window popping open!
      camera.position.set(-2.4, 3.6, 8.8); activeFocalTarget.set(0.25, 3.3, 0.2);
    } else if (t < dropT - 0.1) {
      // Cut 8B: Tighter intense angle as Gary slams Taps 2 & 3!
      camera.position.set(1.8 + Math.sin(t * 60) * redPulse * 0.15, 3.7, 7.6); activeFocalTarget.set(0.2, 3.4, 0.4);
    } else {
      // Cut 8C: Crisp low angle as Gary drops defeated to his knees!
      camera.position.set(2.4, 2.8 + Math.cos(t * 50) * dropShake, 7.8); activeFocalTarget.set(-0.2, 2.1, 0.4);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 9: TRAINING (Head Snap Up -> Rapid Combo Punches -> Fiery Cave -> BOULDER SPLITS!)
  // --------------------------------------------------------------------------
  else if (id === 9) {
    SETS[9].visible = true;
    const sSnap = seg('s09_snap'), sTrain = seg('s09_train');
    const caveCutT = sTrain.start + (sc.end - sTrain.start) * 0.36;
    const splitHitT = sTrain.start + (sc.end - sTrain.start) * 0.68;
    const inCave = t >= caveCutT;
    REFS.sc9FireCave.visible = inCave;
    updateParticles(REFS.sc9Embers, t, 'embers');

    hm.root.visible = true;
    mast.root.visible = true; setCharFace(mast, 'master_wise');
    mast.root.position.set(4.2, 0, -2.4); mast.root.rotation.y = -0.75; // 4.2 units clear!

    const boulder = PROPS.split_boulder; boulder.visible = true; boulder.position.set(0, 0, -1.9);
    const bL = boulder.getObjectByName('Boulder_Left'), bR = boulder.getObjectByName('Boulder_Right');
    if (bL) { bL.position.set(-0.72, 1.4, 0); bL.rotation.set(0, 0, 0); }
    if (bR) { bR.position.set(0.72, 1.4, 0); bR.rotation.set(0, 0, 0); }

    if (t < sTrain.start) {
      // Cut 9A: THE SNAP — bowed head snaps UP with fierce eyes & clenched fist!
      scene.background.setHex(0x623a2c); scene.fog.color.setHex(0x6e4232); scene.fog.density = 0.016;
      hemiLight.color.setHex(0xffc690); hemiLight.groundColor.setHex(0x3a261e); hemiLight.intensity = 0.98;
      keyLight.color.setHex(0xffb468); keyLight.intensity = 2.25; keyLight.position.set(6, 11, 6);
      gradePass.uniforms.uWarmth.value = 0.42;

      const snapUp = snap(t, sSnap.start + 0.35, 0.28);
      setCharFace(hm, snapUp > 0.4 ? 'hero_grit' : 'hero_stoic');
      hm.root.position.set(0, 0, 1.2);
      hm.head.rotation.x = lerp(0.45, -0.05, snapUp);
      hm.armR.rotation.x = lerp(-0.1, -1.35, snapUp);
      camera.position.set(0.6, 3.6, lerp(8.2, 6.8, snapUp)); activeFocalTarget.set(0, 3.4, 1.2);
    } else if (!inCave) {
      // Cut 9B: RAPID ALTERNATING COMBO PUNCHES into solid cliff granite under Master Tom's gaze!
      scene.background.setHex(0x623a2c); scene.fog.color.setHex(0x6e4232); scene.fog.density = 0.016;
      hemiLight.color.setHex(0xffc690); hemiLight.groundColor.setHex(0x3a261e); hemiLight.intensity = 0.98;
      keyLight.color.setHex(0xffb468); keyLight.intensity = 2.25; keyLight.position.set(6, 11, 6);
      gradePass.uniforms.uWarmth.value = 0.42;

      setCharFace(hm, 'hero_grit');
      hm.root.position.set(0, 0, 0.95); hm.root.rotation.y = Math.PI;
      const combo = Math.sin(t * 14.0); // snappy 2.2 punches/sec!
      hm.armR.rotation.x = -0.8 - Math.max(0, combo) * 1.15;
      hm.armL.rotation.x = -0.8 - Math.max(0, -combo) * 1.15;
      hm.torso.rotation.y = combo * 0.42;
      camera.position.set(-5.2, 3.6, 7.6); activeFocalTarget.set(0.5, 2.7, -0.8);
    } else {
      // Cut 9C & 9D: FIERY CAVERN -> 0.16s BLAZING PUNCH -> BOULDER CLEAVES APART!
      scene.background.setHex(0x280e08); scene.fog.color.setHex(0x36140a); scene.fog.density = 0.020;
      hemiLight.color.setHex(0xff9a62); hemiLight.groundColor.setHex(0x32120a); hemiLight.intensity = 0.90;
      keyLight.color.setHex(0xff8e46); keyLight.intensity = 2.25; keyLight.position.set(2, 11, 8);
      warmPoint.color.setHex(0xff5e14); warmPoint.intensity = 11.5; warmPoint.position.set(0, 3.0, 0.5);
      gradePass.uniforms.uWarmth.value = 0.55;

      const punchP = snap(t, splitHitT - 0.16, 0.16);
      const splitT = clamp01((t - splitHitT) / 0.65);
      setCharFace(hm, splitT > 0.05 ? 'hero_calm' : 'hero_grit');
      hm.root.position.set(0, 0, 1.05 - punchP * 0.35); hm.root.rotation.y = Math.PI;
      hm.armR.rotation.x = lerp(-0.35, -1.78, punchP);
      hm.torso.rotation.y = lerp(-0.55, 0.42, punchP);

      fistFlameMesh.visible = true;
      fistFlameMesh.position.set(-0.7, 3.0, -0.35); fistFlameMesh.rotation.x = -Math.PI * 0.5; fistFlameMesh.scale.setScalar(0.95);
      heroAuraMesh.visible = true; heroAuraMesh.position.set(0, 2.2, hm.root.position.z);
      heroAuraMat.uniforms.uPower.value = 0.45 + splitT * 0.25;

      const sep = easeOut(splitT);
      if (bL) { bL.position.set(-0.72 - sep * 1.85, 1.4 - sep * 0.25, 0); bL.rotation.z = sep * 0.55; }
      if (bR) { bR.position.set(0.72 + sep * 1.85, 1.4 - sep * 0.25, 0); bR.rotation.z = -sep * 0.55; }
      for (const rs of REFS.sc9RockShards) {
        rs.visible = splitT > 0.01;
        if (rs.visible) {
          rs.position.set(rs.userData.vx * splitT, Math.max(0.2, 1.8 + rs.userData.vy * splitT - 9.0 * splitT * splitT), -1.4 + rs.userData.vz * splitT);
          rs.rotation.x = splitT * 10.0;
        }
      }
      const sh = t >= splitHitT ? Math.exp(-(t - splitHitT) * 10) * 0.30 : 0;
      if (t < splitHitT - 0.20) {
        camera.position.set(-5.8, 3.7, 8.8); activeFocalTarget.set(0.2, 2.7, -0.6);
      } else {
        camera.position.set(4.8 + Math.sin(t * 65) * sh, 4.1 + Math.cos(t * 60) * sh, 9.8); activeFocalTarget.set(0.2, 2.5, -1.0);
      }
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 10: WAR (Burning Gates, Guards Sprinting in Clear Side Lanes, Gary Steps Forward!)
  // --------------------------------------------------------------------------
  else if (id === 10) {
    SETS[10].visible = true;
    scene.background.setHex(0x3a1814); scene.fog.color.setHex(0x4a2018); scene.fog.density = 0.018;
    hemiLight.color.setHex(0xe8866c); hemiLight.groundColor.setHex(0x321614); hemiLight.intensity = 0.92;
    keyLight.color.setHex(0xff9658); keyLight.intensity = 2.2; keyLight.position.set(-6, 13, 8);
    warmPoint.color.setHex(0xff5a18); warmPoint.intensity = 10.5; warmPoint.position.set(4.5, 3.6, -4.5);
    gradePass.uniforms.uWarmth.value = 0.50; windUniforms.uWindStrength.value = 1.45;
    updateParticles(REFS.sc10Ash, t, 'ash');

    const sStep = seg('s10_step');
    PROPS.war_banner.visible = true; PROPS.war_banner.position.set(-5.6, 0, -6.5);
    PROPS.war_banner2.visible = true; PROPS.war_banner2.position.set(5.6, 0, -6.5);
    for (const a of REFS.sc10Arrows) {
      const f = (t * 1.4 + Math.abs(a.userData.x0) * 0.17) % 1;
      a.position.set(a.userData.x0, a.userData.y0 + Math.sin(f * Math.PI) * 2.2 - f * 2.8, lerp(a.userData.z0, 8.0, f));
    }

    cap.root.visible = true; setCharFace(cap, 'captain_laugh');
    cap.root.position.set(0, 0, lerp(-14.5, -7.5, u)); cap.armR.rotation.x = -1.65;

    // Retreating guards sprint fast down WIDE side lanes (x = ±4.8 -> ZERO overlap with Gary at x=0!)
    g1.root.visible = true; setCharFace(g1, 'captain_horrified');
    g1.root.position.set(-4.8, 0, lerp(-4.0, 10.0, u)); applyWalkStride(g1, t, 14.0, 0.85, 0);
    g2.root.visible = true; setCharFace(g2, 'captain_horrified');
    g2.root.position.set(4.8, 0, lerp(-5.5, 9.0, u)); applyWalkStride(g2, t, 14.5, 0.85, 0);

    hm.root.visible = true; setCharFace(hm, 'hero_calm');
    const hz = lerp(5.5, -1.2, u);
    hm.root.position.set(0, 0, hz); hm.root.rotation.y = Math.PI;
    applyWalkStride(hm, t, 8.5, 0.45, 0);

    if (t < sStep.start) {
      // Cut 10A: Wide battle chaos — burning gates, charging Captain, fleeing guards
      camera.position.set(3.4, 5.8, 13.6); activeFocalTarget.set(0, 3.0, -4.5);
    } else if (t < sStep.start + (sc.end - sStep.start) * 0.55) {
      // Cut 10B: Low heroic rear tracking behind Gary's wind-swept dark blue robe!
      camera.position.set(2.2, 3.0, hz + 8.4); activeFocalTarget.set(0, 3.0, hz - 5.0);
    } else {
      // Cut 10C: Front heroic reveal — Gary's cold golden-glint eyes marching head-on!
      camera.position.set(0.5, 3.5, hz - 6.8); activeFocalTarget.set(0, 3.4, hz);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 11: THE BLADE BREAKS (Fast 0.24s Swing -> Frozen Catch -> 2-Frame Flash -> 18 Shards!)
  // --------------------------------------------------------------------------
  else if (id === 11) {
    SETS[11].visible = true;
    scene.background.setHex(0x160c10); scene.fog.color.setHex(0x201014); scene.fog.density = 0.020;
    hemiLight.color.setHex(0x885c5c); hemiLight.groundColor.setHex(0x1e1214); hemiLight.intensity = 0.82;
    keyLight.color.setHex(0xffa458); keyLight.intensity = 2.3; keyLight.position.set(8, 12, 7);
    warmPoint.color.setHex(0xff5c18); warmPoint.intensity = 7.5; warmPoint.position.set(-4.5, 3.5, -3.5);
    windUniforms.uWindStrength.value = 1.4;
    updateParticles(REFS.sc10Ash, t, 'embers');

    const [dStart, dEnd] = AUDIO_META.drops.blade;
    const swingP = snap(t, dStart - 0.30, 0.26); // Fast 0.26s lethal slash!
    const catchP = snap(t, dStart - 0.14, 0.14); // 0.14s lightning bare-hand catch!
    const afterShatter = t >= dEnd;
    const shT = afterShatter ? clamp01((t - dEnd) / 1.25) : 0;

    if (afterShatter && (t - dEnd) < 0.075) gradePass.uniforms.uImpactFlash.value = 1.0;

    // Clean spacing: Gary z=+2.0, Captain z=-2.2 (4.2 units clear!), Guard z=-0.4 x=-4.8
    hm.root.visible = true; setCharFace(hm, 'hero_calm'); hm.root.position.set(0, 0, 2.0); hm.root.rotation.y = Math.PI;
    cap.root.visible = true; setCharFace(cap, afterShatter ? 'captain_horrified' : 'captain_laugh'); cap.root.position.set(0, 0, -2.2);
    g1.root.visible = afterShatter; setCharFace(g1, 'captain_horrified'); g1.root.position.set(-4.8, 0, -0.4); g1.root.rotation.y = 1.3;

    // Sword anchored physically to Captain's swinging right hand!
    const sb = PROPS.shatter_blade; sb.visible = true;
    const swAngle = lerp(-0.55, 1.42, swingP);
    cap.armR.rotation.x = lerp(-2.75, -1.22, swingP); cap.armR.rotation.z = lerp(0.10, 0.36, swingP);
    cap.torso.rotation.y = lerp(-0.45, 0.30, swingP);
    sb.position.set(lerp(1.45, 0.65, swingP), lerp(4.85, 3.18, swingP), lerp(-2.1, -0.55, swingP));
    sb.rotation.set(swAngle, -0.15, 0.08);

    hm.armL.rotation.x = lerp(-0.25, -1.62, catchP); hm.armL.rotation.z = lerp(0.0, 0.24, catchP);
    if (afterShatter) {
      const twist = snap(t, dEnd, 0.12);
      hm.armL.rotation.y = twist * 0.45;
      cap.torso.rotation.x = -0.22 * Math.exp(-shT * 4);
    }

    sb.traverse((o) => {
      if (o.name.startsWith('Shard_')) {
        const idx = parseInt(o.name.split('_')[1], 10);
        const row = Math.floor(idx / 2);
        const col = idx < 16 ? (idx % 2 === 0 ? -0.09 : 0.09) : (idx === 16 ? -0.05 : 0.05);
        const y0 = idx < 16 ? 0.32 + row * 0.32 : (idx === 16 ? 2.98 : 3.04);
        if (!afterShatter) { o.position.set(col, y0, 0); o.rotation.set(0, 0, 0); }
        else {
          const a = idx * 2.39996, spd = 5.4 + (idx % 5) * 1.5;
          o.position.set(col + Math.cos(a) * spd * shT, Math.max(-2.6, y0 + (2.8 + (idx % 4) * 1.3) * shT - 9.8 * shT * shT), Math.sin(a) * spd * shT);
          o.rotation.set(shT * (10 + idx), shT * (8 + idx * 0.5), shT * 12);
        }
      }
    });

    REFS.sc11Shock.material.opacity = afterShatter ? Math.max(0, 0.45 - shT * 0.72) : 0;
    REFS.sc11Shock.scale.setScalar(0.6 + shT * 6.0);

    if (t < dStart) {
      // Cut 11A: Heroic duel side angle as Captain laughs & slashes down!
      camera.position.set(7.2, 3.8, 2.2); activeFocalTarget.set(0.0, 3.2, -0.2);
    } else if (t < dEnd) {
      // Cut 11B: Tight freeze close-up during silence drop — bare palm holding steel flat!
      camera.position.set(5.4, 3.6, 1.5); activeFocalTarget.set(0.3, 3.15, 0.2);
    } else if (shT < 0.52) {
      // Cut 11C: Impact flash + 18 steel shards exploding outward!
      const sh = Math.exp(-shT * 9.0) * 0.28;
      camera.position.set(7.4 + Math.sin(t * 65) * sh, 3.9 + Math.cos(t * 60) * sh, 2.6); activeFocalTarget.set(0.0, 3.0, -0.3);
    } else {
      // Cut 11D: Hard cut reaction — 100% unobstructed terrified jaw-dropped Enemy Captain!
      camera.position.set(2.6, 3.9, 1.0); activeFocalTarget.set(0, 3.7, -2.2);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 12: RETURN (HIGHLIGHTED RISING FROM CAPSULE -> Palm Flame -> Rattling Window!)
  // --------------------------------------------------------------------------
  else if (id === 12) {
    SETS[4].visible = true;
    REFS.sc4Alley.visible = false; REFS.sc4Apt.visible = true;
    scene.background.setHex(0x102038); scene.fog.color.setHex(0x12243e); scene.fog.density = 0.020;
    hemiLight.color.setHex(0x84b4ea); hemiLight.groundColor.setHex(0x1c2434); hemiLight.intensity = 0.88;
    keyLight.color.setHex(0xa2cef8); keyLight.intensity = 1.65; keyLight.position.set(4, 9, 4);
    REFS.aptBulbMat.emissiveIntensity = 0.35;
    const siren = Math.sin(t * 14) > 0;
    REFS.aptWindowMat.emissive.setHex(siren ? 0x2a6cd0 : 0xa0282a); REFS.aptWindowMat.emissiveIntensity = 1.55;
    gradePass.uniforms.uWarmth.value = -0.25;

    const sRise = seg('s12_rise'), sGate = seg('s12_gate');
    const palmCutT = sRise.start + (sRise.end - sRise.start) * 0.55;

    const capProp = PROPS.game_capsule; capProp.visible = true;
    capProp.position.set(-1.5, 0, 0.4); capProp.rotation.y = Math.PI * 0.5;
    const lid = capProp.getObjectByName('Capsule_LidPivot');

    hh.root.visible = true;
    if (t < palmCutT) {
      // Cut 12A: HIGHLIGHTED BEAT — Capsule lid POPS OPEN -> Gary eyes snap open & RISES UP out of capsule!
      const lidP = snap(t, sRise.start + 0.12, 0.32);
      const sitP = snap(t, sRise.start + 0.38, 0.55);
      if (lid) { lid.visible = true; lid.rotation.z = lerp(0.0, 1.32, lidP); }
      setCharFace(hh, sitP > 0.15 ? 'hero_calm' : 'hero_closed');
      hh.root.scale.setScalar(lerp(0.80, 1.0, sitP));
      hh.root.position.set(lerp(0.2, 0.9, sitP), lerp(0.92, 0.0, sitP), lerp(0.4, -0.5, sitP));
      hh.root.rotation.set(lerp(-Math.PI * 0.5, 0, sitP), lerp(0, 0.24, sitP), lerp(Math.PI * 0.5, 0, sitP));
      camera.position.set(lerp(3.2, 4.2, sitP), lerp(4.4, 3.9, sitP), lerp(6.6, 6.2, sitP));
      activeFocalTarget.set(0.0, lerp(1.6, 3.0, sitP), 0.1);
    } else if (t < sGate.start) {
      // Cut 12B: Tight medium close-up — Gary lifts palm & SNAPS live swirling martial flame to life!
      if (lid) { lid.visible = true; lid.rotation.z = 1.32; }
      const flP = snap(t, palmCutT + 0.12, 0.24);
      setCharFace(hh, 'hero_calm');
      hh.root.position.set(0.9, 0, -0.5); hh.root.rotation.y = 0.24;
      hh.armR.rotation.x = -1.25; hh.armR.rotation.z = 0.12;
      fistFlameMesh.visible = flP > 0.02;
      fistFlameMesh.position.set(2.05, 3.05, 0.55); fistFlameMesh.scale.setScalar(0.42 * flP);
      warmPoint.color.setHex(0xff761c); warmPoint.intensity = 6.5 * flP; warmPoint.position.set(2.1, 3.2, 0.7);
      camera.position.set(3.5, 3.6, 5.2); activeFocalTarget.set(1.2, 3.15, -0.1);
    } else {
      // Cut 12C: Monster roar rattles window + sirens flash — Gary whips head sharply toward window!
      if (lid) { lid.visible = true; lid.rotation.z = 1.32; }
      const turnP = snap(t, sGate.start + 0.35, 0.24);
      setCharFace(hh, 'hero_calm');
      hh.root.position.set(0.9, 0, -0.5); hh.root.rotation.y = lerp(0.24, 2.6, turnP);
      const vib = Math.sin(t * 58) * 0.06;
      camera.position.set(3.2 + vib, 3.9 + vib, 4.8);
      activeFocalTarget.set(lerp(1.1, 2.2, turnP), lerp(3.2, 4.35, turnP), lerp(-0.2, -5.2, turnP));
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 13: ONE STRIKE (Monster Over Briggs -> Sprint -> Silence Coil -> 0.16s PUNCH -> CRASH!)
  // --------------------------------------------------------------------------
  else if (id === 13) {
    SETS[13].visible = true;
    REFS.sc14Rays.visible = false; REFS.sc13Breach.visible = true;
    scene.background.setHex(0x122036); scene.fog.color.setHex(0x162640); scene.fog.density = 0.015;
    hemiLight.color.setHex(0x80aee6); hemiLight.groundColor.setHex(0x1e222e); hemiLight.intensity = 0.88;
    keyLight.color.setHex(0x98c8ff); keyLight.intensity = 1.85; keyLight.position.set(-7, 16, 10);
    updateParticles(REFS.sc13Ash, t, 'embers');

    PROPS.overturned_car.visible = true; PROPS.overturned_car.position.set(-6.4, 0.9, -4.5); PROPS.overturned_car.rotation.set(0.3, 0.5, 2.65);
    PROPS.overturned_car2.visible = true; PROPS.overturned_car2.position.set(6.6, 0.8, -1.5); PROPS.overturned_car2.rotation.set(-0.2, -0.7, -2.55);

    const sTrap = seg('s13_trap'), sCalm = seg('s13_calm');
    const [dStart, dEnd] = AUDIO_META.drops.strike;
    const inhale = t >= dStart && t < dEnd;
    const hit = t >= dEnd;
    const hitT = hit ? clamp01((t - dEnd) / 1.45) : 0;
    const punchLunge = hit ? snap(t, dEnd, 0.16) : 0; // SNAPPY 0.16s DETONATION PUNCH!

    if (hit && (t - dEnd) < 0.075) gradePass.uniforms.uImpactFlash.value = 1.0;

    // Wide clean lanes: Briggs trapped at (+3.2, -2.2), Monster at (0, -5.8), Gary runs center (0) -> ZERO clipping!
    b1.root.visible = t < sCalm.start; setCharFace(b1, 'captain_horrified');
    b1.root.position.set(-5.0 - u * 4, 0, 2.0 + u * 6); applyWalkStride(b1, t, 15.0, 0.85, 0);

    ld.root.visible = true; setCharFace(ld, 'captain_horrified');
    ld.root.position.set(3.2, -0.88, -2.2); ld.root.rotation.set(-0.25, -0.45, 0.18);
    ld.head.rotation.x = -0.35 + Math.sin(t * 24) * 0.04; // visibly trembling!

    mon.root.visible = true;
    if (!hit) {
      mon.root.position.set(0, 0, -5.8);
      if (mon.jaw) mon.jaw.rotation.x = 0.28 + Math.sin(t * 9) * 0.16;
      if (mon.armL) mon.armL.rotation.x = -0.95 + Math.sin(t * 5) * 0.25;
      if (mon.armR) mon.armR.rotation.x = -1.05 + Math.cos(t * 5) * 0.25;
    } else {
      // Blasted violently backward & crashing flat onto asphalt in 0.55s!
      const fall = easeOut(clamp01((t - dEnd) / 0.58));
      mon.root.position.set(0, lerp(0, 1.4, fall), lerp(-5.8, -11.4, fall));
      mon.root.rotation.x = lerp(0, -1.44, fall);
    }

    hh.root.visible = true; setCharFace(hh, 'hero_calm');
    const sprintP = snap(t, sCalm.start, Math.max(0.4, dStart - sCalm.start));
    const hz = t < sCalm.start ? 6.5 : lerp(6.5, -2.8, sprintP) - punchLunge * 0.9;
    hh.root.position.set(0.35, 0, hz); hh.root.rotation.y = Math.PI;
    if (t >= sCalm.start && t < dStart && sprintP < 0.96) {
      applyWalkStride(hh, t, 12.5, 0.72, 0);
    }
    hh.armR.rotation.x = inhale ? -0.35 : (hit ? -1.85 : -0.95);
    hh.torso.rotation.y = inhale ? -0.58 : (hit ? 0.45 : 0);

    fistFlameMesh.visible = t >= sCalm.start;
    const fScale = inhale ? 1.05 : (hit ? 1.65 * (1 - hitT * 0.45) : 0.65 + sprintP * 0.4);
    fistFlameMesh.position.set(-0.55, 3.05, hz - (hit ? 1.3 : 0.6));
    fistFlameMesh.rotation.x = -Math.PI * 0.5; fistFlameMesh.scale.setScalar(fScale);
    warmPoint.color.setHex(0xff6414); warmPoint.intensity = inhale ? 10.5 : (hit ? 18.0 * (1 - hitT * 0.55) : 7.0);
    warmPoint.position.set(-0.4, 3.2, hz - 1.2);
    bloomPass.strength = hit ? (0.68 - hitT * 0.25) : 0.48;

    REFS.sc13Shock.material.opacity = hit ? Math.max(0, 0.85 - hitT * 1.1) : 0;
    REFS.sc13Shock.scale.setScalar(1.0 + hitT * 13.0);
    for (const db of REFS.sc13Debris) {
      if (!hit) db.position.set(db.userData.x0, 0.25, db.userData.z0);
      else {
        db.position.set(db.userData.x0 + db.userData.vx * hitT, Math.max(0.25, 0.3 + db.userData.vy * hitT - 11.5 * hitT * hitT), db.userData.z0 + db.userData.vz * hitT);
        db.rotation.x = hitT * 9.0;
      }
    }

    if (t < sCalm.start) {
      // Cut 13A: Towering Monster roaring down over trapped terrified Briggs!
      camera.position.set(4.8, 2.8, 5.4); activeFocalTarget.set(0.6, 4.2, -5.2);
    } else if (t < dStart) {
      // Cut 13B: Low rushing camera behind Gary sprinting toward the towering beast!
      camera.position.set(3.2, 2.5, hz + 9.8); activeFocalTarget.set(0, 4.2, -5.8);
    } else if (inhale) {
      // Cut 13C: Intense front-3/4 close-up cleanly IN FRONT of Monster — blazing fist coiled back!
      camera.position.set(-4.2, 3.6, hz + 2.4); activeFocalTarget.set(0.2, 3.3, hz - 0.6);
    } else {
      // Cut 13D: Wide explosive punch + B&W impact flash + beast crashing down!
      const sh = Math.exp(-hitT * 7.0) * 0.42;
      camera.position.set(4.6 + Math.sin(t * 68) * sh, 3.4 + Math.cos(t * 62) * sh, 8.6);
      activeFocalTarget.set(0, 3.2, -6.2);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 14: PAYBACK (Briggs Trembling -> Golden Sunset Core Lift -> Cold Smirk -> Glowing Capsule!)
  // --------------------------------------------------------------------------
  else {
    const sBriggs = seg('s14_briggs'), sCore = seg('s14_core'), sPay = seg('s14_payback');
    const endCapsule = (AUDIO_META.duration - t) < 2.45;
    if (!endCapsule) {
      SETS[14].visible = true;
      REFS.sc14Rays.visible = true; REFS.sc13Breach.visible = false;
      scene.background.setHex(0x4a2a16); scene.fog.color.setHex(0x5c341c); scene.fog.density = 0.016;
      hemiLight.color.setHex(0xffd292); hemiLight.groundColor.setHex(0x3a2414); hemiLight.intensity = 0.98;
      keyLight.color.setHex(0xffbe64); keyLight.intensity = 2.4; keyLight.position.set(2, 11, -10);
      warmPoint.color.setHex(0xffb444); warmPoint.intensity = 8.0; warmPoint.position.set(1.2, 3.8, 2.2);
      gradePass.uniforms.uWarmth.value = 0.55; windUniforms.uWindStrength.value = 0.95;
      updateParticles(REFS.sc13Ash, t, 'ash');

      mon.root.visible = true; mon.root.position.set(0, 1.4, -11.4); mon.root.rotation.x = -1.44;
      ld.root.visible = true; setCharFace(ld, 'captain_horrified');
      ld.root.position.set(-3.2, -0.88, 3.4); ld.root.rotation.y = 2.35;
      ld.legL.rotation.x = -1.45; ld.legR.rotation.x = -1.45;
      ld.head.rotation.x = -0.32 + Math.sin(t * 22) * 0.035;

      hh.root.visible = true;
      const liftP = snap(t, sCore.start + 1.2, 0.55);
      const turnP = snap(t, sPay.end - 0.15, 0.55);
      setCharFace(hh, t >= sCore.start + 1.2 ? 'hero_payback' : 'hero_calm');
      hh.root.position.set(0.35, 0, 0.2 - turnP * 1.8);
      hh.root.rotation.y = lerp(0.0, Math.PI - 0.25, turnP);
      hh.armR.rotation.x = lerp(-0.35, -1.48, liftP);

      const core = PROPS.monster_core; core.visible = true;
      core.position.set(1.3, lerp(0.55, 3.55, liftP), lerp(1.6, 1.15, liftP) - turnP * 1.8);
      core.rotation.y = t * 2.6; core.scale.setScalar(0.95 + Math.sin(t * 6.0) * 0.08);

      if (t < sCore.start) {
        // Cut 14A: Tight reaction cut on kneeling trembling Briggs ("Gary... how?")!
        camera.position.set(0.6, 2.8, 1.0); activeFocalTarget.set(-3.2, 2.7, 3.4);
      } else if (t < sPay.start) {
        // Cut 14B: Low sunset POV looking UP as Gary lifts the glowing golden monster core!
        camera.position.set(-0.5, 2.1, 7.6); activeFocalTarget.set(0.35, 3.35, 0.2);
      } else {
        // Cut 14C: Crisp close-up cold payback smirk ("Carry my bags, Briggs...") -> turns away!
        const p = snapInOut(t, sPay.start, sPay.end - sPay.start);
        camera.position.set(0.25, lerp(3.4, 3.7, p), lerp(6.2, 5.4, p)); activeFocalTarget.set(0.35, 3.6, 0.2);
      }
      camera.lookAt(activeFocalTarget);
    } else {
      // Cut 14D: Final chilling hard cut back to dark apartment — Game Capsule glowing blue again!
      SETS[4].visible = true; REFS.sc4Alley.visible = false; REFS.sc4Apt.visible = true;
      scene.background.setHex(0x091120); scene.fog.color.setHex(0x0a1324); scene.fog.density = 0.022;
      hemiLight.color.setHex(0x4c74a8); hemiLight.groundColor.setHex(0x0d121e); hemiLight.intensity = 0.62;
      keyLight.color.setHex(0x64b2ff); keyLight.intensity = 1.25; keyLight.position.set(2, 9, 5);
      REFS.aptBulbMat.emissiveIntensity = 0.08; REFS.aptWindowMat.emissive.setHex(0x102440); REFS.aptWindowMat.emissiveIntensity = 0.8;

      const capProp = PROPS.game_capsule; capProp.visible = true;
      capProp.position.set(0.2, 0, 0.0); capProp.rotation.y = Math.PI * 0.5;
      const lid = capProp.getObjectByName('Capsule_LidPivot');
      if (lid) { lid.visible = true; lid.rotation.z = 0.10; }

      const endP = smooth((2.45 - (AUDIO_META.duration - t)) / 2.45);
      coldPoint.color.setHex(0x38d0ff); coldPoint.intensity = 5.5 + endP * 7.5 + Math.sin(t * 10) * 1.2; coldPoint.position.set(0.2, 2.2, 0.5);
      bloomPass.strength = 0.42 + endP * 0.30; gradePass.uniforms.uWarmth.value = -0.52;

      camera.position.set(lerp(4.4, 3.0, endP), lerp(4.0, 3.0, endP), lerp(8.4, 5.8, endP));
      activeFocalTarget.set(0.2, 1.3, 0.0);
      camera.lookAt(activeFocalTarget);
      activeSightIgnore = ['LidFrame', 'LidGlass', 'LidRimGlow', 'Base', 'Wall'];
    }
  }
}

// ============================================================================
// READABLE 2-4 WORD PHRASE CAPTIONS
// ============================================================================
function drawReadableCaptions(t) {
  const phrases = AUDIO_META && AUDIO_META.phrases ? AUDIO_META.phrases : [];
  let active = null;
  for (let i = 0; i < phrases.length; i++) {
    if (t >= phrases[i].start && t <= phrases[i].end) { active = phrases[i]; break; }
  }
  if (!active || !active.text) return;
  if (gradePass.uniforms.uBlackFade.value > 0.85) return;

  const alpha = smooth((t - active.start) / 0.10) * smooth((active.end - t) / 0.12);
  if (alpha < 0.02) return;

  const text = active.text.toUpperCase();
  const isQuote = /TRASH|TRY NOT TO DIE|DOG|DRUNKARD|SHAME|ONE STRIKE|SHATTERED|CARRY MY BAGS|GARY\.\.\. HOW/.test(text);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let fontSize = 68;
  ctx.font = `900 ${fontSize}px "DejaVu Sans", "Liberation Sans", Arial, sans-serif`;
  const maxW = W - 168;
  const measured = ctx.measureText(text).width;
  if (measured > maxW) {
    fontSize = Math.max(44, Math.floor(fontSize * (maxW / measured)));
    ctx.font = `900 ${fontSize}px "DejaVu Sans", "Liberation Sans", Arial, sans-serif`;
  }

  const cy = 1485;
  ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.82)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.lineWidth = Math.max(10, Math.round(fontSize * 0.21));
  ctx.strokeStyle = '#090b10';
  ctx.strokeText(text, W * 0.5, cy);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.fillStyle = isQuote ? '#ffd858' : '#f8fafc';
  ctx.fillText(text, W * 0.5, cy);
  ctx.restore();
}

// ============================================================================
// AUTOMATED SIGHTLINE + CHARACTER ANTI-GHOST COLLISION AUDIT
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

  // 1. Automated Anti-Ghost Character Separation Check (visible characters must stay >= 1.85 units apart!)
  const visChars = Object.entries(CHARS).filter(([, p]) => p.root.visible);
  for (let i = 0; i < visChars.length; i++) {
    for (let j = i + 1; j < visChars.length; j++) {
      const [nA, pA] = visChars[i], [nB, pB] = visChars[j];
      const dx = pA.root.position.x - pB.root.position.x;
      const dz = pA.root.position.z - pB.root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 1.85) {
        return { clear: false, hit: `GHOST_OVERLAP(${nA}+${nB})`, dist: Number(dist.toFixed(2)), targetDist: 1.85 };
      }
    }
  }

  // 2. Raycaster Camera-to-Subject Sightline Check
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
    if (/Hero|Leader|Captain|Monster|Capsule|Lid|Base|Wall_|Boulder|Mirror|Core|Blade|Pack|Bedroll|Strap|Buckle|Phone|Bully|Boss|Guard|Master/i.test(nm)) continue;
    return { clear: false, hit: nm || 'unnamed_mesh', dist: Number(h.distance.toFixed(2)), targetDist: Number(targetDist.toFixed(2)) };
  }
  return { clear: true, hit: null, dist: 0, targetDist: Number(targetDist.toFixed(2)) };
};

window.renderFrameJpg = (t, quality = 0.90) => {
  applyTimeline(t);
  composer.render();
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(glCanvas, 0, 0, W, H);
  drawReadableCaptions(t);
  return outCanvas.toDataURL('image/jpeg', quality).split(',')[1];
};

window.getGate2Picks = () => {
  const s = (id, frac = 0.5) => {
    const x = seg(id);
    return Number((x.start + (x.end - x.start) * frac).toFixed(3));
  };
  const dBlade = AUDIO_META.drops.blade;
  const dStrike = AUDIO_META.drops.strike;
  const dur = AUDIO_META.duration;
  return {
    sheet1: [
      ['Sc1a Briggs Hurl Pack',     Number((seg('s01_line').end - 0.35).toFixed(3))],
      ['Sc1b Gary Flinch Impact',   Number((seg('s01_line').end - 0.05).toFixed(3))],
      ['Sc2b Cold Cave Sword',      s('s02_nar2', 0.55)],
      ['Sc3b Office Phone Flash',   s('s03_line', 0.45)],
      ['Sc4a Rainy Alley Find',     s('s04_find', 0.65)],
      ['Sc4c SLEEPING IN CAPSULE',  Number((seg('s04_sleep').end + 0.35).toFixed(3))],
      ['Sc5a LID SLAMS SHOCK',      Number((seg('s05_slam').start + 0.42).toFixed(3))],
      ['Sc6a WAKE & RISE SILK BED', s('s06_wake', 0.32)],
      ['Sc6c Bronze Mirror Look',   s('s06_mirror', 0.62)],
    ],
    sheet2: [
      ['Sc7b Guard Solid Shove',    Number((seg('s07_serv').end + 0.02).toFixed(3))],
      ['Sc7c Gary Hardening',       s('s07_shame', 0.68)],
      ['Sc8b Red Glitch Tap',       Number((seg('s08_real').start + 0.45).toFixed(3))],
      ['Sc8c Drop to Knees',        Number((seg('s08_real').start + (AUDIO_META.scenes[7].end - seg('s08_real').start) * 0.78).toFixed(3))],
      ['Sc9a The Snap Head Up',     s('s09_snap', 0.65)],
      ['Sc9b Cliff Combo Punches',  Number((seg('s09_train').start + 0.85).toFixed(3))],
      ['Sc9d Fiery Boulder Split',  Number((seg('s09_train').start + (AUDIO_META.scenes[8].end - seg('s09_train').start) * 0.82).toFixed(3))],
      ['Sc10b War Gate Solo Stride',s('s10_step', 0.35)],
      ['Sc11a Blade Catch Silence', Number(((dBlade[0] + dBlade[1]) * 0.5).toFixed(3))],
    ],
    sheet3: [
      ['Sc11c 18 Shards Explode',   Number((dBlade[1] + 0.35).toFixed(3))],
      ['Sc11d Captain Horrified',   Number((dBlade[1] + 0.95).toFixed(3))],
      ['Sc12a RISE OUT OF CAPSULE', s('s12_rise', 0.35)],
      ['Sc12b Flame In Open Palm',  s('s12_rise', 0.80)],
      ['Sc13a Monster Over Briggs', s('s13_trap', 0.55)],
      ['Sc13c Silence Fist Coil',   Number(((dStrike[0] + dStrike[1]) * 0.5).toFixed(3))],
      ['Sc13d One Strike Crash',    Number((dStrike[1] + 0.48).toFixed(3))],
      ['Sc14a Briggs Trembling',    s('s14_briggs', 0.55)],
      ['Sc14b Sunset Core & End',   s('s14_payback', 0.45)],
    ],
  };
};

init();
