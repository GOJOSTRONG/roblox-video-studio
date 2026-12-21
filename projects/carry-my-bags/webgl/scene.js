// ============================================================================
// 'Carry My Bags (Part 1)' — Full 14-Scene 4-Pillar Three.js Cinematic Engine
//   1. Basics: Detailed PBR architectural sets, 9 custom v6 characters, 10 props
//   2. Visual Wins: ACESFilmicToneMapping, 0.35x UnrealBloomPass, FogExp2,
//                   deterministic closed-form 3D particles
//   3. GLSL Shaders: Flow maps, portal/pond ripples, ink-mountain pull, glitch
//                    system HUD, flame aura heat-waves, vertex cloth wind
//   4. Advanced Lighting: PCFSoftShadowMap + contact shadows, dual-layer AO,
//                         volumetric god rays, 2-frame B&W manga impact flashes
//   + Elseworld 9:16 Framing: 54° vertical FOV, clean medium/wide distances,
//     1 focal subject/shot, simple hard cuts, readable 2-4 word phrases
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

// 54° vertical FOV (~32° horizontal on 9:16) — balanced cinematic Roblox framing!
const camera = new THREE.PerspectiveCamera(54, W / H, 0.1, 160);

// 4-Pillar Post-Processing Stack (Fast 0.35x UnrealBloom + Crevice AO/Grade/Impact + Output)
const composer = new EffectComposer(renderer);
composer.setSize(GL_W, GL_H);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(Math.floor(GL_W * 0.35), Math.floor(GL_H * 0.35)),
  0.42, // restrained Elseworld bloom (crisp emissives, zero glare washout!)
  0.38,
  0.88, // only high-HDR emissive cores, portals, sparks, and flames bloom
);
composer.addPass(bloomPass);
const gradePass = new ShaderPass(CinematicGradeAOShader);
gradePass.uniforms.uResolution.value.set(GL_W, GL_H);
composer.addPass(gradePass);
composer.addPass(new OutputPass());

// Motivated 3-Point + Warm/Cold Split Lighting Rig (fast soft 512 shadow frustum)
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

// Math helpers
const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);

// ============================================================================
// ASSET LOADER (GLBs, Faces, Audio Timing)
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
      root.traverse((o) => {
        if (o.isMesh) {
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      resolve(root);
    }, undefined, reject);
  });
}

function makeSkinFaceTexture(img, skinHex = '#ecc6aa') {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = skinHex;
  g.fillRect(0, 0, 512, 512);
  g.drawImage(img, 0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = false;
  t.needsUpdate = true;
  return t;
}

const faceCache = new Map();
function loadFaceImg(fname) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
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
    else if (o.name.endsWith('_ChestCore')) parts.chestCore = o;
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
  p.root.position.set(0, 0, 0);
  p.root.rotation.set(0, 0, 0);
  p.root.scale.set(1, 1, 1);
  if (p.torso) { p.torso.position.set(0, 2.0, 0); p.torso.rotation.set(0, 0, 0); }
  if (p.head)  { p.head.rotation.set(0, 0, 0); }
  if (p.armL)  { p.armL.rotation.set(0, 0, 0); }
  if (p.armR)  { p.armR.rotation.set(0, 0, 0); }
  if (p.legL)  { p.legL.rotation.set(0, 0, 0); }
  if (p.legR)  { p.legR.rotation.set(0, 0, 0); }
}

function addContactShadow(parent, radius = 1.15) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.65, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0.0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), mat);
  m.rotation.x = -Math.PI * 0.5;
  m.position.y = 0.02;
  m.userData.ignoreSightline = true;
  parent.add(m);
  return m;
}

let AUDIO_META = null;
let SETS = null, SHADERS = [], REFS = {};
const CHARS = {};
const PROPS = {};
const windUniforms = { uWindTime: { value: 0 }, uWindStrength: { value: 0.0 } };
let fistFlameMesh = null, fistFlameMat = null;
let heroAuraMesh = null, heroAuraMat = null;
let activeFocalTarget = new THREE.Vector3(0, 3.0, 0);
let activeSightIgnore = [];

// ============================================================================
// INIT ALL ASSETS
// ============================================================================
async function init() {
  try {
    const resp = await fetch('/projects/carry-my-bags/assets/audio/vo-words.json');
    AUDIO_META = await resp.json();

    const faceNames = [
      'hero_tired', 'hero_stoic', 'hero_shock', 'hero_grit', 'hero_calm', 'hero_payback',
      'bully_mock', 'boss_sneer', 'guard_scowl', 'captain_laugh', 'captain_horrified', 'master_wise',
    ];
    const imgs = await Promise.all(faceNames.map(loadFaceImg));
    faceNames.forEach((fn, i) => faceCache.set(fn, makeSkinFaceTexture(imgs[i])));

    const built = buildAllSets(scene, texLoader, pbrLib);
    SETS = built.sets;
    SHADERS = built.animatedShaders;
    REFS = built.refs;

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
    for (const [cloneName, srcName] of [['bully2', 'hunter_bully'], ['guard2', 'noble_guard'], ['guard3', 'noble_guard']]) {
      const cl = CHARS[srcName].root.clone(true);
      scene.add(cl);
      CHARS[cloneName] = getRigParts(cl);
      cl.visible = false;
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
    propList.forEach((k, i) => {
      const p = loadedProps[i];
      scene.add(p);
      p.visible = false;
      PROPS[k] = p;
    });
    PROPS.game_capsule.traverse((o) => {
      if (o.isMesh && o.name.includes('LidGlass')) {
        o.material = o.material.clone();
        o.material.transparent = true;
        o.material.opacity = 0.22;
      }
    });
    PROPS.war_banner.traverse((o) => {
      if (o.isMesh && o.name.includes('ClothBanner')) applyClothWind(o, windUniforms);
    });
    PROPS.war_banner2 = PROPS.war_banner.clone(true); scene.add(PROPS.war_banner2); PROPS.war_banner2.visible = false;
    PROPS.overturned_car2 = PROPS.overturned_car.clone(true); scene.add(PROPS.overturned_car2); PROPS.overturned_car2.visible = false;
    PROPS.phone_cam2 = PROPS.phone_cam.clone(true); scene.add(PROPS.phone_cam2); PROPS.phone_cam2.visible = false;
    PROPS.heavy_pack2 = PROPS.heavy_pack.clone(true); scene.add(PROPS.heavy_pack2); PROPS.heavy_pack2.visible = false;

    fistFlameMat = createFlameAuraMaterial(0xfff6b8, 0xff4608);
    SHADERS.push(fistFlameMat);
    fistFlameMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.50, 1.45, 16, 8, true), fistFlameMat);
    fistFlameMesh.userData.ignoreSightline = true;
    fistFlameMesh.visible = false;
    scene.add(fistFlameMesh);

    heroAuraMat = createFlameAuraMaterial(0xffdc80, 0xff3b08);
    SHADERS.push(heroAuraMat);
    heroAuraMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.55, 4.2, 20, 10, true), heroAuraMat);
    heroAuraMesh.userData.ignoreSightline = true;
    heroAuraMesh.visible = false;
    scene.add(heroAuraMesh);

    window.SCENE_READY = true;
  } catch (e) {
    console.error(e);
    window.SCENE_ERROR = String(e.stack || e);
  }
}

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
    PROPS[k].visible = false;
    PROPS[k].position.set(0, 0, 0);
    PROPS[k].rotation.set(0, 0, 0);
    PROPS[k].scale.set(1, 1, 1);
  }
  fistFlameMesh.visible = false;
  heroAuraMesh.visible = false;
  warmPoint.intensity = 0;
  coldPoint.intensity = 0;
  accentPoint.intensity = 0;
  gradePass.uniforms.uBlurAmount.value = 0;
  gradePass.uniforms.uImpactFlash.value = 0;
  gradePass.uniforms.uWhiteFade.value = 0;
  gradePass.uniforms.uBlackFade.value = 0;
  gradePass.uniforms.uWarmth.value = 0;
  gradePass.uniforms.uAOStrength.value = 0.28;
  gradePass.uniforms.uVignette.value = 0.26;
  bloomPass.strength = 0.42;
  windUniforms.uWindStrength.value = 0;
  activeSightIgnore = [];
  camera.up.set(0, 1, 0);
}

// ============================================================================
// MAIN DETERMINISTIC 14-SCENE DIRECTOR FUNCTION: applyTimeline(t)
// Every shot framed for 54° 9:16 vertical cinema (full characters + PBR set!)
// ============================================================================
function applyTimeline(t) {
  hideEverything();
  const sc = getSceneAt(t);
  const { id, u } = sc;

  for (const m of SHADERS) {
    if (m.uniforms && m.uniforms.uTime) m.uniforms.uTime.value = t;
  }
  gradePass.uniforms.uTime.value = t;
  windUniforms.uWindTime.value = t;

  const hh = CHARS.hero_hunter;
  const hm = CHARS.hero_martial;
  const ld = CHARS.hunter_leader;
  const b1 = CHARS.hunter_bully;
  const b2 = CHARS.bully2;
  const boss = CHARS.employer_boss;
  const g1 = CHARS.noble_guard;
  const g2 = CHARS.guard2;
  const g3 = CHARS.guard3;
  const mast = CHARS.red_master;
  const cap = CHARS.enemy_captain;
  const mon = CHARS.towering_monster;
  const breath = Math.sin(t * 2.6) * 0.03;

  // --------------------------------------------------------------------------
  // SCENE 1: THE INSULT (Cracked Dungeon Entrance, Swirling Blue Gate, Mud)
  // --------------------------------------------------------------------------
  if (id === 1) {
    SETS[1].visible = true;
    scene.background.setHex(0x101c2e);
    scene.fog.color.setHex(0x101c2e);
    scene.fog.density = 0.022;
    hemiLight.color.setHex(0x8cbce8); hemiLight.groundColor.setHex(0x202836); hemiLight.intensity = 0.95;
    keyLight.color.setHex(0xc4e0ff); keyLight.intensity = 2.05; keyLight.position.set(5, 14, 10);
    rimLight.color.setHex(0x46d2ff); rimLight.intensity = 1.65; rimLight.position.set(0, 7, -9);
    coldPoint.color.setHex(0x42ceff); coldPoint.intensity = 7.0; coldPoint.position.set(0, 4.8, -3.5);
    gradePass.uniforms.uWarmth.value = -0.45;
    updateParticles(REFS.sc1Mist, t, 'drift');

    hh.root.visible = true;
    setCharFace(hh, u > 0.36 ? 'hero_stoic' : 'hero_tired');
    hh.root.position.set(0, 0, 1.8);
    ld.root.visible = true; setCharFace(ld, 'bully_mock');
    ld.root.position.set(2.9, 0, -0.5); ld.root.rotation.y = -0.55;
    b1.root.visible = true; setCharFace(b1, 'bully_mock');
    b1.root.position.set(-2.9, 0, -0.8); b1.root.rotation.y = 0.55;

    const bag = PROPS.heavy_pack;
    bag.visible = true;
    bag.scale.setScalar(0.82);
    if (u < 0.36) {
      // Shot 1A: Low-angle establishing shot across mud puddle -> Leader flings heavy pack!
      const p = smooth(u / 0.36);
      ld.armR.rotation.x = lerp(-2.1, -0.35, p);
      b1.head.rotation.x = Math.sin(t * 11) * 0.08;
      bag.position.set(lerp(2.2, 0.0, p), lerp(3.4, 2.35, p) + Math.sin(p * Math.PI) * 1.1, lerp(0.1, 2.5, p));
      bag.rotation.set(p * 1.5, -0.4, 0.2);
      hh.armL.rotation.x = lerp(-0.3, -1.1, p);
      hh.armR.rotation.x = lerp(-0.3, -1.1, p);
      // Balanced low-angle showing mud puddle, mossy archway, swirling blue gate, and hunters!
      camera.position.set(lerp(-1.4, -0.6, p), lerp(1.75, 2.45, p), lerp(12.2, 11.2, p));
      activeFocalTarget.set(0, 3.3, -0.5);
    } else {
      // Shot 1B: Hero catches heavy pack against belly/chest, slow push-in on his tired sharp eyes!
      const p = smooth((u - 0.36) / 0.64);
      const recoil = Math.exp(-Math.max(0, u - 0.36) * 9.0) * 0.20;
      hh.torso.rotation.x = 0.10 + recoil + breath;
      hh.armL.rotation.x = -1.15; hh.armL.rotation.z = -0.22;
      hh.armR.rotation.x = -1.15; hh.armR.rotation.z = 0.22;
      hh.head.rotation.x = lerp(0.12, 0.0, p);
      bag.position.set(0, 2.10 - recoil * 0.3, 2.65);
      bag.rotation.set(0.12, 0.08, 0);
      ld.head.rotation.x = -0.08 + Math.sin(t * 14) * 0.08;
      b1.head.rotation.x = -0.08 + Math.cos(t * 13) * 0.08;
      camera.position.set(0, lerp(3.75, 4.05, p), lerp(9.4, 7.2, p));
      activeFocalTarget.set(0, 3.65, 1.6);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 2: LEFT OUT (Wet Cave, Warm Campfire Team vs. Cold Shadow Hero)
  // --------------------------------------------------------------------------
  else if (id === 2) {
    SETS[2].visible = true;
    scene.background.setHex(0x0c1522);
    scene.fog.color.setHex(0x0d1624);
    scene.fog.density = 0.022;
    hemiLight.color.setHex(0x6e98cc); hemiLight.groundColor.setHex(0x1c202c); hemiLight.intensity = 0.78;
    keyLight.color.setHex(0x98c4f4); keyLight.intensity = 1.25; keyLight.position.set(7, 11, 8);
    rimLight.color.setHex(0x46b8ff); rimLight.intensity = 1.45; rimLight.position.set(7, 6, -5);
    warmPoint.color.setHex(0xff781e);
    warmPoint.intensity = 16.5 + Math.sin(t * 17) * 1.8;
    warmPoint.position.set(-3.2, 2.6, 1.0);
    coldPoint.color.setHex(0x42b4ff);
    coldPoint.intensity = 9.5;
    coldPoint.position.set(4.5, 3.8, 2.6);
    updateParticles(REFS.sc2Sparks, t, 'sparks');
    updateParticles(REFS.sc2Drips, t, 'rain');

    ld.root.visible = true; setCharFace(ld, 'bully_mock');
    ld.root.position.set(-4.6, 0, -0.9); ld.root.rotation.y = 0.72;
    ld.armR.rotation.x = -0.9 + Math.sin(t * 4) * 0.25;
    b1.root.visible = true; setCharFace(b1, 'bully_mock');
    b1.root.position.set(-1.9, 0, -1.4); b1.root.rotation.y = -0.65;
    b1.armL.rotation.x = -0.8 + Math.cos(t * 4.5) * 0.22;

    hh.root.visible = true; setCharFace(hh, 'hero_tired');
    hh.root.position.set(3.2, -0.55, 0.85); hh.root.rotation.y = -0.35;
    hh.legL.rotation.x = -1.35; hh.legR.rotation.x = -1.35;
    hh.torso.rotation.x = 0.20;
    hh.head.rotation.x = 0.18;
    hh.armL.rotation.x = -0.95; hh.armL.rotation.z = -0.22;
    hh.armR.rotation.x = -0.95 + Math.sin(t * 7.5) * 0.25;
    hh.armR.rotation.z = 0.22;

    const sw = PROPS.stained_blade;
    sw.visible = true;
    sw.position.set(2.55, 1.78, 1.60);
    sw.rotation.set(0.18, 0.4, -1.42);

    // Wide split frame showing warm team left + cold hero right -> slow slide onto hero!
    const p = smooth(u);
    camera.position.set(lerp(-0.4, 3.25, p), lerp(4.2, 3.15, p), lerp(15.2, 9.2, p));
    activeFocalTarget.set(lerp(-0.3, 3.0, p), lerp(2.4, 2.45, p), lerp(0.0, 0.9, p));
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 3: THROWN OUT (Harsh White Office, Coins Scattering, High Angle Down)
  // --------------------------------------------------------------------------
  else if (id === 3) {
    SETS[3].visible = true;
    scene.background.setHex(0xdce2ea);
    scene.fog.color.setHex(0xdce2ea);
    scene.fog.density = 0.012;
    hemiLight.color.setHex(0xf8faff); hemiLight.groundColor.setHex(0xa8b0bc); hemiLight.intensity = 1.15;
    keyLight.color.setHex(0xffffff); keyLight.intensity = 2.0; keyLight.position.set(2, 16, 8);
    rimLight.color.setHex(0xd0e4ff); rimLight.intensity = 0.7;
    gradePass.uniforms.uWarmth.value = -0.14;
    gradePass.uniforms.uAOStrength.value = 0.34;

    boss.root.visible = true; setCharFace(boss, 'boss_sneer');
    boss.root.position.set(0, 0, -2.0);
    boss.armR.rotation.x = u < 0.22 ? lerp(-0.2, -1.4, smooth(u / 0.22)) : -0.65;

    b1.root.visible = true; setCharFace(b1, 'bully_mock');
    b1.root.position.set(-3.1, 0, -0.4); b1.root.rotation.y = 0.65;
    b1.armR.rotation.x = -1.35;
    b2.root.visible = true; setCharFace(b2, 'bully_mock');
    b2.root.position.set(3.1, 0, -0.4); b2.root.rotation.y = -0.65;
    b2.armL.rotation.x = -1.35;

    PROPS.phone_cam.visible = true;
    PROPS.phone_cam.position.set(-2.3, 3.15, 0.25); PROPS.phone_cam.rotation.set(0.35, 0.72, 0);
    PROPS.phone_cam2.visible = true;
    PROPS.phone_cam2.position.set(2.3, 3.15, 0.25); PROPS.phone_cam2.rotation.set(0.35, -0.72, 0);
    const flash1 = Math.exp(-Math.pow((u - 0.52) * 28, 2));
    const flash2 = Math.exp(-Math.pow((u - 0.72) * 28, 2));
    const fl = Math.max(flash1, flash2);
    accentPoint.color.setHex(0xffffff);
    accentPoint.intensity = fl * 12.0;
    accentPoint.position.set(flash1 > flash2 ? -2.0 : 2.0, 3.3, 0.5);
    bloomPass.strength = 0.40 + fl * 0.45;

    hh.root.visible = true; setCharFace(hh, 'hero_stoic');
    const kneel = smooth((u - 0.14) / 0.22);
    hh.root.position.set(0, lerp(0, -0.88, kneel), 1.45);
    hh.legL.rotation.x = lerp(0, -1.45, kneel);
    hh.legR.rotation.x = lerp(0, -1.35, kneel);
    hh.torso.rotation.x = lerp(0.05, 0.42, kneel);
    hh.head.rotation.x = lerp(0.0, 0.24, kneel);
    hh.armR.rotation.x = lerp(-0.2, -1.25, kneel) + Math.sin(t * 4.5) * 0.12 * kneel;
    hh.armL.rotation.x = lerp(-0.1, -0.9, kneel);

    const coinP = clamp01((u - 0.08) / 0.34);
    REFS.sc3Envelope.position.set(lerp(0.1, 0.7, coinP), lerp(2.8, 0.04, easeOut(coinP)), lerp(-0.8, 0.6, coinP));
    for (const c of REFS.sc3Coins) {
      const cp = clamp01((coinP - c.userData.delay) / 0.75);
      c.position.set(
        lerp(0, c.userData.sx, easeOut(cp)),
        0.04 + Math.max(0, Math.sin(cp * Math.PI)) * 1.45,
        lerp(-0.6, c.userData.sz, easeOut(cp)),
      );
      c.rotation.x = cp < 0.96 ? t * c.userData.spin : 0;
      c.rotation.z = cp < 0.96 ? t * c.userData.spin * 0.6 : 0;
    }

    // Elevated high-angle looking down cleanly onto Boss + Onlookers + Coins + Kneeling Hero!
    const p = smooth(u);
    camera.position.set(lerp(0.8, 0.0, p), lerp(7.8, 6.8, p), lerp(11.6, 9.6, p));
    activeFocalTarget.set(0, lerp(2.6, 2.05, kneel), 0.2);
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 4: THE CAPSULE (Rainy Alley -> Tiny Apartment, Wiping Dust)
  // --------------------------------------------------------------------------
  else if (id === 4) {
    SETS[4].visible = true;
    const inApt = u >= 0.48;
    REFS.sc4Alley.visible = !inApt;
    REFS.sc4Apt.visible = inApt;
    const capProp = PROPS.game_capsule;
    capProp.visible = true;
    const lid = capProp.getObjectByName('Capsule_LidPivot');
    if (lid) lid.rotation.z = 0;

    hh.root.visible = true; setCharFace(hh, 'hero_tired');
    if (!inApt) {
      // Shot 4A: Rainy alley — readable moonlit wet brick + blue capsule spill + slanted rain!
      const p = smooth(u / 0.48);
      scene.background.setHex(0x101c2e);
      scene.fog.color.setHex(0x101c2e); scene.fog.density = 0.025;
      hemiLight.color.setHex(0x7ca8dc); hemiLight.groundColor.setHex(0x1c2434); hemiLight.intensity = 0.95;
      keyLight.color.setHex(0xa2ccff); keyLight.intensity = 1.95; keyLight.position.set(3, 14, 7);
      coldPoint.color.setHex(0x3ed0ff); coldPoint.intensity = 10.5 + Math.sin(t * 9) * 1.2;
      coldPoint.position.set(0.5, 2.2, -1.6);
      gradePass.uniforms.uWarmth.value = -0.45;
      updateParticles(REFS.sc4Rain, t, 'rain');
      updateParticles(REFS.sc4Sparks, t, 'sparks');

      capProp.position.set(0.85, 0, -2.0); capProp.rotation.y = 0.42;
      hh.root.position.set(-1.65, 0, 1.45); hh.root.rotation.y = Math.PI - 0.52;
      hh.torso.rotation.x = 0.08 + breath;
      camera.position.set(lerp(2.4, 1.75, p), lerp(4.0, 3.65, p), lerp(7.4, 6.1, p));
      activeFocalTarget.set(-0.15, 1.9, -0.95);
    } else {
      // Shot 4B: Tiny apartment — warm bare bulb + bills/noodles + hero wiping dust off glowing capsule!
      const p = smooth((u - 0.48) / 0.52);
      const flick = Math.sin(t * 29) > 0.76 ? 0.65 : 1.0;
      scene.background.setHex(0x181c26);
      scene.fog.color.setHex(0x181c26); scene.fog.density = 0.020;
      hemiLight.color.setHex(0x889ab4); hemiLight.groundColor.setHex(0x242834); hemiLight.intensity = 0.85;
      keyLight.color.setHex(0xffe2a8); keyLight.intensity = 1.85 * flick; keyLight.position.set(0, 7.5, 3);
      REFS.aptBulbMat.emissiveIntensity = 1.8 * flick;
      REFS.aptWindowMat.emissive.setHex(0x1c4070);
      coldPoint.color.setHex(0x42ceff); coldPoint.intensity = 8.5; coldPoint.position.set(0.6, 2.0, 0.4);
      gradePass.uniforms.uWarmth.value = -0.15;

      capProp.position.set(0.6, 0, 0.3); capProp.rotation.y = Math.PI * 0.5;
      hh.root.position.set(0.1, 0, -1.85); hh.root.rotation.y = 0.08;
      hh.torso.rotation.x = 0.24;
      hh.head.rotation.x = 0.20;
      hh.armR.rotation.x = -1.05; hh.armR.rotation.z = Math.sin(t * 4.2) * 0.28;
      if (lid) lid.rotation.z = lerp(0, 1.05, smooth((p - 0.62) / 0.35));

      camera.position.set(lerp(3.6, 2.6, p), lerp(4.5, 3.85, p), lerp(7.8, 6.2, p));
      activeFocalTarget.set(0.0, 2.35, -0.6);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 5: THE PULL (Top-Down Inside Capsule -> Lid Slams -> Ink Mountains -> BLACK)
  // --------------------------------------------------------------------------
  else if (id === 5) {
    SETS[5].visible = true;
    scene.background.setHex(0x061020);
    scene.fog.color.setHex(0x061020); scene.fog.density = 0.012;
    hemiLight.color.setHex(0x88d0ff); hemiLight.groundColor.setHex(0x0e1c34); hemiLight.intensity = 0.95;
    keyLight.color.setHex(0xb4ebff); keyLight.intensity = 2.0; keyLight.position.set(2, 14, 3);
    coldPoint.color.setHex(0x48d8ff); coldPoint.intensity = 7.5 + u * 5.0; coldPoint.position.set(0, 4.5, -1.0);
    bloomPass.strength = 0.45 + u * 0.35;
    updateParticles(REFS.sc5Shards, t, 'sparks');

    const [dStart] = AUDIO_META.drops.pull;
    const inSilence = t >= dStart - 0.04;

    const capProp = PROPS.game_capsule;
    capProp.visible = u < 0.72;
    capProp.position.set(0, 0, 0);
    const lid = capProp.getObjectByName('Capsule_LidPivot');
    // Keep canopy cleanly open/clear overhead during the spinning ink-swirl camera dive so Hero's face & ink tunnel shine!
    if (lid) {
      lid.visible = u < 0.34;
      lid.rotation.z = lerp(1.15, 0.15, smooth(u / 0.28));
    }

    hh.root.visible = u < 0.80;
    setCharFace(hh, u > 0.20 ? 'hero_shock' : 'hero_tired');
    hh.root.scale.setScalar(0.80);
    hh.root.position.set(0, 0.92, 2.02);
    hh.root.rotation.set(-Math.PI * 0.5, 0, 0);
    hh.armL.rotation.z = -0.14; hh.armR.rotation.z = 0.14;

    REFS.sc5InkMat.uniforms.uProgress.value = smooth((u - 0.38) / 0.46);

    const spin = smooth((u - 0.22) / 0.72) * Math.PI * 1.15;
    const camY = lerp(9.8, 6.2, smooth(u / 0.84));
    activeFocalTarget.set(0, 1.35, -0.8);
    camera.position.set(0, camY, -0.8);
    camera.rotation.set(-Math.PI * 0.5, 0, spin);

    if (inSilence) {
      gradePass.uniforms.uBlackFade.value = 1.0;
    } else if (u > 0.78) {
      gradePass.uniforms.uWhiteFade.value = smooth((u - 0.78) / 0.14);
    }
    activeSightIgnore = ['LidGlass', 'LidFrame', 'LidRimGlow'];
  }

  // --------------------------------------------------------------------------
  // SCENE 6: WAKING (Warm Morning Gold Bedroom, Silk Curtains, Bronze Mirror)
  // --------------------------------------------------------------------------
  else if (id === 6) {
    SETS[6].visible = true;
    scene.background.setHex(0x362416);
    scene.fog.color.setHex(0x462e1c); scene.fog.density = 0.016;
    hemiLight.color.setHex(0xffe8b8); hemiLight.groundColor.setHex(0x523420); hemiLight.intensity = 1.0;
    keyLight.color.setHex(0xffd88a); keyLight.intensity = 2.35; keyLight.position.set(9, 11, 5);
    warmPoint.color.setHex(0xffc468); warmPoint.intensity = 7.5; warmPoint.position.set(3.5, 4.5, 0.5);
    gradePass.uniforms.uWarmth.value = 0.48;
    updateParticles(REFS.sc6Dust, t, 'drift');
    gradePass.uniforms.uBlurAmount.value = Math.max(0, 1.0 - smooth(u / 0.22));

    hm.root.visible = true;
    setCharFace(hm, u < 0.45 ? 'hero_shock' : 'hero_tired');
    PROPS.bronze_mirror.visible = true;
    PROPS.bronze_mirror.position.set(2.5, 0, 1.1);
    PROPS.bronze_mirror.rotation.y = -0.68;

    if (u < 0.56) {
      // Shot 6A: Waking on carved mahogany silk bed with golden god rays -> pulling back!
      const p = smooth(u / 0.56);
      hm.root.position.set(-0.4, 0.05, -0.8);
      hm.legL.rotation.x = -1.48; hm.legR.rotation.x = -1.48;
      hm.torso.rotation.x = lerp(-0.45, 0.06, smooth(p * 1.4));
      hm.armL.rotation.x = lerp(-0.2, -1.25, smooth((p - 0.25) / 0.6));
      hm.armR.rotation.x = lerp(-0.2, -1.25, smooth((p - 0.25) / 0.6));
      hm.armL.rotation.z = -0.35; hm.armR.rotation.z = 0.35;
      camera.position.set(lerp(-0.2, 1.6, p), lerp(3.9, 4.3, p), lerp(5.4, 9.6, p));
      activeFocalTarget.set(-0.3, lerp(3.4, 3.0, p), -0.9);
    } else {
      // Shot 6B: Standing beside ornate bronze mirror seeing his noble reflection!
      const p = smooth((u - 0.56) / 0.44);
      hm.root.position.set(0.15, 0, 0.45);
      hm.root.rotation.y = 0.85;
      hm.armR.rotation.x = -1.05;
      hm.head.rotation.y = 0.14;
      camera.position.set(lerp(-2.6, -1.8, p), 3.9, lerp(8.4, 7.2, p));
      activeFocalTarget.set(1.2, 2.9, 0.75);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 7: SHAME OF THE FAMILY (Overcast Stone Courtyard, Red Pillars, Guard Shove)
  // --------------------------------------------------------------------------
  else if (id === 7) {
    SETS[7].visible = true;
    scene.background.setHex(0x88929e);
    scene.fog.color.setHex(0x909aa6); scene.fog.density = 0.018;
    hemiLight.color.setHex(0xd4dee8); hemiLight.groundColor.setHex(0x5e626c); hemiLight.intensity = 1.15;
    keyLight.color.setHex(0xe2e8f2); keyLight.intensity = 1.45; keyLight.position.set(-4, 15, 8);
    gradePass.uniforms.uWarmth.value = -0.18;
    updateParticles(REFS.sc7Leaves, t, 'leaves');

    hm.root.visible = true; setCharFace(hm, 'hero_stoic');
    g1.root.visible = true; setCharFace(g1, 'guard_scowl');
    g2.root.visible = true; setCharFace(g2, 'guard_scowl');
    g3.root.visible = true; setCharFace(g3, 'boss_sneer');

    const walkX = lerp(-4.8, 3.8, u);
    const step = Math.sin(t * 7.5);
    hm.root.position.set(walkX, 0, 0.2); hm.root.rotation.y = Math.PI * 0.5;
    hm.legL.rotation.x = step * 0.42; hm.legR.rotation.x = -step * 0.42;
    hm.armL.rotation.x = -step * 0.30; hm.armR.rotation.x = step * 0.30;

    const shove = Math.exp(-Math.pow((u - 0.64) * 9.0, 2));
    hm.torso.rotation.z = shove * 0.30;
    hm.root.position.z = 0.2 + smooth((u - 0.60) / 0.14) * 0.9;

    g1.root.position.set(lerp(5.2, -2.5, u), 0, -0.45); g1.root.rotation.y = -Math.PI * 0.5;
    g1.legL.rotation.x = -step * 0.42; g1.legR.rotation.x = step * 0.42;
    g2.root.position.set(-2.6, 0, -3.4); g2.root.rotation.y = 0.22;
    g3.root.position.set(2.4, 0, -3.6); g3.root.rotation.y = -0.25;

    if (u < 0.40) {
      const p = smooth(u / 0.40);
      camera.position.set(lerp(-3.8, -1.8, p), 8.6, 13.5);
      activeFocalTarget.set(walkX * 0.45, 2.8, -1.5);
    } else {
      camera.position.set(walkX + 0.8, 3.6, 9.6);
      activeFocalTarget.set(walkX, 3.0, 0.0);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 8: NO WAY OUT (Night Garden, Moonlit Pond, Glitching Red System Window)
  // --------------------------------------------------------------------------
  else if (id === 8) {
    SETS[8].visible = true;
    scene.background.setHex(0x0a1222);
    scene.fog.color.setHex(0x0c1628); scene.fog.density = 0.018;
    hemiLight.color.setHex(0x78a2dc); hemiLight.groundColor.setHex(0x141c2a); hemiLight.intensity = 0.82;
    keyLight.color.setHex(0xb8d4ff); keyLight.intensity = 1.55; keyLight.position.set(6, 14, 6);
    rimLight.color.setHex(0x98c4ff); rimLight.intensity = 1.3; rimLight.position.set(4, 10, -12);

    const tap1 = Math.exp(-Math.pow((u - 0.34) * 20, 2));
    const tap2 = Math.exp(-Math.pow((u - 0.50) * 20, 2));
    const tap3 = Math.exp(-Math.pow((u - 0.66) * 18, 2));
    const redPulse = Math.max(tap1, tap2, tap3);
    REFS.sc8WindowMat.uniforms.uGlitch.value = 0.35 + redPulse * 1.15;
    REFS.sc8WindowMat.uniforms.uFlash.value = redPulse;
    REFS.sc8PondMat.uniforms.uRedGlow.value = 0.30 + redPulse * 0.85;
    warmPoint.color.setHex(0xff242c);
    warmPoint.intensity = 4.5 + redPulse * 8.5;
    warmPoint.position.set(1.2, 3.5, 2.2);
    bloomPass.strength = 0.48 + redPulse * 0.28;

    hm.root.visible = true;
    setCharFace(hm, u > 0.72 ? 'hero_stoic' : 'hero_shock');
    const dropKnees = smooth((u - 0.72) / 0.22);
    hm.root.position.set(-0.65, lerp(0, -0.88, dropKnees), 0.35);
    hm.legL.rotation.x = lerp(0, -1.45, dropKnees);
    hm.legR.rotation.x = lerp(0, -1.40, dropKnees);
    hm.torso.rotation.x = lerp(0.02, 0.34, dropKnees);
    hm.head.rotation.x = lerp(-0.04, 0.28, dropKnees);
    const reach = (1 - dropKnees) * (0.65 + redPulse * 0.55);
    hm.armR.rotation.x = -1.35 * reach;

    // Position glitching red window cleanly to Hero's right so BOTH his face AND the error panel shine!
    REFS.sc8Window.visible = u > 0.06;
    REFS.sc8Window.scale.setScalar(0.82);
    REFS.sc8Window.position.set(1.35, 3.55 + Math.sin(t * 2.4) * 0.08, 1.55);
    REFS.sc8Window.rotation.y = -0.32;

    const ang = lerp(-0.35, 0.35, smooth(u));
    const rad = lerp(9.4, 8.2, smooth(u));
    camera.position.set(Math.sin(ang) * rad, lerp(3.6, 3.0, dropKnees), 0.35 + Math.cos(ang) * rad);
    activeFocalTarget.set(0.25, lerp(3.3, 2.4, dropKnees), 0.2);
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 9: TRAINING (Cliff Above Clouds -> Fiery Cave, Red Master, Boulder Splits!)
  // --------------------------------------------------------------------------
  else if (id === 9) {
    SETS[9].visible = true;
    const inCave = u >= 0.46;
    REFS.sc9FireCave.visible = inCave;
    updateParticles(REFS.sc9Embers, t, 'embers');

    hm.root.visible = true; setCharFace(hm, 'hero_grit');
    mast.root.visible = true; setCharFace(mast, 'master_wise');
    mast.root.position.set(3.8, 0, -2.2); mast.root.rotation.y = -0.75;
    mast.armL.rotation.x = -0.35; mast.armR.rotation.x = -0.35;

    const boulder = PROPS.split_boulder;
    boulder.visible = true;
    boulder.position.set(0, 0, -1.8);
    const bL = boulder.getObjectByName('Boulder_Left');
    const bR = boulder.getObjectByName('Boulder_Right');

    if (!inCave) {
      const p = smooth(u / 0.46);
      scene.background.setHex(0x623a2c);
      scene.fog.color.setHex(0x6e4232); scene.fog.density = 0.016;
      hemiLight.color.setHex(0xffc690); hemiLight.groundColor.setHex(0x3a261e); hemiLight.intensity = 0.98;
      keyLight.color.setHex(0xffb468); keyLight.intensity = 2.25; keyLight.position.set(6, 11, 6);
      gradePass.uniforms.uWarmth.value = 0.42;
      if (bL) { bL.position.set(-0.72, 1.4, 0); bL.rotation.set(0, 0, 0); }
      if (bR) { bR.position.set(0.72, 1.4, 0); bR.rotation.set(0, 0, 0); }

      const rise = smooth(p / 0.35);
      const punch = Math.max(0, Math.sin(t * 7.0));
      hm.root.position.set(0, lerp(-0.85, 0, rise), 1.15);
      hm.root.rotation.y = Math.PI;
      hm.legL.rotation.x = lerp(-1.3, -0.25, rise);
      hm.armR.rotation.x = -1.45 - punch * 0.35;
      hm.torso.rotation.y = punch * 0.25;
      camera.position.set(lerp(-5.8, -4.6, p), lerp(3.4, 3.9, p), lerp(8.6, 7.6, p));
      activeFocalTarget.set(0.4, 2.7, -0.8);
    } else {
      const p = smooth((u - 0.46) / 0.54);
      scene.background.setHex(0x280e08);
      scene.fog.color.setHex(0x36140a); scene.fog.density = 0.020;
      hemiLight.color.setHex(0xff9a62); hemiLight.groundColor.setHex(0x32120a); hemiLight.intensity = 0.90;
      keyLight.color.setHex(0xff8e46); keyLight.intensity = 2.25; keyLight.position.set(2, 11, 8);
      warmPoint.color.setHex(0xff5e14); warmPoint.intensity = 10.5; warmPoint.position.set(0, 3.0, 0.5);
      gradePass.uniforms.uWarmth.value = 0.55;

      hm.root.position.set(0, 0, 1.15); hm.root.rotation.y = Math.PI;
      const splitT = clamp01((p - 0.55) / 0.35);
      const strikeEase = smooth((p - 0.42) / 0.14);
      hm.armR.rotation.x = lerp(-0.5, -1.65, strikeEase);
      hm.torso.rotation.y = lerp(-0.42, 0.32, strikeEase);

      fistFlameMesh.visible = true;
      fistFlameMesh.position.set(-0.7, 3.0, -0.25);
      fistFlameMesh.rotation.x = -Math.PI * 0.5;
      fistFlameMesh.scale.setScalar(0.85);
      heroAuraMesh.visible = true;
      heroAuraMesh.position.set(0, 2.2, 1.15);
      heroAuraMat.uniforms.uPower.value = 0.42 + splitT * 0.22; // crisp aura, never obscures Hero!

      if (bL) { bL.position.set(-0.72 - splitT * 1.55, 1.4 - splitT * 0.25, 0); bL.rotation.z = splitT * 0.50; }
      if (bR) { bR.position.set(0.72 + splitT * 1.55, 1.4 - splitT * 0.25, 0); bR.rotation.z = -splitT * 0.50; }
      for (const rs of REFS.sc9RockShards) {
        rs.visible = splitT > 0.01;
        if (rs.visible) {
          rs.position.set(rs.userData.vx * splitT, Math.max(0.2, 1.8 + rs.userData.vy * splitT - 9.0 * splitT * splitT), -1.4 + rs.userData.vz * splitT);
          rs.rotation.x = splitT * 8.0;
        }
      }
      const orbitA = lerp(-0.62, 0.48, p);
      camera.position.set(Math.sin(orbitA) * 11.4, lerp(4.0, 4.6, p), Math.cos(orbitA) * 11.4 + 0.5);
      activeFocalTarget.set(0.4, 2.6, -0.8);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 10: WAR (Broken Estate Gates, Torn Banners, Hero Walks Forward Alone)
  // --------------------------------------------------------------------------
  else if (id === 10) {
    SETS[10].visible = true;
    scene.background.setHex(0x3a1814);
    scene.fog.color.setHex(0x4a2018); scene.fog.density = 0.018;
    hemiLight.color.setHex(0xe8866c); hemiLight.groundColor.setHex(0x321614); hemiLight.intensity = 0.92;
    keyLight.color.setHex(0xff9658); keyLight.intensity = 2.2; keyLight.position.set(-6, 13, 8);
    warmPoint.color.setHex(0xff5a18); warmPoint.intensity = 10.5; warmPoint.position.set(4.5, 3.6, -4.5);
    gradePass.uniforms.uWarmth.value = 0.50;
    windUniforms.uWindStrength.value = 1.25;
    updateParticles(REFS.sc10Ash, t, 'ash');

    PROPS.war_banner.visible = true; PROPS.war_banner.position.set(-4.8, 0, -6.5);
    PROPS.war_banner2.visible = true; PROPS.war_banner2.position.set(4.8, 0, -6.5);
    for (const a of REFS.sc10Arrows) {
      const f = (t * 0.9 + Math.abs(a.userData.x0) * 0.17) % 1;
      a.position.set(a.userData.x0, a.userData.y0 + Math.sin(f * Math.PI) * 2.2 - f * 2.8, lerp(a.userData.z0, 8.0, f));
    }

    cap.root.visible = true; setCharFace(cap, 'captain_laugh');
    cap.root.position.set(0, 0, lerp(-14.5, -8.0, u));
    cap.armR.rotation.x = -1.6;
    g1.root.visible = true; setCharFace(g1, 'captain_horrified');
    g1.root.position.set(-3.4, 0, lerp(-2.5, 7.5, u));
    g2.root.visible = true; setCharFace(g2, 'captain_horrified');
    g2.root.position.set(3.4, 0, lerp(-3.5, 6.5, u));

    hm.root.visible = true; setCharFace(hm, 'hero_calm');
    const step = Math.sin(t * 6.0);
    const hz = lerp(5.0, -0.5, u);
    hm.root.position.set(0, 0, hz); hm.root.rotation.y = Math.PI;
    hm.legL.rotation.x = step * 0.36; hm.legR.rotation.x = -step * 0.36;

    if (u < 0.45) {
      const p = smooth(u / 0.45);
      camera.position.set(lerp(4.2, 2.2, p), 6.2, lerp(14.5, 12.2, p));
      activeFocalTarget.set(0, 3.0, -4.5);
    } else {
      // Heroic low-angle tracking behind Hero's wind-swept dark blue robe facing broken gates!
      camera.position.set(2.2, 3.2, hz + 8.6);
      activeFocalTarget.set(0, 3.0, hz - 5.0);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 11: THE BLADE BREAKS (Side Hero Duel -> Bare-Hand Catch -> 2-Frame Flash -> SHATTER!)
  // --------------------------------------------------------------------------
  else if (id === 11) {
    SETS[11].visible = true;
    scene.background.setHex(0x160c10);
    scene.fog.color.setHex(0x201014); scene.fog.density = 0.020;
    hemiLight.color.setHex(0x885c5c); hemiLight.groundColor.setHex(0x1e1214); hemiLight.intensity = 0.80;
    keyLight.color.setHex(0xffa458); keyLight.intensity = 2.3; keyLight.position.set(8, 12, 7);
    warmPoint.color.setHex(0xff5c18); warmPoint.intensity = 7.5; warmPoint.position.set(-4.5, 3.5, -3.5);
    windUniforms.uWindStrength.value = 1.4;
    updateParticles(REFS.sc10Ash, t, 'embers');

    const [dStart, dEnd] = AUDIO_META.drops.blade;
    const preCatch = t < dStart;
    const holdingSilence = t >= dStart && t < dEnd;
    const afterShatter = t >= dEnd;
    const shT = afterShatter ? clamp01((t - dEnd) / 1.45) : 0;

    if (afterShatter && (t - dEnd) < 0.075) {
      gradePass.uniforms.uImpactFlash.value = 1.0;
    }

    hm.root.visible = true; setCharFace(hm, 'hero_calm');
    hm.root.position.set(0, 0, 1.8); hm.root.rotation.y = Math.PI;
    cap.root.visible = true; setCharFace(cap, afterShatter ? 'captain_horrified' : 'captain_laugh');
    cap.root.position.set(0, 0, -2.4);
    g1.root.visible = afterShatter; setCharFace(g1, 'captain_horrified');
    g1.root.position.set(-4.4, 0, -0.4); g1.root.rotation.y = 1.3;

    const sb = PROPS.shatter_blade;
    sb.visible = true;
    sb.traverse((o) => {
      if (o.name.startsWith('Shard_')) {
        const idx = parseInt(o.name.split('_')[1], 10);
        const row = Math.floor(idx / 2);
        const col = idx < 16 ? (idx % 2 === 0 ? -0.09 : 0.09) : (idx === 16 ? -0.05 : 0.05);
        const y0 = idx < 16 ? 0.32 + row * 0.32 : (idx === 16 ? 2.98 : 3.04);
        if (!afterShatter) {
          o.position.set(col, y0, 0);
          o.rotation.set(0, 0, 0);
        } else {
          const a = idx * 2.39996;
          const spd = 4.6 + (idx % 5) * 1.4;
          o.position.set(
            col + Math.cos(a) * spd * shT,
            Math.max(-2.6, y0 + (2.6 + (idx % 4) * 1.2) * shT - 9.5 * shT * shT),
            Math.sin(a) * spd * shT,
          );
          o.rotation.set(shT * (8 + idx), shT * (6 + idx * 0.5), shT * 10);
        }
      }
    });

    if (preCatch) {
      const p = smooth((t - sc.start) / Math.max(0.1, dStart - sc.start));
      cap.armR.rotation.x = lerp(-2.6, -1.25, p); cap.armR.rotation.z = lerp(0.15, 0.40, p);
      sb.position.set(0.65, 3.25, -1.35);
      sb.rotation.set(lerp(-0.35, 1.38, p), -0.15, 0.12);
      hm.armL.rotation.x = lerp(-0.3, -1.55, p); hm.armL.rotation.z = 0.22;
      camera.position.set(6.8, 3.8, 2.2);
      activeFocalTarget.set(0.0, 3.1, -0.3);
    } else if (holdingSilence) {
      cap.armR.rotation.x = -1.25; cap.armR.rotation.z = 0.40;
      hm.armL.rotation.x = -1.60; hm.armL.rotation.z = 0.26;
      sb.position.set(0.55, 3.15, -0.45);
      sb.rotation.set(1.42, -0.15, 0.08);
      camera.position.set(6.4, 3.7, 1.8);
      activeFocalTarget.set(0.2, 3.1, -0.2);
    } else {
      cap.armR.rotation.x = -1.0; cap.armR.rotation.z = 0.35;
      cap.torso.rotation.x = -0.18 * Math.exp(-shT * 3);
      hm.armL.rotation.x = -1.65; hm.armL.rotation.z = 0.26;
      sb.position.set(0.55, 3.15, -0.45);
      sb.rotation.set(1.42, -0.15, 0.08);
      REFS.sc11Shock.material.opacity = Math.max(0, 0.45 - shT * 0.72);
      REFS.sc11Shock.scale.setScalar(0.6 + shT * 6.0);
      const shake = Math.exp(-shT * 8.0) * 0.22;
      if (shT < 0.55) {
        camera.position.set(7.4 + Math.sin(t * 60) * shake, 3.9 + Math.cos(t * 55) * shake, 2.6);
        activeFocalTarget.set(0.0, 3.0, -0.4);
      } else {
        camera.position.set(1.6, 4.0, 4.4);
        activeFocalTarget.set(0, 3.6, -2.4);
      }
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 12: RETURN (Blue Dawn Apartment -> Lid Opens -> Flame In Palm -> Window Pan)
  // --------------------------------------------------------------------------
  else if (id === 12) {
    SETS[4].visible = true;
    REFS.sc4Alley.visible = false;
    REFS.sc4Apt.visible = true;
    scene.background.setHex(0x102038);
    scene.fog.color.setHex(0x12243e); scene.fog.density = 0.020;
    hemiLight.color.setHex(0x84b4ea); hemiLight.groundColor.setHex(0x1c2434); hemiLight.intensity = 0.85;
    keyLight.color.setHex(0xa2cef8); keyLight.intensity = 1.65; keyLight.position.set(4, 9, 4);
    REFS.aptBulbMat.emissiveIntensity = 0.35;
    const siren = Math.sin(t * 12) > 0;
    REFS.aptWindowMat.emissive.setHex(siren ? 0x2a6cd0 : 0xa0282a);
    REFS.aptWindowMat.emissiveIntensity = 1.5;
    gradePass.uniforms.uWarmth.value = -0.25;

    const capProp = PROPS.game_capsule;
    capProp.visible = true;
    capProp.position.set(-1.6, 0, 0.4); capProp.rotation.y = Math.PI * 0.5;
    const lid = capProp.getObjectByName('Capsule_LidPivot');
    if (lid) { lid.visible = true; lid.rotation.z = lerp(0.0, 1.28, smooth(u / 0.28)); }

    hh.root.visible = true; setCharFace(hh, 'hero_calm');
    hh.root.position.set(0.9, 0, -0.5); hh.root.rotation.y = 0.24;
    hh.armR.rotation.x = -1.25; hh.armR.rotation.z = 0.12;
    const flameOn = smooth((u - 0.16) / 0.18);
    fistFlameMesh.visible = flameOn > 0.02;
    fistFlameMesh.position.set(2.05, 3.05, 0.55);
    fistFlameMesh.scale.setScalar(0.38 * flameOn);
    warmPoint.color.setHex(0xff761c); warmPoint.intensity = 5.5 * flameOn; warmPoint.position.set(2.1, 3.2, 0.7);

    const vib = u > 0.52 ? Math.sin(t * 48) * 0.04 : 0;
    if (u < 0.56) {
      const p = smooth(u / 0.56);
      camera.position.set(lerp(4.4, 3.6, p), lerp(3.9, 3.6, p), lerp(6.6, 5.2, p));
      activeFocalTarget.set(1.1, 3.1, -0.2);
    } else {
      const p = smooth((u - 0.56) / 0.44);
      camera.position.set(3.2 + vib, 3.9 + vib, 4.6);
      activeFocalTarget.set(lerp(1.1, 2.2, p), lerp(3.1, 4.35, p), lerp(-0.2, -5.2, p));
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 13: ONE STRIKE (Shattered Avenue, Towering Monster, One Blazing Punch!)
  // --------------------------------------------------------------------------
  else if (id === 13) {
    SETS[13].visible = true;
    REFS.sc14Rays.visible = false;
    REFS.sc13Breach.visible = true;
    scene.background.setHex(0x122036);
    scene.fog.color.setHex(0x162640); scene.fog.density = 0.015;
    hemiLight.color.setHex(0x80aee6); hemiLight.groundColor.setHex(0x1e222e); hemiLight.intensity = 0.88;
    keyLight.color.setHex(0x98c8ff); keyLight.intensity = 1.85; keyLight.position.set(-7, 16, 10);
    updateParticles(REFS.sc13Ash, t, 'embers');

    PROPS.overturned_car.visible = true; PROPS.overturned_car.position.set(-6.2, 0.9, -4.5); PROPS.overturned_car.rotation.set(0.3, 0.5, 2.65);
    PROPS.overturned_car2.visible = true; PROPS.overturned_car2.position.set(6.4, 0.8, -1.5); PROPS.overturned_car2.rotation.set(-0.2, -0.7, -2.55);

    const [dStart, dEnd] = AUDIO_META.drops.strike;
    const preHit = t < dStart;
    const inhale = t >= dStart && t < dEnd;
    const hit = t >= dEnd;
    const hitT = hit ? clamp01((t - dEnd) / 1.8) : 0;

    if (hit && (t - dEnd) < 0.075) {
      gradePass.uniforms.uImpactFlash.value = 1.0;
    }

    b1.root.visible = preHit; setCharFace(b1, 'captain_horrified');
    b1.root.position.set(-4.5 - u * 4, 0, 2.0 + u * 5);
    ld.root.visible = true; setCharFace(ld, 'captain_horrified');
    ld.root.position.set(2.8, -0.88, -1.0); ld.root.rotation.set(-0.35, -0.35, 0.2);

    mon.root.visible = true;
    if (!hit) {
      mon.root.position.set(0, 0, -6.2);
      if (mon.jaw) mon.jaw.rotation.x = 0.25 + Math.sin(t * 7) * 0.14;
      if (mon.armL) mon.armL.rotation.x = -0.85 + Math.sin(t * 3.5) * 0.18;
      if (mon.armR) mon.armR.rotation.x = -0.95 + Math.cos(t * 3.5) * 0.18;
    } else {
      const fall = easeOut(clamp01(hitT / 0.58));
      mon.root.position.set(0, lerp(0, 1.4, fall), lerp(-6.2, -10.8, fall));
      mon.root.rotation.x = lerp(0, -1.42, fall);
    }

    hh.root.visible = true; setCharFace(hh, 'hero_calm');
    const rush = preHit ? smooth((t - sc.start) / Math.max(0.1, dStart - sc.start)) : 1.0;
    const hz = !hit ? lerp(6.2, -1.6, rush) : -2.6;
    hh.root.position.set(0.45, 0, hz); hh.root.rotation.y = Math.PI;
    hh.armR.rotation.x = inhale ? -0.45 : (hit ? -1.78 : -0.95);
    hh.torso.rotation.y = inhale ? -0.42 : (hit ? 0.36 : 0);

    fistFlameMesh.visible = true;
    const fScale = inhale ? 0.95 : (hit ? 1.55 * (1 - hitT * 0.45) : 0.65 + rush * 0.35);
    fistFlameMesh.position.set(-0.6, 3.05, hz - (hit ? 1.3 : 0.6));
    fistFlameMesh.rotation.x = -Math.PI * 0.5;
    fistFlameMesh.scale.setScalar(fScale);
    warmPoint.color.setHex(0xff6414);
    warmPoint.intensity = inhale ? 9.5 : (hit ? 16.0 * (1 - hitT * 0.55) : 7.0);
    warmPoint.position.set(-0.4, 3.2, hz - 1.2);
    bloomPass.strength = hit ? (0.68 - hitT * 0.25) : 0.48;

    REFS.sc13Shock.material.opacity = hit ? Math.max(0, 0.85 - hitT * 1.1) : 0;
    REFS.sc13Shock.scale.setScalar(1.0 + hitT * 12.0);
    for (const db of REFS.sc13Debris) {
      if (!hit) {
        db.position.set(db.userData.x0, 0.25, db.userData.z0);
      } else {
        db.position.set(
          db.userData.x0 + db.userData.vx * hitT,
          Math.max(0.25, 0.3 + db.userData.vy * hitT - 11.0 * hitT * hitT),
          db.userData.z0 + db.userData.vz * hitT,
        );
        db.rotation.x = hitT * 7.5;
      }
    }

    // Wide low heroic angle showing BOTH Hero AND the entire 9.5-unit Towering Monster!
    const shake = hit ? Math.exp(-hitT * 6.5) * 0.35 : 0;
    camera.position.set(
      lerp(3.2, 4.4, hit ? 1 : rush) + Math.sin(t * 62) * shake,
      lerp(2.4, 3.3, hit ? 1 : rush) + Math.cos(t * 58) * shake,
      hz + (hit ? 11.5 : 10.6),
    );
    activeFocalTarget.set(0, hit ? 3.2 : 4.4, -5.8);
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 14: PAYBACK (Golden Sunset Backlight -> Leader Kneels -> Core -> Glowing Capsule End!)
  // --------------------------------------------------------------------------
  else {
    const endCapsule = (AUDIO_META.duration - t) < 2.65;
    if (!endCapsule) {
      SETS[14].visible = true;
      REFS.sc14Rays.visible = true;
      REFS.sc13Breach.visible = false;
      scene.background.setHex(0x4a2a16);
      scene.fog.color.setHex(0x5c341c); scene.fog.density = 0.016;
      hemiLight.color.setHex(0xffd292); hemiLight.groundColor.setHex(0x3a2414); hemiLight.intensity = 0.98;
      keyLight.color.setHex(0xffbe64); keyLight.intensity = 2.4; keyLight.position.set(2, 11, -10);
      warmPoint.color.setHex(0xffb444); warmPoint.intensity = 8.0; warmPoint.position.set(1.2, 3.8, 2.2);
      gradePass.uniforms.uWarmth.value = 0.55;
      windUniforms.uWindStrength.value = 0.95;
      updateParticles(REFS.sc13Ash, t, 'ash');

      mon.root.visible = true;
      mon.root.position.set(0, 1.4, -10.8); mon.root.rotation.x = -1.42;

      // Kneeling trembling Leader offset cleanly left-foreground (zero clipping over Hero!)
      ld.root.visible = true; setCharFace(ld, 'captain_horrified');
      ld.root.position.set(-3.15, -0.88, 3.4); ld.root.rotation.y = 2.35;
      ld.legL.rotation.x = -1.45; ld.legR.rotation.x = -1.45;
      ld.head.rotation.x = -0.30;

      hh.root.visible = true; setCharFace(hh, 'hero_payback');
      const p = smooth(u / 0.80);
      const turnAway = smooth((p - 0.72) / 0.25);
      hh.root.position.set(0.35, 0, 0.2 - turnAway * 1.4);
      hh.root.rotation.y = lerp(0.0, Math.PI - 0.25, turnAway);
      hh.armR.rotation.x = lerp(-0.5, -1.45, smooth(p / 0.45));

      const core = PROPS.monster_core;
      core.visible = true;
      core.position.set(lerp(1.2, 1.3, p), lerp(2.2, 3.55, smooth(p / 0.45)), lerp(0.9, 1.15, p) - turnAway * 1.4);
      core.rotation.y = t * 2.2;
      core.scale.setScalar(0.95 + Math.sin(t * 5.0) * 0.08);

      // Leader's low POV looking UP at Hero & glowing golden core framed by sunset god rays!
      camera.position.set(lerp(-0.9, -0.3, p), lerp(1.9, 2.6, p), lerp(7.8, 6.8, p));
      activeFocalTarget.set(0.25, lerp(3.15, 3.6, p), 0.2);
      camera.lookAt(activeFocalTarget);
    } else {
      // Shot 14B: Final hard cut back home — full battered Game Capsule glowing eerie blue in dark apartment!
      SETS[4].visible = true;
      REFS.sc4Alley.visible = false;
      REFS.sc4Apt.visible = true;
      scene.background.setHex(0x091120);
      scene.fog.color.setHex(0x0a1324); scene.fog.density = 0.022;
      hemiLight.color.setHex(0x4c74a8); hemiLight.groundColor.setHex(0x0d121e); hemiLight.intensity = 0.62;
      keyLight.color.setHex(0x64b2ff); keyLight.intensity = 1.25; keyLight.position.set(2, 9, 5);
      REFS.aptBulbMat.emissiveIntensity = 0.08;
      REFS.aptWindowMat.emissive.setHex(0x102440); REFS.aptWindowMat.emissiveIntensity = 0.8;

      const capProp = PROPS.game_capsule;
      capProp.visible = true;
      capProp.position.set(0.2, 0, 0.0); capProp.rotation.y = Math.PI * 0.5;
      const lid = capProp.getObjectByName('Capsule_LidPivot');
      if (lid) { lid.visible = true; lid.rotation.z = 0.10; }

      const endP = smooth((2.65 - (AUDIO_META.duration - t)) / 2.65);
      coldPoint.color.setHex(0x38d0ff);
      coldPoint.intensity = 5.5 + endP * 6.5 + Math.sin(t * 9) * 1.0;
      coldPoint.position.set(0.2, 2.2, 0.5);
      bloomPass.strength = 0.42 + endP * 0.28;
      gradePass.uniforms.uWarmth.value = -0.52;

      // Balanced ominous zoom onto the full capsule silhouette!
      camera.position.set(lerp(4.4, 3.2, endP), lerp(4.0, 3.1, endP), lerp(8.4, 6.2, endP));
      activeFocalTarget.set(0.2, 1.3, 0.0);
      camera.lookAt(activeFocalTarget);
      activeSightIgnore = ['LidFrame', 'LidGlass', 'LidRimGlow', 'Base', 'Wall'];
    }
  }
}

// ============================================================================
// READABLE 2-4 WORD PHRASE CAPTIONS (Native 1080x1920 — Zero Debug Clutter!)
// ============================================================================
function drawReadableCaptions(t) {
  const phrases = AUDIO_META && AUDIO_META.phrases ? AUDIO_META.phrases : [];
  let active = null;
  for (let i = 0; i < phrases.length; i++) {
    if (t >= phrases[i].start && t <= phrases[i].end) {
      active = phrases[i];
      break;
    }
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
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.shadowColor = 'rgba(0, 0, 0, 0.82)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.lineWidth = Math.max(10, Math.round(fontSize * 0.21));
  ctx.strokeStyle = '#090b10';
  ctx.strokeText(text, W * 0.5, cy);

  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.fillStyle = isQuote ? '#ffd858' : '#f8fafc';
  ctx.fillText(text, W * 0.5, cy);
  ctx.restore();
}

// ============================================================================
// AUTOMATED CAMERA SIGHTLINE OCCLUSION AUDIT
// ============================================================================
function isWorldVisible(obj) {
  let cur = obj;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

window.auditCameraSightline = (t) => {
  applyTimeline(t);
  scene.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);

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
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(glCanvas, 0, 0, W, H);
  drawReadableCaptions(t);
  return outCanvas.toDataURL('image/jpeg', quality).split(',')[1];
};

window.getGate2Picks = () => {
  const sc = (n, frac) => {
    const s = AUDIO_META.scenes[n - 1];
    return Number((s.start + (s.end - s.start) * frac).toFixed(3));
  };
  const dBlade = AUDIO_META.drops.blade;
  const dStrike = AUDIO_META.drops.strike;
  const dur = AUDIO_META.duration;
  return {
    sheet1: [
      ['Sc1a Mud Puddle & Gate',   sc(1, 0.16)],
      ['Sc1b Bag Catch Push-In',   sc(1, 0.62)],
      ['Sc2a Cave Split Campfire', sc(2, 0.22)],
      ['Sc2b Cold Shadow Sword',   sc(2, 0.78)],
      ['Sc3a Coins High Angle',    sc(3, 0.36)],
      ['Sc3b Phone Flash Kneel',   sc(3, 0.72)],
      ['Sc4a Rainy Alley Capsule', sc(4, 0.24)],
      ['Sc4b Tiny Apt Dust Wipe',  sc(4, 0.76)],
      ['Sc5 The Pull Ink Swirl',   sc(5, 0.56)],
    ],
    sheet2: [
      ['Sc6a Waking Gold Rays',    sc(6, 0.38)],
      ['Sc6b Bronze Mirror Look',  sc(6, 0.78)],
      ['Sc7a Courtyard High Wide', sc(7, 0.22)],
      ['Sc7b Guard Shove Track',   sc(7, 0.64)],
      ['Sc8a Red Glitch Window',   sc(8, 0.50)],
      ['Sc8b Moonlit Pond Knees',  sc(8, 0.88)],
      ['Sc9a Cliff Sunrise Fist',  sc(9, 0.26)],
      ['Sc9b Fiery Cave Split',    sc(9, 0.84)],
      ['Sc10 War Gate Solo Walk',  sc(10, 0.72)],
    ],
    sheet3: [
      ['Sc11a Blade Catch Silence', Number(((dBlade[0] + dBlade[1]) * 0.5).toFixed(3))],
      ['Sc11b 2-Frame B&W Impact',  Number((dBlade[1] + 0.03).toFixed(3))],
      ['Sc11c 18 Steel Shards',     Number((dBlade[1] + 0.42).toFixed(3))],
      ['Sc12a Dawn Flame In Palm',  sc(12, 0.40)],
      ['Sc13a Towering Monster',    sc(13, 0.38)],
      ['Sc13b Blazing Punch Flash', Number((dStrike[1] + 0.03).toFixed(3))],
      ['Sc13c Beast Crashing Down', Number((dStrike[1] + 0.65).toFixed(3))],
      ['Sc14a Golden Core Payback', sc(14, 0.42)],
      ['Sc14b Glowing Capsule End', Number((dur - 0.55).toFixed(3))],
    ],
  };
};

init();
