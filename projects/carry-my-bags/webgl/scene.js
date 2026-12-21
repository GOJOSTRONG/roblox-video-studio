// ============================================================================
// 'Carry My Bags (Part 1)' — Full 14-Scene 4-Pillar Three.js Cinematic Engine
//   1. Basics: Detailed PBR architectural sets, 9 custom v6 characters, 10 props
//   2. Visual Wins: ACESFilmicToneMapping, half-res UnrealBloomPass, FogExp2,
//                   deterministic closed-form 3D particles
//   3. GLSL Shaders: Flow maps, portal/pond ripples, ink-mountain pull, glitch
//                    system HUD, flame aura heat-waves, vertex cloth wind
//   4. Advanced Lighting: PCFSoftShadowMap + contact shadows, dual-layer AO,
//                         volumetric god rays, 2-frame B&W manga impact flashes
//   + Director Discipline: 1 focal subject/shot, simple hard cuts, motivated
//     camera moves, automated Raycaster sightline audit, readable 2-4 word phrases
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
renderer.toneMappingExposure = 1.10;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b1018);
scene.fog = new THREE.FogExp2(0x0b1018, 0.025);

const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 140);

// 4-Pillar Post-Processing Stack (Half-Res UnrealBloom + Crevice AO/Grade/Impact + Output)
const composer = new EffectComposer(renderer);
composer.setSize(GL_W, GL_H);
const renderPass = new RenderPass(scene, camera);
composer.addPass(renderPass);
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(Math.floor(GL_W * 0.5), Math.floor(GL_H * 0.5)),
  0.52, // refined cinematic bloom
  0.42, // soft radius
  0.84, // HDR emissive threshold (only portals, flames, flashes, core bloom!)
);
composer.addPass(bloomPass);
const gradePass = new ShaderPass(CinematicGradeAOShader);
gradePass.uniforms.uResolution.value.set(GL_W, GL_H);
composer.addPass(gradePass);
composer.addPass(new OutputPass());

// Motivated 3-Point + Warm/Cold Split Lighting Rig
const hemiLight = new THREE.HemisphereLight(0x88a8d0, 0x1a1c24, 0.55);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xdceaff, 1.85);
keyLight.position.set(6, 14, 9);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 1.0;
keyLight.shadow.camera.far = 42;
const SBOX = 14;
keyLight.shadow.camera.left = -SBOX;
keyLight.shadow.camera.right = SBOX;
keyLight.shadow.camera.top = SBOX;
keyLight.shadow.camera.bottom = -SBOX;
keyLight.shadow.bias = -0.0008;
scene.add(keyLight);
scene.add(keyLight.target);

const rimLight = new THREE.DirectionalLight(0x52b8ff, 0.95);
rimLight.position.set(-7, 8, -9);
scene.add(rimLight);

const warmPoint = new THREE.PointLight(0xff7824, 0.0, 22, 1.6);
scene.add(warmPoint);

const coldPoint = new THREE.PointLight(0x38c2ff, 0.0, 22, 1.6);
scene.add(coldPoint);

const accentPoint = new THREE.PointLight(0xffffff, 0.0, 18, 1.6);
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

// Bake transparent face PNG cleanly over matching skin tone (512x512 CanvasTexture)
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

// Globals populated on init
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
    // Load timing & phrases metadata generated by build_audio.py
    const resp = await fetch('/projects/carry-my-bags/assets/audio/vo-words.json');
    AUDIO_META = await resp.json();

    // Load 12 expressive bold-ink faces
    const faceNames = [
      'hero_tired', 'hero_stoic', 'hero_shock', 'hero_grit', 'hero_calm', 'hero_payback',
      'bully_mock', 'boss_sneer', 'guard_scowl', 'captain_laugh', 'captain_horrified', 'master_wise',
    ];
    const imgs = await Promise.all(faceNames.map(loadFaceImg));
    faceNames.forEach((fn, i) => faceCache.set(fn, makeSkinFaceTexture(imgs[i])));

    // Build all 14 detailed PBR sets
    const built = buildAllSets(scene, texLoader, pbrLib);
    SETS = built.sets;
    SHADERS = built.animatedShaders;
    REFS = built.refs;

    // Load 9 custom characters + add secondary clones where needed (2nd bully, 2nd guard, 2nd office onlooker)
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
    // Clones for supporting crowd/duo moments
    for (const [cloneName, srcName] of [['bully2', 'hunter_bully'], ['guard2', 'noble_guard'], ['guard3', 'noble_guard']]) {
      const cl = CHARS[srcName].root.clone(true);
      scene.add(cl);
      CHARS[cloneName] = getRigParts(cl);
      cl.visible = false;
    }

    // Hook GLSL vertex cloth wind displacement onto HeroMartial coat skirts & Captain cape!
    CHARS.hero_martial.root.traverse((o) => {
      if (o.isMesh && (o.name.includes('ClothSkirt') || o.name.includes('ClothBack') || o.name.includes('SashRibbon'))) {
        applyClothWind(o, windUniforms);
      }
    });
    CHARS.enemy_captain.root.traverse((o) => {
      if (o.isMesh && o.name.includes('ClothCape')) applyClothWind(o, windUniforms);
    });

    // Load 10 articulated hero props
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
    // Translucent cyan canopy glass on GameCapsule + cloth wind on WarBanner + extra banner & car clones
    PROPS.game_capsule.traverse((o) => {
      if (o.isMesh && o.name.includes('LidGlass')) {
        o.material = o.material.clone();
        o.material.transparent = true;
        o.material.opacity = 0.42;
      }
    });
    PROPS.war_banner.traverse((o) => {
      if (o.isMesh && o.name.includes('ClothBanner')) applyClothWind(o, windUniforms);
    });
    PROPS.war_banner2 = PROPS.war_banner.clone(true); scene.add(PROPS.war_banner2); PROPS.war_banner2.visible = false;
    PROPS.overturned_car2 = PROPS.overturned_car.clone(true); scene.add(PROPS.overturned_car2); PROPS.overturned_car2.visible = false;
    PROPS.phone_cam2 = PROPS.phone_cam.clone(true); scene.add(PROPS.phone_cam2); PROPS.phone_cam2.visible = false;
    PROPS.heavy_pack2 = PROPS.heavy_pack.clone(true); scene.add(PROPS.heavy_pack2); PROPS.heavy_pack2.visible = false;

    // Hero blazing fist & fiery aura cones (GLSL FlameAuraFlowShader!)
    fistFlameMat = createFlameAuraMaterial(0xfff6b8, 0xff4608);
    SHADERS.push(fistFlameMat);
    fistFlameMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.56, 1.55, 16, 8, true), fistFlameMat);
    fistFlameMesh.userData.ignoreSightline = true;
    fistFlameMesh.visible = false;
    scene.add(fistFlameMesh);

    heroAuraMat = createFlameAuraMaterial(0xffdc80, 0xff3b08);
    SHADERS.push(heroAuraMat);
    heroAuraMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.55, 4.4, 20, 10, true), heroAuraMat);
    heroAuraMesh.userData.ignoreSightline = true;
    heroAuraMesh.visible = false;
    scene.add(heroAuraMesh);

    window.SCENE_READY = true;
  } catch (e) {
    console.error(e);
    window.SCENE_ERROR = String(e.stack || e);
  }
}

// ============================================================================
// SCENE HELPER: Locate active scene (1..14) & normalized local progress u [0..1]
// ============================================================================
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
  gradePass.uniforms.uAOStrength.value = 0.34;
  gradePass.uniforms.uVignette.value = 0.32;
  bloomPass.strength = 0.50;
  windUniforms.uWindStrength.value = 0;
  activeSightIgnore = [];
}

// ============================================================================
// MAIN DETERMINISTIC 14-SCENE DIRECTOR FUNCTION: applyTimeline(t)
// ============================================================================
function applyTimeline(t) {
  hideEverything();
  const sc = getSceneAt(t);
  const { id, u, dt } = sc;

  // Update all animated GLSL shader clocks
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
    scene.background.setHex(0x0c1522);
    scene.fog.color.setHex(0x0c1522);
    scene.fog.density = 0.032;
    hemiLight.color.setHex(0x74a4d8); hemiLight.groundColor.setHex(0x161e2a); hemiLight.intensity = 0.65;
    keyLight.color.setHex(0xa8d2ff); keyLight.intensity = 1.65; keyLight.position.set(5, 13, 8);
    rimLight.color.setHex(0x38c8ff); rimLight.intensity = 1.60; rimLight.position.set(0, 6, -9);
    coldPoint.color.setHex(0x38c8ff); coldPoint.intensity = 5.5; coldPoint.position.set(0, 4.5, -3.8);
    gradePass.uniforms.uWarmth.value = -0.55;
    updateParticles(REFS.sc1Mist, t, 'drift');

    // Hero stands near dungeon puddle; Leader throws heavy pack onto his chest
    hh.root.visible = true;
    setCharFace(hh, u > 0.34 ? 'hero_stoic' : 'hero_tired');
    hh.root.position.set(0, 0, 1.8);
    ld.root.visible = true; setCharFace(ld, 'bully_mock');
    ld.root.position.set(2.8, 0, -0.4); ld.root.rotation.y = -0.65;
    b1.root.visible = true; setCharFace(b1, 'bully_mock');
    b1.root.position.set(-2.9, 0, -0.8); b1.root.rotation.y = 0.55;

    const bag = PROPS.heavy_pack;
    bag.visible = true;
    if (u < 0.34) {
      // Shot 1A (Ground level puddle -> Leader flings heavy pack!)
      const p = smooth(u / 0.34);
      ld.armR.rotation.x = lerp(-2.1, -0.3, p);
      b1.head.rotation.x = Math.sin(t * 11) * 0.08;
      // Bag arcs cleanly from Leader's hand into Hero's chest!
      bag.position.set(lerp(2.1, 0.0, p), lerp(3.4, 2.8, p) + Math.sin(p * Math.PI) * 1.1, lerp(0.1, 2.45, p));
      bag.rotation.set(p * 1.8, -0.4, 0.2);
      hh.armL.rotation.x = lerp(-0.3, -1.25, p);
      hh.armR.rotation.x = lerp(-0.3, -1.25, p);
      // Ground-level puddle shot looking slightly up across splashing puddle toward hero & swirling gate
      camera.position.set(lerp(-0.9, -0.4, p), lerp(0.95, 1.85, p), lerp(6.8, 6.2, p));
      activeFocalTarget.set(0, 2.8, 1.5);
    } else {
      // Shot 1B (Hard cut -> hero absorbs heavy pack impact, slow push-in on tired sharp eyes!)
      const p = smooth((u - 0.34) / 0.66);
      const recoil = Math.exp(-Math.max(0, u - 0.34) * 9.0) * 0.25;
      hh.torso.rotation.x = 0.12 + recoil + breath;
      hh.armL.rotation.x = -1.25; hh.armL.rotation.z = -0.25;
      hh.armR.rotation.x = -1.25; hh.armR.rotation.z = 0.25;
      hh.head.rotation.x = lerp(0.16, 0.02, p);
      bag.position.set(0, 2.65 - recoil * 0.4, 2.52);
      bag.rotation.set(0.12, 0.08, 0);
      // Mocking laughter behind him
      ld.head.rotation.x = -0.1 + Math.sin(t * 14) * 0.09;
      b1.head.rotation.x = -0.1 + Math.cos(t * 13) * 0.09;
      camera.position.set(0, lerp(3.55, 3.88, p), lerp(5.85, 4.15, p));
      activeFocalTarget.set(0, 3.82, 1.8);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 2: LEFT OUT (Wet Cave, Warm Campfire Team vs. Cold Shadow Hero)
  // --------------------------------------------------------------------------
  else if (id === 2) {
    SETS[2].visible = true;
    scene.background.setHex(0x09101a);
    scene.fog.color.setHex(0x0b121e);
    scene.fog.density = 0.036;
    hemiLight.color.setHex(0x466898); hemiLight.groundColor.setHex(0x12141a); hemiLight.intensity = 0.42;
    keyLight.color.setHex(0x7cb4ee); keyLight.intensity = 0.70; keyLight.position.set(7, 10, 6);
    rimLight.color.setHex(0x36a2ff); rimLight.intensity = 1.15; rimLight.position.set(6, 5, -5);
    // Warm orange firelight on LEFT team + Cold cyan crystal light on RIGHT hero!
    warmPoint.color.setHex(0xff741c);
    warmPoint.intensity = 9.5 + Math.sin(t * 17) * 1.4;
    warmPoint.position.set(-3.2, 2.2, 0.5);
    coldPoint.color.setHex(0x2ea6ff);
    coldPoint.intensity = 4.6;
    coldPoint.position.set(4.8, 3.2, -1.8);
    updateParticles(REFS.sc2Sparks, t, 'sparks');
    updateParticles(REFS.sc2Drips, t, 'rain');

    // Warm team joking around campfire on LEFT
    ld.root.visible = true; setCharFace(ld, 'bully_mock');
    ld.root.position.set(-4.6, 0, -0.9); ld.root.rotation.y = 0.72;
    ld.armR.rotation.x = -0.9 + Math.sin(t * 4) * 0.25;
    ld.head.rotation.x = Math.sin(t * 9) * 0.08;
    b1.root.visible = true; setCharFace(b1, 'bully_mock');
    b1.root.position.set(-1.9, 0, -1.4); b1.root.rotation.y = -0.65;
    b1.armL.rotation.x = -0.8 + Math.cos(t * 4.5) * 0.22;

    // Hero sitting alone on cold damp stone on RIGHT scrubbing stained sword
    hh.root.visible = true; setCharFace(hh, 'hero_tired');
    hh.root.position.set(3.2, -0.55, 0.85); hh.root.rotation.y = -0.35;
    hh.legL.rotation.x = -1.35; hh.legR.rotation.x = -1.35;
    hh.torso.rotation.x = 0.24;
    hh.head.rotation.x = 0.26;
    hh.armL.rotation.x = -0.95; hh.armL.rotation.z = -0.25;
    // Rhythmic scrubbing motion on right hand
    hh.armR.rotation.x = -0.95 + Math.sin(t * 7.5) * 0.26;
    hh.armR.rotation.z = 0.25;

    const sw = PROPS.stained_blade;
    sw.visible = true;
    sw.position.set(2.55, 1.78, 1.55);
    sw.rotation.set(0.18, 0.4, -1.42);

    // Wide split shot sliding smoothly from warm team -> isolated cold hero!
    const p = smooth(u);
    camera.position.set(lerp(-0.4, 2.85, p), lerp(3.4, 2.75, p), lerp(9.2, 5.25, p));
    activeFocalTarget.set(lerp(-0.2, 3.05, p), lerp(2.2, 2.45, p), lerp(0.0, 0.95, p));
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 3: THROWN OUT (Harsh White Office, Coins Scattering, High Angle Down)
  // --------------------------------------------------------------------------
  else if (id === 3) {
    SETS[3].visible = true;
    scene.background.setHex(0xd6dde6);
    scene.fog.color.setHex(0xd6dde6);
    scene.fog.density = 0.015;
    hemiLight.color.setHex(0xf4f8ff); hemiLight.groundColor.setHex(0x9ca4b0); hemiLight.intensity = 1.05;
    keyLight.color.setHex(0xffffff); keyLight.intensity = 2.05; keyLight.position.set(2, 16, 6);
    rimLight.color.setHex(0xd0e4ff); rimLight.intensity = 0.65;
    gradePass.uniforms.uWarmth.value = -0.18;
    gradePass.uniforms.uAOStrength.value = 0.42;

    // Employer towering behind envelope; 2 onlookers holding phones; Hero kneeling for coins!
    boss.root.visible = true; setCharFace(boss, 'boss_sneer');
    boss.root.position.set(0, 0, -1.55);
    boss.armR.rotation.x = u < 0.22 ? lerp(-0.2, -1.4, smooth(u / 0.22)) : -0.65;

    b1.root.visible = true; setCharFace(b1, 'bully_mock');
    b1.root.position.set(-2.9, 0, -0.3); b1.root.rotation.y = 0.72;
    b1.armR.rotation.x = -1.35;
    b2.root.visible = true; setCharFace(b2, 'bully_mock');
    b2.root.position.set(2.9, 0, -0.2); b2.root.rotation.y = -0.72;
    b2.armL.rotation.x = -1.35;

    // Smartphone props aiming down at kneeling Hero + sharp white camera flashes!
    PROPS.phone_cam.visible = true;
    PROPS.phone_cam.position.set(-2.1, 3.15, 0.35); PROPS.phone_cam.rotation.set(0.35, 0.75, 0);
    PROPS.phone_cam2.visible = true;
    PROPS.phone_cam2.position.set(2.1, 3.15, 0.42); PROPS.phone_cam2.rotation.set(0.35, -0.75, 0);
    const flash1 = Math.exp(-Math.pow((u - 0.52) * 32, 2));
    const flash2 = Math.exp(-Math.pow((u - 0.72) * 32, 2));
    const fl = Math.max(flash1, flash2);
    accentPoint.color.setHex(0xffffff);
    accentPoint.intensity = fl * 16.0;
    accentPoint.position.set(flash1 > flash2 ? -1.9 : 1.9, 3.2, 0.5);
    bloomPass.strength = 0.48 + fl * 0.65;

    // Hero kneeling low reaching for scattered coins
    hh.root.visible = true; setCharFace(hh, 'hero_stoic');
    const kneel = smooth((u - 0.16) / 0.24);
    hh.root.position.set(0, lerp(0, -0.88, kneel), 1.35);
    hh.legL.rotation.x = lerp(0, -1.45, kneel);
    hh.legR.rotation.x = lerp(0, -1.35, kneel);
    hh.torso.rotation.x = lerp(0.05, 0.52, kneel);
    hh.head.rotation.x = lerp(0.0, 0.35, kneel);
    hh.armR.rotation.x = lerp(-0.2, -1.25, kneel) + Math.sin(t * 4.5) * 0.12 * kneel;
    hh.armL.rotation.x = lerp(-0.1, -0.9, kneel);

    // Slow-motion spinning coins scattering across clinical tile
    const coinP = clamp01((u - 0.08) / 0.32);
    REFS.sc3Envelope.position.set(lerp(0.1, 0.6, coinP), lerp(2.8, 0.04, easeOut(coinP)), lerp(-0.8, 0.6, coinP));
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

    // High angle looking DOWN on kneeling Hero (emotional vulnerability!)
    const p = smooth(u);
    camera.position.set(lerp(0.6, 0.0, p), lerp(7.2, 6.2, p), lerp(5.4, 4.3, p));
    activeFocalTarget.set(0, lerp(2.4, 1.55, kneel), 0.9);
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
    if (lid) lid.rotation.z = 0; // Closed while discovered & wiped

    hh.root.visible = true; setCharFace(hh, 'hero_tired');
    if (!inApt) {
      // Shot 4A: Rainy dark alley, over-the-shoulder discovering battered glowing capsule
      const p = smooth(u / 0.48);
      scene.background.setHex(0x09101b);
      scene.fog.color.setHex(0x09101b); scene.fog.density = 0.044;
      hemiLight.color.setHex(0x4c72a4); hemiLight.groundColor.setHex(0x0c1018); hemiLight.intensity = 0.45;
      keyLight.color.setHex(0x76a8e8); keyLight.intensity = 1.15; keyLight.position.set(3, 14, 5);
      coldPoint.color.setHex(0x38c8ff); coldPoint.intensity = 5.2 + Math.sin(t * 9) * 0.8;
      coldPoint.position.set(0.4, 1.8, -1.2);
      gradePass.uniforms.uWarmth.value = -0.60;
      updateParticles(REFS.sc4Rain, t, 'rain');
      updateParticles(REFS.sc4Sparks, t, 'sparks');

      capProp.position.set(0.4, 0, -2.0); capProp.rotation.y = 0.32;
      hh.root.position.set(-0.9, 0, 1.45); hh.root.rotation.y = Math.PI - 0.32; // facing capsule!
      hh.torso.rotation.x = 0.08 + breath;
      camera.position.set(lerp(-2.2, -1.75, p), lerp(3.85, 3.65, p), lerp(4.2, 3.35, p));
      activeFocalTarget.set(0.3, 1.5, -1.6);
    } else {
      // Shot 4B: Tiny apartment, flickering bulb, bills & noodle cups, hero wipes dust off capsule lid
      const p = smooth((u - 0.48) / 0.52);
      const flick = Math.sin(t * 29) > 0.72 ? 0.55 : 1.0;
      scene.background.setHex(0x12151e);
      scene.fog.color.setHex(0x12151e); scene.fog.density = 0.032;
      hemiLight.color.setHex(0x52647c); hemiLight.groundColor.setHex(0x14161e); hemiLight.intensity = 0.42;
      keyLight.color.setHex(0xffe0a4); keyLight.intensity = 1.15 * flick; keyLight.position.set(0, 7, 1);
      REFS.aptBulbMat.emissiveIntensity = 1.9 * flick;
      REFS.aptWindowMat.emissive.setHex(0x102848);
      coldPoint.color.setHex(0x38c6ff); coldPoint.intensity = 5.8; coldPoint.position.set(0.5, 1.8, 0.2);
      gradePass.uniforms.uWarmth.value = -0.25;

      capProp.position.set(0.6, 0, 0.2); capProp.rotation.y = Math.PI * 0.5;
      hh.root.position.set(0.2, 0, -1.65); hh.root.rotation.y = 0.08;
      hh.torso.rotation.x = 0.28;
      hh.head.rotation.x = 0.25;
      hh.armR.rotation.x = -1.05; hh.armR.rotation.z = Math.sin(t * 4.2) * 0.28;
      if (lid) lid.rotation.z = lerp(0, 1.05, smooth((p - 0.62) / 0.35));

      camera.position.set(lerp(2.4, 1.45, p), lerp(4.2, 3.55, p), lerp(4.6, 3.35, p));
      activeFocalTarget.set(0.35, 2.25, -0.3);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 5: THE PULL (Top-Down Inside Capsule -> Lid Slams -> Ink Mountains -> BLACK)
  // --------------------------------------------------------------------------
  else if (id === 5) {
    SETS[5].visible = true;
    scene.background.setHex(0x040b18);
    scene.fog.color.setHex(0x040b18); scene.fog.density = 0.016;
    hemiLight.color.setHex(0x60b8ff); hemiLight.groundColor.setHex(0x061022); hemiLight.intensity = 0.7;
    keyLight.color.setHex(0x90e2ff); keyLight.intensity = 1.8; keyLight.position.set(0, 14, 2);
    coldPoint.color.setHex(0x46d8ff); coldPoint.intensity = 8.5 + u * 8.0; coldPoint.position.set(0, 4.2, 0);
    bloomPass.strength = 0.62 + u * 0.55;
    updateParticles(REFS.sc5Shards, t, 'sparks');

    const [dStart, dEnd] = AUDIO_META.drops.pull;
    const inSilence = t >= dStart - 0.04;

    const capProp = PROPS.game_capsule;
    capProp.visible = u < 0.72;
    capProp.position.set(0, 0, 0);
    const lid = capProp.getObjectByName('Capsule_LidPivot');
    if (lid) lid.rotation.z = lerp(1.15, 0.0, smooth(u / 0.26));

    // Hero lying face-up centered INSIDE the 4.2-long capsule cradle, eyes widening in shock!
    hh.root.visible = u < 0.76;
    setCharFace(hh, u > 0.22 ? 'hero_shock' : 'hero_tired');
    hh.root.scale.setScalar(0.76);
    hh.root.position.set(0, 0.92, 2.02);
    hh.root.rotation.set(-Math.PI * 0.5, 0, 0);
    hh.armL.rotation.z = -0.14; hh.armR.rotation.z = 0.14;

    // Ink-swirl light tunnel shader progression!
    REFS.sc5InkMat.uniforms.uProgress.value = smooth((u - 0.44) / 0.44);

    // Top-down camera centered directly over his shocked face, spinning inward cleanly!
    const spin = smooth((u - 0.24) / 0.70) * Math.PI * 1.15;
    const camY = lerp(6.2, 3.6, smooth(u / 0.82));
    activeFocalTarget.set(0, 1.35, -1.25);
    camera.up.set(0, 1, 0);
    camera.position.set(0, camY, -1.25);
    camera.rotation.set(-Math.PI * 0.5, 0, spin);

    // Light swallows screen -> hard black cut during silence drop!
    if (inSilence) {
      gradePass.uniforms.uBlackFade.value = 1.0;
    } else if (u > 0.76) {
      gradePass.uniforms.uWhiteFade.value = smooth((u - 0.76) / 0.14);
    }
    activeSightIgnore = ['LidGlass', 'LidFrame', 'LidRimGlow'];
  }

  // --------------------------------------------------------------------------
  // SCENE 6: WAKING (Warm Morning Gold Bedroom, Silk Curtains, Bronze Mirror)
  // --------------------------------------------------------------------------
  else if (id === 6) {
    SETS[6].visible = true;
    scene.background.setHex(0x2a1d12);
    scene.fog.color.setHex(0x3a2616); scene.fog.density = 0.022;
    hemiLight.color.setHex(0xffe2a8); hemiLight.groundColor.setHex(0x402818); hemiLight.intensity = 0.80;
    keyLight.color.setHex(0xffd282); keyLight.intensity = 2.25; keyLight.position.set(9, 10, 3);
    warmPoint.color.setHex(0xffbe62); warmPoint.intensity = 6.2; warmPoint.position.set(3.8, 4.5, -0.5);
    gradePass.uniforms.uWarmth.value = 0.55;
    updateParticles(REFS.sc6Dust, t, 'drift');

    // Blurry waking vision clearing sharply over first 22% of scene!
    gradePass.uniforms.uBlurAmount.value = Math.max(0, 1.0 - smooth(u / 0.24));

    hm.root.visible = true;
    setCharFace(hm, u < 0.45 ? 'hero_shock' : 'hero_tired');
    PROPS.bronze_mirror.visible = true;
    PROPS.bronze_mirror.position.set(2.4, 0, 1.2);
    PROPS.bronze_mirror.rotation.y = -0.62;

    if (u < 0.58) {
      // Shot 6A: Extreme close-up snapping awake -> quick pull-back staring at strange hands in silk bed!
      const p = smooth(u / 0.58);
      hm.root.position.set(-0.4, 0.05, -0.8);
      hm.legL.rotation.x = -1.48; hm.legR.rotation.x = -1.48;
      hm.torso.rotation.x = lerp(-0.55, 0.08, smooth(p * 1.4));
      hm.armL.rotation.x = lerp(-0.2, -1.25, smooth((p - 0.25) / 0.6));
      hm.armR.rotation.x = lerp(-0.2, -1.25, smooth((p - 0.25) / 0.6));
      hm.armL.rotation.z = -0.35; hm.armR.rotation.z = 0.35;
      camera.position.set(lerp(-0.4, 0.9, p), lerp(3.45, 3.35, p), lerp(1.35, 5.2, p));
      activeFocalTarget.set(-0.4, lerp(3.35, 2.95, p), -0.8);
    } else {
      // Shot 6B: Standing before ornate bronze mirror seeing his noble reflection!
      const p = smooth((u - 0.58) / 0.42);
      hm.root.position.set(0.45, 0, 0.35);
      hm.root.rotation.y = 0.95;
      hm.armR.rotation.x = -1.1;
      hm.head.rotation.y = 0.12;
      camera.position.set(lerp(-1.2, -0.5, p), 3.7, lerp(4.4, 3.6, p));
      activeFocalTarget.set(1.25, 3.35, 0.75);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 7: SHAME OF THE FAMILY (Overcast Stone Courtyard, Red Pillars, Guard Shove)
  // --------------------------------------------------------------------------
  else if (id === 7) {
    SETS[7].visible = true;
    scene.background.setHex(0x7c8490);
    scene.fog.color.setHex(0x88909c); scene.fog.density = 0.022;
    hemiLight.color.setHex(0xc8d2de); hemiLight.groundColor.setHex(0x52565e); hemiLight.intensity = 1.05;
    keyLight.color.setHex(0xdde4ee); keyLight.intensity = 1.25; keyLight.position.set(-4, 15, 7);
    gradePass.uniforms.uWarmth.value = -0.22;
    updateParticles(REFS.sc7Leaves, t, 'leaves');

    hm.root.visible = true; setCharFace(hm, 'hero_stoic');
    g1.root.visible = true; setCharFace(g1, 'guard_scowl');
    g2.root.visible = true; setCharFace(g2, 'guard_scowl');
    g3.root.visible = true; setCharFace(g3, 'boss_sneer');

    // Hero walking through courtyard as whispering guards sneer and shoulder him aside
    const walkX = lerp(-4.8, 3.8, u);
    const step = Math.sin(t * 7.5);
    hm.root.position.set(walkX, 0, 0.2); hm.root.rotation.y = Math.PI * 0.5;
    hm.legL.rotation.x = step * 0.42; hm.legR.rotation.x = -step * 0.42;
    hm.armL.rotation.x = -step * 0.30; hm.armR.rotation.x = step * 0.30;

    // Blocking guard shoulders him cleanly around u = 0.64!
    const shove = Math.exp(-Math.pow((u - 0.64) * 9.0, 2));
    hm.torso.rotation.z = shove * 0.32;
    hm.root.position.z = 0.2 + smooth((u - 0.60) / 0.14) * 0.85;

    g1.root.position.set(lerp(5.2, -2.5, u), 0, -0.35); g1.root.rotation.y = -Math.PI * 0.5;
    g1.legL.rotation.x = -step * 0.42; g1.legR.rotation.x = step * 0.42;
    g2.root.position.set(-2.6, 0, -3.4); g2.root.rotation.y = 0.22;
    g3.root.position.set(2.4, 0, -3.6); g3.root.rotation.y = -0.25;

    if (u < 0.40) {
      // Shot 7A: High wide establishing shot of grand red-pillar courtyard
      const p = smooth(u / 0.40);
      camera.position.set(lerp(-3.5, -1.5, p), 8.2, 11.5);
      activeFocalTarget.set(walkX * 0.5, 2.8, -1.5);
    } else {
      // Shot 7B: Side tracking shot staying tight on hero as guard shoulders past
      camera.position.set(walkX + 0.6, 3.35, 5.4);
      activeFocalTarget.set(walkX, 3.25, 0.2);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 8: NO WAY OUT (Night Garden, Moonlit Pond, Glitching Red System Window)
  // --------------------------------------------------------------------------
  else if (id === 8) {
    SETS[8].visible = true;
    scene.background.setHex(0x060b16);
    scene.fog.color.setHex(0x080f1e); scene.fog.density = 0.026;
    hemiLight.color.setHex(0x5c82b8); hemiLight.groundColor.setHex(0x0a101a); hemiLight.intensity = 0.52;
    keyLight.color.setHex(0xa8c8f8); keyLight.intensity = 1.25; keyLight.position.set(5, 14, -6);
    rimLight.color.setHex(0x88b4ff); rimLight.intensity = 1.1; rimLight.position.set(4, 9, -12);

    // 3 escalating red error flashes when Hero presses the system window!
    const tap1 = Math.exp(-Math.pow((u - 0.34) * 20, 2));
    const tap2 = Math.exp(-Math.pow((u - 0.50) * 20, 2));
    const tap3 = Math.exp(-Math.pow((u - 0.66) * 18, 2));
    const redPulse = Math.max(tap1, tap2, tap3);
    REFS.sc8WindowMat.uniforms.uGlitch.value = 0.35 + redPulse * 1.15;
    REFS.sc8WindowMat.uniforms.uFlash.value = redPulse;
    REFS.sc8PondMat.uniforms.uRedGlow.value = 0.28 + redPulse * 0.85;
    warmPoint.color.setHex(0xff2028);
    warmPoint.intensity = 4.2 + redPulse * 9.5;
    warmPoint.position.set(0, 3.4, 2.0);
    bloomPass.strength = 0.56 + redPulse * 0.38;

    hm.root.visible = true;
    setCharFace(hm, u > 0.72 ? 'hero_stoic' : 'hero_shock');
    const dropKnees = smooth((u - 0.72) / 0.22);
    hm.root.position.set(0, lerp(0, -0.88, dropKnees), 0.35);
    hm.legL.rotation.x = lerp(0, -1.5, dropKnees);
    hm.legR.rotation.x = lerp(0, -1.45, dropKnees);
    hm.torso.rotation.x = lerp(0.02, 0.38, dropKnees);
    hm.head.rotation.x = lerp(-0.06, 0.34, dropKnees);
    // Repeated reaching hand pressing the locked window
    const reach = (1 - dropKnees) * (0.65 + redPulse * 0.55);
    hm.armR.rotation.x = -1.35 * reach;
    REFS.sc8Window.visible = u > 0.06;
    REFS.sc8Window.position.set(0, 3.45 + Math.sin(t * 2.4) * 0.08, 1.85);

    // Front close-up slow dramatic circle!
    const ang = lerp(-0.42, 0.42, smooth(u));
    const rad = lerp(5.2, 4.6, smooth(u));
    camera.position.set(Math.sin(ang) * rad, lerp(3.45, 2.75, dropKnees), 0.35 + Math.cos(ang) * rad);
    activeFocalTarget.set(0, lerp(3.45, 2.35, dropKnees), 0.7);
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
    mast.root.position.set(3.8, 0, -2.6); mast.root.rotation.y = -0.75;
    mast.armL.rotation.x = -0.35; mast.armR.rotation.x = -0.35;

    const boulder = PROPS.split_boulder;
    boulder.visible = true;
    boulder.position.set(0, 0, -1.8);
    const bL = boulder.getObjectByName('Boulder_Left');
    const bR = boulder.getObjectByName('Boulder_Right');

    if (!inCave) {
      // Shot 9A: Sunrise cliff above clouds — falling, rising, bleeding fists striking granite!
      const p = smooth(u / 0.46);
      scene.background.setHex(0x4a2c24);
      scene.fog.color.setHex(0x5c3628); scene.fog.density = 0.020;
      hemiLight.color.setHex(0xffb478); hemiLight.groundColor.setHex(0x2e1e18); hemiLight.intensity = 0.72;
      keyLight.color.setHex(0xffa458); keyLight.intensity = 2.05; keyLight.position.set(6, 9, -8);
      gradePass.uniforms.uWarmth.value = 0.45;
      if (bL) { bL.position.set(-0.72, 1.4, 0); bL.rotation.set(0, 0, 0); }
      if (bR) { bR.position.set(0.72, 1.4, 0); bR.rotation.set(0, 0, 0); }

      // Rise from knee -> drive rhythmic strikes into granite boulder
      const rise = smooth(p / 0.35);
      const punch = Math.max(0, Math.sin(t * 7.0));
      hm.root.position.set(0, lerp(-0.9, 0, rise), 0.75);
      hm.root.rotation.y = Math.PI; // facing boulder!
      hm.legL.rotation.x = lerp(-1.3, -0.25, rise);
      hm.armR.rotation.x = -1.45 - punch * 0.35;
      hm.torso.rotation.y = punch * 0.25;
      camera.position.set(lerp(-3.4, -2.4, p), lerp(2.5, 3.2, p), lerp(3.4, 2.8, p));
      activeFocalTarget.set(0, 2.7, -0.5);
    } else {
      // Shot 9B: Fiery red cave — flaming fist strikes -> BOULDER SPLITS CLEANLY IN TWO!
      const p = smooth((u - 0.46) / 0.54);
      scene.background.setHex(0x1f0a06);
      scene.fog.color.setHex(0x2c0e06); scene.fog.density = 0.028;
      hemiLight.color.setHex(0xff8244); hemiLight.groundColor.setHex(0x240c06); hemiLight.intensity = 0.65;
      keyLight.color.setHex(0xff7832); keyLight.intensity = 2.15; keyLight.position.set(0, 10, 6);
      warmPoint.color.setHex(0xff5208); warmPoint.intensity = 10.5; warmPoint.position.set(0, 2.8, -0.6);
      gradePass.uniforms.uWarmth.value = 0.68;

      hm.root.position.set(0, 0, 0.85); hm.root.rotation.y = Math.PI;
      const splitT = clamp01((p - 0.58) / 0.32);
      const strikeEase = smooth((p - 0.44) / 0.14);
      hm.armR.rotation.x = lerp(-0.5, -1.65, strikeEase);
      hm.torso.rotation.y = lerp(-0.45, 0.35, strikeEase);

      // Fiery aura & blazing fist!
      fistFlameMesh.visible = true;
      fistFlameMesh.position.set(-0.8, 3.0, -0.35);
      fistFlameMesh.rotation.x = -Math.PI * 0.5;
      heroAuraMesh.visible = true;
      heroAuraMesh.position.set(0, 2.2, 0.85);
      heroAuraMat.uniforms.uPower.value = 0.85 + splitT * 0.45;

      // Cleave the two boulder halves apart + launch 16 granite fragments!
      if (bL) { bL.position.set(-0.72 - splitT * 1.45, 1.4 - splitT * 0.25, 0); bL.rotation.z = splitT * 0.48; }
      if (bR) { bR.position.set(0.72 + splitT * 1.45, 1.4 - splitT * 0.25, 0); bR.rotation.z = -splitT * 0.48; }
      for (const rs of REFS.sc9RockShards) {
        rs.visible = splitT > 0.01;
        if (rs.visible) {
          rs.position.set(rs.userData.vx * splitT, Math.max(0.2, 1.8 + rs.userData.vy * splitT - 9.0 * splitT * splitT), -1.4 + rs.userData.vz * splitT);
          rs.rotation.x = splitT * 8.0;
        }
      }
      // Wide dramatic orbit around splitting boulder & hero
      const orbitA = lerp(-0.65, 0.55, p);
      camera.position.set(Math.sin(orbitA) * 6.8, lerp(3.4, 4.1, p), Math.cos(orbitA) * 6.8 + 0.5);
      activeFocalTarget.set(0, 2.4, -0.6);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 10: WAR (Broken Estate Gates, Torn Banners, Hero Walks Forward Alone)
  // --------------------------------------------------------------------------
  else if (id === 10) {
    SETS[10].visible = true;
    scene.background.setHex(0x281010);
    scene.fog.color.setHex(0x3a1612); scene.fog.density = 0.025;
    hemiLight.color.setHex(0xd46854); hemiLight.groundColor.setHex(0x24100e); hemiLight.intensity = 0.68;
    keyLight.color.setHex(0xff8448); keyLight.intensity = 2.05; keyLight.position.set(-6, 12, 6);
    warmPoint.color.setHex(0xff4a12); warmPoint.intensity = 9.0; warmPoint.position.set(4.5, 3.2, -4.5);
    gradePass.uniforms.uWarmth.value = 0.58;
    windUniforms.uWindStrength.value = 1.25;
    updateParticles(REFS.sc10Ash, t, 'ash');

    PROPS.war_banner.visible = true; PROPS.war_banner.position.set(-4.8, 0, -6.5);
    PROPS.war_banner2.visible = true; PROPS.war_banner2.position.set(4.8, 0, -6.5);
    // Whistling arrows arcing overhead
    for (const a of REFS.sc10Arrows) {
      const f = (t * 0.9 + Math.abs(a.userData.x0) * 0.17) % 1;
      a.position.set(a.userData.x0, a.userData.y0 + Math.sin(f * Math.PI) * 2.2 - f * 2.8, lerp(a.userData.z0, 8.0, f));
    }

    // Enemy Captain leading charge in distance; fearful guards retreating past Hero!
    cap.root.visible = true; setCharFace(cap, 'captain_laugh');
    cap.root.position.set(0, 0, lerp(-14.5, -8.5, u));
    cap.armR.rotation.x = -1.6;
    g1.root.visible = true; setCharFace(g1, 'captain_horrified');
    g1.root.position.set(-3.2, 0, lerp(-2.5, 7.5, u)); // retreating back!
    g2.root.visible = true; setCharFace(g2, 'captain_horrified');
    g2.root.position.set(3.2, 0, lerp(-3.5, 6.5, u));

    // Hero walking forward calmly alone against the charging tide!
    hm.root.visible = true; setCharFace(hm, 'hero_calm');
    const step = Math.sin(t * 6.0);
    const hz = lerp(5.0, -1.0, u);
    hm.root.position.set(0, 0, hz); hm.root.rotation.y = Math.PI;
    hm.legL.rotation.x = step * 0.36; hm.legR.rotation.x = -step * 0.36;

    if (u < 0.45) {
      // Shot 10A: Wide army shot showing broken gates, banners, retreating guards
      const p = smooth(u / 0.45);
      camera.position.set(lerp(3.5, 1.8, p), 5.6, lerp(11.0, 9.2, p));
      activeFocalTarget.set(0, 2.8, -4.5);
    } else {
      // Shot 10B: Low heroic tracking behind Hero's wind-swept dark blue robe!
      camera.position.set(0.65, 2.25, hz + 4.4);
      activeFocalTarget.set(0, 2.95, hz - 5.5);
    }
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 11: THE BLADE BREAKS (Blade Foreground -> Bare-Hand Catch -> 2-Frame Flash -> SHATTER!)
  // --------------------------------------------------------------------------
  else if (id === 11) {
    SETS[11].visible = true;
    scene.background.setHex(0x0c070a);
    scene.fog.color.setHex(0x160a0c); scene.fog.density = 0.030;
    hemiLight.color.setHex(0x603838); hemiLight.groundColor.setHex(0x0e0808); hemiLight.intensity = 0.45;
    keyLight.color.setHex(0xff9244); keyLight.intensity = 2.2; keyLight.position.set(6, 9, 5);
    warmPoint.color.setHex(0xff5212); warmPoint.intensity = 10.0; warmPoint.position.set(-2.5, 3.0, -2.0);
    windUniforms.uWindStrength.value = 1.4;
    updateParticles(REFS.sc10Ash, t, 'embers');

    const [dStart, dEnd] = AUDIO_META.drops.blade;
    const preCatch = t < dStart;
    const holdingSilence = t >= dStart && t < dEnd;
    const afterShatter = t >= dEnd;
    const shT = afterShatter ? clamp01((t - dEnd) / 1.45) : 0;

    // 2-Frame Elseworld High-Contrast B&W Manga Impact Flash right when blade shatters!
    if (afterShatter && (t - dEnd) < 0.075) {
      gradePass.uniforms.uImpactFlash.value = 1.0;
    }

    hm.root.visible = true; setCharFace(hm, 'hero_calm');
    hm.root.position.set(0, 0, 1.5); hm.root.rotation.y = Math.PI;
    cap.root.visible = true; setCharFace(cap, afterShatter ? 'captain_horrified' : 'captain_laugh');
    cap.root.position.set(0, 0, -2.0);
    g1.root.visible = afterShatter; setCharFace(g1, 'captain_horrified');
    g1.root.position.set(-3.4, 0, 0.2); g1.root.rotation.y = 1.2;

    const sb = PROPS.shatter_blade;
    sb.visible = true;
    // Reset all 18 shards cleanly first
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
          // 18 jagged steel shards explode violently outward & clatter to ground!
          const a = idx * 2.39996;
          const spd = 4.2 + (idx % 5) * 1.4;
          o.position.set(
            col + Math.cos(a) * spd * shT,
            Math.max(-2.6, y0 + (2.5 + (idx % 4) * 1.1) * shT - 9.5 * shT * shT),
            Math.sin(a) * spd * shT,
          );
          o.rotation.set(shT * (8 + idx), shT * (6 + idx * 0.5), shT * 10);
        }
      }
    });

    if (preCatch) {
      const p = smooth((t - sc.start) / Math.max(0.1, dStart - sc.start));
      cap.armR.rotation.x = lerp(-2.6, -1.25, p);
      cap.armR.rotation.z = lerp(0.15, 0.45, p);
      sb.position.set(0.75, 3.25, -1.1);
      sb.rotation.set(lerp(-0.35, 1.38, p), -0.18, 0.14);
      hm.armL.rotation.x = lerp(-0.3, -1.55, p);
      hm.armL.rotation.z = 0.22;
      camera.position.set(2.5, 3.25, 0.75);
      activeFocalTarget.set(0.25, 3.05, -0.4);
    } else if (holdingSilence) {
      // Frozen slow-motion beat: Hero catches the blade bare-handed inches from his face!
      cap.armR.rotation.x = -1.25; cap.armR.rotation.z = 0.45;
      hm.armL.rotation.x = -1.60; hm.armL.rotation.z = 0.26;
      sb.position.set(0.55, 3.15, -0.35);
      sb.rotation.set(1.42, -0.18, 0.10);
      camera.position.set(2.15, 3.35, 1.45);
      activeFocalTarget.set(0.35, 3.15, 0.15);
    } else {
      // Snap shatter + shockwave ring + horrified Enemy Captain reaction!
      cap.armR.rotation.x = -1.0; cap.armR.rotation.z = 0.35;
      cap.torso.rotation.x = -0.18 * Math.exp(-shT * 3);
      hm.armL.rotation.x = -1.65; hm.armL.rotation.z = 0.26;
      sb.position.set(0.55, 3.15, -0.35);
      sb.rotation.set(1.42, -0.18, 0.10);
      REFS.sc11Shock.material.opacity = Math.max(0, 1.0 - shT * 1.4);
      REFS.sc11Shock.scale.setScalar(0.6 + shT * 6.5);
      const shake = Math.exp(-shT * 8.0) * 0.25;
      if (shT < 0.55) {
        camera.position.set(2.8 + Math.sin(t * 60) * shake, 3.25 + Math.cos(t * 55) * shake, 2.4);
        activeFocalTarget.set(0, 2.9, -0.3);
      } else {
        // Quick reaction cut to horrified Enemy Captain staring!
        camera.position.set(0.4, 3.85, 1.4);
        activeFocalTarget.set(0, 3.75, -2.0);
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
    scene.background.setHex(0x0b1628);
    scene.fog.color.setHex(0x0d1b30); scene.fog.density = 0.026;
    hemiLight.color.setHex(0x6496d4); hemiLight.groundColor.setHex(0x121824); hemiLight.intensity = 0.58;
    keyLight.color.setHex(0x88b8f2); keyLight.intensity = 1.25; keyLight.position.set(4, 8, -4);
    REFS.aptBulbMat.emissiveIntensity = 0.25;
    // Window flashes red/blue sirens & distant chaos!
    const siren = Math.sin(t * 12) > 0;
    REFS.aptWindowMat.emissive.setHex(siren ? 0x2662b8 : 0x8a2224);
    REFS.aptWindowMat.emissiveIntensity = 1.45;
    gradePass.uniforms.uWarmth.value = -0.32;

    const capProp = PROPS.game_capsule;
    capProp.visible = true;
    capProp.position.set(-1.2, 0, 0.2); capProp.rotation.y = Math.PI * 0.5;
    const lid = capProp.getObjectByName('Capsule_LidPivot');
    if (lid) lid.rotation.z = lerp(0.0, 1.28, smooth(u / 0.28));

    // Hero standing calm in torn hunter jacket with a live flame flickering in his open palm!
    hh.root.visible = true; setCharFace(hh, 'hero_calm');
    hh.root.position.set(0.8, 0, -0.5); hh.root.rotation.y = 0.2;
    hh.armR.rotation.x = -1.25; hh.armR.rotation.z = 0.12;
    const flameOn = smooth((u - 0.18) / 0.18);
    fistFlameMesh.visible = flameOn > 0.02;
    fistFlameMesh.position.set(1.75, 3.05, 0.45);
    fistFlameMesh.scale.setScalar(0.45 * flameOn);
    warmPoint.color.setHex(0xff7218); warmPoint.intensity = 6.5 * flameOn; warmPoint.position.set(1.75, 3.1, 0.55);

    // Subtle window vibration + tight palm close-up -> crisp pan toward window!
    const vib = u > 0.52 ? Math.sin(t * 48) * 0.04 : 0;
    if (u < 0.56) {
      const p = smooth(u / 0.56);
      camera.position.set(lerp(2.4, 2.1, p), lerp(3.4, 3.3, p), lerp(3.8, 2.75, p));
      activeFocalTarget.set(1.35, 3.15, 0.15);
    } else {
      const p = smooth((u - 0.56) / 0.44);
      camera.position.set(2.0 + vib, 3.6 + vib, 2.5);
      activeFocalTarget.set(lerp(1.35, 2.2, p), lerp(3.2, 4.35, p), lerp(0.1, -5.2, p));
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
    scene.background.setHex(0x0c1626);
    scene.fog.color.setHex(0x101c30); scene.fog.density = 0.020;
    hemiLight.color.setHex(0x5c8cc8); hemiLight.groundColor.setHex(0x161820); hemiLight.intensity = 0.58;
    keyLight.color.setHex(0x7cb2ec); keyLight.intensity = 1.45; keyLight.position.set(-7, 15, 8);
    updateParticles(REFS.sc13Ash, t, 'embers');

    PROPS.overturned_car.visible = true; PROPS.overturned_car.position.set(-5.8, 0.9, -4.5); PROPS.overturned_car.rotation.set(0.3, 0.5, 2.65);
    PROPS.overturned_car2.visible = true; PROPS.overturned_car2.position.set(6.2, 0.8, -1.5); PROPS.overturned_car2.rotation.set(-0.2, -0.7, -2.55);

    const [dStart, dEnd] = AUDIO_META.drops.strike;
    const preHit = t < dStart;
    const inhale = t >= dStart && t < dEnd;
    const hit = t >= dEnd;
    const hitT = hit ? clamp01((t - dEnd) / 1.8) : 0;

    // 2-Frame Elseworld B&W Manga Impact Flash on the blazing punch!
    if (hit && (t - dEnd) < 0.075) {
      gradePass.uniforms.uImpactFlash.value = 1.0;
    }

    // Fleeing companions + Former Leader trapped under monster's shadow!
    b1.root.visible = preHit; setCharFace(b1, 'captain_horrified');
    b1.root.position.set(-4.2 - u * 4, 0, 2.0 + u * 5);
    ld.root.visible = true; setCharFace(ld, 'captain_horrified');
    ld.root.position.set(2.4, -1.0, -1.2); ld.root.rotation.set(-0.45, -0.35, 0.25);

    // Towering Monster looming over street -> blasted flat by ONE blazing strike!
    mon.root.visible = true;
    if (!hit) {
      mon.root.position.set(0, 0, -5.8);
      if (mon.jaw) mon.jaw.rotation.x = 0.25 + Math.sin(t * 7) * 0.14;
      if (mon.armL) mon.armL.rotation.x = -0.85 + Math.sin(t * 3.5) * 0.18;
      if (mon.armR) mon.armR.rotation.x = -0.95 + Math.cos(t * 3.5) * 0.18;
    } else {
      const fall = easeOut(clamp01(hitT / 0.58));
      mon.root.position.set(0, lerp(0, 1.4, fall), lerp(-5.8, -10.2, fall));
      mon.root.rotation.x = lerp(0, -1.42, fall);
    }

    // Hero stepping calmly forward -> rushing in with BLAZING ORANGE FIST!
    hh.root.visible = true; setCharFace(hh, 'hero_calm');
    const rush = preHit ? smooth((t - sc.start) / Math.max(0.1, dStart - sc.start)) : 1.0;
    const hz = !hit ? lerp(6.4, -1.6, rush) : -2.6;
    hh.root.position.set(0, 0, hz); hh.root.rotation.y = Math.PI;
    hh.armR.rotation.x = inhale ? -0.45 : (hit ? -1.78 : -0.95);
    hh.torso.rotation.y = inhale ? -0.42 : (hit ? 0.36 : 0);

    // Fiery orange fist & shockwave cutting through cold blue street!
    fistFlameMesh.visible = true;
    const fScale = inhale ? 1.15 : (hit ? 2.1 * (1 - hitT * 0.5) : 0.75 + rush * 0.4);
    fistFlameMesh.position.set(-0.9, 3.05, hz - (hit ? 1.4 : 0.6));
    fistFlameMesh.rotation.x = -Math.PI * 0.5;
    fistFlameMesh.scale.setScalar(fScale);
    warmPoint.color.setHex(0xff5e10);
    warmPoint.intensity = inhale ? 11.0 : (hit ? 22.0 * (1 - hitT * 0.6) : 7.5);
    warmPoint.position.set(-0.6, 3.2, hz - 1.2);
    bloomPass.strength = hit ? (0.95 - hitT * 0.4) : 0.65;

    // Street shockwave ring + flying concrete debris on punch impact!
    REFS.sc13Shock.material.opacity = hit ? Math.max(0, 1.0 - hitT * 1.15) : 0;
    REFS.sc13Shock.scale.setScalar(1.0 + hitT * 12.5);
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

    // Extreme low angle behind Hero rushing forward -> damped shake on explosive impact!
    const shake = hit ? Math.exp(-hitT * 6.5) * 0.42 : 0;
    camera.position.set(
      lerp(1.4, 2.2, hit ? 1 : rush) + Math.sin(t * 62) * shake,
      lerp(1.65, 2.4, hit ? 1 : rush) + Math.cos(t * 58) * shake,
      hz + (hit ? 6.2 : 4.8),
    );
    activeFocalTarget.set(0, hit ? 3.2 : 4.2, -5.6);
    camera.lookAt(activeFocalTarget);
  }

  // --------------------------------------------------------------------------
  // SCENE 14: PAYBACK (Golden Sunset Backlight -> Leader Kneels -> Core -> Glowing Capsule End!)
  // --------------------------------------------------------------------------
  else {
    const endCapsule = (AUDIO_META.duration - t) < 2.65;
    if (!endCapsule) {
      // Shot 14A: Settling sunset dust, golden backlight god rays, Leader's low POV looking UP!
      SETS[14].visible = true;
      REFS.sc14Rays.visible = true;
      REFS.sc13Breach.visible = false;
      scene.background.setHex(0x3a2012);
      scene.fog.color.setHex(0x4a2816); scene.fog.density = 0.020;
      hemiLight.color.setHex(0xffc67c); hemiLight.groundColor.setHex(0x2c1a10); hemiLight.intensity = 0.78;
      keyLight.color.setHex(0xffb454); keyLight.intensity = 2.35; keyLight.position.set(0, 10, -12);
      warmPoint.color.setHex(0xffaa38); warmPoint.intensity = 8.5; warmPoint.position.set(0.7, 3.6, 0.6);
      gradePass.uniforms.uWarmth.value = 0.65;
      windUniforms.uWindStrength.value = 0.95;
      updateParticles(REFS.sc13Ash, t, 'ash');

      // Fallen towering beast in deep sunset background
      mon.root.visible = true;
      mon.root.position.set(0, 1.4, -10.5); mon.root.rotation.x = -1.42;

      // Kneeling trembling former leader looking UP in foreground left
      ld.root.visible = true; setCharFace(ld, 'captain_horrified');
      ld.root.position.set(-1.35, -0.88, 3.1); ld.root.rotation.y = 2.65;
      ld.legL.rotation.x = -1.45; ld.legR.rotation.x = -1.45;
      ld.head.rotation.x = -0.35;

      // Hero standing tall in golden sunset backlight lifting the pulsing monster core & smiling!
      hh.root.visible = true; setCharFace(hh, 'hero_payback');
      const p = smooth(u / 0.80);
      const turnAway = smooth((p - 0.72) / 0.25);
      hh.root.position.set(0, 0, 0.2 - turnAway * 1.4);
      hh.root.rotation.y = lerp(0.0, Math.PI - 0.25, turnAway);
      hh.armR.rotation.x = lerp(-0.5, -1.48, smooth(p / 0.45));

      const core = PROPS.monster_core;
      core.visible = true;
      core.position.set(lerp(0.85, 0.95, p), lerp(2.2, 3.65, smooth(p / 0.45)), lerp(0.85, 1.15, p) - turnAway * 1.4);
      core.rotation.y = t * 2.2;
      core.scale.setScalar(1.0 + Math.sin(t * 5.0) * 0.08);

      // Leader's low POV looking UP + slow upward tilt!
      camera.position.set(lerp(-0.4, 0.15, p), lerp(1.55, 2.35, p), lerp(4.65, 4.15, p));
      activeFocalTarget.set(0.1, lerp(3.35, 3.85, p), 0.2);
      camera.lookAt(activeFocalTarget);
    } else {
      // Shot 14B: Final chilling hard cut back home — dark apartment, capsule glowing blue again!
      SETS[4].visible = true;
      REFS.sc4Alley.visible = false;
      REFS.sc4Apt.visible = true;
      scene.background.setHex(0x060b14);
      scene.fog.color.setHex(0x070d18); scene.fog.density = 0.032;
      hemiLight.color.setHex(0x2c4874); hemiLight.groundColor.setHex(0x060910); hemiLight.intensity = 0.35;
      keyLight.color.setHex(0x4698ff); keyLight.intensity = 0.75; keyLight.position.set(0, 8, 2);
      REFS.aptBulbMat.emissiveIntensity = 0.05;
      REFS.aptWindowMat.emissive.setHex(0x0b1a30); REFS.aptWindowMat.emissiveIntensity = 0.7;

      const capProp = PROPS.game_capsule;
      capProp.visible = true;
      capProp.position.set(0.2, 0, 0.0); capProp.rotation.y = Math.PI * 0.5;
      const lid = capProp.getObjectByName('Capsule_LidPivot');
      if (lid) lid.rotation.z = 0.08;

      const endP = smooth((2.65 - (AUDIO_META.duration - t)) / 2.65);
      coldPoint.color.setHex(0x38d0ff);
      coldPoint.intensity = 4.0 + endP * 11.0 + Math.sin(t * 9) * 1.2;
      coldPoint.position.set(0.2, 1.8, 0.3);
      bloomPass.strength = 0.55 + endP * 0.55;
      gradePass.uniforms.uWarmth.value = -0.65;

      // Final slow ominous zoom straight onto the re-awakening glowing capsule!
      camera.position.set(lerp(2.2, 1.15, endP), lerp(3.4, 2.35, endP), lerp(5.4, 3.25, endP));
      activeFocalTarget.set(0.2, 1.15, 0.0);
      camera.lookAt(activeFocalTarget);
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

  // Hide captions during complete hard blackout
  if (gradePass.uniforms.uBlackFade.value > 0.85) return;

  const alpha = smooth((t - active.start) / 0.10) * smooth((active.end - t) / 0.12);
  if (alpha < 0.02) return;

  const text = active.text.toUpperCase();
  // Highlight dramatic punch phrases in warm gold; narration in crisp pure white
  const isQuote = /TRASH|TRY NOT TO DIE|DOG|DRUNKARD|SHAME|ONE STRIKE|SHATTERED|CARRY MY BAGS|YOU\.\.\. HOW/.test(text);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Auto-fit font size cleanly with >= 84px margin on both sides
  let fontSize = 68;
  ctx.font = `900 ${fontSize}px "DejaVu Sans", "Liberation Sans", Arial, sans-serif`;
  const maxW = W - 168;
  const measured = ctx.measureText(text).width;
  if (measured > maxW) {
    fontSize = Math.max(44, Math.floor(fontSize * (maxW / measured)));
    ctx.font = `900 ${fontSize}px "DejaVu Sans", "Liberation Sans", Arial, sans-serif`;
  }

  const cy = 1485;
  // Crisp soft shadow + thick ink outline (container-less, cinema-grade readability!)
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
// AUTOMATED CAMERA SIGHTLINE OCCLUSION AUDIT (Raycaster + Parent Visibility!)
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

  const rc = new THREE.Raycaster(origin, dir, 0.25, Math.max(0.3, targetDist - 0.95));
  rc.camera = camera;
  const hits = rc.intersectObjects(scene.children, true);
  for (const h of hits) {
    const o = h.object;
    if (!o.isMesh || !isWorldVisible(o)) continue;
    if (o.userData && o.userData.ignoreSightline) continue;
    if (o.material && o.material.transparent && o.material.opacity < 0.6) continue;
    const nm = o.name || '';
    if (activeSightIgnore.some((ig) => nm.includes(ig))) continue;
    // Ignore the focal subject itself (Hero, Leader, Captain, Monster, Capsule, Boulder, Mirror, Core)
    if (/Hero|Leader|Captain|Monster|Capsule|Boulder|Mirror|Core|Blade|Pack|Phone|Bully|Boss|Guard|Master/i.test(nm)) continue;
    return { clear: false, hit: nm || 'unnamed_mesh', dist: Number(h.distance.toFixed(2)), targetDist: Number(targetDist.toFixed(2)) };
  }
  return { clear: true, hit: null, dist: 0, targetDist: Number(targetDist.toFixed(2)) };
};

// ============================================================================
// DETERMINISTIC FRAME RENDERER + 27-PANEL GATE 2 PICKS
// ============================================================================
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
      ['Sc2a Cave Split Campfire', sc(2, 0.25)],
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
