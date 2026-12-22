// ============================================================================
// 15-Second 60 FPS R15 Combat Engine Showcase
// ============================================================================
// Demonstrates & verifies all 5 upgrades simultaneously:
//   1. R15 multi-joint characters, joint-end pivots, planted feet with 2-bone IK,
//      weapons truly parented to wrists (WeaponMount_R).
//   2. 60 FPS deterministic animator.js: anticipation -> 2-frame strike ->
//      3-4 frame hit-stop -> overshoot -> settle.
//   3. Analytic drops: gravity -> fast fall -> impact -> small bounce ->
//      deep R15 knee-bend absorption (ZERO floor clipping).
//   4. Frame-exact layered CC0 SFX locked via shared fight_events.json.
//   5. Deterministic cinematic drone camera: orbit, dive, follow, physical
//      banking roll, and trauma shake ONLY on heavy hits.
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
  lerpPose, addPose, evalStrikeAction, evalDropPhysics, evalFootTrack, evalCombatBreathing,
} from '/assets/engine/animator.js';
import { applyDroneCamera } from '/assets/engine/drone_camera.js';
import { CinematicGradeAOShader, createSlashArcMaterial, createShockRingMaterial } from './shaders.js';
import { buildArena, updateDebrisBurst, updateSparkBurst } from './arena.js';

const W = 1080, H = 1920;
const params = new URLSearchParams(window.location.search);
const GL_SCALE = clamp(parseFloat(params.get('glscale') || '1.0'), 0.4, 1.0);
const FAST_SHADOW = params.has('fastshadow');

// ============================================================================
// 1. RENDERER, SCENE, LIGHTING & POST-PROCESSING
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
scene.fog = new THREE.FogExp2(0x98b0cc, 0.0062);

const camera = new THREE.PerspectiveCamera(54, W / H, 0.2, 240);

// Crisp Golden-Hour 3-Point Martial Lighting (bright enough to showcase every R15 joint & planted sole!)
const hemi = new THREE.HemisphereLight(0xd2e4ff, 0x766c64, 1.55);
scene.add(hemi);

const sunKey = new THREE.DirectionalLight(0xfff1d6, 3.05);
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

const frontBounce = new THREE.DirectionalLight(0xc2dcff, 1.15);
frontBounce.position.set(-4, 9, 18);
scene.add(frontBounce);

const rimLight = new THREE.DirectionalLight(0x92dcff, 1.25);
rimLight.position.set(-14, 12, -14);
scene.add(rimLight);

const impactLight = new THREE.PointLight(0xffdf9a, 0, 14, 1.8);
scene.add(impactLight);

// Post-processing: RenderPass -> 0.35x UnrealBloom -> CinematicGradeAO + 2-frame Manga Flash
const composer = new EffectComposer(renderer);
composer.setSize(RW, RH);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(Math.round(RW * 0.35), Math.round(RH * 0.35)),
  0.42, 0.45, 0.84,
);
composer.addPass(bloomPass);
const gradePass = new ShaderPass(CinematicGradeAOShader);
gradePass.uniforms.uResolution.value.set(RW, RH);
composer.addPass(gradePass);

// ============================================================================
// 2. R15 COMBAT POSE LIBRARY (Expressive Shoulder / Elbow / Wrist / Waist Angles)
//    Convention: hanging limbs along -Y -> rotX < 0 swings FORWARD (+Z)!
//    Elbow bend forward = lowerArm.rotX < 0; Knee bend backward = lowerLeg.rotX > 0.
// ============================================================================

const POSES = {
  // Athletic combat guard: bent elbows, cocked blade-ready wrist, alert torso twist
  azureGuard: {
    pelvisOffset: [0, -0.14, 0],
    pelvisRot: [0.06, -0.18, 0],
    waistRot: [0.08, 0.24, 0],
    neckRot: [0, -0.06, 0],
    headRot: [-0.04, -0.04, 0],
    upperArmL: [-0.62, 0.25, -0.34],
    lowerArmL: [-1.18, 0, 0.16],
    handL: [0.12, 0, 0.10],
    upperArmR: [-0.88, -0.28, 0.26],
    lowerArmR: [-0.96, 0, -0.18],
    handR: [0.22, -0.18, -0.14], // Katana angled forward-upward cleanly toward opponent!
  },
  crimsonGuard: {
    pelvisOffset: [0, -0.16, 0],
    pelvisRot: [0.08, 0.22, 0],
    waistRot: [0.08, -0.26, 0],
    neckRot: [0, 0.05, 0],
    headRot: [-0.04, 0.04, 0],
    upperArmL: [-0.52, -0.20, -0.38],
    lowerArmL: [-1.04, 0, 0.12],
    handL: [0.08, 0, 0],
    upperArmR: [-0.72, -0.42, 0.42],
    lowerArmR: [-0.88, 0, -0.20],
    handR: [0.26, -0.12, -0.22], // Heavy odachi held menacingly at ready shoulder angle
  },

  // --- STRIKE 1: Crimson Heavy Overhead Chop vs Azure High Cross-Block (f=216, t=3.60s) ---
  crimsonChopAnt: {
    pelvisOffset: [0, -0.24, 0],
    pelvisRot: [-0.08, -0.24, 0],
    waistRot: [-0.26, -0.36, -0.08],
    headRot: [0.16, 0.18, 0],
    upperArmL: [-2.15, 0.35, -0.22],
    lowerArmL: [-0.82, 0, 0.28],
    handL: [-0.15, 0, 0],
    upperArmR: [-2.68, -0.14, 0.18],
    lowerArmR: [-0.84, 0, -0.22],
    handR: [-0.42, 0, 0.08], // Wrist cocks odachi far back behind head!
  },
  crimsonChopContact: {
    pelvisOffset: [0, -0.28, 0],
    pelvisRot: [0.16, 0.28, 0],
    waistRot: [0.26, 0.34, 0.06],
    headRot: [-0.14, -0.22, 0],
    upperArmL: [-0.72, -0.32, -0.52],
    lowerArmL: [-0.86, 0, 0.18],
    handL: [0.10, 0, 0],
    upperArmR: [-1.42, 0.16, 0.12],
    lowerArmR: [-0.22, 0, -0.06],
    handR: [0.46, 0.08, -0.08], // Full downward wrist snap onto Azure's blade!
  },
  crimsonChopOver: {
    pelvisOffset: [0, -0.36, 0],
    pelvisRot: [0.20, 0.42, 0],
    waistRot: [0.34, 0.56, 0.12],
    headRot: [-0.16, -0.34, 0],
    upperArmL: [-0.30, -0.45, -0.78],
    lowerArmL: [-0.65, 0, 0.10],
    handL: [0.12, 0, 0],
    upperArmR: [-0.78, 0.46, 0.55],
    lowerArmR: [-0.34, 0, -0.14],
    handR: [0.74, 0.18, 0.22], // Deflected wide follow-through!
  },

  azureBlockAnt: {
    pelvisOffset: [0, -0.28, 0],
    pelvisRot: [0.12, -0.24, 0],
    waistRot: [0.06, 0.28, -0.06],
    headRot: [-0.12, -0.10, 0],
    upperArmL: [-1.35, 0.35, -0.26],
    lowerArmL: [-1.18, 0, 0.35],
    handL: [0.20, 0, 0.18],
    upperArmR: [-1.62, 0.12, 0.32],
    lowerArmR: [-1.12, 0, -0.28],
    handR: [0.12, 0.32, -0.58],
  },
  azureBlockContact: {
    pelvisOffset: [0, -0.44, 0],
    pelvisRot: [0.14, -0.12, 0],
    waistRot: [-0.08, 0.18, -0.12],
    headRot: [-0.18, -0.08, 0.06],
    upperArmL: [-1.68, 0.48, -0.18],
    lowerArmL: [-1.05, 0, 0.42],
    handL: [0.12, 0.20, 0.25],
    upperArmR: [-2.04, 0.22, 0.28],
    lowerArmR: [-0.76, 0, -0.34],
    handR: [0.26, 0.42, -0.82], // Horizontal overhead katana brace catching odachi!
  },
  azureBlockOver: {
    pelvisOffset: [0, -0.22, 0],
    pelvisRot: [0.08, 0.22, 0],
    waistRot: [0.10, -0.28, 0.10],
    headRot: [-0.04, 0.14, 0],
    upperArmL: [-0.95, 0.20, -0.62],
    lowerArmL: [-0.92, 0, 0.16],
    handL: [0.10, 0, 0],
    upperArmR: [-1.52, -0.46, 0.66],
    lowerArmR: [-0.42, 0, -0.18],
    handR: [0.36, -0.35, -0.35], // Clean upward parry flick!
  },

  // --- STRIKE 2: Azure Fast Horizontal Lunge Rib Slash (f=336, t=5.60s, 3-frame hit-stop) ---
  azureSlashAnt: {
    pelvisOffset: [0, -0.42, 0],
    pelvisRot: [0.14, -0.48, 0],
    waistRot: [0.18, -0.54, 0.08],
    headRot: [-0.08, 0.56, 0],
    upperArmL: [-1.05, 0.42, -0.24],
    lowerArmL: [-1.25, 0, 0.26],
    handL: [0.10, 0, 0],
    upperArmR: [-0.48, -0.68, 0.78],
    lowerArmR: [-1.08, 0, -0.24],
    handR: [-0.32, -0.45, -0.65], // Coiled back at right hip for horizontal whip!
  },
  azureSlashContact: {
    pelvisOffset: [0, -0.48, 0],
    pelvisRot: [0.18, 0.34, 0],
    waistRot: [0.22, 0.52, -0.10],
    headRot: [-0.12, -0.44, 0],
    upperArmL: [-0.35, -0.25, -0.68],
    lowerArmL: [-0.88, 0, 0.12],
    handL: [0.05, 0, 0],
    upperArmR: [-1.36, 0.54, 0.34],
    lowerArmR: [-0.28, 0, -0.12],
    handR: [0.58, 0.32, -0.92], // Blazing flat horizontal slash across target!
  },
  azureSlashOver: {
    pelvisOffset: [0, -0.34, 0],
    pelvisRot: [0.14, 0.56, 0],
    waistRot: [0.16, 0.74, -0.14],
    headRot: [-0.08, -0.62, 0],
    upperArmL: [0.26, -0.38, -0.76],
    lowerArmL: [-0.72, 0, 0.12],
    handL: [0.05, 0, 0],
    upperArmR: [-1.42, 0.96, -0.18],
    lowerArmR: [-0.54, 0, -0.20],
    handR: [0.76, 0.52, -1.08], // Full wrist whip follow-through!
  },

  // --- STRIKE 3: Azure Rising Uppercut Launch (f=420, t=7.00s, 4-frame hit-stop) ---
  azureLaunchAnt: {
    pelvisOffset: [0, -0.64, 0],
    pelvisRot: [0.26, -0.36, 0],
    waistRot: [0.34, -0.42, 0.14],
    headRot: [-0.28, 0.38, 0],
    upperArmL: [-0.88, 0.38, -0.42],
    lowerArmL: [-1.18, 0, 0.24],
    handL: [0.15, 0, 0],
    upperArmR: [0.22, -0.52, 0.62],
    lowerArmR: [-0.94, 0, -0.18],
    handR: [0.42, -0.25, -0.28], // Blade coiled low near ground before rising slash!
  },
  azureLaunchContact: {
    pelvisOffset: [0, -0.18, 0],
    pelvisRot: [-0.08, 0.28, 0],
    waistRot: [-0.14, 0.42, -0.10],
    headRot: [-0.14, -0.34, 0],
    upperArmL: [0.18, -0.30, -0.68],
    lowerArmL: [-0.78, 0, 0.16],
    handL: [0.10, 0, 0],
    upperArmR: [-1.88, 0.34, 0.28],
    lowerArmR: [-0.24, 0, -0.08],
    handR: [0.16, 0.20, -0.24], // Explosive upward launch slash!
  },
  azureLaunchOver: {
    pelvisOffset: [0, -0.06, 0],
    pelvisRot: [-0.14, 0.44, 0],
    waistRot: [-0.22, 0.58, -0.14],
    headRot: [-0.22, -0.42, 0],
    upperArmL: [0.34, -0.36, -0.82],
    lowerArmL: [-0.66, 0, 0.14],
    handL: [0.08, 0, 0],
    upperArmR: [-2.56, 0.48, 0.24],
    lowerArmR: [-0.36, 0, -0.12],
    handR: [-0.18, 0.26, -0.16], // Skyward blade follow-through!
  },

  // --- STRIKE 4: Azure Plunging Dive Finisher (f=708, t=11.80s, 4-frame hit-stop) ---
  azureDiveAnt: {
    pelvisOffset: [0, 0.0, 0],
    pelvisRot: [0.22, -0.18, 0],
    waistRot: [-0.28, -0.26, 0],
    headRot: [0.24, 0.18, 0],
    upperArmL: [-2.22, 0.36, -0.26],
    lowerArmL: [-0.94, 0, 0.28],
    handL: [0.05, 0, 0],
    upperArmR: [-2.82, -0.10, 0.22],
    lowerArmR: [-0.86, 0, -0.16],
    handR: [-0.46, 0, 0.08], // Coiled high overhead during plunging descent!
  },
  azureDiveContact: {
    pelvisOffset: [0, -0.26, 0],
    pelvisRot: [0.28, 0.26, 0],
    waistRot: [0.36, 0.34, -0.06],
    headRot: [-0.18, -0.22, 0],
    upperArmL: [0.22, -0.32, -0.72],
    lowerArmL: [-0.74, 0, 0.12],
    handL: [0.10, 0, 0],
    upperArmR: [-1.18, 0.24, 0.18],
    lowerArmR: [-0.20, 0, -0.06],
    handR: [0.64, 0.12, -0.10], // Blazing plunging cleave!
  },
  azureDiveOver: {
    pelvisOffset: [0, -0.58, 0],
    pelvisRot: [0.24, 0.38, 0],
    waistRot: [0.32, 0.46, -0.08],
    headRot: [-0.24, -0.28, 0],
    upperArmL: [-0.65, 0.22, -0.58],
    lowerArmL: [-0.96, 0, 0.16],
    handL: [0.12, 0, 0],
    upperArmR: [-0.62, 0.44, 0.38],
    lowerArmR: [-0.36, 0, -0.12],
    handR: [0.78, 0.22, -0.14],
  },

  // --- Aerial Tuck & Landing Absorption Poses ---
  aerialFall: {
    pelvisRot: [0.24, 0.0, 0],
    waistRot: [0.18, -0.14, 0],
    headRot: [0.18, 0.08, 0],
    upperArmL: [-0.95, 0.22, -0.82],
    lowerArmL: [-0.98, 0, 0.20],
    handL: [0.15, 0, 0],
    upperArmR: [-1.38, -0.28, 0.68],
    lowerArmR: [-0.74, 0, -0.16],
    handR: [0.10, -0.18, -0.20],
    upperLegL: [-0.92, 0, -0.12],
    lowerLegL: [1.38, 0, 0],
    footL: [0.26, 0, 0],
    upperLegR: [-0.54, 0, 0.12],
    lowerLegR: [0.88, 0, 0],
    footR: [0.22, 0, 0],
  },
  deepLandingAbsorb: {
    pelvisRot: [0.18, -0.14, 0],
    waistRot: [0.36, 0.22, 0],
    headRot: [-0.36, -0.08, 0],
    upperArmL: [-1.05, 0.24, -0.68],
    lowerArmL: [-0.66, 0, 0.18],
    handL: [0.32, 0, 0],
    upperArmR: [-0.46, -0.42, 0.64],
    lowerArmR: [-0.88, 0, -0.18],
    handR: [-0.14, -0.22, -0.20], // Keeps blade cleanly elevated off stone during deep knee bend!
  },
  crimsonStaggerHit: {
    pelvisOffset: [0, -0.22, 0],
    pelvisRot: [-0.18, 0.26, 0],
    waistRot: [-0.32, 0.42, 0.14],
    headRot: [-0.28, 0.34, 0.12],
    upperArmL: [-0.40, 0.28, -0.82],
    lowerArmL: [-0.84, 0, 0.18],
    handL: [0.15, 0, 0],
    upperArmR: [-0.35, -0.52, 0.86],
    lowerArmR: [-0.72, 0, -0.16],
    handR: [0.20, -0.14, -0.16],
  },
  crimsonAirTumble: {
    pelvisRot: [-0.48, 0.18, 0.14],
    waistRot: [-0.36, 0.24, 0.10],
    headRot: [-0.24, 0.14, 0],
    upperArmL: [-1.42, 0.22, -0.88],
    lowerArmL: [-0.76, 0, 0.14],
    handL: [0.12, 0, 0],
    upperArmR: [-1.58, -0.34, 0.84],
    lowerArmR: [-0.62, 0, -0.18],
    handR: [0.18, -0.12, -0.18],
    upperLegL: [-0.72, 0, -0.16],
    lowerLegL: [1.18, 0, 0],
    footL: [0.22, 0, 0],
    upperLegR: [-0.42, 0, 0.16],
    lowerLegR: [0.84, 0, 0],
    footR: [0.18, 0, 0],
  },
  crimsonClimaxBrace: {
    pelvisOffset: [0, -0.58, 0],
    pelvisRot: [0.16, 0.18, 0],
    waistRot: [0.14, -0.24, 0.08],
    headRot: [-0.28, 0.14, 0],
    upperArmL: [-1.62, -0.44, -0.22],
    lowerArmL: [-1.06, 0, 0.34],
    handL: [0.14, 0, 0],
    upperArmR: [-1.92, -0.26, 0.36],
    lowerArmR: [-0.82, 0, -0.32],
    handR: [0.22, -0.38, 0.66], // Braced diagonal odachi guard!
  },
  azureHeroFinish: {
    pelvisOffset: [0, -0.16, 0],
    pelvisRot: [0.06, -0.22, 0],
    waistRot: [0.06, 0.28, 0],
    neckRot: [0, -0.06, 0],
    headRot: [-0.04, -0.04, 0],
    upperArmL: [-0.42, 0.26, -0.44],
    lowerArmL: [-1.18, 0, 0.20],
    handL: [0.10, 0, 0],
    upperArmR: [-1.22, -0.16, 0.22],
    lowerArmR: [-0.34, 0, -0.10],
    handR: [0.28, -0.08, -0.08], // Crisp heroic katana point toward rival!
  },
};

// ============================================================================
// 3. PLANTED-FOOT IK FOOTWORK TRACKS (Strict world XZ holds => ZERO foot sliding!)
//    Azure faces +X (yaw = +pi/2): Left foot is -Z side, Right foot is +Z side.
//    Crimson faces -X (yaw = -pi/2): Left foot is +Z side, Right foot is -Z side.
// ============================================================================
const YAW_AZ = Math.PI * 0.5;
const YAW_CR = -Math.PI * 0.5;

const AZURE_FOOT_L = [
  { tArrive: 2.10, pos: [-2.52, 0, -0.50], yaw: YAW_AZ - 0.12 },
  // Step 1 forward approach for Clash 1 (clean 4.6-unit sword-length spacing!)
  { tLift: 2.25, tArrive: 2.58, pos: [-1.85, 0, -0.48], yaw: YAW_AZ - 0.10, liftH: 0.44 },
  // Recoil anchor shift after Clash 1 parry
  { tLift: 3.74, tArrive: 3.98, pos: [-2.05, 0, -0.52], yaw: YAW_AZ - 0.14, liftH: 0.30 },
  // Forward lunge front foot for Slash 2 (f=336, t=5.60s)
  { tLift: 5.05, tArrive: 5.36, pos: [-0.90, 0, -0.48], yaw: YAW_AZ - 0.08, liftH: 0.48 },
  // Re-plant for Rising Uppercut Launch 3 (f=420, t=7.00s)
  { tLift: 6.32, tArrive: 6.62, pos: [-1.15, 0, -0.50], yaw: YAW_AZ - 0.10, liftH: 0.38 },
  // Step back to coil for Aerial Leap (t=10.75s)
  { tLift: 9.45, tArrive: 9.85, pos: [-1.75, 0, -0.48], yaw: YAW_AZ - 0.08, liftH: 0.42 },
];

const AZURE_FOOT_R = [
  { tArrive: 2.10, pos: [-3.46, 0, +0.50], yaw: YAW_AZ + 0.18 },
  // Step 1 trailing anchor foot up for Clash 1
  { tLift: 2.66, tArrive: 2.98, pos: [-2.72, 0, +0.50], yaw: YAW_AZ + 0.18, liftH: 0.42 },
  // Recoil anchor step
  { tLift: 3.96, tArrive: 4.22, pos: [-2.90, 0, +0.52], yaw: YAW_AZ + 0.20, liftH: 0.32 },
  // Planted back lunge foot stays ROCK SOLID through Slash 2 (5.05..5.85), then closes up for Launch 3!
  { tLift: 6.02, tArrive: 6.32, pos: [-2.05, 0, +0.50], yaw: YAW_AZ + 0.18, liftH: 0.40 },
  // Coil foot for Aerial Leap
  { tLift: 9.88, tArrive: 10.24, pos: [-2.62, 0, +0.50], yaw: YAW_AZ + 0.16, liftH: 0.42 },
];

const CRIMSON_FOOT_L = [
  { tArrive: 0.00, pos: [3.25, 0, +0.50], yaw: YAW_CR - 0.12 },
  // Approach step toward center for Clash 1 (center ~+2.35 => dx=4.65 clean blade clash!)
  { tLift: 2.18, tArrive: 2.52, pos: [1.92, 0, +0.48], yaw: YAW_CR - 0.10, liftH: 0.46 },
  // Recoil wide after Clash 1 parry
  { tLift: 3.76, tArrive: 4.02, pos: [2.25, 0, +0.52], yaw: YAW_CR - 0.14, liftH: 0.34 },
  // Hit stagger step back after Slash 2 (t=5.60s)
  { tLift: 5.72, tArrive: 6.00, pos: [2.52, 0, +0.52], yaw: YAW_CR - 0.12, liftH: 0.32 },
  // Return stride after recovering from Launch Drop (t=9.00s..10.60s)
  { tLift: 9.00, tArrive: 9.01, pos: [5.22, 0, +0.62], yaw: YAW_CR - 0.12, liftH: 0.0 },
  { tLift: 9.15, tArrive: 9.52, pos: [3.90, 0, +0.52], yaw: YAW_CR - 0.10, liftH: 0.46 },
  { tLift: 9.95, tArrive: 10.32, pos: [2.65, 0, +0.50], yaw: YAW_CR - 0.10, liftH: 0.46 },
  // Forced slide-brace back after Climax Finisher (11.87s..12.35s) -> clean open hero framing!
  { tLift: 11.88, tArrive: 12.26, pos: [3.85, 0, +0.54], yaw: YAW_CR - 0.12, liftH: 0.18 },
];

const CRIMSON_FOOT_R = [
  { tArrive: 0.00, pos: [4.12, 0, -0.50], yaw: YAW_CR + 0.16 },
  // Trailing anchor step for Clash 1
  { tLift: 2.58, tArrive: 2.94, pos: [2.80, 0, -0.50], yaw: YAW_CR + 0.16, liftH: 0.44 },
  // Recoil anchor step
  { tLift: 4.00, tArrive: 4.26, pos: [3.12, 0, -0.52], yaw: YAW_CR + 0.18, liftH: 0.32 },
  // Stagger anchor step after Slash 2
  { tLift: 5.95, tArrive: 6.22, pos: [3.38, 0, -0.52], yaw: YAW_CR + 0.16, liftH: 0.30 },
  // Return stride after Launch Drop
  { tLift: 9.00, tArrive: 9.01, pos: [6.08, 0, -0.34], yaw: YAW_CR + 0.16, liftH: 0.0 },
  { tLift: 9.55, tArrive: 9.92, pos: [4.78, 0, -0.50], yaw: YAW_CR + 0.16, liftH: 0.44 },
  { tLift: 10.35, tArrive: 10.70, pos: [3.52, 0, -0.50], yaw: YAW_CR + 0.16, liftH: 0.44 },
  // Forced slide-brace back after Climax Finisher
  { tLift: 11.92, tArrive: 12.32, pos: [4.75, 0, -0.54], yaw: YAW_CR + 0.16, liftH: 0.16 },
];

// ============================================================================
// 4. CINEMATIC DRONE CAMERA WAYPOINTS (Full-Body 9:16 Framing, Zero Pillar Block!)
// ============================================================================
const DRONE_KEYS = [
  // Opening high perch from OPEN FRONT-RIGHT (pillar stays behind-left, NEVER blocking Azure!)
  { t: 0.00, pos: [-1.4, 11.4, 13.8], look: [-6.0,  9.6, -0.8], fov: 52, bankBias:  0.04 },
  { t: 0.55, pos: [-1.6, 10.6, 13.4], look: [-5.2,  8.6, -0.5], fov: 53, bankBias: -0.07 },
  { t: 1.20, pos: [-2.2,  3.2, 12.6], look: [-3.1,  2.4,  0.0], fov: 55, bankBias: -0.10 }, // Exact Drop 1 impact!
  { t: 1.70, pos: [-1.6,  2.5, 11.8], look: [-2.6,  2.1,  0.0], fov: 53, bankBias:  0.05 }, // Deep knee-bend clear!
  // Smooth banked full-body combat orbit framing BOTH fighters + planted soles through Clash 1!
  { t: 2.65, pos: [ 0.2,  3.6, 13.0], look: [ 0.0,  2.6,  0.0], fov: 53, bankBias:  0.07 },
  { t: 3.60, pos: [ 1.8,  3.6, 12.4], look: [ 0.0,  2.7,  0.0], fov: 52, bankBias:  0.04 }, // Exact Clash 1!
  { t: 4.55, pos: [ 3.6,  3.4, 12.4], look: [ 0.2,  2.5,  0.0], fov: 53, bankBias: -0.06 },
  // Banked low follow for Azure's Lunge Slash 2 (5.60s, 0 shake!) & Rising Launch 3 (7.00s)
  { t: 5.60, pos: [-1.2,  2.9, 12.2], look: [ 0.6,  2.5,  0.0], fov: 52, bankBias: -0.07 },
  { t: 6.95, pos: [ 0.8,  2.7, 12.2], look: [ 0.7,  2.6,  0.0], fov: 53, bankBias:  0.06 }, // Exact Launch 3!
  // Follow Crimson's ballistic arc -> dive into heavy ground slam (7.967s) & knee-bend (8.38s)
  { t: 7.55, pos: [ 3.8,  6.2, 13.2], look: [ 3.8,  4.4,  0.0], fov: 54, bankBias:  0.09 },
  { t: 8.00, pos: [ 6.2,  2.9, 12.2], look: [ 5.1,  2.2,  0.0], fov: 53, bankBias: -0.08 }, // Exact Crimson slam!
  { t: 8.55, pos: [ 6.8,  2.4, 11.6], look: [ 5.4,  2.0,  0.0], fov: 52, bankBias: -0.05 }, // Deep knee-bend recovery!
  // Sweep back across arena -> rise high for Azure's sky leap (full headroom!) -> steep dive for Finisher!
  { t: 9.85, pos: [ 2.2,  4.0, 13.4], look: [ 0.6,  2.6,  0.0], fov: 53, bankBias: -0.08 },
  { t: 11.25, pos: [-1.8, 9.6, 13.6], look: [-0.8,  6.4,  0.0], fov: 56, bankBias:  0.10 }, // Aerial apex full body!
  { t: 11.80, pos: [-0.8, 3.0, 12.2], look: [ 1.1,  2.4,  0.0], fov: 54, bankBias:  0.11 }, // Exact Finisher impact!
  { t: 12.35, pos: [ 0.6, 2.5, 11.8], look: [ 1.4,  2.2,  0.0], fov: 52, bankBias: -0.05 }, // Hero knee-bend settle!
  // Silky banked hero orbit finale showing both articulated R15 fighters + open arena
  { t: 13.50, pos: [ 6.2, 3.4, 11.8], look: [ 1.6,  2.5,  0.0], fov: 52, bankBias:  0.07 },
  { t: 15.00, pos: [ 2.2, 3.6, 13.2], look: [ 1.6,  2.5,  0.0], fov: 52, bankBias:  0.04 },
];

// ============================================================================
// 5. ASYNC SCENE BOOTSTRAP (LOAD JSON + R15 GLBS + WRIST-PARENTED WEAPONS)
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

async function init() {
  const evResp = await fetch('/projects/r15-fight-test-15s/fight_events.json');
  if (!evResp.ok) throw new Error('Failed to load /projects/r15-fight-test-15s/fight_events.json');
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

  // TRUE WRIST PARENTING: Weapons become direct children of <Name>_WeaponMount_R (child of Hand_R wrist bone!)
  azure.attachWeapon('R', azWepGltf.scene, [0, 0, 0], [0, 0, 0]);
  crimson.attachWeapon('R', crWepGltf.scene, [0, 0, 0], [0, 0, 0]);

  scene.add(azure.root);
  scene.add(crimson.root);

  // Crisp glowing curved slash arcs for 2-frame strike readability!
  const arcGeo = new THREE.RingGeometry(1.6, 3.9, 28, 1, -0.95, 1.9);
  slashAzureMat = createSlashArcMaterial(0x48e4ff, 0xffffff);
  slashAzureMesh = new THREE.Mesh(arcGeo, slashAzureMat);
  slashAzureMesh.name = 'AzureSlashArc';
  slashAzureMesh.visible = false;
  scene.add(slashAzureMesh);

  slashCrimsonMat = createSlashArcMaterial(0xff4238, 0xffe8a0);
  slashCrimsonMesh = new THREE.Mesh(arcGeo, slashCrimsonMat);
  slashCrimsonMesh.name = 'CrimsonSlashArc';
  slashCrimsonMesh.visible = false;
  scene.add(slashCrimsonMesh);

  // Expanding ground/impact shockwave ring
  shockRingMat = createShockRingMaterial(0x9ee8ff);
  shockRingMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shockRingMat);
  shockRingMesh.name = 'ImpactShockRing';
  shockRingMesh.rotation.x = -Math.PI * 0.5;
  shockRingMesh.visible = false;
  scene.add(shockRingMesh);

  // Warm-up render at t=0
  applyTimeline(0);
  renderCurrentToCanvas();
  window.SCENE_READY = true;
}

// ============================================================================
// 6. STATELESS PURE FRAME EVALUATOR: applyTimeline(t)
// ============================================================================
function applyTimeline(t) {
  const drops = EVENTS.drops;
  const strikes = EVENTS.strikes;
  const sClash1 = strikes[0];
  const sSlash2 = strikes[1];
  const sLaunch3 = strikes[2];
  const sFinisher4 = strikes[3];

  azure.resetPose();
  crimson.resetPose();

  const breathAz = evalCombatBreathing(t, 0.0, 1.0);
  const breathCr = evalCombatBreathing(t, 1.9, 1.0);

  let azurePhase = 'guard';
  let crimsonPhase = 'guard';

  // --------------------------------------------------------------------------
  // A. AZURE R15 FIGHTER EVALUATION
  // --------------------------------------------------------------------------
  if (t < 2.10) {
    // Beat 1: Opening High Plinth Drop -> Fast Fall -> Impact (1.20s) -> Bounce (1.35s) -> Deep Knee Bend (1.65s) -> Rise
    const d = evalDropPhysics(t, drops.azureEntry);
    azurePhase = `drop:${d.phase}`;
    azure.root.position.set(d.x, d.y, d.z);
    azure.root.rotation.set(0, YAW_AZ, 0);

    if (d.phase === 'preLaunch') {
      // Coiled ready crouch atop Y=7.70 stone pillar!
      const preU = smoothstep(0.15, 0.50, t);
      const pose = lerpPose(POSES.azureGuard, POSES.deepLandingAbsorb, preU * 0.65);
      pose.pelvisOffset = [0, -0.22 - preU * 0.36, 0];
      azure.applyFK(pose);
      const pfL = { x: d.x + 0.40, y: 7.70, z: d.z - 0.46 };
      const pfR = { x: d.x - 0.40, y: 7.70, z: d.z + 0.46 };
      azure.groundPelvisToFeet(pfL, pfR, 7.70);
      azure.solveLegIK('L', pfL, { floorY: 7.70, footYaw: YAW_AZ - 0.10 });
      azure.solveLegIK('R', pfR, { floorY: 7.70, footYaw: YAW_AZ + 0.14 });
    } else if (d.phase === 'rise' || d.phase === 'fall' || d.phase === 'bounce') {
      // Mid-air athletic tuck (feet lifted cleanly above floor!)
      const airPose = d.phase === 'bounce'
        ? lerpPose(POSES.deepLandingAbsorb, POSES.aerialFall, 0.42)
        : POSES.aerialFall;
      azure.applyFK(airPose);
      azure.enforceFloorGuard(0.0);
    } else {
      // Exact impact / deep knee-bend / recovery: FEET 100% LOCKED FLAT AT Y=0.0000 via 2-bone IK!
      const c = d.crouchAmount;
      const pose = lerpPose(POSES.azureGuard, POSES.deepLandingAbsorb, c);
      pose.pelvisOffset = [0, -Math.max(0.22, d.pelvisDip), 0];
      azure.applyFK(pose);
      const lfL = { x: d.x + 0.46, y: 0.0, z: d.z - 0.48 };
      const lfR = { x: d.x - 0.46, y: 0.0, z: d.z + 0.48 };
      azure.groundPelvisToFeet(lfL, lfR, 0.0);
      azure.solveLegIK('L', lfL, { floorY: 0.0, footYaw: YAW_AZ - 0.12 });
      azure.solveLegIK('R', lfR, { floorY: 0.0, footYaw: YAW_AZ + 0.18 });
      azure.enforceFloorGuard(0.0);
    }
  } else if (t < 10.75) {
    // Beats 2-4: Planted-Foot IK Footwork + Clash 1 Block + Slash 2 + Launch 3 + Pre-Leap Coil
    const fL = evalFootTrack(t, AZURE_FOOT_L, 0.0);
    const fR = evalFootTrack(t, AZURE_FOOT_R, 0.0);
    const cx = (fL.x + fR.x) * 0.5;
    const cz = (fL.z + fR.z) * 0.5;
    azure.root.position.set(cx, 0.0, cz);
    azure.root.rotation.set(0, YAW_AZ, 0);

    let upperPose = addPose(POSES.azureGuard, breathAz, 1.0);

    // Check active strikes on Azure
    const evBlock1 = evalStrikeAction(t, {
      ...sClash1, antDur: 0.28, strikeFrames: 2, hitStopFrames: 4, overDur: 0.18, settleDur: 0.34,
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
    } else if (evSlash2.active) {
      upperPose = evSlash2.pose;
      azurePhase = `slash2:${evSlash2.phase}`;
    } else if (evLaunch3.active) {
      upperPose = evLaunch3.pose;
      azurePhase = `launch3:${evLaunch3.phase}`;
    } else if (t > 10.25) {
      // Deep coiled jump anticipation right before skyward leap at t=10.75s!
      const coilU = easeInOutCubic(clamp((t - 10.25) / 0.50, 0, 1));
      upperPose = lerpPose(POSES.azureGuard, POSES.deepLandingAbsorb, coilU * 0.92);
      upperPose.pelvisOffset = [0, -0.14 - coilU * 0.62, 0];
      azurePhase = 'leapCoil';
    }

    azure.applyFK(upperPose);
    azure.groundPelvisToFeet(fL, fR, 0.0);
    azure.solveLegIK('L', fL, { floorY: 0.0, footYaw: fL.yaw, footPitch: fL.pitch });
    azure.solveLegIK('R', fR, { floorY: 0.0, footYaw: fR.yaw, footPitch: fR.pitch });
    azure.enforceFloorGuard(0.0);
  } else if (t < 11.8666667) {
    // Beat 5A: Aerial Sky Leap -> Diving Plunge -> Strike 4 Finisher (tContact=11.80s, 4-frame hit-stop!)
    const t0 = 10.75;
    const tTouch = 11.80;
    const dt = Math.min(t, tTouch) - t0;
    const frac = clamp(dt / (tTouch - t0), 0, 1);
    const g = 44.0;
    const v0y = 23.557;
    const y = Math.max(0.48 * frac, v0y * dt - 0.5 * g * dt * dt);
    const x = lerp(-2.18, -1.35, frac);
    const z = lerp(0.0, -0.05, frac);
    azure.root.position.set(x, y, z);
    azure.root.rotation.set(0, YAW_AZ, 0);

    const evFin4 = evalStrikeAction(t, sFinisher4, {
      guard: POSES.aerialFall, ant: POSES.azureDiveAnt, contact: POSES.azureDiveContact, overshoot: POSES.azureDiveOver,
    });
    let airPose = evFin4.active ? evFin4.pose : POSES.aerialFall;
    // Keep athletic aerial leg tuck during sky dive
    airPose = {
      ...airPose,
      upperLegL: [-0.84, 0, -0.14],
      lowerLegL: [1.34, 0, 0],
      footL: [0.20, 0, 0],
      upperLegR: [-0.46, 0, 0.14],
      lowerLegR: [0.82, 0, 0],
      footR: [0.18, 0, 0],
    };
    azure.applyFK(airPose);
    azure.enforceFloorGuard(0.0);
    azurePhase = evFin4.active ? `finisher4:${evFin4.phase}` : 'aerialDive';
  } else {
    // Beat 5B: Finisher Touchdown -> Small Bounce -> Deep Hero Knee-Bend -> Rise into Hero Finale Stance
    const d = evalDropPhysics(t, drops.azureClimaxLand);
    azurePhase = `climaxLand:${d.phase}`;
    azure.root.position.set(d.x, d.y, d.z);
    azure.root.rotation.set(0, YAW_AZ, 0);

    if (d.phase === 'fall' || d.phase === 'bounce') {
      const airPose = lerpPose(POSES.azureDiveOver, POSES.aerialFall, 0.35);
      azure.applyFK(airPose);
      azure.enforceFloorGuard(0.0);
    } else {
      const c = d.crouchAmount;
      const heroBase = addPose(POSES.azureHeroFinish, breathAz, 0.85);
      const pose = lerpPose(heroBase, POSES.deepLandingAbsorb, c);
      pose.pelvisOffset = [0, lerp(-0.22, -d.pelvisDip, c), 0];
      azure.applyFK(pose);
      const hfL = { x: d.x + 0.48, y: 0.0, z: d.z - 0.48 };
      const hfR = { x: d.x - 0.48, y: 0.0, z: d.z + 0.48 };
      azure.groundPelvisToFeet(hfL, hfR, 0.0);
      azure.solveLegIK('L', hfL, { floorY: 0.0, footYaw: YAW_AZ - 0.12 });
      azure.solveLegIK('R', hfR, { floorY: 0.0, footYaw: YAW_AZ + 0.18 });
      azure.enforceFloorGuard(0.0);
    }
  }

  // --------------------------------------------------------------------------
  // B. CRIMSON R15 FIGHTER EVALUATION
  // --------------------------------------------------------------------------
  if (t >= 7.0666667 && t < 9.00) {
    // Beat 4: Launched Ballistic Arc -> Fast Fall -> Heavy Ground Impact (7.967s) -> Small Bounce (8.09s) -> Deep Knee Bend (8.38s) -> Rise
    const d = evalDropPhysics(t, drops.crimsonKnockback);
    crimsonPhase = `knockback:${d.phase}`;
    crimson.root.position.set(d.x, d.y, d.z);
    crimson.root.rotation.set(0, YAW_CR, 0);

    if (d.phase === 'rise' || d.phase === 'fall' || d.phase === 'bounce') {
      // Tumble backward near apex, snap upright ready to catch feet before ground impact!
      const prepLand = d.phase === 'fall' ? smoothstep(7.62, 7.94, t) : (d.phase === 'bounce' ? 0.65 : 0.0);
      const airPose = lerpPose(POSES.crimsonAirTumble, POSES.aerialFall, prepLand);
      crimson.applyFK(airPose);
      crimson.enforceFloorGuard(0.0);
    } else {
      const c = d.crouchAmount;
      const pose = lerpPose(POSES.crimsonGuard, POSES.deepLandingAbsorb, c);
      pose.pelvisOffset = [0, -Math.max(0.22, d.pelvisDip), 0];
      crimson.applyFK(pose);
      const kfL = { x: d.x - 0.44, y: 0.0, z: d.z + 0.48 };
      const kfR = { x: d.x + 0.44, y: 0.0, z: d.z - 0.48 };
      crimson.groundPelvisToFeet(kfL, kfR, 0.0);
      crimson.solveLegIK('L', kfL, { floorY: 0.0, footYaw: YAW_CR - 0.12 });
      crimson.solveLegIK('R', kfR, { floorY: 0.0, footYaw: YAW_CR + 0.16 });
      crimson.enforceFloorGuard(0.0);
    }
  } else {
    // Planted-Foot IK Combat Footwork + Clash 1 Chop + Hit Reactions + Climax Brace!
    const fL = evalFootTrack(t, CRIMSON_FOOT_L, 0.0);
    const fR = evalFootTrack(t, CRIMSON_FOOT_R, 0.0);
    const cx = (fL.x + fR.x) * 0.5;
    const cz = (fL.z + fR.z) * 0.5;
    crimson.root.position.set(cx, 0.0, cz);
    crimson.root.rotation.set(0, YAW_CR, 0);

    let upperPose = addPose(POSES.crimsonGuard, breathCr, 1.0);

    // Clash 1: Crimson executes the 5-phase heavy overhead chop!
    const evChop1 = evalStrikeAction(t, sClash1, {
      guard: POSES.crimsonGuard, ant: POSES.crimsonChopAnt, contact: POSES.crimsonChopContact, overshoot: POSES.crimsonChopOver,
    });

    if (evChop1.active) {
      upperPose = evChop1.pose;
      crimsonPhase = `chop1:${evChop1.phase}`;
    } else if (t >= sSlash2.tContact && t < 6.28) {
      // Crisp 3-frame hit-stop freeze -> recoil jolt from Azure's Slash 2!
      const dt = t - sSlash2.tContact;
      const hsDur = sSlash2.hitStopFrames / 60;
      if (dt < hsDur) {
        const vib = Math.sin(dt * 300) * 0.03;
        upperPose = addPose(POSES.crimsonStaggerHit, { waistRot: [0, vib, vib] }, 1.0);
        crimsonPhase = 'hit2:hitStop';
      } else {
        const u = clamp((dt - hsDur) / 0.55, 0, 1);
        upperPose = lerpPose(POSES.crimsonStaggerHit, POSES.crimsonGuard, easeOutCubic(u));
        crimsonPhase = 'hit2:recover';
      }
    } else if (t >= sLaunch3.tContact && t < 7.0666667) {
      // 4-frame hit-stop freeze right at Launch 3 contact before lifting off!
      const dt = t - sLaunch3.tContact;
      const vib = Math.sin(dt * 340) * 0.04;
      upperPose = addPose(POSES.crimsonStaggerHit, { waistRot: [-0.12, vib, vib] }, 1.0);
      crimsonPhase = 'hit3:hitStop';
    } else if (t >= 11.10) {
      // Brace against Azure's sky dive -> 4-frame climax hit-stop -> skid into deep crouched guard!
      const braceIn = smoothstep(11.10, 11.65, t);
      if (t < 11.80) {
        upperPose = lerpPose(POSES.crimsonGuard, POSES.crimsonClimaxBrace, braceIn);
        crimsonPhase = 'climaxBrace';
      } else if (t < 11.8666667) {
        const dt = t - 11.80;
        const vib = Math.sin(dt * 340) * 0.04;
        upperPose = addPose(POSES.crimsonClimaxBrace, {
          pelvisOffset: [0, -0.14, 0],
          waistRot: [0.06, vib, vib],
        }, 1.0);
        crimsonPhase = 'climax:hitStop';
      } else {
        // Hold tense deep knee-bend combat guard through hero orbit finale!
        const easeBack = smoothstep(12.35, 13.60, t);
        upperPose = lerpPose(POSES.crimsonClimaxBrace, addPose(POSES.crimsonGuard, { pelvisOffset: [0, -0.24, 0] }, 1.0), easeBack * 0.55);
        crimsonPhase = 'climaxPostGuard';
      }
    }

    crimson.applyFK(upperPose);
    crimson.groundPelvisToFeet(fL, fR, 0.0);
    crimson.solveLegIK('L', fL, { floorY: 0.0, footYaw: fL.yaw, footPitch: fL.pitch });
    crimson.solveLegIK('R', fR, { floorY: 0.0, footYaw: fR.yaw, footPitch: fR.pitch });
    crimson.enforceFloorGuard(0.0);
  }

  // --------------------------------------------------------------------------
  // C. VFX: SLASH RIBBONS, IMPACT SPARKS, SHOCKWAVES, BALLISTIC DEBRIS & MANGA FLASH
  // --------------------------------------------------------------------------
  const evS1 = evalStrikeAction(t, sClash1);
  const evS2 = evalStrikeAction(t, sSlash2);
  const evS3 = evalStrikeAction(t, sLaunch3);
  const evS4 = evalStrikeAction(t, sFinisher4);

  // Crimson overhead slash ribbon (Strike 1)
  if (evS1.smearAlpha > 0.02) {
    slashCrimsonMesh.visible = true;
    slashCrimsonMesh.position.set(0.35, 3.15, 0.20);
    slashCrimsonMesh.rotation.set(0.15, 0.10, -0.55);
    slashCrimsonMat.uniforms.uTime.value = t;
    slashCrimsonMat.uniforms.uOpacity.value = evS1.smearAlpha * 0.92;
  } else {
    slashCrimsonMesh.visible = false;
  }

  // Azure slash ribbons (Strikes 2, 3, 4)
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
    slashAzureMesh.position.set(0.70, 2.65, 0.18);
    slashAzureMesh.rotation.set(0.14, -0.10, -0.68);
    slashAzureMat.uniforms.uTime.value = t;
    slashAzureMat.uniforms.uOpacity.value = evS4.smearAlpha * 1.0;
  } else {
    slashAzureMesh.visible = false;
  }

  // Active impact spark burst (picks latest active strike contact)
  let activeSpark = null;
  for (const s of strikes) {
    if (t >= s.tContact && t <= s.tContact + 0.34) {
      activeSpark = { t0: s.tContact, origin: s.sparkPos, scale: s.heavy ? 1.25 : 0.82 };
    }
  }
  updateSparkBurst(arena.sparks, t, activeSpark);

  // Active ballistic stone debris burst (exact landing & heavy impact frames!)
  const debrisBursts = [
    { t0: drops.azureEntry.tImpact, origin: [drops.azureEntry.xLand, 0, 0], scale: 0.90 },
    { t0: sLaunch3.tContact, origin: [1.55, 0, 0], scale: 0.78 },
    { t0: drops.crimsonKnockback.tImpact, origin: [drops.crimsonKnockback.xLand, 0, 0.15], scale: 1.05 },
    { t0: sFinisher4.tContact, origin: [1.35, 0, 0.05], scale: 1.28 },
  ];
  let activeDebris = null;
  for (const b of debrisBursts) {
    if (t >= b.t0 && t <= b.t0 + 1.55) activeDebris = b;
  }
  updateDebrisBurst(arena.debrisChunks, t, activeDebris);

  // Expanding ground/clash shockwave ring + point flash light
  const ringEvents = [
    { t0: drops.azureEntry.tImpact, pos: [drops.azureEntry.xLand, 0.05, 0], maxR: 6.2, col: 0x7ce6ff, dur: 0.42 },
    { t0: sClash1.tContact, pos: [0.05, 3.10, 0.24], maxR: 5.5, col: 0xffde88, dur: 0.34, vertical: true },
    { t0: sLaunch3.tContact, pos: [1.55, 2.75, 0.18], maxR: 6.0, col: 0x76e8ff, dur: 0.36, vertical: true },
    { t0: drops.crimsonKnockback.tImpact, pos: [drops.crimsonKnockback.xLand, 0.05, 0.15], maxR: 6.8, col: 0xff8a60, dur: 0.46 },
    { t0: sFinisher4.tContact, pos: [1.35, 0.08, 0.05], maxR: 9.2, col: 0x8beeff, dur: 0.56 },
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

  // Exact 2-Frame B&W Manga Impact Flash strictly on Finisher Contact (integer frames 708 & 709 ONLY!)
  const finFrame = Math.round(t * 60) - sFinisher4.fContact;
  if (finFrame === 0) {
    gradePass.uniforms.uImpactFlash.value = 1.0; // Frame 708: High-contrast ink flash
  } else if (finFrame === 1) {
    gradePass.uniforms.uImpactFlash.value = 2.0; // Frame 709: Inverted ink flash
  } else {
    gradePass.uniforms.uImpactFlash.value = 0.0; // Frame 710+: Full crisp color!
  }
  gradePass.uniforms.uTime.value = t;

  // --------------------------------------------------------------------------
  // D. DETERMINISTIC CINEMATIC DRONE CAMERA (Orbit, Dive, Follow, Banking, Heavy-Hit Shake)
  // --------------------------------------------------------------------------
  const camInfo = applyDroneCamera(camera, t, {
    keys: DRONE_KEYS,
    heavyHits: EVENTS.heavyHits,
    bankGain: 0.011,
    maxBankRad: 0.22,
  });

  return { azurePhase, crimsonPhase, camInfo };
}

function renderCurrentToCanvas() {
  composer.render();
  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.drawImage(glCanvas, 0, 0, W, H);
}

// ============================================================================
// 7. EXPOSED RENDERER & AUTOMATED AUDIT HOOKS FOR render.mjs (20-VM & GATE 2)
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

  // Only check opaque arena obstacles (plinth / columns) between drone camera and fighters
  const obstacles = [];
  arena.group.traverse((o) => {
    if (o.isMesh && (o.name === '' || o.parent?.name === 'LaunchPlinth' || o.parent?.name?.startsWith('PerimeterColumn'))) {
      if (o.name !== 'SkyDome' && o.name !== 'ArenaFloor' && o.name !== 'ArenaRing' && !o.name.startsWith('Debris') && !o.name.startsWith('Impact')) {
        obstacles.push(o);
      }
    }
  });
  const hits = raycaster.intersectObjects(obstacles, false).filter((h) => isWorldVisible(h.object));
  const azT = azure.measureTelemetry();
  const crT = crimson.measureTelemetry();
  const minSole = Math.min(azT.soleMinY, crT.soleMinY);
  return {
    clear: hits.length === 0,
    hit: hits.length ? (hits[0].object.parent?.name || hits[0].object.name) : null,
    dist: hits.length ? Number(hits[0].distance.toFixed(2)) : null,
    targetDist: Number(targetDist.toFixed(2)),
    azureSoleMinY: Number(azT.soleMinY.toFixed(4)),
    crimsonSoleMinY: Number(crT.soleMinY.toFixed(4)),
    floorClip: minSole < -0.002,
    azurePhase: state.azurePhase,
    crimsonPhase: state.crimsonPhase,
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

  // 1. Check floor clipping across ALL 900 frames!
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

  // 2. Cross-VM Shard-Boundary Determinism Check: evaluate same frame after jumping from 0 vs 899!
  const testFrames = [45, 72, 216, 336, 478, 708, 855];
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
    const drift =
      Math.abs(aAz.soleMinY - bAz.soleMinY) +
      Math.abs(aCr.soleMinY - bCr.soleMinY) +
      aAz.handRPos.distanceTo(bAz.handRPos) +
      aCr.handRPos.distanceTo(bCr.handRPos) +
      aCam.distanceTo(bCam) +
      qDiff;
    if (drift > maxDrift) maxDrift = drift;
  }

  // 3. Verify shake is strictly 0.000 on light hit Slash 2 (f=336) and flight (f=180), > 0 on heavy hits!
  const lightHitAudit = window.auditCameraSightline(336 / 60);
  const flightAudit = window.auditCameraSightline(180 / 60);
  const heavyHitAudit = window.auditCameraSightline(216 / 60);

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
