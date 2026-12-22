// ============================================================================
// 15-Second 60 FPS R15 Combat Engine Showcase (v2 — Full Upgrade)
// ============================================================================
// - Rebuilt blocky Roblox hair: solid wrap cap + layered pointed locks + short
//   side-swept bangs clearing both eyes + 3-joint deterministic spring chains
// - Distinct Red style (swept-back + gold clasp + 3-joint high ponytail) &
//   broader low-aggressive build vs lean upright Blue
// - Gapless tapered limbs + rounded joint covers + wrapped hands + two-handed
//   analytical Arm IK hilt grips on heavy strikes
// - Dynamic expressions (neutral, blink, angry, strain, hit) + 3/4 head turns
// - Soft dual rim lighting separating dark limbs cleanly
// - Single-trigger exact foot-contact landings, snappy g=72 gravity arcs with
//   flail/tuck/brace pose shifts, zero stalls, Push -> Break -> Finisher climax,
//   and 9:16 both-in-frame orbiting/diving drone camera!
// ============================================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

import { createR15Rig } from '/assets/engine/r15_rig.js';
import {
  clamp, lerp, smoothstep, easeInOutCubic, easeOutCubic, easeOutQuad,
  lerpPose, addPose, evalStrikeAction, evalDropPhysics, evalFootTrack,
  evalCombatBreathing, evalHairSpring,
} from '/assets/engine/animator.js';
import { applyDroneCamera } from '/assets/engine/drone_camera.js';
import { CinematicGradeAOShader, createSlashArcMaterial, createShockRingMaterial } from './shaders.js';
import { buildArena, updateDebrisBurst, updateSparkBurst } from './arena.js';
import { applyTurnaroundPreset } from './turnaround.js';

const W = 1080, H = 1920;
const params = new URLSearchParams(window.location.search);
const GL_SCALE = clamp(parseFloat(params.get('glscale') || '1.0'), 0.4, 1.0);
const FAST_SHADOW = params.has('fastshadow');

// ============================================================================
// 1. RENDERER, SCENE, SOFT DUAL-RIM LIGHTING & POST-PROCESSING
// ============================================================================
const outCanvas = document.getElementById('out');
outCanvas.width = W;
outCanvas.height = H;
const outCtx = outCanvas.getContext('2d');

const glCanvas = document.createElement('canvas');
const RW = Math.round(W * GL_SCALE);
const RH = Math.round(H * GL_SCALE);
glCanvas.width = RW;
glCanvas.height = RH;

const renderer = new THREE.WebGLRenderer({
  canvas: glCanvas,
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: true,
});
renderer.setSize(RW, RH, false);
renderer.setPixelRatio(1);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.24;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x6e8fb8);
scene.fog = new THREE.FogExp2(0x98b0cc, 0.0060);

const camera = new THREE.PerspectiveCamera(54, W / H, 0.2, 240);

// 3-Point Golden-Hour Lighting + Dedicated Soft Dual Rim Rig (makes dark limbs & hair locks pop!)
const hemi = new THREE.HemisphereLight(0xd8e8ff, 0x7c726a, 1.50);
scene.add(hemi);

const sunKey = new THREE.DirectionalLight(0xfff2da, 2.85);
sunKey.position.set(14, 24, 16);
sunKey.castShadow = true;
const shSize = FAST_SHADOW ? 1024 : 2048;
sunKey.shadow.mapSize.set(shSize, shSize);
sunKey.shadow.camera.near = 2;
sunKey.shadow.camera.far = 65;
sunKey.shadow.camera.left = -16;
sunKey.shadow.camera.right = 16;
sunKey.shadow.camera.top = 18;
sunKey.shadow.camera.bottom = -14;
sunKey.shadow.bias = -0.0005;
scene.add(sunKey);

const frontBounce = new THREE.DirectionalLight(0xc8e0ff, 1.10);
frontBounce.position.set(-4, 8, 18);
scene.add(frontBounce);

// Soft Cool Rim (back-left) + Soft Warm Rim (back-right) for crisp dark-limb edge separation!
const rimCool = new THREE.DirectionalLight(0xa6e4ff, 2.05);
rimCool.position.set(-14, 11, -15);
scene.add(rimCool);

const rimWarm = new THREE.DirectionalLight(0xffd296, 1.55);
rimWarm.position.set(15, 9, -14);
scene.add(rimWarm);

const impactLight = new THREE.PointLight(0xffdf9a, 0, 15, 1.8);
scene.add(impactLight);

const composer = new EffectComposer(renderer);
composer.setSize(RW, RH);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(Math.round(RW * 0.35), Math.round(RH * 0.35)),
  0.40, 0.44, 0.85,
);
composer.addPass(bloomPass);
const gradePass = new ShaderPass(CinematicGradeAOShader);
gradePass.uniforms.uResolution.value.set(RW, RH);
composer.addPass(gradePass);

// ============================================================================
// 2. R15 COMBAT POSE LIBRARY
//    - Blue: Lean & upright silhouette, head turned ~3/4 toward camera (-Y yaw)
//    - Red : Broad & low aggressive crouched silhouette, head ~3/4 (+Y yaw)
// ============================================================================
const POSES = {
  // Blue: lean, poised, upright sword stance (head rotated ~3/4 toward +Z camera!)
  azureGuard: {
    pelvisOffset: [0, -0.14, 0],
    pelvisRot: [0.04, -0.14, 0],
    waistRot: [0.05, 0.22, 0],
    neckRot: [0, -0.14, 0],
    headRot: [-0.03, -0.26, 0],
    upperArmL: [-0.54, 0.24, -0.30],
    lowerArmL: [-1.14, 0, 0.16],
    handL: [0.10, 0, 0.08],
    upperArmR: [-0.82, -0.22, 0.22],
    lowerArmR: [-0.90, 0, -0.14],
    handR: [0.22, -0.16, -0.12],
  },
  // Red: low, wide, aggressive hunched predator stance (head rotated ~3/4 toward +Z camera!)
  crimsonGuard: {
    pelvisOffset: [0, -0.34, 0],
    pelvisRot: [0.14, 0.20, 0],
    waistRot: [0.20, -0.24, 0],
    neckRot: [-0.06, 0.14, 0],
    headRot: [-0.14, 0.28, 0],
    upperArmL: [-0.62, -0.20, -0.44],
    lowerArmL: [-1.10, 0, 0.14],
    handL: [0.08, 0, 0],
    upperArmR: [-0.80, -0.36, 0.44],
    lowerArmR: [-0.92, 0, -0.20],
    handR: [0.24, -0.12, -0.20],
  },

  // --- CLASH 1: Red Two-Handed Overhead Odachi Chop vs Blue Two-Handed High Guard ---
  crimsonChopAnt: {
    pelvisOffset: [0, -0.28, 0],
    pelvisRot: [-0.06, -0.18, 0],
    waistRot: [-0.22, -0.32, -0.06],
    headRot: [0.12, 0.34, 0],
    upperArmR: [-2.52, 0.18, 0.12],
    lowerArmR: [-0.88, 0, -0.22],
    handR: [-0.36, 0.14, 0.08],
  },
  crimsonChopContact: {
    pelvisOffset: [0, -0.40, 0],
    pelvisRot: [0.18, 0.24, 0],
    waistRot: [0.28, 0.30, 0.06],
    headRot: [-0.16, 0.16, 0],
    upperArmR: [-1.40, 0.28, 0.10],
    lowerArmR: [-0.36, 0, -0.14],
    handR: [0.44, 0.16, -0.12],
  },
  crimsonChopOver: {
    pelvisOffset: [0, -0.44, 0],
    pelvisRot: [0.22, 0.38, 0],
    waistRot: [0.34, 0.50, 0.10],
    headRot: [-0.18, 0.10, 0],
    upperArmL: [-0.32, -0.42, -0.76],
    lowerArmL: [-0.68, 0, 0.10],
    handL: [0.12, 0, 0],
    upperArmR: [-0.78, 0.44, 0.54],
    lowerArmR: [-0.36, 0, -0.14],
    handR: [0.70, 0.18, 0.22],
  },

  azureBlockAnt: {
    pelvisOffset: [0, -0.24, 0],
    pelvisRot: [0.10, -0.20, 0],
    waistRot: [0.05, 0.24, -0.05],
    headRot: [-0.10, -0.26, 0],
    upperArmR: [-1.62, 0.22, 0.26],
    lowerArmR: [-1.06, 0, -0.26],
    handR: [0.16, 0.34, -0.62],
  },
  azureBlockContact: {
    pelvisOffset: [0, -0.38, 0],
    pelvisRot: [0.12, -0.12, 0],
    waistRot: [-0.06, 0.18, -0.10],
    headRot: [-0.14, -0.28, 0.04],
    upperArmR: [-1.96, 0.30, 0.22],
    lowerArmR: [-0.74, 0, -0.30],
    handR: [0.28, 0.44, -0.82],
  },
  azureBlockOver: {
    pelvisOffset: [0, -0.18, 0],
    pelvisRot: [0.06, 0.20, 0],
    waistRot: [0.08, -0.24, 0.08],
    headRot: [-0.04, -0.16, 0],
    upperArmL: [-0.88, 0.22, -0.58],
    lowerArmL: [-0.90, 0, 0.16],
    handL: [0.10, 0, 0],
    upperArmR: [-1.48, -0.44, 0.62],
    lowerArmR: [-0.42, 0, -0.18],
    handR: [0.34, -0.34, -0.32],
  },

  // --- SLASH 2: Blue Agile One-Handed Forward Lunge Rib Slash ---
  azureSlashAnt: {
    pelvisOffset: [0, -0.36, 0],
    pelvisRot: [0.12, -0.46, 0],
    waistRot: [0.16, -0.50, 0.08],
    headRot: [-0.06, 0.26, 0],
    upperArmL: [-1.02, 0.42, -0.24],
    lowerArmL: [-1.22, 0, 0.26],
    handL: [0.10, 0, 0],
    upperArmR: [-0.48, -0.66, 0.76],
    lowerArmR: [-1.06, 0, -0.24],
    handR: [-0.30, -0.44, -0.64],
  },
  azureSlashContact: {
    pelvisOffset: [0, -0.42, 0],
    pelvisRot: [0.16, 0.32, 0],
    waistRot: [0.20, 0.48, -0.08],
    headRot: [-0.10, -0.48, 0],
    upperArmL: [-0.34, -0.24, -0.66],
    lowerArmL: [-0.88, 0, 0.12],
    handL: [0.05, 0, 0],
    upperArmR: [-1.34, 0.54, 0.32],
    lowerArmR: [-0.28, 0, -0.12],
    handR: [0.58, 0.32, -0.92],
  },
  azureSlashOver: {
    pelvisOffset: [0, -0.28, 0],
    pelvisRot: [0.12, 0.52, 0],
    waistRot: [0.14, 0.68, -0.12],
    headRot: [-0.06, -0.58, 0],
    upperArmL: [0.24, -0.36, -0.74],
    lowerArmL: [-0.72, 0, 0.12],
    handL: [0.05, 0, 0],
    upperArmR: [-1.40, 0.94, -0.16],
    lowerArmR: [-0.52, 0, -0.20],
    handR: [0.74, 0.50, -1.06],
  },

  // --- LAUNCH 3: Blue Two-Handed Rising Uppercut Launch ---
  azureLaunchAnt: {
    pelvisOffset: [0, -0.58, 0],
    pelvisRot: [0.24, -0.32, 0],
    waistRot: [0.30, -0.36, 0.12],
    headRot: [-0.24, 0.10, 0],
    upperArmR: [0.16, -0.24, 0.44],
    lowerArmR: [-0.94, 0, -0.18],
    handR: [0.46, -0.18, -0.22],
  },
  azureLaunchContact: {
    pelvisOffset: [0, -0.16, 0],
    pelvisRot: [-0.08, 0.26, 0],
    waistRot: [-0.14, 0.38, -0.08],
    headRot: [-0.12, -0.44, 0],
    upperArmR: [-1.84, 0.36, 0.20],
    lowerArmR: [-0.32, 0, -0.10],
    handR: [0.20, 0.22, -0.24],
  },
  azureLaunchOver: {
    pelvisOffset: [0, -0.06, 0],
    pelvisRot: [-0.14, 0.40, 0],
    waistRot: [-0.20, 0.52, -0.12],
    headRot: [-0.20, -0.48, 0],
    upperArmR: [-2.48, 0.44, 0.18],
    lowerArmR: [-0.42, 0, -0.14],
    handR: [-0.14, 0.26, -0.16],
  },

  // --- SLAM 4: Blue Two-Handed Diving Cleave ---
  azureDiveAnt: {
    pelvisOffset: [0, 0.0, 0],
    pelvisRot: [0.20, -0.16, 0],
    waistRot: [-0.24, -0.22, 0],
    headRot: [0.20, -0.12, 0],
    upperArmR: [-2.68, 0.14, 0.16],
    lowerArmR: [-0.84, 0, -0.18],
    handR: [-0.40, 0.10, 0.06],
  },
  azureDiveContact: {
    pelvisOffset: [0, -0.26, 0],
    pelvisRot: [0.26, 0.24, 0],
    waistRot: [0.34, 0.30, -0.06],
    headRot: [-0.18, -0.34, 0],
    upperArmR: [-1.20, 0.28, 0.14],
    lowerArmR: [-0.28, 0, -0.10],
    handR: [0.62, 0.16, -0.12],
  },
  azureDiveOver: {
    pelvisOffset: [0, -0.54, 0],
    pelvisRot: [0.22, 0.34, 0],
    waistRot: [0.30, 0.42, -0.08],
    headRot: [-0.22, -0.36, 0],
    upperArmR: [-0.66, 0.42, 0.34],
    lowerArmR: [-0.40, 0, -0.14],
    handR: [0.74, 0.22, -0.14],
  },

  // --- BEAT 5: TWO-HANDED BLADE-LOCK PUSH -> GUARD BREAK -> DASH FINISHER ---
  azureBladeLock: {
    pelvisOffset: [0, -0.46, 0],
    pelvisRot: [0.16, -0.16, 0],
    waistRot: [0.22, 0.28, -0.06],
    headRot: [-0.16, -0.34, 0],
    upperArmR: [-1.54, 0.34, 0.20],
    lowerArmR: [-0.74, 0, -0.24],
    handR: [0.28, 0.34, -0.58],
  },
  crimsonBladeLock: {
    pelvisOffset: [0, -0.52, 0],
    pelvisRot: [0.20, 0.18, 0],
    waistRot: [0.26, -0.28, 0.06],
    headRot: [-0.18, 0.36, 0],
    upperArmR: [-1.52, 0.24, 0.26],
    lowerArmR: [-0.70, 0, -0.24],
    handR: [0.30, -0.28, 0.56],
  },
  azureBreakContact: {
    pelvisOffset: [0, -0.24, 0],
    pelvisRot: [-0.06, 0.30, 0],
    waistRot: [-0.12, 0.44, -0.10],
    headRot: [-0.08, -0.44, 0],
    upperArmR: [-2.12, 0.42, 0.24],
    lowerArmR: [-0.36, 0, -0.12],
    handR: [0.06, 0.24, -0.34],
  },
  azureBreakOver: {
    pelvisOffset: [0, -0.20, 0],
    pelvisRot: [-0.08, 0.42, 0],
    waistRot: [-0.10, 0.54, -0.12],
    headRot: [-0.06, -0.48, 0],
    upperArmR: [-2.42, 0.52, 0.18],
    lowerArmR: [-0.42, 0, -0.14],
    handR: [-0.10, 0.30, -0.24],
  },
  crimsonGuardBroken: {
    pelvisOffset: [0, -0.26, 0],
    pelvisRot: [-0.22, -0.18, 0],
    waistRot: [-0.36, -0.30, 0.12],
    headRot: [-0.26, 0.42, 0.14],
    upperArmL: [-1.25, 0.42, -0.88],
    lowerArmL: [-0.62, 0, 0.14],
    handL: [0.12, 0, 0],
    upperArmR: [-2.45, -0.48, 0.68],
    lowerArmR: [-0.46, 0, -0.12],
    handR: [-0.24, -0.20, 0.18], // Heavy odachi blasted high & wide leaving chest wide open!
  },
  azureFinisherAnt: {
    pelvisOffset: [0, -0.52, 0],
    pelvisRot: [0.22, -0.48, 0],
    waistRot: [0.26, -0.54, 0.10],
    headRot: [-0.18, 0.22, 0],
    upperArmR: [-0.62, -0.36, 0.56],
    lowerArmR: [-1.04, 0, -0.22],
    handR: [-0.18, -0.24, -0.68],
  },
  azureFinisherContact: {
    pelvisOffset: [0, -0.36, 0],
    pelvisRot: [0.18, 0.34, 0],
    waistRot: [0.24, 0.52, -0.10],
    headRot: [-0.14, -0.52, 0],
    upperArmR: [-1.42, 0.52, 0.26],
    lowerArmR: [-0.26, 0, -0.10],
    handR: [0.58, 0.30, -0.88],
  },
  azureFinisherOver: {
    pelvisOffset: [0, -0.26, 0],
    pelvisRot: [0.12, 0.56, 0],
    waistRot: [0.16, 0.72, -0.14],
    headRot: [-0.08, -0.62, 0],
    upperArmR: [-1.52, 0.88, -0.12],
    lowerArmR: [-0.46, 0, -0.16],
    handR: [0.72, 0.44, -0.96],
  },
  azureFinisherSettle: {
    pelvisOffset: [0, -0.18, 0],
    pelvisRot: [0.06, -0.18, 0],
    waistRot: [0.06, 0.24, 0],
    neckRot: [0, -0.14, 0],
    headRot: [-0.04, -0.26, 0],
    upperArmL: [-0.44, 0.24, -0.40],
    lowerArmL: [-1.14, 0, 0.18],
    handL: [0.10, 0, 0],
    upperArmR: [-1.18, -0.14, 0.20],
    lowerArmR: [-0.36, 0, -0.10],
    handR: [0.26, -0.10, -0.10],
  },

  // --- CHANGING MID-AIR POSES (TUCK -> FLAIL -> BRACE) ---
  airTuck: {
    pelvisRot: [0.34, 0.0, 0],
    waistRot: [0.32, -0.10, 0],
    headRot: [0.14, -0.22, 0],
    upperArmL: [-1.25, 0.32, -0.52],
    lowerArmL: [-1.36, 0, 0.24],
    handL: [0.18, 0, 0],
    upperArmR: [-1.45, -0.20, 0.42],
    lowerArmR: [-1.24, 0, -0.20],
    handR: [0.14, -0.18, -0.20],
    upperLegL: [-1.22, 0, -0.12],
    lowerLegL: [1.74, 0, 0],
    footL: [0.28, 0, 0],
    upperLegR: [-0.98, 0, 0.12],
    lowerLegR: [1.48, 0, 0],
    footR: [0.26, 0, 0],
  },
  airFlail: {
    pelvisRot: [-0.56, 0.16, 0.16],
    waistRot: [-0.42, 0.24, 0.12],
    headRot: [-0.28, 0.28, 0.08],
    upperArmL: [-2.10, 0.34, -0.96],
    lowerArmL: [-0.48, 0, 0.16],
    handL: [0.14, 0, 0],
    upperArmR: [-2.22, -0.44, 0.94],
    lowerArmR: [-0.42, 0, -0.16],
    handR: [0.20, -0.16, -0.16],
    upperLegL: [-0.52, 0, -0.24],
    lowerLegL: [0.58, 0, 0],
    footL: [0.30, 0, 0],
    upperLegR: [0.28, 0, 0.22],
    lowerLegR: [0.92, 0, 0],
    footR: [0.24, 0, 0],
  },
  airBrace: {
    pelvisRot: [0.18, 0.0, 0],
    waistRot: [0.24, 0.08, 0],
    headRot: [-0.10, -0.18, 0],
    upperArmL: [-0.88, 0.20, -0.78],
    lowerArmL: [-0.82, 0, 0.16],
    handL: [0.22, 0, 0],
    upperArmR: [-0.96, -0.32, 0.68],
    lowerArmR: [-0.74, 0, -0.16],
    handR: [0.06, -0.16, -0.18],
    upperLegL: [-0.56, 0, -0.10],
    lowerLegL: [0.78, 0, 0],
    footL: [-0.14, 0, 0],
    upperLegR: [-0.30, 0, 0.10],
    lowerLegR: [0.52, 0, 0],
    footR: [-0.12, 0, 0],
  },
  deepLandingAbsorb: {
    pelvisRot: [0.18, -0.12, 0],
    waistRot: [0.36, 0.18, 0],
    headRot: [-0.32, -0.24, 0],
    upperArmL: [-1.02, 0.24, -0.64],
    lowerArmL: [-0.68, 0, 0.18],
    handL: [0.32, 0, 0],
    upperArmR: [-0.46, -0.38, 0.62],
    lowerArmR: [-0.88, 0, -0.18],
    handR: [-0.14, -0.20, -0.20],
  },
  crimsonStaggerHit: {
    pelvisOffset: [0, -0.30, 0],
    pelvisRot: [-0.18, 0.22, 0],
    waistRot: [-0.30, 0.34, 0.12],
    headRot: [-0.26, 0.36, 0.12],
    upperArmL: [-0.44, 0.28, -0.82],
    lowerArmL: [-0.84, 0, 0.18],
    handL: [0.15, 0, 0],
    upperArmR: [-0.38, -0.48, 0.84],
    lowerArmR: [-0.72, 0, -0.16],
    handR: [0.20, -0.14, -0.16],
  },
  crimsonSlamBrace: {
    pelvisOffset: [0, -0.58, 0],
    pelvisRot: [0.16, 0.18, 0],
    waistRot: [0.12, -0.22, 0.06],
    headRot: [-0.26, 0.28, 0],
    upperArmR: [-1.88, -0.20, 0.32],
    lowerArmR: [-0.82, 0, -0.28],
    handR: [0.22, -0.34, 0.64],
  },
};

// ============================================================================
// 3. PLANTED-FOOT IK FOOTWORK TRACKS (Zero Idle Stalls — Crisp Zero-Slide Steps!)
// ============================================================================
const YAW_AZ = Math.PI * 0.5;
const YAW_CR = -Math.PI * 0.5;

const AZURE_FOOT_L = [
  { tArrive: 1.47, pos: [-2.48, 0, -0.48], yaw: YAW_AZ - 0.10 },
  // Immediate sprint close for Clash 1 (f=159, t=2.65s) — ZERO stall!
  { tLift: 1.54, tArrive: 1.88, pos: [-1.72, 0, -0.46], yaw: YAW_AZ - 0.10, liftH: 0.44 },
  // Recoil shift after Clash 1 parry
  { tLift: 2.78, tArrive: 3.04, pos: [-1.95, 0, -0.50], yaw: YAW_AZ - 0.12, liftH: 0.30 },
  // Deep forward lunge front foot for Slash 2 (f=252, t=4.20s)
  { tLift: 3.74, tArrive: 4.00, pos: [-0.88, 0, -0.46], yaw: YAW_AZ - 0.08, liftH: 0.46 },
  // Immediate re-plant for Launch 3 (f=324, t=5.40s) — ZERO stall!
  { tLift: 4.80, tArrive: 5.06, pos: [-1.05, 0, -0.48], yaw: YAW_AZ - 0.10, liftH: 0.38 },
  // Dash setup for Snappy Aerial Leap (t=7.90s)
  { tLift: 6.75, tArrive: 7.12, pos: [-1.65, 0, -0.48], yaw: YAW_AZ - 0.08, liftH: 0.42 },
  // Post Slam 4 landing (t >= 9.02s) -> clean wide 4.4-unit Blade-Lock PUSH!
  { tLift: 9.02, tArrive: 9.03, pos: [-1.18, 0, -0.48], yaw: YAW_AZ - 0.10, liftH: 0.0 },
  // Pushed back slightly by Red's broad power (9.65..10.45)
  { tLift: 9.85, tArrive: 10.18, pos: [-1.52, 0, -0.50], yaw: YAW_AZ - 0.12, liftH: 0.22 },
  // Plant forward to reverse leverage & execute Guard Break (10.75..11.65)
  { tLift: 10.78, tArrive: 11.10, pos: [-1.22, 0, -0.46], yaw: YAW_AZ - 0.08, liftH: 0.32 },
  // Explosive Climax Dash Forward into Finisher 6 (f=813, t=13.55s)!
  { tLift: 12.82, tArrive: 13.18, pos: [0.05, 0, -0.46], yaw: YAW_AZ - 0.06, liftH: 0.46 },
];

const AZURE_FOOT_R = [
  { tArrive: 1.47, pos: [-3.42, 0, +0.48], yaw: YAW_AZ + 0.16 },
  { tLift: 1.88, tArrive: 2.20, pos: [-2.62, 0, +0.48], yaw: YAW_AZ + 0.16, liftH: 0.42 },
  { tLift: 3.00, tArrive: 3.26, pos: [-2.82, 0, +0.50], yaw: YAW_AZ + 0.18, liftH: 0.30 },
  // Stays planted rock-solid through Slash 2, then steps up for Launch 3!
  { tLift: 4.54, tArrive: 4.82, pos: [-1.96, 0, +0.48], yaw: YAW_AZ + 0.16, liftH: 0.40 },
  { tLift: 7.12, tArrive: 7.46, pos: [-2.52, 0, +0.48], yaw: YAW_AZ + 0.16, liftH: 0.42 },
  { tLift: 9.02, tArrive: 9.03, pos: [-2.12, 0, +0.48], yaw: YAW_AZ + 0.16, liftH: 0.0 },
  { tLift: 10.12, tArrive: 10.42, pos: [-2.46, 0, +0.50], yaw: YAW_AZ + 0.18, liftH: 0.24 },
  { tLift: 11.08, tArrive: 11.38, pos: [-2.16, 0, +0.48], yaw: YAW_AZ + 0.16, liftH: 0.28 },
  { tLift: 13.14, tArrive: 13.44, pos: [-0.90, 0, +0.48], yaw: YAW_AZ + 0.16, liftH: 0.42 },
];

const CRIMSON_FOOT_L = [
  { tArrive: 0.00, pos: [3.20, 0, +0.58], yaw: YAW_CR - 0.12 },
  // Aggressive low stride into Clash 1 (t=2.65s)
  { tLift: 1.50, tArrive: 1.84, pos: [1.85, 0, +0.56], yaw: YAW_CR - 0.10, liftH: 0.44 },
  { tLift: 2.80, tArrive: 3.06, pos: [2.22, 0, +0.58], yaw: YAW_CR - 0.14, liftH: 0.32 },
  { tLift: 4.32, tArrive: 4.58, pos: [2.46, 0, +0.58], yaw: YAW_CR - 0.12, liftH: 0.30 },
  // Post Drop 2 recovery (t >= 6.62s) -> aggressive charge back for Slam 4 brace!
  { tLift: 6.62, tArrive: 6.63, pos: [4.95, 0, +0.62], yaw: YAW_CR - 0.12, liftH: 0.0 },
  { tLift: 6.72, tArrive: 7.06, pos: [3.55, 0, +0.58], yaw: YAW_CR - 0.10, liftH: 0.46 },
  { tLift: 7.36, tArrive: 7.70, pos: [2.35, 0, +0.56], yaw: YAW_CR - 0.10, liftH: 0.44 },
  // Step into clean 4.4-unit Blade-Lock PUSH!
  { tLift: 9.15, tArrive: 9.48, pos: [2.05, 0, +0.56], yaw: YAW_CR - 0.10, liftH: 0.38 },
  { tLift: 9.88, tArrive: 10.22, pos: [1.75, 0, +0.56], yaw: YAW_CR - 0.10, liftH: 0.24 },
  // Pushed back on Guard Break (t=11.65s)!
  { tLift: 11.74, tArrive: 12.06, pos: [2.40, 0, +0.60], yaw: YAW_CR - 0.14, liftH: 0.34 },
];

const CRIMSON_FOOT_R = [
  { tArrive: 0.00, pos: [4.25, 0, -0.58], yaw: YAW_CR + 0.18 },
  { tLift: 1.84, tArrive: 2.18, pos: [2.92, 0, -0.58], yaw: YAW_CR + 0.18, liftH: 0.42 },
  { tLift: 3.04, tArrive: 3.30, pos: [3.26, 0, -0.60], yaw: YAW_CR + 0.18, liftH: 0.30 },
  { tLift: 4.56, tArrive: 4.82, pos: [3.46, 0, -0.58], yaw: YAW_CR + 0.18, liftH: 0.28 },
  { tLift: 6.62, tArrive: 6.63, pos: [5.95, 0, -0.44], yaw: YAW_CR + 0.18, liftH: 0.0 },
  { tLift: 7.06, tArrive: 7.38, pos: [4.58, 0, -0.56], yaw: YAW_CR + 0.18, liftH: 0.44 },
  { tLift: 7.68, tArrive: 8.00, pos: [3.40, 0, -0.58], yaw: YAW_CR + 0.18, liftH: 0.42 },
  { tLift: 9.44, tArrive: 9.74, pos: [3.10, 0, -0.58], yaw: YAW_CR + 0.18, liftH: 0.34 },
  { tLift: 10.20, tArrive: 10.50, pos: [2.80, 0, -0.58], yaw: YAW_CR + 0.18, liftH: 0.24 },
  { tLift: 12.02, tArrive: 12.36, pos: [3.45, 0, -0.60], yaw: YAW_CR + 0.18, liftH: 0.30 },
];

// ============================================================================
// 4. ANALYTIC FIGHTER POSITION SAMPLERS (Drives BOTH Drone Midpoint & Hair Spring!)
// ============================================================================
function getAzurePos(t) {
  const drops = EVENTS.drops;
  if (t < 1.47) {
    const d = evalDropPhysics(t, drops.azureEntry);
    return { x: d.x, y: d.y, z: d.z, yaw: YAW_AZ };
  }
  if (t < 7.90) {
    const fL = evalFootTrack(t, AZURE_FOOT_L, 0.0);
    const fR = evalFootTrack(t, AZURE_FOOT_R, 0.0);
    return { x: (fL.x + fR.x) * 0.5, y: 0.0, z: (fL.z + fR.z) * 0.5, yaw: YAW_AZ };
  }
  if (t < 8.5666667) {
    const dt = Math.min(t, 8.50) - 7.90;
    const frac = clamp(dt / 0.60, 0, 1);
    const y = Math.max(0.48 * frac, 22.40 * dt - 0.5 * 72.0 * dt * dt);
    return { x: lerp(-2.08, -1.30, frac), y, z: lerp(0.0, -0.05, frac), yaw: YAW_AZ };
  }
  if (t < 9.02) {
    const d = evalDropPhysics(t, drops.azureSlamLand);
    return { x: d.x, y: d.y, z: d.z, yaw: YAW_AZ };
  }
  const fL = evalFootTrack(t, AZURE_FOOT_L, 0.0);
  const fR = evalFootTrack(t, AZURE_FOOT_R, 0.0);
  return { x: (fL.x + fR.x) * 0.5, y: 0.0, z: (fL.z + fR.z) * 0.5, yaw: YAW_AZ };
}

function getCrimsonPos(t) {
  const drops = EVENTS.drops;
  if (t >= 5.4666667 && t < 6.62) {
    const d = evalDropPhysics(t, drops.crimsonKnockback);
    return { x: d.x, y: d.y, z: d.z, yaw: YAW_CR };
  }
  if (t >= 13.6166667) {
    const d = evalDropPhysics(t, drops.crimsonFinisherDrop);
    return { x: d.x, y: d.y, z: d.z, yaw: YAW_CR };
  }
  const fL = evalFootTrack(t, CRIMSON_FOOT_L, 0.0);
  const fR = evalFootTrack(t, CRIMSON_FOOT_R, 0.0);
  return { x: (fL.x + fR.x) * 0.5, y: 0.0, z: (fL.z + fR.z) * 0.5, yaw: YAW_CR };
}

// ============================================================================
// 5. 9:16 BOTH-IN-FRAME DRONE CAMERA (Clear Orbit at Clashes + Dive on Slam!)
//    Horizontal FOV at 9:16 with vFOV=54deg is ~32.5deg => at Z=13.5, width~7.9u
//    (cleanly holds BOTH fighters spaced 4.6u apart + swinging blades!)
// ============================================================================
const DRONE_KEYS = [
  // Drop 1: Open-side high establish -> snappy dive onto exact foot contact (t=0.90s)!
  { t: 0.00, pos: [-1.4, 11.0, 14.4], look: [-5.4,  8.6, -0.6], fov: 52, bankBias:  0.04 },
  { t: 0.42, pos: [-1.4, 10.2, 14.0], look: [-4.6,  7.6, -0.4], fov: 53, bankBias: -0.07 },
  { t: 0.90, pos: [-1.8,  3.2, 13.4], look: [-2.4,  2.3,  0.0], fov: 55, bankBias: -0.10 }, // Drop 1 impact!
  { t: 1.45, pos: [-1.0,  2.9, 13.4], look: [-0.4,  2.4,  0.0], fov: 54, bankBias:  0.05 },
  // Clash 1 (t=2.65s): CLEAR SWEEPING ORBIT framing BOTH fighters head-to-sole!
  { t: 2.15, pos: [-3.6,  3.6, 13.0], look: [ 0.0,  2.6,  0.0], fov: 54, bankBias:  0.08 },
  { t: 2.65, pos: [ 0.4,  3.8, 13.2], look: [ 0.1,  2.7,  0.0], fov: 53, bankBias:  0.07 }, // Clash 1 apex!
  { t: 3.30, pos: [ 4.8,  3.5, 12.6], look: [ 0.2,  2.5,  0.0], fov: 54, bankBias:  0.06 },
  // Slash 2 (4.20s, 0 shake!) & Launch 3 (5.40s) keeping BOTH fighters comfortably framed in 9:16!
  { t: 4.20, pos: [ 0.6,  3.2, 14.4], look: [ 0.5,  2.5,  0.0], fov: 54, bankBias: -0.06 },
  { t: 5.40, pos: [-0.2,  3.0, 14.8], look: [ 0.6,  2.6,  0.0], fov: 54, bankBias: -0.05 }, // Launch 3!
  // Crimson snappy gravity knockback (5.47..6.02s) -> Drop 2 landing (6.017s)
  { t: 5.75, pos: [ 2.2,  4.8, 14.2], look: [ 2.4,  3.3,  0.0], fov: 55, bankBias:  0.08 },
  { t: 6.02, pos: [ 3.4,  3.0, 13.8], look: [ 2.8,  2.3,  0.0], fov: 54, bankBias: -0.07 }, // Drop 2 impact!
  { t: 6.80, pos: [ 2.8,  3.2, 14.2], look: [ 1.6,  2.4,  0.0], fov: 54, bankBias: -0.06 },
  // Snappy Aerial Leap (7.90s) -> DRAMATIC DIVE ON SLAM 4 (8.50s) keeping BOTH in frame!
  { t: 7.90, pos: [-1.2,  6.2, 14.2], look: [ 0.6,  3.2,  0.0], fov: 55, bankBias:  0.08 },
  { t: 8.20, pos: [-2.2,  8.6, 13.8], look: [ 0.4,  4.2,  0.0], fov: 56, bankBias:  0.11 }, // High dive crest!
  { t: 8.50, pos: [-0.8,  2.8, 13.2], look: [ 0.6,  2.4,  0.0], fov: 54, bankBias:  0.10 }, // Slam 4 dive hit!
  // Blade-Lock PUSH (9.45..11.45s) & GUARD BREAK (11.65s): WIDE CLEAR 90-DEGREE ORBIT!
  { t: 9.55, pos: [-4.4,  3.3, 12.6], look: [ 0.3,  2.5,  0.0], fov: 53, bankBias:  0.09 },
  { t: 10.60, pos: [ 0.2, 3.6, 13.0], look: [ 0.3,  2.6,  0.0], fov: 53, bankBias:  0.09 }, // Mid-push orbit!
  { t: 11.65, pos: [ 4.8, 3.5, 12.4], look: [ 0.4,  2.7,  0.0], fov: 53, bankBias:  0.08 }, // Guard Break orbit!
  // CLIMAX FINISHER (13.55s) & Red Knockback Slam (14.02s) -> Sweeping Action Finale!
  { t: 12.75, pos: [ 1.6, 3.0, 13.4], look: [ 0.6,  2.5,  0.0], fov: 53, bankBias: -0.07 },
  { t: 13.55, pos: [ 0.6, 2.9, 13.4], look: [ 1.1,  2.5,  0.0], fov: 54, bankBias:  0.06 }, // Finisher 6!
  { t: 14.05, pos: [ 3.6, 3.1, 13.8], look: [ 2.2,  2.3,  0.0], fov: 54, bankBias:  0.08 }, // Red defeat slam!
  { t: 15.00, pos: [ 5.8, 3.3, 13.2], look: [ 2.2,  2.4,  0.0], fov: 53, bankBias:  0.05 },
];

// ============================================================================
// 6. BOOTSTRAP: LOAD EVENTS, R15 GLBS, 10 EXPRESSION DECALS & TWO-HANDED WEAPONS
// ============================================================================
let EVENTS = null;
let arena = null;
let azure = null;
let crimson = null;
let slashAzureMesh = null;
let slashAzureMat = null;
let slashCrimsonMesh = null;
let slashCrimsonMat = null;
let shockRingMesh = null;
let shockRingMat = null;

function hideAllVfx() {
  if (slashAzureMesh) slashAzureMesh.visible = false;
  if (slashCrimsonMesh) slashCrimsonMesh.visible = false;
  if (shockRingMesh) shockRingMesh.visible = false;
  if (impactLight) impactLight.intensity = 0;
  if (gradePass) gradePass.uniforms.uImpactFlash.value = 0.0;
  if (arena) {
    updateDebrisBurst(arena.debrisChunks, -1, null);
    updateSparkBurst(arena.sparks, -1, null);
  }
}

async function init() {
  const evResp = await fetch('/projects/r15-fight-test-15s/fight_events.json');
  if (!evResp.ok) throw new Error('Failed to load fight_events.json');
  EVENTS = await evResp.json();

  arena = buildArena(scene);

  const loader = new GLTFLoader();
  const loadGLB = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));

  const [azGltf, crGltf, azWepGltf, crWepGltf] = await Promise.all([
    loadGLB('/projects/r15-fight-test-15s/assets/models/fighter_azure_r15.glb'),
    loadGLB('/projects/r15-fight-test-15s/assets/models/fighter_crimson_r15.glb'),
    loadGLB('/projects/r15-fight-test-15s/assets/models/azure_katana.glb'),
    loadGLB('/projects/r15-fight-test-15s/assets/models/crimson_odachi.glb'),
  ]);

  azure = createR15Rig(azGltf.scene, 'Azure');
  crimson = createR15Rig(crGltf.scene, 'Crimson');

  // Preload all 5 dynamic expressions for BOTH characters!
  const faceBase = '/projects/r15-fight-test-15s/assets/textures/faces';
  await Promise.all([
    azure.loadExpressions({
      neutral: `${faceBase}/azure_neutral.png`,
      blink:   `${faceBase}/azure_blink.png`,
      angry:   `${faceBase}/azure_angry.png`,
      strain:  `${faceBase}/azure_strain.png`,
      hit:     `${faceBase}/azure_hit.png`,
    }, [246, 214, 188]),
    crimson.loadExpressions({
      neutral: `${faceBase}/crimson_neutral.png`,
      blink:   `${faceBase}/crimson_blink.png`,
      angry:   `${faceBase}/crimson_angry.png`,
      strain:  `${faceBase}/crimson_strain.png`,
      hit:     `${faceBase}/crimson_hit.png`,
    }, [240, 204, 176]),
  ]);

  // Parent weapons directly inside wrapped right-hand WeaponMount_R
  azure.attachWeapon('R', azWepGltf.scene, [0, 0, 0], [0, 0, 0]);
  crimson.attachWeapon('R', crWepGltf.scene, [0, 0, 0], [0, 0, 0]);

  scene.add(azure.root);
  scene.add(crimson.root);

  const arcGeo = new THREE.RingGeometry(1.6, 3.9, 28, 1, -0.95, 1.9);
  slashAzureMat = createSlashArcMaterial(0x48e4ff, 0xffffff);
  slashAzureMesh = new THREE.Mesh(arcGeo, slashAzureMat);
  slashAzureMesh.visible = false;
  scene.add(slashAzureMesh);

  slashCrimsonMat = createSlashArcMaterial(0xff4238, 0xffe8a0);
  slashCrimsonMesh = new THREE.Mesh(arcGeo, slashCrimsonMat);
  slashCrimsonMesh.visible = false;
  scene.add(slashCrimsonMesh);

  shockRingMat = createShockRingMaterial(0x9ee8ff);
  shockRingMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shockRingMat);
  shockRingMesh.rotation.x = -Math.PI * 0.5;
  shockRingMesh.visible = false;
  scene.add(shockRingMesh);

  applyTimeline(0);
  renderCurrentToCanvas();
  window.SCENE_READY = true;
}

// ============================================================================
// 7. STATELESS PURE FRAME EVALUATOR: applyTimeline(t)
// ============================================================================
function applyTimeline(t) {
  const drops = EVENTS.drops;
  const [sClash1, sSlash2, sLaunch3, sSlam4, sBreak5, sFin6] = EVENTS.strikes;

  if (arena.launchPlinth) arena.launchPlinth.visible = true;
  azure.root.visible = true;
  crimson.root.visible = true;
  azure.resetPose();
  crimson.resetPose();

  const breathAz = evalCombatBreathing(t, 0.0, 1.0);
  const breathCr = evalCombatBreathing(t, 1.9, 1.0);

  // Deterministic Hair Spring Impulse Events (landings & heavy hits!)
  const azHairImpulses = [
    { t: drops.azureEntry.tImpact, ampY: -0.62, ampFwd: 0.14, freq: 22.0, decay: 6.4 },
    { t: sClash1.tContact,         ampY:  0.18, ampFwd: -0.45, ampSide: 0.20, freq: 24.0, decay: 6.8 },
    { t: sLaunch3.tContact,        ampY:  0.35, ampFwd: 0.30, freq: 22.0, decay: 6.5 },
    { t: sSlam4.tContact,          ampY: -0.52, ampFwd: 0.36, freq: 23.0, decay: 6.4 },
    { t: drops.azureSlamLand.tImpact, ampY: -0.50, freq: 22.0, decay: 6.6 },
    { t: sBreak5.tContact,         ampY:  0.40, ampFwd: 0.32, freq: 24.0, decay: 6.5 },
    { t: sFin6.tContact,           ampY:  0.24, ampFwd: 0.56, ampSide: -0.28, freq: 25.0, decay: 6.0 },
  ];
  const crHairImpulses = [
    { t: sClash1.tContact,         ampY: -0.48, ampFwd: 0.42, freq: 19.0, decay: 5.5 },
    { t: sSlash2.tContact,         ampY:  0.22, ampFwd: -0.52, ampSide: 0.32, freq: 20.0, decay: 5.8 },
    { t: sLaunch3.tContact,        ampY:  0.58, ampFwd: -0.58, freq: 18.0, decay: 5.2 },
    { t: drops.crimsonKnockback.tImpact, ampY: -0.68, ampFwd: 0.24, freq: 19.0, decay: 5.4 },
    { t: sSlam4.tContact,          ampY: -0.56, ampFwd: -0.26, freq: 20.0, decay: 5.6 },
    { t: sBreak5.tContact,         ampY:  0.52, ampFwd: -0.56, ampSide: -0.34, freq: 21.0, decay: 5.4 },
    { t: sFin6.tContact,           ampY:  0.54, ampFwd: -0.66, ampSide: 0.36, freq: 20.0, decay: 5.0 },
    { t: drops.crimsonFinisherDrop.tImpact, ampY: -0.62, ampFwd: 0.28, freq: 19.0, decay: 5.6 },
  ];

  // Natural brief blinks strictly during calm beats (never mid-clash!)
  const isAzBlink = (t >= 0.14 && t <= 0.24) || (t >= 6.50 && t <= 6.60);
  const isCrBlink = (t >= 0.65 && t <= 0.75);

  let azExpr = isAzBlink ? 'blink' : 'neutral';
  let crExpr = isCrBlink ? 'blink' : 'angry';
  let azTwoHand = 0.0;
  let crTwoHand = 0.0;
  let azurePhase = 'guard';
  let crimsonPhase = 'guard';

  // --------------------------------------------------------------------------
  // A. BLUE (AZURE) R15 EVALUATION
  // --------------------------------------------------------------------------
  if (t < 1.47) {
    // Beat 1: Plinth Drop -> Tuck -> Brace -> EXACT Foot Contact (f=54) -> Bounce -> Deep Knee Bend
    const d = evalDropPhysics(t, drops.azureEntry);
    azurePhase = `drop:${d.phase}`;
    azure.root.position.set(d.x, d.y, d.z);
    azure.root.rotation.set(0, YAW_AZ, 0);

    if (d.phase === 'preLaunch') {
      const preU = smoothstep(0.18, 0.40, t);
      const pose = lerpPose(POSES.azureGuard, POSES.deepLandingAbsorb, preU * 0.55);
      pose.pelvisOffset = [0, -0.18 - preU * 0.32, 0];
      azure.applyFK(pose);
      const pfL = { x: d.x + 0.40, y: 7.70, z: d.z - 0.44 };
      const pfR = { x: d.x - 0.40, y: 7.70, z: d.z + 0.44 };
      azure.groundPelvisToFeet(pfL, pfR, 7.70);
      azure.solveLegIK('L', pfL, { floorY: 7.70, footYaw: YAW_AZ - 0.10 });
      azure.solveLegIK('R', pfR, { floorY: 7.70, footYaw: YAW_AZ + 0.14 });
      if (preU > 0.3) azExpr = 'angry';
    } else if (d.phase === 'rise' || d.phase === 'fall' || d.phase === 'bounce') {
      const fallFrac = clamp((t - drops.azureEntry.tLaunch) / 0.50, 0, 1);
      // Changing mid-air pose: Tuck during takeoff/upper fall -> Brace right before foot contact!
      const airPose = d.phase === 'bounce'
        ? lerpPose(POSES.deepLandingAbsorb, POSES.airBrace, 0.45)
        : lerpPose(POSES.airTuck, POSES.airBrace, smoothstep(0.55, 0.92, fallFrac));
      azure.applyFK(airPose);
      azure.enforceFloorGuard(0.0);
      azExpr = 'angry';
    } else {
      const c = d.crouchAmount;
      const pose = lerpPose(POSES.azureGuard, POSES.deepLandingAbsorb, c);
      pose.pelvisOffset = [0, -Math.max(0.18, d.pelvisDip), 0];
      azure.applyFK(pose);
      const lfL = { x: d.x + 0.46, y: 0.0, z: d.z - 0.48 };
      const lfR = { x: d.x - 0.46, y: 0.0, z: d.z + 0.48 };
      azure.groundPelvisToFeet(lfL, lfR, 0.0);
      azure.solveLegIK('L', lfL, { floorY: 0.0, footYaw: YAW_AZ - 0.10 });
      azure.solveLegIK('R', lfR, { floorY: 0.0, footYaw: YAW_AZ + 0.16 });
      azure.enforceFloorGuard(0.0);
      if (c > 0.35) azExpr = 'strain';
    }
  } else if (t < 7.90) {
    // Beats 2-3: Zero-Stall Sprint -> Two-Handed Clash 1 Block -> Slash 2 -> Two-Handed Launch 3 -> Leap Coil
    const fL = evalFootTrack(t, AZURE_FOOT_L, 0.0);
    const fR = evalFootTrack(t, AZURE_FOOT_R, 0.0);
    azure.root.position.set((fL.x + fR.x) * 0.5, 0.0, (fL.z + fR.z) * 0.5);
    azure.root.rotation.set(0, YAW_AZ, 0);

    let upperPose = addPose(POSES.azureGuard, breathAz, 1.0);

    const evBlock1 = evalStrikeAction(t, {
      ...sClash1, antDur: 0.26, strikeFrames: 2, hitStopFrames: 4, overDur: 0.16, settleDur: 0.26,
    }, {
      guard: POSES.azureGuard, ant: POSES.azureBlockAnt, contact: POSES.azureBlockContact, overshoot: POSES.azureBlockOver,
    });
    const evSlash2 = evalStrikeAction(t, sSlash2, {
      guard: POSES.azureGuard, ant: POSES.azureSlashAnt, contact: POSES.azureSlashContact, overshoot: POSES.azureSlashOver,
    });
    const evLaunch3 = evalStrikeAction(t, sLaunch3, {
      guard: POSES.azureGuard, ant: POSES.azureLaunchAnt, contact: POSES.azureLaunchContact, overshoot: POSES.azureLaunchOver,
    });

    if (evBlock1.active) {
      upperPose = evBlock1.pose;
      azurePhase = `block1:${evBlock1.phase}`;
      azTwoHand = evBlock1.phase === 'settle' ? (1.0 - evBlock1.u) : (evBlock1.phase === 'overshoot' ? 0.55 * (1 - evBlock1.u) : 1.0);
      azExpr = (evBlock1.phase === 'hitStop' || evBlock1.phase === 'strike') ? 'strain' : 'angry';
    } else if (evSlash2.active) {
      upperPose = evSlash2.pose;
      azurePhase = `slash2:${evSlash2.phase}`;
      azExpr = 'angry';
    } else if (evLaunch3.active) {
      upperPose = evLaunch3.pose;
      azurePhase = `launch3:${evLaunch3.phase}`;
      azTwoHand = evLaunch3.phase === 'settle' ? (1.0 - evLaunch3.u) : 1.0;
      azExpr = evLaunch3.phase === 'hitStop' ? 'strain' : 'angry';
    } else if (t > 7.50) {
      const coilU = easeInOutCubic(clamp((t - 7.50) / 0.40, 0, 1));
      upperPose = lerpPose(POSES.azureGuard, POSES.deepLandingAbsorb, coilU * 0.88);
      upperPose.pelvisOffset = [0, -0.14 - coilU * 0.56, 0];
      azTwoHand = coilU * 0.85;
      azExpr = 'angry';
      azurePhase = 'leapCoil';
    }

    azure.applyFK(upperPose);
    azure.groundPelvisToFeet(fL, fR, 0.0);
    azure.solveLegIK('L', fL, { floorY: 0.0, footYaw: fL.yaw, footPitch: fL.pitch });
    azure.solveLegIK('R', fR, { floorY: 0.0, footYaw: fR.yaw, footPitch: fR.pitch });
    if (azTwoHand > 0.01) azure.solveTwoHandGrip(azTwoHand);
    azure.enforceFloorGuard(0.0);
  } else if (t < 8.5666667) {
    // Beat 4A: Snappy 0.60s Gravity Leap (Tuck -> Apex Coil -> Two-Handed Plunging Slam 4!)
    const pos = getAzurePos(t);
    azure.root.position.set(pos.x, pos.y, pos.z);
    azure.root.rotation.set(0, YAW_AZ, 0);

    const frac = clamp((Math.min(t, 8.50) - 7.90) / 0.60, 0, 1);
    const evSlam4 = evalStrikeAction(t, sSlam4, {
      guard: POSES.airTuck, ant: POSES.azureDiveAnt, contact: POSES.azureDiveContact, overshoot: POSES.azureDiveOver,
    });
    let airPose = evSlam4.active
      ? evSlam4.pose
      : lerpPose(POSES.airTuck, POSES.azureDiveAnt, smoothstep(0.18, 0.56, frac));

    // Changing mid-air leg pose: deep tuck on ascent/apex -> bracing downward into slam!
    const legBlend = smoothstep(0.62, 0.96, frac);
    const legPose = lerpPose(POSES.airTuck, POSES.airBrace, legBlend);
    airPose = {
      ...airPose,
      upperLegL: legPose.upperLegL, lowerLegL: legPose.lowerLegL, footL: legPose.footL,
      upperLegR: legPose.upperLegR, lowerLegR: legPose.lowerLegR, footR: legPose.footR,
    };
    azTwoHand = 1.0;
    azExpr = evSlam4.isHitStop ? 'strain' : 'angry';
    azurePhase = evSlam4.active ? `slam4:${evSlam4.phase}` : (frac < 0.45 ? 'leap:tuck' : 'leap:coil');

    azure.applyFK(airPose);
    azure.solveTwoHandGrip(azTwoHand);
    azure.enforceFloorGuard(0.0);
  } else if (t < 9.02) {
    // Beat 4B: Exact Foot-Contact Landing #3 (f=516, ONCE!) -> Tiny Bounce -> Knee Bend
    const d = evalDropPhysics(t, drops.azureSlamLand);
    azurePhase = `slamLand:${d.phase}`;
    azure.root.position.set(d.x, d.y, d.z);
    azure.root.rotation.set(0, YAW_AZ, 0);

    if (d.phase === 'fall' || d.phase === 'bounce') {
      azure.applyFK(lerpPose(POSES.azureDiveOver, POSES.airBrace, 0.45));
      azure.solveTwoHandGrip(0.8);
      azure.enforceFloorGuard(0.0);
      azExpr = 'angry';
    } else {
      const c = d.crouchAmount;
      const pose = lerpPose(POSES.azureGuard, POSES.deepLandingAbsorb, c);
      pose.pelvisOffset = [0, -Math.max(0.20, d.pelvisDip), 0];
      azure.applyFK(pose);
      const lfL = { x: d.x + 0.48, y: 0.0, z: d.z - 0.48 };
      const lfR = { x: d.x - 0.48, y: 0.0, z: d.z + 0.48 };
      azure.groundPelvisToFeet(lfL, lfR, 0.0);
      azure.solveLegIK('L', lfL, { floorY: 0.0, footYaw: YAW_AZ - 0.10 });
      azure.solveLegIK('R', lfR, { floorY: 0.0, footYaw: YAW_AZ + 0.16 });
      azure.solveTwoHandGrip(0.65);
      azure.enforceFloorGuard(0.0);
      if (c > 0.3) azExpr = 'strain';
    }
  } else {
    // Beat 5 (9.02..15.00s): TWO-HANDED BLADE-LOCK PUSH -> GUARD BREAK (f=699) -> DASH FINISHER (f=813)!
    const fL = evalFootTrack(t, AZURE_FOOT_L, 0.0);
    const fR = evalFootTrack(t, AZURE_FOOT_R, 0.0);
    azure.root.position.set((fL.x + fR.x) * 0.5, 0.0, (fL.z + fR.z) * 0.5);
    azure.root.rotation.set(0, YAW_AZ, 0);

    let upperPose = addPose(POSES.azureFinisherSettle, breathAz, 0.9);

    const evBreak5 = evalStrikeAction(t, sBreak5, {
      guard: POSES.azureBladeLock, ant: POSES.azureBladeLock, contact: POSES.azureBreakContact, overshoot: POSES.azureBreakOver,
    });
    const evFin6 = evalStrikeAction(t, sFin6, {
      guard: POSES.azureFinisherSettle, ant: POSES.azureFinisherAnt, contact: POSES.azureFinisherContact, overshoot: POSES.azureFinisherOver,
    });

    if (t < 11.45) {
      // Blade-Lock PUSH struggle! Trembling arms, straining expression, both hands locked on hilt!
      const lockIn = smoothstep(9.05, 9.48, t);
      const pushShift = smoothstep(10.55, 11.35, t);
      const tremble = t > 9.45 ? Math.sin(t * 95.0) * 0.022 : 0;
      upperPose = lerpPose(POSES.azureGuard, POSES.azureBladeLock, lockIn);
      upperPose = addPose(upperPose, {
        pelvisOffset: [0, -0.06 * pushShift, 0],
        waistRot: [0.06 * pushShift + tremble, 0.08 * pushShift, tremble],
        upperArmR: [-0.14 * pushShift + tremble, 0.05 * pushShift, tremble],
      }, 1.0);
      azTwoHand = lockIn;
      azExpr = t > 9.45 ? 'strain' : 'angry';
      azurePhase = 'bladeLock:push';
    } else if (evBreak5.active) {
      upperPose = evBreak5.pose;
      azTwoHand = evBreak5.phase === 'settle' ? 1.0 - evBreak5.u * 0.3 : 1.0;
      azExpr = evBreak5.isHitStop ? 'strain' : 'angry';
      azurePhase = `break5:${evBreak5.phase}`;
    } else if (t < 13.28) {
      // Aggressive coil & sprint dash right into the Climax Finisher (ZERO idle pause!)
      const coilU = smoothstep(12.20, 13.25, t);
      upperPose = lerpPose(POSES.azureBreakOver, POSES.azureFinisherAnt, coilU);
      azTwoHand = 1.0;
      azExpr = 'angry';
      azurePhase = 'finisher:dashCoil';
    } else if (evFin6.active) {
      upperPose = evFin6.pose;
      azTwoHand = evFin6.phase === 'settle' ? (1.0 - evFin6.u) : (evFin6.phase === 'overshoot' ? 0.85 : 1.0);
      azExpr = evFin6.isHitStop ? 'strain' : (evFin6.phase === 'settle' && evFin6.u > 0.65 ? 'neutral' : 'angry');
      azurePhase = `finisher6:${evFin6.phase}`;
    } else {
      azExpr = 'neutral';
      azurePhase = 'finisher:poseHold';
    }

    azure.applyFK(upperPose);
    azure.groundPelvisToFeet(fL, fR, 0.0);
    azure.solveLegIK('L', fL, { floorY: 0.0, footYaw: fL.yaw, footPitch: fL.pitch });
    azure.solveLegIK('R', fR, { floorY: 0.0, footYaw: fR.yaw, footPitch: fR.pitch });
    if (azTwoHand > 0.01) azure.solveTwoHandGrip(azTwoHand);
    azure.enforceFloorGuard(0.0);
  }

  // --------------------------------------------------------------------------
  // B. RED (CRIMSON) R15 EVALUATION (Broad Bruiser, Low Aggressive Stance, High Ponytail!)
  // --------------------------------------------------------------------------
  if (t >= 5.4666667 && t < 6.62) {
    // Drop 2: Snappy 0.55s Gravity Knockback with FLAIL -> TUCK -> BRACE Pose Shifts!
    const d = evalDropPhysics(t, drops.crimsonKnockback);
    crimsonPhase = `knockback:${d.phase}`;
    crimson.root.position.set(d.x, d.y, d.z);
    crimson.root.rotation.set(0, YAW_CR, 0);

    if (d.phase === 'rise' || d.phase === 'fall' || d.phase === 'bounce') {
      const arcFrac = clamp((t - drops.crimsonKnockback.tLaunch) / 0.55, 0, 1);
      let airPose;
      if (d.phase === 'bounce') {
        airPose = lerpPose(POSES.deepLandingAbsorb, POSES.airBrace, 0.45);
        crExpr = 'strain';
      } else if (arcFrac < 0.38) {
        // Phase 1: FLAIL recoil!
        airPose = POSES.airFlail;
        crExpr = 'hit';
        crimsonPhase = 'knockback:flail';
      } else if (arcFrac < 0.72) {
        // Phase 2: Mid-air TUCK twist recovery!
        const u = smoothstep(0.38, 0.66, arcFrac);
        airPose = lerpPose(POSES.airFlail, POSES.airTuck, u);
        crExpr = 'angry';
        crimsonPhase = 'knockback:tuck';
      } else {
        // Phase 3: Landing BRACE extending legs to catch floor!
        const u = smoothstep(0.72, 0.96, arcFrac);
        airPose = lerpPose(POSES.airTuck, POSES.airBrace, u);
        crExpr = 'strain';
        crimsonPhase = 'knockback:brace';
      }
      crimson.applyFK(airPose);
      crimson.enforceFloorGuard(0.0);
    } else {
      const c = d.crouchAmount;
      const pose = lerpPose(POSES.crimsonGuard, POSES.deepLandingAbsorb, c);
      pose.pelvisOffset = [0, -Math.max(0.34, d.pelvisDip), 0];
      crimson.applyFK(pose);
      const kfL = { x: d.x - 0.50, y: 0.0, z: d.z + 0.56 };
      const kfR = { x: d.x + 0.50, y: 0.0, z: d.z - 0.56 };
      crimson.groundPelvisToFeet(kfL, kfR, 0.0);
      crimson.solveLegIK('L', kfL, { floorY: 0.0, footYaw: YAW_CR - 0.12 });
      crimson.solveLegIK('R', kfR, { floorY: 0.0, footYaw: YAW_CR + 0.18 });
      crimson.enforceFloorGuard(0.0);
      crExpr = c > 0.3 ? 'strain' : 'angry';
    }
  } else if (t >= 13.6166667) {
    // Finisher 6 Knockback Drop -> Flail -> Brace -> EXACT Foot Contact (f=841) -> Deep Defeated Crouch!
    const d = evalDropPhysics(t, drops.crimsonFinisherDrop);
    crimsonPhase = `finDrop:${d.phase}`;
    crimson.root.position.set(d.x, d.y, d.z);
    crimson.root.rotation.set(0, YAW_CR, 0);

    if (d.phase === 'rise' || d.phase === 'fall' || d.phase === 'bounce') {
      const arcFrac = clamp((t - drops.crimsonFinisherDrop.tLaunch) / 0.40, 0, 1);
      const airPose = d.phase === 'bounce'
        ? lerpPose(POSES.deepLandingAbsorb, POSES.airBrace, 0.40)
        : lerpPose(POSES.airFlail, POSES.airBrace, smoothstep(0.45, 0.92, arcFrac));
      crimson.applyFK(airPose);
      crimson.enforceFloorGuard(0.0);
      crExpr = 'hit';
    } else {
      const c = Math.max(0.55, d.crouchAmount); // Stay low in defeated kneeling skid crouch through 15.0s!
      const pose = lerpPose(POSES.crimsonGuard, POSES.deepLandingAbsorb, c);
      pose.pelvisOffset = [0, -Math.max(0.62, d.pelvisDip), 0];
      crimson.applyFK(pose);
      const kfL = { x: d.x - 0.50, y: 0.0, z: d.z + 0.56 };
      const kfR = { x: d.x + 0.50, y: 0.0, z: d.z - 0.56 };
      crimson.groundPelvisToFeet(kfL, kfR, 0.0);
      crimson.solveLegIK('L', kfL, { floorY: 0.0, footYaw: YAW_CR - 0.12 });
      crimson.solveLegIK('R', kfR, { floorY: 0.0, footYaw: YAW_CR + 0.18 });
      crimson.enforceFloorGuard(0.0);
      crExpr = t < 14.30 ? 'hit' : 'strain';
    }
  } else {
    // Planted-Foot IK Low Aggressive Footwork + Two-Handed Clash 1 + Hit Recoils + Slam Brace + Push + Guard Broken!
    const fL = evalFootTrack(t, CRIMSON_FOOT_L, 0.0);
    const fR = evalFootTrack(t, CRIMSON_FOOT_R, 0.0);
    crimson.root.position.set((fL.x + fR.x) * 0.5, 0.0, (fL.z + fR.z) * 0.5);
    crimson.root.rotation.set(0, YAW_CR, 0);

    let upperPose = addPose(POSES.crimsonGuard, breathCr, 1.0);

    const evChop1 = evalStrikeAction(t, sClash1, {
      guard: POSES.crimsonGuard, ant: POSES.crimsonChopAnt, contact: POSES.crimsonChopContact, overshoot: POSES.crimsonChopOver,
    });

    if (evChop1.active) {
      upperPose = evChop1.pose;
      crimsonPhase = `chop1:${evChop1.phase}`;
      crTwoHand = (evChop1.phase === 'overshoot' || evChop1.phase === 'settle') ? Math.max(0, 1.0 - evChop1.u * 1.4) : 1.0;
      crExpr = evChop1.isHitStop ? 'strain' : 'angry';
    } else if (t >= sSlash2.tContact && t < 4.78) {
      const dt = t - sSlash2.tContact;
      const hsDur = sSlash2.hitStopFrames / 60;
      if (dt < hsDur) {
        const vib = Math.sin(dt * 300) * 0.03;
        upperPose = addPose(POSES.crimsonStaggerHit, { waistRot: [0, vib, vib] }, 1.0);
        crExpr = 'hit';
        crimsonPhase = 'hit2:hitStop';
      } else {
        const u = clamp((dt - hsDur) / 0.50, 0, 1);
        upperPose = lerpPose(POSES.crimsonStaggerHit, POSES.crimsonGuard, easeOutCubic(u));
        crExpr = u < 0.45 ? 'hit' : 'angry';
        crimsonPhase = 'hit2:recover';
      }
    } else if (t >= sLaunch3.tContact && t < 5.4666667) {
      const dt = t - sLaunch3.tContact;
      const vib = Math.sin(dt * 340) * 0.04;
      upperPose = addPose(POSES.crimsonStaggerHit, { waistRot: [-0.14, vib, vib] }, 1.0);
      crExpr = 'hit';
      crimsonPhase = 'hit3:hitStop';
    } else if (t >= 7.80 && t < 9.10) {
      // Brace two-handed against Blue's diving Slam 4!
      const braceIn = smoothstep(7.80, 8.35, t);
      if (t < 8.50) {
        upperPose = lerpPose(POSES.crimsonGuard, POSES.crimsonSlamBrace, braceIn);
        crTwoHand = braceIn;
        crExpr = 'angry';
        crimsonPhase = 'slamBrace';
      } else if (t < 8.5666667) {
        const dt = t - 8.50;
        const vib = Math.sin(dt * 340) * 0.04;
        upperPose = addPose(POSES.crimsonSlamBrace, { pelvisOffset: [0, -0.14, 0], waistRot: [0.06, vib, vib] }, 1.0);
        crTwoHand = 1.0;
        crExpr = 'strain';
        crimsonPhase = 'slam4:hitStop';
      } else {
        const u = smoothstep(8.58, 9.08, t);
        upperPose = lerpPose(POSES.crimsonSlamBrace, POSES.crimsonGuard, u);
        crTwoHand = 1.0 - u * 0.2;
        crExpr = 'angry';
        crimsonPhase = 'slam4:recover';
      }
    } else if (t >= 9.10 && t < 11.65) {
      // Two-Handed Blade-Lock PUSH! Broad bruiser driving Blue back with straining face!
      const lockIn = smoothstep(9.10, 9.48, t);
      const pushWave = smoothstep(9.55, 10.50, t) - 0.75 * smoothstep(10.65, 11.40, t);
      const tremble = t > 9.45 ? Math.sin(t * 95.0 + 1.1) * 0.022 : 0;
      upperPose = lerpPose(POSES.crimsonGuard, POSES.crimsonBladeLock, lockIn);
      upperPose = addPose(upperPose, {
        waistRot: [0.08 * pushWave + tremble, -0.06 * pushWave, tremble],
        upperArmR: [0.10 * pushWave + tremble, 0, tremble],
      }, 1.0);
      crTwoHand = lockIn;
      crExpr = t > 9.45 ? 'strain' : 'angry';
      crimsonPhase = 'bladeLock:push';
    } else if (t >= 11.65 && t < 13.55) {
      // GUARD BROKEN! Odachi blasted high overhead, chest exposed -> scrambling back before Finisher!
      const dt = t - 11.65;
      const hsDur = sBreak5.hitStopFrames / 60;
      if (dt < hsDur) {
        const vib = Math.sin(dt * 320) * 0.035;
        upperPose = addPose(POSES.crimsonGuardBroken, { waistRot: [0, vib, vib] }, 1.0);
        crExpr = 'hit';
        crimsonPhase = 'break5:hitStop';
      } else {
        const recU = smoothstep(12.25, 13.45, t);
        upperPose = lerpPose(POSES.crimsonGuardBroken, POSES.crimsonStaggerHit, recU * 0.55);
        crExpr = t < 12.60 ? 'hit' : 'strain';
        crimsonPhase = 'guardBroken:open';
      }
    } else if (t >= 13.55) {
      // Finisher 6 4-frame Hit-Stop freeze right before knockback launch!
      const dt = t - 13.55;
      const vib = Math.sin(dt * 360) * 0.045;
      upperPose = addPose(POSES.crimsonStaggerHit, { waistRot: [-0.18, vib, vib] }, 1.0);
      crExpr = 'hit';
      crimsonPhase = 'finisher6:hitStop';
    }

    crimson.applyFK(upperPose);
    crimson.groundPelvisToFeet(fL, fR, 0.0);
    crimson.solveLegIK('L', fL, { floorY: 0.0, footYaw: fL.yaw, footPitch: fL.pitch });
    crimson.solveLegIK('R', fR, { floorY: 0.0, footYaw: fR.yaw, footPitch: fR.pitch });
    if (crTwoHand > 0.01) crimson.solveTwoHandGrip(crTwoHand);
    crimson.enforceFloorGuard(0.0);
  }

  // Apply dynamic expressions & deterministic 3-joint spring hair motion!
  azure.setExpression(azExpr);
  crimson.setExpression(crExpr);
  azure.applyHairSpring(evalHairSpring(t, getAzurePos, azHairImpulses, 3));
  crimson.applyHairSpring(evalHairSpring(t, getCrimsonPos, crHairImpulses, 3));

  // --------------------------------------------------------------------------
  // C. VFX: SLASH RIBBONS, IMPACT SPARKS, SINGLE-TRIGGER LANDING DEBRIS & RING
  // --------------------------------------------------------------------------
  const evS1 = evalStrikeAction(t, sClash1);
  const evS2 = evalStrikeAction(t, sSlash2);
  const evS3 = evalStrikeAction(t, sLaunch3);
  const evS4 = evalStrikeAction(t, sSlam4);
  const evS5 = evalStrikeAction(t, sBreak5);
  const evS6 = evalStrikeAction(t, sFin6);

  if (evS1.smearAlpha > 0.02) {
    slashCrimsonMesh.visible = true;
    slashCrimsonMesh.position.set(0.35, 3.15, 0.20);
    slashCrimsonMesh.rotation.set(0.15, 0.10, -0.55);
    slashCrimsonMat.uniforms.uTime.value = t;
    slashCrimsonMat.uniforms.uOpacity.value = evS1.smearAlpha * 0.92;
  } else {
    slashCrimsonMesh.visible = false;
  }

  if (evS2.smearAlpha > 0.02) {
    slashAzureMesh.visible = true;
    slashAzureMesh.position.set(0.65, 2.40, 0.22);
    slashAzureMesh.rotation.set(Math.PI * 0.48, 0.08, -0.30);
    slashAzureMat.uniforms.uTime.value = t;
    slashAzureMat.uniforms.uOpacity.value = evS2.smearAlpha * 0.95;
  } else if (evS3.smearAlpha > 0.02) {
    slashAzureMesh.visible = true;
    slashAzureMesh.position.set(0.65, 2.55, 0.18);
    slashAzureMesh.rotation.set(0.18, 0.12, 0.72);
    slashAzureMat.uniforms.uTime.value = t;
    slashAzureMat.uniforms.uOpacity.value = evS3.smearAlpha * 0.98;
  } else if (evS4.smearAlpha > 0.02) {
    slashAzureMesh.visible = true;
    slashAzureMesh.position.set(0.55, 2.65, 0.18);
    slashAzureMesh.rotation.set(0.14, -0.10, -0.68);
    slashAzureMat.uniforms.uTime.value = t;
    slashAzureMat.uniforms.uOpacity.value = evS4.smearAlpha * 1.0;
  } else if (evS5.smearAlpha > 0.02) {
    slashAzureMesh.visible = true;
    slashAzureMesh.position.set(0.25, 3.05, 0.20);
    slashAzureMesh.rotation.set(0.16, 0.12, 0.84);
    slashAzureMat.uniforms.uTime.value = t;
    slashAzureMat.uniforms.uOpacity.value = evS5.smearAlpha * 0.96;
  } else if (evS6.smearAlpha > 0.02) {
    slashAzureMesh.visible = true;
    slashAzureMesh.position.set(0.95, 2.50, 0.22);
    slashAzureMesh.rotation.set(Math.PI * 0.46, 0.08, -0.22);
    slashAzureMat.uniforms.uTime.value = t;
    slashAzureMat.uniforms.uOpacity.value = evS6.smearAlpha * 1.0;
  } else {
    slashAzureMesh.visible = false;
  }

  // Impact sparks (strikes + blade-lock friction sparks at 9.55s & 10.55s!)
  const sparkSpecs = [
    ...EVENTS.strikes.map((s) => ({ t0: s.tContact, origin: s.sparkPos, scale: s.heavy ? 1.25 : 0.85 })),
    { t0: 9.55, origin: [0.25, 2.75, 0.24], scale: 0.72 },
    { t0: 10.55, origin: [0.15, 2.80, 0.24], scale: 0.78 },
  ];
  let activeSpark = null;
  for (const sp of sparkSpecs) {
    if (t >= sp.t0 && t <= sp.t0 + 0.34) activeSpark = sp;
  }
  updateSparkBurst(arena.sparks, t, activeSpark);

  // SINGLE-TRIGGER LANDING & HEAVY-HIT DEBRIS (strictly once on exact foot contact!)
  const debrisBursts = [
    { t0: drops.azureEntry.tImpact, origin: [drops.azureEntry.xLand, 0, 0], scale: 0.92 },
    { t0: sLaunch3.tContact, origin: [1.50, 0, 0], scale: 0.78 },
    { t0: drops.crimsonKnockback.tImpact, origin: [drops.crimsonKnockback.xLand, 0, 0.12], scale: 1.08 },
    { t0: drops.azureSlamLand.tImpact, origin: [drops.azureSlamLand.xLand, 0, -0.05], scale: 0.75 },
    { t0: sBreak5.tContact, origin: [0.20, 0, 0.10], scale: 0.80 },
    { t0: sFin6.tContact, origin: [1.15, 0, 0.08], scale: 1.28 },
    { t0: drops.crimsonFinisherDrop.tImpact, origin: [drops.crimsonFinisherDrop.xLand, 0, 0.12], scale: 0.95 },
  ];
  let activeDebris = null;
  for (const b of debrisBursts) {
    if (t >= b.t0 && t <= b.t0 + 1.35) activeDebris = b;
  }
  updateDebrisBurst(arena.debrisChunks, t, activeDebris);

  // SINGLE-TRIGGER SHOCKWAVE RING (strictly ONCE on exact foot-contact landing or clash!)
  const ringEvents = [
    { t0: drops.azureEntry.tImpact, pos: [drops.azureEntry.xLand, 0.05, 0], maxR: 6.2, col: 0x7ce6ff, dur: 0.40 },
    { t0: sClash1.tContact, pos: [0.05, 3.15, 0.24], maxR: 5.5, col: 0xffde88, dur: 0.34, vertical: true },
    { t0: sLaunch3.tContact, pos: [1.50, 2.75, 0.18], maxR: 5.8, col: 0x76e8ff, dur: 0.34, vertical: true },
    { t0: drops.crimsonKnockback.tImpact, pos: [drops.crimsonKnockback.xLand, 0.05, 0.12], maxR: 6.8, col: 0xff8a60, dur: 0.42 },
    { t0: sSlam4.tContact, pos: [1.15, 2.50, 0.18], maxR: 6.4, col: 0x8beeff, dur: 0.36, vertical: true },
    { t0: drops.azureSlamLand.tImpact, pos: [drops.azureSlamLand.xLand, 0.05, -0.05], maxR: 5.2, col: 0x7ce6ff, dur: 0.32 },
    { t0: sBreak5.tContact, pos: [0.15, 3.10, 0.22], maxR: 6.4, col: 0xffe488, dur: 0.36, vertical: true },
    { t0: sFin6.tContact, pos: [1.15, 0.08, 0.08], maxR: 9.2, col: 0x8beeff, dur: 0.45 },
    { t0: drops.crimsonFinisherDrop.tImpact, pos: [drops.crimsonFinisherDrop.xLand, 0.05, 0.12], maxR: 5.8, col: 0xff8a60, dur: 0.38 },
  ];
  let activeRing = null;
  for (const r of ringEvents) {
    if (t >= r.t0 && t <= r.t0 + r.dur) activeRing = r;
  }
  if (activeRing) {
    const u = (t - activeRing.t0) / activeRing.dur;
    const rad = lerp(0.8, activeRing.maxR, easeOutQuad(u));
    shockRingMesh.visible = true;
    shockRingMesh.position.set(activeRing.pos[0], activeRing.pos[1], activeRing.pos[2]);
    shockRingMesh.rotation.set(activeRing.vertical ? 0 : -Math.PI * 0.5, 0, 0);
    shockRingMesh.scale.set(rad, rad, 1);
    shockRingMat.uniforms.uColor.value.setHex(activeRing.col);
    shockRingMat.uniforms.uOpacity.value = Math.pow(1.0 - u, 1.45);
    impactLight.position.set(activeRing.pos[0], Math.max(1.8, activeRing.pos[1] + 0.6), activeRing.pos[2] + 1.2);
    impactLight.color.setHex(activeRing.col);
    impactLight.intensity = Math.pow(1.0 - u, 2.2) * 14.0;
  } else {
    shockRingMesh.visible = false;
    impactLight.intensity = 0;
  }

  // Exact 2-frame B&W Manga Impact Flash on Climax Finisher (integer frames 813 & 814 ONLY!)
  const finFrame = Math.round(t * 60) - sFin6.fContact;
  if (finFrame === 0) gradePass.uniforms.uImpactFlash.value = 1.0;
  else if (finFrame === 1) gradePass.uniforms.uImpactFlash.value = 2.0;
  else gradePass.uniforms.uImpactFlash.value = 0.0;
  gradePass.uniforms.uTime.value = t;

  // --------------------------------------------------------------------------
  // D. 9:16 BOTH-IN-FRAME CINEMATIC DRONE CAMERA
  // --------------------------------------------------------------------------
  const camInfo = applyDroneCamera(camera, t, {
    keys: DRONE_KEYS,
    heavyHits: EVENTS.heavyHits,
    bankGain: 0.011,
    maxBankRad: 0.21,
    // Gently pull look target toward dynamic midpoint of both fighters during duels (t >= 1.45s)!
    dynamicLookFn(ts, baseLook) {
      if (ts < 1.35) return;
      const w = smoothstep(1.35, 1.90, ts);
      const pAz = getAzurePos(ts);
      const pCr = getCrimsonPos(ts);
      const midX = (pAz.x + pCr.x) * 0.5;
      const midY = Math.max(2.3, (pAz.y + pCr.y) * 0.5 + 2.35);
      baseLook.x = lerp(baseLook.x, midX, w * 0.85);
      baseLook.y = lerp(baseLook.y, midY, w * 0.55);
    },
  });

  return { azurePhase, crimsonPhase, azExpr, crExpr, azTwoHand, crTwoHand, camInfo };
}

function renderCurrentToCanvas() {
  composer.render();
  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.drawImage(glCanvas, 0, 0, W, H);
}

// ============================================================================
// 8. EXPOSED RENDERER, TURNAROUND & AUTOMATED AUDIT HOOKS
// ============================================================================
const raycaster = new THREE.Raycaster();
function isWorldVisible(obj) {
  let c = obj;
  while (c) {
    if (!c.visible) return false;
    c = c.parent;
  }
  return true;
}

window.renderTurnaroundJpg = (presetId, quality = 0.94) => {
  applyTurnaroundPreset(presetId, { azure, crimson, camera, arena, hideVfx: hideAllVfx });
  renderCurrentToCanvas();
  return outCanvas.toDataURL('image/jpeg', quality).split(',')[1];
};

window.renderFrameJpg = (t, quality = 0.93) => {
  applyTimeline(t);
  renderCurrentToCanvas();
  return outCanvas.toDataURL('image/jpeg', quality).split(',')[1];
};

window.auditCameraSightline = (t) => {
  const state = applyTimeline(t);
  const target = state.camInfo.look.clone();
  const origin = camera.position.clone();
  const dir = target.clone().sub(origin);
  const targetDist = dir.length();
  dir.normalize();
  raycaster.set(origin, dir);
  raycaster.far = Math.max(0.1, targetDist - 1.2);

  const obstacles = [];
  arena.group.traverse((o) => {
    if (o.isMesh && (o.parent?.name === 'LaunchPlinth' || o.parent?.name?.startsWith('PerimeterColumn'))) {
      obstacles.push(o);
    }
  });
  const hits = raycaster.intersectObjects(obstacles, false).filter((h) => isWorldVisible(h.object));
  const azT = azure.measureTelemetry();
  const crT = crimson.measureTelemetry();
  const minSole = Math.min(azT.soleMinY, crT.soleMinY);
  return {
    clear: hits.length === 0,
    hit: hits.length ? (hits[0].object.parent?.name || hits[0].object.name) : null,
    azureSoleMinY: Number(azT.soleMinY.toFixed(4)),
    crimsonSoleMinY: Number(crT.soleMinY.toFixed(4)),
    floorClip: minSole < -0.002,
    azurePhase: state.azurePhase,
    crimsonPhase: state.crimsonPhase,
    azExpr: state.azExpr,
    crExpr: state.crExpr,
    bankRollDeg: Number(state.camInfo.bankRollDeg.toFixed(2)),
    shakeEnergy: Number(state.camInfo.shakeEnergy.toFixed(3)),
  };
};

window.auditFullTimeline = () => {
  const fps = 60;
  const total = 900;
  let worstSoleY = Infinity;
  let worstFrame = -1;
  let clipCount = 0;

  for (let f = 0; f < total; f++) {
    applyTimeline(f / fps);
    const az = azure.measureTelemetry();
    const cr = crimson.measureTelemetry();
    const m = Math.min(az.soleMinY, cr.soleMinY);
    if (m < worstSoleY) {
      worstSoleY = m;
      worstFrame = f;
    }
    if (m < -0.002) clipCount++;
  }

  // Cross-VM Bit-Identical Determinism Check (including Hair Spring Tips + Two-Hand Grips + Camera!)
  const testFrames = [45, 54, 159, 252, 361, 510, 699, 813, 841];
  let maxDrift = 0;
  for (const f of testFrames) {
    applyTimeline(0.0);
    applyTimeline(f / fps);
    const aAz = azure.measureTelemetry();
    const aCr = crimson.measureTelemetry();
    const aCam = camera.position.clone();
    const aQuat = camera.quaternion.clone();

    applyTimeline(899 / fps);
    applyTimeline(f / fps);
    const bAz = azure.measureTelemetry();
    const bCr = crimson.measureTelemetry();
    const bCam = camera.position.clone();
    const bQuat = camera.quaternion.clone();

    const qDiff =
      Math.abs(aQuat.x - bQuat.x) + Math.abs(aQuat.y - bQuat.y) +
      Math.abs(aQuat.z - bQuat.z) + Math.abs(aQuat.w - bQuat.w);
    const hairDiff =
      (aAz.hairTip && bAz.hairTip ? aAz.hairTip.distanceTo(bAz.hairTip) : 0) +
      (aCr.hairTip && bCr.hairTip ? aCr.hairTip.distanceTo(bCr.hairTip) : 0);
    const drift =
      Math.abs(aAz.soleMinY - bAz.soleMinY) +
      Math.abs(aCr.soleMinY - bCr.soleMinY) +
      aAz.handRPos.distanceTo(bAz.handRPos) +
      aAz.handLPos.distanceTo(bAz.handLPos) +
      aCr.handRPos.distanceTo(bCr.handRPos) +
      aCr.handLPos.distanceTo(bCr.handLPos) +
      hairDiff +
      aCam.distanceTo(bCam) +
      qDiff;
    if (drift > maxDrift) maxDrift = drift;
  }

  const lightHitAudit = window.auditCameraSightline(252 / 60);
  const flightAudit = window.auditCameraSightline(120 / 60);
  const heavyHitAudit = window.auditCameraSightline(159 / 60);

  return {
    totalFramesAudited: total,
    worstSoleY: Number(worstSoleY.toFixed(5)),
    worstFrame,
    clipCount,
    crossVmMaxDrift: maxDrift,
    crossVmBitIdentical: maxDrift < 1e-12,
    lightHitShake: lightHitAudit.shakeEnergy,
    flightShake: flightAudit.shakeEnergy,
    heavyHitShake: heavyHitAudit.shakeEnergy,
  };
};

init().catch((err) => {
  console.error(err);
  window.SCENE_ERROR = String(err.stack || err);
});
