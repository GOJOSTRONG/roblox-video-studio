// ============================================================================
// CARRY MY BAGS — EPISODE 2: THE RED GATE & THE GOBLIN KING (173-177s)
// Hybrid Elseworld PBR + v5 Anime Power VFX Three.js Engine
// - ~2 FULL MINUTES (Sc 01-10) of Briggs C->A Rank Red Gate, 3D Aerial Drone
//   Enormous Goblin King reveal, and Briggs attacking & suffering!
// - Quiet 2:00 bedroom capsule opening & silent Mount Hua ability realization (Sc 11-12)
// - Millisecond-choreographed Heroic Arrival, Barehanded Cleaver Catch (2-frame B&W #1),
//   Mount Hua Counter-Combo knocking off the Iron Crown, 600ms Silence Coil,
//   One-Strike Core Detonation (2-frame B&W #2) & Iconic Payback Line!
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
  buildAllSets,
  updateParticles,
} from './sets.js';

const W = 1080, H = 1920;
const params = new URLSearchParams(window.location.search);
const GL_SCALE = Math.max(0.5, Math.min(1.0, parseFloat(params.get('glscale') || '1.0')));
const PROJ_URL = '/projects/carry-my-bags-ep2';
const MODEL_URL = `${PROJ_URL}/assets/models`;
const FACE_URL = `${PROJ_URL}/assets/textures/faces`;

const clamp01 = (x) => Math.max(0, Math.min(1, x));
const lerp = (a, b, t) => a + (b - a) * clamp01(t);
const smooth = (t) => { const c = clamp01(t); return c * c * (3 - 2 * c); };
const easeOut = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeIn = (t) => Math.pow(clamp01(t), 2.5);
const snap = (t, t0, dur) => easeOut((t - t0) / Math.max(0.001, dur));
const snapIn = (t, t0, dur) => easeIn((t - t0) / Math.max(0.001, dur));
const snapInOut = (t, t0, dur) => smooth((t - t0) / Math.max(0.001, dur));
const pulse = (t, t0, halfW) => Math.max(0, 1 - Math.abs(t - t0) / Math.max(0.001, halfW));
const segU = (t, a, b) => clamp01((t - a) / Math.max(0.001, b - a));
const evalTwoFrameImpact = (t, tImpact) => (t >= tImpact && t < tImpact + 0.068) ? 1.0 : 0.0;

// ============================================================================
// RENDERER, SCENE, 3-POINT LIGHTING & POST-PROCESSING
// ============================================================================
const GL_W = Math.round(W * GL_SCALE);
const GL_H = Math.round(H * GL_SCALE);
const outCanvas = document.getElementById('out');
outCanvas.width = W; outCanvas.height = H;
const ctx = outCanvas.getContext('2d', { alpha: false });
const glCanvas = document.createElement('canvas');
glCanvas.width = GL_W; glCanvas.height = GL_H;

const renderer = new THREE.WebGLRenderer({ canvas: glCanvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setSize(GL_W, GL_H, false);
renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.10;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x160a0e);
scene.fog = new THREE.FogExp2(0x1a0c10, 0.012);

const camera = new THREE.PerspectiveCamera(54, W / H, 0.12, 260);
const activeFocalTarget = new THREE.Vector3(0, 3.0, 0);
let activeSightIgnore = [];

const hemiLight = new THREE.HemisphereLight(0xffcbb0, 0x261214, 0.92);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xffb478, 2.25);
keyLight.position.set(12, 22, 14);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(1024, 1024);
keyLight.shadow.camera.near = 1; keyLight.shadow.camera.far = 90;
keyLight.shadow.camera.left = -26; keyLight.shadow.camera.right = 26;
keyLight.shadow.camera.top = 26; keyLight.shadow.camera.bottom = -26;
keyLight.shadow.bias = -0.0005; keyLight.shadow.normalBias = 0.03;
scene.add(keyLight); scene.add(keyLight.target);

const rimLight = new THREE.DirectionalLight(0x88c8ff, 1.10);
rimLight.position.set(-14, 14, -14);
scene.add(rimLight);

const warmPoint = new THREE.PointLight(0xff5a1e, 0, 36, 1.5); scene.add(warmPoint);
const coldPoint = new THREE.PointLight(0x38d8ff, 0, 28, 1.5); scene.add(coldPoint);
const accentPoint = new THREE.PointLight(0xffe092, 0, 26, 1.5); scene.add(accentPoint);

const composer = new EffectComposer(renderer);
composer.setSize(GL_W, GL_H);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(Math.floor(GL_W * 0.35), Math.floor(GL_H * 0.35)), 0.34, 0.38, 0.88);
composer.addPass(bloomPass);
const gradePass = new ShaderPass(CinematicGradeAOShader);
gradePass.uniforms.uResolution.value.set(GL_W, GL_H);
composer.addPass(gradePass);
composer.addPass(new OutputPass());

// ============================================================================
// LOADERS, RIG PARSERS & HELPERS
// ============================================================================
const texLoader = new THREE.TextureLoader();
const gltfLoader = new GLTFLoader();
const windUniforms = { uWindTime: { value: 0 }, uWindStrength: { value: 1.0 } };

function makeContactShadow(size = 2.75, opacity = 0.48) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 10, 64, 64, 60);
  gr.addColorStop(0, `rgba(0,0,0,${opacity})`);
  gr.addColorStop(0.6, `rgba(0,0,0,${opacity * 0.48})`);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI * 0.5; m.position.y = 0.025;
  m.userData.ignoreSightline = true;
  return m;
}

const FACE_TEX = {};
const FACE_NAMES = [
  'hero_closed', 'hero_soften', 'hero_calm', 'hero_glow_eyes', 'hero_battle', 'hero_payback',
  'briggs_swagger', 'briggs_shout', 'briggs_grit', 'briggs_bruised', 'briggs_flinch',
  'briggs_terror', 'briggs_closed', 'briggs_stunned', 'briggs_shock',
  'tank_grit', 'tank_panic', 'rogue_smirk', 'rogue_panic', 'archer_focus', 'archer_panic', 'squad_awe',
];

function makeSkinFaceTexture(img, skinHex = '#ecc6aa') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = skinHex; g.fillRect(0, 0, 512, 512);
  g.drawImage(img, 0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.needsUpdate = true;
  return t;
}

function loadFaceImg(fn) {
  return new Promise((resolve, reject) => {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img); img.onerror = reject;
    img.src = `${FACE_URL}/${fn}.png`;
  });
}

async function preloadFaces() {
  const imgs = await Promise.all(FACE_NAMES.map((fn) => loadFaceImg(fn).then((im) => [fn, im])));
  for (const [fn, im] of imgs) {
    const skinHex = fn.startsWith('briggs_') ? '#e8c0a2' : (fn.startsWith('tank_') ? '#e4bca0' : '#ecc6aa');
    FACE_TEX[fn] = makeSkinFaceTexture(im, skinHex);
  }
}

function loadGLB(file) {
  return new Promise((res, rej) => {
    gltfLoader.load(`${MODEL_URL}/${file}`, (g) => res(g.scene), undefined, (e) => rej(new Error(`GLB ${file}: ${e.message || e}`)));
  });
}

function enhanceGLB(root, isBoss = false) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = true;
    const n = o.name || '';
    if (isBoss && (n.includes('ClothCloak_Strip') || n.includes('GKClS'))) {
      applyClothWind(o, windUniforms);
    }
  });
}

function parseCharRig(root, name) {
  const parts = {
    name, root, torso: null, head: null, headMesh: null, armL: null, armR: null, handL: null, handR: null,
    legL: null, legR: null, pauldronPivot: null, dentMark: null,
  };
  root.traverse((o) => {
    const n = o.name || '';
    if (n.endsWith('_Torso')) parts.torso = o;
    else if (n.endsWith('_Head')) parts.head = o;
    else if (n.endsWith('_HeadMesh')) parts.headMesh = o;
    else if (n.endsWith('_Arm_L')) parts.armL = o;
    else if (n.endsWith('_Arm_R')) parts.armR = o;
    else if (n.endsWith('_HandSocket_L') || n.endsWith('_Hand_L')) parts.handL = o;
    else if (n.endsWith('_HandSocket_R') || n.endsWith('_Hand_R')) parts.handR = o;
    else if (n.endsWith('_Leg_L')) parts.legL = o;
    else if (n.endsWith('_Leg_R')) parts.legR = o;
    else if (n === 'GoldPauldronPivot') parts.pauldronPivot = o;
    else if (n === 'GoldPauldronDentMark') parts.dentMark = o;
  });
  parts.basePos = {};
  for (const k of ['torso', 'head', 'armL', 'armR', 'legL', 'legR']) {
    if (parts[k]) parts.basePos[k] = parts[k].position.clone();
  }
  const sh = makeContactShadow(2.75, 0.48);
  root.add(sh); parts.contactShadow = sh;
  return parts;
}

function parseGoblinKingRig(root) {
  const gk = {
    name: 'goblin_king', root,
    torso: root.getObjectByName('GoblinKing_Torso'),
    head: root.getObjectByName('GoblinKing_Head'),
    jaw: root.getObjectByName('GoblinKing_Jaw'),
    crownPivot: root.getObjectByName('GoblinKing_CrownPivot'),
    chestCore: root.getObjectByName('GoblinKing_ChestCore'),
    armL: root.getObjectByName('GoblinKing_Arm_L'),
    armR: root.getObjectByName('GoblinKing_Arm_R'),
    handL: root.getObjectByName('GoblinKing_Hand_L'),
    handR: root.getObjectByName('GoblinKing_Hand_R'),
    legL: root.getObjectByName('GoblinKing_Leg_L'),
    legR: root.getObjectByName('GoblinKing_Leg_R'),
    pauldronL: root.getObjectByName('GoblinKing_Pauldron_L'),
    pauldronR: root.getObjectByName('GoblinKing_Pauldron_R'),
  };
  gk.basePos = {};
  for (const k of ['torso', 'head', 'jaw', 'armL', 'armR', 'legL', 'legR']) {
    if (gk[k]) gk.basePos[k] = gk[k].position.clone();
  }
  const sh = makeContactShadow(8.4, 0.60);
  root.add(sh); gk.contactShadow = sh;
  return gk;
}

function setCharFace(rig, faceKey) {
  if (!rig || !rig.headMesh || !FACE_TEX[faceKey]) return;
  if (rig._curFace === faceKey) return;
  rig._curFace = faceKey;
  rig.headMesh.material = rig.headMesh.material.clone();
  rig.headMesh.material.map = FACE_TEX[faceKey];
  rig.headMesh.material.needsUpdate = true;
}

function resetChar(rig) {
  if (!rig) return;
  if (rig.root.parent !== scene) scene.add(rig.root);
  rig.root.visible = false;
  rig.root.position.set(0, 0, 0);
  rig.root.rotation.set(0, 0, 0);
  rig.root.scale.setScalar(1);
  if (rig.contactShadow) rig.contactShadow.visible = true;
  for (const k of ['torso', 'head', 'armL', 'armR', 'legL', 'legR']) {
    if (rig[k]) {
      rig[k].rotation.set(0, 0, 0);
      if (rig.basePos[k]) rig[k].position.copy(rig.basePos[k]);
    }
  }
  if (rig.pauldronPivot) { rig.pauldronPivot.rotation.set(0, 0, 0); rig.pauldronPivot.scale.set(1, 1, 1); }
  if (rig.dentMark) rig.dentMark.visible = false;
}

function resetGoblinKing(gk) {
  if (!gk) return;
  gk.root.visible = false;
  gk.root.position.set(0, 0, 0);
  gk.root.rotation.set(0, 0, 0);
  gk.root.scale.setScalar(1);
  if (gk.contactShadow) gk.contactShadow.visible = true;
  if (gk.crownPivot) gk.crownPivot.visible = true;
  if (gk.chestCore) { gk.chestCore.visible = true; gk.chestCore.scale.setScalar(1); }
  for (const k of ['torso', 'head', 'jaw', 'armL', 'armR', 'legL', 'legR']) {
    if (gk[k]) {
      gk[k].rotation.set(0, 0, 0);
      if (gk.basePos[k]) gk[k].position.copy(gk.basePos[k]);
    }
  }
}

function applyBriggsDent(briggs, isDented) {
  if (!briggs || !briggs.pauldronPivot) return;
  if (isDented) {
    briggs.pauldronPivot.scale.set(0.74, 0.58, 0.84);
    briggs.pauldronPivot.rotation.set(0.28, 0.22, 0.56);
    if (briggs.dentMark) briggs.dentMark.visible = true;
  } else {
    briggs.pauldronPivot.scale.set(1, 1, 1);
    briggs.pauldronPivot.rotation.set(0, 0, 0);
    if (briggs.dentMark) briggs.dentMark.visible = false;
  }
}

function applyWalkStride(rig, t, freq = 6.5, amp = 0.42, baseY = 0, armScale = 0.65) {
  const s = Math.sin(t * freq);
  if (rig.legL) rig.legL.rotation.x = s * amp;
  if (rig.legR) rig.legR.rotation.x = -s * amp;
  if (rig.armL) rig.armL.rotation.x = -s * amp * armScale;
  if (rig.armR) rig.armR.rotation.x = s * amp * armScale;
  rig.root.position.y = baseY + Math.abs(Math.cos(t * freq)) * 0.08;
}

const _tmpVec = new THREE.Vector3();
function attachPropToHand(prop, handNode, rx = 0, ry = 0, rz = 0, ox = 0, oy = 0, oz = 0) {
  if (!prop || !handNode) return;
  handNode.updateWorldMatrix(true, false);
  handNode.getWorldPosition(_tmpVec);
  prop.visible = true;
  prop.position.set(_tmpVec.x + ox, _tmpVec.y + oy, _tmpVec.z + oz);
  prop.rotation.set(rx, ry, rz);
}

function setCapsuleGlow(capProp, intensity = 1.0) {
  if (!capProp) return;
  capProp.traverse((o) => {
    if (o.isMesh && o.material && (o.name.includes('Glow') || (o.material.name || '').includes('Glow'))) {
      o.material.emissiveIntensity = intensity;
    }
  });
}

function setCamFOV(fov) {
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = fov; camera.updateProjectionMatrix(); }
}

function scatterArenaShards(shards, tSince, originX, originY, originZ, scale = 1.0) {
  for (const sh of shards) {
    sh.visible = tSince > 0.01 && tSince < 1.35;
    if (!sh.visible) continue;
    const { ang, spd, vy } = sh.userData;
    const ft = tSince;
    sh.position.set(
      originX + Math.cos(ang) * spd * scale * ft,
      Math.max(0.20, originY + vy * scale * ft - 9.8 * ft * ft),
      originZ + Math.sin(ang) * spd * scale * ft,
    );
    sh.rotation.set(ft * 8.5, ft * 6.2, ft * 9.8);
  }
}

// ============================================================================
// GLOBAL STATE
// ============================================================================
let AUDIO_META = null;
let SETS = null, SHADERS = [], VFX_UPDATERS = [], REFS = null;
const CHARS = {};
let GK = null;
const PROPS = {};
let palmFlame1 = null, palmFlame2 = null;

function buildPalmFlames() {
  const m1 = createFlameAuraMaterial(0xffb42a, 0xff5a12); SHADERS.push(m1);
  const m2 = createFlameAuraMaterial(0x52e4ff, 0xffd862); SHADERS.push(m2);
  const geo = new THREE.ConeGeometry(0.32, 1.12, 14, 6, true);
  palmFlame1 = new THREE.Mesh(geo, m1); palmFlame1.visible = false; palmFlame1.userData.ignoreSightline = true; scene.add(palmFlame1);
  palmFlame2 = new THREE.Mesh(geo.clone(), m2); palmFlame2.visible = false; palmFlame2.userData.ignoreSightline = true; scene.add(palmFlame2);
}

function getSceneAt(t) {
  const list = AUDIO_META.scenes;
  for (let i = 0; i < list.length; i++) {
    const s = list[i];
    if (t >= s.start && (t < s.end || i === list.length - 1)) {
      const dur = Math.max(0.001, s.end - s.start);
      return { id: s.scene, start: s.start, end: s.end, dur, u: clamp01((t - s.start) / dur) };
    }
  }
  return { id: 16, start: 0, end: AUDIO_META.duration, dur: AUDIO_META.duration, u: 1 };
}

function seg(id) {
  return (AUDIO_META.segments || []).find((s) => s.id === id) || { start: 0, end: 1 };
}
function kw(key, fallback) {
  return (AUDIO_META.keywords && AUDIO_META.keywords[key] !== undefined) ? AUDIO_META.keywords[key] : fallback;
}

// ============================================================================
// MASTER 16-SCENE TIMELINE CHOREOGRAPHY
// ============================================================================
function applyTimeline(t) {
  const sc = getSceneAt(t);
  const { id, u } = sc;

  for (const m of SHADERS) { if (m && m.uniforms && m.uniforms.uTime) m.uniforms.uTime.value = t; }
  windUniforms.uWindTime.value = t;
  windUniforms.uWindStrength.value = 1.0;

  for (const k of Object.keys(SETS)) SETS[k].visible = false;
  for (const k of Object.keys(CHARS)) resetChar(CHARS[k]);
  resetGoblinKing(GK);
  for (const k of Object.keys(PROPS)) {
    PROPS[k].visible = false;
    PROPS[k].scale.setScalar(1);
    PROPS[k].rotation.set(0, 0, 0);
  }
  if (REFS.sc1BlueGate) REFS.sc1BlueGate.group.visible = false;
  if (REFS.redGatePortal) REFS.redGatePortal.group.visible = false;
  if (REFS.goblinAura) REFS.goblinAura.group.visible = false;
  if (REFS.garyAura) REFS.garyAura.group.visible = false;
  if (REFS.briggsAura) REFS.briggsAura.group.visible = false;
  if (REFS.redGatePanel) REFS.redGatePanel.visible = false;
  if (REFS.sc11SysPanel) REFS.sc11SysPanel.visible = false;
  if (REFS.briggsArc) REFS.briggsArc.visible = false;
  if (REFS.garyArc) REFS.garyArc.visible = false;
  if (REFS.dawnRays) REFS.dawnRays.visible = false;
  if (REFS.plumPetals) REFS.plumPetals.visible = false;
  if (REFS.shockMat) REFS.shockMat.opacity = 0;
  if (REFS.sparkHalo) REFS.sparkHalo.material.opacity = 0;
  for (const sh of REFS.arenaShards) sh.visible = false;
  for (const ar of REFS.fireArrows) ar.visible = false;
  palmFlame1.visible = false; palmFlame2.visible = false;

  // Reset split tower shield halves
  const shL = PROPS.tower_shield.getObjectByName('ShieldHalf_L');
  const shR = PROPS.tower_shield.getObjectByName('ShieldHalf_R');
  if (shL) { shL.position.set(0, 0, 0); shL.rotation.set(0, 0, 0); }
  if (shR) { shR.position.set(0, 0, 0); shR.rotation.set(0, 0, 0); }

  // Defaults
  setCamFOV(54);
  gradePass.uniforms.uImpactFlash.value = 0;
  gradePass.uniforms.uBlurAmount.value = 0;
  gradePass.uniforms.uBlackFade.value = 0;
  gradePass.uniforms.uWarmth.value = 0.0;
  gradePass.uniforms.uVignette.value = 0.28;
  bloomPass.strength = 0.35;
  warmPoint.intensity = 0; coldPoint.intensity = 0; accentPoint.intensity = 0;
  activeSightIgnore = [];

  const gary = CHARS.hero_hunter;
  const briggs = CHARS.hunter_leader;
  const tank = CHARS.hunter_tank;
  const rogue = CHARS.hunter_rogue;
  const archer = CHARS.hunter_archer;

  // ==========================================================================
  // SC 01: C-Rank Hunter Gate Plaza — Cocky Briggs & Handpicked Squad!
  // ==========================================================================
  if (id === 1) {
    SETS[1].visible = true;
    REFS.sc1BlueGate.group.visible = true;
    scene.background.setHex(0x0c1828); scene.fog.color.setHex(0x102036); scene.fog.density = 0.015;
    hemiLight.color.setHex(0x88c4f4); hemiLight.groundColor.setHex(0x1c2432); hemiLight.intensity = 0.96;
    keyLight.color.setHex(0xd6ebff); keyLight.intensity = 1.95; keyLight.position.set(6, 14, 10);
    coldPoint.color.setHex(0x36c2ff); coldPoint.intensity = 9.5; coldPoint.position.set(0, 5.2, -5.5);
    updateParticles(REFS.sc1Motes, t, 'drift');

    const walkZ = lerp(6.8, -0.8, easeOut(u));
    briggs.root.visible = true; setCharFace(briggs, u > 0.5 ? 'briggs_shout' : 'briggs_swagger');
    briggs.root.position.set(0.0, 0, walkZ); briggs.root.rotation.y = u > 0.45 ? 0.32 : Math.PI;
    applyWalkStride(briggs, t, 6.2, 0.36, 0);
    briggs.armR.rotation.x = -0.78;
    attachPropToHand(PROPS.hunter_sword, briggs.handR, -0.45, briggs.root.rotation.y, 0.25, 0, 0.1, 0.1);

    tank.root.visible = true; setCharFace(tank, 'tank_grit'); tank.root.position.set(-2.9, 0, walkZ + 1.6); tank.root.rotation.y = Math.PI - 0.15;
    applyWalkStride(tank, t + 0.3, 5.6, 0.30, 0);
    attachPropToHand(PROPS.tower_shield, tank.handL, 0, Math.PI, 0, -0.3, 0.2, -0.2);

    rogue.root.visible = true; setCharFace(rogue, 'rogue_smirk'); rogue.root.position.set(2.8, 0, walkZ + 1.3); rogue.root.rotation.y = Math.PI + 0.15;
    applyWalkStride(rogue, t + 0.6, 6.8, 0.38, 0);
    attachPropToHand(PROPS.rogue_dagger, rogue.handR, -0.6, Math.PI, 0.2, 0, 0, 0);

    archer.root.visible = true; setCharFace(archer, 'archer_focus'); archer.root.position.set(4.8, 0, walkZ + 2.8); archer.root.rotation.y = Math.PI + 0.2;
    applyWalkStride(archer, t + 0.9, 6.0, 0.32, 0);
    attachPropToHand(PROPS.ranger_bow, archer.handL, 0, Math.PI * 0.5, 0, 0, 0.1, 0);

    REFS.sc1CRankPanel.visible = u < 0.55;
    REFS.sc1CRankPanel.position.set(2.3, 3.8, walkZ + 1.2);
    REFS.sc1CRankMat.uniforms.uGlitch.value = 0.08;

    if (u < 0.50) {
      // 01A: Wide establishing shot of squad striding toward glowing cyan C-Rank gate (clear center lane!)
      camera.position.set(0.0, 4.6, walkZ + 9.8); activeFocalTarget.set(0.0, 3.6, walkZ);
    } else {
      // 01B: Cocky Briggs close-up grinning "Let's go!" with cyan portal glowing behind!
      camera.position.set(1.2, 3.9, walkZ + 5.6); activeFocalTarget.set(0.0, 3.7, walkZ);
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 02: A-RANK RED GATE INVERSION — Portal Slams Blood-Crimson!
  // ==========================================================================
  else if (id === 2) {
    SETS[2].visible = true;
    REFS.redGatePortal.group.visible = true;
    const crimU = snap(t, kw('crimson', sc.start + 1.5), 0.32);
    scene.background.setHex(crimU > 0.3 ? 0x26080e : 0x0e1828);
    scene.fog.color.setHex(crimU > 0.3 ? 0x360c14 : 0x142032); scene.fog.density = 0.011;
    hemiLight.color.setHex(crimU > 0.3 ? 0xff7a7a : 0x8cc2f2); hemiLight.groundColor.setHex(0x280c10); hemiLight.intensity = 0.92;
    keyLight.color.setHex(crimU > 0.3 ? 0xff6e54 : 0xb8dcff); keyLight.intensity = 2.05; keyLight.position.set(6, 16, 12);
    warmPoint.color.setHex(0xff1e2a); warmPoint.intensity = 6.0 + crimU * 8.5; warmPoint.position.set(0, 5.4, 20.0);
    updateParticles(REFS.arenaEmbers, t, 'embers');

    briggs.root.visible = true; setCharFace(briggs, crimU > 0.4 ? 'briggs_shock' : 'briggs_swagger');
    briggs.root.position.set(-0.75, 0, 12.2); briggs.root.rotation.y = crimU > 0.4 ? 0.25 : 0.0;
    briggs.armR.rotation.x = -1.15 * crimU;
    tank.root.visible = true; setCharFace(tank, 'tank_panic'); tank.root.position.set(-4.2, 0, 14.0); tank.root.rotation.y = 0.25;
    rogue.root.visible = true; setCharFace(rogue, 'rogue_panic'); rogue.root.position.set(3.4, 0, 13.8); rogue.root.rotation.y = -0.30;
    archer.root.visible = true; setCharFace(archer, 'archer_panic'); archer.root.position.set(6.0, 0, 15.8); archer.root.rotation.y = -0.22;

    const warnU = snap(t, seg('e2_s02_warn').start + 0.10, 0.26);
    REFS.redGatePanel.visible = warnU > 0.05;
    REFS.redGatePanel.scale.setScalar(0.92 * warnU);
    REFS.redGatePanel.position.set(1.45, 3.55, 11.4); REFS.redGatePanel.rotation.y = Math.PI + 0.28;
    REFS.redGateMat.uniforms.uGlitch.value = 0.26 + Math.sin(t * 28) * 0.14;
    REFS.redGateMat.uniforms.uFlash.value = 0.35 + Math.sin(t * 16) * 0.25;

    if (u < 0.46) {
      // 02A: Looking back at the inverted Crimson Red Gate slamming locked inside the archway behind the shocked squad!
      camera.position.set(0.4, 4.4, 6.2); activeFocalTarget.set(0.0, 5.2, 22.8);
    } else {
      // 02B: Unobstructed A-Rank Red Gate Override Hologram flashing right beside terrified Briggs!
      briggs.root.rotation.y = Math.PI - 0.24;
      camera.position.set(0.1, 3.7, 5.2); activeFocalTarget.set(0.25, 3.5, 11.8);
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 03: 3D AERIAL DRONE VIEW OF THE ENORMOUS GOBLIN KING BOSS!!
  // ==========================================================================
  else if (id === 3) {
    SETS[2].visible = true;
    REFS.redGatePortal.group.visible = true;
    scene.background.setHex(0x220a0e); scene.fog.color.setHex(0x2e0e14); scene.fog.density = 0.0075;
    hemiLight.color.setHex(0xffa482); hemiLight.groundColor.setHex(0x361412); hemiLight.intensity = 1.00;
    keyLight.color.setHex(0xff9a5c); keyLight.intensity = 2.45; keyLight.position.set(14, 24, 16);
    rimLight.color.setHex(0xff4228); rimLight.intensity = 1.65; rimLight.position.set(-14, 14, -18);
    warmPoint.color.setHex(0xff5218); warmPoint.intensity = 14.0; warmPoint.position.set(0, 7.5, -1.5);
    bloomPass.strength = 0.40; windUniforms.uWindStrength.value = 1.75;
    updateParticles(REFS.arenaEmbers, t, 'embers');

    // Enormous 13.3-unit Goblin King standing monumentally at (0, 0, -5.5) with roaring jaw & blazing chest core!
    const roarU = snapInOut(t, kw('goblin', sc.start + 6.5) - 1.2, 0.55);
    GK.root.visible = true; GK.root.position.set(0, 0, -5.5); GK.root.rotation.y = 0.0;
    GK.torso.rotation.x = lerp(0.08, -0.10, roarU);
    GK.head.rotation.x = lerp(0.05, -0.22, roarU);
    GK.jaw.rotation.x = lerp(0.12, 0.56, roarU) + Math.sin(t * 22) * 0.06 * roarU;
    GK.armL.rotation.set(-0.35 - roarU * 0.65, 0, -0.28 - roarU * 0.35);
    GK.armR.rotation.set(-0.42 - roarU * 1.45, 0, 0.24 + roarU * 0.25);
    attachPropToHand(PROPS.goblin_cleaver, GK.handR, 0.28 - roarU * 0.85, 0.18, -0.22, 0, 0.2, 0.3);
    REFS.goblinAura.group.visible = roarU > 0.15;
    REFS.goblinAura.group.position.set(0, 0.08, -5.5);

    // Tiny outnumbered squad staring up in sheer scale awe across the massive colosseum!
    briggs.root.visible = true; setCharFace(briggs, 'briggs_shock'); briggs.root.position.set(0.0, 0, 12.0); briggs.root.rotation.y = Math.PI;
    tank.root.visible = true; setCharFace(tank, 'tank_grit'); tank.root.position.set(-3.2, 0, 12.8); tank.root.rotation.y = Math.PI - 0.12;
    rogue.root.visible = true; setCharFace(rogue, 'rogue_panic'); rogue.root.position.set(3.2, 0, 12.8); rogue.root.rotation.y = Math.PI + 0.12;
    archer.root.visible = true; setCharFace(archer, 'archer_panic'); archer.root.position.set(0.0, 0, 15.2); archer.root.rotation.y = Math.PI;

    if (u < 0.52) {
      // 03A: SWEEPING HIGH 3D AERIAL DRONE VIEW over the entire 76x76 Shattered Obsidian Colosseum!
      setCamFOV(62);
      hemiLight.intensity = 1.24; keyLight.intensity = 2.65;
      const du = u / 0.52;
      const ang = lerp(-0.62, 0.42, du);
      const rad = lerp(33.0, 25.5, du);
      camera.position.set(Math.sin(ang) * rad, lerp(25.5, 16.5, du), -2.0 + Math.cos(ang) * rad);
      activeFocalTarget.set(0.0, 6.2, -3.5);
    } else if (u < 0.78) {
      // 03B: Dramatic Low-Angle Hero Tilt-Up showcasing spiked pauldrons, glowing A-Rank chest core, tusks & iron crown!
      setCamFOV(56);
      const tu = (u - 0.52) / 0.26;
      camera.position.set(lerp(-4.5, 3.8, tu), lerp(2.8, 7.6, tu), lerp(9.2, 7.8, tu));
      activeFocalTarget.set(0.0, lerp(6.8, 10.6, tu), -5.2);
      activeSightIgnore = ['GoblinKing', 'GK_'];
    } else {
      // 03C: Tight monstrous roaring close-up — molten golden eyes, ivory tusks, rusted iron war-crown!
      setCamFOV(48);
      const sh = Math.sin(t * 54) * 0.14 * roarU;
      camera.position.set(1.8 + sh, 10.6 + Math.cos(t * 48) * 0.10, 3.4);
      activeFocalTarget.set(0.0, 10.8, -5.0);
      activeSightIgnore = ['GoblinKing', 'GK_'];
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 04: SQUAD ASSAULT — Briggs Charges First & Vaults for Wrist Slash!
  // ==========================================================================
  else if (id === 4) {
    SETS[2].visible = true;
    scene.background.setHex(0x240c10); scene.fog.color.setHex(0x321016); scene.fog.density = 0.009;
    hemiLight.color.setHex(0xffad88); hemiLight.groundColor.setHex(0x321614); hemiLight.intensity = 1.00;
    keyLight.color.setHex(0xffa462); keyLight.intensity = 2.35; keyLight.position.set(12, 20, 14);
    updateParticles(REFS.arenaEmbers, t, 'embers');

    GK.root.visible = true; GK.root.position.set(0, 0, -5.5); GK.torso.rotation.x = 0.12;
    GK.jaw.rotation.x = 0.34; GK.armR.rotation.x = -0.78;
    attachPropToHand(PROPS.goblin_cleaver, GK.handR, 0.35, 0.12, -0.18, 0, 0.2, 0.3);

    const sClash = seg('e2_s04_clash');
    const chargeU = segU(t, sc.start, sClash.start);
    const leapU = segU(t, sClash.start, sc.end);

    tank.root.visible = true; setCharFace(tank, 'tank_grit');
    tank.root.position.set(-4.2, 0, lerp(11.5, 4.2, easeOut(chargeU))); tank.root.rotation.y = Math.PI - 0.25;
    applyWalkStride(tank, t, 8.2, 0.45, 0);
    tank.armL.rotation.x = -1.25; attachPropToHand(PROPS.tower_shield, tank.handL, 0, Math.PI - 0.25, 0, 0.4, 0.2, -0.4);

    archer.root.visible = true; setCharFace(archer, 'archer_focus');
    archer.root.position.set(6.4, 0, 9.8); archer.root.rotation.y = Math.PI + 0.35;
    archer.armL.rotation.x = -1.45; archer.armR.rotation.x = -1.35;
    attachPropToHand(PROPS.ranger_bow, archer.handL, 0, Math.PI * 0.5 + 0.35, 0, -0.2, 0.1, -0.4);
    // Flaming arrows streaking from Archer straight toward Goblin King!
    for (const ar of REFS.fireArrows) {
      const f = (t * 1.45 + ar.userData.idx * 0.17) % 1;
      ar.visible = true;
      ar.position.set(lerp(5.8, -0.4 + (ar.userData.idx % 3 - 1) * 1.4, f), lerp(3.4, 7.2, f) + Math.sin(f * Math.PI) * 1.6, lerp(8.8, -4.8, f));
    }

    rogue.root.visible = true; setCharFace(rogue, 'rogue_smirk');
    rogue.root.position.set(lerp(4.2, 3.8, chargeU), 0, lerp(11.0, 0.2, easeOut(chargeU))); rogue.root.rotation.y = Math.PI + 0.52;
    applyWalkStride(rogue, t, 12.0, 0.62, 0);
    attachPropToHand(PROPS.rogue_dagger, rogue.handR, -0.8, Math.PI, 0.2, 0, 0, 0);

    briggs.root.visible = true; setCharFace(briggs, 'briggs_shout');
    REFS.briggsAura.group.visible = true;
    if (t < sClash.start) {
      briggs.root.position.set(0.6, 0, lerp(11.8, 3.2, easeOut(chargeU))); briggs.root.rotation.y = Math.PI;
      applyWalkStride(briggs, t, 11.2, 0.58, 0);
      briggs.armR.rotation.x = -1.15; attachPropToHand(PROPS.hunter_sword, briggs.handR, -0.5, Math.PI, 0.15, 0, 0.1, -0.2);
      REFS.briggsAura.group.position.copy(briggs.root.position);
      camera.position.set(-8.8, 6.2, 13.4); activeFocalTarget.set(0.0, 4.8, -2.5);
    } else {
      // 04B: Briggs vaults airborne off rubble driving his gilded saber down at the giant's wrist!
      const arcY = Math.sin(leapU * Math.PI) * 5.2;
      briggs.root.position.set(lerp(1.4, 2.4, leapU), arcY, lerp(4.2, -1.6, leapU));
      briggs.root.rotation.y = Math.PI - 0.18;
      briggs.torso.rotation.x = lerp(-0.35, 0.55, leapU);
      briggs.armR.rotation.x = lerp(-2.65, -0.55, easeOut(leapU));
      attachPropToHand(PROPS.hunter_sword, briggs.handR, -1.2 + leapU * 1.4, Math.PI, 0.2, 0, 0.1, -0.2);
      REFS.briggsAura.group.position.set(briggs.root.position.x, briggs.root.position.y, briggs.root.position.z);
      REFS.briggsArc.visible = leapU > 0.35;
      REFS.briggsArc.position.set(2.4, 5.2, -2.2); REFS.briggsArc.rotation.set(0.4, 0.3, leapU * 2.2);
      REFS.briggsArcMat.uniforms.uOpacity.value = Math.sin(clamp01((leapU - 0.35) / 0.65) * Math.PI) * 0.95;
      REFS.sparkHalo.position.set(2.6, 5.4, -2.8); REFS.sparkHalo.material.opacity = pulse(leapU, 0.68, 0.18) * 0.92;
      camera.position.set(9.4, 7.4, 6.2); activeFocalTarget.set(1.6, 5.8, -2.4);
      activeSightIgnore = ['GoblinKing', 'GK_'];
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 05: COLOSSAL CLEAVER SLAM — Tower Shield Cracks Dead in Half!
  // ==========================================================================
  else if (id === 5) {
    SETS[2].visible = true;
    scene.background.setHex(0x240a0e); scene.fog.color.setHex(0x340e14); scene.fog.density = 0.010;
    hemiLight.color.setHex(0xffa480); hemiLight.groundColor.setHex(0x321210); hemiLight.intensity = 0.98;
    keyLight.color.setHex(0xff9854); keyLight.intensity = 2.40; keyLight.position.set(10, 20, 12);
    updateParticles(REFS.arenaEmbers, t, 'embers');

    const hitT = kw('cracked', sc.start + sc.dur * 0.52);
    const windU = segU(t, sc.start, hitT - 0.25);
    const dropU = snapIn(t, hitT - 0.25, 0.25);
    const afterHit = t >= hitT;
    const dtH = Math.max(0, t - hitT);
    const kbU = easeOut(clamp01(dtH / 0.72));

    GK.root.visible = true; GK.root.position.set(0, 0, -4.8);
    GK.torso.rotation.x = lerp(-0.24, 0.36, dropU);
    GK.jaw.rotation.x = 0.42;
    GK.armR.rotation.x = lerp(-2.75, -0.35, dropU);
    attachPropToHand(PROPS.goblin_cleaver, GK.handR, lerp(-0.85, 1.38, dropU), 0.08, -0.10, 0, 0.2, 0.4);

    REFS.impactCrater.visible = afterHit;
    if (afterHit) {
      scatterArenaShards(REFS.arenaShards, dtH, -0.8, 0.6, 2.2, 1.35);
      REFS.shockRing.position.set(-0.8, 0.35, 2.2);
      REFS.shockRing.scale.setScalar(1.0 + dtH * 15.0);
      REFS.shockMat.opacity = Math.max(0, 0.85 - dtH * 1.15);
      warmPoint.color.setHex(0xff7824); warmPoint.intensity = Math.max(0, 16.0 - dtH * 18.0); warmPoint.position.set(-0.8, 2.2, 2.2);
    }

    // Tank braces steel tower shield -> splits dead in two halves & gets launched backward!
    tank.root.visible = true; setCharFace(tank, afterHit ? 'tank_panic' : 'tank_grit');
    tank.root.position.set(-1.6 - kbU * 3.8, Math.sin(kbU * Math.PI) * 3.2, 3.2 + kbU * 9.5);
    tank.root.rotation.set(-kbU * 1.35, Math.PI, kbU * 0.65);
    PROPS.tower_shield.visible = true;
    PROPS.tower_shield.position.set(-1.2, 1.9 + Math.sin(kbU * Math.PI) * 1.4, 2.2 + kbU * 3.0);
    if (afterHit && shL && shR) {
      shL.position.set(-kbU * 3.2, kbU * 1.4, kbU * 1.6); shL.rotation.set(kbU * 2.4, kbU * 1.8, kbU * 3.1);
      shR.position.set( kbU * 3.4, kbU * 1.6, kbU * 1.2); shR.rotation.set(-kbU * 2.1, -kbU * 1.5, -kbU * 2.8);
    }

    briggs.root.visible = true; setCharFace(briggs, 'briggs_grit');
    briggs.root.position.set(4.6, 0, 4.4 + kbU * 1.8); briggs.root.rotation.y = Math.PI + 0.35;
    attachPropToHand(PROPS.hunter_sword, briggs.handR, -0.6, Math.PI, 0.2, 0, 0.1, 0);

    const sh = afterHit ? Math.exp(-dtH * 10) * 0.42 : 0;
    if (!afterHit) {
      camera.position.set(-7.2, 5.6, 11.4); activeFocalTarget.set(0.0, 6.8, -4.0);
    } else {
      camera.position.set(8.4 + Math.sin(t * 72) * sh, 5.8 + Math.cos(t * 64) * sh, 12.2); activeFocalTarget.set(-1.0, 2.8, 3.0);
      activeSightIgnore = ['TowerShield', 'Plate_', 'Inlay_', 'Rim_'];
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 06: BRIGGS ATTACKING RELENTLESSLY — Millisecond 10-Slash Combo!
  // ==========================================================================
  else if (id === 6) {
    SETS[2].visible = true;
    REFS.impactCrater.visible = true;
    scene.background.setHex(0x260c12); scene.fog.color.setHex(0x361218); scene.fog.density = 0.010;
    hemiLight.color.setHex(0xffb48e); hemiLight.groundColor.setHex(0x321414); hemiLight.intensity = 1.02;
    keyLight.color.setHex(0xffa85c); keyLight.intensity = 2.45; keyLight.position.set(10, 18, 12);
    bloomPass.strength = 0.42;
    updateParticles(REFS.arenaEmbers, t, 'embers');

    // Rapid 0.48s alternating millisecond combat cuts as Briggs hacks furiously at shins & gauntlets!
    const cutIdx = Math.floor((t - sc.start) / 0.56) % 4;
    const locU = ((t - sc.start) % 0.56) / 0.56;
    const slash = easeOut(clamp01(locU / 0.36));

    GK.root.visible = true; GK.root.position.set(0, 0, -4.6);
    GK.torso.rotation.y = Math.sin(cutIdx * 1.4) * 0.22;
    GK.jaw.rotation.x = 0.26;
    GK.armL.rotation.x = -0.65 - (cutIdx === 2 ? 0.45 : 0);
    GK.armR.rotation.x = -0.52;
    attachPropToHand(PROPS.goblin_cleaver, GK.handR, 0.72, 0.1, -0.2, 0, 0.2, 0.3);

    const bPos = [[-2.6, 0.0, 0.4, 2.5], [2.8, 1.4, -0.4, -2.5], [-3.2, 2.4, -1.8, 2.2], [2.4, 0.2, 0.6, -2.6]][cutIdx];
    briggs.root.visible = true; setCharFace(briggs, cutIdx % 2 === 0 ? 'briggs_shout' : 'briggs_grit');
    briggs.root.position.set(bPos[0], bPos[1] * Math.sin(locU * Math.PI), bPos[2]);
    briggs.root.rotation.y = bPos[3];
    briggs.torso.rotation.y = lerp(-0.78, 0.78, slash) * (cutIdx % 2 === 0 ? 1 : -1);
    briggs.armR.rotation.x = lerp(-2.35, -0.45, slash);
    attachPropToHand(PROPS.hunter_sword, briggs.handR, -1.0 + slash * 1.4, briggs.root.rotation.y, 0.3, 0, 0.1, -0.2);

    REFS.briggsAura.group.visible = true; REFS.briggsAura.group.position.copy(briggs.root.position);
    REFS.briggsArc.visible = locU < 0.65;
    REFS.briggsArc.position.set(bPos[0] * 0.65, 2.4 + bPos[1] * 0.5, -1.4);
    REFS.briggsArc.rotation.set(0.35, cutIdx * 0.6, slash * 2.4);
    REFS.briggsArcMat.uniforms.uOpacity.value = Math.sin(clamp01(locU / 0.65) * Math.PI) * 0.95;

    // Sparks showering off impenetrable emerald-obsidian hide!
    REFS.sparkHalo.position.set(bPos[0] * 0.55, 2.6 + bPos[1] * 0.6, -2.4);
    REFS.sparkHalo.material.opacity = pulse(locU, 0.30, 0.14) * 1.0;
    warmPoint.color.setHex(0xffd262); warmPoint.intensity = pulse(locU, 0.30, 0.14) * 16.0; warmPoint.position.copy(REFS.sparkHalo.position);

    const sh = pulse(locU, 0.30, 0.10) * 0.24;
    const cams = [
      [[-7.8, 3.8, 5.8], [-2.2, 3.0, 0.2]],
      [[ 7.8, 4.2, 5.2], [ 2.4, 3.4, -0.4]],
      [[-6.8, 5.8, 4.2], [-2.8, 4.0, -1.6]],
      [[ 6.6, 3.0, 6.2], [ 2.0, 2.8, 0.4]],
    ];
    camera.position.set(cams[cutIdx][0][0] + Math.sin(t * 80) * sh, cams[cutIdx][0][1] + Math.cos(t * 72) * sh, cams[cutIdx][0][2]);
    activeFocalTarget.set(...cams[cutIdx][1]);
    activeSightIgnore = ['HunterLeader'];
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 07: BACKHAND SWAT & SQUAD PANICS / FLEES TOWARD SEALED RED GATE!
  // ==========================================================================
  else if (id === 7) {
    SETS[2].visible = true;
    REFS.impactCrater.visible = true;
    REFS.redGatePortal.group.visible = true;
    scene.background.setHex(0x260a10); scene.fog.color.setHex(0x360e16); scene.fog.density = 0.010;
    hemiLight.color.setHex(0xff9a82); hemiLight.groundColor.setHex(0x2e1214); hemiLight.intensity = 0.96;
    keyLight.color.setHex(0xff9054); keyLight.intensity = 2.30; keyLight.position.set(10, 18, 12);
    warmPoint.color.setHex(0xff2832); warmPoint.intensity = 10.0; warmPoint.position.set(0, 5.5, 20.5);
    updateParticles(REFS.arenaEmbers, t, 'embers');

    const sLeave = seg('e2_s07_leave');
    const swatU = snap(t, sc.start + 0.55, 0.42);
    const fleeU = segU(t, sLeave.start, sc.end);

    GK.root.visible = true; GK.root.position.set(0, 0, -4.6);
    GK.torso.rotation.y = lerp(-0.55, 0.72, swatU);
    GK.armL.rotation.set(-1.35, 0, lerp(-1.25, 0.65, swatU));
    GK.jaw.rotation.x = 0.44;
    attachPropToHand(PROPS.goblin_cleaver, GK.handR, 0.65, 0.1, -0.2, 0, 0.2, 0.3);

    briggs.root.visible = true; setCharFace(briggs, 'briggs_shock');
    briggs.root.position.set(-2.4, 0, 4.8); briggs.root.rotation.y = t < sLeave.start ? Math.PI : 0.25;
    attachPropToHand(PROPS.hunter_sword, briggs.handR, -0.5, briggs.root.rotation.y, 0.2, 0, 0.1, 0);

    if (t < sLeave.start) {
      // 07A: Monstrous backhand knocks Rogue & Archer flying into basalt rubble!
      rogue.root.visible = true; setCharFace(rogue, 'rogue_panic');
      rogue.root.position.set(lerp(2.2, 9.5, swatU), Math.sin(swatU * Math.PI) * 3.8, lerp(-0.6, 5.2, swatU));
      rogue.root.rotation.set(swatU * 1.2, 0.6, -swatU * 1.4);
      archer.root.visible = true; setCharFace(archer, 'archer_panic');
      archer.root.position.set(lerp(4.6, 11.8, swatU), Math.sin(swatU * Math.PI) * 2.8, lerp(2.0, 7.6, swatU));
      archer.root.rotation.set(swatU * 0.9, 0.4, -swatU * 1.1);
      camera.position.set(0.8, 5.2, 11.2); activeFocalTarget.set(3.2, 4.2, -1.5);
    } else {
      // 07B: Terrified squad sprints frantically toward the sealed crimson Red Gate leaving Briggs behind!
      tank.root.visible = true; setCharFace(tank, 'tank_panic'); tank.root.position.set(-2.6, 0, lerp(11.0, 19.2, fleeU));
      applyWalkStride(tank, t, 12.0, 0.68, 0);
      rogue.root.visible = true; setCharFace(rogue, 'rogue_panic'); rogue.root.position.set(0.4, 0, lerp(12.2, 20.4, fleeU));
      applyWalkStride(rogue, t + 0.3, 14.0, 0.72, 0);
      archer.root.visible = true; setCharFace(archer, 'archer_panic'); archer.root.position.set(3.2, 0, lerp(11.5, 19.6, fleeU));
      applyWalkStride(archer, t + 0.6, 13.0, 0.70, 0);
      camera.position.set(5.4, 4.6, 8.2); activeFocalTarget.set(0.2, 4.2, 20.5);
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 08: BRIGGS ALONE — Desperate Two-Minute Solo Battle & Exhaustion!
  // ==========================================================================
  else if (id === 8) {
    SETS[2].visible = true;
    REFS.impactCrater.visible = true;
    scene.background.setHex(0x220a0e); scene.fog.color.setHex(0x300e14); scene.fog.density = 0.011;
    hemiLight.color.setHex(0xff9c7c); hemiLight.groundColor.setHex(0x2c1212); hemiLight.intensity = 0.96;
    keyLight.color.setHex(0xff9452); keyLight.intensity = 2.35; keyLight.position.set(10, 18, 12);
    bloomPass.strength = 0.38;
    updateParticles(REFS.arenaEmbers, t, 'embers');

    const sStrain = seg('e2_s08_strain');
    GK.root.visible = true; GK.root.position.set(0, 0, -4.4);
    REFS.goblinAura.group.visible = true; REFS.goblinAura.group.position.set(0, 0.08, -4.4);

    briggs.root.visible = true;
    if (t < sStrain.start) {
      // 08A: Desperate solo parry & spinning low chop against the colossal cleaver!
      const ph = Math.floor((t - sc.start) / 0.85) % 3;
      const lu = ((t - sc.start) % 0.85) / 0.85;
      setCharFace(briggs, 'briggs_bruised');
      const bx = ph === 0 ? -1.4 : (ph === 1 ? 2.2 : -0.6);
      briggs.root.position.set(bx, 0, 1.4); briggs.root.rotation.y = Math.PI + (ph === 0 ? -0.25 : 0.25);
      briggs.torso.rotation.x = ph === 1 ? 0.42 : -0.18;
      briggs.armR.rotation.x = lerp(-1.85, -0.75, lu);
      attachPropToHand(PROPS.hunter_sword, briggs.handR, -0.8 + lu * 1.1, briggs.root.rotation.y, 0.35, 0, 0.1, -0.2);

      GK.armR.rotation.x = lerp(-1.85, -0.55, easeOut(lu));
      attachPropToHand(PROPS.goblin_cleaver, GK.handR, lerp(-0.3, 1.15, easeOut(lu)), 0.1, -0.15, 0, 0.2, 0.3);

      REFS.briggsArc.visible = lu < 0.55; REFS.briggsArc.position.set(bx, 2.8, 0.4); REFS.briggsArc.rotation.set(0.3, 0.2, lu * 2.0);
      REFS.briggsArcMat.uniforms.uOpacity.value = Math.sin(clamp01(lu / 0.55) * Math.PI) * 0.85;
      REFS.sparkHalo.position.set(bx * 0.5, 3.0, -0.2); REFS.sparkHalo.material.opacity = pulse(lu, 0.35, 0.15) * 0.95;

      const cams = [[[-5.8, 3.6, 6.4], [-1.2, 3.2, 1.2]], [[6.4, 3.8, 5.6], [1.8, 3.2, 1.2]], [[0.6, 2.8, 7.8], [-0.4, 3.4, 1.2]]];
      camera.position.set(...cams[ph][0]); activeFocalTarget.set(...cams[ph][1]);
      activeSightIgnore = ['HunterLeader'];
    } else {
      // 08B: Knees buckling, drenched in sweat & bruised under sheer A-Rank crimson pressure!
      const su = segU(t, sStrain.start, sc.end);
      setCharFace(briggs, 'briggs_bruised');
      const tremble = Math.sin(t * 42) * 0.04;
      briggs.root.position.set(0.0 + tremble, -0.42 * su, 3.6); briggs.root.rotation.y = 0.24;
      briggs.legL.rotation.x = -0.68 * su; briggs.legR.rotation.x = -0.58 * su;
      briggs.torso.rotation.x = 0.38 * su + Math.sin(t * 8) * 0.05;
      briggs.armR.rotation.x = -0.75; attachPropToHand(PROPS.hunter_sword, briggs.handR, 0.95, 0.24, 0.1, 0, 0.1, 0.1);
      GK.armR.rotation.x = -1.10; attachPropToHand(PROPS.goblin_cleaver, GK.handR, 0.25, 0.1, -0.15, 0, 0.2, 0.3);
      camera.position.set(1.8, 3.3, 8.8); activeFocalTarget.set(0.0, 3.3, 3.6);
      activeSightIgnore = ['HunterLeader'];
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 09: BRIGGS'S SUFFERING PEAK — Pauldron Caved In, Sword Snapped, Pillar Slam!
  // ==========================================================================
  else if (id === 9) {
    SETS[2].visible = true;
    REFS.impactCrater.visible = true;
    scene.background.setHex(0x26080c); scene.fog.color.setHex(0x360c12); scene.fog.density = 0.011;
    hemiLight.color.setHex(0xff9274); hemiLight.groundColor.setHex(0x2a1010); hemiLight.intensity = 0.96;
    keyLight.color.setHex(0xff8a4e); keyLight.intensity = 2.35; keyLight.position.set(10, 18, 12);
    updateParticles(REFS.arenaEmbers, t, 'embers');

    const snapT = kw('snapped', sc.start + sc.dur * 0.48);
    const hitU = snapIn(t, snapT - 0.30, 0.30);
    const afterSnap = t >= snapT;
    const dtS = Math.max(0, t - snapT);
    const flyU = easeOut(clamp01(dtS / 0.65));

    GK.root.visible = true; GK.root.position.set(0.4, 0, -2.5);
    GK.torso.rotation.y = lerp(-0.85, 0.85, hitU);
    GK.armR.rotation.set(-1.32, 0, lerp(1.15, -0.95, hitU));
    GK.jaw.rotation.x = 0.52;
    attachPropToHand(PROPS.goblin_cleaver, GK.handR, 1.35, lerp(-0.8, 0.9, hitU), 1.45, 0, 0.2, 0.3);

    briggs.root.visible = true;
    applyBriggsDent(briggs, afterSnap);
    setCharFace(briggs, afterSnap ? 'briggs_flinch' : 'briggs_shock');

    if (!afterSnap) {
      // 09A: Boot slips as colossal sideways cleaver sweeps straight into Briggs's guard!
      briggs.root.position.set(-1.2, 0, 3.2); briggs.root.rotation.y = Math.PI - 0.2;
      briggs.torso.rotation.z = -0.24 * hitU; briggs.armR.rotation.x = -1.45;
      attachPropToHand(PROPS.hunter_sword, briggs.handR, -0.35, Math.PI, 0.45, 0, 0.1, -0.2);
      camera.position.set(6.4, 4.2, 8.4); activeFocalTarget.set(-0.6, 3.6, 1.4);
    } else {
      // 09B: Gold pauldron visibly CAVED IN + Steel Blade SNAPS IN TWO + Slams into Impact Pillar (-10.8, 10.6)!
      const bx = lerp(-1.2, -9.2, flyU);
      const bz = lerp(3.2, 9.6, flyU);
      const by = Math.sin(flyU * Math.PI) * 2.6;
      briggs.root.position.set(bx, by, bz);
      briggs.root.rotation.set(-0.35 * flyU, 0.72, 0.45 * flyU);
      briggs.armR.rotation.x = -0.95;
      attachPropToHand(PROPS.broken_sword_hilt, briggs.handR, 0.4, 0.7, 0.3, 0, 0.1, 0.1);

      // Detached broken blade tip spinning wildly through the air!
      PROPS.broken_sword_tip.visible = true;
      PROPS.broken_sword_tip.position.set(lerp(-1.0, 4.2, flyU), 3.6 + Math.sin(flyU * Math.PI) * 3.8 - flyU * 2.2, lerp(3.0, 7.4, flyU));
      PROPS.broken_sword_tip.rotation.set(dtS * 12.0, dtS * 9.0, dtS * 14.0);

      // Exploding basalt debris when Briggs slams into ImpactPillar!
      if (dtS >= 0.55) {
        scatterArenaShards(REFS.arenaShards, dtS - 0.55, -10.2, 2.4, 10.2, 0.95);
      }
      REFS.sparkHalo.position.set(-1.2, 3.4, 3.0); REFS.sparkHalo.material.opacity = Math.max(0, 1.0 - dtS * 3.2);
      const sh = Math.exp(-dtS * 8) * 0.38;
      camera.position.set(lerp(-3.8, -4.4, flyU) + Math.sin(t * 70) * sh, 3.9 + Math.cos(t * 64) * sh, lerp(11.6, 15.8, flyU));
      activeFocalTarget.set(bx, 2.8, bz);
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 10: BROKEN BRIGGS CRAWLING — Execution Cleaver Raised High (~2:00 Mark!)
  // ==========================================================================
  else if (id === 10) {
    SETS[2].visible = true;
    REFS.impactCrater.visible = true;
    scene.background.setHex(0x1e070b); scene.fog.color.setHex(0x2a0a10); scene.fog.density = 0.011;
    hemiLight.color.setHex(0xff8e72); hemiLight.groundColor.setHex(0x240c0e); hemiLight.intensity = 0.92;
    keyLight.color.setHex(0xff844c); keyLight.intensity = 2.25; keyLight.position.set(10, 18, 12);
    warmPoint.color.setHex(0xff381c); warmPoint.intensity = 10.0; warmPoint.position.set(-3.5, 7.0, 2.5);
    updateParticles(REFS.arenaEmbers, t, 'embers');

    const sDoom = seg('e2_s10_doom');
    const raiseU = segU(t, sDoom.start, sc.end);

    // Bruised Briggs with DENTED GOLD PAULDRON sitting/dragging backward beside the cracked pillar!
    briggs.root.visible = true; applyBriggsDent(briggs, true);
    setCharFace(briggs, 'briggs_terror');
    briggs.root.position.set(-7.6 - u * 1.4, -0.82, 8.8 + u * 0.9);
    briggs.root.rotation.y = 2.35;
    briggs.legL.rotation.x = -1.35; briggs.legR.rotation.x = -1.10;
    briggs.torso.rotation.x = -0.22;
    briggs.armR.rotation.x = -0.62;
    attachPropToHand(PROPS.broken_sword_hilt, briggs.handR, 0.95, 2.35, 0.2, 0, 0, 0);

    // Enormous Goblin King stalking right up over Briggs & hoisting its colossal war-cleaver sky-high!
    GK.root.visible = true;
    GK.root.position.set(lerp(-1.2, -3.6, easeOut(u)), 0, lerp(0.8, 4.2, easeOut(u)));
    GK.root.rotation.y = -0.68;
    const stepBob = Math.abs(Math.sin(t * 4.2)) * 0.25 * (1 - raiseU);
    GK.root.position.y = stepBob;
    GK.jaw.rotation.x = lerp(0.18, 0.62, raiseU);
    GK.armR.rotation.x = lerp(-0.85, -2.82, easeOut(raiseU));
    attachPropToHand(PROPS.goblin_cleaver, GK.handR, lerp(0.45, -1.15, easeOut(raiseU)), -0.68, -0.15, 0, 0.2, 0.3);

    if (t < sDoom.start) {
      // 10A: FRONT-THREE-QUARTER close-up of terrified bruised Briggs showing visibly DENTED gold left pauldron & snapped blade stub!
      camera.position.set(-4.6, 2.65, 5.2); activeFocalTarget.set(-8.1, 2.35, 9.1);
      activeSightIgnore = ['HunterLeader'];
    } else {
      // 10B: Ground-level upward shot past terrified Briggs (left foreground) at the colossal Goblin King raising its cleaver!
      setCamFOV(58);
      camera.position.set(-1.8, 2.4, 13.6); activeFocalTarget.set(-3.6, 7.6, 4.2);
      activeSightIgnore = ['GoblinKing', 'GK_'];
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 11: QUIET 2:00 BEDROOM CAPSULE OPENING — Silent Mount Hua Ability Realization!
  // ==========================================================================
  else if (id === 11) {
    SETS[3].visible = true;
    scene.background.setHex(0x0a1426); scene.fog.color.setHex(0x0d192e); scene.fog.density = 0.018;
    hemiLight.color.setHex(0x7aaee4); hemiLight.groundColor.setHex(0x161e2c); hemiLight.intensity = 0.88;
    keyLight.color.setHex(0xa8d4ff); keyLight.intensity = 1.55; keyLight.position.set(5, 11, 6);
    REFS.aptWindowMat.color.setHex(0x18345c); REFS.aptWindowMat.emissive.setHex(0x224c86); REFS.aptWindowMat.emissiveIntensity = 0.85;
    updateParticles(REFS.aptDust, t, 'drift');

    const sPow = seg('e2_s11_power');
    const lidU = snap(t, sc.start + 0.35, 0.65);
    const sitU = snapInOut(t, sc.start + 0.80, 0.75);

    const capProp = PROPS.game_capsule; capProp.visible = true;
    // Rotate -PI/2 so open glass lid swings BACKWARD cleanly away from camera!
    capProp.position.set(-1.6, 0, -1.4); capProp.rotation.y = -Math.PI * 0.5; setCapsuleGlow(capProp, 0.82);
    const lid = capProp.getObjectByName('Capsule_LidPivot');
    if (lid) { lid.visible = true; lid.rotation.z = lerp(0.0, 1.32, lidU); }

    if (t < sPow.start) {
      // 11A: Soft quiet lid opening — Gary sits up calmly inside the dim bedroom!
      capProp.add(gary.root); gary.root.visible = true; if (gary.contactShadow) gary.contactShadow.visible = false;
      setCharFace(gary, u > 0.16 ? 'hero_soften' : 'hero_closed');
      gary.root.scale.setScalar(0.80);
      gary.root.position.set(0.0, lerp(1.70, 1.80, sitU), lerp(2.24, 1.25, sitU));
      gary.root.rotation.set(lerp(-Math.PI * 0.5, 0.0, sitU), 0, 0);
      gary.legL.rotation.x = lerp(0, -1.42, sitU); gary.legR.rotation.x = lerp(0, -1.42, sitU);
      camera.position.set(3.2, 4.6, 5.4); activeFocalTarget.set(-1.1, 2.8, -1.2);
      activeSightIgnore = ['GameCapsule', 'Lid', 'Wall_', 'Base', 'Glow', 'HeroHunter'];
    } else {
      // 11B: Calm Gary standing beside unobstructed cyan Mount Hua System Panel (left) + golden Qi flame over raised handL (right)!
      const powU = segU(t, sPow.start, sc.end);
      const flameU = snap(t, sPow.start + 0.55, 0.45);
      gary.root.visible = true; setCharFace(gary, 'hero_soften');
      gary.root.position.set(0.92, 0, 0.95); gary.root.rotation.y = -0.14;
      gary.armL.rotation.x = -1.28; gary.armL.rotation.z = -0.26;

      REFS.sc11SysPanel.visible = true;
      REFS.sc11SysPanel.scale.setScalar(0.88 * snap(t, sPow.start, 0.35));
      REFS.sc11SysPanel.position.set(-1.18, 3.68, 1.65); REFS.sc11SysPanel.rotation.y = 0.28;
      REFS.sc11SysMat.uniforms.uGlitch.value = 0.08;
      coldPoint.color.setHex(0x46e0ff); coldPoint.intensity = 6.2; coldPoint.position.set(-1.1, 3.8, 2.5);

      gary.root.updateMatrixWorld(true);
      if (gary.handL && flameU > 0.02) {
        gary.handL.getWorldPosition(_tmpVec);
        palmFlame1.visible = true; palmFlame1.position.copy(_tmpVec).add(new THREE.Vector3(0.04, 0.42 * flameU + 0.24, 0.18));
        palmFlame1.scale.setScalar(0.26 + flameU * 0.40);
        palmFlame2.visible = flameU > 0.15; palmFlame2.position.copy(_tmpVec).add(new THREE.Vector3(-0.12, 0.34 * flameU + 0.20, 0.24));
        palmFlame2.rotation.set(0.16, 0, 0.26); palmFlame2.scale.setScalar(0.18 + flameU * 0.30);
      }
      warmPoint.color.setHex(0xffa42c); warmPoint.intensity = flameU * 7.8; warmPoint.position.set(2.3, 3.3, 2.2);
      camera.position.set(lerp(0.35, 0.15, powU), 3.75, lerp(7.80, 6.95, powU));
      activeFocalTarget.set(0.05, 3.55, 1.15);
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 12: RED A-RANK SIREN FLASHES ON WINDOW -> GARY VANISHES INTO THE NIGHT!
  // ==========================================================================
  else if (id === 12) {
    SETS[3].visible = true;
    const strobe = 0.5 + 0.5 * Math.sin(t * 22);
    scene.background.setHex(0x160a14); scene.fog.color.setHex(0x1c0c16); scene.fog.density = 0.018;
    hemiLight.color.setHex(0xca7a88); hemiLight.groundColor.setHex(0x1a1016); hemiLight.intensity = 0.85;
    keyLight.color.setHex(0xff5258); keyLight.intensity = 1.65 + strobe * 1.2; keyLight.position.set(2.5, 6, -5);
    REFS.aptWindowMat.color.setHex(0x981622); REFS.aptWindowMat.emissive.setHex(0xff2030);
    REFS.aptWindowMat.emissiveIntensity = 1.2 + strobe * 1.4;
    warmPoint.color.setHex(0xff2432); warmPoint.intensity = 8.5 + strobe * 6.5; warmPoint.position.set(2.2, 4.4, -4.2);

    const dashU = snapIn(u, 0.62, 0.36);
    gary.root.visible = true; setCharFace(gary, 'hero_glow_eyes');
    gary.root.position.set(0.4 + dashU * 4.8, 0, 1.2 - dashU * 4.2);
    gary.root.rotation.y = lerp(0.28, 2.45, snap(u, 0.55, 0.25));
    gary.torso.rotation.x = dashU * 0.45;
    coldPoint.color.setHex(0x3ce4ff); coldPoint.intensity = 4.5 + dashU * 10.0; coldPoint.position.copy(gary.root.position).add(new THREE.Vector3(0, 3.4, 1.4));

    // Frame Gary's glowing cyan eyes FRONT-ON with strobing blood-red breach window glowing right behind his shoulder!
    camera.position.set(-1.0, 3.85, 6.4); activeFocalTarget.set(0.4, 3.65, 1.2);
    activeSightIgnore = ['HeroHunter'];
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 13: HEROIC ARRIVAL -> 620ms SILENCE -> BAREHANDED CLEAVER CATCH (2-FRAME B&W #1!)
  // ==========================================================================
  else if (id === 13) {
    SETS[2].visible = true;
    REFS.impactCrater.visible = true;
    scene.background.setHex(0x1c0a12); scene.fog.color.setHex(0x280e18); scene.fog.density = 0.011;
    hemiLight.color.setHex(0xd49692); hemiLight.groundColor.setHex(0x221014); hemiLight.intensity = 1.00;
    keyLight.color.setHex(0xffa462); keyLight.intensity = 2.40; keyLight.position.set(10, 18, 12);
    rimLight.color.setHex(0x70e0ff); rimLight.intensity = 1.85; rimLight.position.set(-8, 12, 10);
    bloomPass.strength = 0.42;
    updateParticles(REFS.arenaEmbers, t, 'embers');

    const [dStart, dEnd] = AUDIO_META.drops.catch;
    const afterCatch = t >= dEnd;
    const dtC = Math.max(0, t - dEnd);

    // EXACT 2-FRAME B&W MANGA IMPACT FLASH #1 ON BAREHANDED CLEAVER CATCH!
    gradePass.uniforms.uImpactFlash.value = evalTwoFrameImpact(t, dEnd);

    // Kneeling bruised Briggs with dented gold pauldron right behind Gary!
    briggs.root.visible = true; applyBriggsDent(briggs, true);
    setCharFace(briggs, afterCatch ? 'briggs_stunned' : 'briggs_closed');
    briggs.root.position.set(-1.6, -0.82, 7.6); briggs.root.rotation.y = Math.PI - 0.15;
    briggs.legL.rotation.x = -1.35; briggs.legR.rotation.x = -1.10;
    briggs.torso.rotation.x = afterCatch ? -0.18 : 0.25;

    // Enormous Goblin King driving its 8.4-unit war-cleaver straight down!
    const plungeU = t < dStart ? segU(t, sc.start, dStart) : 1.0;
    GK.root.visible = true; GK.root.position.set(0.0, 0, -2.6);
    GK.torso.rotation.x = lerp(-0.18, 0.34, easeIn(plungeU));
    GK.jaw.rotation.x = afterCatch ? 0.56 : 0.38;
    GK.armR.rotation.x = lerp(-2.72, -1.06, easeIn(plungeU));
    // Position colossal cleaver blade edge right at Gary's raised bare palm (0.0, 4.15, 3.85)!
    const cl = PROPS.goblin_cleaver; cl.visible = true;
    cl.position.set(0.25, lerp(11.4, 5.25, easeIn(plungeU)), lerp(-0.8, 3.35, easeIn(plungeU)));
    cl.rotation.set(lerp(-0.95, 1.38, easeIn(plungeU)), 0.08, -0.12);

    if (t >= dStart) {
      // Gary flashes directly between Briggs & the colossal plunging blade -> CATCHES IT DEAD BAREHANDED!!
      const arrU = snap(t, dStart, 0.18);
      gary.root.visible = true; setCharFace(gary, 'hero_glow_eyes');
      gary.root.position.set(lerp(5.5, 0.15, arrU), 0, 4.45); gary.root.rotation.y = Math.PI;
      gary.torso.rotation.x = -0.14;
      gary.armR.rotation.x = -2.42; gary.armR.rotation.z = 0.16;
      gary.armL.rotation.x = -0.45; gary.armL.rotation.z = -0.28;
      if (afterCatch) {
        REFS.garyAura.group.visible = true; REFS.garyAura.group.position.set(0.15, 0.06, 4.45);
        REFS.shockRing.position.set(0.15, 0.35, 4.45);
        REFS.shockRing.scale.setScalar(1.0 + dtC * 16.0);
        REFS.shockMat.opacity = Math.max(0, 0.88 - dtC * 1.10);
        REFS.sparkHalo.position.set(0.18, 4.55, 3.95);
        REFS.sparkHalo.material.opacity = Math.max(0, 1.0 - dtC * 2.4);
        coldPoint.color.setHex(0x3ae4ff); coldPoint.intensity = 14.0; coldPoint.position.set(0.2, 4.5, 5.2);
        scatterArenaShards(REFS.arenaShards, dtC, 0.15, 0.5, 4.45, 1.25);
      }
    }

    if (t < dStart) {
      // 13A: Colossal cleaver plunging toward eyes-shut Briggs!
      camera.position.set(5.4, 3.2, 10.2); activeFocalTarget.set(-0.6, 3.8, 4.6);
    } else if (t < dEnd) {
      // 13B: 620ms SILENCE — crisp heroic silhouette right under the descending steel!
      camera.position.set(4.8, 3.8, 7.6); activeFocalTarget.set(0.1, 4.0, 4.1);
      activeSightIgnore = ['HeroHunter'];
    } else {
      // 13C: POST-IMPACT — Gary holding the giant cleaver barehanded with blazing cyan Mount Hua aura & shockwave!
      const sh = Math.exp(-dtC * 11) * 0.34;
      setCamFOV(56);
      camera.position.set(5.6 + Math.sin(t * 76) * sh, 3.9 + Math.cos(t * 68) * sh, 9.6);
      activeFocalTarget.set(0.0, 4.4, 2.2);
      activeSightIgnore = ['HeroHunter'];
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 14: ULTRA-PRECISE MILLISECOND MOUNT HUA COUNTER-COMBO -> IRON CROWN FLYING!
  // ==========================================================================
  else if (id === 14) {
    SETS[2].visible = true;
    REFS.impactCrater.visible = true;
    REFS.plumPetals.visible = true;
    scene.background.setHex(0x1a0c18); scene.fog.color.setHex(0x261022); scene.fog.density = 0.010;
    hemiLight.color.setHex(0xc8b2e2); hemiLight.groundColor.setHex(0x241218); hemiLight.intensity = 1.04;
    keyLight.color.setHex(0xffc288); keyLight.intensity = 2.40; keyLight.position.set(10, 20, 12);
    rimLight.color.setHex(0x64e2ff); rimLight.intensity = 1.95; rimLight.position.set(-8, 16, 8);
    bloomPass.strength = 0.44;
    updateParticles(REFS.arenaEmbers, t, 'embers');
    updateParticles(REFS.plumPetals, t, 'petals');

    const crownT = kw('crown', sc.start + sc.dur * 0.68);
    const crownOff = t >= crownT;
    const dtCr = Math.max(0, t - crownT);

    GK.root.visible = true; GK.root.position.set(0, 0, -2.8);
    GK.crownPivot.visible = !crownOff;
    GK.armR.rotation.x = -1.12;
    attachPropToHand(PROPS.goblin_cleaver, GK.handR, 1.05, 0.1, -0.15, 0, 0.2, 0.3);

    gary.root.visible = true; setCharFace(gary, 'hero_battle');
    REFS.garyAura.group.visible = true;
    coldPoint.color.setHex(0x46e4ff); coldPoint.intensity = 11.0;

    if (u < 0.26) {
      // 14A: Beat 1 — Gary vaults vertically straight up the colossal angled iron cleaver shaft!
      const bu = u / 0.26;
      gary.root.position.set(lerp(1.2, 3.2, bu), lerp(1.6, 8.2, easeOut(bu)), lerp(2.8, -0.6, bu));
      gary.root.rotation.y = Math.PI - 0.35; gary.torso.rotation.x = 0.42;
      gary.legL.rotation.x = -0.85; gary.legR.rotation.x = 0.65;
      REFS.garyAura.group.position.copy(gary.root.position);
      coldPoint.position.copy(gary.root.position).add(new THREE.Vector3(0, 2, 2));
      camera.position.set(9.8, lerp(4.8, 9.2, bu), 7.2); activeFocalTarget.set(1.8, lerp(4.8, 8.6, bu), 0.2);
      activeSightIgnore = ['GoblinKing', 'GK_', 'HeroHunter'];
    } else if (u < 0.54) {
      // 14B: Beat 2 — Gary flash-steps across the Goblin King's giant spiked bone shoulder pauldron!
      const bu = (u - 0.26) / 0.28;
      gary.root.position.set(lerp(3.4, 2.2, bu), 9.4 + Math.sin(bu * Math.PI) * 1.1, lerp(-1.2, -2.0, bu));
      gary.root.rotation.y = -1.15; gary.torso.rotation.x = 0.38;
      applyWalkStride(gary, t, 18.0, 0.72, gary.root.position.y);
      GK.head.rotation.y = lerp(0.0, 0.42, bu); GK.jaw.rotation.x = 0.45;
      REFS.garyAura.group.position.copy(gary.root.position);
      coldPoint.position.copy(gary.root.position).add(new THREE.Vector3(0, 2, 2));
      camera.position.set(8.6, 12.6, 5.4); activeFocalTarget.set(1.2, 10.6, -2.0);
      activeSightIgnore = ['HeroHunter', 'GoblinKing', 'GK_'];
    } else if (!crownOff) {
      // 14C: Beat 3 — Blistering 3-hit mid-air Mount Hua palm barrage hammering the titan's jaw!
      const bu = clamp01((t - (sc.start + sc.dur * 0.54)) / Math.max(0.01, crownT - (sc.start + sc.dur * 0.54)));
      const strike = Math.floor(bu * 3);
      const sx = strike % 2 === 0 ? -2.2 : 2.2;
      gary.root.position.set(sx, 9.6, 0.4); gary.root.rotation.y = Math.PI + (sx < 0 ? 0.45 : -0.45);
      gary.armR.rotation.x = -1.85; gary.armL.rotation.x = -1.65;
      GK.head.rotation.y = sx < 0 ? 0.38 : -0.38; GK.head.rotation.x = -0.18; GK.jaw.rotation.x = 0.58;
      REFS.garyAura.group.position.copy(gary.root.position);
      REFS.garyArc.visible = true; REFS.garyArc.position.set(0.0, 10.8, -0.8); REFS.garyArc.rotation.set(0.25, 0, strike * 1.4 + bu * 3.0);
      REFS.garyArcMat.uniforms.uOpacity.value = 0.94;
      REFS.sparkHalo.position.set(0.0, 10.8, -1.2); REFS.sparkHalo.material.opacity = 0.92;
      coldPoint.position.set(0, 11.2, 1.5);
      camera.position.set(-sx * 2.8, 11.6, 7.6); activeFocalTarget.set(0.0, 10.8, -2.2);
    } else {
      // 14D: Beat 4 — Spinning Plum-Blossom Roundhouse Kick blasts the Rusted-Iron War-Crown flying across the arena!!
      const kickU = clamp01(dtCr / 0.85);
      gary.root.position.set(lerp(-1.8, -3.4, kickU), lerp(11.4, 9.2, kickU), lerp(0.4, 1.8, kickU));
      gary.root.rotation.set(0.25, Math.PI + kickU * 4.2, -0.45);
      gary.legR.rotation.x = -1.65;
      GK.head.rotation.set(-0.36 * easeOut(kickU), -0.58 * easeOut(kickU), 0);
      GK.torso.rotation.x = -0.18 * easeOut(kickU); GK.jaw.rotation.x = 0.62;
      REFS.garyAura.group.position.copy(gary.root.position);
      REFS.garyArc.visible = kickU < 0.72; REFS.garyArc.position.set(0.0, 11.8, -1.4); REFS.garyArc.rotation.set(0.15, 0, kickU * 3.8);
      REFS.garyArcMat.uniforms.uOpacity.value = Math.max(0, 0.96 - kickU * 1.3);

      // Loose rusted-iron crown spinning wildly across the colosseum!
      PROPS.goblin_crown_loose.visible = true;
      const cy = Math.max(0.42, 12.2 + 4.2 * dtCr - 9.8 * dtCr * dtCr);
      PROPS.goblin_crown_loose.position.set(0.4 + dtCr * 8.2, cy, -2.4 + dtCr * 5.6);
      PROPS.goblin_crown_loose.rotation.set(dtCr * 11.0, dtCr * 8.5, dtCr * 13.0);

      REFS.sparkHalo.position.set(0.0, 12.0, -2.0); REFS.sparkHalo.material.opacity = Math.max(0, 1.0 - dtCr * 3.0);
      coldPoint.position.set(0, 12.2, 1.0);
      camera.position.set(lerp(5.2, 8.8, kickU), lerp(12.2, 9.8, kickU), lerp(6.8, 9.2, kickU));
      activeFocalTarget.set(lerp(0.0, 3.6, kickU * 0.65), lerp(11.6, 8.4, kickU * 0.65), -1.8);
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 15: FINAL LUNGE -> 600ms SILENCE COIL -> ONE-STRIKE QI PALM (2-FRAME B&W #2!) -> CORE EJECT!
  // ==========================================================================
  else if (id === 15) {
    SETS[2].visible = true;
    REFS.impactCrater.visible = true;
    REFS.plumPetals.visible = true;
    scene.background.setHex(0x1a0a12); scene.fog.color.setHex(0x280e18); scene.fog.density = 0.010;
    hemiLight.color.setHex(0xd2a29e); hemiLight.groundColor.setHex(0x261214); hemiLight.intensity = 1.00;
    keyLight.color.setHex(0xffb46c); keyLight.intensity = 2.45; keyLight.position.set(10, 20, 12);
    rimLight.color.setHex(0x5ae2ff); rimLight.intensity = 1.90; rimLight.position.set(-8, 12, 10);
    bloomPass.strength = 0.45;
    updateParticles(REFS.arenaEmbers, t, 'embers');
    updateParticles(REFS.plumPetals, t, 'petals');

    const [dStart, dEnd] = AUDIO_META.drops.strike;
    const afterStrike = t >= dEnd;
    const dtF = Math.max(0, t - dEnd);
    const fallU = easeIn(clamp01((dtF - 0.55) / 1.45));

    // EXACT 2-FRAME B&W MANGA IMPACT FLASH #2 ON FINAL QI PALM CORE DETONATION!
    gradePass.uniforms.uImpactFlash.value = evalTwoFrameImpact(t, dEnd);

    // Crownless Goblin King lunges -> gets punched straight through chest -> crashes flat BACKWARD away from Gary & camera!
    GK.root.visible = true;
    GK.crownPivot.visible = false;
    GK.chestCore.visible = !afterStrike; // A-Rank Core blasted out on strike!
    const lungeZ = t < dStart ? lerp(-6.5, -1.5, easeIn(segU(t, sc.start, dStart))) : -1.5;
    GK.root.position.set(0, 0, lungeZ - (afterStrike ? easeOut(clamp01(dtF / 0.85)) * 4.2 : 0));
    GK.root.rotation.x = afterStrike ? -fallU * (Math.PI * 0.46) : 0.16;
    GK.jaw.rotation.x = afterStrike ? 0.65 * (1 - fallU * 0.6) : 0.52;
    GK.armL.rotation.x = afterStrike ? -0.45 : -1.45;
    GK.armR.rotation.x = afterStrike ? -0.35 : -1.65;
    if (!afterStrike) {
      REFS.goblinAura.group.visible = true; REFS.goblinAura.group.position.copy(GK.root.position);
      attachPropToHand(PROPS.goblin_cleaver, GK.handR, 0.35, 0.1, -0.15, 0, 0.2, 0.3);
    } else {
      // Cleaver drops to obsidian stone beside falling boss
      PROPS.goblin_cleaver.visible = true;
      PROPS.goblin_cleaver.position.set(4.8, 0.45, -2.2);
      PROPS.goblin_cleaver.rotation.set(Math.PI * 0.5, 0.4, 0.8);
    }

    // Gary sinks into calm low Mount Hua stance -> explodes forward with blazing Qi palm!
    gary.root.visible = true; setCharFace(gary, 'hero_glow_eyes');
    const coilU = t < dStart ? segU(t, sc.start + 0.5, dStart) : 1.0;
    const thrustU = afterStrike ? snap(t, dEnd, 0.16) : 0;
    gary.root.position.set(0, 0, lerp(7.8, 3.8, thrustU)); gary.root.rotation.y = Math.PI;
    gary.legL.rotation.x = -0.38 * coilU; gary.legR.rotation.x = 0.36 * coilU;
    gary.torso.rotation.y = lerp(-0.62, 0.52, thrustU);
    gary.armR.rotation.x = lerp(-0.42, -1.86, thrustU);
    REFS.garyAura.group.visible = true; REFS.garyAura.group.position.copy(gary.root.position);

    gary.root.updateMatrixWorld(true);
    if (gary.handR) {
      gary.handR.getWorldPosition(_tmpVec);
      palmFlame1.visible = true; palmFlame1.position.copy(_tmpVec).add(new THREE.Vector3(0, 0.15, -0.35));
      palmFlame1.rotation.set(-Math.PI * 0.5, 0, 0); palmFlame1.scale.setScalar(afterStrike ? 1.85 * Math.max(0.25, 1 - dtF * 0.4) : 0.72 + coilU * 0.45);
    }

    if (afterStrike) {
      REFS.shockRing.position.set(0, 4.5, 0.6); REFS.shockRing.rotation.x = 0; // vertical shockwave ring!
      REFS.shockRing.scale.setScalar(1.0 + dtF * 22.0);
      REFS.shockMat.opacity = Math.max(0, 0.92 - dtF * 1.05);
      scatterArenaShards(REFS.arenaShards, dtF, 0, 5.2, -1.2, 1.55);
      coldPoint.color.setHex(0x46e6ff); coldPoint.intensity = Math.max(4.0, 20.0 - dtF * 8.0); coldPoint.position.set(0, 5.0, 2.2);

      // Blazing Golden A-Rank Monster Core ejects out of the monster & bounces cleanly right to Gary's boot!
      const coreU = easeOut(clamp01((dtF - 1.25) / 1.45));
      if (dtF >= 1.15) {
        PROPS.monster_core.visible = true;
        const bounce = Math.abs(Math.sin(coreU * Math.PI * 2.5)) * (1 - coreU) * 3.4;
        PROPS.monster_core.position.set(lerp(0.0, 1.05, coreU), 0.15 + bounce, lerp(-1.2, 5.15, coreU));
        PROPS.monster_core.rotation.y = t * 3.8;
        accentPoint.color.setHex(0xffc638); accentPoint.intensity = 9.5; accentPoint.position.copy(PROPS.monster_core.position).add(new THREE.Vector3(0, 0.8, 0));
      }
    } else {
      REFS.shockRing.rotation.x = -Math.PI * 0.5;
    }

    if (t < dStart) {
      // 15A: Enormous crownless boss lunging toward calm Gary!
      camera.position.set(7.6, 5.2, 11.2); activeFocalTarget.set(0.0, 5.2, 0.6);
    } else if (t < dEnd) {
      // 15B: 600ms DEAD SILENCE COIL — razor-sharp low heroic Mount Hua stance close-up!
      camera.position.set(3.6, 3.2, 4.2); activeFocalTarget.set(0.0, 3.4, 7.6);
    } else if (dtF < 2.2) {
      // 15C: Blinding Qi palm impact shockwave + colossal Goblin King crashing flat!
      const sh = Math.exp(-dtF * 9) * 0.45;
      setCamFOV(58);
      camera.position.set(9.8 + Math.sin(t * 78) * sh, 6.8 + Math.cos(t * 70) * sh, 11.4);
      activeFocalTarget.set(0.0, 4.2, -1.2);
    } else {
      // 15D: Blazing Golden A-Rank Monster Core rolling right up to Gary's boot with fallen titan lying flat behind!
      camera.position.set(3.4, 2.3, 10.2); activeFocalTarget.set(0.6, 1.4, 4.6);
    }
    camera.lookAt(activeFocalTarget);
  }

  // ==========================================================================
  // SC 16: GOLDEN SUNRISE PAYOFF — "Carry my bags, Briggs, and try not to die."
  // ==========================================================================
  else {
    SETS[2].visible = true;
    REFS.impactCrater.visible = true;
    REFS.dawnRays.visible = true;
    REFS.plumPetals.visible = true;
    scene.background.setHex(0x6c4830); scene.fog.color.setHex(0x845a3c); scene.fog.density = 0.009;
    hemiLight.color.setHex(0xffe6b8); hemiLight.groundColor.setHex(0x463022); hemiLight.intensity = 1.12;
    keyLight.color.setHex(0xffd284); keyLight.intensity = 2.45; keyLight.position.set(-8, 18, -10);
    gradePass.uniforms.uWarmth.value = 0.42; bloomPass.strength = 0.36;
    updateParticles(REFS.plumPetals, t, 'petals');

    // Fallen colossal Goblin King lying defeated flat BACKWARD in background + loose rusted crown on stone!
    GK.root.visible = true; GK.crownPivot.visible = false; GK.chestCore.visible = false;
    GK.root.position.set(0.0, 0.0, -7.5); GK.root.rotation.x = -Math.PI * 0.46;
    PROPS.goblin_crown_loose.visible = true; PROPS.goblin_crown_loose.position.set(5.4, 0.25, -4.5); PROPS.goblin_crown_loose.rotation.set(0.2, 0.8, 0.4);

    // Kneeling stunned Briggs with VISIBLY DENTED gold left pauldron & snapped hilt!
    briggs.root.visible = true; applyBriggsDent(briggs, true);
    setCharFace(briggs, 'briggs_stunned');
    briggs.root.position.set(-1.95, -0.78, 5.4); briggs.root.rotation.y = 0.72;
    briggs.legL.rotation.x = -1.35; briggs.legR.rotation.x = -1.15;
    briggs.head.rotation.x = -0.28;
    attachPropToHand(PROPS.broken_sword_hilt, briggs.handR, 0.9, 0.72, 0.2, 0, 0, 0);

    // Standing Gary smirking coldly down beside blazing Golden A-Rank Monster Core & heavy porter pack!
    const sPay = seg('e2_s16_payback');
    gary.root.visible = true; setCharFace(gary, t >= sPay.start ? 'hero_payback' : 'hero_calm');
    gary.root.position.set(1.25, 0, 4.8); gary.root.rotation.y = -0.42;
    gary.head.rotation.x = 0.14;
    gary.armL.rotation.z = -0.14; gary.armR.rotation.z = 0.14;

    PROPS.monster_core.visible = true;
    PROPS.monster_core.position.set(0.05, 0.12 + Math.sin(t * 3.5) * 0.08, 5.75);
    PROPS.monster_core.rotation.y = t * 2.2;
    PROPS.heavy_pack.visible = true; PROPS.heavy_pack.position.set(-0.25, 0, 3.6); PROPS.heavy_pack.rotation.y = 0.45;
    accentPoint.color.setHex(0xffcc42); accentPoint.intensity = 9.2; accentPoint.position.set(0.05, 1.4, 5.8);

    // Stunned teammates watching in awe from distance
    tank.root.visible = true; setCharFace(tank, 'squad_awe'); tank.root.position.set(-6.2, 0, 12.2); tank.root.rotation.y = Math.PI - 0.35;
    rogue.root.visible = true; setCharFace(rogue, 'squad_awe'); rogue.root.position.set(5.8, 0, 11.8); rogue.root.rotation.y = Math.PI + 0.35;

    if (t < sPay.start) {
      // 16A: Wide golden sunrise triumph — Gary overlooking kneeling bruised Briggs & fallen Goblin King!
      camera.position.set(-0.4, 3.8, 12.6); activeFocalTarget.set(-0.2, 3.2, 4.4);
    } else {
      // 16B: Iconic final cold payback smirk close-up with blazing golden A-Rank core & sunrise rays!
      const pu = segU(t, sPay.start, sc.end);
      camera.position.set(lerp(0.15, 0.45, pu), lerp(3.4, 3.55, pu), lerp(10.2, 8.8, pu));
      activeFocalTarget.set(0.75, 3.45, 4.9);
    }
    camera.lookAt(activeFocalTarget);
  }

  // Update ONLY currently visible v5 Anime Power VFX groups (zero cross-scene leak!)
  for (const fn of VFX_UPDATERS) fn(t);
  keyLight.target.position.copy(activeFocalTarget);
  keyLight.target.updateMatrixWorld();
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

  const impactRe = /RED|GATE|A-RANK|GOBLIN|KING|CRACKED|DEAD|SNAPPED|KILL|QUIET|BAREHANDED|CROWN|PIERCED|CORE|CARRY|DIE/i;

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
      const dist = Math.hypot(
        pA.root.position.x - pB.root.position.x,
        pA.root.position.y - pB.root.position.y,
        pA.root.position.z - pB.root.position.z,
      );
      if (dist < 1.75) return { clear: false, hit: `GHOST_OVERLAP(${nA}+${nB})`, dist: Number(dist.toFixed(2)), targetDist: 1.75 };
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
    let skip = false;
    let cur = o;
    while (cur) {
      if (activeSightIgnore.some((k) => (cur.name || '').includes(k))) { skip = true; break; }
      cur = cur.parent;
    }
    if (skip) continue;
    return { clear: false, hit: o.name || o.type, dist: Number(h.distance.toFixed(2)), targetDist: Number(targetDist.toFixed(2)) };
  }
  return { clear: true, hit: null, dist: 0, targetDist: Number(targetDist.toFixed(2)) };
};

window.auditGeometryChecks = () => {
  const res = {};
  for (const [k, rig] of Object.entries(CHARS)) {
    resetChar(rig); rig.root.visible = true; rig.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rig.root);
    res[k] = { minY: Number(box.min.y.toFixed(4)), maxY: Number(box.max.y.toFixed(3)) };
    rig.root.visible = false;
  }
  resetGoblinKing(GK); GK.root.visible = true; GK.root.updateMatrixWorld(true);
  const gbox = new THREE.Box3().setFromObject(GK.root);
  res.goblin_king = { minY: Number(gbox.min.y.toFixed(4)), maxY: Number(gbox.max.y.toFixed(3)) };
  GK.root.visible = false;
  return res;
};

window.renderFrameJpg = (t, quality = 0.93) => {
  applyTimeline(t);
  composer.render();
  ctx.drawImage(glCanvas, 0, 0, W, H);
  drawKaraokeCaptions(t);
  return outCanvas.toDataURL('image/jpeg', quality).split(',')[1];
};

window.getDetCheckTime = () => AUDIO_META.drops.catch[1] + 0.14;

window.getGate2Picks = () => {
  const S = (n) => AUDIO_META.scenes[n - 1].start;
  const E = (n) => AUDIO_META.scenes[n - 1].end;
  const M = (n, frac = 0.5) => S(n) + (E(n) - S(n)) * frac;
  const [dCatchS, dCatchE] = AUDIO_META.drops.catch;
  const [dStrikeS, dStrikeE] = AUDIO_META.drops.strike;
  const s11p = seg('e2_s11_power');
  const s16p = seg('e2_s16_payback');

  return {
    sheet1: [
      ['01A C-Rank Gate Plaza',      M(1, 0.25)],
      ['01B Briggs Cocky Swagger',   M(1, 0.72)],
      ['02A Crimson Red Gate Lock',  M(2, 0.28)],
      ['02B A-Rank Override Panel',  M(2, 0.72)],
      ['03A 3D AERIAL DRONE VIEW',   M(3, 0.26)],
      ['03B Goblin King Tilt-Up',    M(3, 0.65)],
      ['03C Goblin King Roar CU',    M(3, 0.88)],
      ['04A Squad Assault Charge',   M(4, 0.28)],
      ['04B Briggs Vault Strike',    M(4, 0.76)],
    ],
    sheet2: [
      ['05A Cleaver Tower Windup',   M(5, 0.25)],
      ['05B Shield Split Crater',    kw('cracked', M(5, 0.65)) + 0.28],
      ['06A Briggs Flurry Cut 1',    M(6, 0.20)],
      ['06B Briggs Flurry Cut 2',    M(6, 0.52)],
      ['06C Briggs Sparks Hide',     M(6, 0.82)],
      ['07A Backhand Swat Squad',    M(7, 0.28)],
      ['07B Teammates Fleeing',      M(7, 0.75)],
      ['08A Briggs Solo Parry',      M(8, 0.28)],
      ['08B Briggs Knees Buckling',  M(8, 0.78)],
    ],
    sheet3: [
      ['09A Sideways Cleaver Sweep', M(9, 0.26)],
      ['09B Dent + Snap + Pillar',   kw('snapped', M(9, 0.62)) + 0.36],
      ['10A Bruised Briggs Dented',  M(10, 0.28)],
      ['10B Cleaver Raised Over',    M(10, 0.78)],
      ['11A Quiet Capsule Lid Open', S(11) + 1.45],
      ['11B Quiet Palm Qi + Panel',  s11p.start + 1.85],
      ['12A Red Window Siren Dash',  M(12, 0.45)],
      ['13A Cleaver Plunges Briggs', dCatchS - 0.35],
      ['13B 2-FRAME B&W CATCH!',     dCatchE + 0.02],
    ],
    sheet4: [
      ['13C Barehanded Catch Aura',  dCatchE + 0.32],
      ['14A Vault Up Cleaver Shaft', M(14, 0.16)],
      ['14B Sprint Giant Shoulder',  M(14, 0.40)],
      ['14C 3-Hit Palm Barrage',     M(14, 0.60)],
      ['14D Iron Crown Knocked Off', kw('crown', M(14, 0.78)) + 0.28],
      ['15A Crownless Boss Lunge',   dStrikeS - 0.55],
      ['15B 2-FRAME B&W FINALE!',    dStrikeE + 0.02],
      ['15C Boss Flat + Core Boot',  E(15) - 0.60],
      ['16B Carry My Bags Smirk!',   Math.min(AUDIO_META.duration - 1.2, s16p.start + 2.4)],
    ],
  };
};

// ============================================================================
// INIT
// ============================================================================
async function init() {
  try {
    await preloadFaces();
    const res = await fetch(`${PROJ_URL}/assets/audio/vo-words.json`);
    if (!res.ok) throw new Error('Missing vo-words.json');
    AUDIO_META = await res.json();

    const built = buildAllSets(scene, texLoader);
    SETS = built.sets; SHADERS = built.shaders; VFX_UPDATERS = built.vfxUpdaters; REFS = built.refs;
    buildPalmFlames();

    const charFiles = ['hero_hunter', 'hunter_leader', 'hunter_tank', 'hunter_rogue', 'hunter_archer'];
    const propFiles = [
      'goblin_cleaver', 'goblin_crown_loose', 'hunter_sword', 'broken_sword_hilt', 'broken_sword_tip',
      'tower_shield', 'rogue_dagger', 'ranger_bow', 'monster_core', 'game_capsule', 'heavy_pack',
    ];

    const [gkRoot, loadedChars, loadedProps] = await Promise.all([
      loadGLB('goblin_king.glb'),
      Promise.all(charFiles.map((n) => loadGLB(`${n}.glb`).then((r) => [n, r]))),
      Promise.all(propFiles.map((n) => loadGLB(`${n}.glb`).then((r) => [n, r]))),
    ]);

    enhanceGLB(gkRoot, true);
    gkRoot.visible = false; scene.add(gkRoot);
    GK = parseGoblinKingRig(gkRoot);

    for (const [n, root] of loadedChars) {
      enhanceGLB(root, false);
      root.visible = false; scene.add(root);
      CHARS[n] = parseCharRig(root, n);
    }
    for (const [n, root] of loadedProps) {
      enhanceGLB(root, false);
      root.visible = false; scene.add(root);
      PROPS[n] = root;
    }

    await new Promise((r) => setTimeout(r, 450));
    applyTimeline(0);
    composer.render();
    window.SCENE_READY = true;
  } catch (err) {
    console.error(err);
    window.SCENE_ERROR = String(err && err.stack ? err.stack : err);
  }
}

init();
