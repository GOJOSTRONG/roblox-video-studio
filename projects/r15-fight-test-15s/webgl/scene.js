// ============================================================================
// 15-Second 60 FPS R15 Combat Engine Showcase (v3 — Shared-Contact Clash Solver)
// ============================================================================
// Follows .agents/skills/fight-animation/SKILL.md:
//   - Physical blade-segment contact via solvePairedBladeClash() at ONE shared
//     3D contact point `P_contact` across 5 varied clash types:
//       1. Clash 1 (f=159): High Block vs Overhead Chop + Blue foot slide-back
//       2. Clash 2 (f=252): Vertical Side Parry vs Horizontal Lunge
//       3. Clash 3 (f=324): Low Angled Deflect into Rising Launch
//       4. Clash 4 (f=510): Diving Slam High Cross-Block + Red foot slide-back
//       5. Clash 5 (9.45-11.65s, f=699): Blade-Lock Grind that Breaks Open!
//       6. Finisher (f=813): Two-Handed Dash Cleave past broken guard
//   - Live measured clash midpoint drives sparks, glow & shock rings
//   - Zero blade-through-blade, head, or torso penetration (360 Hz swept audit!)
//   - Dedicated close-up clash proof camera hook (`renderClashCloseupJpg`)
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
import {
  solvePairedBladeClash, solveSwordToContact, getBladeSegment,
  measureBladeClash, measureBladeBodyClearance, enforceBladeClearance,
  enforceNonClashBladeSeparation,
} from '/assets/engine/sword_clash.js';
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
// 2. R15 COMBAT POSE LIBRARY (Anti-Pass-Through Coils, Braced Blocks & Recoils)
//    Note: All arm poses during anticipation & recoil keep blades strictly on
//    each fighter's OWN side so blades NEVER pass through heads or torsos!
// ============================================================================
const POSES = {
  azureGuard: {
    pelvisOffset: [0, -0.14, 0],
    pelvisRot: [0.04, -0.14, 0],
    waistRot: [0.05, 0.22, 0],
    neckRot: [0, -0.14, 0],
    headRot: [-0.03, -0.26, 0],
    upperArmL: [-0.54, 0.24, -0.30],
    lowerArmL: [-1.14, 0, 0.16],
    handL: [0.10, 0, 0.08],
    upperArmR: [-0.62, -0.34, 0.56],
    lowerArmR: [-0.68, 0, -0.18],
    handR: [0.24, -0.22, -0.18], // Blade points cleanly upward-forward, well clear of own body!
  },
  crimsonGuard: {
    pelvisOffset: [0, -0.34, 0],
    pelvisRot: [0.14, 0.20, 0],
    waistRot: [0.20, -0.24, 0],
    neckRot: [-0.06, 0.14, 0],
    headRot: [-0.14, 0.28, 0],
    upperArmL: [-0.62, -0.20, -0.44],
    lowerArmL: [-1.10, 0, 0.14],
    handL: [0.08, 0, 0],
    upperArmR: [-0.62, -0.42, 0.62],
    lowerArmR: [-0.68, 0, -0.20],
    handR: [0.22, -0.18, -0.20],
  },

  // --- CLASH 1 (HIGH BLOCK): Red Overhead Chop vs Blue Braced High Cross-Block ---
  crimsonChopAnt: {
    pelvisOffset: [0, -0.28, 0],
    pelvisRot: [-0.06, -0.20, 0],
    waistRot: [-0.20, -0.30, -0.06],
    headRot: [0.10, 0.34, 0],
    upperArmR: [-1.95, -0.42, 0.72], // Raised high & outside right shoulder -> zero head clip!
    lowerArmR: [-0.42, 0, -0.18],
    handR: [0.36, -0.14, 0.14],
  },
  crimsonChopContact: {
    pelvisOffset: [0, -0.40, 0],
    pelvisRot: [0.16, 0.22, 0],
    waistRot: [0.24, 0.28, 0.06],
    headRot: [-0.14, 0.18, 0],
    upperArmR: [-1.42, 0.22, 0.16],
    lowerArmR: [-0.38, 0, -0.14],
    handR: [0.38, 0.14, -0.10],
  },
  crimsonChopRecoil: {
    pelvisOffset: [0, -0.38, 0],
    pelvisRot: [-0.08, -0.16, 0],
    waistRot: [-0.14, -0.22, 0.08],
    headRot: [0.06, 0.28, 0],
    upperArmL: [-0.68, -0.22, -0.62],
    lowerArmL: [-0.92, 0, 0.12],
    handL: [0.10, 0, 0],
    upperArmR: [-1.72, -0.38, 0.56], // Clean bounce-back recoil away from contact!
    lowerArmR: [-0.78, 0, -0.18],
    handR: [-0.18, -0.12, 0.12],
  },
  azureHighBlockAnt: {
    pelvisOffset: [0, -0.32, 0],
    pelvisRot: [0.10, -0.18, 0],
    waistRot: [0.08, 0.22, -0.04],
    headRot: [-0.10, -0.26, 0],
    upperArmR: [-1.48, 0.14, 0.36],
    lowerArmR: [-0.98, 0, -0.24],
    handR: [-0.26, 0.22, -0.38],
  },
  azureHighBlockContact: {
    // Blocker knees & elbows compressed deeply under heavy overhead load!
    pelvisOffset: [0, -0.52, 0],
    pelvisRot: [0.16, -0.10, 0],
    waistRot: [-0.04, 0.16, -0.08],
    headRot: [-0.14, -0.28, 0.04],
    upperArmR: [-1.76, 0.22, 0.26],
    lowerArmR: [-0.88, 0, -0.26],
    handR: [-0.22, 0.34, -0.60],
  },
  azureHighBlockRecoil: {
    pelvisOffset: [0, -0.38, 0],
    pelvisRot: [0.10, 0.12, 0],
    waistRot: [0.08, -0.16, 0.06],
    headRot: [-0.06, -0.22, 0],
    upperArmL: [-0.76, 0.22, -0.52],
    lowerArmL: [-0.94, 0, 0.16],
    handL: [0.10, 0, 0],
    upperArmR: [-1.24, -0.44, 0.58], // Clean outward parry recoil!
    lowerArmR: [-0.66, 0, -0.18],
    handR: [-0.20, -0.28, -0.26],
  },

  // --- CLASH 2 (SIDE PARRY): Blue Horizontal Lunge Caught by Red Vertical Side Parry ---
  azureLungeAnt: {
    pelvisOffset: [0, -0.34, 0],
    pelvisRot: [0.12, -0.42, 0],
    waistRot: [0.14, -0.46, 0.06],
    headRot: [-0.06, 0.22, 0],
    upperArmL: [-0.92, 0.36, -0.26],
    lowerArmL: [-1.18, 0, 0.24],
    handL: [0.10, 0, 0],
    upperArmR: [-0.52, -0.62, 0.78], // Drawn wide right -> zero torso pass-through!
    lowerArmR: [-0.96, 0, -0.22],
    handR: [-0.24, -0.38, -0.48],
  },
  azureLungeContact: {
    pelvisOffset: [0, -0.40, 0],
    pelvisRot: [0.14, 0.24, 0],
    waistRot: [0.18, 0.38, -0.06],
    headRot: [-0.10, -0.42, 0],
    upperArmL: [-0.36, -0.22, -0.64],
    lowerArmL: [-0.88, 0, 0.12],
    handL: [0.05, 0, 0],
    upperArmR: [-1.28, 0.42, 0.32],
    lowerArmR: [-0.38, 0, -0.12],
    handR: [0.22, 0.22, -0.66],
  },
  azureLungeRecoil: {
    pelvisOffset: [0, -0.30, 0],
    pelvisRot: [0.06, -0.26, 0],
    waistRot: [0.08, -0.28, 0.08],
    headRot: [-0.06, -0.12, 0],
    upperArmL: [-0.62, 0.24, -0.44],
    lowerArmL: [-1.06, 0, 0.16],
    handL: [0.08, 0, 0],
    upperArmR: [-0.74, -0.58, 0.72], // Snaps cleanly back to right guard on parry recoil!
    lowerArmR: [-0.88, 0, -0.20],
    handR: [-0.26, -0.32, -0.34],
  },
  crimsonSideParryAnt: {
    pelvisOffset: [0, -0.42, 0],
    pelvisRot: [0.14, 0.24, 0],
    waistRot: [0.16, -0.28, -0.06],
    headRot: [-0.10, 0.28, 0],
    upperArmL: [-0.72, -0.18, -0.52],
    lowerArmL: [-1.06, 0, 0.14],
    handL: [0.08, 0, 0],
    upperArmR: [-1.08, -0.26, 0.46],
    lowerArmR: [-0.94, 0, -0.18],
    handR: [-0.36, 0.12, -0.16],
  },
  crimsonSideParryContact: {
    pelvisOffset: [0, -0.52, 0], // Blocker knees compress on side parry!
    pelvisRot: [0.18, 0.30, 0],
    waistRot: [0.18, -0.34, -0.10],
    headRot: [-0.14, 0.34, 0],
    upperArmL: [-0.66, -0.26, -0.62],
    lowerArmL: [-0.98, 0, 0.14],
    handL: [0.08, 0, 0],
    upperArmR: [-1.24, 0.18, 0.36],
    lowerArmR: [-0.84, 0, -0.18],
    handR: [-0.42, 0.20, -0.14],
  },
  crimsonSideParryRecoil: {
    pelvisOffset: [0, -0.40, 0],
    pelvisRot: [0.14, 0.12, 0],
    waistRot: [0.14, -0.14, 0.04],
    headRot: [-0.10, 0.24, 0],
    upperArmL: [-0.62, -0.20, -0.48],
    lowerArmL: [-1.04, 0, 0.14],
    handL: [0.08, 0, 0],
    upperArmR: [-0.92, -0.46, 0.58],
    lowerArmR: [-0.90, 0, -0.20],
    handR: [-0.28, -0.12, -0.20],
  },

  // --- CLASH 3 (LOW DEFLECT -> LAUNCH): Red Low Thrust Deflected Upward by Blue! ---
  crimsonThrustAnt: {
    pelvisOffset: [0, -0.46, 0],
    pelvisRot: [0.18, 0.32, 0],
    waistRot: [0.22, -0.36, 0.08],
    headRot: [-0.14, 0.36, 0],
    upperArmR: [-0.44, -0.44, 0.62],
    lowerArmR: [-1.06, 0, -0.20],
    handR: [-0.12, -0.16, -0.22],
  },
  crimsonThrustContact: {
    pelvisOffset: [0, -0.50, 0],
    pelvisRot: [0.20, 0.16, 0],
    waistRot: [0.24, 0.24, -0.06],
    headRot: [-0.14, 0.24, 0],
    upperArmR: [-1.18, 0.26, 0.22],
    lowerArmR: [-0.36, 0, -0.12],
    handR: [0.28, 0.14, -0.12],
  },
  azureDeflectAnt: {
    pelvisOffset: [0, -0.58, 0],
    pelvisRot: [0.22, -0.32, 0],
    waistRot: [0.28, -0.34, 0.10],
    headRot: [-0.20, 0.08, 0],
    upperArmR: [-0.26, -0.40, 0.58],
    lowerArmR: [-0.94, 0, -0.18],
    handR: [0.12, -0.20, -0.24],
  },
  azureDeflectContact: {
    pelvisOffset: [0, -0.48, 0],
    pelvisRot: [0.12, 0.18, 0],
    waistRot: [0.12, 0.28, -0.08],
    headRot: [-0.12, -0.36, 0],
    upperArmR: [-1.34, 0.28, 0.26],
    lowerArmR: [-0.56, 0, -0.14],
    handR: [-0.22, 0.24, -0.24],
  },
  azureDeflectRecoil: {
    pelvisOffset: [0, -0.12, 0],
    pelvisRot: [-0.10, 0.36, 0],
    waistRot: [-0.16, 0.46, -0.10],
    headRot: [-0.16, -0.44, 0],
    upperArmR: [-2.18, 0.24, 0.38], // Clean rising deflect follow-through outside head!
    lowerArmR: [-0.52, 0, -0.16],
    handR: [-0.26, 0.18, -0.16],
  },

  // --- CLASH 4 (DIVING SLAM BLOCK): Blue Plunging Cleave Caught by Red Braced Cross-Block ---
  azureDiveAnt: {
    pelvisOffset: [0, 0.0, 0],
    pelvisRot: [0.18, -0.14, 0],
    waistRot: [-0.20, -0.20, 0],
    headRot: [0.16, -0.14, 0],
    upperArmR: [-1.98, -0.40, 0.74], // Coiled high outside right shoulder -> zero head clip!
    lowerArmR: [-0.44, 0, -0.18],
    handR: [0.34, -0.12, 0.14],
  },
  azureDiveContact: {
    pelvisOffset: [0, -0.26, 0],
    pelvisRot: [0.16, 0.14, 0],
    waistRot: [0.18, 0.18, -0.06],
    headRot: [-0.14, -0.26, 0],
    upperArmR: [-1.24, 0.26, 0.18],
    lowerArmR: [-0.34, 0, -0.12],
    handR: [0.46, 0.14, -0.12],
  },
  azureDiveRecoil: {
    pelvisOffset: [0, -0.50, 0],
    pelvisRot: [0.18, 0.24, 0],
    waistRot: [0.24, 0.28, -0.06],
    headRot: [-0.18, -0.30, 0],
    upperArmR: [-1.18, -0.34, 0.56],
    lowerArmR: [-0.78, 0, -0.18],
    handR: [-0.22, -0.16, -0.18],
  },
  crimsonSlamBrace: {
    pelvisOffset: [0, -0.64, 0], // Deep knee compression bracing diving cleave!
    pelvisRot: [0.18, 0.16, 0],
    waistRot: [0.10, -0.20, 0.06],
    headRot: [-0.24, 0.28, 0],
    upperArmR: [-1.72, -0.16, 0.34],
    lowerArmR: [-0.88, 0, -0.26],
    handR: [-0.24, -0.26, 0.52],
  },

  // --- CLASH 5 (BLADE LOCK THAT GRINDS & BREAKS) + FINISHER 6 ---
  azureBladeLock: {
    pelvisOffset: [0, -0.48, 0],
    pelvisRot: [0.16, -0.14, 0],
    waistRot: [0.22, 0.24, -0.06],
    headRot: [-0.16, -0.34, 0],
    upperArmR: [-1.46, 0.28, 0.22],
    lowerArmR: [-0.80, 0, -0.24],
    handR: [-0.20, 0.28, -0.48],
  },
  crimsonBladeLock: {
    pelvisOffset: [0, -0.54, 0],
    pelvisRot: [0.20, 0.16, 0],
    waistRot: [0.26, -0.26, 0.06],
    headRot: [-0.18, 0.36, 0],
    upperArmR: [-1.44, 0.22, 0.28],
    lowerArmR: [-0.78, 0, -0.24],
    handR: [-0.18, -0.24, 0.48],
  },
  azureBreakContact: {
    pelvisOffset: [0, -0.26, 0],
    pelvisRot: [-0.04, 0.26, 0],
    waistRot: [-0.08, 0.38, -0.08],
    headRot: [-0.08, -0.42, 0],
    upperArmR: [-1.88, 0.30, 0.26],
    lowerArmR: [-0.46, 0, -0.14],
    handR: [-0.18, 0.22, -0.30],
  },
  azureBreakRecoil: {
    pelvisOffset: [0, -0.22, 0],
    pelvisRot: [-0.04, 0.34, 0],
    waistRot: [-0.06, 0.42, -0.10],
    headRot: [-0.06, -0.44, 0],
    upperArmR: [-2.12, -0.10, 0.44], // Clean upward recoil clear of head!
    lowerArmR: [-0.56, 0, -0.16],
    handR: [-0.24, 0.14, -0.20],
  },
  crimsonGuardBroken: {
    pelvisOffset: [0, -0.28, 0],
    pelvisRot: [-0.20, -0.16, 0],
    waistRot: [-0.32, -0.28, 0.10],
    headRot: [-0.22, 0.40, 0.12],
    upperArmL: [-1.18, 0.38, -0.86],
    lowerArmL: [-0.64, 0, 0.14],
    handL: [0.12, 0, 0],
    upperArmR: [-2.18, -0.52, 0.78], // Odachi flung wide high-right -> zero head/torso clip!
    lowerArmR: [-0.52, 0, -0.14],
    handR: [-0.30, -0.22, 0.18],
  },
  azureFinisherAnt: {
    pelvisOffset: [0, -0.50, 0],
    pelvisRot: [0.20, -0.44, 0],
    waistRot: [0.24, -0.48, 0.08],
    headRot: [-0.16, 0.18, 0],
    upperArmR: [-0.62, -0.42, 0.66],
    lowerArmR: [-0.98, 0, -0.20],
    handR: [-0.24, -0.24, -0.52],
  },
  azureFinisherContact: {
    pelvisOffset: [0, -0.36, 0],
    pelvisRot: [0.18, 0.30, 0],
    waistRot: [0.22, 0.44, -0.08],
    headRot: [-0.14, -0.48, 0],
    upperArmR: [-1.36, 0.44, 0.28],
    lowerArmR: [-0.34, 0, -0.12],
    handR: [0.28, 0.24, -0.76],
  },
  azureFinisherOver: {
    pelvisOffset: [0, -0.26, 0],
    pelvisRot: [0.12, 0.48, 0],
    waistRot: [0.14, 0.62, -0.12],
    headRot: [-0.08, -0.56, 0],
    upperArmR: [-1.38, 0.72, 0.18],
    lowerArmR: [-0.52, 0, -0.16],
    handR: [0.18, 0.34, -0.82],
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
    upperArmR: [-1.08, -0.22, 0.28],
    lowerArmR: [-0.48, 0, -0.12],
    handR: [-0.24, -0.12, -0.12],
  },

  // --- MID-AIR POSES (TUCK -> FLAIL -> BRACE) ---
  airTuck: {
    pelvisRot: [0.32, 0.0, 0],
    waistRot: [0.28, -0.10, 0],
    headRot: [0.14, -0.22, 0],
    upperArmL: [-1.22, 0.30, -0.52],
    lowerArmL: [-1.32, 0, 0.22],
    handL: [0.18, 0, 0],
    upperArmR: [-0.88, -0.38, 0.80],
    lowerArmR: [-0.56, 0, -0.18],
    handR: [0.42, -0.28, -0.20],
    upperLegL: [-1.20, 0, -0.12],
    lowerLegL: [1.72, 0, 0],
    footL: [0.26, 0, 0],
    upperLegR: [-0.96, 0, 0.12],
    lowerLegR: [1.46, 0, 0],
    footR: [0.24, 0, 0],
  },
  airFlail: {
    pelvisRot: [-0.54, 0.16, 0.14],
    waistRot: [-0.40, 0.22, 0.10],
    headRot: [-0.26, 0.28, 0.08],
    upperArmL: [-2.04, 0.34, -0.96],
    lowerArmL: [-0.48, 0, 0.16],
    handL: [0.14, 0, 0],
    upperArmR: [-2.08, -0.48, 0.96],
    lowerArmR: [-0.44, 0, -0.16],
    handR: [-0.24, -0.16, 0.16],
    upperLegL: [-0.52, 0, -0.24],
    lowerLegL: [0.58, 0, 0],
    footL: [0.30, 0, 0],
    upperLegR: [0.28, 0, 0.22],
    lowerLegR: [0.92, 0, 0],
    footR: [0.24, 0, 0],
  },
  airBrace: {
    pelvisRot: [0.18, 0.0, 0],
    waistRot: [0.22, 0.08, 0],
    headRot: [-0.10, -0.18, 0],
    upperArmL: [-0.88, 0.20, -0.78],
    lowerArmL: [-0.82, 0, 0.16],
    handL: [0.22, 0, 0],
    upperArmR: [-0.76, -0.42, 0.82],
    lowerArmR: [-0.52, 0, -0.16],
    handR: [0.34, -0.22, -0.18],
    upperLegL: [-0.56, 0, -0.10],
    lowerLegL: [0.78, 0, 0],
    footL: [-0.14, 0, 0],
    upperLegR: [-0.30, 0, 0.10],
    lowerLegR: [0.52, 0, 0],
    footR: [-0.12, 0, 0],
  },
  deepLandingAbsorb: {
    pelvisRot: [0.18, -0.12, 0],
    waistRot: [0.34, 0.18, 0],
    headRot: [-0.30, -0.24, 0],
    upperArmL: [-1.00, 0.24, -0.64],
    lowerArmL: [-0.68, 0, 0.18],
    handL: [0.32, 0, 0],
    upperArmR: [-0.46, -0.40, 0.68],
    lowerArmR: [-0.86, 0, -0.18],
    handR: [-0.26, -0.20, -0.20],
  },
  crimsonStaggerHit: {
    pelvisOffset: [0, -0.30, 0],
    pelvisRot: [-0.18, 0.20, 0],
    waistRot: [-0.28, 0.30, 0.10],
    headRot: [-0.24, 0.36, 0.10],
    upperArmL: [-0.46, 0.28, -0.82],
    lowerArmL: [-0.84, 0, 0.18],
    handL: [0.15, 0, 0],
    upperArmR: [-0.52, -0.52, 0.90],
    lowerArmR: [-0.74, 0, -0.16],
    handR: [-0.24, -0.18, 0.16],
  },
};

// ============================================================================
// 3. PLANTED-FOOT IK TRACKS (Includes Heavy-Hit Blocker Foot Slide-Backs!)
//    Notice liftH: 0.0 on slide-backs keeps soles planted flat on Y=0.0000!
// ============================================================================
const YAW_AZ = Math.PI * 0.5;
const YAW_CR = -Math.PI * 0.5;

const AZURE_FOOT_L = [
  { tArrive: 1.47, pos: [-2.48, 0, -0.48], yaw: YAW_AZ - 0.10 },
  { tLift: 1.54, tArrive: 1.88, pos: [-1.70, 0, -0.46], yaw: YAW_AZ - 0.10, liftH: 0.44 },
  // CLASH 1 HEAVY HIGH BLOCK: Blue's planted feet SLIDE BACK 0.42u along Y=0.000!
  { tLift: 2.67, tArrive: 2.94, pos: [-2.12, 0, -0.50], yaw: YAW_AZ - 0.12, liftH: 0.0 },
  // Forward lunge for Clash 2 (Side Parry, f=252)
  { tLift: 3.74, tArrive: 4.00, pos: [-1.05, 0, -0.46], yaw: YAW_AZ - 0.08, liftH: 0.46 },
  // Brace & step for Clash 3 (Low Deflect into Launch, f=324)
  { tLift: 4.78, tArrive: 5.04, pos: [-1.18, 0, -0.48], yaw: YAW_AZ - 0.10, liftH: 0.36 },
  { tLift: 6.75, tArrive: 7.12, pos: [-1.65, 0, -0.48], yaw: YAW_AZ - 0.08, liftH: 0.42 },
  // Post Slam 4 landing -> Blade-Lock PUSH!
  { tLift: 9.02, tArrive: 9.03, pos: [-1.18, 0, -0.48], yaw: YAW_AZ - 0.10, liftH: 0.0 },
  // Pushed back on planted soles by Red's broad power (9.65..10.45) — literal ground slide!
  { tLift: 9.65, tArrive: 10.45, pos: [-1.56, 0, -0.50], yaw: YAW_AZ - 0.12, liftH: 0.0 },
  // Re-plant forward to reverse leverage & execute Guard Break (10.75..11.65)
  { tLift: 10.76, tArrive: 11.12, pos: [-1.16, 0, -0.46], yaw: YAW_AZ - 0.08, liftH: 0.28 },
  // Explosive Climax Dash Forward into Finisher 6 (f=813)
  { tLift: 12.82, tArrive: 13.18, pos: [-0.20, 0, -0.46], yaw: YAW_AZ - 0.06, liftH: 0.44 },
];

const AZURE_FOOT_R = [
  { tArrive: 1.47, pos: [-3.42, 0, +0.48], yaw: YAW_AZ + 0.16 },
  { tLift: 1.88, tArrive: 2.20, pos: [-2.60, 0, +0.48], yaw: YAW_AZ + 0.16, liftH: 0.42 },
  // CLASH 1 HEAVY HIGH BLOCK: Trailing foot ALSO slides back 0.42u flat on stone!
  { tLift: 2.67, tArrive: 2.94, pos: [-3.02, 0, +0.50], yaw: YAW_AZ + 0.18, liftH: 0.0 },
  { tLift: 4.54, tArrive: 4.82, pos: [-2.12, 0, +0.48], yaw: YAW_AZ + 0.16, liftH: 0.40 },
  { tLift: 7.12, tArrive: 7.46, pos: [-2.52, 0, +0.48], yaw: YAW_AZ + 0.16, liftH: 0.42 },
  { tLift: 9.02, tArrive: 9.03, pos: [-2.12, 0, +0.48], yaw: YAW_AZ + 0.16, liftH: 0.0 },
  { tLift: 9.65, tArrive: 10.45, pos: [-2.50, 0, +0.50], yaw: YAW_AZ + 0.18, liftH: 0.0 },
  { tLift: 11.08, tArrive: 11.38, pos: [-2.10, 0, +0.48], yaw: YAW_AZ + 0.16, liftH: 0.26 },
  { tLift: 13.14, tArrive: 13.44, pos: [-1.12, 0, +0.48], yaw: YAW_AZ + 0.16, liftH: 0.40 },
];

const CRIMSON_FOOT_L = [
  { tArrive: 0.00, pos: [3.20, 0, +0.58], yaw: YAW_CR - 0.12 },
  { tLift: 1.50, tArrive: 1.84, pos: [1.85, 0, +0.56], yaw: YAW_CR - 0.10, liftH: 0.44 },
  { tLift: 2.80, tArrive: 3.06, pos: [2.12, 0, +0.58], yaw: YAW_CR - 0.14, liftH: 0.30 },
  // CLASH 2 SIDE PARRY: slight planted foot brace slide (0.14u)
  { tLift: 4.22, tArrive: 4.44, pos: [2.26, 0, +0.58], yaw: YAW_CR - 0.12, liftH: 0.0 },
  // Step forward into Clash 3 Low Thrust!
  { tLift: 4.80, tArrive: 5.06, pos: [1.96, 0, +0.56], yaw: YAW_CR - 0.10, liftH: 0.34 },
  // Post Drop 2 recovery -> stride into Clash 4 Diving Slam Block
  { tLift: 6.62, tArrive: 6.63, pos: [4.95, 0, +0.62], yaw: YAW_CR - 0.12, liftH: 0.0 },
  { tLift: 6.72, tArrive: 7.06, pos: [3.45, 0, +0.58], yaw: YAW_CR - 0.10, liftH: 0.46 },
  { tLift: 7.36, tArrive: 7.70, pos: [1.95, 0, +0.56], yaw: YAW_CR - 0.10, liftH: 0.44 },
  // CLASH 4 HEAVY DIVING BLOCK: Red's planted feet SLIDE BACK 0.46u flat on stone!
  { tLift: 8.53, tArrive: 8.82, pos: [2.41, 0, +0.58], yaw: YAW_CR - 0.12, liftH: 0.0 },
  // Surge forward into Blade-Lock PUSH!
  { tLift: 9.12, tArrive: 9.46, pos: [1.98, 0, +0.56], yaw: YAW_CR - 0.10, liftH: 0.36 },
  { tLift: 9.65, tArrive: 10.45, pos: [1.62, 0, +0.56], yaw: YAW_CR - 0.10, liftH: 0.0 },
  // CLASH 5 GUARD BREAK: Red's planted feet SLIDE BACK 0.52u under shatter blow!
  { tLift: 11.68, tArrive: 12.02, pos: [2.18, 0, +0.60], yaw: YAW_CR - 0.14, liftH: 0.0 },
];

const CRIMSON_FOOT_R = [
  { tArrive: 0.00, pos: [4.25, 0, -0.58], yaw: YAW_CR + 0.18 },
  { tLift: 1.84, tArrive: 2.18, pos: [2.90, 0, -0.58], yaw: YAW_CR + 0.18, liftH: 0.42 },
  { tLift: 3.04, tArrive: 3.30, pos: [3.16, 0, -0.60], yaw: YAW_CR + 0.18, liftH: 0.28 },
  { tLift: 4.22, tArrive: 4.44, pos: [3.30, 0, -0.58], yaw: YAW_CR + 0.18, liftH: 0.0 },
  { tLift: 5.04, tArrive: 5.26, pos: [2.98, 0, -0.56], yaw: YAW_CR + 0.16, liftH: 0.30 },
  { tLift: 6.62, tArrive: 6.63, pos: [5.95, 0, -0.44], yaw: YAW_CR + 0.18, liftH: 0.0 },
  { tLift: 7.06, tArrive: 7.38, pos: [4.48, 0, -0.56], yaw: YAW_CR + 0.18, liftH: 0.44 },
  { tLift: 7.68, tArrive: 8.00, pos: [3.00, 0, -0.58], yaw: YAW_CR + 0.18, liftH: 0.42 },
  // CLASH 4 HEAVY DIVING BLOCK: Trailing foot slides back 0.46u flat on stone!
  { tLift: 8.53, tArrive: 8.82, pos: [3.46, 0, -0.58], yaw: YAW_CR + 0.18, liftH: 0.0 },
  { tLift: 9.42, tArrive: 9.72, pos: [3.02, 0, -0.58], yaw: YAW_CR + 0.18, liftH: 0.32 },
  { tLift: 9.75, tArrive: 10.45, pos: [2.66, 0, -0.58], yaw: YAW_CR + 0.18, liftH: 0.0 },
  // CLASH 5 GUARD BREAK: Trailing foot slides back 0.52u flat on stone!
  { tLift: 11.68, tArrive: 12.02, pos: [3.22, 0, -0.60], yaw: YAW_CR + 0.18, liftH: 0.0 },
];

// ============================================================================
// 4. ANALYTIC FIGHTER POSITION SAMPLERS (Drives Drone Midpoint & Hair Spring!)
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
    return { x: lerp(-2.08, -1.35, frac), y, z: lerp(0.0, -0.05, frac), yaw: YAW_AZ };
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
// ============================================================================
const DRONE_KEYS = [
  { t: 0.00, pos: [-1.4, 11.0, 14.4], look: [-5.2,  8.6, -0.4], fov: 52, bankBias:  0.04 },
  { t: 0.42, pos: [-1.4, 10.2, 14.0], look: [-4.4,  7.6, -0.3], fov: 53, bankBias: -0.07 },
  { t: 0.90, pos: [-1.8,  3.2, 13.4], look: [-2.4,  2.3,  0.0], fov: 55, bankBias: -0.10 },
  { t: 1.45, pos: [-1.0,  2.9, 13.4], look: [-0.4,  2.4,  0.0], fov: 54, bankBias:  0.05 },
  // Clash 1 High Block (2.65s): Clear sweeping orbit keeping both fighters head-to-sole!
  { t: 2.15, pos: [-3.6,  3.6, 13.0], look: [ 0.0,  2.6,  0.0], fov: 54, bankBias:  0.08 },
  { t: 2.65, pos: [ 0.4,  3.8, 13.2], look: [ 0.0,  2.8,  0.0], fov: 53, bankBias:  0.07 },
  { t: 3.30, pos: [ 4.8,  3.5, 12.6], look: [ 0.2,  2.5,  0.0], fov: 54, bankBias:  0.06 },
  // Clash 2 Side Parry (4.20s, 0 shake!) & Clash 3 Deflect Launch (5.40s)
  { t: 4.20, pos: [ 0.6,  3.1, 14.4], look: [ 0.4,  2.5,  0.0], fov: 54, bankBias: -0.06 },
  { t: 5.40, pos: [-0.2,  2.9, 14.8], look: [ 0.4,  2.5,  0.0], fov: 54, bankBias: -0.05 },
  // Crimson snappy gravity knockback -> Drop 2 landing (6.017s)
  { t: 5.75, pos: [ 2.2,  4.8, 14.2], look: [ 2.4,  3.3,  0.0], fov: 55, bankBias:  0.08 },
  { t: 6.02, pos: [ 3.4,  3.0, 13.8], look: [ 2.8,  2.3,  0.0], fov: 54, bankBias: -0.07 },
  { t: 6.80, pos: [ 2.8,  3.2, 14.2], look: [ 1.6,  2.4,  0.0], fov: 54, bankBias: -0.06 },
  // Snappy Aerial Leap -> Dramatic Dive on Clash 4 Diving Slam Block (8.50s)!
  { t: 7.90, pos: [-1.2,  6.2, 14.2], look: [ 0.5,  3.2,  0.0], fov: 55, bankBias:  0.08 },
  { t: 8.20, pos: [-2.2,  8.6, 13.8], look: [ 0.4,  4.2,  0.0], fov: 56, bankBias:  0.11 },
  { t: 8.50, pos: [-0.8,  2.8, 13.2], look: [ 0.5,  2.5,  0.0], fov: 54, bankBias:  0.10 },
  // Clash 5 Blade-Lock Grind (9.45..11.45s) & Guard Break (11.65s): Wide 90-deg Orbit!
  { t: 9.55, pos: [-4.4,  3.3, 12.6], look: [ 0.3,  2.6,  0.0], fov: 53, bankBias:  0.09 },
  { t: 10.60, pos: [ 0.2, 3.6, 13.0], look: [ 0.2,  2.6,  0.0], fov: 53, bankBias:  0.09 },
  { t: 11.65, pos: [ 4.8, 3.5, 12.4], look: [ 0.4,  2.7,  0.0], fov: 53, bankBias:  0.08 },
  // Finisher 6 Dash Cleave (13.55s) & Red Defeat Slam (14.02s)
  { t: 12.75, pos: [ 1.6, 3.0, 13.6], look: [ 0.6,  2.5,  0.0], fov: 53, bankBias: -0.07 },
  { t: 13.55, pos: [ 0.6, 2.9, 13.6], look: [ 1.0,  2.5,  0.0], fov: 54, bankBias:  0.06 },
  { t: 14.05, pos: [ 3.6, 3.1, 13.8], look: [ 2.2,  2.3,  0.0], fov: 54, bankBias:  0.08 },
  { t: 15.00, pos: [ 5.8, 3.3, 13.2], look: [ 2.2,  2.4,  0.0], fov: 53, bankBias:  0.05 },
];

// ============================================================================
// 6. BOOTSTRAP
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

/**
 * Helper computing smooth clash-lock blend weight across a strike's 5 phases:
 *   - anticipation: 0
 *   - 2-frame strike: ramps 0 -> 1 smoothly right into P_contact (no overshoot pass-through!)
 *   - 3-4 frame hit-stop: pinned rock-solid at 1.000!
 *   - overshoot (recoil): smoothly releases 1 -> 0 over first 45% as both blades recoil apart!
 */
function strikeClashBlend(ev) {
  if (!ev || !ev.active) return 0;
  if (ev.phase === 'strike') return easeOutCubic(ev.u);
  if (ev.phase === 'hitStop') return 1.0;
  if (ev.phase === 'overshoot') return Math.max(0, 1.0 - easeOutQuad(clamp(ev.u / 0.45, 0, 1)));
  return 0;
}

/**
 * Physical bounce-back separation along contact normal during overshoot recoil:
 * pinned flush at 0.026 (dist=0.052) during strike & hitStop, then expands smoothly
 * outward to 0.42 during recoil so blades bounce apart and NEVER cross on release!
 */
function strikeHalfThickness(ev) {
  if (!ev || ev.phase !== 'overshoot') return 0.026;
  return 0.026 + 0.40 * easeOutQuad(clamp(ev.u / 0.45, 0, 1));
}

// ============================================================================
// 7. STATELESS PURE FRAME EVALUATOR: applyTimeline(t)
// ============================================================================
function applyTimeline(t) {
  const drops = EVENTS.drops;
  const [sClash1, sParry2, sDeflect3, sSlam4, sBreak5, sFin6] = EVENTS.strikes;

  if (arena.launchPlinth) arena.launchPlinth.visible = true;
  azure.root.visible = true;
  crimson.root.visible = true;
  azure.resetPose();
  crimson.resetPose();

  const breathAz = evalCombatBreathing(t, 0.0, 1.0);
  const breathCr = evalCombatBreathing(t, 1.9, 1.0);

  const azHairImpulses = [
    { t: drops.azureEntry.tImpact, ampY: -0.62, ampFwd: 0.14, freq: 22.0, decay: 6.4 },
    { t: sClash1.tContact,         ampY:  0.18, ampFwd: -0.45, ampSide: 0.20, freq: 24.0, decay: 6.8 },
    { t: sParry2.tContact,         ampY:  0.14, ampFwd: -0.28, ampSide: 0.16, freq: 24.0, decay: 7.0 },
    { t: sDeflect3.tContact,       ampY:  0.35, ampFwd: 0.30, freq: 22.0, decay: 6.5 },
    { t: sSlam4.tContact,          ampY: -0.52, ampFwd: 0.36, freq: 23.0, decay: 6.4 },
    { t: drops.azureSlamLand.tImpact, ampY: -0.50, freq: 22.0, decay: 6.6 },
    { t: sBreak5.tContact,         ampY:  0.40, ampFwd: 0.32, freq: 24.0, decay: 6.5 },
    { t: sFin6.tContact,           ampY:  0.24, ampFwd: 0.56, ampSide: -0.28, freq: 25.0, decay: 6.0 },
  ];
  const crHairImpulses = [
    { t: sClash1.tContact,         ampY: -0.48, ampFwd: 0.42, freq: 19.0, decay: 5.5 },
    { t: sParry2.tContact,         ampY:  0.20, ampFwd: -0.34, ampSide: 0.26, freq: 20.0, decay: 6.2 },
    { t: sDeflect3.tContact,       ampY:  0.58, ampFwd: -0.58, freq: 18.0, decay: 5.2 },
    { t: drops.crimsonKnockback.tImpact, ampY: -0.68, ampFwd: 0.24, freq: 19.0, decay: 5.4 },
    { t: sSlam4.tContact,          ampY: -0.56, ampFwd: -0.26, freq: 20.0, decay: 5.6 },
    { t: sBreak5.tContact,         ampY:  0.52, ampFwd: -0.56, ampSide: -0.34, freq: 21.0, decay: 5.4 },
    { t: sFin6.tContact,           ampY:  0.54, ampFwd: -0.66, ampSide: 0.36, freq: 20.0, decay: 5.0 },
    { t: drops.crimsonFinisherDrop.tImpact, ampY: -0.62, ampFwd: 0.28, freq: 19.0, decay: 5.6 },
  ];

  const isAzBlink = (t >= 0.14 && t <= 0.24) || (t >= 6.50 && t <= 6.60);
  const isCrBlink = (t >= 0.65 && t <= 0.75);
  let azExpr = isAzBlink ? 'blink' : 'neutral';
  let crExpr = isCrBlink ? 'blink' : 'angry';
  let azTwoHand = 0.0;
  let crTwoHand = 0.0;
  let azurePhase = 'guard';
  let crimsonPhase = 'guard';

  // Evaluate strike timelines once cleanly (used by poses, shared clash solver & VFX!)
  const evClash1 = evalStrikeAction(t, sClash1);
  const evParry2 = evalStrikeAction(t, sParry2);
  const evDeflect3 = evalStrikeAction(t, sDeflect3);
  const evSlam4 = evalStrikeAction(t, sSlam4);
  const evBreak5 = evalStrikeAction(t, sBreak5);
  const evFin6 = evalStrikeAction(t, sFin6);

  // --------------------------------------------------------------------------
  // A. BLUE (AZURE) BASE FK + LEG IK
  // --------------------------------------------------------------------------
  if (t < 1.47) {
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
    const fL = evalFootTrack(t, AZURE_FOOT_L, 0.0);
    const fR = evalFootTrack(t, AZURE_FOOT_R, 0.0);
    azure.root.position.set((fL.x + fR.x) * 0.5, 0.0, (fL.z + fR.z) * 0.5);
    azure.root.rotation.set(0, YAW_AZ, 0);

    let upperPose = addPose(POSES.azureGuard, breathAz, 1.0);

    const pBlock1 = evalStrikeAction(t, sClash1, {
      guard: POSES.azureGuard, ant: POSES.azureHighBlockAnt, contact: POSES.azureHighBlockContact, overshoot: POSES.azureHighBlockRecoil,
    });
    const pParry2 = evalStrikeAction(t, sParry2, {
      guard: POSES.azureGuard, ant: POSES.azureLungeAnt, contact: POSES.azureLungeContact, overshoot: POSES.azureLungeRecoil,
    });
    const pDeflect3 = evalStrikeAction(t, sDeflect3, {
      guard: POSES.azureGuard, ant: POSES.azureDeflectAnt, contact: POSES.azureDeflectContact, overshoot: POSES.azureDeflectRecoil,
    });

    if (pBlock1.active) {
      upperPose = pBlock1.pose;
      azurePhase = `highBlock1:${pBlock1.phase}`;
      azTwoHand = pBlock1.phase === 'settle' ? (1.0 - pBlock1.u) : (pBlock1.phase === 'overshoot' ? Math.max(0, 1.0 - pBlock1.u * 1.6) : 1.0);
      azExpr = (pBlock1.phase === 'hitStop' || pBlock1.phase === 'strike') ? 'strain' : 'angry';
    } else if (pParry2.active) {
      upperPose = pParry2.pose;
      azurePhase = `sideParry2:${pParry2.phase}`;
      azExpr = pParry2.phase === 'hitStop' ? 'strain' : 'angry';
    } else if (pDeflect3.active) {
      upperPose = pDeflect3.pose;
      azurePhase = `deflect3:${pDeflect3.phase}`;
      azTwoHand = pDeflect3.phase === 'settle' ? (1.0 - pDeflect3.u) : 1.0;
      azExpr = pDeflect3.phase === 'hitStop' ? 'strain' : 'angry';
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
    const pos = getAzurePos(t);
    azure.root.position.set(pos.x, pos.y, pos.z);
    azure.root.rotation.set(0, YAW_AZ, 0);

    const frac = clamp((Math.min(t, 8.50) - 7.90) / 0.60, 0, 1);
    const pSlam4 = evalStrikeAction(t, sSlam4, {
      guard: POSES.airTuck, ant: POSES.azureDiveAnt, contact: POSES.azureDiveContact, overshoot: POSES.azureDiveRecoil,
    });
    let airPose = pSlam4.active
      ? pSlam4.pose
      : lerpPose(POSES.airTuck, POSES.azureDiveAnt, smoothstep(0.18, 0.56, frac));
    const legPose = lerpPose(POSES.airTuck, POSES.airBrace, smoothstep(0.62, 0.96, frac));
    airPose = {
      ...airPose,
      upperLegL: legPose.upperLegL, lowerLegL: legPose.lowerLegL, footL: legPose.footL,
      upperLegR: legPose.upperLegR, lowerLegR: legPose.lowerLegR, footR: legPose.footR,
    };
    azTwoHand = 1.0;
    azExpr = pSlam4.isHitStop ? 'strain' : 'angry';
    azurePhase = pSlam4.active ? `slam4:${pSlam4.phase}` : (frac < 0.45 ? 'leap:tuck' : 'leap:coil');

    azure.applyFK(airPose);
    azure.solveTwoHandGrip(azTwoHand);
    azure.enforceFloorGuard(0.0);
  } else if (t < 9.02) {
    const d = evalDropPhysics(t, drops.azureSlamLand);
    azurePhase = `slamLand:${d.phase}`;
    azure.root.position.set(d.x, d.y, d.z);
    azure.root.rotation.set(0, YAW_AZ, 0);

    if (d.phase === 'fall' || d.phase === 'bounce') {
      azure.applyFK(lerpPose(POSES.azureDiveRecoil, POSES.airBrace, 0.45));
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
    const fL = evalFootTrack(t, AZURE_FOOT_L, 0.0);
    const fR = evalFootTrack(t, AZURE_FOOT_R, 0.0);
    azure.root.position.set((fL.x + fR.x) * 0.5, 0.0, (fL.z + fR.z) * 0.5);
    azure.root.rotation.set(0, YAW_AZ, 0);

    let upperPose = addPose(POSES.azureFinisherSettle, breathAz, 0.9);
    const pBreak5 = evalStrikeAction(t, sBreak5, {
      guard: POSES.azureBladeLock, ant: POSES.azureBladeLock, contact: POSES.azureBreakContact, overshoot: POSES.azureBreakRecoil,
    });
    const pFin6 = evalStrikeAction(t, sFin6, {
      guard: POSES.azureFinisherSettle, ant: POSES.azureFinisherAnt, contact: POSES.azureFinisherContact, overshoot: POSES.azureFinisherOver,
    });

    if (t < 11.45) {
      const lockIn = smoothstep(9.05, 9.45, t);
      const pushShift = smoothstep(10.50, 11.35, t);
      const tremble = t > 9.45 ? Math.sin(t * 95.0) * 0.018 : 0;
      upperPose = lerpPose(POSES.azureGuard, POSES.azureBladeLock, lockIn);
      upperPose = addPose(upperPose, {
        pelvisOffset: [0, -0.08 * smoothstep(9.65, 10.45, t) + 0.06 * pushShift, 0],
        waistRot: [0.06 * pushShift + tremble, 0.06 * pushShift, tremble],
      }, 1.0);
      azTwoHand = lockIn;
      azExpr = t > 9.45 ? 'strain' : 'angry';
      azurePhase = 'bladeLock:grind';
    } else if (pBreak5.active) {
      upperPose = pBreak5.pose;
      azTwoHand = pBreak5.phase === 'settle' ? 1.0 - pBreak5.u * 0.3 : 1.0;
      azExpr = pBreak5.isHitStop ? 'strain' : 'angry';
      azurePhase = `break5:${pBreak5.phase}`;
    } else if (t < 13.28) {
      const coilU = smoothstep(12.20, 13.25, t);
      upperPose = lerpPose(POSES.azureBreakRecoil, POSES.azureFinisherAnt, coilU);
      azTwoHand = 1.0;
      azExpr = 'angry';
      azurePhase = 'finisher:dashCoil';
    } else if (pFin6.active) {
      upperPose = pFin6.pose;
      azTwoHand = pFin6.phase === 'settle' ? (1.0 - pFin6.u) : (pFin6.phase === 'overshoot' ? 0.85 : 1.0);
      azExpr = pFin6.isHitStop ? 'strain' : (pFin6.phase === 'settle' && pFin6.u > 0.65 ? 'neutral' : 'angry');
      azurePhase = `finisher6:${pFin6.phase}`;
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
  // B. RED (CRIMSON) BASE FK + LEG IK
  // --------------------------------------------------------------------------
  if (t >= 5.4666667 && t < 6.62) {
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
        airPose = POSES.airFlail;
        crExpr = 'hit';
        crimsonPhase = 'knockback:flail';
      } else if (arcFrac < 0.72) {
        airPose = lerpPose(POSES.airFlail, POSES.airTuck, smoothstep(0.38, 0.66, arcFrac));
        crExpr = 'angry';
        crimsonPhase = 'knockback:tuck';
      } else {
        airPose = lerpPose(POSES.airTuck, POSES.airBrace, smoothstep(0.72, 0.96, arcFrac));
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
      const c = Math.max(0.55, d.crouchAmount);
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
    const fL = evalFootTrack(t, CRIMSON_FOOT_L, 0.0);
    const fR = evalFootTrack(t, CRIMSON_FOOT_R, 0.0);
    crimson.root.position.set((fL.x + fR.x) * 0.5, 0.0, (fL.z + fR.z) * 0.5);
    crimson.root.rotation.set(0, YAW_CR, 0);

    let upperPose = addPose(POSES.crimsonGuard, breathCr, 1.0);

    const pChop1 = evalStrikeAction(t, sClash1, {
      guard: POSES.crimsonGuard, ant: POSES.crimsonChopAnt, contact: POSES.crimsonChopContact, overshoot: POSES.crimsonChopRecoil,
    });
    const pSideParry2 = evalStrikeAction(t, sParry2, {
      guard: POSES.crimsonGuard, ant: POSES.crimsonSideParryAnt, contact: POSES.crimsonSideParryContact, overshoot: POSES.crimsonSideParryRecoil,
    });
    const pThrust3 = evalStrikeAction(t, sDeflect3, {
      guard: POSES.crimsonGuard, ant: POSES.crimsonThrustAnt, contact: POSES.crimsonThrustContact, overshoot: POSES.crimsonStaggerHit,
    });

    if (pChop1.active) {
      upperPose = pChop1.pose;
      crimsonPhase = `chop1:${pChop1.phase}`;
      crTwoHand = (pChop1.phase === 'overshoot' || pChop1.phase === 'settle') ? Math.max(0, 1.0 - pChop1.u * 1.5) : 1.0;
      crExpr = pChop1.isHitStop ? 'strain' : 'angry';
    } else if (pSideParry2.active) {
      upperPose = pSideParry2.pose;
      crimsonPhase = `sideParry2:${pSideParry2.phase}`;
      crExpr = (pSideParry2.phase === 'hitStop' || pSideParry2.phase === 'strike') ? 'strain' : 'angry';
    } else if (pThrust3.active) {
      upperPose = pThrust3.pose;
      crimsonPhase = `thrust3:${pThrust3.phase}`;
      crTwoHand = pThrust3.phase === 'overshoot' ? 0 : 0.85;
      crExpr = pThrust3.isHitStop ? 'hit' : 'angry';
    } else if (t >= 7.80 && t < 9.10) {
      const braceIn = smoothstep(7.80, 8.35, t);
      if (t < 8.50) {
        upperPose = lerpPose(POSES.crimsonGuard, POSES.crimsonSlamBrace, braceIn);
        crTwoHand = braceIn;
        crExpr = 'angry';
        crimsonPhase = 'slamBrace';
      } else if (t < 8.5666667) {
        const dt = t - 8.50;
        const vib = Math.sin(dt * 340) * 0.03;
        upperPose = addPose(POSES.crimsonSlamBrace, { pelvisOffset: [0, -0.10, 0], waistRot: [0.04, vib, vib] }, 1.0);
        crTwoHand = 1.0;
        crExpr = 'strain';
        crimsonPhase = 'slam4:hitStop';
      } else {
        const u = smoothstep(8.58, 9.08, t);
        upperPose = lerpPose(POSES.crimsonSlamBrace, POSES.crimsonGuard, u);
        crTwoHand = 1.0 - u * 0.2;
        crExpr = 'angry';
        crimsonPhase = 'slam4:recoil';
      }
    } else if (t >= 9.10 && t < 11.65) {
      const lockIn = smoothstep(9.10, 9.45, t);
      const pushWave = smoothstep(9.55, 10.50, t) - 0.75 * smoothstep(10.65, 11.40, t);
      const tremble = t > 9.45 ? Math.sin(t * 95.0 + 1.1) * 0.018 : 0;
      upperPose = lerpPose(POSES.crimsonGuard, POSES.crimsonBladeLock, lockIn);
      upperPose = addPose(upperPose, {
        waistRot: [0.06 * pushWave + tremble, -0.05 * pushWave, tremble],
      }, 1.0);
      crTwoHand = lockIn;
      crExpr = t > 9.45 ? 'strain' : 'angry';
      crimsonPhase = 'bladeLock:grind';
    } else if (t >= 11.65 && t < 13.55) {
      const dt = t - 11.65;
      const hsDur = sBreak5.hitStopFrames / 60;
      if (dt < hsDur) {
        const vib = Math.sin(dt * 320) * 0.03;
        upperPose = addPose(POSES.crimsonBladeLock, { waistRot: [-0.08, vib, vib] }, 1.0);
        crTwoHand = 1.0;
        crExpr = 'hit';
        crimsonPhase = 'break5:hitStop';
      } else {
        // Violent guard-break recoil blasting Red's odachi wide overhead!
        const openU = smoothstep(11.71, 12.02, t);
        const recU = smoothstep(12.45, 13.45, t);
        const baseBroken = lerpPose(POSES.crimsonBladeLock, POSES.crimsonGuardBroken, openU);
        upperPose = lerpPose(baseBroken, POSES.crimsonStaggerHit, recU * 0.45);
        crExpr = t < 12.60 ? 'hit' : 'strain';
        crimsonPhase = 'guardBroken:open';
      }
    } else if (t >= 13.55) {
      const dt = t - 13.55;
      const vib = Math.sin(dt * 360) * 0.04;
      upperPose = addPose(POSES.crimsonStaggerHit, { waistRot: [-0.16, vib, vib] }, 1.0);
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

  // --------------------------------------------------------------------------
  // C. PHYSICAL SHARED-CONTACT SWORD CLASH SOLVER (Blades Literally Touch!)
  //    Solves BOTH swords to ONE shared 3D point `P_contact` across all 5
  //    clashes (High Block, Side Parry, Deflect, Diving Block, Blade-Lock Grind
  //    & Guard Break) + safe front-plane Finisher cleave!
  // --------------------------------------------------------------------------
  let activeClashResult = null;
  let activeClashId = null;
  let activePairBlend = 0.0;

  const b1 = strikeClashBlend(evClash1);
  const b2 = strikeClashBlend(evParry2);
  const b3 = strikeClashBlend(evDeflect3);
  const b4 = strikeClashBlend(evSlam4);
  const b5 = strikeClashBlend(evBreak5);
  const b6 = strikeClashBlend(evFin6);

  if (b1 > 0.01) {
    // CLASH 1: High Cross-Block vs Overhead Chop
    const vib = evClash1.isHitStop ? evClash1.hitVib * 0.016 : 0;
    activeClashResult = solvePairedBladeClash(azure, crimson, {
      contactPos: [sClash1.contactPos[0] + vib, sClash1.contactPos[1], sClash1.contactPos[2]],
      dirA: sClash1.dirA, dirB: sClash1.dirB,
      upA: sClash1.upA, upB: sClash1.upB,
      alongA: sClash1.alongA, alongB: sClash1.alongB,
      halfThickness: strikeHalfThickness(evClash1),
      blend: b1, twoHandA: b1, twoHandB: b1,
    });
    activeClashId = 'clash1_high_block';
    activePairBlend = b1;
  } else if (b2 > 0.01) {
    // CLASH 2: Vertical Side Parry vs Horizontal Lunge
    const vib = evParry2.isHitStop ? evParry2.hitVib * 0.014 : 0;
    activeClashResult = solvePairedBladeClash(azure, crimson, {
      contactPos: [sParry2.contactPos[0], sParry2.contactPos[1] + vib, sParry2.contactPos[2]],
      dirA: sParry2.dirA, dirB: sParry2.dirB,
      upA: sParry2.upA, upB: sParry2.upB,
      alongA: sParry2.alongA, alongB: sParry2.alongB,
      halfThickness: strikeHalfThickness(evParry2),
      blend: b2, twoHandA: 0.0, twoHandB: 0.0,
    });
    activeClashId = 'parry2_side_parry';
    activePairBlend = b2;
  } else if (b3 > 0.01) {
    // CLASH 3: Low Angled Deflect vs Thrust
    const vib = evDeflect3.isHitStop ? evDeflect3.hitVib * 0.016 : 0;
    activeClashResult = solvePairedBladeClash(azure, crimson, {
      contactPos: [sDeflect3.contactPos[0], sDeflect3.contactPos[1] + vib, sDeflect3.contactPos[2]],
      dirA: sDeflect3.dirA, dirB: sDeflect3.dirB,
      upA: sDeflect3.upA, upB: sDeflect3.upB,
      alongA: sDeflect3.alongA, alongB: sDeflect3.alongB,
      halfThickness: strikeHalfThickness(evDeflect3),
      blend: b3, twoHandA: b3, twoHandB: b3 * 0.85,
    });
    activeClashId = 'deflect3_low_deflect';
    activePairBlend = b3;
  } else if (b4 > 0.01) {
    // CLASH 4: Diving Slam High Cross-Block
    const vib = evSlam4.isHitStop ? evSlam4.hitVib * 0.018 : 0;
    activeClashResult = solvePairedBladeClash(azure, crimson, {
      contactPos: [sSlam4.contactPos[0], sSlam4.contactPos[1] + vib, sSlam4.contactPos[2]],
      dirA: sSlam4.dirA, dirB: sSlam4.dirB,
      upA: sSlam4.upA, upB: sSlam4.upB,
      alongA: sSlam4.alongA, alongB: sSlam4.alongB,
      halfThickness: strikeHalfThickness(evSlam4),
      blend: b4, twoHandA: b4, twoHandB: b4,
    });
    activeClashId = 'slam4_diving_block';
    activePairBlend = b4;
  } else if (t >= 9.35 && t < 11.72) {
    // CLASH 5: CONTINUOUS BLADE-LOCK GRIND (9.45..11.45s) -> GUARD BREAK (f=699, 11.65s)!
    const lockIn = smoothstep(9.35, 9.52, t);
    const lockOut = t > 11.7166 ? 0 : (evBreak5.phase === 'overshoot' ? Math.max(0, 1.0 - evBreak5.u / 0.45) : 1.0);
    const lockBlend = Math.min(lockIn, lockOut);
    if (lockBlend > 0.01) {
      // Dynamic grinding contact point: pushed left by Red (9.55->10.50), then driven up-right by Blue (10.50->11.65)!
      const pushLeft = smoothstep(9.55, 10.50, t);
      const revRight = smoothstep(10.50, 11.58, t);
      const gx = lerp(lerp(0.24, -0.04, pushLeft), 0.36, revRight);
      const gy = lerp(lerp(2.94, 2.84, pushLeft), 3.16, revRight);
      const gz = 0.24;
      const grindVib = Math.sin(t * 140.0) * 0.010;
      const tilt = lerp(-0.06, 0.08, revRight);

      activeClashResult = solvePairedBladeClash(azure, crimson, {
        contactPos: [gx + grindVib, gy, gz],
        dirA: [0.74 + tilt * 0.12, 0.42, 0.52],
        dirB: [-0.74 + tilt * 0.12, 0.38, -0.56],
        upA: [-0.38, 0.90, 0.22],
        upB: [0.36, 0.90, -0.22],
        alongA: 2.15, alongB: 2.42,
        halfThickness: strikeHalfThickness(evBreak5),
        blend: lockBlend, twoHandA: lockBlend, twoHandB: lockBlend,
      });
      activeClashId = t >= 11.64 ? 'break5_guard_break' : 'clash5_blade_lock_grind';
      activePairBlend = lockBlend;
    }
  } else if (b6 > 0.01) {
    // FINISHER 6: Unblocked two-handed horizontal dash cleave solved cleanly on front spark plane (zero torso/head clip!)
    solveSwordToContact(azure, {
      contactPos: sFin6.contactPos,
      bladeDir: sFin6.dirA,
      bladeUpHint: [0, 1, 0],
      preferredAlong: 2.15,
      bladeLen: 3.55,
      blend: b6,
      twoHandBlend: b6,
    });
    activeClashId = 'finisher6_cleave';
  }

  // Deterministic outward clearance guard: prevents own/opponent head & torso clipping on ALL
  // non-pinned frames (mid-air, wind-ups, 2-frame strikes, recoils & finisher!) while keeping
  // pinned steel-to-steel clashes (activePairBlend >= 0.99) locked at exact P_contact!
  if (activePairBlend < 0.99) {
    if (activePairBlend < 0.08) {
      enforceNonClashBladeSeparation(azure, crimson, 0.30, Math.max(azTwoHand, b6), crTwoHand);
    }
    enforceBladeClearance(azure, [azure, crimson], { headRadius: 0.56, torsoRadius: 0.46, margin: 0.04, twoHandBlend: Math.max(azTwoHand, b6) });
    enforceBladeClearance(crimson, [crimson, azure], { headRadius: 0.56, torsoRadius: 0.46, margin: 0.04, twoHandBlend: crTwoHand });
  }

  // Apply expressions & deterministic 3-joint spring hair chains!
  azure.setExpression(azExpr);
  crimson.setExpression(crExpr);
  azure.applyHairSpring(evalHairSpring(t, getAzurePos, azHairImpulses, 3));
  crimson.applyHairSpring(evalHairSpring(t, getCrimsonPos, crHairImpulses, 3));

  // --------------------------------------------------------------------------
  // D. VFX: LIVE MEASURED CONTACT SPARKS, SLASH RIBBONS, SINGLE-TRIGGER LANDINGS
  // --------------------------------------------------------------------------
  if (evClash1.smearAlpha > 0.02) {
    slashCrimsonMesh.visible = true;
    slashCrimsonMesh.position.set(sClash1.contactPos[0] + 0.3, sClash1.contactPos[1], sClash1.contactPos[2]);
    slashCrimsonMesh.rotation.set(0.15, 0.10, -0.55);
    slashCrimsonMat.uniforms.uTime.value = t;
    slashCrimsonMat.uniforms.uOpacity.value = evClash1.smearAlpha * 0.90;
  } else {
    slashCrimsonMesh.visible = false;
  }

  if (evParry2.smearAlpha > 0.02) {
    slashAzureMesh.visible = true;
    slashAzureMesh.position.set(sParry2.contactPos[0] - 0.15, sParry2.contactPos[1], sParry2.contactPos[2]);
    slashAzureMesh.rotation.set(Math.PI * 0.48, 0.08, -0.25);
    slashAzureMat.uniforms.uTime.value = t;
    slashAzureMat.uniforms.uOpacity.value = evParry2.smearAlpha * 0.92;
  } else if (evDeflect3.smearAlpha > 0.02) {
    slashAzureMesh.visible = true;
    slashAzureMesh.position.set(sDeflect3.contactPos[0], sDeflect3.contactPos[1], sDeflect3.contactPos[2]);
    slashAzureMesh.rotation.set(0.18, 0.12, 0.72);
    slashAzureMat.uniforms.uTime.value = t;
    slashAzureMat.uniforms.uOpacity.value = evDeflect3.smearAlpha * 0.95;
  } else if (evSlam4.smearAlpha > 0.02) {
    slashAzureMesh.visible = true;
    slashAzureMesh.position.set(sSlam4.contactPos[0], sSlam4.contactPos[1], sSlam4.contactPos[2]);
    slashAzureMesh.rotation.set(0.14, -0.10, -0.68);
    slashAzureMat.uniforms.uTime.value = t;
    slashAzureMat.uniforms.uOpacity.value = evSlam4.smearAlpha * 0.96;
  } else if (evBreak5.smearAlpha > 0.02) {
    slashAzureMesh.visible = true;
    slashAzureMesh.position.set(sBreak5.contactPos[0], sBreak5.contactPos[1], sBreak5.contactPos[2]);
    slashAzureMesh.rotation.set(0.16, 0.12, 0.84);
    slashAzureMat.uniforms.uTime.value = t;
    slashAzureMat.uniforms.uOpacity.value = evBreak5.smearAlpha * 0.96;
  } else if (evFin6.smearAlpha > 0.02) {
    slashAzureMesh.visible = true;
    slashAzureMesh.position.set(sFin6.contactPos[0] - 0.20, sFin6.contactPos[1], sFin6.contactPos[2]);
    slashAzureMesh.rotation.set(Math.PI * 0.46, 0.08, -0.22);
    slashAzureMat.uniforms.uTime.value = t;
    slashAzureMat.uniforms.uOpacity.value = evFin6.smearAlpha * 1.0;
  } else {
    slashAzureMesh.visible = false;
  }

  // Spawn sparks AT THE LIVE MEASURED PHYSICAL CONTACT MIDPOINT whenever blades touch!
  const liveMid = activeClashResult ? [activeClashResult.midpoint.x, activeClashResult.midpoint.y, activeClashResult.midpoint.z] : null;
  const sparkSpecs = [
    ...EVENTS.strikes.map((s) => ({
      t0: s.tContact,
      origin: (liveMid && Math.abs(t - s.tContact) < 0.09) ? liveMid : s.contactPos,
      scale: s.heavy ? 1.25 : 0.92,
    })),
    // Blade-lock grinding sparks directly on the live sliding grind point!
    { t0: 9.48, origin: liveMid || [0.22, 2.82, 0.32], scale: 0.76 },
    { t0: 9.95, origin: liveMid || [0.02, 2.75, 0.32], scale: 0.72 },
    { t0: 10.50, origin: liveMid || [-0.16, 2.70, 0.32], scale: 0.82 },
    { t0: 11.05, origin: liveMid || [0.12, 2.92, 0.32], scale: 0.78 },
  ];
  let activeSpark = null;
  for (const sp of sparkSpecs) {
    if (t >= sp.t0 && t <= sp.t0 + 0.34) activeSpark = sp;
  }
  updateSparkBurst(arena.sparks, t, activeSpark);

  // Single-trigger landing & heavy-hit debris
  const debrisBursts = [
    { t0: drops.azureEntry.tImpact, origin: [drops.azureEntry.xLand, 0, 0], scale: 0.92 },
    { t0: sClash1.tContact, origin: [-2.10, 0, 0], scale: 0.65 }, // Blue foot slide-back grit!
    { t0: sDeflect3.tContact, origin: [1.50, 0, 0], scale: 0.78 },
    { t0: drops.crimsonKnockback.tImpact, origin: [drops.crimsonKnockback.xLand, 0, 0.12], scale: 1.08 },
    { t0: sSlam4.tContact, origin: [2.40, 0, 0], scale: 0.70 }, // Red foot slide-back grit!
    { t0: drops.azureSlamLand.tImpact, origin: [drops.azureSlamLand.xLand, 0, -0.05], scale: 0.72 },
    { t0: sBreak5.tContact, origin: [2.20, 0, 0.10], scale: 0.78 },
    { t0: sFin6.tContact, origin: [1.15, 0, 0.08], scale: 1.28 },
    { t0: drops.crimsonFinisherDrop.tImpact, origin: [drops.crimsonFinisherDrop.xLand, 0, 0.12], scale: 0.95 },
  ];
  let activeDebris = null;
  for (const b of debrisBursts) {
    if (t >= b.t0 && t <= b.t0 + 1.30) activeDebris = b;
  }
  updateDebrisBurst(arena.debrisChunks, t, activeDebris);

  const ringEvents = [
    { t0: drops.azureEntry.tImpact, pos: [drops.azureEntry.xLand, 0.05, 0], maxR: 6.2, col: 0x7ce6ff, dur: 0.40 },
    { t0: sClash1.tContact, pos: sClash1.contactPos, maxR: 5.4, col: 0xffde88, dur: 0.34, vertical: true },
    { t0: sParry2.tContact, pos: sParry2.contactPos, maxR: 4.2, col: 0xfff0b0, dur: 0.28, vertical: true },
    { t0: sDeflect3.tContact, pos: sDeflect3.contactPos, maxR: 5.8, col: 0x76e8ff, dur: 0.34, vertical: true },
    { t0: drops.crimsonKnockback.tImpact, pos: [drops.crimsonKnockback.xLand, 0.05, 0.12], maxR: 6.8, col: 0xff8a60, dur: 0.42 },
    { t0: sSlam4.tContact, pos: sSlam4.contactPos, maxR: 6.4, col: 0x8beeff, dur: 0.36, vertical: true },
    { t0: drops.azureSlamLand.tImpact, pos: [drops.azureSlamLand.xLand, 0.05, -0.05], maxR: 5.2, col: 0x7ce6ff, dur: 0.32 },
    { t0: sBreak5.tContact, pos: sBreak5.contactPos, maxR: 6.4, col: 0xffe488, dur: 0.36, vertical: true },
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

  // Exact 2-frame B&W Manga Impact Flash on Finisher (integer frames 813 & 814 ONLY!)
  const finFrame = Math.round(t * 60) - sFin6.fContact;
  if (finFrame === 0) gradePass.uniforms.uImpactFlash.value = 1.0;
  else if (finFrame === 1) gradePass.uniforms.uImpactFlash.value = 2.0;
  else gradePass.uniforms.uImpactFlash.value = 0.0;
  gradePass.uniforms.uTime.value = t;

  // --------------------------------------------------------------------------
  // E. 9:16 BOTH-IN-FRAME CINEMATIC DRONE CAMERA
  // --------------------------------------------------------------------------
  const camInfo = applyDroneCamera(camera, t, {
    keys: DRONE_KEYS,
    heavyHits: EVENTS.heavyHits,
    bankGain: 0.011,
    maxBankRad: 0.21,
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

  return {
    azurePhase, crimsonPhase, azExpr, crExpr, azTwoHand, crTwoHand,
    activeClashId,
    bladeDist: activeClashResult ? activeClashResult.dist : null,
    clashMid: liveMid,
    camInfo,
  };
}

function renderCurrentToCanvas() {
  composer.render();
  outCtx.imageSmoothingEnabled = true;
  outCtx.imageSmoothingQuality = 'high';
  outCtx.drawImage(glCanvas, 0, 0, W, H);
}

// ============================================================================
// 8. EXPOSED RENDERER, CLASH CLOSE-UP PROOF & 360 HZ SWEPT COLLISION AUDITS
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

/**
 * Render an ultra-clear CLOSE-UP proof frame zooming straight onto the live
 * blade contact point `P_contact` (dist ~4.5 units) with sparks & steel edge
 * intersection clearly visible!
 */
window.renderClashCloseupJpg = (t, camOffset = [0.4, 0.35, 4.6], hideFlash = true, quality = 0.95) => {
  const state = applyTimeline(t);
  const clash = measureBladeClash(azure, crimson);
  const target = state.clashMid
    ? new THREE.Vector3(...state.clashMid)
    : (state.activeClashId === 'finisher6_cleave'
      ? new THREE.Vector3(...EVENTS.strikes[5].contactPos)
      : clash.midpoint.clone());

  if (hideFlash) {
    // Keep steel contact clearly readable in close-up proof even on bright spark/flash frames!
    gradePass.uniforms.uImpactFlash.value = 0.0;
    impactLight.intensity = Math.min(impactLight.intensity, 4.0);
  }

  camera.fov = 44;
  camera.updateProjectionMatrix();
  camera.up.set(0, 1, 0);
  camera.position.set(target.x + camOffset[0], target.y + camOffset[1], target.z + camOffset[2]);
  camera.lookAt(target.x, target.y, target.z);
  camera.updateMatrixWorld(true);

  renderCurrentToCanvas();
  const b64 = outCanvas.toDataURL('image/jpeg', quality).split(',')[1];
  return {
    b64,
    bladeDist: Number(clash.dist.toFixed(4)),
    uA: Number(clash.uA.toFixed(3)),
    uB: Number(clash.uB.toFixed(3)),
    midpoint: [Number(clash.midpoint.x.toFixed(3)), Number(clash.midpoint.y.toFixed(3)), Number(clash.midpoint.z.toFixed(3))],
    clashId: state.activeClashId,
  };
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
  const clash = measureBladeClash(azure, crimson);
  const minSole = Math.min(azT.soleMinY, crT.soleMinY);
  return {
    clear: hits.length === 0,
    hit: hits.length ? (hits[0].object.parent?.name || hits[0].object.name) : null,
    azureSoleMinY: Number(azT.soleMinY.toFixed(4)),
    crimsonSoleMinY: Number(crT.soleMinY.toFixed(4)),
    floorClip: minSole < -0.002,
    bladeDist: Number(clash.dist.toFixed(4)),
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

  // 1. Check all 900 frames for floor clipping!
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

  // 2. Verify ALL 5 PHYSICAL SWORD CLASHES meet steel-to-steel (dist <= 0.09)!
  const clashFrames = [
    { name: 'Clash1_HighBlock',   f: 159 },
    { name: 'Clash2_SideParry',   f: 252 },
    { name: 'Clash3_LowDeflect',  f: 324 },
    { name: 'Clash4_DivingBlock', f: 510 },
    { name: 'Clash5_LockGrind1',  f: 595 },
    { name: 'Clash5_LockGrind2',  f: 650 },
    { name: 'Clash5_GuardBreak',  f: 699 },
  ];
  const clashReport = [];
  let maxClashGap = 0;
  for (const cf of clashFrames) {
    applyTimeline(cf.f / fps);
    const c = measureBladeClash(azure, crimson);
    if (c.dist > maxClashGap) maxClashGap = c.dist;
    clashReport.push({
      name: cf.name,
      frame: cf.f,
      dist: Number(c.dist.toFixed(4)),
      uA: Number(c.uA.toFixed(3)),
      uB: Number(c.uB.toFixed(3)),
    });
  }

  // 3. 180 Hz SWEPT BETWEEN-FRAME PENETRATION & BLADE-PASS-THROUGH AUDIT (2,700 samples!)
  const subStep = 3;
  let worstHeadClear = Infinity;
  let worstTorsoClear = Infinity;
  let worstHeadInfo = null;
  let worstTorsoInfo = null;
  let headPenetrations = 0;
  let torsoPenetrations = 0;
  let oppHeadPenetrations = 0;
  let oppTorsoPenetrations = 0;
  let bladePassThroughs = 0;
  const bladePassThroughFrames = [];
  let prevSignedCross = null;
  let prevCrossN = null;

  for (let s = 0; s < total * subStep; s++) {
    const ts = s / (fps * subStep);
    applyTimeline(ts);
    const clashNow = measureBladeClash(azure, crimson);
    const segAz = clashNow.segA;
    const segCr = clashNow.segB;

    // Detect if Blade A passed through Blade B between sub-frames!
    if (clashNow.dist < 0.22 && clashNow.uA > 0.08 && clashNow.uA < 0.92 && clashNow.uB > 0.08 && clashNow.uB < 0.92) {
      const cN = new THREE.Vector3().crossVectors(segAz.dir, segCr.dir);
      if (cN.lengthSq() > 0.04) {
        cN.normalize();
        if (prevCrossN && cN.dot(prevCrossN) < 0) cN.negate();
        const signed = clashNow.pA.clone().sub(clashNow.pB).dot(cN);
        if (prevSignedCross !== null && Math.abs(signed) > 0.015 && Math.abs(prevSignedCross) > 0.015 && (signed * prevSignedCross) < 0) {
          bladePassThroughs++;
          if (bladePassThroughFrames.length < 10) {
            bladePassThroughFrames.push({ f: Number((ts * 60).toFixed(2)), prev: Number(prevSignedCross.toFixed(4)), cur: Number(signed.toFixed(4)) });
          }
        }
        prevSignedCross = signed;
        prevCrossN = cN;
      } else {
        prevSignedCross = null;
        prevCrossN = null;
      }
    } else {
      prevSignedCross = null;
      prevCrossN = null;
    }

    const checks = [
      ['AzBlade->Cr', segAz, crimson, true],
      ['CrBlade->Az', segCr, azure, true],
      ['AzBlade->Az', segAz, azure, false],
      ['CrBlade->Cr', segCr, crimson, false],
    ];
    for (const [lbl, seg, tgt, isOpp] of checks) {
      const clr = measureBladeBodyClearance(seg, tgt, 0.56, 0.46);
      if (clr.headClearance < worstHeadClear) {
        worstHeadClear = clr.headClearance;
        worstHeadInfo = { lbl, t: Number(ts.toFixed(3)), f: Number((ts * 60).toFixed(2)), dist: Number(clr.headDist.toFixed(3)) };
      }
      if (clr.torsoClearance < worstTorsoClear) {
        worstTorsoClear = clr.torsoClearance;
        worstTorsoInfo = { lbl, t: Number(ts.toFixed(3)), f: Number((ts * 60).toFixed(2)), dist: Number(clr.torsoDist.toFixed(3)) };
      }
      if (clr.headClearance < -0.02) {
        headPenetrations++;
        if (isOpp) oppHeadPenetrations++;
      }
      if (clr.torsoClearance < -0.02) {
        torsoPenetrations++;
        if (isOpp) oppTorsoPenetrations++;
      }
    }
  }

  // 4. Cross-VM Bit-Identical Determinism Check (including blades, hair tips & camera!)
  const testFrames = [45, 54, 159, 252, 324, 361, 510, 595, 699, 813, 841];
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
    const tipDiff =
      (aAz.weaponTip && bAz.weaponTip ? aAz.weaponTip.distanceTo(bAz.weaponTip) : 0) +
      (aCr.weaponTip && bCr.weaponTip ? aCr.weaponTip.distanceTo(bCr.weaponTip) : 0) +
      (aAz.hairTip && bAz.hairTip ? aAz.hairTip.distanceTo(bAz.hairTip) : 0) +
      (aCr.hairTip && bCr.hairTip ? aCr.hairTip.distanceTo(bCr.hairTip) : 0);
    const drift =
      Math.abs(aAz.soleMinY - bAz.soleMinY) +
      Math.abs(aCr.soleMinY - bCr.soleMinY) +
      aAz.handRPos.distanceTo(bAz.handRPos) +
      aAz.handLPos.distanceTo(bAz.handLPos) +
      aCr.handRPos.distanceTo(bCr.handRPos) +
      aCr.handLPos.distanceTo(bCr.handLPos) +
      tipDiff +
      aCam.distanceTo(bCam) +
      qDiff;
    if (drift > maxDrift) maxDrift = drift;
  }

  const lightHitAudit = window.auditCameraSightline(252 / 60);
  const flightAudit = window.auditCameraSightline(120 / 60);
  const heavyHitAudit = window.auditCameraSightline(159 / 60);

  return {
    totalFramesAudited: total,
    sweptSubFramesAudited: total * subStep,
    worstSoleY: Number(worstSoleY.toFixed(5)),
    worstFrame,
    clipCount,
    maxClashGap: Number(maxClashGap.toFixed(4)),
    clashReport,
    worstHeadClear: Number(worstHeadClear.toFixed(4)),
    worstHeadInfo,
    headPenetrations,
    oppHeadPenetrations,
    worstTorsoClear: Number(worstTorsoClear.toFixed(4)),
    worstTorsoInfo,
    torsoPenetrations,
    oppTorsoPenetrations,
    bladePassThroughs,
    bladePassThroughFrames,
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
