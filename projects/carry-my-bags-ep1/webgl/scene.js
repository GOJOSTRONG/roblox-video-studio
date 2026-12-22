// ============================================================================
// 'Carry My Bags — Episode 1: The Mount Hua War' (172-177s | 16 Scenes | ~75 Cuts)
// Hybrid Elseworld 4-Pillar PBR + v5 Anime Power VFX Engine (Native 1080x1920)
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
  updateInstancedArmies,
} from './sets.js';

const W = 1080, H = 1920;
const params = new URLSearchParams(location.search);
const GLSCALE = Math.max(0.45, Math.min(1.0, parseFloat(params.get('glscale') || '1.0')));
const GL_W = Math.round(W * GLSCALE);
const GL_H = Math.round(H * GLSCALE);

const outCanvas = document.getElementById('out');
outCanvas.width = W; outCanvas.height = H;
const ctx = outCanvas.getContext('2d');

const glCanvas = document.createElement('canvas');
glCanvas.width = GL_W; glCanvas.height = GL_H;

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
scene.fog = new THREE.FogExp2(0x0b1018, 0.016);
const camera = new THREE.PerspectiveCamera(54, W / H, 0.1, 220);

const composer = new EffectComposer(renderer);
composer.setSize(GL_W, GL_H);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(Math.floor(GL_W * 0.35), Math.floor(GL_H * 0.35)), 0.30, 0.34, 0.92);
composer.addPass(bloomPass);
const gradePass = new ShaderPass(CinematicGradeAOShader);
gradePass.uniforms.uResolution.value.set(GL_W, GL_H);
composer.addPass(gradePass);
composer.addPass(new OutputPass());

// Live planar reflection target for Scene 04 Bronze Mirror!
const mirrorRT = new THREE.WebGLRenderTarget(512, 512, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat });
const mirrorCamera = new THREE.PerspectiveCamera(34, 1.0, 0.25, 45);
let needMirrorPass = false;

const hemiLight = new THREE.HemisphereLight(0x9ab8e0, 0x262a36, 0.88); scene.add(hemiLight);
const keyLight = new THREE.DirectionalLight(0xdceaff, 1.95);
keyLight.position.set(6, 15, 10); keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024); keyLight.shadow.camera.near = 1.0; keyLight.shadow.camera.far = 52;
const SBOX = 14;
keyLight.shadow.camera.left = -SBOX; keyLight.shadow.camera.right = SBOX;
keyLight.shadow.camera.top = SBOX; keyLight.shadow.camera.bottom = -SBOX;
keyLight.shadow.bias = -0.0008;
scene.add(keyLight); scene.add(keyLight.target);

const rimLight = new THREE.DirectionalLight(0x62c4ff, 1.15); rimLight.position.set(-7, 9, -9); scene.add(rimLight);
const warmPoint = new THREE.PointLight(0xff7824, 0.0, 28, 1.5); scene.add(warmPoint);
const coldPoint = new THREE.PointLight(0x38c2ff, 0.0, 28, 1.5); scene.add(coldPoint);
const accentPoint = new THREE.PointLight(0xffffff, 0.0, 24, 1.5); scene.add(accentPoint);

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
  if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
}

function applyWalkStride(rig, t, freq = 8.5, amp = 0.48, baseY = 0, lean = 0.08) {
  const s = Math.sin(t * freq);
  rig.legL.rotation.x = s * amp; rig.legR.rotation.x = -s * amp;
  rig.armL.rotation.x = -s * amp * 0.68; rig.armR.rotation.x = s * amp * 0.68;
  rig.root.position.y = baseY + Math.abs(s) * 0.08;
  rig.torso.rotation.x = lean + Math.abs(s) * 0.03;
  rig.torso.rotation.y = -s * 0.09; rig.head.rotation.y = s * 0.07;
}

function evalTwoFrameImpact(t, impactTime) {
  const fCur = Math.round(t * 30);
  const fImp = Math.ceil(impactTime * 30 - 1e-4);
  if (fCur === fImp) return 1.0;
  if (fCur === fImp + 1) return 2.0;
  return 0.0;
}

const texLoader = new THREE.TextureLoader();
const gltfLoader = new GLTFLoader();
const pbrLib = new PBRMaterialLibrary(texLoader);
const MODELS_BASE = '/projects/carry-my-bags-ep1/assets/models';
const FACES_BASE = '/projects/carry-my-bags-ep1/assets/textures/faces';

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
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d'); g.fillStyle = skinHex; g.fillRect(0, 0, 512, 512); g.drawImage(img, 0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.needsUpdate = true;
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
    else if (o.name.endsWith('_SashPivot')) parts.sashPivot = o;
  });
  return parts;
}

function setCharFace(parts, faceKey) {
  if (!parts || !parts.headMesh || !faceCache.has(faceKey) || parts._curFace === faceKey) return;
  parts._curFace = faceKey;
  parts.headMesh.material = parts.headMesh.material.clone();
  parts.headMesh.material.map = faceCache.get(faceKey);
  parts.headMesh.material.needsUpdate = true;
}

function resetPose(p) {
  if (!p) return;
  if (p.root.parent !== scene) scene.add(p.root);
  p.root.visible = false; p.root.position.set(0, 0, 0); p.root.rotation.set(0, 0, 0); p.root.scale.set(1, 1, 1);
  if (p.torso) { p.torso.position.set(0, p.torsoBaseY, 0); p.torso.rotation.set(0, 0, 0); }
  if (p.head) p.head.rotation.set(0, 0, 0);
  if (p.armL) p.armL.rotation.set(0, 0, 0);
  if (p.armR) p.armR.rotation.set(0, 0, 0);
  if (p.legL) p.legL.rotation.set(0, 0, 0);
  if (p.legR) p.legR.rotation.set(0, 0, 0);
  if (p.sashPivot) p.sashPivot.rotation.set(0, 0, 0);
}

function addContactShadow(parent, radius = 1.12) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)'); grad.addColorStop(0.65, 'rgba(0,0,0,0.28)'); grad.addColorStop(1, 'rgba(0,0,0,0.0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI * 0.5; m.position.y = 0.02; m.name = 'ContactShadow'; m.userData.ignoreSightline = true;
  parent.add(m);
  return m;
}

let AUDIO_META = null, SEG_MAP = {};
let SETS = null, SHADERS = [], REFS = {}, VFX_UPDATERS = [];
const CHARS = {}, PROPS = {};
const windUniforms = { uWindTime: { value: 0 }, uWindStrength: { value: 0.0 } };
let palmFlame1 = null, palmFlame2 = null;
let activeFocalTarget = new THREE.Vector3(0, 3.0, 0);
let activeSightIgnore = [];
const _tmpVec = new THREE.Vector3();

function attachWeaponToHand(prop, handNode, rx = 0, ry = 0, rz = 0, ox = 0, oy = 0, oz = 0) {
  if (!prop || !handNode) return;
  handNode.updateMatrixWorld(true);
  handNode.getWorldPosition(_tmpVec);
  prop.visible = true;
  prop.position.copy(_tmpVec).add(new THREE.Vector3(ox, oy, oz));
  prop.rotation.set(rx, ry, rz);
}

async function init() {
  try {
    const resp = await fetch('/projects/carry-my-bags-ep1/assets/audio/vo-words.json');
    AUDIO_META = await resp.json();
    SEG_MAP = {};
    for (const s of AUDIO_META.segments) SEG_MAP[s.id] = s;

    const faceNames = [
      'hero_tired', 'hero_stoic', 'hero_shock', 'hero_grit', 'hero_calm', 'hero_glow_eyes',
      'hero_cultivate', 'hero_closed', 'hero_flinch', 'hero_soften', 'hero_payback',
      'briggs_sneer', 'bully_mock', 'boss_sneer', 'guard_scowl',
      'disciple_mock', 'disciple_shock', 'general_laugh', 'general_horrified', 'general_blink',
      'master_wise', 'tom_smirk', 'tom_battle', 'soldier_fierce',
    ];
    const imgs = await Promise.all(faceNames.map(loadFaceImg));
    faceNames.forEach((fn, i) => faceCache.set(fn, makeSkinFaceTexture(imgs[i])));

    const built = buildAllSets(scene, texLoader, pbrLib);
    SETS = built.sets; SHADERS = built.animatedShaders; REFS = built.refs; VFX_UPDATERS = built.vfxUpdaters;

    const charList = [
      'hero_hunter', 'hero_mount_hua', 'master_tom', 'blade_general',
      'mount_hua_disciple', 'blade_soldier', 'hunter_leader', 'hunter_bully', 'employer_boss',
    ];
    const loadedChars = await Promise.all(charList.map(loadGLB));
    charList.forEach((k, i) => {
      const root = loadedChars[i];
      const sh = addContactShadow(root, 1.12);
      scene.add(root);
      CHARS[k] = getRigParts(root);
      CHARS[k].contactShadow = sh;
      root.visible = false;
    });
    for (const [clN, srcN] of [
      ['disc2', 'mount_hua_disciple'], ['disc3', 'mount_hua_disciple'],
      ['sol2', 'blade_soldier'], ['sol3', 'blade_soldier'], ['bully2', 'hunter_bully'],
    ]) {
      const cl = CHARS[srcN].root.clone(true);
      scene.add(cl); CHARS[clN] = getRigParts(cl); cl.visible = false;
    }

    CHARS.hero_mount_hua.root.traverse((o) => {
      if (o.isMesh && (o.name.includes('Cloth') || o.name.includes('SashRibbon'))) applyClothWind(o, windUniforms);
    });
    CHARS.master_tom.root.traverse((o) => {
      if (o.isMesh && o.name.includes('Cloth')) applyClothWind(o, windUniforms);
    });
    CHARS.blade_general.root.traverse((o) => {
      if (o.isMesh && o.name.includes('ClothCape')) applyClothWind(o, windUniforms);
    });

    const propList = [
      'heavy_pack', 'game_capsule', 'bronze_mirror', 'mount_hua_sword', 'wooden_sword',
      'tom_sabre', 'shatter_blade', 'split_boulder', 'war_banner_hua', 'war_banner_blade', 'phone_cam',
    ];
    const loadedProps = await Promise.all(propList.map(loadGLB));
    propList.forEach((k, i) => { scene.add(loadedProps[i]); loadedProps[i].visible = false; PROPS[k] = loadedProps[i]; });

    const canvasMat = pbrLib.get('pack_canvas', 2, 2, { nrm: 1.0, ao: 0.7 });
    PROPS.heavy_pack.traverse((o) => { if (o.isMesh && o.name === 'Body') o.material = canvasMat; });
    const capSteelMat = pbrLib.get('capsule_steel', 2, 2, { nrm: 0.85, roughness: 0.56, metalness: 0.62 });
    PROPS.game_capsule.traverse((o) => {
      if (o.isMesh && o.name === 'Base') o.material = capSteelMat;
      if (o.isMesh && o.name.includes('LidGlass')) {
        o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.20; o.material.depthWrite = false;
      }
      if (o.isMesh && (o.name.includes('Glow') || o.name.includes('Gasket'))) o.material = o.material.clone();
    });

    // Attach live planar RenderTarget disc onto BronzeMirror!
    const discGeo = new THREE.CircleGeometry(0.90, 32);
    const uvAttr = discGeo.attributes.uv;
    for (let i = 0; i < uvAttr.count; i++) uvAttr.setX(i, 1.0 - uvAttr.getX(i));
    const mirDisc = new THREE.Mesh(discGeo, new THREE.MeshBasicMaterial({ map: mirrorRT.texture, color: 0xf4e4c4 }));
    mirDisc.position.set(0.0, 2.86, 0.03); mirDisc.name = 'MirrorLiveSurface';
    PROPS.bronze_mirror.add(mirDisc);

    // Clone banners for flanking pairs
    for (const [k, src] of [['war_banner_hua2', 'war_banner_hua'], ['war_banner_blade2', 'war_banner_blade'], ['phone_cam2', 'phone_cam'], ['blade_sword2', 'mount_hua_sword']]) {
      PROPS[k] = PROPS[src].clone(true); scene.add(PROPS[k]); PROPS[k].visible = false;
    }
    for (const bk of ['war_banner_hua', 'war_banner_hua2', 'war_banner_blade', 'war_banner_blade2']) {
      PROPS[bk].traverse((o) => { if (o.isMesh && o.name.includes('ClothBanner')) applyClothWind(o, windUniforms); });
    }

    // Sculpted palm/fist flames
    const pfMat = createFlameAuraMaterial(0xfff0a8, 0xff5a14); SHADERS.push(pfMat);
    palmFlame1 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.34, 1.05, 16, 8, true), pfMat);
    palmFlame2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.22, 0.72, 14, 6, true), pfMat);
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

function setCapsuleGlow(capProp, intensity) {
  capProp.traverse((o) => {
    if (o.isMesh && (o.name.includes('Glow') || o.name.includes('Gasket')) && o.material.emissiveIntensity !== undefined) {
      o.material.emissiveIntensity = intensity;
    }
  });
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
  activeSightIgnore = []; needMirrorPass = false;
  setCamFOV(54); camera.up.set(0, 1, 0); camera.rotation.set(0, 0, 0);
  if (REFS.sc7SysPanel) REFS.sc7SysPanel.visible = false;
  if (REFS.sc8CultAura) REFS.sc8CultAura.group.visible = false;
  if (REFS.sc8SwordArc) REFS.sc8SwordArc.visible = false;
  if (REFS.sc8RockShards) REFS.sc8RockShards.forEach((r) => { r.visible = false; });
  if (REFS.warGaryAura) REFS.warGaryAura.group.visible = false;
  if (REFS.warTomAura) REFS.warTomAura.group.visible = false;
  if (REFS.warHuaArc) REFS.warHuaArc.visible = false;
  if (REFS.warTomArc) REFS.warTomArc.visible = false;
  if (REFS.warShock) REFS.warShock.material.opacity = 0;
  if (REFS.warSparkHalo) REFS.warSparkHalo.material.opacity = 0;
  if (REFS.sc15DawnRays) REFS.sc15DawnRays.visible = false;
  if (REFS.sc15SysPanel) REFS.sc15SysPanel.visible = false;
  if (REFS.sc15Portal) REFS.sc15Portal.visible = false;
  if (REFS.sc16SysPanel) REFS.sc16SysPanel.visible = false;
  if (REFS.sc4Vortex) REFS.sc4Vortex.visible = false;
}

// ============================================================================
// 16-SCENE EXPANDED TIMELINE (100% PURE FUNCTION OF ABSOLUTE TIME `t`!)
// ============================================================================
function applyTimeline(t) {
  hideEverything();
  const sc = getSceneAt(t);
  const { id, u } = sc;

  for (const m of SHADERS) { if (m.uniforms && m.uniforms.uTime) m.uniforms.uTime.value = t; }
  gradePass.uniforms.uTime.value = t;
  windUniforms.uWindTime.value = t;

  const hh = CHARS.hero_hunter, hm = CHARS.hero_mount_hua, tom = CHARS.master_tom;
  const gen = CHARS.blade_general, d1 = CHARS.mount_hua_disciple, d2 = CHARS.disc2, d3 = CHARS.disc3;
  const s1 = CHARS.blade_soldier, s2 = CHARS.sol2, s3 = CHARS.sol3;
  const ld = CHARS.hunter_leader, b1 = CHARS.hunter_bully, b2 = CHARS.bully2, boss = CHARS.employer_boss;

  // ==========================================================================
  // SC 01: "In this world, I was the weakest..." — Puddle + Briggs Pack Throw
  // ==========================================================================
  if (id === 1) {
    SETS[1].visible = true;
    scene.background.setHex(0x0d1726); scene.fog.color.setHex(0x0e192a); scene.fog.density = 0.018;
    hemiLight.color.setHex(0x88b4e0); hemiLight.groundColor.setHex(0x1c2432); hemiLight.intensity = 0.90;
    keyLight.color.setHex(0xc4deff); keyLight.intensity = 1.95; keyLight.position.set(5, 14, 10);
    rimLight.color.setHex(0x42c2ff); rimLight.intensity = 1.45; rimLight.position.set(0, 7, -9);
    coldPoint.color.setHex(0x3ab8f5); coldPoint.intensity = 5.4; coldPoint.position.set(0, 4.4, -4.2);
    gradePass.uniforms.uWarmth.value = -0.40;
    updateParticles(REFS.sc1Mist, t, 'drift');

    const sB = seg('e1_s01_briggs');
    const throwT = sB.end - 1.85;
    const hitT = throwT + 0.38;

    hh.root.visible = true; hh.root.position.set(0, 0, 2.55);
    ld.root.visible = true; ld.root.position.set(2.55, 0, -0.55); ld.root.rotation.y = -0.42;
    b1.root.visible = true; setCharFace(b1, 'bully_mock'); b1.root.position.set(-2.90, 0, -1.20); b1.root.rotation.y = 0.52;
    const bag = PROPS.heavy_pack; bag.visible = true; bag.scale.setScalar(0.84);
    REFS.sc1Puddle.uniforms.uSplashAge.value = t >= 0.30 ? (t - 0.30) : -1.0;

    if (t < throwT) {
      setCharFace(hh, 'hero_tired'); setCharFace(ld, 'briggs_sneer');
      const tiltU = snapInOut(t, 0.35, 0.65);
      const windU = snapInOut(t, throwT - 0.50, 0.42);
      ld.torso.rotation.y = -0.50 * windU; ld.armR.rotation.x = lerp(-0.55, -2.55, windU);
      bag.position.set(lerp(1.75, 2.25, windU), lerp(2.10, 4.05, windU), lerp(0.55, -0.15, windU));
      camera.position.set(lerp(0.85, 1.10, tiltU), lerp(1.45, 2.75, tiltU), lerp(6.20, 10.40, tiltU));
      activeFocalTarget.set(lerp(2.20, 1.20, tiltU), lerp(0.35, 3.60, tiltU), lerp(0.35, 0.10, tiltU));
      accentPoint.color.setHex(0xd8ecff); accentPoint.intensity = 2.8 * tiltU; accentPoint.position.set(2.4, 4.8, 3.2);
    } else {
      const flyU = clamp01((t - throwT) / 0.38);
      const caught = t >= hitT;
      const dtC = Math.max(0, t - hitT);
      ld.torso.rotation.y = lerp(-0.50, 0.32, easeOut(flyU)); ld.armR.rotation.x = lerp(-2.55, -0.40, easeOut(flyU));
      setCharFace(ld, caught ? 'bully_mock' : 'briggs_sneer');
      if (!caught) {
        setCharFace(hh, 'hero_shock');
        hh.armL.rotation.x = -1.25; hh.armR.rotation.x = -1.25;
        bag.position.set(lerp(2.20, 0.0, flyU), lerp(3.95, 2.38, flyU) + 3.6 * flyU * (1 - flyU), lerp(-0.15, 3.45, flyU));
        bag.rotation.set(flyU * 3.4, 0, 0);
      } else {
        const hingeU = Math.sin(clamp01(dtC / 0.34) * Math.PI);
        setCharFace(hh, dtC < 0.45 ? 'hero_flinch' : 'hero_stoic');
        hh.torso.rotation.x = 0.08 + hingeU * 0.22;
        hh.armL.rotation.x = -1.20; hh.armL.rotation.z = -0.22;
        hh.armR.rotation.x = -1.20; hh.armR.rotation.z = 0.22;
        bag.position.set(0.0, 2.32 - hingeU * 0.16, 3.45); bag.rotation.set(0.14 + hingeU * 0.10, 0, 0);
      }
      camera.position.set(0.0, 3.55, lerp(9.80, 7.60, snapInOut(t, hitT + 0.5, 1.5)));
      activeFocalTarget.set(0.0, 3.20, 2.25);
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 02: Fired By Guild Employer
  // ==========================================================================
  else if (id === 2) {
    SETS[2].visible = true;
    scene.background.setHex(0xd6dce4); scene.fog.color.setHex(0xd6dce4); scene.fog.density = 0.011;
    hemiLight.color.setHex(0xf4f7fc); hemiLight.groundColor.setHex(0xa2aab8); hemiLight.intensity = 1.06;
    keyLight.color.setHex(0xffffff); keyLight.intensity = 1.85; keyLight.position.set(2, 16, 8);
    gradePass.uniforms.uWarmth.value = -0.14;

    const flingT = sc.start + 1.65;
    const flingU = snap(t, flingT, 0.26);
    const buckleU = snapInOut(t, flingT + 0.65, 0.42);
    boss.root.visible = true; setCharFace(boss, 'boss_sneer'); boss.root.position.set(0, 0, -2.55);
    boss.armR.rotation.x = lerp(-1.55, -0.55, flingU);
    b1.root.visible = true; setCharFace(b1, 'bully_mock'); b1.root.position.set(-3.1, 0, -0.4); b1.root.rotation.y = 0.65;
    b2.root.visible = true; setCharFace(b2, 'bully_mock'); b2.root.position.set(3.2, 0, -0.4); b2.root.rotation.y = -0.65;
    hh.root.visible = true; setCharFace(hh, buckleU > 0.3 ? 'hero_stoic' : 'hero_shock');
    hh.root.position.set(0, lerp(0, -0.88, buckleU), 1.55);
    hh.legL.rotation.x = lerp(0, -1.45, buckleU); hh.legR.rotation.x = lerp(0, -1.35, buckleU);
    hh.torso.rotation.x = lerp(0.04, 0.38, buckleU); hh.head.rotation.x = lerp(0, 0.28, buckleU);

    for (const c of REFS.sc2Coins) {
      const cp = clamp01((t - (flingT + c.userData.delay)) / 0.65);
      c.position.set(lerp(0, c.userData.sx, cp), cp < 0.4 ? lerp(1.6, 0.04, easeIn(cp / 0.4)) : 0.04, lerp(-1.1, c.userData.sz, cp));
    }
    if (u < 0.48) { camera.position.set(1.2, 5.2, 10.4); activeFocalTarget.set(0, 2.8, -0.4); }
    else { camera.position.set(0, 7.2, 9.4); activeFocalTarget.set(0, 2.0, 0.6); }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 03: Rainy Alley Capsule -> Lid Slam -> Overhead Ink Pull -> 750ms Silence
  // ==========================================================================
  else if (id === 3) {
    const sSlam = seg('e1_s03_slam');
    const [dStart] = AUDIO_META.drops.pull;
    const capProp = PROPS.game_capsule;
    const lid = capProp.getObjectByName('Capsule_LidPivot');

    if (t < sSlam.start - 2.60) {
      // 03A: Rainy alley finding capsule
      SETS[3].visible = true; REFS.sc3Alley.visible = true; REFS.sc3Apt.visible = false;
      scene.background.setHex(0x0d1726); scene.fog.color.setHex(0x0e192a); scene.fog.density = 0.020;
      hemiLight.color.setHex(0x76a2d6); hemiLight.intensity = 0.88; keyLight.color.setHex(0x9ac6fa); keyLight.intensity = 1.80;
      coldPoint.color.setHex(0x3ed0ff); coldPoint.intensity = 6.2; coldPoint.position.set(1.2, 2.2, -1.6);
      updateParticles(REFS.sc3Rain, t, 'rain');
      capProp.visible = true; capProp.scale.setScalar(0.86); capProp.position.set(1.1, 0, -2.2); capProp.rotation.y = 0.42;
      if (lid) { lid.visible = true; lid.rotation.z = 0; }
      setCapsuleGlow(capProp, 0.90);
      const wu = segU(t, sc.start, sSlam.start - 2.80);
      hh.root.visible = true; setCharFace(hh, 'hero_tired');
      hh.root.position.set(-1.95, 0, lerp(5.2, 0.9, easeOut(wu))); hh.root.rotation.y = Math.PI - 0.55;
      if (wu < 0.95) applyWalkStride(hh, t, 8.6, 0.45, 0, 0.14);
      camera.position.set(lerp(3.0, 2.0, wu), 3.7, lerp(8.0, 6.0, wu)); activeFocalTarget.set(0.2, 1.9, -1.0);
      camera.lookAt(activeFocalTarget);
    } else if (t < sSlam.start + 1.50) {
      // 03B: Inside raised hollow-lid capsule in dim apartment -> lid slams shut cleanly over Gary!
      SETS[3].visible = true; REFS.sc3Alley.visible = false; REFS.sc3Apt.visible = true;
      scene.background.setHex(0x0b1220); scene.fog.color.setHex(0x0b1220); scene.fog.density = 0.022;
      hemiLight.color.setHex(0x6e94c2); hemiLight.intensity = 0.80; keyLight.color.setHex(0xb4d8ff); keyLight.intensity = 1.45;
      REFS.aptBulbMat.emissiveIntensity = 0.35; REFS.aptWindowMat.emissive.setHex(0x122846);
      coldPoint.color.setHex(0x3ac8ff); coldPoint.intensity = 4.2; coldPoint.position.set(0, 3.2, -0.4);
      capProp.visible = true; capProp.position.set(0, 0, 0); capProp.rotation.set(0, 0, 0); setCapsuleGlow(capProp, 0.95);
      const closeU = snapIn(t, sSlam.start + 0.05, 0.32);
      if (lid) { lid.visible = true; lid.rotation.z = lerp(1.28, 0.0, closeU); }
      capProp.add(hh.root); hh.root.visible = true; if (hh.contactShadow) hh.contactShadow.visible = false;
      setCharFace(hh, t >= sSlam.start + 0.20 ? 'hero_shock' : 'hero_closed');
      hh.root.scale.setScalar(0.80); hh.root.position.set(0.0, 1.70, 2.24); hh.root.rotation.set(-Math.PI * 0.5, 0, 0);
      hh.armL.rotation.z = -0.10; hh.armR.rotation.z = 0.10;
      camera.position.set(2.40, 6.45, 0.55); activeFocalTarget.set(0.0, 1.80, -0.85);
      camera.lookAt(activeFocalTarget);
      activeSightIgnore = ['GameCapsule', 'Lid', 'Wall_', 'Base', 'Glow', 'HeroHunter'];
    } else {
      // 03C: Overhead ink plunge into 750ms blackout silence!
      SETS[4].visible = true;
      scene.background.setHex(0x040914); scene.fog.color.setHex(0x040914); scene.fog.density = 0.010;
      hemiLight.color.setHex(0x88d0ff); hemiLight.intensity = 0.90; keyLight.color.setHex(0xb4ebff); keyLight.intensity = 1.65;
      coldPoint.color.setHex(0x42d2ff); coldPoint.intensity = 6.2; coldPoint.position.set(0, 4.5, -0.8);
      updateParticles(REFS.sc4Shards, t, 'sparks');
      const pPull = segU(t, sSlam.start + 1.50, dStart - 0.04);
      REFS.sc4InkMat.uniforms.uProgress.value = pPull;
      capProp.visible = pPull < 0.72; capProp.position.set(0, 0, 0); if (lid) lid.visible = false;
      capProp.add(hh.root); hh.root.visible = pPull < 0.82; if (hh.contactShadow) hh.contactShadow.visible = false;
      setCharFace(hh, 'hero_shock'); hh.root.scale.setScalar(0.80); hh.root.position.set(0, 1.70, 2.24); hh.root.rotation.set(-Math.PI * 0.5, 0, 0);
      camera.position.set(0, lerp(10.5, 6.0, easeOut(pPull)), -0.80);
      camera.rotation.set(-Math.PI * 0.5, 0, easeIn(pPull) * Math.PI * 1.45);
      if (t >= dStart - 0.24) gradePass.uniforms.uBlackFade.value = smooth((t - (dStart - 0.24)) / 0.20);
      if (t >= dStart - 0.015) gradePass.uniforms.uBlackFade.value = 1.0;
      activeSightIgnore = ['GameCapsule', 'Wall_', 'Base', 'Glow', 'HeroHunter'];
    }
  }

  // ==========================================================================
  // SC 04: Mount Hua Crimson Silk Wake-Up + LIVE Bronze Mirror (Third Prince Liu!)
  // ==========================================================================
  else if (id === 4) {
    SETS[5].visible = true;
    scene.background.setHex(0x362416); scene.fog.color.setHex(0x442c1a); scene.fog.density = 0.015;
    hemiLight.color.setHex(0xffebb8); hemiLight.groundColor.setHex(0x523420); hemiLight.intensity = 0.96;
    keyLight.color.setHex(0xffd688); keyLight.intensity = 2.15; keyLight.position.set(9, 11, 5);
    warmPoint.color.setHex(0xffc266); warmPoint.intensity = 6.2; warmPoint.position.set(3.4, 4.4, 0.6);
    gradePass.uniforms.uWarmth.value = 0.44;
    updateParticles(REFS.sc5Dust, t, 'drift');

    const sLiu = seg('e1_s04_liu');
    hm.root.visible = true;
    PROPS.bronze_mirror.visible = true;

    if (t < sLiu.start - 1.25) {
      // 04A: Gasp awake in crimson silk bed
      gradePass.uniforms.uBlurAmount.value = Math.max(0, 0.80 * (1.0 - snap(t, sc.start, 0.55)));
      const riseU = snap(t, sc.start + 0.25, 0.48);
      setCharFace(hm, t >= sc.start + 0.18 ? 'hero_shock' : 'hero_closed');
      hm.root.position.set(-0.4, 0.05, -0.8); hm.legL.rotation.x = -1.48; hm.legR.rotation.x = -1.48;
      hm.torso.rotation.x = lerp(-1.08, 0.08, riseU); hm.armL.rotation.x = lerp(-0.1, -0.58, riseU); hm.armR.rotation.x = lerp(-0.1, -0.58, riseU);
      PROPS.bronze_mirror.position.set(2.35, 0, 1.05); PROPS.bronze_mirror.rotation.y = -0.92;
      camera.position.set(lerp(0.2, 1.5, riseU), lerp(3.6, 4.2, riseU), lerp(5.4, 8.6, riseU));
      activeFocalTarget.set(-0.4, 3.2, -0.8);
    } else {
      // 04B: Unobstructed LIVE REAL PLANAR REFLECTION in Bronze Mirror showing Third Prince Liu!
      needMirrorPass = true; setCamFOV(42);
      const touchU = snapInOut(t, sLiu.start - 0.80, 0.40) * (1 - snapInOut(t, sLiu.start + 1.20, 0.40));
      setCharFace(hm, t >= sLiu.start + 1.60 ? 'hero_soften' : 'hero_shock');
      PROPS.bronze_mirror.position.set(0.95, 0, 0.85); PROPS.bronze_mirror.rotation.y = -0.34;
      hm.root.position.set(-2.25, 0, 2.85); hm.root.rotation.y = 2.13;
      hm.armR.rotation.x = lerp(-0.18, -1.28, touchU); hm.armR.rotation.z = -0.28 * touchU;
      accentPoint.color.setHex(0xffe0a8); accentPoint.intensity = 7.5; accentPoint.position.set(-0.6, 4.6, 2.2);
      camera.position.set(0.28, 3.26, 5.20); activeFocalTarget.set(0.92, 2.86, 0.85);
      activeSightIgnore = ['BronzeMirror', 'MirrorLiveSurface', 'HeroMountHua'];
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 05: Mount Hua White-Jade Courtyard — Shoved & Mocked "Drunkard Bastard"
  // ==========================================================================
  else if (id === 5) {
    SETS[6].visible = true;
    scene.background.setHex(0x96a6bc); scene.fog.color.setHex(0xa2b2c8); scene.fog.density = 0.013;
    hemiLight.color.setHex(0xe2ecf8); hemiLight.groundColor.setHex(0x5e626c); hemiLight.intensity = 1.12;
    keyLight.color.setHex(0xfff2dc); keyLight.intensity = 1.75; keyLight.position.set(-4, 15, 9);
    updateParticles(REFS.sc6Petals, t, 'petals');

    const shoveT = sc.start + 1.40;
    const shoveU = snap(t, shoveT, 0.24);
    const mockU = snapInOut(t, kw('bastard1', sc.start + 4.0), 0.35);

    d1.root.visible = true; setCharFace(d1, 'disciple_mock'); d1.root.position.set(lerp(2.2, 1.05, snap(t, sc.start, 1.2)), 0, -0.8); d1.root.rotation.y = -0.52;
    d1.armR.rotation.x = lerp(-0.25, -1.55, shoveU);
    d2.root.visible = true; setCharFace(d2, 'disciple_mock'); d2.root.position.set(-3.2, 0, -2.6); d2.root.rotation.y = 0.42; d2.head.rotation.x = -0.14 * mockU + Math.sin(t * 14) * 0.06;
    d3.root.visible = true; setCharFace(d3, 'guard_scowl'); d3.root.position.set(3.4, 0, -2.8); d3.root.rotation.y = -0.45;

    hm.root.visible = true; setCharFace(hm, (t >= shoveT && t < shoveT + 0.55) ? 'hero_flinch' : 'hero_stoic');
    hm.root.position.set(-1.15 - shoveU * 0.65, 0, 0.75 + shoveU * 1.15); hm.root.rotation.y = 0.32;
    const sway = t >= shoveT && t < shoveT + 0.6 ? Math.sin(clamp01((t - shoveT) / 0.6) * Math.PI) : 0;
    hm.torso.rotation.z = sway * 0.32; hm.head.rotation.x = mockU * 0.24;

    if (u < 0.52) { camera.position.set(0.4, 3.6, 9.6); activeFocalTarget.set(-0.4, 3.0, 0.2); }
    else { camera.position.set(-1.4, 3.7, lerp(8.4, 6.8, (u - 0.52) / 0.48)); activeFocalTarget.set(-1.7, 3.6, 1.8); }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 06: Moonlit Cliff Pond — Crimson LOCKED System Panel!
  // ==========================================================================
  else if (id === 6) {
    SETS[7].visible = true; REFS.sc7Shrine.visible = false;
    scene.background.setHex(0x091120); scene.fog.color.setHex(0x0b1526); scene.fog.density = 0.016;
    hemiLight.color.setHex(0x749ed8); hemiLight.groundColor.setHex(0x141c2a); hemiLight.intensity = 0.82;
    keyLight.color.setHex(0xb4d2ff); keyLight.intensity = 1.50; keyLight.position.set(-5, 14, 6);
    updateParticles(REFS.sc7Petals, t, 'petals');

    const popU = snap(t, sc.start + 0.40, 0.22);
    const tap1 = pulse(t, kw('locked', sc.start + 2.8), 0.14);
    const tap2 = pulse(t, kw('locked', sc.start + 2.8) + 1.4, 0.14);
    const redP = Math.max(tap1, tap2);
    REFS.sc7SysPanel.visible = popU > 0.02;
    REFS.sc7SysPanel.scale.setScalar(0.88 * popU);
    REFS.sc7SysPanel.position.set(1.55, 3.55, 1.45); REFS.sc7SysPanel.rotation.y = -0.30;
    REFS.sc7SysMat.uniforms.uGlitch.value = 0.22 + redP * 1.15;
    REFS.sc7SysMat.uniforms.uFlash.value = redP * 0.85;
    REFS.sc7PondMat.uniforms.uRedGlow.value = 0.30 + redP * 0.70;
    warmPoint.color.setHex(0xff242c); warmPoint.intensity = 4.2 + redP * 6.5; warmPoint.position.set(1.4, 3.5, 2.0);

    hm.root.visible = true; setCharFace(hm, u > 0.72 ? 'hero_grit' : 'hero_shock');
    hm.root.position.set(-0.68, 0, 0.35); hm.root.rotation.y = 0.28;
    hm.armR.rotation.x = -(0.65 + redP * 0.75); hm.armR.rotation.z = 0.32;

    if (u < 0.55) { camera.position.set(-2.30, 3.65, 8.80); activeFocalTarget.set(0.30, 3.35, 0.40); }
    else { camera.position.set(1.75, 3.70, 7.60); activeFocalTarget.set(0.20, 3.45, 0.45); }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 07: Meeting Eccentric Master Tom at Forgotten Plum-Blossom Shrine!
  // ==========================================================================
  else if (id === 7) {
    SETS[7].visible = true; REFS.sc7Shrine.visible = true;
    scene.background.setHex(0x0c1428); scene.fog.color.setHex(0x121d34); scene.fog.density = 0.015;
    hemiLight.color.setHex(0x88b0e2); hemiLight.groundColor.setHex(0x1c1c28); hemiLight.intensity = 0.86;
    keyLight.color.setHex(0xc8deff); keyLight.intensity = 1.65; keyLight.position.set(-5, 14, 8);
    warmPoint.color.setHex(0xffaa44); warmPoint.intensity = 7.5; warmPoint.position.set(0, 5.2, -3.5);
    updateParticles(REFS.sc7Petals, t, 'petals');

    const sT2 = seg('e1_s07_tom2');
    const flickT = sT2.start + 0.75;
    const catchT = kw('caught', flickT + 0.42);
    const wSword = PROPS.wooden_sword; wSword.visible = true;

    tom.root.visible = true; tom.root.position.set(0.2, 0.72, -3.8); tom.root.rotation.y = 0.08;
    setCharFace(tom, t >= catchT + 0.50 ? 'tom_smirk' : 'master_wise');
    hm.root.visible = true; hm.root.position.set(0.0, 0, 2.2); hm.root.rotation.y = Math.PI;
    setCharFace(hm, t >= catchT ? 'hero_calm' : 'hero_stoic');

    if (t < flickT) {
      // 07A: Gary climbs to moonlit plum shrine, sees eccentric red-robed Master Tom!
      const walkU = segU(t, sc.start, flickT - 0.5);
      hm.root.position.set(0, 0, lerp(5.8, 2.2, easeOut(walkU)));
      if (walkU < 0.96) applyWalkStride(hm, t, 7.6, 0.44, 0);
      tom.armR.rotation.x = -0.65;
      attachWeaponToHand(wSword, tom.handR, 0.25, 0, 0.4, 0, 0.1, 0.1);
      camera.position.set(3.4, 3.8, 7.6); activeFocalTarget.set(0.1, 3.2, -1.8);
    } else if (t < catchT) {
      // 07B: Master Tom flicks wooden sword straight across the shrine toward Gary's heart!
      const flyU = segU(t, flickT, catchT);
      tom.armR.rotation.x = lerp(-0.65, -1.55, easeOut(flyU));
      hm.armR.rotation.x = lerp(-0.2, -1.48, easeOut(flyU));
      wSword.position.set(lerp(1.1, 0.85, flyU), lerp(3.4, 3.25, flyU) + Math.sin(flyU * Math.PI) * 0.4, lerp(-3.1, 1.35, flyU));
      wSword.rotation.set(Math.PI * 0.5, 0, flyU * 6.28);
      camera.position.set(4.8, 3.6, 1.2); activeFocalTarget.set(0.2, 3.2, -0.6);
    } else {
      // 07C: Caught hilt cold in Gary's hand -> Master Tom's legendary amused smirk!
      hm.armR.rotation.x = -1.42; hm.armR.rotation.z = -0.10;
      attachWeaponToHand(wSword, hm.handR, -0.35, 0.2, 0.15, 0, 0.1, -0.2);
      tom.armL.rotation.x = -0.72; tom.armL.rotation.z = -0.35;
      tom.armR.rotation.x = -0.72; tom.armR.rotation.z = 0.35;
      if (t < catchT + 1.8) {
        camera.position.set(3.2, 3.8, -1.2); activeFocalTarget.set(0.0, 3.5, 1.8);
      } else {
        // Position camera cleanly in front of Gary's plane (z=0.35) with full headroom for Tom's topknot & smirk!
        camera.position.set(-1.35, 4.70, 0.35); activeFocalTarget.set(0.2, 4.68, -3.8);
      }
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 08: CULTIVATION TRAINING — Spinning Golden Meridian Rings & Qi Awakening!
  // ==========================================================================
  else if (id === 8) {
    SETS[8].visible = true;
    scene.background.setHex(0x161224); scene.fog.color.setHex(0x1d162c); scene.fog.density = 0.015;
    hemiLight.color.setHex(0xb4c8f2); hemiLight.groundColor.setHex(0x281e1c); hemiLight.intensity = 0.88;
    keyLight.color.setHex(0xffd480); keyLight.intensity = 2.05; keyLight.position.set(6, 14, 7);
    warmPoint.color.setHex(0xffb432); warmPoint.intensity = 8.5 + Math.sin(t * 7) * 1.4; warmPoint.position.set(0, 2.4, 0.8);
    coldPoint.color.setHex(0x38d0ff); coldPoint.intensity = 5.5; coldPoint.position.set(0, 4.2, -1.5);
    bloomPass.strength = 0.38; gradePass.uniforms.uWarmth.value = 0.28; windUniforms.uWindStrength.value = 1.25;
    updateParticles(REFS.sc8Petals, t, 'petals'); updateParticles(REFS.sc8Embers, t, 'embers');

    // v5 ANIME POWER VFX: Golden-cyan meridian cultivation ring + rising Qi streaks!
    REFS.sc8CultAura.group.visible = true;
    REFS.sc8CultAura.group.position.set(0, 0.05, 0.6);

    // Gary seated in lotus meditation -> eyes snap open with awakened glowing cyan-gold Qi!
    const awaken = u >= 0.56;
    hm.root.visible = true; setCharFace(hm, awaken ? 'hero_glow_eyes' : 'hero_cultivate');
    hm.root.position.set(0, -0.78 + Math.sin(t * 3.0) * 0.08, 0.6);
    hm.legL.rotation.set(-1.45, 0.55, 0.35); hm.legR.rotation.set(-1.45, -0.55, -0.35);
    hm.armL.rotation.set(-0.85, 0.35, -0.25); hm.armR.rotation.set(-0.85, -0.35, 0.25);

    tom.root.visible = true; setCharFace(tom, 'master_wise');
    tom.root.position.set(4.2, 0, -2.8); tom.root.rotation.y = -0.68;
    tom.armL.rotation.x = -0.78; tom.armL.rotation.z = -0.42; tom.armR.rotation.x = -0.78; tom.armR.rotation.z = 0.42;

    if (u < 0.48) {
      // Sweeping orbital crane showcasing the glowing runic floor ring & rising Qi streaks!
      const ang = lerp(-0.55, 0.45, u / 0.48);
      camera.position.set(Math.sin(ang) * 8.6, 5.2, 0.6 + Math.cos(ang) * 8.6);
      activeFocalTarget.set(0, 2.2, 0.6);
    } else {
      // Tight heroic close-up as Gary's glowing awakened Mount Hua eyes snap open!
      const p = snapInOut(u, 0.48, 0.52);
      camera.position.set(lerp(2.2, 0.4, p), lerp(3.4, 3.1, p), lerp(7.2, 5.4, p));
      activeFocalTarget.set(0, 2.85, 0.6);
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 09: Plum-Blossom Sword Forms (Millisecond Drills) + Granite Boulder Cleave!
  // ==========================================================================
  else if (id === 9) {
    SETS[8].visible = true;
    scene.background.setHex(0x643c2c); scene.fog.color.setHex(0x724432); scene.fog.density = 0.014;
    hemiLight.color.setHex(0xffcc94); hemiLight.groundColor.setHex(0x3a261e); hemiLight.intensity = 0.96;
    keyLight.color.setHex(0xffb86c); keyLight.intensity = 2.20; keyLight.position.set(6, 12, 7);
    gradePass.uniforms.uWarmth.value = 0.38; windUniforms.uWindStrength.value = 1.45;
    updateParticles(REFS.sc8Petals, t, 'petals'); updateParticles(REFS.sc8Embers, t, 'embers');

    const splitT = kw('split', sc.end - 2.35);
    const boulder = PROPS.split_boulder; boulder.visible = true; boulder.position.set(0, 0, -2.0);
    const bL = boulder.getObjectByName('Boulder_Left'), bR = boulder.getObjectByName('Boulder_Right'), cGlow = boulder.getObjectByName('Boulder_CrackGlow');
    if (bL) { bL.position.set(-1.40, 0, 0); bL.rotation.set(0, 0, 0); }
    if (bR) { bR.position.set(1.40, 0, 0); bR.rotation.set(0, 0, 0); }
    if (cGlow) cGlow.visible = false;

    tom.root.visible = true; setCharFace(tom, t >= splitT + 0.4 ? 'tom_smirk' : 'master_wise');
    tom.root.position.set(4.4, 0, -2.6); tom.root.rotation.y = -0.78;
    tom.armL.rotation.x = -0.78; tom.armL.rotation.z = -0.42; tom.armR.rotation.x = -0.78; tom.armR.rotation.z = 0.42;
    hm.root.visible = true;

    if (t < splitT - 1.65) {
      // 09A: Millisecond Plum-Blossom Sword Drills with glowing pink-gold slash arcs!
      const drillPh = Math.floor((t - sc.start) / 0.95) % 4;
      const locU = ((t - sc.start) % 0.95) / 0.95;
      const slash = easeOut(clamp01(locU / 0.35));
      setCharFace(hm, 'hero_grit');
      hm.root.position.set(Math.sin(drillPh * 1.7) * 0.65, 0, 1.35);
      hm.root.rotation.y = drillPh % 2 === 0 ? 0.45 : -0.45;
      hm.torso.rotation.y = lerp(-0.65, 0.72, slash) * (drillPh % 2 === 0 ? 1 : -1);
      hm.armR.rotation.x = lerp(-2.2, -0.5, slash); hm.armR.rotation.z = lerp(-0.5, 0.65, slash);
      attachWeaponToHand(PROPS.mount_hua_sword, hm.handR, 0.95 - slash * 1.1, hm.root.rotation.y, 0.35, 0, 0.1, 0.15);

      // Glowing Mount Hua Plum-Blossom Sword Trail Arc!
      REFS.sc8SwordArc.visible = locU < 0.55;
      REFS.sc8SwordArc.position.set(hm.root.position.x, 3.1, 1.85);
      REFS.sc8SwordArc.rotation.set(0.35, 0, drillPh * 1.1 + slash * 1.4);
      REFS.sc8ArcMat.uniforms.uOpacity.value = Math.sin(clamp01(locU / 0.55) * Math.PI) * 0.92;

      // Rapid alternating dynamic angles (zero slow-mo crawl!)
      const camPos = [[4.2, 3.4, 7.6], [-4.6, 3.2, 6.8], [2.4, 2.2, 7.2], [-3.2, 4.2, 7.4]][drillPh];
      camera.position.set(camPos[0], camPos[1], camPos[2]);
      activeFocalTarget.set(hm.root.position.x, 3.0, 1.2);
    } else {
      // 09B: Bare Fist Granite Cleave -> EXACT Split Open!
      const punchU = snapIn(t, splitT - 0.18, 0.18);
      setCharFace(hm, t >= splitT + 0.15 ? 'hero_calm' : 'hero_grit');
      hm.root.position.set(0, 0, 1.05 - punchU * 0.42); hm.root.rotation.y = Math.PI;
      hm.torso.rotation.y = lerp(-0.55, 0.44, punchU); hm.armR.rotation.x = lerp(-0.32, -1.82, punchU);
      hm.root.updateMatrixWorld(true);
      if (hm.handR) {
        hm.handR.getWorldPosition(_tmpVec);
        palmFlame1.visible = true; palmFlame1.position.copy(_tmpVec).add(new THREE.Vector3(0, 0.1, -0.25));
        palmFlame1.rotation.set(-Math.PI * 0.5, 0, 0); palmFlame1.scale.setScalar(0.82);
      }
      if (cGlow) cGlow.visible = (t >= splitT + 0.04 && t < splitT + 0.45);
      const sepU = easeOut(clamp01((t - (splitT + 0.08)) / 0.52));
      if (bL) { bL.position.set(-1.40 - sepU * 1.25, 0, 0); bL.rotation.z = sepU * 0.65; }
      if (bR) { bR.position.set( 1.40 + sepU * 1.25, 0, 0); bR.rotation.z = -sepU * 0.65; }
      const dtS = Math.max(0, t - splitT);
      for (const rs of REFS.sc8RockShards) {
        const ft = Math.max(0, dtS - rs.userData.delay);
        rs.visible = dtS > 0.02;
        if (rs.visible) { rs.position.set(rs.userData.vx * ft, Math.max(0.16, 1.8 + rs.userData.vy * ft - 9.4 * ft * ft), -1.7 + rs.userData.vz * ft); rs.rotation.x = ft * 9.0; }
      }
      const sh = t >= splitT + 0.03 ? Math.exp(-(t - splitT - 0.03) * 14) * 0.24 : 0;
      camera.position.set(4.8 + Math.sin(t * 68) * sh, 4.1 + Math.cos(t * 62) * sh, 9.8);
      activeFocalTarget.set(0.2, 2.5, -1.0);
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 10: Sunrise Courtyard — Still Mocking "Drunkard Bastard", Unrecognizable!
  // ==========================================================================
  else if (id === 10) {
    SETS[6].visible = true;
    scene.background.setHex(0xd4a482); scene.fog.color.setHex(0xdca884); scene.fog.density = 0.012;
    hemiLight.color.setHex(0xffe4bc); hemiLight.groundColor.setHex(0x5c4436); hemiLight.intensity = 1.08;
    keyLight.color.setHex(0xffc676); keyLight.intensity = 2.15; keyLight.position.set(10, 11, 6);
    gradePass.uniforms.uWarmth.value = 0.34; windUniforms.uWindStrength.value = 1.05;
    updateParticles(REFS.sc6Petals, t, 'petals');

    const passT = sc.start + sc.dur * 0.46;
    const shockU = snap(t, passT + 0.25, 0.28);

    d1.root.visible = true; setCharFace(d1, shockU > 0.35 ? 'disciple_shock' : 'disciple_mock');
    d1.root.position.set(-2.4, 0, 0.2); d1.root.rotation.y = lerp(0.55, 1.25, shockU);
    d2.root.visible = true; setCharFace(d2, shockU > 0.45 ? 'disciple_shock' : 'disciple_mock');
    d2.root.position.set(2.5, 0, -0.4); d2.root.rotation.y = lerp(-0.55, -1.25, shockU);

    // Calm, towering-presence Gary brushes right past them with gleaming Mount Hua sword at hip!
    hm.root.visible = true; setCharFace(hm, 'hero_calm');
    hm.root.position.set(0.0, 0, lerp(5.2, -3.2, u)); hm.root.rotation.y = Math.PI;
    applyWalkStride(hm, t, 7.2, 0.42, 0, 0.04);
    attachWeaponToHand(PROPS.mount_hua_sword, hm.handL, -1.15, Math.PI, 0.12, 0, 0.0, 0.0);

    if (u < 0.45) { camera.position.set(0.2, 3.6, 8.6); activeFocalTarget.set(0.0, 3.4, 0.0); }
    else { camera.position.set(-2.6, 3.7, 4.6); activeFocalTarget.set(-1.6, 3.6, 0.2); }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 11: BLADE SECT INVASION — 1,000 CRIMSON SOLDIERS vs 200 MOUNT HUA DEFENDERS!
  // ==========================================================================
  else if (id === 11) {
    SETS[9].visible = true;
    scene.background.setHex(0x3a1814); scene.fog.color.setHex(0x4c2018); scene.fog.density = 0.009;
    hemiLight.color.setHex(0xe88a68); hemiLight.groundColor.setHex(0x2e1412); hemiLight.intensity = 0.96;
    keyLight.color.setHex(0xff9854); keyLight.intensity = 2.25; keyLight.position.set(-8, 18, 12);
    warmPoint.color.setHex(0xff5214); warmPoint.intensity = 8.5; warmPoint.position.set(0, 6, -12);
    gradePass.uniforms.uWarmth.value = 0.42; windUniforms.uWindStrength.value = 1.65;
    updateParticles(REFS.warEmbers, t, 'embers'); updateParticles(REFS.warPetals, t, 'petals');
    updateInstancedArmies(REFS.warArmies, t, u * 0.72, 0.0, 0.0);

    // Flanking Mount Hua & Blade Sect Banners!
    PROPS.war_banner_hua.visible = true; PROPS.war_banner_hua.position.set(-7.5, 0, 12.0);
    PROPS.war_banner_hua2.visible = true; PROPS.war_banner_hua2.position.set(7.5, 0, 12.0);
    PROPS.war_banner_blade.visible = true; PROPS.war_banner_blade.position.set(-8.2, 0, -14.0);
    PROPS.war_banner_blade2.visible = true; PROPS.war_banner_blade2.position.set(8.2, 0, -14.0);

    for (const a of REFS.warArrows) {
      const f = (t * 1.1 + Math.abs(a.userData.x0) * 0.13) % 1;
      a.position.set(a.userData.x0, a.userData.y0 + Math.sin(f * Math.PI) * 2.2 - f * 2.4, lerp(a.userData.z0, 14.0, f));
    }
    gen.root.visible = true; setCharFace(gen, 'general_laugh'); gen.root.position.set(0, 0, -10.5 + u * 3.0);
    gen.armR.rotation.x = -1.75; attachWeaponToHand(PROPS.shatter_blade, gen.handR, -0.35, 0, 0.12, 0, 0.2, 0.1);
    d1.root.visible = true; setCharFace(d1, 'disciple_shock'); d1.root.position.set(-2.8, 0, 6.5); d1.root.rotation.y = Math.PI;
    d2.root.visible = true; setCharFace(d2, 'disciple_shock'); d2.root.position.set(2.8, 0, 6.5); d2.root.rotation.y = Math.PI;

    if (u < 0.48) {
      // 11A: EPIC HIGH AERIAL WIDE SHOWING ALL 1,000 BLADE SECT vs 200 MOUNT HUA DEFENDERS!
      setCamFOV(58);
      camera.position.set(lerp(18.0, 10.0, u / 0.48), lerp(20.0, 14.0, u / 0.48), lerp(26.0, 18.0, u / 0.48));
      activeFocalTarget.set(0, 2.5, -16.0);
    } else if (u < 0.78) {
      // 11B: Blade Sect War General laughing at the head of 1,000 crimson blades!
      camera.position.set(3.2, 4.2, -1.5); activeFocalTarget.set(0, 4.0, -10.0);
    } else {
      // 11C: Trembling Mount Hua defenders outnumbered 5 to 1!
      camera.position.set(-2.5, 4.2, 1.2); activeFocalTarget.set(0, 3.2, 9.5);
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 12: TWO FIGURES STEP FORWARD — Master Tom & Gary Holding the Front Line!
  // ==========================================================================
  else if (id === 12) {
    SETS[9].visible = true;
    scene.background.setHex(0x341614); scene.fog.color.setHex(0x461c18); scene.fog.density = 0.011;
    hemiLight.color.setHex(0xe89072); hemiLight.groundColor.setHex(0x2a1412); hemiLight.intensity = 0.94;
    keyLight.color.setHex(0xff9c58); keyLight.intensity = 2.25; keyLight.position.set(-6, 15, 10);
    gradePass.uniforms.uWarmth.value = 0.36; windUniforms.uWindStrength.value = 1.75; bloomPass.strength = 0.36;
    updateParticles(REFS.warEmbers, t, 'embers'); updateParticles(REFS.warPetals, t, 'petals');
    updateInstancedArmies(REFS.warArmies, t, 0.72 + u * 0.22, 0.0, 0.0);

    PROPS.war_banner_hua.visible = true; PROPS.war_banner_hua.position.set(-7.5, 0, 12.0);
    PROPS.war_banner_hua2.visible = true; PROPS.war_banner_hua2.position.set(7.5, 0, 12.0);

    const stepU = segU(t, sc.start + 0.8, sc.end - 0.5);
    const fz = lerp(7.8, 2.2, easeOut(stepU));
    tom.root.visible = true; setCharFace(tom, 'tom_battle'); tom.root.position.set(-2.1, 0, fz); tom.root.rotation.y = Math.PI;
    hm.root.visible = true; setCharFace(hm, 'hero_glow_eyes'); hm.root.position.set(2.1, 0, fz); hm.root.rotation.y = Math.PI;
    if (stepU < 0.92) { applyWalkStride(tom, t, 7.2, 0.40, 0); applyWalkStride(hm, t + 0.25, 7.2, 0.40, 0); }
    tom.armR.rotation.x = -0.82; attachWeaponToHand(PROPS.tom_sabre, tom.handR, -0.95, Math.PI, 0.15, 0, 0.1, -0.2);
    hm.armR.rotation.x = -0.78; attachWeaponToHand(PROPS.mount_hua_sword, hm.handR, -1.05, Math.PI, -0.15, 0, 0.1, -0.2);

    // v5 Anime Power Auras ignite around Tom (crimson) and Gary (cyan-plum) as they draw blades!
    if (u > 0.40) {
      REFS.warTomAura.group.visible = true; REFS.warTomAura.group.position.set(-2.1, 0.05, fz);
      REFS.warGaryAura.group.visible = true; REFS.warGaryAura.group.position.set(2.1, 0.05, fz);
    }

    if (u < 0.45) {
      camera.position.set(0, 3.6, fz + 8.6); activeFocalTarget.set(0, 3.1, fz - 8.0);
    } else {
      // Wide heroic low two-shot framing BOTH Master Tom (crimson aura) & Gary (cyan-plum aura) with clean margins!
      setCamFOV(56);
      camera.position.set(0.0, 3.1, fz - 10.8); activeFocalTarget.set(0.0, 3.5, fz);
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 13: BLISTERING MILLISECOND WAR CLASHES (Tom & Gary Carving Through Vanguard!)
  // ==========================================================================
  else if (id === 13) {
    SETS[9].visible = true;
    scene.background.setHex(0x281216); scene.fog.color.setHex(0x36161c); scene.fog.density = 0.012;
    hemiLight.color.setHex(0xd88878); hemiLight.groundColor.setHex(0x241214); hemiLight.intensity = 0.98;
    keyLight.color.setHex(0xffa45e); keyLight.intensity = 2.35; keyLight.position.set(7, 14, 9);
    rimLight.color.setHex(0x98dcff); rimLight.intensity = 1.55; rimLight.position.set(-7, 9, -8);
    bloomPass.strength = 0.40; windUniforms.uWindStrength.value = 1.85;
    updateParticles(REFS.warEmbers, t, 'embers'); updateParticles(REFS.warPetals, t, 'petals');

    const sGasp = seg('e1_s13_gasp');
    const chargeU = t >= sGasp.start + 1.8 ? segU(t, sGasp.start + 1.8, sc.end) : 0.0;
    updateInstancedArmies(REFS.warArmies, t, 0.94, chargeU, 0.0);

    PROPS.war_banner_hua.visible = true; PROPS.war_banner_hua.position.set(-7.5, 0, 12.0);
    PROPS.war_banner_hua2.visible = true; PROPS.war_banner_hua2.position.set(7.5, 0, 12.0);

    if (t < sGasp.start) {
      // Rapid 0.45s snappy alternating martial combat cuts (Tom sweep / Gary flash-step parry / plum wave / vanguard throw!)
      const cutIdx = Math.floor((t - sc.start) / 0.85) % 4;
      const locU = ((t - sc.start) % 0.85) / 0.85;
      const hitU = easeOut(clamp01(locU / 0.34));

      tom.root.visible = true; setCharFace(tom, 'tom_battle');
      hm.root.visible = true; setCharFace(hm, 'hero_glow_eyes');
      s1.root.visible = true; setCharFace(s1, 'soldier_fierce');
      s2.root.visible = true; setCharFace(s2, 'soldier_fierce');
      s3.root.visible = true; setCharFace(s3, 'general_horrified');

      // Ensure clean >= 2.2 separation between all duelists!
      tom.root.position.set(-3.4, 0, -1.0); tom.root.rotation.y = Math.PI - 0.25;
      tom.torso.rotation.y = lerp(-0.7, 0.75, hitU); tom.armR.rotation.x = lerp(-2.3, -0.6, hitU);
      attachWeaponToHand(PROPS.tom_sabre, tom.handR, -1.1 + hitU * 0.9, Math.PI, 0.3, 0, 0.1, -0.2);

      hm.root.position.set(1.6, 0, lerp(0.8, -1.6, hitU)); hm.root.rotation.y = Math.PI + 0.22;
      hm.torso.rotation.y = lerp(0.7, -0.75, hitU); hm.armR.rotation.x = lerp(-2.2, -0.55, hitU);
      attachWeaponToHand(PROPS.mount_hua_sword, hm.handR, -1.1 + hitU * 0.9, Math.PI, -0.28, 0, 0.1, -0.2);

      // Blade Sect vanguard elites getting knocked airborne backward!
      const kb = easeOut(clamp01((locU - 0.22) / 0.55));
      s1.root.position.set(-3.6, kb * 0.9, -4.6 - kb * 3.4); s1.torso.rotation.x = -0.55 * kb;
      s2.root.position.set(1.8, kb * 1.1, -4.4 - kb * 3.8); s2.torso.rotation.x = -0.62 * kb;
      s3.root.position.set(4.5, 0, -3.2 - kb * 2.2); s3.root.rotation.y = -0.4;

      // Glowing crimson & plum-blossom slash arcs + additive spark halo right at steel impact!
      REFS.warTomArc.visible = cutIdx === 0 || cutIdx === 2;
      REFS.warTomArc.position.set(-3.4, 3.0, -2.5); REFS.warTomArc.rotation.set(0.3, 0.2, hitU * 1.8);
      REFS.warTomArcMat.uniforms.uOpacity.value = Math.sin(clamp01(locU / 0.65) * Math.PI) * 0.95;

      REFS.warHuaArc.visible = cutIdx === 1 || cutIdx === 3;
      REFS.warHuaArc.position.set(1.6, 3.1, -2.4); REFS.warHuaArc.rotation.set(-0.25, -0.2, -hitU * 2.0);
      REFS.warHuaArcMat.uniforms.uOpacity.value = Math.sin(clamp01(locU / 0.65) * Math.PI) * 0.95;

      REFS.warSparkHalo.position.set(cutIdx % 2 === 0 ? -3.2 : 1.6, 3.2, -3.0);
      REFS.warSparkHalo.material.opacity = pulse(locU, 0.25, 0.12) * 0.95;
      warmPoint.color.setHex(0xffc864); warmPoint.intensity = pulse(locU, 0.25, 0.14) * 14.0; warmPoint.position.copy(REFS.warSparkHalo.position);

      const cams = [
        [[-7.8, 3.8, 3.8], [-3.2, 3.0, -2.8]],
        [[ 6.8, 3.4, 3.4], [ 1.6, 3.1, -2.6]],
        [[ 0.0, 6.2, 8.2], [-0.8, 2.8, -3.0]],
        [[-1.8, 2.8, 4.4], [ 1.6, 3.2, -2.4]],
      ];
      camera.position.set(...cams[cutIdx][0]); activeFocalTarget.set(...cams[cutIdx][1]);
    } else {
      // 13C: Mount Hua disciples gasp "Wait—is that Prince Liu?!" -> All 200 charge behind him!
      d1.root.visible = true; setCharFace(d1, 'disciple_shock'); d1.root.position.set(-1.55, 0, 7.6 - chargeU * 6.0); d1.root.rotation.y = Math.PI + 0.16;
      d2.root.visible = true; setCharFace(d2, 'disciple_shock'); d2.root.position.set( 1.65, 0, 8.2 - chargeU * 6.0); d2.root.rotation.y = Math.PI - 0.16;
      if (chargeU > 0.02) { applyWalkStride(d1, t, 13.0, 0.72, 0); applyWalkStride(d2, t + 0.3, 13.0, 0.72, 0); }
      hm.root.visible = true; setCharFace(hm, 'hero_glow_eyes'); hm.root.position.set(0, 0, -1.8); hm.root.rotation.y = Math.PI;
      REFS.warGaryAura.group.visible = chargeU >= 0.08; REFS.warGaryAura.group.position.set(0, 0.05, -1.8);
      if (chargeU < 0.08) {
        camera.position.set(-0.2, 4.1, 2.4); activeFocalTarget.set(0.05, 4.15, 7.8);
      } else {
        camera.position.set(6.5, 5.2, 11.5); activeFocalTarget.set(0.0, 3.0, -2.0);
      }
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 14: BLADE SECT GENERAL DUEL -> 650ms SILENCE -> 2-FRAME B&W SHATTER -> ARMY RETREATS!
  // ==========================================================================
  else if (id === 14) {
    SETS[9].visible = true;
    scene.background.setHex(0x1c0e14); scene.fog.color.setHex(0x281218); scene.fog.density = 0.013;
    hemiLight.color.setHex(0xb48282); hemiLight.groundColor.setHex(0x24161a); hemiLight.intensity = 1.02;
    keyLight.color.setHex(0xffb468); keyLight.intensity = 2.40; keyLight.position.set(8, 13, 8);
    rimLight.color.setHex(0xb4dcff); rimLight.intensity = 1.65; rimLight.position.set(-6, 9, 6);
    windUniforms.uWindStrength.value = 1.65;
    updateParticles(REFS.warEmbers, t, 'embers'); updateParticles(REFS.warPetals, t, 'petals');

    const [dStart, dEnd] = AUDIO_META.drops.blade;
    const afterBreak = t >= dEnd;
    const palmBlastT = dEnd + 2.10;
    const afterBlast = t >= palmBlastT;
    const shT = afterBreak ? clamp01((t - dEnd) / 1.25) : 0;
    const blastU = afterBlast ? easeOut(clamp01((t - palmBlastT) / 0.85)) : 0;
    updateInstancedArmies(REFS.warArmies, t, 0.94, 0.85, blastU);

    // EXACT 2-FRAME B&W MANGA IMPACT ART on sword shatter!
    gradePass.uniforms.uImpactFlash.value = evalTwoFrameImpact(t, dEnd);

    hm.root.visible = true; setCharFace(hm, 'hero_glow_eyes'); hm.root.position.set(0, 0, 2.0); hm.root.rotation.y = Math.PI;
    gen.root.visible = true;
    gen.root.position.set(0, blastU * 1.4, -2.2 - blastU * 9.5);
    gen.root.rotation.x = -blastU * 1.25;
    setCharFace(gen, !afterBreak ? 'general_laugh' : (t >= dEnd + 1.5 && t < dEnd + 1.68 ? 'general_blink' : 'general_horrified'));

    const raiseU = snapInOut(t, sc.start + 0.35, 0.65);
    const swingU = snapIn(t, dStart - 0.30, 0.27);
    const catchU = snap(t, dStart - 0.14, 0.14);
    const twistU = afterBreak ? snap(t, dEnd, 0.12) : 0;
    const palmU = afterBlast ? snap(t, palmBlastT - 0.16, 0.18) : 0;

    gen.armR.rotation.x = lerp(-0.65, -2.75, raiseU) + lerp(0, 1.54, swingU);
    hm.armL.rotation.x = lerp(-0.22, -1.48, catchU); hm.armL.rotation.y = twistU * 0.52;
    hm.armR.rotation.x = -palmU * 1.78; hm.torso.rotation.y = palmU * 0.42;

    if (afterBlast && hm.handR) {
      hm.root.updateMatrixWorld(true); hm.handR.getWorldPosition(_tmpVec);
      palmFlame1.visible = true; palmFlame1.position.copy(_tmpVec).add(new THREE.Vector3(0, 0.1, -0.3));
      palmFlame1.rotation.set(-Math.PI * 0.5, 0, 0); palmFlame1.scale.setScalar(1.35 * (1 - blastU * 0.5));
      REFS.warGaryAura.group.visible = true; REFS.warGaryAura.group.position.set(0, 0.05, 2.0);
    }

    // Gleaming ShatterBlade held cleanly in Gary's foreground left hand (x=+1.18) during 14B!
    const sb = PROPS.shatter_blade; sb.visible = !afterBlast;
    const swAngle = lerp(-0.52, 0.94, swingU);
    sb.position.set(lerp(1.42, 1.18, swingU), lerp(4.82, 2.55, swingU), lerp(-2.05, -0.82, swingU));
    sb.rotation.set(swAngle, -0.36, 0.32);
    const intact = sb.getObjectByName('Sword_Intact'); if (intact) intact.visible = !afterBreak;
    sb.traverse((o) => {
      if (o.name.startsWith('Shard_')) {
        o.visible = afterBreak && !afterBlast;
        if (o.visible) {
          const idx = parseInt(o.name.split('_')[1], 10);
          const a = idx * 2.39996; const spd = 5.2 + (idx % 5) * 1.5;
          o.position.set(Math.cos(a) * spd * shT, Math.max(-2.6, 0.4 + (idx % 8) * 0.32 + (2.4 + (idx % 4)) * shT - 9.8 * shT * shT), Math.sin(a) * spd * shT);
          o.rotation.set(shT * (9 + idx), shT * 7, shT * 11);
        }
      }
    });

    const ringT = afterBlast ? (t - palmBlastT) : (afterBreak ? (t - dEnd) : -1);
    REFS.warShock.material.opacity = ringT >= 0.06 && ringT < 0.9 ? Math.max(0, 0.72 - ringT * 0.85) : 0;
    REFS.warShock.scale.setScalar(0.8 + Math.max(0, ringT) * 10.5);

    if (t < dStart) {
      camera.position.set(7.2, 3.8, 2.2); activeFocalTarget.set(0, 3.2, -0.2);
    } else if (t < dEnd) {
      // 14B: 650ms DEAD SILENCE — gleaming steel held barehanded!
      accentPoint.color.setHex(0xe2f2ff); accentPoint.intensity = 8.5; accentPoint.position.set(1.6, 4.1, 1.1);
      camera.position.set(5.15, 3.86, 2.25); activeFocalTarget.set(0.25, 3.28, 0.08);
    } else if (t < dEnd + 0.85) {
      // 14C: 2-frame B&W impact -> flying steel shards!
      camera.position.set(7.4, 3.9, 2.6); activeFocalTarget.set(0, 3.0, -0.3);
    } else if (!afterBlast) {
      // 14D: Completely unobstructed horrified Blade Sect General close-up!
      hm.root.visible = false; // behind camera in 14D CU so Gary never clips lens!
      camera.position.set(2.4, 3.95, 1.2); activeFocalTarget.set(0, 3.85, -2.2);
    } else {
      // 14E: Blazing Qi palm sends General flying & all 1,000 Blade Sect soldiers retreating downhill!
      camera.position.set(8.5, 6.2, 9.2); activeFocalTarget.set(0, 3.0, -6.5);
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 15: GOLDEN DAWN VICTORY — System [LOG OUT] Unlocked + Nod with Tom + Cyan Vortex!
  // ==========================================================================
  else if (id === 15) {
    SETS[9].visible = true;
    REFS.sc15DawnRays.visible = true;
    scene.background.setHex(0x523622); scene.fog.color.setHex(0x66442c); scene.fog.density = 0.011;
    hemiLight.color.setHex(0xffe0a8); hemiLight.groundColor.setHex(0x3a2618); hemiLight.intensity = 1.02;
    keyLight.color.setHex(0xffcc78); keyLight.intensity = 2.35; keyLight.position.set(4, 14, -10);
    gradePass.uniforms.uWarmth.value = 0.44; windUniforms.uWindStrength.value = 0.90;
    updateParticles(REFS.warPetals, t, 'petals');
    updateInstancedArmies(REFS.warArmies, t, 0.94, 0.85, 1.0);

    const sNod = seg('e1_s15_nod');
    const [dWakeStart] = AUDIO_META.drops.wake;
    const popU = snap(t, kw('logout', sNod.start - 1.5) - 0.65, 0.30);

    hm.root.visible = true; setCharFace(hm, 'hero_soften'); hm.root.position.set(0.6, 0, 1.2); hm.root.rotation.y = -0.35;
    tom.root.visible = true; setCharFace(tom, 'tom_smirk'); tom.root.position.set(-2.4, 0, 0.8); tom.root.rotation.y = 0.55;
    tom.head.rotation.x = Math.sin(clamp01((t - sNod.start) / 0.55) * Math.PI) * 0.24;

    if (t < sNod.start) {
      // 15A: Golden dawn + UNOBSTRUCTED glowing [CONDITION MET | LOG OUT] System Panel foreground right beside Gary!
      hm.root.position.set(-0.82, 0, 0.85); hm.root.rotation.y = 0.28;
      tom.root.position.set(-3.4, 0, -0.4); tom.root.rotation.y = 0.55;
      REFS.sc15SysPanel.visible = popU > 0.02;
      REFS.sc15SysPanel.scale.setScalar(0.88 * popU);
      REFS.sc15SysPanel.position.set(1.25, 3.55, 1.65); REFS.sc15SysPanel.rotation.y = -0.28;
      coldPoint.color.setHex(0x4ee6ff); coldPoint.intensity = 7.0 * popU; coldPoint.position.set(1.2, 3.6, 2.3);
      camera.position.set(-0.25, 3.65, 8.20); activeFocalTarget.set(0.22, 3.45, 0.90);
    } else if (t < sNod.start + 1.8) {
      // 15B: Warm golden two-shot — Master Tom & Gary sharing one last respectful nod as Gary taps [LOG OUT]!
      hm.root.position.set(1.42, 0, 0.95); hm.root.rotation.y = -0.62;
      tom.root.position.set(-1.62, 0, 0.85); tom.root.rotation.y = 0.62;
      REFS.sc15SysPanel.visible = true;
      REFS.sc15SysPanel.scale.setScalar(0.70);
      REFS.sc15SysPanel.position.set(0.0, 5.05, -0.65); REFS.sc15SysPanel.rotation.y = 0.0;
      coldPoint.color.setHex(0x4ee6ff); coldPoint.intensity = 6.2; coldPoint.position.set(0.0, 4.9, 0.4);
      const tapU = snap(t, sNod.start + 1.0, 0.35);
      hm.armR.rotation.x = -1.35 * tapU;
      camera.position.set(0.0, 3.85, 8.50); activeFocalTarget.set(-0.08, 3.65, 0.85);
    } else {
      // 15C: Giant Swirling Cyan Dimensional Logout Vortex -> 550ms Silence Drop!
      REFS.sc15Portal.visible = true; REFS.sc15Portal.position.set(0.6, 3.6, -4.5);
      coldPoint.color.setHex(0x2ce0ff); coldPoint.intensity = 12.0; coldPoint.position.set(0.6, 3.8, -2.5);
      const diveU = segU(t, sNod.start + 1.8, dWakeStart - 0.05);
      hm.root.position.set(0.6, diveU * 0.8, lerp(1.2, -3.6, easeIn(diveU))); hm.root.rotation.y = Math.PI;
      camera.position.set(0.6, 3.8, lerp(6.8, 1.5, easeIn(diveU))); activeFocalTarget.set(0.6, 3.6, -4.5);
      if (t >= dWakeStart - 0.22) gradePass.uniforms.uBlackFade.value = smooth((t - (dWakeStart - 0.22)) / 0.18);
      if (t >= dWakeStart - 0.015) gradePass.uniforms.uBlackFade.value = 1.0;
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 16: CLIFFHANGER — Real-World Capsule Wake-Up + Floating Cyan System Panel + Palm Flame!
  // ==========================================================================
  else {
    const [dWakeStart, dWakeEnd] = AUDIO_META.drops.wake;
    SETS[3].visible = true; REFS.sc3Alley.visible = false; REFS.sc3Apt.visible = true;
    scene.background.setHex(0x091426); scene.fog.color.setHex(0x0b182c); scene.fog.density = 0.020;
    hemiLight.color.setHex(0x6e9ed4); hemiLight.groundColor.setHex(0x141c2a); hemiLight.intensity = 0.82;
    keyLight.color.setHex(0x94c4fa); keyLight.intensity = 1.48; keyLight.position.set(4, 10, 5);
    REFS.aptBulbMat.emissiveIntensity = 0.22; REFS.aptWindowMat.emissive.setHex(0x1a3f72);

    if (t < dWakeEnd) {
      gradePass.uniforms.uBlackFade.value = 1.0;
      camera.position.set(3.5, 4.2, 6.2); activeFocalTarget.set(0, 2.5, 0);
      camera.lookAt(activeFocalTarget);
      return;
    }

    const capProp = PROPS.game_capsule; capProp.visible = true;
    // Rotate capsule -PI/2 so raised open glass lid swings BACK away from camera, leaving 100% clear sightline to Gary & System Panel!
    capProp.position.set(-1.5, 0, -1.2); capProp.rotation.y = -Math.PI * 0.5; setCapsuleGlow(capProp, 0.85);
    const lid = capProp.getObjectByName('Capsule_LidPivot');
    const lidU = snap(t, dWakeEnd + 0.18, 0.35);
    const sitU = snapInOut(t, dWakeEnd + 0.42, 0.55);
    if (lid) { lid.visible = true; lid.rotation.z = lerp(0.0, 1.32, lidU); }

    const dt16 = t - dWakeEnd;
    if (dt16 < 2.20) {
      // 16A: Eyes snap open inside capsule & sits up cleanly in full unobstructed view!
      capProp.add(hh.root); hh.root.visible = true; if (hh.contactShadow) hh.contactShadow.visible = false;
      setCharFace(hh, dt16 > 0.12 ? 'hero_glow_eyes' : 'hero_closed');
      hh.root.scale.setScalar(0.80);
      hh.root.position.set(0.0, lerp(1.70, 1.80, sitU), lerp(2.24, 1.25, sitU));
      hh.root.rotation.set(lerp(-Math.PI * 0.5, 0.0, sitU), 0, 0);
      hh.legL.rotation.x = lerp(0, -1.42, sitU); hh.legR.rotation.x = lerp(0, -1.42, sitU);
      camera.position.set(lerp(2.6, 3.4, sitU), lerp(5.4, 4.4, sitU), lerp(5.8, 5.2, sitU));
      activeFocalTarget.set(-0.9, lerp(2.0, 3.1, sitU), -1.1);
      activeSightIgnore = ['GameCapsule', 'Lid', 'Wall_', 'Base', 'Glow', 'HeroHunter'];
    } else {
      // 16B: Unobstructed Real-World Translucent Cyan System Panel (left) + Gary Smiling with Blazing Mount Hua Palm Flame (raised handL on right)!
      const sysU = snap(t, dWakeEnd + 2.25, 0.28);
      const flameU = snap(t, dWakeEnd + 3.40, 0.35);
      hh.root.visible = true;
      setCharFace(hh, t >= kw('anymore', sc.end - 2.6) ? 'hero_payback' : 'hero_glow_eyes');
      hh.root.position.set(0.88, 0, 0.95); hh.root.rotation.y = -0.12;
      hh.armL.rotation.x = -1.30; hh.armL.rotation.z = -0.24;

      REFS.sc16SysPanel.visible = sysU > 0.02;
      REFS.sc16SysPanel.scale.setScalar(0.88 * sysU);
      REFS.sc16SysPanel.position.set(-1.12, 3.68, 1.72); REFS.sc16SysPanel.rotation.y = 0.26;
      REFS.sc16SysMat.uniforms.uGlitch.value = 0.14;
      coldPoint.color.setHex(0x38dcff); coldPoint.intensity = 6.8 * sysU; coldPoint.position.set(-1.1, 3.8, 2.5);

      hh.root.updateMatrixWorld(true);
      if (hh.handL && flameU > 0.02) {
        hh.handL.getWorldPosition(_tmpVec);
        palmFlame1.visible = true; palmFlame1.position.copy(_tmpVec).add(new THREE.Vector3(0.04, 0.42 * flameU + 0.24, 0.18));
        palmFlame1.scale.setScalar(0.28 + flameU * 0.42);
        palmFlame2.visible = flameU > 0.15; palmFlame2.position.copy(_tmpVec).add(new THREE.Vector3(-0.12, 0.34 * flameU + 0.20, 0.24));
        palmFlame2.rotation.set(0.16, 0, 0.26); palmFlame2.scale.setScalar(0.20 + flameU * 0.32);
      }
      warmPoint.color.setHex(0xff9224); warmPoint.intensity = flameU * 8.0; warmPoint.position.set(2.3, 3.3, 2.3);
      const pushU = snapInOut(t, dWakeEnd + 2.4, Math.max(1.0, sc.end - (dWakeEnd + 2.4)));
      camera.position.set(lerp(0.35, 0.15, pushU), lerp(3.85, 3.72, pushU), lerp(7.85, 7.05, pushU));
      activeFocalTarget.set(0.05, 3.58, 1.15);
    }
    camera.lookAt(activeFocalTarget);
  }

  // Update ONLY currently visible v5 Anime Power VFX groups (prevents hidden portals/auras leaking into other scenes!)
  for (const fn of VFX_UPDATERS) fn(t);
  keyLight.target.position.copy(activeFocalTarget);
  keyLight.target.updateMatrixWorld();
}

function updateLiveMirrorReflection() {
  if (!needMirrorPass || !PROPS.bronze_mirror.visible) return;
  const mir = PROPS.bronze_mirror;
  mir.updateMatrixWorld(true);
  const mPos = new THREE.Vector3(0, 2.86, 0.03).applyMatrix4(mir.matrixWorld);
  const mNorm = new THREE.Vector3(0, 0, 1).transformDirection(mir.matrixWorld).normalize();
  mirrorCamera.position.copy(mPos).addScaledVector(mNorm, 0.14);
  mirrorCamera.fov = 34; mirrorCamera.updateProjectionMatrix();
  const hmPos = CHARS.hero_mount_hua.root.position;
  mirrorCamera.lookAt(hmPos.x, hmPos.y + 4.42, hmPos.z);
  mirrorCamera.updateMatrixWorld(true);
  const prevVis = mir.visible; mir.visible = false;
  renderer.setRenderTarget(mirrorRT); renderer.render(scene, mirrorCamera); renderer.setRenderTarget(null);
  mir.visible = prevVis;
}

// ============================================================================
// ACTIVE-WORD KARAOKE CAPTIONS (Locked Channel Style!)
// ============================================================================
function drawKaraokeCaptions(t) {
  const chunks = AUDIO_META && AUDIO_META.karaoke_chunks ? AUDIO_META.karaoke_chunks : [];
  if (!chunks.length || gradePass.uniforms.uBlackFade.value > 0.85) return;
  let ch = null;
  for (let i = 0; i < chunks.length; i++) {
    if (t >= chunks[i].start - 0.02 && t <= chunks[i].end) { ch = chunks[i]; break; }
  }
  if (!ch || !ch.words || !ch.words.length) return;

  let activeIdx = ch.words.length - 1;
  for (let i = 0; i < ch.words.length; i++) {
    if (t < ch.words[i].start && i > 0) { activeIdx = i - 1; break; }
    if (t >= ch.words[i].start - 0.03 && t <= ch.words[i].end + 0.05) { activeIdx = i; break; }
    if (t < ch.words[i].start && i === 0) { activeIdx = 0; break; }
  }

  const baseFont = 72, cy = 1485, gap = 32;
  ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.miterLimit = 2;
  ctx.font = `900 ${baseFont}px "Arial Black", "DejaVu Sans", Impact, sans-serif`;
  const wordTexts = ch.words.map((w) => String(w.text || '').toUpperCase());
  const rawWidths = wordTexts.map((txt) => ctx.measureText(txt).width);
  const rawTotal = rawWidths.reduce((a, b) => a + b, 0) + gap * (wordTexts.length - 1);
  const fitScale = Math.min(1.0, (W - 156) / Math.max(1, rawTotal));
  const scaledGap = gap * fitScale;
  const widths = rawWidths.map((rw) => rw * fitScale);
  const totalW = widths.reduce((a, b) => a + b, 0) + scaledGap * (wordTexts.length - 1);
  let curX = (W - totalW) / 2;

  const impactRe = /WEAKEST|TRASH|DIE|DRUNKARD|BASTARD|LIU|LOCKED|REAL|TOM|QI|SPLIT|THOUSAND|HUNDRED|SHATTERED|LOGOUT|ANYMORE/i;

  for (let i = 0; i < wordTexts.length; i++) {
    const txt = wordTexts[i], isAct = i === activeIdx;
    const cx = curX + widths[i] * 0.5;
    const sc = fitScale * (isAct ? 1.11 : 1.0);
    ctx.save(); ctx.translate(cx, cy + (isAct ? -4 : 0)); ctx.scale(sc, sc);
    ctx.font = `900 ${baseFont}px "Arial Black", "DejaVu Sans", Impact, sans-serif`;
    ctx.shadowColor = 'rgba(0, 0, 0, 0.92)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
    ctx.strokeStyle = '#07080d'; ctx.lineWidth = 18; ctx.strokeText(txt, 0, 0);
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.fillStyle = isAct ? (impactRe.test(txt) ? '#ff4264' : '#ffe14d') : '#ffffff';
    ctx.fillText(txt, 0, 0);
    ctx.restore();
    curX += widths[i] + scaledGap;
  }
  ctx.restore();
}

function isWorldVisible(obj) {
  let cur = obj;
  while (cur) { if (!cur.visible) return false; cur = cur.parent; }
  return true;
}

window.auditCameraSightline = (t) => {
  applyTimeline(t); scene.updateMatrixWorld(true); camera.updateMatrixWorld(true);
  const visChars = Object.entries(CHARS).filter(([, p]) => p.root.visible && p.root.parent === scene);
  for (let i = 0; i < visChars.length; i++) {
    for (let j = i + 1; j < visChars.length; j++) {
      const [nA, pA] = visChars[i], [nB, pB] = visChars[j];
      const dist = Math.hypot(pA.root.position.x - pB.root.position.x, pA.root.position.z - pB.root.position.z);
      if (dist < 1.80) return { clear: false, hit: `GHOST_OVERLAP(${nA}+${nB})`, dist: Number(dist.toFixed(2)), targetDist: 1.80 };
    }
  }
  const origin = camera.position.clone();
  const dir = activeFocalTarget.clone().sub(origin);
  const targetDist = dir.length();
  if (targetDist < 0.05) return { clear: true, hit: null, dist: 0, targetDist: 0 };
  dir.normalize();
  const rc = new THREE.Raycaster(origin, dir, 0.25, Math.max(0.3, targetDist - 1.1));
  rc.camera = camera;
  for (const h of rc.intersectObjects(scene.children, true)) {
    const o = h.object;
    if (!o.isMesh || !isWorldVisible(o) || (o.userData && o.userData.ignoreSightline)) continue;
    if (o.material && o.material.transparent && o.material.opacity < 0.6) continue;
    const nm = o.name || '';
    if (activeSightIgnore.some((ig) => nm.includes(ig))) continue;
    if (/Hero|Leader|General|Tom|Disciple|Soldier|Capsule|Lid|Base|Wall_|Glow|Boulder|Mirror|Blade|Sword|Sabre|Shard_|Pack|Bedroll|Strap|Buckle|Phone|Bully|Boss|ContactShadow/i.test(nm)) continue;
    return { clear: false, hit: nm || 'unnamed_mesh', dist: Number(h.distance.toFixed(2)), targetDist: Number(targetDist.toFixed(2)) };
  }
  return { clear: true, hit: null, dist: 0, targetDist: Number(targetDist.toFixed(2)) };
};

window.auditGeometryChecks = () => {
  const sSlam = seg('e1_s03_slam');
  applyTimeline(sSlam.start + 0.55); scene.updateMatrixWorld(true);
  const capBox = new THREE.Box3();
  PROPS.game_capsule.traverse((o) => { if (o.isMesh && !o.name.includes('HeroHunter') && !o.name.includes('ContactShadow')) capBox.expandByObject(o); });
  const heroBox = new THREE.Box3().setFromObject(CHARS.hero_hunter.root);
  return {
    capsuleClosed: {
      heroMinY: Number(heroBox.min.y.toFixed(3)),
      heroMaxY: Number(heroBox.max.y.toFixed(3)),
      fitsWidth: heroBox.min.x > capBox.min.x + 0.10 && heroBox.max.x < capBox.max.x - 0.10,
      abovePad: heroBox.min.y >= 0.78,
      underClosedLid: heroBox.max.y <= 2.66,
    },
    armiesInstanced: {
      bladeSectCount: REFS.warArmies.bladeTorso.count,
      mountHuaCount: REFS.warArmies.huaTorso.count,
    },
  };
};

window.getDetCheckTime = () => Math.ceil(AUDIO_META.drops.blade[1] * 30 - 1e-4) / 30;

window.renderFrameJpg = (t, quality = 0.90) => {
  applyTimeline(t);
  updateLiveMirrorReflection();
  composer.render();
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(glCanvas, 0, 0, GL_W, GL_H, 0, 0, W, H);
  drawKaraokeCaptions(t);
  return outCanvas.toDataURL('image/jpeg', quality).split(',')[1];
};

window.getGate2Picks = () => {
  const S = (n) => AUDIO_META.scenes[n - 1].start;
  const E = (n) => AUDIO_META.scenes[n - 1].end;
  const M = (n, frac) => S(n) + (E(n) - S(n)) * frac;
  const [dBl0, dBl1] = AUDIO_META.drops.blade;
  const [, dWk1] = AUDIO_META.drops.wake;
  return {
    sheet1: [
      ['01A Weakest Hunter Sneer',  M(1, 0.25)],
      ['01B Pack Catch Flinch',     seg('e1_s01_briggs').end - 1.35],
      ['02A Office Dismissal',      M(2, 0.55)],
      ['03B Clear Capsule Slam',    seg('e1_s03_slam').start + 0.55],
      ['03C Overhead Ink Plunge',   AUDIO_META.drops.pull[0] - 1.20],
      ['04A Silk Chamber Wake',     S(4) + 0.85],
      ['04B LIVE Prince Liu Mirror', seg('e1_s04_liu').start + 0.80],
      ['05B Drunkard Bastard Shove', S(5) + 1.55],
      ['06A Crimson Locked Panel',  M(6, 0.45)],
    ],
    sheet2: [
      ['07A Moonlit Plum Shrine',   S(7) + 1.20],
      ['07B Wooden Sword Catch',    kw('caught', S(7) + 4.5) + 0.30],
      ['07C Master Tom Smirk',      E(7) - 0.80],
      ['08A Meridian Qi Ring',      M(8, 0.30)],
      ['08B Awakened Qi Eyes',      M(8, 0.80)],
      ['09A Plum-Blossom Sword',    S(9) + 2.00],
      ['09B Granite Boulder Split', kw('split', E(9) - 2.2) + 0.45],
      ['10A Courtyard Pass',        M(10, 0.32)],
      ['10B Disciples Double-Take', M(10, 0.78)],
    ],
    sheet3: [
      ['11A 1000 vs 200 Army Wide', M(11, 0.25)],
      ['11B Blade General Laugh',   M(11, 0.62)],
      ['12A Tom & Gary Step Front', M(12, 0.28)],
      ['12B Dual Auras Ignite',     M(12, 0.80)],
      ['13A Tom Crimson Cleave',    S(13) + 0.35],
      ['13B Gary Plum Flash-Step',  S(13) + 1.20],
      ['13C Wait Is That Liu?!',    seg('e1_s13_gasp').start + 0.80],
      ['13D 200 Defenders Charge',  E(13) - 0.65],
      ['14B Held Steel Silence',    dBl0 + 0.30],
    ],
    sheet4: [
      ['14C 2-Frame B&W Impact',    Math.ceil(dBl1 * 30 - 1e-4) / 30],
      ['14C Color Steel Shards',    dBl1 + 0.22],
      ['14D Terrified General',     dBl1 + 1.25],
      ['14E Qi Palm Breaks 1000',   dBl1 + 2.65],
      ['15A Dawn Logout Unlocked',  kw('logout', S(15) + 3.0) + 0.35],
      ['15B Quiet Nod With Tom',    seg('e1_s15_nod').start + 0.55],
      ['15C Cyan Logout Vortex',    AUDIO_META.drops.wake[0] - 1.10],
      ['16A Real Capsule Wake',     dWk1 + 1.15],
      ['16B System + Palm Flame!',  E(16) - 1.85],
    ],
  };
};

init();
