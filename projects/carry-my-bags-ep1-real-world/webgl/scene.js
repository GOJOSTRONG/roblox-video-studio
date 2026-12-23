// ============================================================================
// 'Carry My Bags — Episode 1: The E-Rank System & The Real World'
// Fast 4-Pillar Three.js PBR + v5 Anime Power VFX + Articulated R15 IK Engine
// + Solo-Leveling Animated Gradient Rank System UI + Active-Word Karaoke
// ============================================================================
// Locked 1:1 to verified 3-bus master audio (173.500s, 5,205 frames @ 30fps).
// 100% deterministic stateless evaluation f(t) — bit-identical on any machine!
// ============================================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { createR15Rig } from '/assets/engine/r15_rig.js';
import {
  clamp, lerp, smoothstep, easeOutCubic, easeInOutCubic, easeOutQuart,
  lerpPose, addPose, evalCombatBreathing, evalHairSpring,
} from '/assets/engine/animator.js';
import { applyDroneCamera, evalHeavyHitShake } from '/assets/engine/drone_camera.js';
import { createGlowSprite } from '/assets/vfx/anime_power_vfx.js';

import { CinematicGradeAOShader } from './shaders.js';
import { PBRMaterialLibrary, buildAllSets, updateParticles } from './sets.js';

const W = 1080, H = 1920;
const params = new URLSearchParams(location.search);
const GLSCALE = Math.max(0.50, Math.min(1.0, parseFloat(params.get('glscale') || '1.0')));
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
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

try {
  const gl = renderer.getContext();
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  window.GL_INFO = dbg
    ? `${gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL)} | ${gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)}`
    : gl.getParameter(gl.RENDERER);
} catch (_) { window.GL_INFO = 'WebGL'; }

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070c16);
scene.fog = new THREE.FogExp2(0x070c16, 0.016);

const camera = new THREE.PerspectiveCamera(54, W / H, 0.1, 160);

const composer = new EffectComposer(renderer);
composer.setSize(GL_W, GL_H);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(Math.floor(GL_W * 0.35), Math.floor(GL_H * 0.35)),
  0.34, 0.36, 0.88,
);
composer.addPass(bloomPass);
const gradePass = new ShaderPass(CinematicGradeAOShader);
gradePass.uniforms.uResolution.value.set(GL_W, GL_H);
composer.addPass(gradePass);
composer.addPass(new OutputPass());

// 3-Point Warm/Cold Split Lighting Rig
const hemiLight = new THREE.HemisphereLight(0x9ec4f0, 0x242a38, 0.92);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xe4f0ff, 1.95);
keyLight.position.set(6, 15, 10);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(512, 512);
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

const rimLight = new THREE.DirectionalLight(0x52c8ff, 1.20);
rimLight.position.set(-7, 9, -9);
scene.add(rimLight);

const warmPoint = new THREE.PointLight(0xff8428, 0.0, 26, 1.45);
scene.add(warmPoint);
const coldPoint = new THREE.PointLight(0x38d0ff, 0.0, 26, 1.45);
scene.add(coldPoint);
const accentPoint = new THREE.PointLight(0xffd84d, 0.0, 24, 1.45);
scene.add(accentPoint);

// Math / Timing Helpers
const segU = (t, t0, t1) => clamp((t - t0) / Math.max(0.001, t1 - t0), 0, 1);
const snap = (t, t0, dur) => easeOutCubic(clamp((t - t0) / Math.max(0.015, dur), 0, 1));
const snapIO = (t, t0, dur) => easeInOutCubic(clamp((t - t0) / Math.max(0.015, dur), 0, 1));
const pulse = (t, tc, width) => Math.exp(-Math.pow((t - tc) / Math.max(0.012, width), 2));

function evalTwoFrameImpact(t, impactTime) {
  const fCur = Math.round(t * 30);
  const fImp = Math.round(impactTime * 30);
  if (fCur === fImp) return 1.0;
  if (fCur === fImp + 1) return 2.0;
  return 0.0;
}

// Camera helper with damped heavy-hit shake
const HEAVY_HITS = [
  { t: 52.17, amp: 0.34, decay: 11.0, freq: 52.0 }, // 80kg pack chest slam!
  { t: 89.38, amp: 0.18, decay: 13.0, freq: 48.0 }, // crate crash on tile
  { t: 127.31, amp: 0.30, decay: 11.0, freq: 54.0 }, // capsule canopy slam!
  { t: 157.00, amp: 0.40, decay: 9.5,  freq: 56.0 }, // blazing glowing eyes snap!
  { t: 164.80, amp: 0.22, decay: 12.0, freq: 50.0 }, // Master Tom shocked jolt!
  { t: 170.55, amp: 0.30, decay: 10.5, freq: 54.0 }, // Part 2 cliffhanger slam!
];

function setCam(pos, look, fov = 54, t = 0, bankRad = 0) {
  const sh = evalHeavyHitShake(t, HEAVY_HITS);
  camera.fov = fov;
  camera.updateProjectionMatrix();
  camera.position.set(pos[0] + sh.dx, pos[1] + sh.dy, pos[2]);
  activeFocalTarget.set(look[0], look[1], look[2]);
  camera.up.set(0, 1, 0);
  camera.lookAt(activeFocalTarget);
  if (Math.abs(bankRad + sh.dRoll) > 1e-4) camera.rotateZ(bankRad + sh.dRoll);
  camera.updateMatrixWorld(true);
}

// ============================================================================
// ARTICULATED R15 POSE & IK CONTROLLERS
// ============================================================================
const _fL = new THREE.Vector3();
const _fR = new THREE.Vector3();

function addContactShadow(parent, radius = 1.05) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)'); grad.addColorStop(0.65, 'rgba(0,0,0,0.26)'); grad.addColorStop(1, 'rgba(0,0,0,0.0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }),
  );
  m.rotation.x = -Math.PI * 0.5;
  m.position.y = 0.018;
  m.userData.ignoreSightline = true;
  parent.add(m);
  return m;
}

/**
 * Standing/Action R15 stance with analytical 2-bone planted leg IK, living breathing & spring hair!
 */
function placeStance(rig, t, x, z, yaw, fkPose = {}, opts = {}) {
  const floorY = opts.floorY ?? 0.0;
  const spread = opts.spread ?? 0.50;
  const stagger = opts.stagger ?? 0.16;
  const breath = opts.breath ?? 1.0;
  const phase = opts.phase ?? 0.0;
  const impulses = opts.impulses || [];

  rig.resetPose();
  rig.root.visible = true;
  rig.root.position.set(x, floorY, z);
  rig.root.rotation.set(0, yaw, 0);

  const livePose = addPose(fkPose, evalCombatBreathing(t, phase, breath), 1.0);
  rig.applyFK(livePose);

  // Rotate local foot offsets by character yaw so feet always align cleanly with facing direction
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const lx = -spread, lz = -stagger;
  const rx =  spread, rz =  stagger;
  _fL.set(x + lx * cy + lz * sy, floorY, z - lx * sy + lz * cy);
  _fR.set(x + rx * cy + rz * sy, floorY, z - rx * sy + rz * cy);

  rig.groundPelvisToFeet(_fL, _fR, floorY);
  rig.solveLegIK('L', _fL, { floorY, footYaw: yaw - 0.10 });
  rig.solveLegIK('R', _fR, { floorY, footYaw: yaw + 0.10 });
  rig.enforceFloorGuard(floorY);

  const posFn = opts.posFn || (() => ({ x, y: floorY, z, yaw }));
  rig.applyHairSpring(evalHairSpring(t, posFn, impulses, 3));
  if (rig.contactShadow) rig.contactShadow.visible = true;
}

/**
 * Fluid articulated R15 Walk / Swagger / Heavy Haul Cycle with bending knees, bent arms & spring hair!
 */
function placeWalk(rig, t, posFn, opts = {}) {
  const freq = opts.freq ?? 6.8;
  const strideLen = opts.strideLen ?? 0.72;
  const liftH = opts.liftH ?? 0.30;
  const spread = opts.spread ?? 0.46;
  const swagger = opts.swagger ?? 0.0;
  const heavy = opts.heavy ?? 0.0;
  const extraFK = opts.extraFK || {};

  const p = posFn(t);
  const floorY = p.y ?? 0.0;
  const yaw = p.yaw ?? 0.0;
  const ph = t * freq + (opts.phase ?? 0.0);
  const s = Math.sin(ph);
  const c = Math.cos(ph);

  rig.resetPose();
  rig.root.visible = true;
  rig.root.position.set(p.x, floorY, p.z);
  rig.root.rotation.set(0, yaw, 0);

  const bob = Math.abs(s) * (heavy > 0.3 ? 0.06 : 0.10) - heavy * 0.20;
  const baseFK = {
    pelvisOffset: [0, bob, 0],
    pelvisRot: [heavy * 0.10, -s * (0.08 + swagger * 0.06), s * (0.03 + swagger * 0.05)],
    waistRot: [heavy * 0.24 + 0.05, s * (0.12 + swagger * 0.08), -s * swagger * 0.05],
    neckRot: [-heavy * 0.12, -s * 0.06, 0],
    headRot: [-heavy * 0.10, -s * 0.04, 0],
    upperArmL: [heavy > 0.4 ? -0.95 : -s * 0.52, 0, -(0.10 + swagger * 0.12)],
    lowerArmL: [heavy > 0.4 ? -1.15 : -0.35 - Math.max(0, s) * 0.42, 0, 0],
    upperArmR: [heavy > 0.4 ? -0.95 : s * 0.52, 0, (0.10 + swagger * 0.12)],
    lowerArmR: [heavy > 0.4 ? -1.15 : -0.35 - Math.max(0, -s) * 0.42, 0, 0],
  };
  rig.applyFK(addPose(baseFK, extraFK, 1.0));

  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const lFwd = s * strideLen;
  const rFwd = -s * strideLen;
  const lLift = Math.max(0, c) * liftH;
  const rLift = Math.max(0, -c) * liftH;

  _fL.set(p.x - spread * cy + lFwd * sy, floorY + lLift, p.z + spread * sy + lFwd * cy);
  _fR.set(p.x + spread * cy + rFwd * sy, floorY + rLift, p.z - spread * sy + rFwd * cy);

  rig.groundPelvisToFeet(_fL, _fR, floorY);
  rig.solveLegIK('L', _fL, { floorY, footYaw: yaw, footPitch: lLift * 0.45 });
  rig.solveLegIK('R', _fR, { floorY, footYaw: yaw, footPitch: rLift * 0.45 });
  rig.enforceFloorGuard(floorY);

  rig.applyHairSpring(evalHairSpring(t, posFn, opts.impulses || [], 3));
  if (rig.contactShadow) rig.contactShadow.visible = true;
}

/**
 * Seated R15 Pose (mattress / cave stone) with naturally bent knees & relaxed posture!
 */
function placeSeated(rig, t, x, ySeat, z, yaw, extraFK = {}, breath = 0.8) {
  rig.resetPose();
  rig.root.visible = true;
  rig.root.position.set(x, ySeat - 1.38, z);
  rig.root.rotation.set(0, yaw, 0);

  const seatFK = {
    pelvisOffset: [0, 0, 0],
    waistRot: [0.16, 0, 0],
    upperLegL: [-1.42, -0.14, 0],
    lowerLegL: [1.46, 0, 0],
    footL: [-0.04, 0, 0],
    upperLegR: [-1.42, 0.14, 0],
    lowerLegR: [1.46, 0, 0],
    footR: [-0.04, 0, 0],
  };
  rig.applyFK(addPose(addPose(seatFK, extraFK, 1.0), evalCombatBreathing(t, 0.4, breath), 1.0));
  rig.applyHairSpring(evalHairSpring(t, () => ({ x, y: ySeat, z, yaw }), [], 3));
  if (rig.contactShadow) rig.contactShadow.visible = false;
}

/**
 * Kneeling R15 Pose (on one bent knee — Sc 10 Public Firing!).
 */
function placeKneel(rig, t, x, z, yaw, extraFK = {}) {
  rig.resetPose();
  rig.root.visible = true;
  rig.root.position.set(x, 0, z);
  rig.root.rotation.set(0, yaw, 0);

  const kneelFK = {
    pelvisOffset: [0, -0.86, 0],
    pelvisRot: [0.10, 0, 0],
    waistRot: [0.22, 0, 0],
    upperLegL: [-1.35, -0.10, 0],
    lowerLegL: [1.45, 0, 0],
    upperLegR: [0.28, 0.10, 0],
    lowerLegR: [1.55, 0, 0],
    upperArmL: [-0.45, 0, -0.18],
    lowerArmL: [-0.65, 0, 0],
    upperArmR: [-0.45, 0, 0.18],
    lowerArmR: [-0.65, 0, 0],
  };
  rig.applyFK(addPose(addPose(kneelFK, extraFK, 1.0), evalCombatBreathing(t, 1.1, 0.9), 1.0));
  rig.enforceFloorGuard(0.0);
  rig.applyHairSpring(evalHairSpring(t, () => ({ x, y: 0, z, yaw }), [], 3));
  if (rig.contactShadow) rig.contactShadow.visible = true;
}

/**
 * Supine Sleeping R15 Pose (inside game capsule or Mount Hua silk bed!).
 */
function placeSleeping(rig, t, x, ySurface, z, yaw = 0, scale = 0.84, extraFK = {}, impulses = []) {
  rig.resetPose();
  rig.root.visible = true;
  rig.root.position.set(x, ySurface, z);
  rig.root.rotation.set(-Math.PI * 0.5, 0, yaw);
  rig.root.scale.setScalar(scale);

  const b = Math.sin(t * 2.2) * 0.03;
  const sleepFK = {
    waistRot: [b, 0, 0],
    upperArmL: [0.06, 0, -0.14],
    lowerArmL: [-0.24, 0, 0],
    upperArmR: [0.06, 0, 0.14],
    lowerArmR: [-0.24, 0, 0],
    upperLegL: [0.04, 0, -0.05],
    lowerLegL: [0.08, 0, 0],
    upperLegR: [0.04, 0, 0.05],
    lowerLegR: [0.08, 0, 0],
  };
  rig.applyFK(addPose(sleepFK, extraFK, 1.0));
  rig.applyHairSpring(evalHairSpring(t, () => ({ x, y: ySurface, z, yaw }), impulses, 3));
  if (rig.contactShadow) rig.contactShadow.visible = false;
}

// ============================================================================
// GLOBAL ASSET STATE
// ============================================================================
const texLoader = new THREE.TextureLoader();
const gltfLoader = new GLTFLoader();
const pbrLib = new PBRMaterialLibrary(texLoader);

let AUDIO_META = null;
let SETS = null, SHADERS = [], REFS = {}, UI = {}, VFX = {};
const RIGS = {};
const PROPS = {};
let eyeFlareL = null, eyeFlareR = null;
let murimEyeFlareL = null, murimEyeFlareR = null;
let murimEyeHaloL = null, murimEyeHaloR = null;
const _handW = new THREE.Vector3();

let activeFocalTarget = new THREE.Vector3(0, 3.0, 0);
let activeSightIgnore = [];

function loadGLB(url) {
  return new Promise((resolve, reject) => {
    gltfLoader.load(url, (gltf) => {
      gltf.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      resolve(gltf.scene);
    }, undefined, reject);
  });
}

async function init() {
  try {
    const resp = await fetch('/projects/carry-my-bags-ep1-real-world/assets/audio/vo-words.json');
    AUDIO_META = await resp.json();

    const built = buildAllSets(scene, texLoader, pbrLib);
    SETS = built.sets; SHADERS = built.animatedShaders; REFS = built.refs; UI = built.ui; VFX = built.vfx;

    // 1. Load all 6 articulated R15 character GLBs
    const M_EP1 = '/projects/carry-my-bags-ep1-real-world/assets/models';
    const [gEarth, gMurim, gBriggs, gSquad1, gSquad2, gBoss, gTom] = await Promise.all([
      loadGLB(`${M_EP1}/gary_earth_r15.glb`),
      loadGLB(`${M_EP1}/gary_murim_r15.glb`),
      loadGLB(`${M_EP1}/briggs_r15.glb`),
      loadGLB(`${M_EP1}/hunter_squad_r15.glb`),
      loadGLB(`${M_EP1}/hunter_squad_r15.glb`),
      loadGLB(`${M_EP1}/boss_r15.glb`),
      loadGLB(`${M_EP1}/master_tom_r15.glb`),
    ]);

    RIGS.garyEarth = createR15Rig(gEarth, 'GaryEarth');
    RIGS.garyMurim = createR15Rig(gMurim, 'GaryMurim');
    RIGS.briggs    = createR15Rig(gBriggs, 'Briggs');
    RIGS.squad1    = createR15Rig(gSquad1, 'Squad1');
    RIGS.squad2    = createR15Rig(gSquad2, 'Squad2');
    RIGS.boss      = createR15Rig(gBoss, 'GuildBoss');
    RIGS.masterTom = createR15Rig(gTom, 'MasterTom');

    for (const r of Object.values(RIGS)) {
      r.contactShadow = addContactShadow(r.root, 1.05);
      r.root.visible = false;
      scene.add(r.root);
    }

    // 2. Load crisp anime expression textures onto exact character skin RGBs!
    const F_EP1 = '/projects/carry-my-bags-ep1/assets/textures/faces';
    const F_NEW = '/projects/carry-my-bags-ep1-real-world/assets/textures/faces';
    await Promise.all([
      RIGS.garyEarth.loadExpressions({
        neutral:   `${F_EP1}/hero_tired.png`,
        tired:     `${F_EP1}/hero_tired.png`,
        shock:     `${F_EP1}/hero_shock.png`,
        flinch:    `${F_EP1}/hero_flinch.png`,
        grit:      `${F_EP1}/hero_grit.png`,
        stoic:     `${F_EP1}/hero_stoic.png`,
        closed:    `${F_EP1}/hero_closed.png`,
        wry:       `${F_NEW}/hero_wry.png`,
        gold_eyes: `${F_NEW}/gary_eyes_gold.png`,
        payback:   `${F_EP1}/hero_payback.png`,
      }, [244, 210, 184]),
      RIGS.garyMurim.loadExpressions({
        neutral:   `${F_EP1}/hero_stoic.png`,
        closed:    `${F_EP1}/hero_closed.png`,
        shock:     `${F_EP1}/hero_shock.png`,
        stoic:     `${F_EP1}/hero_stoic.png`,
        wry:       `${F_NEW}/hero_wry.png`,
        grit:      `${F_EP1}/hero_grit.png`,
        gold_eyes: `${F_NEW}/gary_eyes_gold.png`,
      }, [244, 210, 184]),
      RIGS.briggs.loadExpressions({
        neutral: `${F_EP1}/briggs_sneer.png`,
        sneer:   `${F_EP1}/briggs_sneer.png`,
      }, [238, 200, 174]),
      RIGS.squad1.loadExpressions({ neutral: `${F_EP1}/bully_mock.png` }, [234, 196, 170]),
      RIGS.squad2.loadExpressions({ neutral: `${F_EP1}/bully_mock.png` }, [234, 196, 170]),
      RIGS.boss.loadExpressions({ neutral: `${F_EP1}/boss_sneer.png` }, [238, 206, 186]),
      RIGS.masterTom.loadExpressions({
        neutral: `${F_EP1}/master_wise.png`,
        shock:   `${F_NEW}/master_tom_shock.png`,
      }, [232, 198, 174]),
    ]);

    // Attach razor-sharp pinpoint additive golden iris gleams onto BOTH GaryEarth & GaryMurim head bones!
    eyeFlareL = createGlowSprite('#ffe14d', 0.24, 0.0);
    eyeFlareR = createGlowSprite('#ffe14d', 0.24, 0.0);
    eyeFlareL.position.set(-0.24, 0.56, 0.62);
    eyeFlareR.position.set( 0.24, 0.56, 0.62);
    eyeFlareL.userData.ignoreSightline = true;
    eyeFlareR.userData.ignoreSightline = true;
    RIGS.garyEarth.bones.head.add(eyeFlareL, eyeFlareR);

    murimEyeFlareL = createGlowSprite('#ffe14d', 0.42, 0.0);
    murimEyeFlareR = createGlowSprite('#ffe14d', 0.42, 0.0);
    murimEyeFlareL.position.set(-0.24, 0.56, 0.63);
    murimEyeFlareR.position.set( 0.24, 0.56, 0.63);
    murimEyeFlareL.userData.ignoreSightline = true;
    murimEyeFlareR.userData.ignoreSightline = true;
    murimEyeHaloL = createGlowSprite('#00f0ff', 0.62, 0.0);
    murimEyeHaloR = createGlowSprite('#00f0ff', 0.62, 0.0);
    murimEyeHaloL.position.set(-0.24, 0.56, 0.62);
    murimEyeHaloR.position.set( 0.24, 0.56, 0.62);
    murimEyeHaloL.userData.ignoreSightline = true;
    murimEyeHaloR.userData.ignoreSightline = true;
    RIGS.garyMurim.bones.head.add(murimEyeFlareL, murimEyeFlareR, murimEyeHaloL, murimEyeHaloR);

    // 3. Load hero environment props
    const P_BASE = '/projects/carry-my-bags/assets/models';
    const P_EP1  = '/projects/carry-my-bags-ep1/assets/models';
    const propEntries = [
      ['heavy_pack',       `${P_BASE}/heavy_pack.glb`],
      ['monster_core',     `${P_BASE}/monster_core.glb`],
      ['stained_blade',    `${P_BASE}/stained_blade.glb`],
      ['game_capsule',     `${P_BASE}/game_capsule.glb`],
      ['phone_cam',        `${P_BASE}/phone_cam.glb`],
      ['road_barrier',     `${P_BASE}/road_barrier.glb`],
      ['overturned_car',   `${P_BASE}/overturned_car.glb`],
      ['towering_monster', `${P_BASE}/towering_monster.glb`],
      ['cave_meal_props',  `${P_BASE}/cave_meal_props.glb`],
      ['mount_hua_sword',  `${P_EP1}/mount_hua_sword.glb`],
    ];
    const loadedProps = await Promise.all(propEntries.map(([, u]) => loadGLB(u)));
    propEntries.forEach(([k], i) => {
      PROPS[k] = loadedProps[i];
      PROPS[k].visible = false;
      scene.add(PROPS[k]);
    });
    PROPS.road_barrier2 = PROPS.road_barrier.clone(true);
    PROPS.road_barrier2.visible = false;
    scene.add(PROPS.road_barrier2);

    // Upgrade HeavyPack canvas, gleaming StainedBlade steel, radiant cyan MonsterCore & GameCapsule steel PBR!
    const canvasMat = pbrLib.get('pack_canvas', 2, 2, { nrm: 1.0, ao: 0.72 });
    PROPS.heavy_pack.traverse((o) => { if (o.isMesh && o.name === 'Body') o.material = canvasMat; });
    const brightSteelMat = new THREE.MeshStandardMaterial({
      color: 0xe6f2ff, emissive: 0x223854, emissiveIntensity: 0.45, roughness: 0.16, metalness: 0.88,
    });
    const grimeStainMat = new THREE.MeshStandardMaterial({
      color: 0x1a261c, roughness: 0.90, metalness: 0.08,
    });
    PROPS.stained_blade.traverse((o) => {
      if (!o.isMesh) return;
      if (o.name.includes('Blade') || o.name === 'Tip') o.material = brightSteelMat;
      if (o.name.includes('Stain')) o.material = grimeStainMat;
    });
    const coreCrystalMat = new THREE.MeshStandardMaterial({
      color: 0x52e8ff, emissive: 0x0ea5e9, emissiveIntensity: 1.15, roughness: 0.12, metalness: 0.25,
    });
    PROPS.monster_core.traverse((o) => { if (o.isMesh) o.material = coreCrystalMat; });
    const capSteelMat = pbrLib.get('capsule_steel', 2, 2, { nrm: 0.88, roughness: 0.54, metalness: 0.65 });
    PROPS.game_capsule.traverse((o) => {
      if (o.isMesh && o.name === 'Base') o.material = capSteelMat;
      if (o.isMesh && o.name.includes('LidGlass')) {
        o.material = o.material.clone();
        o.material.transparent = true;
        o.material.opacity = 0.22;
        o.material.depthWrite = false;
      }
    });

    // Ensure Lilita One font is loaded before first caption render
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }

    window.SCENE_READY = true;
  } catch (e) {
    console.error(e);
    window.SCENE_ERROR = String(e.stack || e);
  }
}

function hideAll() {
  for (const s of Object.values(SETS)) s.visible = false;
  for (const r of Object.values(RIGS)) {
    r.resetPose();
    r.root.visible = false;
  }
  for (const p of Object.values(PROPS)) {
    if (p.parent !== scene) scene.add(p); // Always un-parent hand-attached props cleanly!
    p.visible = false;
    p.position.set(0, 0, 0);
    p.rotation.set(0, 0, 0);
    p.scale.set(1, 1, 1);
  }
  for (const u of Object.values(UI)) {
    u.mesh.visible = false;
    u.mesh.rotation.set(0, 0, 0);
    u.mesh.scale.set(1, 1, 1);
  }
  for (const v of Object.values(VFX)) v.group.visible = false;
  REFS.shatterGroup.visible = false;
  if (REFS.crystalGrp) REFS.crystalGrp.visible = true;
  if (REFS.hallGuildCrest) REFS.hallGuildCrest.visible = true;
  if (REFS.voidPetal) REFS.voidPetal.visible = true;
  if (REFS.plumPlate) REFS.plumPlate.visible = false;
  if (REFS.plumSteelBack) REFS.plumSteelBack.visible = false;
  if (REFS.mountHuaQiSeal) REFS.mountHuaQiSeal.material.opacity = 0;
  if (REFS.huaSwirlPetals) REFS.huaSwirlPetals.visible = false;
  if (REFS.huaSwordGlow) REFS.huaSwordGlow.material.opacity = 0;
  if (REFS.guildCanteen) REFS.guildCanteen.visible = false;
  if (REFS.phoneFlashSprite) REFS.phoneFlashSprite.visible = false;
  if (REFS.guildCoins) for (const c of REFS.guildCoins) c.visible = false;
  if (REFS.gateSplash) for (const sp of REFS.gateSplash) sp.visible = false;
  if (REFS.caveCopperCoin) REFS.caveCopperCoin.visible = false;
  if (REFS.caveRag) REFS.caveRag.visible = false;
  if (REFS.aptMistPuffs) for (const sp of REFS.aptMistPuffs) sp.visible = false;
  if (REFS.aptEmbers) REFS.aptEmbers.visible = false;
  if (eyeFlareL) { eyeFlareL.material.opacity = 0; eyeFlareR.material.opacity = 0; }
  if (murimEyeFlareL) { murimEyeFlareL.material.opacity = 0; murimEyeFlareR.material.opacity = 0; }
  if (murimEyeHaloL) { murimEyeHaloL.material.opacity = 0; murimEyeHaloR.material.opacity = 0; }

  warmPoint.intensity = 0;
  coldPoint.intensity = 0;
  accentPoint.intensity = 0;
  gradePass.uniforms.uImpactFlash.value = 0;
  gradePass.uniforms.uBlackFade.value = 0;
  gradePass.uniforms.uWarmth.value = 0;
  gradePass.uniforms.uAOStrength.value = 0.28;
  gradePass.uniforms.uVignette.value = 0.24;
  bloomPass.strength = 0.34;
  activeSightIgnore = [];
}

function focusShadowAt(x, y, z) {
  keyLight.target.position.set(x, y, z);
  keyLight.position.set(x + 6, y + 14, z + 10);
  keyLight.target.updateMatrixWorld();
}

// ============================================================================
// MASTER 15-SCENE CHOREOGRAPHY (70+ SNAPPY SHOTS LOCKED TO VERIFIED AUDIO)
// ============================================================================
function updateScene(t) {
  hideAll();
  for (const sh of SHADERS) {
    if (sh.uniforms && sh.uniforms.uTime) sh.uniforms.uTime.value = t;
  }
  gradePass.uniforms.uTime.value = t;

  const { garyEarth, garyMurim, briggs, squad1, squad2, boss, masterTom } = RIGS;

  // ==========================================================================
  // SC 01 (0.00 – 12.90): CITY GATE, WRIST RANK HUD & MONSTER CORE ECONOMY
  // ==========================================================================
  if (t < 12.90) {
    SETS.cityGate.visible = true;
    scene.background.setHex(0x061020);
    scene.fog.color.setHex(0x061020);
    scene.fog.density = 0.015;
    hemiLight.color.setHex(0x88b8e8); hemiLight.groundColor.setHex(0x182232); hemiLight.intensity = 0.90;
    keyLight.color.setHex(0xcce6ff); keyLight.intensity = 1.65;
    rimLight.color.setHex(0x38d8ff); rimLight.intensity = 1.50;
    coldPoint.color.setHex(0x38d8ff); coldPoint.position.set(0, 5.2, -5.5); coldPoint.intensity = 9.0;
    gradePass.uniforms.uWarmth.value = -0.22;

    // Portal Only (ZERO monster inside the Gate!) — tears open dramatically on 'blue gates tore open' (6.60->8.80s)!
    const portalOpenScale = t < 6.60 ? 0.92 : lerp(0.16, 1.08, snapIO(t, 6.60, 2.25));
    VFX.cityGate.group.scale.setScalar(portalOpenScale);
    VFX.cityGate.update(t, t < 6.60 ? 0.85 : lerp(0.45, 1.0, snap(t, 6.60, 1.2)));
    updateParticles(REFS.cityRain, t, 'rain');

    // Barricades & wrecked car framing the pure cyan Dimensional Portal (NO monster!)
    PROPS.road_barrier.visible = true; PROPS.road_barrier.position.set(-4.6, 0, -4.6); PROPS.road_barrier.rotation.y = 0.28;
    PROPS.road_barrier2.visible = true; PROPS.road_barrier2.position.set(4.8, 0, -4.4); PROPS.road_barrier2.rotation.y = -0.32;
    PROPS.overturned_car.visible = true; PROPS.overturned_car.position.set(6.4, 0, -7.2); PROPS.overturned_car.rotation.y = -0.55;

    // Gary standing front-left raising his wrist (Rank HUD kept HIDDEN in Scene 1 so Scene 2 is the true reveal!)
    const wristU = snap(t, 0.95, 0.55);
    garyEarth.setExpression('tired');
    placeStance(garyEarth, t, -1.65, 2.2, 0.25, {
      waistRot: [0.04, 0.14, 0],
      headRot: [lerp(0.18, 0.06, wristU), lerp(-0.1, 0.28, wristU), 0],
      upperArmR: [lerp(-0.10, -1.05, wristU), 0.12, 0.18],
      lowerArmR: [lerp(-0.25, -1.20, wristU), 0, 0],
      upperArmL: [-0.08, 0, -0.14],
      lowerArmL: [-0.28, 0, 0],
    }, { phase: 0.2 });

    // Subtle mysterious cyan-slate light on Gary's raised wrist (no rank letter revealed yet!)
    if (t >= 1.15 && t < 6.60) {
      accentPoint.color.setHex(0x64b8e8);
      accentPoint.position.set(-0.65, 3.05, 3.05);
      accentPoint.intensity = 2.8 * snap(t, 1.15, 0.35);
    }

    // Briggs swaggering past midground (Rank cards stay hidden until the Scene 2 Awakening Crystal reveal!)
    briggs.setExpression('sneer');
    const bPos = (ts) => ({ x: lerp(3.4, 1.8, segU(ts, 0.0, 6.6)), y: 0, z: lerp(-0.5, 3.0, segU(ts, 0.0, 6.6)), yaw: -0.25 });
    if (t < 6.60) {
      placeWalk(briggs, t, bPos, { freq: 5.8, swagger: 0.85, strideLen: 0.65 });
    } else {
      placeStance(briggs, t, 2.3, 1.4, -0.45, {
        upperArmR: [-0.95, -0.15, 0.22], lowerArmR: [-0.95, 0, 0],
        headRot: [0.05, -0.25, 0],
      });
    }

    focusShadowAt(0, 2.5, 1.0);
    if (t < 2.50) {
      // Shot 01A-1: Wet puddle tilt UP onto Gary raising his mysterious dimly-lit wrist (rank card hidden!)
      const u = snapIO(t, 0.0, 2.35);
      setCam([lerp(-0.4, -0.45, u), lerp(0.85, 3.15, u), lerp(7.8, 7.8, u)], [lerp(-0.4, -0.45, u), lerp(0.15, 3.20, u), lerp(3.4, 2.2, u)], 54, t);
    } else if (t < 6.60) {
      // Shot 01A-2: Clean atmospheric two-shot — tired Gary vs swaggering Briggs ahead of the glowing portal (no spoiler rank cards!)
      const u = segU(t, 2.50, 6.60);
      setCam([lerp(0.2, 0.85, u), lerp(3.35, 3.65, u), lerp(8.8, 10.2, u)], [0.35, 3.45, 1.5], 54, t, lerp(-0.02, 0.02, u));
      activeSightIgnore = ['GaryEarth', 'Briggs'];
    } else if (t < 9.85) {
      // Shot 01B: Pure swirling cyan Dimensional Portal tearing open across the barricaded avenue (ZERO monster!)
      garyEarth.root.visible = false;
      briggs.root.visible = false;
      applyDroneCamera(camera, t, {
        keys: [
          { t: 6.60, pos: [-3.4, 2.6, 5.2], look: [0.0, 5.4, -10.8], fov: 54 },
          { t: 8.20, pos: [ 0.2, 3.6, 2.4], look: [0.0, 5.6, -10.8], fov: 52 },
          { t: 9.85, pos: [ 3.0, 2.9, 0.4], look: [0.0, 5.8, -10.8], fov: 50 },
        ],
        heavyHits: HEAVY_HITS,
      });
      activeFocalTarget.set(0.0, 5.6, -10.8);
      activeSightIgnore = ['DimensionalPortal'];
    } else {
      // Shot 01C (9.85-12.90): Radiant cyan Monster Core hovering cleanly +0.46 ABOVE Briggs's real R15 palm socket (ZERO hand clip!)
      garyEarth.root.visible = false;
      briggs.root.updateMatrixWorld(true);
      briggs.bones.weaponMountR.getWorldPosition(_handW);
      PROPS.monster_core.visible = true;
      PROPS.monster_core.position.set(_handW.x, _handW.y + 0.46 + Math.sin(t * 4.5) * 0.06, _handW.z + 0.14);
      PROPS.monster_core.rotation.set(0.35, t * 2.2, 0.20);
      PROPS.monster_core.scale.setScalar(0.95);
      accentPoint.color.setHex(0x38e4ff);
      accentPoint.position.set(_handW.x, _handW.y + 0.55, _handW.z + 0.55);
      accentPoint.intensity = 6.0 + pulse(t, 10.35, 0.35) * 7.5;
      const u = segU(t, 9.85, 12.90);
      setCam([lerp(_handW.x - 0.65, _handW.x + 0.45, u), _handW.y + 0.65, lerp(_handW.z + 3.6, _handW.z + 2.9, u)], [_handW.x, _handW.y + 0.42, _handW.z], 46, t);
      activeSightIgnore = ['MonsterCore', 'Briggs'];
    }
    return;
  }

  // ==========================================================================
  // SC 02 (12.90 – 26.10): AWAKENING CRYSTAL HALL (B-RANK -> CLUE 1 GOLD SPARK -> E LOCKED)
  // ==========================================================================
  if (t < 26.10) {
    SETS.awakeningHall.visible = true;
    scene.background.setHex(0x0c172b);
    scene.fog.color.setHex(0x0c172b);
    scene.fog.density = 0.014;
    hemiLight.color.setHex(0xd4eaff); hemiLight.groundColor.setHex(0x283650); hemiLight.intensity = 1.05;
    keyLight.color.setHex(0xf4f8ff); keyLight.intensity = 1.85;
    rimLight.color.setHex(0x52c8ff); rimLight.intensity = 1.15;

    updateParticles(REFS.hallDust, t, 'drift');
    UI.rankLadder.mesh.visible = false; // Keep back wall clean during Crystal scans so RANK B & RANK E pop razor-sharp!

    // Crystal glow state — B-Rank smoothly locks & MAINTAINS vivid violet-magenta across the ENTIRE 15.10->19.45 showcase!
    const bActive = t >= 15.10 && t < 19.45;
    const bRamp = bActive ? snap(t, 15.10, 0.25) : 0.0;
    const bPulse = bRamp * (0.90 + 0.10 * Math.sin((t - 15.10) * 6.5));
    const goldClue = (t >= 20.94 && t <= 21.18) ? 1.0 : pulse(t, 20.97, 0.07);
    const isGreyLock = t >= 22.40;
    REFS.crystalGoldCore.material.opacity = clamp(goldClue * 0.95, 0, 1);

    if (goldClue > 0.25) {
      REFS.crystalMat.color.setHex(0xffdf6b);
      REFS.crystalMat.emissive.setHex(0xff9f0a);
      REFS.crystalMat.emissiveIntensity = 1.08;
      REFS.crystalHalo.material.color.setHex(0xffd040);
      REFS.crystalHalo.material.opacity = 0.56;
      REFS.hallGodRayMat.uniforms.uColor.value.setHex(0xffd858);
      accentPoint.color.setHex(0xffd84d); accentPoint.position.set(0, 3.8, -0.5); accentPoint.intensity = 9.5;
    } else if (isGreyLock) {
      REFS.crystalMat.color.setHex(0x7c8a9a);
      REFS.crystalMat.emissive.setHex(0x263242);
      REFS.crystalMat.emissiveIntensity = 0.35;
      REFS.crystalHalo.material.color.setHex(0x64748b);
      REFS.crystalHalo.material.opacity = 0.24;
      REFS.hallGodRayMat.uniforms.uColor.value.setHex(0x64748b);
      accentPoint.color.setHex(0x64748b); accentPoint.position.set(0, 3.8, -0.5); accentPoint.intensity = 3.5;
    } else if (bActive) {
      // Smooth lock & persistent HOLD in vivid B-Rank Violet-Magenta (zero drop back to blue!)
      const cBase = new THREE.Color(0x9ce8ff).lerp(new THREE.Color(0xd946ef), bRamp);
      const cEmis = new THREE.Color(0x2299dd).lerp(new THREE.Color(0xa21caf), bRamp);
      const cHalo = new THREE.Color(0x38bdf8).lerp(new THREE.Color(0xc026d3), bRamp);
      const cBeam = new THREE.Color(0x8be4ff).lerp(new THREE.Color(0xd946ef), bRamp);
      REFS.crystalMat.color.copy(cBase);
      REFS.crystalMat.emissive.copy(cEmis);
      REFS.crystalMat.emissiveIntensity = 0.72 + bPulse * 0.62;
      REFS.crystalHalo.material.color.copy(cHalo);
      REFS.crystalHalo.material.opacity = 0.48 + bPulse * 0.14;
      REFS.hallGodRayMat.uniforms.uColor.value.copy(cBeam);
      rimLight.color.copy(cHalo);
      accentPoint.color.copy(cHalo);
      accentPoint.position.set(0, 3.8, -0.5);
      accentPoint.intensity = 7.2 + bPulse * 4.8;
    } else {
      REFS.crystalMat.color.setHex(0x9ce8ff);
      REFS.crystalMat.emissive.setHex(0x2299dd);
      REFS.crystalMat.emissiveIntensity = 0.68;
      REFS.crystalHalo.material.color.setHex(0x38bdf8);
      REFS.crystalHalo.material.opacity = 0.44;
      REFS.hallGodRayMat.uniforms.uColor.value.setHex(0x8be4ff);
      accentPoint.color.setHex(0x38bdf8);
      accentPoint.position.set(0, 3.8, -0.5);
      accentPoint.intensity = 6.0;
    }

    focusShadowAt(0, 3.0, -1.0);

    if (t < 19.45) {
      // Sc 02A-02B: B-Rank Hunter stands cleanly at arm's reach so palm touches exterior Crystal facet (ZERO arm clip!)
      const reachU = snapIO(t, 13.6, 1.3);
      squad1.setExpression('neutral');
      placeStance(squad1, t, -2.05, -0.25, 2.15, {
        upperArmR: [lerp(-0.1, -1.28, reachU), 0.14, 0.14],
        lowerArmR: [lerp(-0.25, -0.22, reachU), 0, 0],
        headRot: [-0.14, 0, 0],
      });
      if (t >= 15.10) {
        REFS.hallGuildCrest.visible = false; // Keep backdrop clean behind pure floating B letter!
      }
      if (t >= 15.20) {
        const popU = snap(t, 15.20, 0.30);
        UI.hunterRankB.mesh.visible = true;
        UI.hunterRankB.mesh.position.set(0.0, 6.45 + Math.sin(t * 3.2) * 0.08, -1.25);
        UI.hunterRankB.mesh.scale.setScalar(1.04 * popU);
        UI.hunterRankB.update(t, { opacity: popU, glow: 1.05 });
      }
      if (t < 15.10) {
        const u = segU(t, 12.90, 15.10);
        setCam([lerp(3.6, 2.4, u), 3.6, lerp(7.8, 6.2, u)], [-0.4, 3.5, -1.1], 54, t);
      } else {
        const u = segU(t, 15.10, 19.45);
        setCam([lerp(0.8, -1.4, u), lerp(4.0, 4.8, u), lerp(8.2, 9.2, u)], [0.0, 4.6, -1.2], 54, t);
      }
    } else if (t < 22.45) {
      // Sc 02C (19.45-22.45): Clue 1! Gary's bare palm touches outer quartz facet cleanly (no forearm plunging inside!)
      const touchU = snapIO(t, 19.65, 0.95);
      garyEarth.setExpression(goldClue > 0.2 ? 'shock' : 'tired');
      placeStance(garyEarth, t, -2.02, -0.25, 2.05, {
        upperArmR: [lerp(-0.2, -1.26, touchU), 0.16, 0.12],
        lowerArmR: [-0.22, 0, 0],
        waistRot: [0.06, -0.08, 0],
        headRot: [-0.05, 0.20, 0],
      });
      const u = segU(t, 19.45, 22.45);
      setCam([lerp(1.4, 0.95, u), 3.65, lerp(5.8, 5.2, u)], [-0.65, 3.65, -0.95], 50, t);
      activeSightIgnore = ['GaryEarth'];
    } else {
      // Sc 02D (22.45-26.10): Pure container-less dull slate letter E floating cleanly beside Gary!
      REFS.hallGuildCrest.visible = false;
      garyEarth.setExpression('tired');
      placeStance(garyEarth, t, -0.75, 0.75, 0.18, {
        headRot: [0.10, 0.08, 0],
        waistRot: [0.06, 0, 0],
        upperArmR: [-0.25, 0, 0.12],
        lowerArmR: [-0.45, 0, 0],
      });
      const popU = snap(t, 22.55, 0.25);
      UI.garyRankE.mesh.visible = true;
      UI.garyRankE.mesh.position.set(0.88, 5.05 + Math.sin(t * 2.6) * 0.06, 1.05);
      UI.garyRankE.mesh.rotation.y = -0.06;
      UI.garyRankE.mesh.scale.setScalar(0.92 * popU);
      UI.garyRankE.update(t, { glitch: pulse(t, 22.62, 0.18) * 1.4 });
      const u = segU(t, 22.45, 26.10);
      setCam([lerp(0.3, 0.0, u), 4.05, lerp(7.4, 6.4, u)], [-0.15, 4.15, 0.85], 54, t);
    }
    return;
  }

  // ==========================================================================
  // SC 03 (26.10 – 32.10): COLOR-CHANGING GRADIENT S->E RANK LADDER & EMPTY PACK SWING
  // ==========================================================================
  if (t < 32.10) {
    SETS.awakeningHall.visible = true;
    scene.background.setHex(0x091324);
    scene.fog.color.setHex(0x091324);
    scene.fog.density = 0.015;
    hemiLight.color.setHex(0xb8d4f0); hemiLight.intensity = 0.92;
    keyLight.color.setHex(0xe8f2ff); keyLight.intensity = 1.70;
    UI.rankLadder.mesh.visible = true;
    UI.rankLadder.update(t);
    updateParticles(REFS.hallDust, t, 'drift');

    if (t < 29.35) {
      // Shot 03A: Heroic downward glide sweeping from S-Rank Crimson-Gold all the way down to E-Rank Porter!
      REFS.crystalGrp.visible = false;
      REFS.hallGuildCrest.visible = false;
      focusShadowAt(0, 5.0, -7.8);
      const u = smoothstep(26.15, 29.25, t);
      setCam([lerp(-0.4, 0.35, u), lerp(7.8, 2.7, u), lerp(-0.6, -1.4, u)], [0.0, lerp(7.7, 2.3, u), -7.8], 52, t, lerp(-0.02, 0.02, u));
    } else {
      // Shot 03B (29.35-32.10): Clean basement shot — Gary hoists heavy pack onto his shoulder (30.31 whoosh -> 30.74 thud)!
      REFS.crystalGrp.visible = false;
      UI.rankLadder.mesh.visible = false;
      const swingU = snap(t, 30.25, 0.48);
      const dip = pulse(t, 30.78, 0.14) * 0.24;
      garyEarth.setExpression(dip > 0.08 ? 'grit' : 'tired');
      placeStance(garyEarth, t, 0.0, 2.2, 0.32, {
        pelvisOffset: [0, -dip, 0],
        waistRot: [0.10 + dip * 0.6, lerp(-0.32, 0.08, swingU), 0],
        upperArmR: [lerp(-0.4, -2.05, swingU), 0, 0.22],
        lowerArmR: [lerp(-0.5, -1.25, swingU), 0, 0],
        upperArmL: [-0.35, 0, -0.18],
        lowerArmL: [-0.60, 0, 0],
      }, { impulses: [{ t: 30.74, ampY: -0.28, ampFwd: 0.15 }] });

      PROPS.heavy_pack.visible = true;
      PROPS.heavy_pack.scale.setScalar(0.84);
      PROPS.heavy_pack.position.set(
        lerp(1.35, -0.20, swingU),
        lerp(1.15, 3.05 - dip, swingU) + Math.sin(swingU * Math.PI) * 0.85,
        lerp(2.75, 1.55, swingU),
      );
      PROPS.heavy_pack.rotation.set(lerp(0.2, 0.08, swingU), 0.32, lerp(-0.6, 0.05, swingU));

      focusShadowAt(0, 2.6, 2.2);
      const u = segU(t, 29.35, 32.10);
      setCam([lerp(2.6, 1.8, u), 3.15, lerp(8.6, 7.6, u)], [0.0, 2.95, 2.0], 54, t);
    }
    return;
  }

  // ==========================================================================
  // SC 04 (32.10 – 40.10): 5:30 AM LEAKY APARTMENT, DRIP BUCKET & BOOTLACES
  // ==========================================================================
  if (t < 40.10) {
    SETS.apartment.visible = true;
    REFS.aptMattress.visible = true;
    REFS.aptBucket.visible = true;
    REFS.aptRentSign.visible = true;
    scene.background.setHex(0x080f1d);
    scene.fog.color.setHex(0x080f1d);
    scene.fog.density = 0.020;
    hemiLight.color.setHex(0x88b8e6); hemiLight.groundColor.setHex(0x222c3c); hemiLight.intensity = 1.02;
    keyLight.color.setHex(0xb8dcf8); keyLight.intensity = 1.75;
    rimLight.color.setHex(0x38bdf8); rimLight.intensity = 1.15;
    coldPoint.color.setHex(0x52c4ff); coldPoint.position.set(1.2, 4.2, 3.2); coldPoint.intensity = 6.5;
    gradePass.uniforms.uWarmth.value = -0.22;

    // 05:30 Red Alarm Clock clearly centered above RENT OVERDUE!
    UI.wallClock.mesh.visible = true;
    UI.wallClock.mesh.position.set(-2.3, 5.25, -6.15);
    UI.wallClock.mesh.scale.setScalar(0.84);
    UI.wallClock.update(t, { state: '05:30' });

    // Water droplets synced to EXACT SFX hits: 33.12, 34.14, 35.16s!
    const dripTimes = [33.12, 34.14, 35.16];
    let nearestRip = 0;
    let dropY = 4.6;
    for (const dt of dripTimes) {
      if (t >= dt - 0.45 && t < dt) {
        const f = clamp((t - (dt - 0.45)) / 0.45, 0, 1);
        dropY = lerp(4.6, 0.80, f * f);
      }
      if (t >= dt && t < dt + 0.50) {
        nearestRip = Math.max(nearestRip, 1.0 - (t - dt) / 0.50);
      }
    }
    REFS.aptDroplet.position.set(0, dropY, 0);
    REFS.aptDroplet.visible = dropY < 4.55;
    REFS.aptRipple.scale.setScalar(1.0 + (1.0 - nearestRip) * 3.0);
    REFS.aptRipple.material.opacity = nearestRip * 0.85;

    // Gary seated on mattress leaning down to pull bootlaces taut at 38.05s!
    const laceU = pulse(t, 38.08, 0.25);
    const standU = snapIO(t, 38.85, 0.95);
    garyEarth.setExpression('tired');
    if (standU < 0.05) {
      placeSeated(garyEarth, t, 2.1, 0.68, 0.2, -0.52, {
        waistRot: [0.58 - laceU * 0.16, 0, 0],
        headRot: [0.32, 0, 0],
        upperArmL: [-0.95 + laceU * 0.28, 0.15, -0.15],
        lowerArmL: [-0.75 - laceU * 0.30, 0, 0],
        upperArmR: [-0.95 + laceU * 0.28, -0.15, 0.15],
        lowerArmR: [-0.75 - laceU * 0.30, 0, 0],
      });
    } else {
      placeStance(garyEarth, t, 1.85, 0.55, -0.45, {
        pelvisOffset: [0, lerp(-0.62, 0, standU), 0],
        waistRot: [lerp(0.32, 0.06, standU), 0, 0],
        headRot: [lerp(0.18, 0.0, standU), 0, 0],
      });
    }

    UI.garyRankE.mesh.visible = true;
    UI.garyRankE.mesh.position.set(0.65, 3.75 + Math.sin(t * 2.5) * 0.05, -0.85);
    UI.garyRankE.mesh.rotation.y = -0.25;
    UI.garyRankE.mesh.scale.setScalar(0.78);
    UI.garyRankE.update(t, { opacity: 0.92 });

    focusShadowAt(0.5, 2.2, -1.0);
    if (t < 35.85) {
      // Shot 04A: Drip bucket + 05:30 alarm + RENT OVERDUE wall notices ALL cleanly inside 9:16!
      const u = segU(t, 32.10, 35.85);
      setCam([lerp(-2.3, -2.0, u), lerp(2.25, 3.85, u), lerp(3.4, 2.0, u)], [-2.3, lerp(2.45, 4.35, u), lerp(-3.6, -6.1, u)], 54, t);
    } else {
      // Shot 04B: Well-lit Gary lacing boots on bare mattress with RANK E HUD overhead!
      const u = segU(t, 35.85, 40.10);
      setCam([lerp(-1.2, -0.7, u), lerp(2.8, 3.2, u), lerp(5.4, 5.8, u)], [1.75, lerp(2.4, 3.0, u), -0.1], 54, t);
      activeSightIgnore = ['GaryEarth'];
    }
    return;
  }

  // ==========================================================================
  // SC 05 (40.10 – 49.90): GUILD DISPATCH HALL — VIP ARCH VS COLD STEEL PORTER RAIL
  // ==========================================================================
  if (t < 49.90) {
    SETS.guildHall.visible = true;
    REFS.guildVipArch.visible = true;
    REFS.guildPorterRail.visible = true;
    REFS.guildDesk.visible = false;
    scene.background.setHex(0xd4dde8);
    scene.fog.color.setHex(0xd4dde8);
    scene.fog.density = 0.009;
    hemiLight.color.setHex(0xf4f8ff); hemiLight.groundColor.setHex(0x8894a8); hemiLight.intensity = 1.12;
    keyLight.color.setHex(0xffffff); keyLight.intensity = 1.90;
    rimLight.color.setHex(0x34d399); rimLight.intensity = 0.90;

    if (t < 45.10) {
      // Shot 05A: Briggs & squad stride cleanly in staggered V-formation through the widened 8-unit VIP Arch (ZERO pillar clip!)
      const bWalk  = (ts) => ({ x: -2.6, y: 0, z: lerp(-7.2,  1.6, segU(ts, 40.10, 45.10)), yaw:  0.04 });
      const s1Walk = (ts) => ({ x: -4.5, y: 0, z: lerp(-9.6, -0.8, segU(ts, 40.10, 45.10)), yaw:  0.03 });
      const s2Walk = (ts) => ({ x: -0.7, y: 0, z: lerp(-9.9, -1.1, segU(ts, 40.10, 45.10)), yaw: -0.03 });
      briggs.setExpression('sneer');
      placeWalk(briggs, t, bWalk, { freq: 6.4, swagger: 0.90 });
      placeWalk(squad1, t, s1Walk, { freq: 6.2, phase: 1.4, swagger: 0.62 });
      placeWalk(squad2, t, s2Walk, { freq: 6.5, phase: 2.8, swagger: 0.62 });

      const bp = bWalk(t);
      UI.briggsRankC.mesh.visible = true;
      UI.briggsRankC.mesh.position.set(bp.x + 1.50, 5.25 + Math.sin(t * 3.0) * 0.06, bp.z);
      UI.briggsRankC.mesh.scale.setScalar(0.86);
      UI.briggsRankC.update(t);

      focusShadowAt(-2.6, 2.5, -2.5);
      const u = segU(t, 40.10, 45.10);
      setCam([lerp(0.9, -0.4, u), 3.55, lerp(7.6, 8.4, u)], [-2.5, 3.95, lerp(-4.5, -1.5, u)], 54, t);
    } else {
      // Shot 05B: Clean open two-shot — Briggs smugly pointing left-side toward tired Gary behind steel Porter Rail right!
      garyEarth.setExpression('tired');
      placeStance(garyEarth, t, 2.35, -0.55, -0.15, {
        waistRot: [0.06, 0, 0],
        headRot: [0.05, -0.22, 0],
      });
      const ptU = snap(t, 46.20, 0.34);
      briggs.setExpression('sneer');
      placeStance(briggs, t, -0.85, 1.55, 1.25, {
        waistRot: [0.06 * ptU, -0.18 * ptU, 0],
        headRot: [-0.04, 0.14 * ptU, 0],
        upperArmR: [lerp(-0.15, -1.42, ptU), 0, 0.16],
        lowerArmR: [lerp(-0.35, -0.08, ptU), 0, 0],
      });
      UI.garyRankE.mesh.visible = true;
      UI.garyRankE.mesh.position.set(2.35, 6.02 + Math.sin(t * 2.6) * 0.05, -0.55);
      UI.garyRankE.mesh.scale.setScalar(0.78);
      UI.garyRankE.update(t);

      focusShadowAt(0.8, 2.6, 0.6);
      const u = segU(t, 45.10, 49.90);
      setCam([lerp(0.5, 0.9, u), 3.35, lerp(8.4, 7.6, u)], [0.85, 3.25, 0.35], 54, t);
      activeSightIgnore = ['Briggs', 'Porter'];
    }
    return;
  }

  // ==========================================================================
  // SC 06 (49.90 – 62.60): GATE STAGING, 80 KG PACK SLAM (CLUE 2) & HEROIC HAUL
  // ==========================================================================
  if (t < 62.60) {
    SETS.cityGate.visible = true;
    scene.background.setHex(0x071324);
    scene.fog.color.setHex(0x071324);
    scene.fog.density = 0.015;
    hemiLight.color.setHex(0x8abce8); hemiLight.intensity = 0.90;
    keyLight.color.setHex(0xd4ecff); keyLight.intensity = 1.70;
    rimLight.color.setHex(0x38d8ff); rimLight.intensity = 1.45;
    coldPoint.color.setHex(0x22d3ee); coldPoint.position.set(0, 5.2, -5.5); coldPoint.intensity = 10.0;
    VFX.cityGate.group.scale.setScalar(1.0);
    VFX.cityGate.update(t, 1.0);
    updateParticles(REFS.cityRain, t, 'rain');
    PROPS.road_barrier.visible = true; PROPS.road_barrier.position.set(-5.0, 0, -5.2);
    PROPS.road_barrier2.visible = true; PROPS.road_barrier2.position.set(5.2, 0, -5.2);

    if (t < 56.35) {
      // Sc 06A-06B: Briggs winds up (51.50-51.85), 2-frame HURL (51.85), PACK CHEST SLAM (52.17)!
      const windU = snapIO(t, 51.35, 0.45);
      const throwU = snap(t, 51.85, 0.14);
      const airU = segU(t, 51.85, 52.17);
      const hitU = t >= 52.17 ? Math.exp(-(t - 52.17) * 5.2) : 0;
      const braceU = snap(t, 52.17, 0.20);

      briggs.setExpression('sneer');
      placeStance(briggs, t, 2.35, 0.4, -Math.PI * 0.5, {
        waistRot: [lerp(0.05, 0.25, throwU), lerp(0.55 * windU, -0.68, throwU), 0],
        upperArmR: [lerp(-0.5 - 0.8 * windU, -1.45, throwU), 0, 0.25],
        lowerArmR: [lerp(-0.9, -0.15, throwU), 0, 0],
        upperArmL: [lerp(-0.4 - 0.6 * windU, -1.25, throwU), 0, -0.25],
        lowerArmL: [lerp(-0.8, -0.2, throwU), 0, 0],
      });

      // Gary plants BOTH boots rock-solid in mud (Clue 2: deep 2-bone knee-bend IK, ZERO foot slide!)
      garyEarth.setExpression(t >= 52.17 && t < 53.05 ? 'flinch' : (t >= 53.05 ? 'grit' : 'tired'));
      const kneeDip = hitU * 0.62 + (t >= 52.17 ? 0.18 : 0);
      placeStance(garyEarth, t, -1.95, 0.4, Math.PI * 0.5, {
        pelvisOffset: [0, -kneeDip, 0],
        waistRot: [0.10 + hitU * 0.34, 0, 0],
        headRot: [hitU * 0.22, 0, 0],
        upperArmL: [lerp(-0.20, -1.18, braceU), 0.20, -0.18],
        lowerArmL: [lerp(-0.35, -1.05, braceU), 0, 0],
        upperArmR: [lerp(-0.20, -1.18, braceU), -0.20, 0.18],
        lowerArmR: [lerp(-0.35, -1.05, braceU), 0, 0],
      }, { spread: 0.58, stagger: 0.26, impulses: [{ t: 52.17, ampY: -0.45, ampFwd: 0.48 }] });

      // 80 kg Heavy Pack arcing cleanly into Gary's braced arms with exact torso+pack clearance (>= 0.98, ZERO chest clip!)
      PROPS.heavy_pack.visible = true;
      PROPS.heavy_pack.scale.setScalar(0.95);
      if (t < 51.85) {
        PROPS.heavy_pack.position.set(1.38 + windU * 0.45, 2.75 + windU * 0.35, 0.45);
        PROPS.heavy_pack.rotation.set(0, -Math.PI * 0.5, windU * 0.35);
      } else if (t < 52.17) {
        PROPS.heavy_pack.position.set(lerp(1.38, -0.96, airU), lerp(3.0, 2.75, airU) + Math.sin(airU * Math.PI) * 0.85, 0.45);
        PROPS.heavy_pack.rotation.set(0, -Math.PI * 0.5, lerp(0.35, -0.45, airU));
      } else {
        PROPS.heavy_pack.position.set(-0.96 - hitU * 0.12, 2.68 - kneeDip, 0.45);
        PROPS.heavy_pack.rotation.set(0, Math.PI * 0.5, hitU * 0.14);
      }

      // Mud splash beads exploding around Gary's planted boots at 52.17s!
      if (t >= 52.17 && t < 53.05) {
        const dt = t - 52.17;
        for (const sp of REFS.gateSplash) {
          sp.visible = true;
          const y = Math.max(0.05, 0.08 + sp.userData.vy * dt - 4.9 * dt * dt);
          sp.position.set(-1.95 + Math.cos(sp.userData.ang) * sp.userData.spd * dt, y, 0.4 + Math.sin(sp.userData.ang) * sp.userData.spd * dt);
        }
      }

      focusShadowAt(0, 2.5, 0.4);
      if (t < 52.00) {
        setCam([0.4, 3.0, 9.2], [0.2, 2.75, 0.4], 54, t);
      } else if (t < 54.15) {
        // Snappy impact shot showing BOTH Gary's deeply bent rock-planted R15 boots AND the full 80kg canvas pack slamming his arms!
        const u = segU(t, 52.00, 54.15);
        setCam([lerp(0.15, -0.25, u), lerp(2.75, 2.50, u), lerp(9.2, 8.5, u)], [-0.65, 2.55, 0.4], 54, t);
        activeSightIgnore = ['GaryEarth', 'HeavyPack'];
      } else {
        // Cut to Briggs mocking laugh (54.15s)
        setCam([1.6, 3.55, 6.0], [2.35, 3.55, 0.4], 48, t);
      }
    } else {
      // Shot 06C (56.35-62.60): Heroic low front-left 3/4 tracking shot of Gary marching into roaring blue Gate!
      const gWalk = (ts) => ({ x: -0.6, y: 0, z: lerp(4.8, -4.5, segU(ts, 56.35, 62.60)), yaw: Math.PI });
      const bWalk = (ts) => ({ x: 1.9,  y: 0, z: lerp(0.8, -7.8, segU(ts, 56.35, 62.60)), yaw: Math.PI });
      const sWalk = (ts) => ({ x: -2.9, y: 0, z: lerp(0.5, -8.1, segU(ts, 56.35, 62.60)), yaw: Math.PI });
      garyEarth.setExpression('grit');
      placeWalk(garyEarth, t, gWalk, { freq: 5.2, heavy: 0.92, strideLen: 0.62, liftH: 0.24 });
      placeWalk(briggs, t, bWalk, { freq: 6.4, swagger: 0.85 });
      placeWalk(squad1, t, sWalk, { freq: 6.2, phase: 1.2, swagger: 0.65 });

      const gp = gWalk(t);
      PROPS.heavy_pack.visible = true;
      PROPS.heavy_pack.scale.setScalar(1.02);
      PROPS.heavy_pack.position.set(gp.x, 3.22 + Math.abs(Math.sin(t * 5.2)) * 0.06, gp.z + 1.06);
      PROPS.heavy_pack.rotation.set(0.14, Math.PI, 0);

      focusShadowAt(gp.x, 2.5, gp.z);
      setCam([gp.x - 4.4, 2.45, gp.z + 5.6], [gp.x + 0.2, 2.95, gp.z - 2.0], 54, t, -0.03);
      activeSightIgnore = ['GaryEarth', 'HeavyPack'];
    }
    return;
  }

  // ==========================================================================
  // SC 07 (62.60 – 77.40): SPLIT-TEMP CAVE — CAMPFIRE VS BLADE SCRUBBING & COIN WIT
  // ==========================================================================
  if (t < 77.40) {
    SETS.dungeonCave.visible = true;
    scene.background.setHex(0x0a0d16);
    scene.fog.color.setHex(0x0a0d16);
    scene.fog.density = 0.020;
    hemiLight.color.setHex(0x6e88b2); hemiLight.groundColor.setHex(0x201816); hemiLight.intensity = 0.72;
    keyLight.color.setHex(0x98c4f0); keyLight.intensity = 1.15;
    rimLight.color.setHex(0xff8c28); rimLight.intensity = 1.25;
    warmPoint.color.setHex(0xff7820); warmPoint.position.set(1.75, 2.2, 0.2); warmPoint.intensity = 13.5 + Math.sin(t * 14.0) * 1.8;
    coldPoint.color.setHex(0x38c0ff); coldPoint.position.set(-3.2, 3.4, 1.8); coldPoint.intensity = 9.0;

    VFX.campFire.update(t, 1.0);
    updateParticles(REFS.caveSparks, t, 'embers');

    // Warm side right: Briggs holding glowing cyan Monster Core cleanly above his palm socket by campfire!
    PROPS.cave_meal_props.visible = true; PROPS.cave_meal_props.position.set(1.9, 0.0, 0.95);
    briggs.setExpression('sneer');
    placeStance(briggs, t, 2.45, -1.2, -0.55, {
      upperArmR: [-0.95, 0, 0.22], lowerArmR: [-0.75, 0, 0],
      headRot: [-0.04, -0.18, 0],
    });
    briggs.root.updateMatrixWorld(true);
    briggs.bones.weaponMountR.getWorldPosition(_handW);
    PROPS.monster_core.visible = true;
    PROPS.monster_core.position.set(_handW.x, _handW.y + 0.36 + Math.sin(t * 3.5) * 0.05, _handW.z);
    PROPS.monster_core.rotation.set(0.2, t * 2.0, 0);
    PROPS.monster_core.scale.setScalar(0.78);

    // Cold side left: Gary seated on cold stone clearly scrubbing a gleaming horizontal silver sword across his lap!
    const scrub = (t >= 66.2 && t <= 70.1) ? Math.sin((t - 66.85) * (Math.PI * 2 / 0.56)) : 0;
    const isWry = t >= 72.10;
    garyEarth.setExpression(isWry ? 'wry' : 'tired');
    placeSeated(garyEarth, t, -2.15, 0.92, 0.45, 0.22, {
      waistRot: [0.22, isWry ? 0.16 : 0, 0],
      headRot: [isWry ? 0.02 : 0.28, isWry ? 0.22 : 0, isWry ? 0.06 : 0],
      upperArmL: [-0.88, 0.16, -0.22], lowerArmL: [-0.82, 0, 0],
      upperArmR: [-0.92, -0.18 + scrub * 0.34, 0.24],
      lowerArmR: [-0.84, 0, 0],
    });
    garyEarth.root.updateMatrixWorld(true);

    // Position gleaming stained_blade HORIZONTALLY in clear front view right above Gary's knees (ZERO knee/arm clip!)
    PROPS.stained_blade.visible = true;
    PROPS.stained_blade.position.set(-1.82, 2.02, 1.48);
    PROPS.stained_blade.rotation.set(0.14, 0.18, Math.PI * 0.5);
    PROPS.stained_blade.scale.setScalar(0.95);

    // Anchor wiping rag directly onto Gary's real R15 right hand socket gliding cleanly along the gleaming blade edge!
    garyEarth.bones.weaponMountR.getWorldPosition(_handW);
    REFS.caveRag.visible = true;
    REFS.caveRag.position.set(lerp(_handW.x, -1.65 + scrub * 0.48, 0.65), 2.08, 1.50);
    REFS.caveRag.rotation.set(0.1, 0.2, 0.08);
    // Dedicated balanced cool rim light aimed at the sword blade (keeps Gary's face softly lit, zero forehead glare!)
    if (t >= 66.20 && t < 70.30) {
      accentPoint.color.setHex(0x88d4ff);
      accentPoint.position.set(-1.6, 1.95, 2.75);
      accentPoint.intensity = 2.8;
    }

    // Copper coin tossed at 70.64 -> bounces twice at 71.17s!
    if (t >= 70.64) {
      REFS.caveCopperCoin.visible = true;
      if (t < 71.17) {
        const u = segU(t, 70.64, 71.17);
        REFS.caveCopperCoin.position.set(lerp(0.8, -1.25, u), lerp(1.6, 0.04, u) + Math.sin(u * Math.PI) * 1.1, lerp(0.9, 1.65, u));
        REFS.caveCopperCoin.rotation.x = u * 14.0;
      } else {
        const dt = t - 71.17;
        const b1 = dt < 0.145 ? Math.sin((dt / 0.145) * Math.PI) * 0.28 : (dt < 0.23 ? Math.sin(((dt - 0.145) / 0.085) * Math.PI) * 0.10 : 0);
        REFS.caveCopperCoin.position.set(-1.25 - Math.min(0.25, dt * 0.45), 0.03 + b1, 1.65 + Math.min(0.18, dt * 0.3));
        REFS.caveCopperCoin.rotation.x = 0;
      }
    }

    if (t >= 72.10) {
      UI.garyRankE.mesh.visible = true;
      UI.garyRankE.mesh.position.set(-1.35, 4.58 + Math.sin(t * 2.5) * 0.04, 0.68);
      UI.garyRankE.mesh.rotation.y = 0.10;
      UI.garyRankE.mesh.scale.setScalar(0.64);
      UI.garyRankE.update(t, { opacity: 0.94 });
    }

    focusShadowAt(0, 2.0, 0.5);
    if (t < 66.20) {
      // Shot 07A: Iconic wide split-temperature framing (BOTH Briggs by warm fire right & Gary in cold shadow left inside 9:16!)
      const u = segU(t, 62.60, 66.20);
      setCam([lerp(0.2, -0.1, u), 3.25, lerp(11.6, 10.6, u)], [0.1, 2.25, 0.0], 54, t);
      activeSightIgnore = ['GaryEarth', 'Briggs'];
    } else if (t < 70.30) {
      // Shot 07B: Crisp hero close-up showing Gary's focused face AND both hands scrubbing the gleaming horizontal silver blade!
      const u = segU(t, 66.20, 70.30);
      setCam([lerp(-0.95, -1.25, u), 2.75, lerp(5.15, 4.65, u)], [-1.88, 2.22, 1.25], 48, t);
      activeSightIgnore = ['StainedBlade', 'GaryEarth'];
    } else if (t < 72.25) {
      // Shot 07C: Coin bounce right beside Gary's knee!
      setCam([-0.4, 1.45, 4.2], [-1.35, 0.45, 1.55], 46, t);
    } else {
      // Shot 07D: Clean well-framed close-up on Gary's wry half-smile + full RANK E HUD cleanly overhead!
      const u = segU(t, 72.25, 77.40);
      setCam([lerp(-0.6, -0.9, u), 3.45, lerp(5.6, 5.1, u)], [-1.85, 3.25, 0.70], 52, t);
      activeSightIgnore = ['GaryEarth'];
    }
    return;
  }

  // ==========================================================================
  // SC 08 (77.40 – 84.95): PAYOUT CONTRAST (+48,000 CR GOLD VS +40 CR GREY)
  // ==========================================================================
  if (t < 84.95) {
    SETS.guildHall.visible = true;
    REFS.guildVipArch.visible = false;
    REFS.guildPorterRail.visible = false;
    REFS.guildDesk.visible = true;
    scene.background.setHex(0xd4dde8);
    scene.fog.color.setHex(0xd4dde8);
    scene.fog.density = 0.010;
    hemiLight.color.setHex(0xf4f8ff); hemiLight.intensity = 1.08;
    keyLight.color.setHex(0xffffff); keyLight.intensity = 1.85;

    if (t < 81.20) {
      // Shot 08A: Briggs smirking cleanly BELOW 100% unobstructed blazing GOLD +48,000 CR display!
      const countU = snap(t, 77.65, 1.05);
      briggs.setExpression('sneer');
      placeStance(briggs, t, -0.15, 0.55, 0.12, {
        waistRot: [-0.04, 0.10, 0],
        upperArmR: [-0.24, 0, 0.20], lowerArmR: [-0.50, 0, 0],
      });
      UI.payoutRich.mesh.visible = true;
      UI.payoutRich.mesh.position.set(0.0, 6.28, -0.45);
      UI.payoutRich.mesh.scale.setScalar(0.84);
      UI.payoutRich.update(t, { val: countU });
      accentPoint.color.setHex(0xffd43b); accentPoint.position.set(0.0, 6.2, 0.9); accentPoint.intensity = 6.5;
      focusShadowAt(0, 2.5, 0);
      const u = segU(t, 77.40, 81.20);
      setCam([lerp(-0.15, 0.20, u), 4.45, lerp(8.0, 7.4, u)], [0.0, 4.55, -0.1], 54, t);
      activeSightIgnore = ['Briggs'];
    } else {
      // Shot 08B: Graphic Match Cut in exact same screen quadrant — Gary cleanly BELOW unobstructed +40 CR display!
      garyEarth.setExpression('tired');
      placeStance(garyEarth, t, -0.15, 0.55, 0.10, {
        waistRot: [0.10, 0.08, 0],
        headRot: [0.22, 0.06, 0],
      });
      UI.payoutPoor.mesh.visible = true;
      UI.payoutPoor.mesh.position.set(0.0, 6.28, -0.45);
      UI.payoutPoor.mesh.scale.setScalar(0.84);
      UI.payoutPoor.update(t);
      gradePass.uniforms.uWarmth.value = -0.24;
      focusShadowAt(0, 2.5, 0);
      const u = segU(t, 81.20, 84.95);
      setCam([lerp(-0.15, 0.20, u), 4.45, lerp(8.0, 7.4, u)], [0.0, 4.55, -0.1], 54, t);
      activeSightIgnore = ['GaryEarth'];
    }
    return;
  }

  // ==========================================================================
  // SC 09 (84.95 – 95.00): SNAPPED STRAP, ROLLING CANTEEN & BRIGGS CAMERA FLASH
  // ==========================================================================
  if (t < 95.00) {
    SETS.guildHall.visible = true;
    REFS.guildVipArch.visible = false;
    REFS.guildPorterRail.visible = false;
    REFS.guildDesk.visible = false;
    scene.background.setHex(0xd8e0ea);
    scene.fog.color.setHex(0xd8e0ea);
    scene.fog.density = 0.008;
    hemiLight.color.setHex(0xf4f8ff); hemiLight.intensity = 1.12;
    keyLight.color.setHex(0xffffff); keyLight.intensity = 1.90;

    // Boss standing coldly on right (+2.5)
    boss.setExpression('neutral');
    placeStance(boss, t, 2.55, 0.2, -1.25, {
      headRot: [t >= 91.2 ? 0.28 : 0.04, 0, 0],
      upperArmL: [-0.20, 0, -0.10], lowerArmL: [-0.75, 0, 0],
      upperArmR: [-0.20, 0, 0.10],  lowerArmR: [-0.75, 0, 0],
    });

    // Gary stumbling under double load (pack >= 0.98 ahead of torso -> ZERO chest clip!) -> strap snaps at 89.00s!
    const snapU = snap(t, 89.00, 0.28);
    garyEarth.setExpression(t >= 89.00 ? 'shock' : 'grit');
    if (t < 89.00) {
      const gWalk = (ts) => ({ x: lerp(-4.5, -1.9, segU(ts, 84.95, 89.00)), y: 0, z: 0.4, yaw: Math.PI * 0.5 });
      placeWalk(garyEarth, t, gWalk, { freq: 4.8, heavy: 0.96, strideLen: 0.50 });
      const gp = gWalk(t);
      PROPS.heavy_pack.visible = true; PROPS.heavy_pack.scale.setScalar(0.96);
      PROPS.heavy_pack.position.set(gp.x + 1.00, 2.65, gp.z);
      PROPS.heavy_pack.rotation.y = Math.PI * 0.5;
    } else {
      placeStance(garyEarth, t, -1.9, 0.4, Math.PI * 0.5, {
        pelvisOffset: [0, -0.35 * snapU, 0],
        waistRot: [0.32 * snapU, 0, 0],
        upperArmL: [-1.15, 0, -0.25], lowerArmL: [-0.45, 0, 0],
        upperArmR: [-1.15, 0, 0.25],  lowerArmR: [-0.45, 0, 0],
      }, { impulses: [{ t: 89.38, ampY: -0.30 }] });
      PROPS.heavy_pack.visible = true; PROPS.heavy_pack.scale.setScalar(0.96);
      const dropU = snap(t, 89.00, 0.38);
      PROPS.heavy_pack.position.set(lerp(-0.90, -0.55, dropU), lerp(2.65, 0.72, dropU * dropU), 0.45);
      PROPS.heavy_pack.rotation.set(dropU * 1.1, Math.PI * 0.5, dropU * 0.3);
    }

    // Steel canteen rolling smoothly across white tile (stops cleanly 0.22 in front of Boss's toe — ZERO shoe penetration!)
    if (t >= 89.60) {
      REFS.guildCanteen.visible = true;
      const rollU = easeOutQuart(segU(t, 89.68, 91.36));
      REFS.guildCanteen.position.set(lerp(-0.55, 1.72, rollU), 0.24, lerp(0.55, 0.28, rollU));
      REFS.guildCanteen.rotation.z = -rollU * 14.0;
    }

    // Briggs gripping phone_cam DIRECTLY inside his raised R15 right hand socket angled INWARD right beside his smug face!
    if (t >= 91.80) {
      briggs.setExpression('sneer');
      placeStance(briggs, t, -0.35, -2.55, 0.12, {
        waistRot: [0.04, -0.10, 0],
        upperArmR: [-1.32, -0.62, 0.28], lowerArmR: [-0.68, 0, 0],
        headRot: [0.06, 0.12, 0],
      });
      briggs.bones.weaponMountR.add(PROPS.phone_cam);
      PROPS.phone_cam.visible = true;
      PROPS.phone_cam.position.set(0.0, -0.10, 0.16);
      PROPS.phone_cam.rotation.set(1.15, 0.0, 0.0);
      PROPS.phone_cam.scale.setScalar(1.35);
      briggs.root.updateMatrixWorld(true);

      const fl = pulse(t, 93.62, 0.08);
      if (fl > 0.02) {
        const lens = PROPS.phone_cam.getObjectByName('FlashLens') || PROPS.phone_cam;
        lens.getWorldPosition(_handW);
        REFS.phoneFlashSprite.visible = true;
        REFS.phoneFlashSprite.position.set(_handW.x, _handW.y, _handW.z + 0.16);
        REFS.phoneFlashSprite.material.opacity = fl * 0.72;
        accentPoint.color.setHex(0xfffbe8); accentPoint.position.set(_handW.x, _handW.y, _handW.z + 0.45); accentPoint.intensity = fl * 5.0;
      }
    }

    focusShadowAt(0, 2.2, 0.3);
    if (t < 89.62) {
      const u = segU(t, 84.95, 89.62);
      setCam([lerp(-2.2, -0.4, u), 2.85, lerp(7.8, 6.8, u)], [lerp(-2.4, -1.2, u), 2.3, 0.4], 54, t);
      activeSightIgnore = ['GaryEarth', 'HeavyPack'];
    } else if (t < 92.15) {
      // Shot 09B: Low floor-level tracking shot following spinning canteen straight into Boss's black shoe!
      const rollU = easeOutQuart(segU(t, 89.68, 91.36));
      const cx = lerp(-0.55, 1.72, rollU);
      setCam([cx - 0.35, 0.85, 3.45], [cx + 0.35, 0.45, 0.25], 48, t);
    } else {
      // Shot 09C: Clean unobstructed close-up framing BOTH Briggs's smug face AND the phone gripped cleanly in his raised hand!
      garyEarth.root.visible = false;
      const u = segU(t, 92.15, 95.00);
      setCam([lerp(0.55, 0.35, u), 3.60, lerp(4.75, 4.25, u)], [-0.15, 3.55, -2.05], 52, t);
      activeSightIgnore = ['Briggs', 'PhoneCam'];
    }
    return;
  }

  // ==========================================================================
  // SC 10 (95.00 – 107.55): BOSS SCATTERS COINS & CRIMSON 'CONTRACT REVOKED' HUD
  // ==========================================================================
  if (t < 107.55) {
    SETS.guildHall.visible = true;
    REFS.guildVipArch.visible = false;
    REFS.guildPorterRail.visible = false;
    REFS.guildDesk.visible = false;
    scene.background.setHex(0xd4dce6);
    scene.fog.color.setHex(0xd4dce6);
    scene.fog.density = 0.010;
    hemiLight.color.setHex(0xeef4fc); hemiLight.intensity = 1.05;
    keyLight.color.setHex(0xffffff); keyLight.intensity = 1.85;

    // Boss sweeps coins down at 95.85s -> coins scatter at 96.42s!
    const sweepU = snap(t, 95.85, 0.36);
    boss.setExpression('neutral');
    placeStance(boss, t, 2.15, -0.35, -0.78, {
      waistRot: [0.14 * sweepU, lerp(0.32, -0.45, sweepU), 0],
      upperArmR: [lerp(-1.25, -0.35, sweepU), 0, 0.35],
      lowerArmR: [lerp(-0.95, -0.15, sweepU), 0, 0],
      headRot: [0.24, 0, 0],
    });

    // Gary drops to one knee staring at his wrist HUD!
    garyEarth.setExpression(t < 101.68 ? 'shock' : 'stoic');
    placeKneel(garyEarth, t, -0.55, 0.85, 0.45, {
      headRot: [t >= 101.5 ? 0.14 : -0.10, 0.15, 0],
      upperArmR: [-0.85, 0.12, 0.18],
      lowerArmR: [-1.05, 0, 0],
    });

    // Squad hunters watching motionless in background (well separated >= 2.2 units!)
    placeStance(squad1, t, -3.55, -2.5, 0.35);
    placeStance(squad2, t,  3.85, -2.8, -0.45);

    // 18 Gleaming silver coins cascading across white tile at 96.42s!
    if (t >= 96.05) {
      for (const c of REFS.guildCoins) {
        c.visible = true;
        const cu = clamp((t - (96.05 + c.userData.delay)) / 0.55, 0, 1);
        const arc = Math.sin(cu * Math.PI) * 1.15;
        c.position.set(lerp(1.4, c.userData.sx, cu), 0.03 + arc * (1 - cu * 0.45), lerp(-0.1, c.userData.sz, cu));
        c.rotation.set(cu < 0.95 ? cu * c.userData.spin : 0, cu * 4.0, 0);
      }
    }

    // Pure container-less letter E turns violent crimson + REVOKED at 101.68s!
    const isRev = t >= 101.68;
    UI.garyRankE.mesh.visible = true;
    UI.garyRankE.mesh.position.set(-0.10, 2.35, 2.15);
    UI.garyRankE.mesh.rotation.y = -0.04;
    UI.garyRankE.mesh.scale.setScalar(isRev ? 0.86 : 0.78);
    UI.garyRankE.update(t, {
      state: isRev ? 'revoked' : '',
      glitch: isRev ? 0.72 + pulse(t, 101.72, 0.22) * 1.4 : 0,
    });
    if (isRev) {
      accentPoint.color.setHex(0xff2248); accentPoint.position.set(-0.2, 2.8, 2.8); accentPoint.intensity = 6.5;
    }

    focusShadowAt(0, 2.0, 0.5);
    if (t < 101.10) {
      // Shot 10A: High-angle wide of Employer scattering coins over kneeling Gary!
      const u = segU(t, 95.00, 101.10);
      setCam([lerp(0.2, -0.5, u), lerp(5.4, 4.4, u), lerp(8.2, 7.2, u)], [0.25, 1.9, 0.4], 54, t);
    } else if (t < 104.50) {
      // Shot 10B: Tight unobstructed shot framing BOTH Gary's red-lit face AND full crimson CONTRACT REVOKED HUD!
      const u = segU(t, 101.10, 104.50);
      setCam([lerp(-0.1, -0.25, u), 2.95, lerp(6.9, 6.2, u)], [-0.25, 2.75, 1.25], 50, t);
    } else {
      // Shot 10C: Low cold lateral pan across motionless boots — nobody bends down!
      const u = segU(t, 104.50, 107.55);
      setCam([lerp(-3.2, 2.8, u), 0.72, 3.6], [lerp(-2.8, 2.4, u), 0.55, -1.6], 48, t);
    }
    return;
  }

  // ==========================================================================
  // SC 11 (107.55 – 119.60): RAINY SCRAP ALLEY, CLUE 3 PLUM BLOSSOM & CLUE 2 STAIRWELL
  // ==========================================================================
  if (t < 115.25) {
    SETS.rainyAlley.visible = true;
    scene.background.setHex(0x050c18);
    scene.fog.color.setHex(0x050c18);
    scene.fog.density = 0.020;
    hemiLight.color.setHex(0x6498cc); hemiLight.intensity = 0.78;
    keyLight.color.setHex(0x9ce0ff); keyLight.intensity = 1.45;
    coldPoint.color.setHex(0x22d3ee); coldPoint.position.set(1.5, 2.4, -1.0); coldPoint.intensity = 11.0;
    gradePass.uniforms.uWarmth.value = -0.25;
    updateParticles(REFS.alleyRain, t, 'rain');

    PROPS.game_capsule.visible = true;
    PROPS.game_capsule.position.set(1.55, 0, -2.05);
    PROPS.game_capsule.rotation.y = -0.22;
    PROPS.game_capsule.scale.setScalar(0.86);
    const lid = PROPS.game_capsule.getObjectByName('Capsule_LidPivot');
    if (lid) lid.rotation.z = 0;

    garyEarth.setExpression('tired');
    const aWalk = (ts) => ({ x: lerp(-3.6, -1.35, segU(ts, 107.55, 110.2)), y: 0, z: lerp(2.8, -0.4, segU(ts, 107.55, 110.2)), yaw: 0.72 });
    if (t < 110.2) {
      placeWalk(garyEarth, t, aWalk, { freq: 5.0, strideLen: 0.55 });
    } else {
      placeStance(garyEarth, t, -1.35, -0.4, 0.85, {
        waistRot: [0.16, 0, 0],
        headRot: [0.18, 0.12, 0],
        upperArmR: [-0.72, 0, 0.15], lowerArmR: [-0.35, 0, 0],
      });
    }

    focusShadowAt(0.2, 2.0, -1.0);
    if (t < 111.90) {
      // Shot 11A: Wide rainy alley showing BOTH soaked Gary left AND glowing cyan battered capsule right!
      const u = segU(t, 107.55, 111.90);
      setCam([lerp(-0.4, -0.6, u), 2.95, lerp(9.4, 8.2, u)], [0.0, 2.15, -1.2], 54, t);
      activeSightIgnore = ['GameCapsule', 'Lid'];
    } else {
      // Shot 11B (111.90-115.25): CLUE 3 MACRO — High-detail AI-Illustrated 5-Petal Crimson-Gold Mount Hua Plum Blossom Medallion!
      garyEarth.root.visible = false;
      REFS.plumSteelBack.visible = true;
      REFS.plumPlate.visible = true;
      accentPoint.color.setHex(0xff5277); accentPoint.position.set(1.55, 1.75, 2.8); accentPoint.intensity = 5.0;
      const u = segU(t, 111.90, 115.25);
      setCam([lerp(1.38, 1.64, u), lerp(1.74, 1.65, u), lerp(4.10, 3.62, u)], [1.55, 1.65, 1.35], 42, t);
      activeSightIgnore = ['GameCapsule', 'Lid'];
    }
    return;
  }

  if (t < 119.60) {
    // Shot 11C (115.25-119.60): CLUE 2 — Gary hoisting the capsule CLEANLY OVER his crouched shoulders (ZERO head clipping!)
    SETS.stairwell.visible = true;
    scene.background.setHex(0x0d121c);
    scene.fog.color.setHex(0x0d121c);
    scene.fog.density = 0.020;
    hemiLight.color.setHex(0x98b4d2); hemiLight.intensity = 0.96;
    keyLight.color.setHex(0xffe0b2); keyLight.intensity = 1.65;
    warmPoint.color.setHex(0xffc068); warmPoint.position.set(2.8, 5.8, -1.5); warmPoint.intensity = 12.0;

    // 3 heavy steps synced directly to gravel_crunch SFX (116.00, 117.08, 118.16s)!
    const stairPos = (ts) => {
      const p = segU(ts, 115.25, 119.60);
      return { x: 0.0, y: p * 2.15, z: lerp(1.8, -3.4, p), yaw: Math.PI };
    };
    garyEarth.setExpression('grit');
    placeWalk(garyEarth, t, stairPos, {
      freq: 2.9, heavy: 1.0, strideLen: 0.45, liftH: 0.36,
      extraFK: {
        waistRot: [0.22, 0, 0],
        upperArmL: [-1.85, 0, -0.34], lowerArmL: [-0.85, 0, 0],
        upperArmR: [-1.85, 0,  0.34], lowerArmR: [-0.85, 0, 0],
      },
    });

    const sp = stairPos(t);
    PROPS.game_capsule.visible = true;
    // Positioned cleanly ABOVE & BEHIND Gary's shoulders (bottom of capsule clears head cleanly!)
    PROPS.game_capsule.position.set(sp.x, sp.y + 3.92, sp.z + 1.48);
    PROPS.game_capsule.rotation.set(0.28, 0, 0);
    PROPS.game_capsule.scale.setScalar(0.62);
    const lid = PROPS.game_capsule.getObjectByName('Capsule_LidPivot');
    if (lid) lid.rotation.z = 0;

    focusShadowAt(sp.x, sp.y + 2.5, sp.z);
    setCam([3.35, sp.y + 2.35, sp.z + 6.6], [0, sp.y + 3.05, sp.z], 54, t);
    activeSightIgnore = ['GameCapsule', 'GaryEarth'];
    return;
  }

  // ==========================================================================
  // SC 12 (119.60 – 133.35): 11:42 CLOCK -> RESTING IN CAPSULE -> LID SLAM -> INK VORTEX
  // ==========================================================================
  if (t < 128.95) {
    SETS.apartment.visible = true;
    REFS.aptMattress.visible = false;
    REFS.aptBucket.visible = false;
    REFS.aptRentSign.visible = false;
    scene.background.setHex(0x070d1a);
    scene.fog.color.setHex(0x070d1a);
    scene.fog.density = 0.020;
    hemiLight.color.setHex(0x6e9ad0); hemiLight.intensity = 0.78;
    keyLight.color.setHex(0x8ec4f4); keyLight.intensity = 1.35;
    coldPoint.color.setHex(0x22d3ee); coldPoint.position.set(0, 2.8, 1.5); coldPoint.intensity = 9.0;

    // 11:42 Glowing Wall Clock (Clue 3!)
    UI.wallClock.mesh.visible = true;
    UI.wallClock.mesh.position.set(-2.2, 6.2, -6.15);
    UI.wallClock.mesh.scale.setScalar(0.95);
    UI.wallClock.update(t, { state: '11:42' });

    // Hollow Game Capsule centered in dark room!
    PROPS.game_capsule.visible = true;
    PROPS.game_capsule.position.set(0, 0, 0);
    PROPS.game_capsule.scale.setScalar(0.92);
    const lid = PROPS.game_capsule.getObjectByName('Capsule_LidPivot');
    // EXACT LID SLAM: 127.06 -> 127.31s (lid_slam.mp3 + impact-bass-2.mp3)!
    const slamU = snap(t, 127.06, 0.25);
    if (lid) lid.rotation.z = lerp(1.28, 0.0, slamU);

    // Gary resting supine INSIDE capsule: zRoot=+1.85 puts head right at z=-1.45, chest at z=0.0, feet at z=+1.85!
    garyEarth.setExpression(t < 123.0 ? 'tired' : (t < 127.31 ? 'closed' : 'shock'));
    placeSleeping(garyEarth, t, 0.0, 1.30, 1.85, 0, 0.76);

    if (t >= 127.45) {
      UI.garyRankE.mesh.visible = true;
      UI.garyRankE.mesh.position.set(0, 3.12, -0.35);
      UI.garyRankE.mesh.rotation.x = -0.32;
      UI.garyRankE.mesh.scale.setScalar(0.95);
      UI.garyRankE.update(t, { state: 'override', glitch: 1.4 });
      accentPoint.color.setHex(0xff1e42); accentPoint.position.set(0, 2.8, 0.6); accentPoint.intensity = 10.0;
    }

    focusShadowAt(0, 1.6, 0);
    if (t < 122.90) {
      // Shot 12A: Clear wall clock '11:42' -> smooth vertical tilt down onto open capsule!
      const u = snapIO(t, 121.0, 1.8);
      setCam([lerp(-2.2, 0.0, u), lerp(6.1, 4.4, u), lerp(-1.2, 5.2, u)], [lerp(-2.2, 0.0, u), lerp(6.1, 1.5, u), lerp(-6.15, -0.5, u)], 50, t);
    } else if (t < 126.95) {
      // Shot 12B: Tight tranquil overhead shot straight onto Gary's peaceful face closing eyes!
      const u = segU(t, 122.90, 126.95);
      setCam([0.0, lerp(4.2, 3.7, u), lerp(1.0, 0.6, u)], [0.0, 1.48, -1.25], 46, t);
      activeSightIgnore = ['GameCapsule', 'Lid'];
    } else {
      // Shot 12C-1: FAST LID SLAM + Crimson SIGNAL OVERRIDE visor glitch framing Gary's shocked face!
      setCam([0.65, 3.85, 3.85], [0.0, 2.15, -0.65], 50, t);
      activeSightIgnore = ['GameCapsule', 'Lid'];
    }
    return;
  }

  if (t < 133.35) {
    // Shot 12C-2 (128.95-133.35): Floor dissolves into swirling Cyan->Crimson Ink Mountain Vortex!
    SETS.inkTunnel.visible = true;
    const u = segU(t, 128.95, 133.35);
    REFS.inkTunnelMat.uniforms.uProgress.value = u;
    scene.background.setHex(0x03060e);
    scene.fog.density = 0.0;
    updateParticles(REFS.inkPetals, t, 'petals');
    coldPoint.color.setHex(0x22d3ee); coldPoint.position.set(0, 2, 4); coldPoint.intensity = 10.0;

    PROPS.game_capsule.visible = true;
    PROPS.game_capsule.position.set(0, 0, lerp(0.5, -3.5, u));
    PROPS.game_capsule.scale.setScalar(lerp(0.88, 0.32, u));
    PROPS.game_capsule.rotation.set(0.35 + u * 0.4, u * 1.4, u * 0.5);
    const lid = PROPS.game_capsule.getObjectByName('Capsule_LidPivot');
    if (lid) lid.rotation.z = 0;

    setCam([0, 0.5, 6.2], [0, 0, -2.0], 54, t, u * 0.22);
    activeSightIgnore = ['GameCapsule'];
    return;
  }

  // ==========================================================================
  // SILENCE DROP #1 (133.35 – 134.00): 0.000000 RMS BLACKOUT + SINGLE CRIMSON PETAL
  // ==========================================================================
  if (t < 134.00) {
    SETS.voidSilence.visible = true;
    scene.background.setHex(0x010205);
    scene.fog.density = 0.0;
    hemiLight.intensity = 0.35;
    keyLight.color.setHex(0xffc4d2); keyLight.intensity = 1.6;
    const u = segU(t, 133.35, 134.00);
    REFS.voidPetal.position.set(lerp(-0.5, 0.4, u), lerp(1.1, -0.6, u), 0);
    REFS.voidPetal.rotation.set(u * 2.2, u * 3.1, 0.4);
    setCam([0, 0, 5.2], [0, 0, 0], 46, t);
    return;
  }

  // ==========================================================================
  // SC 13 (134.00 – 149.45): WAKING UP IN ANOTHER WORLD -> TRAPPED QUEST PANEL ("REWARD: ????" NEON-BLUE FLICKER!)
  // ==========================================================================
  if (t < 149.45) {
    SETS.mountHua.visible = true;
    scene.background.setHex(0x091226);
    scene.fog.color.setHex(0x091226);
    scene.fog.density = 0.013;
    hemiLight.color.setHex(0xb8d6fa); hemiLight.groundColor.setHex(0x301824); hemiLight.intensity = 0.94;
    keyLight.color.setHex(0xdcecff); keyLight.intensity = 1.65;
    rimLight.color.setHex(0x38bdf8); rimLight.intensity = 1.30;
    gradePass.uniforms.uWarmth.value = 0.08;

    updateParticles(REFS.huaPetals, t, 'drift');
    REFS.huaSwirlPetals.visible = true;
    updateParticles(REFS.huaSwirlPetals, t, 'petals');

    // Mount Hua Sword resting cleanly beside the crimson silk bed
    PROPS.mount_hua_sword.visible = true;
    PROPS.mount_hua_sword.position.set(-1.55, 1.50, 0.35);
    PROPS.mount_hua_sword.rotation.set(Math.PI * 0.5, 0.0, 0.12);
    PROPS.mount_hua_sword.scale.setScalar(0.80);

    // Master Tom standing quietly on far moonlit terrace rail in distance
    masterTom.setExpression('neutral');
    placeStance(masterTom, t, 10.6, -9.2, -0.58, {
      upperArmL: [0.22, 0, -0.14], lowerArmL: [-0.95, 0, 0],
      upperArmR: [0.22, 0,  0.14], lowerArmR: [-0.95, 0, 0],
      headRot: [0.04, -0.18, 0],
    });

    if (t < 135.10) {
      // Shot 13A-1: Murim Gary's eyes snap open on crimson Mount Hua silk bed realizing he's in another world!
      const woke = t >= 134.65;
      garyMurim.setExpression(woke ? 'shock' : 'closed');
      placeSleeping(garyMurim, t, 0.0, 1.66, 2.15, 0, 0.88, {
        headRot: [0, woke ? Math.sin((t - 134.65) * 7.0) * 0.12 : 0, 0],
      });
      warmPoint.color.setHex(0xffc864); warmPoint.position.set(1.5, 3.2, -0.8); warmPoint.intensity = 5.5;
      focusShadowAt(0, 1.9, -1.4);
      const u = segU(t, 134.00, 135.10);
      setCam([lerp(0.0, 0.45, u), lerp(4.15, 3.75, u), lerp(0.45, 0.15, u)], [0.0, 1.92, -1.65], 46, t);
      activeSightIgnore = ['MountHua', 'Bed', 'GaryMurim'];
    } else if (t < 138.00) {
      // Shot 13A-2: Gary bolts upright sitting on the crimson silk bed, looking down at his martial robes & moonlit pavilion!
      const lookSweep = Math.sin((t - 135.10) * 2.2) * 0.34;
      garyMurim.setExpression('shock');
      placeSeated(garyMurim, t, 1.55, 1.48, 0.15, 1.25, {
        waistRot: [0.10, lookSweep * 0.35, 0],
        headRot: [-0.06, lookSweep, 0],
        upperArmL: [-0.32, 0.18, -0.24], lowerArmL: [-0.62, 0, 0],
        upperArmR: [-0.72, -0.18, 0.22], lowerArmR: [-0.88, 0, 0],
      });
      warmPoint.color.setHex(0xffc864); warmPoint.position.set(3.2, 3.6, 1.8); warmPoint.intensity = 6.0;
      focusShadowAt(1.55, 2.5, 0.15);
      const u = segU(t, 135.10, 138.00);
      setCam([lerp(6.4, 5.6, u), lerp(3.55, 3.35, u), lerp(4.2, 3.4, u)], [1.55, 2.75, 0.10], 52, t);
      activeSightIgnore = ['MountHua', 'Bed', 'GaryMurim'];
    } else if (t < 141.20) {
      // Shot 13A-3: Gary steps toward the open moonlit Mount Hua pavilion looking out at another world!
      const walkU = segU(t, 138.00, 141.20);
      garyMurim.setExpression('shock');
      placeStance(garyMurim, t, 6.35, -4.60, lerp(0.45, -0.25, walkU), {
        waistRot: [-0.04, lerp(0.18, -0.14, walkU), 0],
        headRot: [-0.14, lerp(0.24, -0.22, walkU), 0],
        upperArmL: [-0.35, 0.12, -0.20], lowerArmL: [-0.82, 0, 0],
        upperArmR: [-0.18, 0, 0.16], lowerArmR: [-0.38, 0, 0],
      });
      warmPoint.color.setHex(0xffd078); warmPoint.position.set(6.35, 4.2, -2.5); warmPoint.intensity = 5.5;
      focusShadowAt(6.35, 2.8, -4.6);
      setCam([lerp(4.6, 6.2, walkU), lerp(3.45, 3.65, walkU), lerp(3.8, 3.0, walkU)], [6.8, 3.65, -5.2], 54, t);
      activeSightIgnore = ['GaryMurim'];
    } else {
      // Shot 13B (141.20-149.45): SYSTEM QUEST PANEL SNAPS OPEN — CANNOT LOG OUT + NEON-BLUE FLICKERING "REWARD: ????"!
      const popU = snap(t, 141.32, 0.26);
      const reachU = t >= 143.00 && t < 145.65 ? Math.sin(clamp((t - 143.00) / 2.65, 0, 1) * Math.PI) : 0;
      const tryLogout = t >= 143.75 && t < 145.45 ? pulse(t, 144.40, 0.65) : 0;

      // Flickering neon-cyan <-> deep electric-blue illumination washing over Gary's face!
      const flick = 0.5 + 0.5 * Math.sin(t * 36.0 + Math.sin(t * 13.0) * 2.6);
      const isCyan = flick > 0.52;
      coldPoint.color.setHex(isCyan ? 0x00f5ff : 0x2563eb);
      coldPoint.position.set(6.55, 4.85, -2.45);
      coldPoint.intensity = popU * (7.5 + flick * 6.5);
      rimLight.color.setHex(isCyan ? 0x00f0ff : 0x3b82f6);
      if (tryLogout > 0.15) {
        accentPoint.color.setHex(0xff1e42);
        accentPoint.position.set(6.55, 4.5, -2.2);
        accentPoint.intensity = tryLogout * 7.5;
      }

      garyMurim.setExpression(t < 146.20 ? 'shock' : 'stoic');
      placeStance(garyMurim, t, 6.35, -4.65, 0.08, {
        waistRot: [-0.04, -0.06 * reachU, 0],
        headRot: [-0.18, 0.04, 0],
        upperArmR: [lerp(-0.18, -1.65, reachU), 0.10, 0.14],
        lowerArmR: [lerp(-0.35, -0.45, reachU), 0, 0],
        upperArmL: [-0.12, 0, -0.14],
        lowerArmL: [-0.30, 0, 0],
      });

      UI.questPanel.mesh.visible = t >= 141.30;
      UI.questPanel.mesh.position.set(6.55, 6.26 + Math.sin(t * 2.8) * 0.04, -4.05);
      UI.questPanel.mesh.scale.setScalar(0.76 * popU);
      UI.questPanel.update(t, {
        opacity: popU,
        tryLogout,
        glitch: pulse(t, 141.38, 0.14) * 1.1 + tryLogout * 0.65,
        glow: 1.06 + flick * 0.10,
      });

      focusShadowAt(6.35, 3.2, -4.6);
      if (t < 146.10) {
        // Shot 13B-1: Clean 9:16 composition — Gary's full shocked face & reaching hand 100% CLEAR below SYSTEM QUEST Panel!
        const u = segU(t, 141.20, 146.10);
        setCam([lerp(6.45, 6.55, u), lerp(4.45, 4.55, u), lerp(4.65, 4.15, u)], [6.50, 4.65, -4.25], 54, t);
        activeSightIgnore = ['GaryMurim'];
      } else {
        // Shot 13B-2: Intense dramatic push-in right onto the full unobstructed flickering neon-and-blue "REWARD: ????" Quest Panel!
        const u = segU(t, 146.10, 149.45);
        setCam([6.55, lerp(6.15, 6.18, u), lerp(2.25, 1.35, u)], [6.55, 6.18, -4.05], 50, t);
        activeSightIgnore = ['GaryMurim'];
      }
    }
    return;
  }

  // ==========================================================================
  // SILENCE DROP #2 (149.45 – 150.00): 0.000000 RMS SILENCE ON FLICKERING NEON-BLUE "????"
  // ==========================================================================
  if (t < 150.00) {
    SETS.mountHua.visible = true;
    scene.background.setHex(0x030816);
    scene.fog.color.setHex(0x030816);
    hemiLight.intensity = 0.25;
    keyLight.intensity = 0.35;
    const flick = 0.5 + 0.5 * Math.sin(t * 42.0);
    UI.questPanel.mesh.visible = true;
    UI.questPanel.mesh.position.set(6.55, 6.18, -4.05);
    UI.questPanel.mesh.scale.setScalar(0.84);
    UI.questPanel.update(t, { opacity: 1.0, glow: 1.08 + flick * 0.14 });
    const u = segU(t, 149.45, 150.00);
    setCam([6.55, 6.10, lerp(1.35, 0.75, u)], [6.55, 6.08, -4.05], 46, t);
    return;
  }

  // ==========================================================================
  // SC 14 (150.00 – 156.28): HE DECIDES TO GRIND IT — CONFIDENT SMIRK & GRIPPING THE SWORD!
  // ==========================================================================
  if (t < 156.28) {
    SETS.mountHua.visible = true;
    scene.background.setHex(0x091124);
    scene.fog.color.setHex(0x091124);
    scene.fog.density = 0.013;
    hemiLight.color.setHex(0xc0daf8); hemiLight.groundColor.setHex(0x361824); hemiLight.intensity = 0.92;
    keyLight.color.setHex(0xe8f2ff); keyLight.intensity = 1.65;
    rimLight.color.setHex(0x00e5ff); rimLight.intensity = 1.45;
    gradePass.uniforms.uWarmth.value = 0.08;

    updateParticles(REFS.huaPetals, t, 'drift');
    REFS.huaSwirlPetals.visible = true;
    updateParticles(REFS.huaSwirlPetals, t, 'petals');

    const flick = 0.5 + 0.5 * Math.sin(t * 36.0);
    coldPoint.color.setHex(flick > 0.5 ? 0x00f5ff : 0x2563eb);
    coldPoint.position.set(7.4, 4.6, -5.2);
    coldPoint.intensity = 6.5 + flick * 4.5;

    // Master Tom watching from back-right terrace rail sensing the shift
    masterTom.setExpression('neutral');
    placeStance(masterTom, t, 10.6, -9.2, -0.52, {
      upperArmL: [0.18, 0, -0.14], lowerArmL: [-0.85, 0, 0],
      upperArmR: [0.18, 0,  0.14], lowerArmR: [-0.85, 0, 0],
      headRot: [-0.04, -0.22, 0],
    });

    if (t < 153.15) {
      // Shot 14A: Tight hero close-up — Gary doesn't panic; he stares at the flickering reward and flashes a fearless grinder's smirk!
      const smirkOn = t >= 151.15;
      garyMurim.setExpression(smirkOn ? 'wry' : 'stoic');
      placeStance(garyMurim, t, 7.4, -7.6, 0.04, {
        waistRot: [-0.02, 0.06, 0],
        headRot: [lerp(-0.14, -0.04, snap(t, 151.15, 0.40)), 0.06, 0],
        upperArmR: [-0.30, 0, 0.16], lowerArmR: [-0.45, 0, 0],
      });
      focusShadowAt(7.4, 3.5, -7.6);
      const u = segU(t, 150.00, 153.15);
      setCam([lerp(7.05, 7.35, u), 3.68, lerp(-3.15, -3.75, u)], [7.4, 3.65, -7.6], 44, t);
      activeSightIgnore = ['GaryMurim'];
    } else {
      // Shot 14B: Gary grips the gleaming Mount Hua sword and swings it cleanly into battle grinding readiness!
      const drawU = snapIO(t, 153.25, 0.85);
      garyMurim.setExpression('grit');
      placeStance(garyMurim, t, 7.4, -7.6, 0.0, {
        pelvisOffset: [0, -0.12 * drawU, 0],
        waistRot: [0.08 * drawU, lerp(0.22, -0.18, drawU), 0],
        headRot: [-0.04, lerp(-0.12, 0.06, drawU), 0],
        upperArmR: [lerp(-0.15, -1.05, drawU), lerp(0.15, -0.22, drawU), lerp(0.18, 0.36, drawU)],
        lowerArmR: [lerp(-0.35, -0.58, drawU), 0, 0],
        upperArmL: [lerp(-0.10, -0.45, drawU), 0.18, -0.28],
        lowerArmL: [-0.65, 0, 0],
      });
      garyMurim.bones.weaponMountR.add(PROPS.mount_hua_sword);
      PROPS.mount_hua_sword.visible = true;
      PROPS.mount_hua_sword.position.set(0.0, -0.18, 0.08);
      PROPS.mount_hua_sword.rotation.set(1.42, 0.0, 0.0);
      PROPS.mount_hua_sword.scale.setScalar(0.92);
      garyMurim.root.updateMatrixWorld(true);

      garyMurim.bones.weaponMountR.getWorldPosition(_handW);
      REFS.huaSwordGlow.position.set(_handW.x, _handW.y + 0.15, _handW.z + 0.25);
      REFS.huaSwordGlow.material.opacity = drawU * (0.58 + 0.18 * Math.sin(t * 16.0));
      warmPoint.color.setHex(0xffd048); warmPoint.position.set(_handW.x + 0.5, _handW.y + 0.6, _handW.z + 1.2); warmPoint.intensity = 4.5 + drawU * 8.5;

      focusShadowAt(7.4, 2.9, -7.6);
      const u = segU(t, 153.15, 156.28);
      setCam([lerp(9.1, 8.3, u), lerp(2.85, 3.15, u), lerp(-2.2, -2.8, u)], [7.4, 2.95, -7.4], 48, t);
      activeSightIgnore = ['GaryMurim'];
    }
    return;
  }

  // ==========================================================================
  // SILENCE DROP #3 (156.28 – 157.00): 0.000000 RMS DEAD SILENCE BEFORE HIS EYES IGNITE!
  // ==========================================================================
  if (t < 157.00) {
    SETS.mountHua.visible = true;
    scene.background.setHex(0x040712);
    scene.fog.color.setHex(0x040712);
    hemiLight.intensity = 0.45;
    keyLight.color.setHex(0xa8d4ff); keyLight.intensity = 1.05;
    coldPoint.color.setHex(0x00d4ff); coldPoint.position.set(7.4, 4.4, -5.2); coldPoint.intensity = 4.8;

    const tiltU = segU(t, 156.28, 157.00);
    garyMurim.setExpression('stoic');
    placeStance(garyMurim, t, 7.4, -7.6, 0.0, {
      headRot: [lerp(0.24, 0.06, tiltU), 0, 0],
      upperArmR: [-0.85, -0.18, 0.30], lowerArmR: [-0.55, 0, 0],
      upperArmL: [-0.42, 0.15, -0.25], lowerArmL: [-0.62, 0, 0],
    });
    garyMurim.bones.weaponMountR.add(PROPS.mount_hua_sword);
    PROPS.mount_hua_sword.visible = true;
    PROPS.mount_hua_sword.position.set(0.0, -0.18, 0.08);
    PROPS.mount_hua_sword.rotation.set(1.42, 0.0, 0.0);
    PROPS.mount_hua_sword.scale.setScalar(0.92);
    garyMurim.root.updateMatrixWorld(true);

    focusShadowAt(7.4, 3.6, -7.6);
    setCam([7.4, 3.74, lerp(-3.45, -4.10, tiltU)], [7.4, 3.72, -7.6], 44, t);
    activeSightIgnore = ['GaryMurim'];
    return;
  }

  // ==========================================================================
  // SC 15 (157.00 – 173.50): EYES GLOWING TO GRIND IT -> MASTER TOM TOTALLY SHOCKED -> PART 2!
  // ==========================================================================
  SETS.mountHua.visible = true;
  scene.background.setHex(0x080e1e);
  scene.fog.color.setHex(0x080e1e);
  scene.fog.density = 0.012;
  hemiLight.color.setHex(0xffe6b0); hemiLight.groundColor.setHex(0x281418); hemiLight.intensity = 0.92;
  keyLight.color.setHex(0xfff0c8); keyLight.intensity = 1.65;
  rimLight.color.setHex(0xffb800); rimLight.intensity = 1.80;
  gradePass.uniforms.uWarmth.value = 0.18;
  bloomPass.strength = 0.30;

  // EXACT 2-FRAME B&W MANGA IMPACT FLASH AT 157.00s (f=4710-4711)!
  gradePass.uniforms.uImpactFlash.value = evalTwoFrameImpact(t, 157.00);

  // Murim Gary's eyes IGNITE BLAZING WITH POWER + intense golden-core + neon-blue outer iris flares!
  garyMurim.setExpression('gold_eyes');
  const flarePulse = 0.72 + 0.20 * Math.sin(t * 16.0);
  murimEyeFlareL.material.opacity = flarePulse;
  murimEyeFlareR.material.opacity = flarePulse;
  murimEyeHaloL.material.opacity = 0.38 + 0.16 * Math.sin(t * 22.0);
  murimEyeHaloR.material.opacity = 0.38 + 0.16 * Math.sin(t * 22.0);

  REFS.huaSwirlPetals.visible = true;
  updateParticles(REFS.huaSwirlPetals, t, 'petals');
  REFS.aptEmbers.visible = true;
  updateParticles(REFS.aptEmbers, t, 'embers');

  // Dual blazing auras (molten gold + quest neon-blue) + rotating Mount Hua Qi Seal behind Gary!
  // Hide Gary's wide flames strictly during tight Master Tom close-up (164.80..170.55) so Tom's frame stays razor-clean!
  const isTomClose = t >= 164.80 && t < 170.55;
  const auraOn = isTomClose ? 0.0 : smoothstep(157.00, 157.45, t);
  VFX.wakeAura.update(t, auraOn * 0.80);
  if (VFX.wakeAuraBlue) VFX.wakeAuraBlue.update(t, auraOn * 0.65);
  REFS.mountHuaQiSeal.material.opacity = (isTomClose ? 0.0 : smoothstep(157.00, 157.45, t)) * (0.74 + 0.10 * Math.sin(t * 5.0));
  REFS.mountHuaQiSeal.rotation.z = (t - 157.00) * 0.42;

  const flick15 = 0.5 + 0.5 * Math.sin(t * 36.0 + Math.sin(t * 13.0) * 2.6);
  // Side-rim warm light keeps Gary's eyes rich molten gold instead of bleaching his face!
  warmPoint.color.setHex(0xffb824); warmPoint.position.set(10.0, 3.8, -6.2); warmPoint.intensity = 4.6 + Math.sin(t * 11.0) * 0.8;
  coldPoint.color.setHex(flick15 > 0.5 ? 0x00f5ff : 0x2563eb); coldPoint.position.set(5.4, 4.6, -5.8); coldPoint.intensity = 4.8 + flick15 * 4.5;

  // Murim Gary locked in fierce sword-grinding battle stance (arm angled low-outward so sword NEVER blocks Quest Panel or PART 2!)
  placeStance(garyMurim, t, 7.4, -7.6, 0.0, {
    pelvisOffset: [0, -0.10, 0],
    waistRot: [0.04, -0.14, 0],
    headRot: [-0.06, 0.04, 0],
    upperArmL: [-0.38, 0.16, -0.26], lowerArmL: [-0.62, 0, 0],
    upperArmR: [-0.28, -0.25, 0.52], lowerArmR: [-0.42, 0, 0],
  }, {
    breath: 1.5,
    impulses: [
      { t: 157.00, ampY: 0.72, ampFwd: 0.52 },
      { t: 170.55, ampY: 0.45, ampSide: 0.25 },
    ],
  });
  garyMurim.bones.weaponMountR.add(PROPS.mount_hua_sword);
  PROPS.mount_hua_sword.visible = true;
  PROPS.mount_hua_sword.position.set(0.0, -0.18, 0.08);
  PROPS.mount_hua_sword.rotation.set(1.82, 0.0, -0.22);
  PROPS.mount_hua_sword.scale.setScalar(0.92);
  garyMurim.root.updateMatrixWorld(true);

  // Master Tom — TOTALLY SHOCKED (brand-new wide-eyed jaw-dropped master_tom_shock.png + jolting recoil!)
  const joltU = snap(t, 164.80, 0.26);
  const tomShock = t >= 164.60;
  masterTom.setExpression(tomShock ? 'shock' : 'neutral');
  placeStance(masterTom, t, 10.6, lerp(-9.2, -9.55, joltU), -0.32, {
    waistRot: [-0.14 * joltU, 0.06 * joltU, 0],
    headRot: [-0.08 * joltU, -0.10, 0],
    upperArmL: [lerp(0.18, -0.82, joltU), 0.12 * joltU, lerp(-0.14, -0.34, joltU)],
    lowerArmL: [lerp(-0.85, -0.78, joltU), 0, 0],
    upperArmR: [lerp(0.18, -0.82, joltU), -0.12 * joltU, lerp(0.14, 0.34, joltU)],
    lowerArmR: [lerp(-0.85, -0.78, joltU), 0, 0],
  }, {
    breath: 1.35,
    impulses: [{ t: 164.80, ampY: 0.42, ampFwd: -0.35 }],
  });

  if (t < 159.50) {
    // Shot 15A-1 (157.00-159.50): Explosive tight snap on Murim Gary's BLAZING GLOWING EYES ready to grind!
    focusShadowAt(7.4, 3.6, -7.6);
    const u = segU(t, 157.00, 159.50);
    setCam([7.4, lerp(3.74, 3.70, u), lerp(-4.10, -3.55, u)], [7.4, 3.72, -7.6], 44, t);
    activeSightIgnore = ['GaryMurim'];
  } else if (t < 164.80) {
    // Shot 15A-2 (159.50-164.80): Heroic full grinding stance with blazing glowing eyes + 100% UNOBSTRUCTED flickering neon-blue REWARD: ???? Quest Panel ABOVE head!
    UI.questPanel.mesh.visible = true;
    UI.questPanel.mesh.position.set(7.4, 6.45, -7.35);
    UI.questPanel.mesh.scale.setScalar(0.66);
    UI.questPanel.update(t, { opacity: 0.98, glow: 1.08 + flick15 * 0.12 });
    focusShadowAt(7.4, 3.2, -7.6);
    const u = segU(t, 159.50, 164.80);
    setCam([lerp(7.55, 7.25, u), lerp(4.35, 4.48, u), lerp(-0.5, -1.2, u)], [7.4, 4.48, -7.6], 52, t);
    activeSightIgnore = ['GaryMurim'];
  } else if (t < 167.35) {
    // Shot 15B-1 (164.80-167.35): HARD CUT to MASTER TOM COMPLETELY SHOCKED jolting back on the moonlit terrace!
    focusShadowAt(10.6, 3.3, -9.5);
    const u = segU(t, 164.80, 167.35);
    setCam([lerp(9.85, 10.15, u), 3.55, lerp(-4.25, -5.00, u)], [10.6, 3.45, -9.5], 50, t);
    activeSightIgnore = ['MasterTom'];
  } else if (t < 170.55) {
    // Shot 15B-2 (167.35-170.55): Dramatic snap push-in straight onto Master Tom's wide-eyed SHOCKED face with clean headroom!
    focusShadowAt(10.6, 3.5, -9.5);
    const u = segU(t, 167.35, 170.55);
    setCam([lerp(10.25, 10.42, u), 3.60, lerp(-5.30, -5.90, u)], [10.6, 3.52, -9.55], 48, t);
    activeSightIgnore = ['MasterTom'];
  } else {
    // Shot 15C (170.55-173.50): EPIC "TO BE CONTINUED — PART 2" CLIFFHANGER 100% unobstructed above glowing-eyed Gary & shocked Master Tom!
    const p2Pop = snap(t, 170.55, 0.28);
    UI.part2Card.mesh.visible = true;
    UI.part2Card.mesh.position.set(8.85, 6.18, -6.35);
    UI.part2Card.mesh.scale.setScalar(0.80 * p2Pop);
    UI.part2Card.update(t, { opacity: p2Pop, glow: 1.12 });
    focusShadowAt(8.8, 3.3, -8.4);
    const u = segU(t, 170.55, 173.50);
    setCam([lerp(8.95, 8.75, u), lerp(4.35, 4.28, u), lerp(0.65, -0.15, u)], [8.85, 4.42, -8.3], 52, t);
    activeSightIgnore = ['GaryMurim', 'MasterTom'];
  }

  // Crisp fade-to-black tail (172.80 -> 173.48s)
  if (t > 172.80) {
    gradePass.uniforms.uBlackFade.value = clamp((t - 172.80) / 0.68, 0, 1);
  }
}

// ============================================================================
// NATIVE 1080x1920 ACTIVE-WORD KARAOKE CAPTIONS (ZERO BLEED ON SILENCE DROPS!)
// ============================================================================
const IMPACT_WORDS = new Set([
  'TRASH', 'BAGS', 'REVOKED', 'UNMEASURABLE', 'ERROR', 'LOCKED', 'TWELVE',
  'FORTY', 'POWER', 'GOLDEN', 'STRAY', 'DOG', 'NEVER', 'WOKE', 'PACK',
  'MULE', 'INK', 'QI', 'SYSTEM', 'CRIMSON', 'KING', 'CONTRACT', 'BLAZING',
  'QUEST', 'LOGOUT', 'REWARD', 'NEON', 'BLUE', 'GRIND', 'GRINDER', 'SHOCK',
  'BLAZED', 'PART', 'TWO', 'WORLD', 'MOUNT', 'HUA', 'QUESTION', 'MARKS',
]);

function cleanWord(s) {
  return (s || '').replace(/[^a-zA-Z0-9']/g, '').toUpperCase();
}

function drawKaraokeCaptions(t) {
  if (!AUDIO_META) return;
  // Strictly ZERO captions during all 3 silence drops!
  for (const [sa, sb] of (AUDIO_META.silence_windows || [])) {
    if (t >= sa - 0.02 && t <= sb + 0.02) return;
  }
  const chunks = AUDIO_META.karaoke_chunks || [];
  let activeChunk = null;
  for (let i = 0; i < chunks.length; i++) {
    const ch = chunks[i];
    if (t >= ch.start - 0.02 && t <= ch.end + 0.04) {
      activeChunk = ch;
      break;
    }
  }
  if (!activeChunk || !activeChunk.words || activeChunk.words.length === 0) return;

  const words = activeChunk.words;
  let activeIdx = 0;
  for (let i = 0; i < words.length; i++) {
    if (t >= words[i].start - 0.015) activeIdx = i;
  }

  const maxW = W - 168; // >= 84px safe side margins
  let fontSize = 72;
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.lineJoin = 'round';

  // Fit phrase cleanly inside safe margins
  const texts = words.map((w) => (w.display || w.text || '').toUpperCase());
  const measureLine = (fs) => {
    ctx.font = `900 ${fs}px "Lilita One", "Arial Black", Impact, sans-serif`;
    let total = 0;
    const widths = texts.map((tx) => {
      const m = ctx.measureText(tx).width;
      total += m;
      return m;
    });
    const sp = fs * 0.30;
    total += sp * Math.max(0, texts.length - 1);
    return { total, widths, sp };
  };

  let layout = measureLine(fontSize);
  while (layout.total > maxW && fontSize > 44) {
    fontSize -= 2;
    layout = measureLine(fontSize);
  }

  // Positioned cleanly inside 9:16 safe zone (bottom >= 320px -> y = 1560!)
  const baseY = 1560;
  let curX = (W - layout.total) * 0.5;

  for (let i = 0; i < texts.length; i++) {
    const tx = texts[i];
    const w = layout.widths[i];
    const isAct = i === activeIdx;
    const isImp = IMPACT_WORDS.has(cleanWord(tx));
    const scale = isAct ? (isImp ? 1.12 : 1.07) : 1.0;

    ctx.save();
    ctx.translate(curX + w * 0.5, baseY);
    ctx.scale(scale, scale);
    ctx.font = `900 ${fontSize}px "Lilita One", "Arial Black", Impact, sans-serif`;
    ctx.textAlign = 'center';

    ctx.shadowColor = 'rgba(0,0,0,0.92)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 6;
    ctx.strokeStyle = '#07080d';
    ctx.lineWidth = Math.round(fontSize * 0.22);
    ctx.strokeText(tx, 0, 0);

    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.fillStyle = isAct ? (isImp ? '#ff4264' : '#ffe14d') : '#ffffff';
    ctx.fillText(tx, 0, 0);
    ctx.restore();

    curX += w + layout.sp;
  }
  ctx.restore();
}

// ============================================================================
// PUBLIC RENDERING & AUTOMATED GATE 2 AUDIT API
// ============================================================================
window.renderFrameJpg = function renderFrameJpg(t, quality = 0.93) {
  updateScene(t);
  composer.render();
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(glCanvas, 0, 0, W, H);
  drawKaraokeCaptions(t);
  return outCanvas.toDataURL('image/jpeg', quality).split(',')[1];
};

const _ray = new THREE.Raycaster();
const _dir = new THREE.Vector3();

window.auditCameraSightline = function auditCameraSightline(t) {
  updateScene(t);
  scene.updateMatrixWorld(true);

  // 1. Pairwise Anti-Ghost Separation Guard (visible standing rigs must be >= 1.80 units apart!)
  const visRigs = Object.entries(RIGS).filter(([, r]) => r.root.visible && Math.abs(r.root.rotation.x) < 0.5);
  for (let i = 0; i < visRigs.length; i++) {
    for (let j = i + 1; j < visRigs.length; j++) {
      const [nA, rA] = visRigs[i], [nB, rB] = visRigs[j];
      const d = Math.hypot(rA.root.position.x - rB.root.position.x, rA.root.position.z - rB.root.position.z);
      if (d < 1.80) {
        return { clear: false, hit: `GHOST_OVERLAP(${nA}+${nB}:${d.toFixed(2)})` };
      }
    }
  }

  // 1B. Programmatic Anti-Pass-Through Guard (VIP Arch pillars in Sc 05A + hand-locked phone in Sc 09C!)
  if (t >= 40.10 && t < 45.10) {
    for (const [nm, r] of visRigs) {
      if (Math.abs(r.root.position.z - (-4.6)) < 1.0) {
        for (const px of [-6.6, 1.4]) {
          if (Math.abs(r.root.position.x - px) < 1.15) {
            return { clear: false, hit: `PILLAR_CLIP(${nm}@x=${r.root.position.x.toFixed(2)},pillar=${px})` };
          }
        }
      }
    }
  }
  if (t >= 92.15 && t < 95.00 && PROPS.phone_cam.visible) {
    const pPos = new THREE.Vector3();
    PROPS.phone_cam.getWorldPosition(pPos);
    RIGS.briggs.bones.weaponMountR.getWorldPosition(_handW);
    if (pPos.distanceTo(_handW) > 0.45) {
      return { clear: false, hit: `PHONE_DETACHED(${pPos.distanceTo(_handW).toFixed(2)})` };
    }
  }

  // 2. Camera-to-Subject Sightline Raycast Guard
  _dir.subVectors(activeFocalTarget, camera.position);
  const targetDist = _dir.length();
  if (targetDist < 0.2) return { clear: true, hit: null };
  _dir.normalize();
  _ray.set(camera.position, _dir);
  _ray.camera = camera;
  _ray.near = 0.25;
  _ray.far = Math.max(0.3, targetDist - 0.95);

  const hits = _ray.intersectObjects(scene.children, true);
  for (const h of hits) {
    let o = h.object;
    let skip = false;
    while (o) {
      if (!o.visible || o.userData?.ignoreSightline) { skip = true; break; }
      const nm = o.name || '';
      for (const ig of activeSightIgnore) {
        if (nm.includes(ig)) { skip = true; break; }
      }
      if (skip) break;
      o = o.parent;
    }
    if (skip) continue;
    // Allow target character/props within focal neighborhood
    if (h.distance > targetDist - 1.35) continue;
    return { clear: false, hit: `${h.object.name || 'Mesh'}@${h.distance.toFixed(2)}/${targetDist.toFixed(2)}` };
  }
  return { clear: true, hit: null };
};

window.getGate2Picks = function getGate2Picks() {
  return {
    sheet1: [
      ['01A Hidden Rank Wrist Glow',  2.15],
      ['01B Pure Cyan Portal Open',   8.65],
      ['01C Glowing Monster Core',   10.80],
      ['02B Pure B-Rank Early',      15.80],
      ['02B Pure B-Rank Color Hold', 18.60],
      ['02C Clue 1 Gold Spark',      20.97],
      ['02D Pure Letter E Lock',     24.20],
      ['03A Pure Letters S->E',      27.40],
      ['03B Pack Shoulder Swing',    30.80],
    ],
    sheet2: [
      ['04A 05:30 Clock & Drip',     33.20],
      ['04B Bootlaces + Pure E',     38.05],
      ['05A VIP Arch + Pure C',      42.40],
      ['05B Porter Rail + Pure E',   47.60],
      ['06B 80kg Chest Impact IK',   52.20],
      ['06C Heroic Gate Mud March',  59.20],
      ['07A Split-Temp Cave Wide',   64.20],
      ['07B Blade Scrubbing Close',  68.00],
      ['07D Coin Wry + Pure E',      74.20],
    ],
    sheet3: [
      ['08A Briggs +48,000 CR',      79.50],
      ['08B Gary +40 CR Window',     83.00],
      ['09A Strap Snap & Drop',      89.30],
      ['09B Canteen at Boss Shoe',   91.35],
      ['09C Briggs Phone Flash',     93.62],
      ['10A Boss Scatters Coins',    96.65],
      ['10B Pure E Crimson REVOKED',102.60],
      ['11A Rainy Alley Capsule',   109.80],
      ['11B Clue 3 Plum Blossom',   113.50],
    ],
    sheet4: [
      ['12C Lid Slam + Pure E Lock',127.80],
      ['13A Waking Up Other World', 136.40],
      ['13B Quest Logout Locked',   144.30],
      ['13B Reward ???? Neon-Blue', 148.40],
      ['14A Grinder Wry Smirk',     152.00],
      ['15A Glowing Eyes Close',    158.20],
      ['15A Grind Stance + Quest',  162.20],
      ['15B Master Tom Shocked',    168.50],
      ['15C Epic Part 2 Cliffhanger',171.20],
    ],
  };
};

init();
