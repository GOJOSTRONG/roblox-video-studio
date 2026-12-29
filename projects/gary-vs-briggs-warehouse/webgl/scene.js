// ============================================================================
// Episode 10 — Gary vs Briggs Warehouse Sakuga Fight (40-VM Ultra 60 FPS)
// ============================================================================
// Inspired by Super Cube (Wang vs Mushan, 101.70s) — NO TTS / PURE SFX ONLY!
// - 11 Blender 5.3.1 Cycles PBR 1024x1024 warehouse & destructible GLBs
// - 19-pivot articulated gary_v9.glb & briggs_v9.glb + 24 martial combat poses
// - 12 custom sakuga GLSL combat & post-processing shaders + 0.5x UnrealBloom
// - Full 2048x2048 PCFSoftShadowMap (40-VM Ultra mode!) + RoomEnvironment IBL
// - Strictly ZERO captions / ZERO on-screen text / ZERO blood (green-icon YPP)
// ============================================================================
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { bindV9ArticulatedRig, auditRigGrounding } from '/assets/engine/v12_acting_rig.js';
import { setupStudioIBL, applyAnimeRimLight, createVolumetricGodRay } from '/assets/vfx/v12_shader_vfx.js';

import { drawActionFace } from './action_faces.js';
import {
  clamp, lerp, smoothstep, easeOutCubic, easeInOutCubic,
  evalHitStop, applyCombatPose, evalBounceArc,
} from './combat_choreo.js';
import {
  createVioletAuraMaterial, createLaserSliceMaterial, createSmearSlashMaterial,
  createPaintSplashMaterial, createDustWaveMaterial, createShockwaveRingMaterial,
  createCrimsonWhipMaterial, createEmeraldBladeMaterial, createEmeraldCubeMaterial,
  createGoldenTornadoMaterial, createRadialSpeedDomeMaterial, SakugaGradeImpactPostShader,
} from './fight_shaders.js';

const W = 1080, H = 1920;
const params = new URLSearchParams(window.location.search);
const GL_SCALE = clamp(parseFloat(params.get('glscale') || '1.0'), 0.4, 1.0);
const ULTRA_MODE = params.get('ultra') === '1' || params.get('fastshadow') === '0';
const CHAR_SCALE = 0.54; // ~2.85m heroic Roblox-anime proportion against 5.4m warehouse bay

// ============================================================================
// 1. RENDERER, COMPOSER (BLOOM + SAKUGA POST-GRADE) & LIGHTING RIG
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
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xdf975c);
scene.fog = new THREE.FogExp2(0xd28a52, 0.0145);

const camera = new THREE.PerspectiveCamera(54, W / H, 0.15, 180);

// Studio IBL so Cycles-baked gold medallion, aluminum step-ladder, steel oil drums & folding table gleam!
setupStudioIBL(renderer, scene, { intensity: 0.72 });

const composer = new EffectComposer(renderer);
composer.setSize(RW, RH);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(Math.round(RW * 0.5), Math.round(RH * 0.5)), 0.42, 0.45, 0.84);
composer.addPass(bloomPass);
const sakugaPass = new ShaderPass(SakugaGradeImpactPostShader);
sakugaPass.uniforms.uResolution.value.set(RW, RH);
composer.addPass(sakugaPass);
composer.addPass(new OutputPass());

// Golden-Hour Warehouse 3-Point + Dynamic FX Light Rig
const hemiLight = new THREE.HemisphereLight(0xffdcb0, 0x6b4734, 1.15);
scene.add(hemiLight);

const sunKey = new THREE.DirectionalLight(0xffba6e, 3.25);
sunKey.position.set(-16, 15, -18);
sunKey.castShadow = true;
const SH_RES = ULTRA_MODE ? 2048 : 1024;
sunKey.shadow.mapSize.set(SH_RES, SH_RES);
sunKey.shadow.camera.near = 2;
sunKey.shadow.camera.far = 68;
sunKey.shadow.camera.left = -15;
sunKey.shadow.camera.right = 15;
sunKey.shadow.camera.top = 15;
sunKey.shadow.camera.bottom = -12;
sunKey.shadow.bias = -0.0006;
scene.add(sunKey);
scene.add(sunKey.target);

const frontFill = new THREE.DirectionalLight(0xffd2a4, 0.85);
frontFill.position.set(6, 7, 16);
scene.add(frontFill);

const rimLight = new THREE.DirectionalLight(0x8be2ff, 1.35);
rimLight.position.set(12, 9, -10);
scene.add(rimLight);

// Dynamic localized action lights (Violet aura, Crimson laser wire, Emerald blasts!)
const fxLightA = new THREE.PointLight(0xb838ff, 0.0, 14, 1.6);
const fxLightB = new THREE.PointLight(0x32ffb4, 0.0, 18, 1.5);
const fxLightCrimson = new THREE.PointLight(0xff1e3c, 0.0, 12, 1.5);
scene.add(fxLightA, fxLightB, fxLightCrimson);

// ============================================================================
// 2. PROCEDURAL TEXTURES & MULTI-BAY CONCRETE WAREHOUSE ARCHITECTURE
// ============================================================================
function makeConcreteFloorTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#a88d76';
  ctx.fillRect(0, 0, 512, 512);
  // Subtle concrete troweling, scuffs, expansion joints & dust patches
  for (let i = 0; i < 420; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * 512, py = Math.abs(y) * 512;
    const r = 10 + (i % 28);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130,98,74,0.08)' : 'rgba(222,192,162,0.07)';
    ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(72,54,42,0.34)'; ctx.lineWidth = 3;
  for (let k = 0; k < 512; k += 128) {
    ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, k); ctx.lineTo(512, k); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 7);
  return tex;
}

function makeSunsetSkyTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.00, '#c86a3a');
  g.addColorStop(0.35, '#f2994c');
  g.addColorStop(0.65, '#ffcf78');
  g.addColorStop(0.84, '#fff1be');
  g.addColorStop(1.00, '#e89852');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  // Stylized backlit sunset cloud bands
  ctx.fillStyle = 'rgba(255,244,205,0.42)';
  for (let i = 0; i < 16; i++) {
    ctx.beginPath();
    ctx.roundRect(((i * 97) % 440) - 40, 120 + (i * 23) % 240, 140 + (i % 4) * 45, 22 + (i % 3) * 10, 14);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeContactShadowDisc() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  g.addColorStop(0, 'rgba(20,12,8,0.62)');
  g.addColorStop(0.55, 'rgba(20,12,8,0.28)');
  g.addColorStop(1, 'rgba(20,12,8,0.0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.75),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0.85 }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.008;
  return m;
}

const warehouseGroup = new THREE.Group();
scene.add(warehouseGroup);

const floorMat = new THREE.MeshStandardMaterial({ map: makeConcreteFloorTex(), roughness: 0.84, metalness: 0.04 });
const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(60, 44), floorMat);
floorMesh.rotation.x = -Math.PI / 2;
floorMesh.receiveShadow = true;
warehouseGroup.add(floorMesh);

const concWallMat = new THREE.MeshStandardMaterial({ color: 0x9c826e, roughness: 0.88, metalness: 0.02 });
const concBeamMat = new THREE.MeshStandardMaterial({ color: 0x866e5c, roughness: 0.86, metalness: 0.03 });
const skyMat = new THREE.MeshBasicMaterial({ map: makeSunsetSkyTex(), side: THREE.DoubleSide });

// Blazing sunset sky backdrop behind tall warehouse windows (Z = -13.5 & X = -19)
const sunsetBack = new THREE.Mesh(new THREE.PlaneGeometry(58, 16), skyMat);
sunsetBack.position.set(0, 5.2, -13.5);
warehouseGroup.add(sunsetBack);
const sunsetLeft = new THREE.Mesh(new THREE.PlaneGeometry(34, 16), skyMat);
sunsetLeft.rotation.y = Math.PI / 2;
sunsetLeft.position.set(-19.5, 5.2, 0);
warehouseGroup.add(sunsetLeft);

// Back concrete wall with 6 tall industrial sunset window openings (Z = -9.6)
const wallLower = new THREE.Mesh(new THREE.BoxGeometry(44, 1.25, 0.55), concWallMat);
wallLower.position.set(0, 0.625, -9.6); wallLower.receiveShadow = true; wallLower.castShadow = true;
warehouseGroup.add(wallLower);
const wallUpper = new THREE.Mesh(new THREE.BoxGeometry(44, 1.35, 0.55), concWallMat);
wallUpper.position.set(0, 5.45, -9.6); wallUpper.receiveShadow = true; wallUpper.castShadow = true;
warehouseGroup.add(wallUpper);
for (let wx = -18; wx <= 18; wx += 6) {
  const mullion = new THREE.Mesh(new THREE.BoxGeometry(1.45, 3.9, 0.60), concWallMat);
  mullion.position.set(wx, 3.15, -9.6); mullion.castShadow = true; mullion.receiveShadow = true;
  warehouseGroup.add(mullion);
}

// Left brick-crash impact wall (X = -10.8, Z = -2..+2) & Right silhouette crater wall (X = +12.5)
const leftCrashWall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.6, 16), concWallMat);
leftCrashWall.position.set(-10.8, 2.8, -1.5); leftCrashWall.receiveShadow = true; leftCrashWall.castShadow = true;
warehouseGroup.add(leftCrashWall);

const rightCrashWall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 5.6, 16), concWallMat);
rightCrashWall.position.set(13.2, 2.8, -1.5); rightCrashWall.receiveShadow = true; rightCrashWall.castShadow = true;
warehouseGroup.add(rightCrashWall);

// Silhouette impact crater cutout decal on rightCrashWall (visible t >= 66.95s!)
function makeSilhouetteCraterTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 256);
  // Jagged concrete fracture ring
  ctx.fillStyle = '#3b2b22';
  ctx.beginPath();
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const r = i % 2 === 0 ? 102 : 76;
    const px = 128 + Math.cos(a) * r, py = 132 + Math.sin(a) * r * 1.12;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
  // Bright sunlit Gary-shaped break-through silhouette!
  ctx.fillStyle = '#ffd59c';
  ctx.beginPath(); ctx.arc(128, 72, 24, 0, Math.PI * 2); ctx.fill(); // head
  ctx.fillRect(102, 98, 52, 68); // torso
  ctx.fillRect(62, 102, 42, 22); // L arm
  ctx.fillRect(152, 96, 44, 22); // R arm
  ctx.fillRect(96, 164, 26, 62); // L leg
  ctx.fillRect(134, 164, 26, 62); // R leg
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
const craterDecal = new THREE.Mesh(
  new THREE.PlaneGeometry(3.2, 3.2),
  new THREE.MeshBasicMaterial({ map: makeSilhouetteCraterTex(), transparent: true, depthWrite: false }),
);
craterDecal.rotation.y = -Math.PI / 2;
craterDecal.position.set(12.82, 1.85, 0.0);
craterDecal.visible = false;
warehouseGroup.add(craterDecal);

// Overhead Concrete Ceiling Girder Grid (Y = 5.45m, iconically visible in low angles & 0:54 handstand!)
const ceilingDeck = new THREE.Mesh(new THREE.BoxGeometry(44, 0.35, 28), concBeamMat);
ceilingDeck.position.set(0, 6.15, -1);
warehouseGroup.add(ceilingDeck);
for (let bx = -15; bx <= 15; bx += 6) {
  const beamZ = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.72, 24), concBeamMat);
  beamZ.position.set(bx, 5.55, -1); beamZ.castShadow = true; beamZ.receiveShadow = true;
  warehouseGroup.add(beamZ);
}
for (let bz = -8; bz <= 8; bz += 4) {
  const beamX = new THREE.Mesh(new THREE.BoxGeometry(36, 0.62, 0.48), concBeamMat);
  beamX.position.set(0, 5.52, bz); beamX.castShadow = true; beamX.receiveShadow = true;
  warehouseGroup.add(beamX);
}

// 5 Diagonal Volumetric Golden Sunset Window Light Shafts
const sunsetRays = [];
for (let i = 0; i < 5; i++) {
  const ray = createVolumetricGodRay({ color: '#ffbe6e', radiusTop: 1.0, radiusBottom: 2.6, height: 11.5, opacity: 0.14 });
  ray.mesh.position.set(-11 + i * 5.5, 3.2, -5.8);
  ray.mesh.rotation.set(0.46, 0.0, -0.32);
  warehouseGroup.add(ray.mesh);
  sunsetRays.push(ray);
}

// Foreground Pillar for Act 5 Iconic Pillar-Occluded Slow-Mo Shot (1:34–1:36.5)
const act5OccludePillar = new THREE.Mesh(new THREE.BoxGeometry(0.82, 6.0, 0.82), concWallMat);
act5OccludePillar.position.set(0, 3.0, 4.8);
act5OccludePillar.visible = false;
scene.add(act5OccludePillar);

// ============================================================================
// 3. VFX MESHES & SINGLE-DRAW-CALL INSTANCED DEBRIS / SHARD / SPARK SWARMS
// ============================================================================
const violetAuraMat = createVioletAuraMaterial();
const violetAuraMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.20, 1.05, 18, 8, true), violetAuraMat);
violetAuraMesh.visible = false;
scene.add(violetAuraMesh);

const laserSliceMat = createLaserSliceMaterial(0xff52d8, 0xffffff);
const laserSliceMesh = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 0.62), laserSliceMat);
laserSliceMesh.visible = false;
scene.add(laserSliceMesh);

// Twin 3D Motion-Smear Arcs (repositioned on every punch/kick/Wing-Chun flurry!)
function buildArcGeo(rIn, rOut, span = Math.PI * 0.85, segs = 28) {
  const g = new THREE.BufferGeometry();
  const pos = [], uvs = [], idx = [];
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const a = -span * 0.5 + u * span;
    const ca = Math.cos(a), sa = Math.sin(a);
    pos.push(ca * rIn, 0, sa * rIn, ca * rOut, 0, sa * rOut);
    uvs.push(u, 0, u, 1);
    if (i < segs) {
      const b = i * 2;
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}
const smearMatA = createSmearSlashMaterial(0xffdca8, 0xffffff);
const smearMatB = createSmearSlashMaterial(0xc858ff, 0xffffff);
const smearArcA = new THREE.Mesh(buildArcGeo(0.75, 1.85), smearMatA);
const smearArcB = new THREE.Mesh(buildArcGeo(0.75, 1.85), smearMatB);
smearArcA.visible = smearArcB.visible = false;
scene.add(smearArcA, smearArcB);

// White Paint Splash Ribbon (0:35.8)
const paintSplashMat = createPaintSplashMaterial();
const paintSplashMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.2), paintSplashMat);
paintSplashMesh.visible = false;
scene.add(paintSplashMesh);

// Sand-Wave & Supersonic KO Dust Cone (0:40.5, 1:37.0)
const dustWaveMat = createDustWaveMaterial(0xd6a476, 0xffe4bc);
const dustWaveMesh = new THREE.Mesh(new THREE.ConeGeometry(1.75, 4.4, 24, 10, true), dustWaveMat);
dustWaveMesh.rotation.z = -Math.PI / 2;
dustWaveMesh.visible = false;
scene.add(dustWaveMesh);

// Concentric Impact Shockwave Rings (Chest Palm 1:05, Cross-Punch 1:29, Jacket Bulge 1:30)
const shockRingMat = createShockwaveRingMaterial(0xff4a24);
const shockRingMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8), shockRingMat);
shockRingMesh.visible = false;
scene.add(shockRingMesh);

const shockWhiteMat = createShockwaveRingMaterial(0xffffff);
const shockWhiteMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), shockWhiteMat);
shockWhiteMesh.visible = false;
scene.add(shockWhiteMesh);

// Jacket Back-Bulge White Hemisphere (1:30.0!)
const jacketBulgeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending });
const jacketBulgeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.62, 18, 14), jacketBulgeMat);
jacketBulgeMesh.visible = false;
scene.add(jacketBulgeMesh);

// Crimson Laser Puppet Whip-Wire (Act 4 1:08.5 – 1:31.5)
const crimsonWhipMat = createCrimsonWhipMaterial();
const crimsonWhipMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.14), crimsonWhipMat);
crimsonWhipMesh.visible = false;
scene.add(crimsonWhipMesh);

// 6 Giant Neon Emerald Crescent Slashes (Act 4 1:12.5 – 1:21.5)
const emeraldBlades = [];
const emeraldBladeGeo = buildArcGeo(0.95, 2.55, Math.PI * 0.72, 24);
for (let i = 0; i < 6; i++) {
  const mat = createEmeraldBladeMaterial();
  const mesh = new THREE.Mesh(emeraldBladeGeo, mat);
  mesh.visible = false;
  scene.add(mesh);
  emeraldBlades.push({ mesh, mat });
}

// Colossal Golden Dust Tornado Vortex (Act 5 1:23.2 – 1:25.2)
const tornadoMat = createGoldenTornadoMaterial();
const tornadoMesh = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 0.95, 7.2, 28, 14, true), tornadoMat);
tornadoMesh.visible = false;
scene.add(tornadoMesh);

// Radial Orange Sunset Speed-Line Backdrop Plane (Act 5 1:24.5 – 1:28.8)
const speedDomeMat = createRadialSpeedDomeMaterial();
const speedDomeMesh = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), speedDomeMat);
speedDomeMesh.visible = false;
scene.add(speedDomeMesh);

// Single-Draw-Call InstancedMesh Swarms (Bricks/Concrete, Emerald Glass Shards, Emerald-Lit Cubes, Wood Planks, Sparks, Dust Motes)
const _dummy = new THREE.Object3D();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();

function makeInstancedSwarm(geo, mat, count) {
  const im = new THREE.InstancedMesh(geo, mat, count);
  im.frustumCulled = false;
  im.visible = false;
  scene.add(im);
  return im;
}

const brickSwarm = makeInstancedSwarm(
  new THREE.BoxGeometry(0.28, 0.16, 0.22),
  new THREE.MeshStandardMaterial({ color: 0x9e6e54, roughness: 0.88 }),
  48,
);
const glassShardSwarm = makeInstancedSwarm(
  new THREE.OctahedronGeometry(0.09, 0),
  new THREE.MeshStandardMaterial({ color: 0x38e47c, emissive: 0x16a850, emissiveIntensity: 0.75, roughness: 0.10, metalness: 0.25 }),
  48,
);
const woodSplinterSwarm = makeInstancedSwarm(
  new THREE.BoxGeometry(0.46, 0.06, 0.11),
  new THREE.MeshStandardMaterial({ color: 0x8f623e, roughness: 0.74 }),
  20,
);
const emeraldCubeSwarm = makeInstancedSwarm(
  new THREE.BoxGeometry(0.48, 0.48, 0.48),
  createEmeraldCubeMaterial(),
  32,
);
const sparkSwarm = makeInstancedSwarm(
  new THREE.BoxGeometry(0.045, 0.045, 0.36),
  new THREE.MeshBasicMaterial({ color: 0xfff0b2, transparent: true, blending: THREE.AdditiveBlending }),
  42,
);
const dustMoteSwarm = makeInstancedSwarm(
  new THREE.OctahedronGeometry(0.032, 0),
  new THREE.MeshBasicMaterial({ color: 0xffe4b4, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending }),
  90,
);
dustMoteSwarm.visible = true;

// 4 Sparkling Gold-Jade Medallion Fracture Shards (Act 5 1:35.3 – 1:36.8!)
const medallionShards = [];
const medShardGeo = new THREE.OctahedronGeometry(0.11, 0);
for (let i = 0; i < 4; i++) {
  const m = new THREE.Mesh(
    medShardGeo,
    new THREE.MeshStandardMaterial({
      color: i % 2 === 0 ? 0xffcc42 : 0x38e69a,
      emissive: i % 2 === 0 ? 0x664400 : 0x14995c,
      emissiveIntensity: 0.75,
      metalness: 0.92,
      roughness: 0.18,
    }),
  );
  m.visible = false;
  scene.add(m);
  medallionShards.push(m);
}

// ============================================================================
// 4. LOADED HERO ASSETS, RIGS & PROP REFERENCES
// ============================================================================
let fightData = null;
let garyRig = null, briggsRig = null;
let garyFace = null, briggsFace = null;
let garyShadow = null, briggsShadow = null, oniShadow = null;
let propPillar = null, propRubble = null, propPallet = null, propChair = null;
let propBucket = null, propTable = null, propLadder = null, propBottle = null;
let propOni = null, propMedallion = null, propOilDrum = null;

// Cloned arena props (floor bottles, split table halves, falling concrete column, 5 oil drums!)
const floorBottles = [];
let heroBottle = null;
let splitTableL = null, splitTableR = null;
let fallingColumn = null;
const oilDrums = [];
const rubbleMounds = [];
const sandMoundMesh = new THREE.Mesh(
  new THREE.ConeGeometry(1.55, 0.72, 20),
  new THREE.MeshStandardMaterial({ color: 0xc29e7a, roughness: 0.96 }),
);
sandMoundMesh.position.set(-4.6, 0.36, 0.4);
sandMoundMesh.scale.set(1.2, 0.65, 1.0);
sandMoundMesh.receiveShadow = true;
warehouseGroup.add(sandMoundMesh);

function enableShadows(obj, cast = true, recv = true) {
  obj.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = cast;
      o.receiveShadow = recv;
      if (o.material && o.material.aoMap) o.material.aoMapIntensity = 0.85;
    }
  });
}

function attachActionFace(rig, charKey) {
  const headMesh = rig.bones.headMesh;
  if (!headMesh) return null;
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  drawActionFace(ctx, charKey, 'focus_glare', 'focus_glare', 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.46, metalness: 0.0 });
  headMesh.material = mat;
  return { ctx, tex, mat };
}

function updateFace(faceObj, charKey, exprA, exprB, u, t, opts = {}) {
  if (!faceObj) return;
  drawActionFace(faceObj.ctx, charKey, exprA, exprB, u, t, opts);
  faceObj.tex.needsUpdate = true;
  if (opts.emeraldGlow) {
    faceObj.mat.emissive.setHex(0x18e08a);
    faceObj.mat.emissiveIntensity = opts.emeraldGlow * 0.55;
  } else {
    faceObj.mat.emissive.setHex(0x000000);
    faceObj.mat.emissiveIntensity = 0.0;
  }
}

function placeBurstSwarm(swarm, origin, tLocal, dur, count, spreadXZ, peakY, spinRate = 7.0, scaleBase = 1.0) {
  if (tLocal < 0 || tLocal > dur) { swarm.visible = false; return; }
  swarm.visible = true;
  const u = clamp(tLocal / dur, 0, 1);
  for (let i = 0; i < count; i++) {
    const h1 = Math.sin(i * 12.9898 + 1.1) * 43758.5453;
    const h2 = Math.sin(i * 78.233 + 2.3) * 43758.5453;
    const h3 = Math.sin(i * 39.425 + 4.7) * 43758.5453;
    const f1 = h1 - Math.floor(h1), f2 = h2 - Math.floor(h2), f3 = h3 - Math.floor(h3);
    const ang = f1 * Math.PI * 2;
    const spd = (0.35 + f2 * 0.95) * spreadXZ;
    const vx = Math.cos(ang) * spd;
    const vz = Math.sin(ang) * spd * 0.72;
    const vy0 = (0.45 + f3 * 0.85) * peakY;
    const y = Math.max(0.08, origin[1] + vy0 * u - 0.5 * (peakY * 2.4) * u * u);
    const x = origin[0] + vx * u;
    const z = origin[2] + vz * u;
    const s = scaleBase * (0.55 + f3 * 0.85) * smoothstep(1.0, 0.82, u);
    _dummy.position.set(x, y, z);
    _dummy.rotation.set(tLocal * spinRate * (0.5 + f1), tLocal * spinRate * (0.5 + f2), f3 * 6.28);
    _dummy.scale.setScalar(Math.max(0.001, s));
    _dummy.updateMatrix();
    swarm.setMatrixAt(i, _dummy.matrix);
  }
  swarm.instanceMatrix.needsUpdate = true;
}

function updateAmbientDust(t, emeraldMix) {
  for (let i = 0; i < 90; i++) {
    const f1 = Math.abs(Math.sin(i * 19.31) * 43758.5) % 1;
    const f2 = Math.abs(Math.sin(i * 47.17) * 43758.5) % 1;
    const f3 = Math.abs(Math.sin(i * 83.73) * 43758.5) % 1;
    const x = lerp(-12, 12, f1) + Math.sin(t * 0.45 + i) * 0.65;
    const y = 0.4 + ((f2 * 5.0 + t * 0.14) % 5.0);
    const z = lerp(-7.5, 5.5, f3);
    _dummy.position.set(x, y, z);
    _dummy.rotation.set(t + i, t * 0.7, i);
    _dummy.scale.setScalar(0.65 + (i % 3) * 0.35);
    _dummy.updateMatrix();
    dustMoteSwarm.setMatrixAt(i, _dummy.matrix);
  }
  dustMoteSwarm.material.color.setHex(emeraldMix > 0.5 ? 0x58ffc4 : 0xffe4b4);
  dustMoteSwarm.instanceMatrix.needsUpdate = true;
}

// Helper to orient a 3D beam/wire plane cleanly from pA to pB
function placeBeamBetween(mesh, pA, pB, thickness = 0.12) {
  _vA.set(pA[0], pA[1], pA[2]);
  _vB.set(pB[0], pB[1], pB[2]);
  const dist = Math.max(0.05, _vA.distanceTo(_vB));
  mesh.position.copy(_vA).add(_vB).multiplyScalar(0.5);
  mesh.lookAt(_vB);
  mesh.rotateY(Math.PI / 2);
  mesh.scale.set(dist, thickness, 1.0);
  mesh.visible = true;
}

// ============================================================================
// 5. COLOR-SCRIPT LIGHTING & POST-PROCESS CONTROLLER
// ============================================================================
const _colSunsetBg = new THREE.Color(0xdf975c);
const _colSunsetFog = new THREE.Color(0xd28a52);
const _colCrimsonBg = new THREE.Color(0x1c1218);
const _colCrimsonFog = new THREE.Color(0x1a0e14);
const _colEmeraldBg = new THREE.Color(0x06161a);
const _colEmeraldFog = new THREE.Color(0x071a1e);

function applyColorScript(t) {
  // Smooth transitions across all 5 color-script phases!
  const crimsonMix = smoothstep(68.40, 68.70, t) * (1.0 - smoothstep(72.15, 72.45, t));
  const emeraldMix = smoothstep(72.20, 72.55, t) * (1.0 - smoothstep(81.45, 81.80, t));
  const sunsetMix = clamp(1.0 - crimsonMix - emeraldMix, 0, 1);

  // Act 2 Solarized Violet Bottle-Shatter window (17.56s – 18.60s)
  const solarize = smoothstep(17.54, 17.64, t) * (1.0 - smoothstep(18.35, 18.70, t));

  scene.background.copy(_colSunsetBg).lerp(_colCrimsonBg, crimsonMix).lerp(_colEmeraldBg, emeraldMix);
  scene.fog.color.copy(_colSunsetFog).lerp(_colCrimsonFog, crimsonMix).lerp(_colEmeraldFog, emeraldMix);
  scene.fog.density = lerp(0.0135, 0.024, emeraldMix + crimsonMix * 0.6);

  hemiLight.intensity = lerp(1.18, 0.42, emeraldMix + crimsonMix * 0.72);
  hemiLight.color.setHex(emeraldMix > 0.4 ? 0x32cfa0 : (crimsonMix > 0.4 ? 0x8a3a48 : 0xffdcb0));
  sunKey.intensity = lerp(3.30, 0.25, emeraldMix + crimsonMix * 0.85);
  frontFill.intensity = lerp(0.88, 0.48, emeraldMix + crimsonMix * 0.65);
  rimLight.color.setHex(emeraldMix > 0.4 ? 0x3effbe : 0x8be2ff);
  rimLight.intensity = lerp(1.30, 2.40, emeraldMix);

  skyMat.color.setRGB(
    lerp(1.0, 0.08, emeraldMix + crimsonMix * 0.82),
    lerp(1.0, 0.22, emeraldMix + crimsonMix * 0.82),
    lerp(1.0, 0.24, emeraldMix + crimsonMix * 0.82),
  );

  for (const r of sunsetRays) {
    r.update(t);
    r.mesh.visible = sunsetMix > 0.15;
  }

  // Impact flashes (2-frame B&W manga impact frames from fight_events.json!)
  let flashMode = 0.0;
  let chromaShake = 0.0;
  if (fightData && fightData.impactFlashes) {
    for (const fl of fightData.impactFlashes) {
      if (t >= fl.t && t < fl.t + fl.dur) {
        flashMode = fl.mode;
        chromaShake = 0.95;
      } else if (t >= fl.t + fl.dur && t < fl.t + fl.dur + 0.14) {
        chromaShake = Math.max(chromaShake, 0.75 * (1.0 - (t - fl.t - fl.dur) / 0.14));
      }
    }
  }

  // Action edge speed-lines during high-velocity dashes, throws & Act 5 charge!
  let speedLines = 0.0;
  if ((t >= 14.2 && t <= 15.6) || (t >= 84.6 && t <= 88.8) || (t >= 92.2 && t <= 93.2) || (t >= 96.8 && t <= 98.2)) {
    speedLines = 0.82;
  } else if ((t >= 73.0 && t <= 81.2) || (t >= 55.2 && t <= 60.5)) {
    speedLines = 0.42;
  }

  const fadeBlack = smoothstep(101.05, 101.68, t);

  sakugaPass.uniforms.uTime.value = t;
  sakugaPass.uniforms.uSunsetWarm.value = sunsetMix;
  sakugaPass.uniforms.uEmeraldMode.value = emeraldMix;
  sakugaPass.uniforms.uSolarizeViolet.value = solarize;
  sakugaPass.uniforms.uImpactFlash.value = flashMode;
  sakugaPass.uniforms.uSpeedLines.value = speedLines;
  sakugaPass.uniforms.uChromaShake.value = chromaShake;
  sakugaPass.uniforms.uFadeBlack.value = fadeBlack;

  return { sunsetMix, crimsonMix, emeraldMix, solarize, flashMode };
}

// ============================================================================
// 6. COMPLETE 28-SHOT CHOREOGRAPHY, PROPS & CAMERA EVALUATOR f(t)
// ============================================================================
let lastCamTarget = new THREE.Vector3(0, 1.5, 0);
let garyAirborne = false, briggsAirborne = false;

function resetFrameVfxAndProps() {
  violetAuraMesh.visible = false;
  laserSliceMesh.visible = false;
  smearArcA.visible = smearArcB.visible = false;
  paintSplashMesh.visible = false;
  dustWaveMesh.visible = false;
  shockRingMesh.visible = shockWhiteMesh.visible = false;
  jacketBulgeMesh.visible = false;
  crimsonWhipMesh.visible = false;
  for (const eb of emeraldBlades) eb.mesh.visible = false;
  tornadoMesh.visible = false;
  speedDomeMesh.visible = false;
  act5OccludePillar.visible = false;
  brickSwarm.visible = false;
  glassShardSwarm.visible = false;
  woodSplinterSwarm.visible = false;
  emeraldCubeSwarm.visible = false;
  sparkSwarm.visible = false;
  for (const ms of medallionShards) ms.visible = false;
  fxLightA.intensity = 0;
  fxLightB.intensity = 0;
  fxLightCrimson.intensity = 0;

  if (heroBottle) heroBottle.visible = false;
  if (propOni) propOni.visible = false;
  if (oniShadow) oniShadow.visible = false;
  if (propMedallion) propMedallion.visible = false;
  if (splitTableL) splitTableL.visible = false;
  if (splitTableR) splitTableR.visible = false;
  if (fallingColumn) fallingColumn.visible = false;
  if (propChair) {
    propChair.visible = true;
    propChair.position.set(4.1, 0.0, 0.25);
    propChair.rotation.set(0, -0.45, 0);
  }
  if (propBucket) {
    propBucket.visible = true;
    propBucket.position.set(4.85, 0.0, 0.55);
    propBucket.rotation.set(0, 0, 0);
  }
  if (propTable) {
    propTable.visible = true;
    propTable.position.set(2.6, 0.0, -0.8);
    propTable.rotation.set(0, 0, 0);
  }
  if (propLadder) {
    propLadder.visible = true;
    propLadder.position.set(0.0, 0.0, -2.5);
    propLadder.rotation.set(0, 0.12, 0);
  }
  // Reset 5-drum steel oil barrel cluster at far right (X = +9.6..+11.2)
  const drumBase = [
    [9.4, 0, -0.9], [10.1, 0, 0.3], [10.7, 0, -0.6], [11.2, 0, 0.7], [9.9, 0, -1.6],
  ];
  for (let i = 0; i < oilDrums.length; i++) {
    oilDrums[i].visible = true;
    oilDrums[i].position.set(drumBase[i][0], 0, drumBase[i][2]);
    oilDrums[i].rotation.set(0, i * 0.7, 0);
  }
  craterDecal.visible = false;
}

function setCamera(pos, look, fov = 54, roll = 0, shakeAmt = 0, t = 0) {
  const sx = shakeAmt > 0 ? Math.sin(t * 78.0) * shakeAmt : 0;
  const sy = shakeAmt > 0 ? Math.cos(t * 94.0) * shakeAmt * 0.85 : 0;
  camera.fov = fov;
  camera.position.set(pos[0] + sx, pos[1] + sy, pos[2]);
  lastCamTarget.set(look[0], look[1], look[2]);
  camera.lookAt(lastCamTarget);
  if (Math.abs(roll) > 1e-4) camera.rotateZ(roll);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}

function updateSceneAt(rawT) {
  const hs = evalHitStop(rawT, fightData ? fightData.hitStops : []);
  const t = hs.animT;
  const vib = hs.vib;

  resetFrameVfxAndProps();
  const cs = applyColorScript(rawT);
  updateAmbientDust(rawT, cs.emeraldMix);

  // Default character transforms (overridden cleanly by active shot!)
  let gPos = [-2.4, 0, 0], gYaw = Math.PI / 2;
  let bPos = [2.4, 0, 0],  bYaw = -Math.PI / 2;
  let gPoseA = 'guardStance', gPoseB = 'guardStance', gU = 0, gOpts = {};
  let bPoseA = 'guardStance', bPoseB = 'guardStance', bU = 0, bOpts = {};
  let gExpr = 'focus_glare', bExpr = 'smirk_cocky';
  let gFaceOpts = { scuffAmt: smoothstep(3.0, 66.0, rawT) * 0.9 };
  let bFaceOpts = { scuffAmt: smoothstep(37.0, 93.0, rawT) * 0.8 };
  garyAirborne = false;
  briggsAirborne = false;

  // Show wall silhouette crater permanently after 66.95s!
  craterDecal.visible = rawT >= 66.95;

  // =========================================================================
  // ACT 1 (0:00.0 – 0:11.5): VIOLET KICK -> WALL CRASH -> CROUCH -> AURA
  // =========================================================================
  if (rawT < 1.40) {
    // Shot 01: Briggs Electric Violet leg-blast kick & airborne somersault recoil!
    const u = clamp(t / 1.40, 0, 1);
    gPos = [-3.2 - smoothstep(0.48, 1.40, t) * 2.5, smoothstep(0.48, 1.0, t) * 1.4, 0];
    gPoseA = 'guardStance'; gPoseB = 'launchedAir'; gU = smoothstep(0.45, 0.72, t);
    garyAirborne = t >= 0.48;
    gExpr = t < 0.48 ? 'focus_glare' : 'impact_flinch';

    if (t < 0.72) {
      bPos = [-0.6, 0, 0];
      bPoseA = 'guardStance'; bPoseB = 'violetKickCharge'; bU = smoothstep(0.05, 0.46, t);
      bExpr = 'smirk_cocky';
    } else {
      const arc = evalBounceArc(t, 0.72, 0.68, [-0.6, 0, 0], [2.4, 0, 0], 1.65, 0);
      bPos = [arc.x, arc.y, arc.z];
      bPoseA = 'launchedAir'; bPoseB = 'guardStance'; bU = smoothstep(0.75, 1.0, arc.u);
      bOpts = { airborne: true, extraPitch: arc.u * Math.PI * 2.0 };
      briggsAirborne = true;
      bExpr = 'smirk_cocky';
    }
    // Violet glow wrapping Briggs' left shin!
    if (t < 0.85) {
      violetAuraMesh.visible = true;
      violetAuraMesh.position.set(bPos[0] - 0.52, bPos[1] + 1.15, bPos[2]);
      violetAuraMesh.rotation.set(0, 0, Math.PI / 2.2);
      violetAuraMat.uniforms.uTime.value = rawT;
      violetAuraMat.uniforms.uOpacity.value = 0.95 * (1.0 - smoothstep(0.55, 0.85, t));
      violetAuraMat.uniforms.uMagMix.value = 0.25;
      fxLightA.position.set(bPos[0] - 0.6, 1.4, 1.2); fxLightA.color.setHex(0xb838ff); fxLightA.intensity = 9.0;
    }
    if (rawT >= 0.46) {
      shockRingMesh.visible = true; shockRingMesh.position.set(-1.55, 1.35, 0.1);
      shockRingMesh.lookAt(camera.position);
      const su = clamp((rawT - 0.46) / 0.48, 0, 1);
      shockRingMesh.scale.setScalar(0.35 + su * 1.9);
      shockRingMat.uniforms.uColor.value.setHex(0xff9c38);
      shockRingMat.uniforms.uOpacity.value = 1.0 - su;
      shockRingMat.uniforms.uRings.value = 1.0;
      placeBurstSwarm(brickSwarm, [-1.6, 1.0, 0], rawT - 0.46, 0.92, 22, 4.5, 3.2, 8, 0.85);
    }
    setCamera([lerp(-2.2, 0.6, u), lerp(1.05, 2.25, u), lerp(4.8, 7.6, u)], [lerp(-1.2, 0.2, u), 1.45, 0], 54, -0.06 * (1 - u), hs.active ? 0.14 : 0, rawT);

  } else if (rawT < 3.60) {
    // Shot 02: Wide warehouse establishing -> Gary blasts left crashing back-first into brick wall!
    const u = clamp((t - 1.40) / 2.20, 0, 1);
    bPos = [2.6, 0, 0]; bPoseA = 'guardStance'; bExpr = 'smirk_cocky';
    if (t < 2.95) {
      const fu = smoothstep(1.55, 2.95, t);
      gPos = [lerp(-1.8, -9.8, fu), lerp(1.4, 2.35, Math.sin(fu * Math.PI * 0.65)), 0];
      gPoseA = 'launchedAir'; gOpts = { airborne: true, extraRoll: 0.25 }; garyAirborne = true;
      gExpr = 'impact_flinch';
    } else {
      const du = clamp((t - 2.95) / 0.65, 0, 1);
      gPos = [-9.75 + vib, lerp(2.25, 0.0, easeOutCubic(du)), 0];
      gPoseA = 'launchedAir'; gPoseB = 'crouch3Point'; gU = smoothstep(0.25, 1.0, du);
      garyAirborne = du < 0.78;
      gExpr = 'impact_flinch';
      placeBurstSwarm(brickSwarm, [-10.2, 2.2, 0], rawT - 2.95, 1.2, 44, 6.2, 4.2, 9.5, 1.0);
      placeBurstSwarm(sparkSwarm, [-10.1, 2.1, 0.3], rawT - 2.95, 0.45, 26, 4.5, 3.0, 12, 1.1);
    }
    const camX = lerp(-2.2, -6.2, smoothstep(2.0, 3.05, t));
    setCamera([camX, lerp(2.5, 1.9, u), lerp(10.8, 6.8, smoothstep(2.1, 3.1, t))], [lerp(-4.5, -9.2, smoothstep(2.1, 3.05, t)), 1.75, 0], 54, 0.04, rawT >= 2.94 && rawT <= 3.28 ? 0.16 : 0, rawT);

  } else if (rawT < 6.50) {
    // Shot 03: Gary drops into iconic 3-point superhero crouch amid 5 standing green bottles & falling bricks!
    const u = clamp((t - 3.60) / 2.90, 0, 1);
    gPos = [-8.6, 0, 0]; gYaw = Math.PI / 2;
    gPoseA = 'crouch3Point'; gPoseB = 'crouch3Point'; gU = 0;
    gExpr = u < 0.45 ? 'grit_teeth' : 'focus_glare';
    bPos = [2.6, 0, 0]; bPoseA = 'guardStance';
    if (rawT < 5.95) placeBurstSwarm(brickSwarm, [-9.2, 3.4, -0.3], rawT - 3.60, 2.35, 18, 2.8, 1.4, 6.0, 0.72);
    setCamera([lerp(-5.1, -5.8, u), lerp(1.05, 1.35, u), lerp(3.4, 2.85, u)], [-8.5, 1.02, 0], 54, 0, 0, rawT);

  } else if (rawT < 8.50) {
    // Shot 04: Tight intense face close-up on Gary breathing & glaring!
    const u = clamp((t - 6.50) / 2.00, 0, 1);
    gPos = [-8.4, 0, 0]; gYaw = Math.PI * 0.36;
    gPoseA = 'crouch3Point'; gPoseB = 'guardStance'; gU = smoothstep(0.0, 0.55, u);
    gExpr = u < 0.55 ? 'grit_teeth' : 'focus_glare';
    bPos = [2.6, 0, 0];
    setCamera([-7.1, lerp(1.65, 2.15, u), lerp(2.15, 1.92, u)], [-8.35, lerp(1.55, 2.12, u), 0], 42, -0.04, 0, rawT);

  } else if (rawT < 11.50) {
    // Shot 05: Briggs steps out between sunlit pillars raising Violet->Magenta forearm plasma aura!
    const u = clamp((t - 8.50) / 3.00, 0, 1);
    gPos = [-7.8, 0, 0]; gPoseA = 'guardStance';
    bPos = [lerp(3.2, 1.8, easeOutCubic(u)), 0, 0]; bYaw = -Math.PI * 0.36;
    bPoseA = 'guardStance'; bPoseB = 'violetForearmRaise'; bU = smoothstep(0.05, 0.45, u);
    bExpr = 'smirk_cocky';
    bFaceOpts = { ...bFaceOpts, violetTint: smoothstep(0.15, 0.85, u) * 0.9 };

    violetAuraMesh.visible = true;
    violetAuraMesh.position.set(bPos[0] - 0.52, 1.92, bPos[2] + 0.42);
    violetAuraMesh.rotation.set(0.35, 0, 0.25);
    violetAuraMat.uniforms.uTime.value = rawT;
    violetAuraMat.uniforms.uOpacity.value = smoothstep(0.08, 0.35, u) * 0.98;
    // Iconic Violet -> Hot Magenta -> Violet shift!
    violetAuraMat.uniforms.uMagMix.value = Math.sin(smoothstep(0.32, 0.95, u) * Math.PI);
    fxLightA.position.set(bPos[0] - 0.65, 2.0, 1.0);
    fxLightA.color.setHex(violetAuraMat.uniforms.uMagMix.value > 0.5 ? 0xff2c88 : 0xb838ff);
    fxLightA.intensity = 10.5 * smoothstep(0.08, 0.4, u);
    setCamera([lerp(-0.8, -0.3, u), 1.85, lerp(4.2, 3.15, u)], [bPos[0] - 0.15, 1.92, 0], 48, 0.04, 0, rawT);

  // =========================================================================
  // ACT 2 (0:11.5 – 0:25.0): BOTTLE THROW -> VIOLET SOLARIZED SLICE -> UP-KICK
  // =========================================================================
  } else if (rawT < 15.40) {
    // Shot 06: Gary snatches standing green bottle & baseball-pitcher whips it full speed!
    const u = clamp((t - 11.50) / 3.90, 0, 1);
    gPos = [-6.8, 0, 0]; gYaw = Math.PI / 2;
    bPos = [2.2, 0, 0]; bPoseA = 'violetForearmRaise'; bExpr = 'smirk_cocky';

    if (t < 13.30) {
      const gu = smoothstep(11.6, 12.6, t);
      gPoseA = 'guardStance'; gPoseB = 'bottleGrab'; gU = gu;
      gExpr = 'focus_glare';
      if (heroBottle) {
        heroBottle.visible = true;
        heroBottle.scale.setScalar(1.35);
        heroBottle.position.set(lerp(-5.85, -6.15, gu), lerp(0.0, 0.85, smoothstep(12.2, 13.2, t)), 0.35);
        heroBottle.rotation.set(0, 0, gu * 0.4);
      }
      setCamera([-4.6, 1.15, 3.45], [-6.4, 1.05, 0.15], 50, -0.05, 0, rawT);
    } else if (t < 14.42) {
      const wu = smoothstep(13.30, 14.35, t);
      gPoseA = 'bottleGrab'; gPoseB = 'pitcherWindup'; gU = wu;
      gExpr = 'grit_teeth';
      if (heroBottle) {
        heroBottle.visible = true; heroBottle.scale.setScalar(1.35);
        heroBottle.position.set(-7.35, 2.35, -0.25);
        heroBottle.rotation.set(0.4, 0, 0.85);
      }
      setCamera([-3.8, 1.65, 4.3], [-6.7, 1.65, 0], 54, 0.08, 0, rawT);
    } else {
      const tu = clamp((t - 14.42) / 0.98, 0, 1);
      gPoseA = 'pitcherWindup'; gPoseB = 'pitcherRelease'; gU = easeOutCubic(Math.min(1, tu * 4.5));
      gExpr = 'battle_scream';
      if (heroBottle) {
        heroBottle.visible = true; heroBottle.scale.setScalar(1.55);
        heroBottle.position.set(lerp(-5.6, 1.2, tu), lerp(1.95, 1.85, tu), 0.1);
        heroBottle.rotation.set(tu * 26.0, 0, Math.PI / 2);
      }
      smearArcA.visible = tu < 0.45;
      smearArcA.position.set(-5.7, 1.95, 0.1); smearArcA.rotation.set(0.3, 0, 0);
      smearMatA.uniforms.uTime.value = rawT; smearMatA.uniforms.uOpacity.value = 0.95 * (1 - tu * 2);
      setCamera([lerp(-3.2, -1.0, tu), 1.72, lerp(4.8, 4.1, tu)], [lerp(-5.4, 0.2, tu), 1.82, 0], 56, -0.10, 0.03, rawT);
    }

  } else if (rawT < 19.40) {
    // Shot 07: SIGNATURE SAKUGA #1 — Briggs Two-Finger Violet Beam Slice & Solarized Slow-Mo Bottle Shatter!
    gPos = [-6.8, 0, 0]; gPoseA = 'pitcherRelease';
    bPos = [2.2, 0, 0]; bYaw = -Math.PI * 0.45;
    bPoseA = 'violetForearmRaise'; bPoseB = 'twoFingerSlice'; bU = smoothstep(17.35, 17.56, t);
    bExpr = 'smirk_cocky';
    bFaceOpts = { ...bFaceOpts, violetTint: 0.95 };

    // Glowing violet fingertips aura
    violetAuraMesh.visible = true;
    violetAuraMesh.position.set(bPos[0] - 0.85, 1.96, 0.25);
    violetAuraMesh.scale.setScalar(0.55);
    violetAuraMat.uniforms.uTime.value = rawT;
    violetAuraMat.uniforms.uOpacity.value = 0.96;
    violetAuraMat.uniforms.uMagMix.value = smoothstep(17.2, 17.6, t);
    fxLightA.position.set(bPos[0] - 0.8, 2.0, 1.4); fxLightA.color.setHex(0xe838ff); fxLightA.intensity = 12.0;

    if (rawT < 17.52) {
      const bu = clamp((rawT - 15.40) / 2.12, 0, 1);
      if (heroBottle) {
        heroBottle.visible = true; heroBottle.scale.setScalar(1.65);
        heroBottle.position.set(lerp(-1.4, 0.85, bu), 1.95, 0.15);
        heroBottle.rotation.set(bu * 32.0, 0, Math.PI / 2);
      }
      if (rawT < 16.55) {
        setCamera([0.2, 1.92, 4.1], [1.4, 1.95, 0], 48, 0.05, 0, rawT);
      } else {
        // Extreme tight violet-lit eye close-up right before the beam slice!
        setCamera([1.35, 2.38, 1.75], [2.15, 2.36, 0], 38, -0.05, 0, rawT);
      }
    } else {
      // 17.52s – 19.40s: Blinding horizontal Magenta-White Laser Beam -> Solarized Slow-Mo Glass Explosion!
      const su = clamp((rawT - 17.52) / 1.88, 0, 1);
      laserSliceMesh.visible = rawT < 17.85;
      laserSliceMesh.position.set(0.8, 1.96, 0.5);
      laserSliceMat.uniforms.uOpacity.value = 1.0 - smoothstep(17.60, 17.85, rawT);
      // Bullet-time tumbling bottle neck flying straight past camera + 48 sparkling emerald glass shards!
      if (heroBottle) {
        heroBottle.visible = true; heroBottle.scale.setScalar(1.55);
        heroBottle.position.set(lerp(0.85, 0.25, su), lerp(1.96, 2.32, su), lerp(0.25, 3.0, su));
        heroBottle.rotation.set(su * 4.5, su * 3.2, 1.2 + su * 2.5);
      }
      placeBurstSwarm(glassShardSwarm, [0.85, 1.95, 0.25], (rawT - 17.52) * 0.34, 1.2, 48, 4.2, 2.4, 3.2, 1.35);
      setCamera([lerp(-0.2, 0.4, su), 1.95, lerp(4.4, 3.9, su)], [1.1, 1.96, 0.1], 52, -0.07, rawT < 17.75 ? 0.12 : 0, rawT);
    }

  } else if (rawT < 25.00) {
    // Shot 08: Gary sprints & dives -> Briggs drops flat & intercepts with lying up-kick -> Backflip skid & roar!
    if (t < 20.95) {
      const du = clamp((t - 19.40) / 1.55, 0, 1);
      gPos = [lerp(-5.8, 0.45, easeInOutCubic(du)), du < 0.42 ? 0 : Math.sin(((du - 0.42) / 0.58) * Math.PI * 0.72) * 1.95, 0];
      gPoseA = du < 0.42 ? 'guardStance' : 'divingPunch';
      gOpts = du < 0.42 ? { sprintSpeed: 14.5, sprintAmp: 1.0 } : { airborne: true };
      garyAirborne = du >= 0.42;
      gExpr = 'battle_scream';

      bPos = [2.2, 0, 0];
      bPoseA = 'guardStance'; bPoseB = 'lyingUpKick'; bU = smoothstep(20.35, 20.92, t);
      bExpr = 'smirk_cocky';
      setCamera([lerp(-2.5, 0.8, du), lerp(1.5, 1.35, du), 6.2], [lerp(-2.2, 1.2, du), 1.65, 0], 54, 0.06, 0, rawT);
    } else if (t < 22.35) {
      const bu = clamp((t - 20.95) / 1.40, 0, 1);
      const arc = evalBounceArc(t, 20.95, 1.40, [0.45, 1.45, 0], [-4.2, 0, 0], 2.1, 0);
      gPos = [arc.x + vib, arc.y, arc.z];
      gPoseA = 'launchedAir'; gPoseB = 'skidSlide'; gU = smoothstep(0.75, 1.0, bu);
      gOpts = { airborne: true, extraPitch: -bu * Math.PI * 2.0 }; garyAirborne = true;
      gExpr = 'impact_flinch';
      bPos = [2.2, 0, 0]; bPoseA = 'lyingUpKick'; bPoseB = 'guardStance'; bU = smoothstep(0.45, 0.95, bu);
      shockWhiteMesh.visible = rawT < 21.45;
      shockWhiteMesh.position.set(1.1, 1.6, 0.2); shockWhiteMesh.lookAt(camera.position);
      shockWhiteMesh.scale.setScalar(0.3 + clamp((rawT - 20.95) / 0.5, 0, 1) * 1.8);
      shockWhiteMat.uniforms.uOpacity.value = 1.0 - clamp((rawT - 20.95) / 0.5, 0, 1);
      setCamera([lerp(0.6, -2.5, bu), 1.75, 6.8], [lerp(0.8, -3.2, bu), 1.7, 0], 54, -0.07, hs.active ? 0.14 : 0, rawT);
    } else {
      const su = clamp((t - 22.35) / 2.65, 0, 1);
      gPos = [lerp(-4.2, -5.8, easeOutCubic(Math.min(1, su * 2.2))), 0, 0];
      gPoseA = 'skidSlide'; gPoseB = 'guardStance'; gU = smoothstep(0.48, 0.85, su);
      gExpr = su < 0.62 ? 'grit_teeth' : 'battle_scream';
      bPos = [2.2, 0, 0]; bPoseA = 'guardStance';
      if (su < 0.55) placeBurstSwarm(brickSwarm, [gPos[0] + 0.5, 0.2, 0], rawT - 22.35, 1.45, 16, 2.5, 1.2, 6, 0.55);
      setCamera([lerp(-2.5, -3.8, su), lerp(1.15, 1.75, su), lerp(5.4, 4.1, su)], [gPos[0] + 0.2, 1.45, 0], 52, 0.04, 0, rawT);
    }

  // =========================================================================
  // ACT 3 (0:25.0 – 1:08.5): PALLETS -> PILLAR WALL-RUN -> CHAIR/PAINT ->
  //                          SAND BLIND -> HEAD VAULT -> TABLE/LADDER ->
  //                          CEILING HANDSTAND -> WING CHUN CQC -> EMERALD EYES -> WALL CRATER
  // =========================================================================
  } else if (rawT < 28.50) {
    // Shot 09: Violet fist hook vs Pallet CQC duck, high roundhouse & low sweeping dust launch!
    const u = clamp((t - 25.00) / 3.50, 0, 1);
    if (t < 26.85) {
      gPos = [-1.1, 0, 0]; bPos = [0.85, 0, 0];
      const cu = smoothstep(25.75, 26.15, t);
      gPoseA = 'guardStance'; gPoseB = 'cqcStrikeA'; gU = cu; gExpr = 'battle_scream';
      bPoseA = 'violetForearmRaise'; bPoseB = 'cqcStrikeB'; bU = cu; bExpr = 'grit_teeth';
      violetAuraMesh.visible = true;
      violetAuraMesh.position.set(bPos[0] - 0.65, 1.85, 0.15); violetAuraMesh.scale.setScalar(0.8);
      violetAuraMat.uniforms.uTime.value = rawT; violetAuraMat.uniforms.uOpacity.value = 0.92;
      violetAuraMat.uniforms.uMagMix.value = 0.2;
      fxLightA.position.set(bPos[0] - 0.5, 1.9, 1.2); fxLightA.color.setHex(0xb838ff); fxLightA.intensity = 9.0;
    } else if (t < 28.00) {
      gPos = [-0.95, 0, 0]; bPos = [0.95, 0, 0];
      const ku = smoothstep(27.15, 27.60, t);
      gPoseA = 'guardStance'; gPoseB = 'highRoundhouse'; gU = ku; gExpr = 'battle_scream';
      bPoseA = 'guardStance'; bPoseB = 'splitDuck'; bU = ku; bExpr = 'smirk_cocky';
      smearArcA.visible = ku > 0.2;
      smearArcA.position.set(0.0, 2.05, 0.0); smearArcA.rotation.set(0.1, 0, 0.15);
      smearMatA.uniforms.uTime.value = rawT; smearMatA.uniforms.uOpacity.value = 0.88;
    } else {
      const lu = clamp((t - 28.00) / 0.50, 0, 1);
      gPos = [-0.95, 0, 0]; gPoseA = 'lowSweepKick'; gExpr = 'battle_scream';
      bPos = [lerp(0.95, 2.8, lu) + vib, lerp(0.2, 3.6, easeOutCubic(lu)), -0.3];
      bPoseA = 'launchedAir'; bOpts = { airborne: true, extraRoll: lu * 2.2 }; briggsAirborne = true;
      bExpr = 'shock_wide';
      dustWaveMesh.visible = true; dustWaveMesh.position.set(0.4, 0.65, 0);
      dustWaveMesh.scale.set(0.8 + lu * 0.7, 0.8 + lu * 0.8, 0.8 + lu * 0.7);
      dustWaveMat.uniforms.uTime.value = rawT; dustWaveMat.uniforms.uOpacity.value = 0.82 * (1 - lu * 0.4);
    }
    setCamera([lerp(-0.4, 0.6, u), lerp(1.7, 1.4, u), lerp(6.8, 7.2, u)], [0.2, lerp(1.5, 2.3, smoothstep(27.9, 28.5, t)), -0.4], 54, -0.05, hs.active ? 0.12 : 0, rawT);

  } else if (rawT < 34.80) {
    // Shot 10: Erupting cinderblocks, brick kicks & Briggs wall-running falling concrete column (0:30.5–0:31.4)!
    const u = clamp((t - 28.50) / 6.30, 0, 1);
    if (fallingColumn) {
      fallingColumn.visible = t >= 29.8 && t <= 32.8;
      const fu = clamp((t - 29.8) / 3.0, 0, 1);
      fallingColumn.position.set(1.6, lerp(4.2, 0.4, fu * fu), -0.4);
      fallingColumn.rotation.set(0, 0, lerp(0.15, 0.62, fu));
    }
    if (t < 31.60) {
      gPos = [lerp(-2.2, -1.2, smoothstep(28.5, 31.5, t)), 0, 0];
      gPoseA = 'guardStance'; gPoseB = 'cqcStrikeB'; gU = Math.abs(Math.sin(t * 5));
      gExpr = t > 31.1 ? 'impact_flinch' : 'battle_scream';
      // Briggs rebounds & runs vertically UP the falling concrete column at 30.6–31.4!
      const wu = clamp((t - 30.4) / 1.1, 0, 1);
      bPos = [lerp(2.4, 1.0, wu), lerp(0.4, 2.85, Math.sin(wu * Math.PI * 0.85)), -0.2];
      bPoseA = 'highRoundhouse'; bPoseB = 'verticalHeadVault'; bU = wu;
      bOpts = { airborne: true, extraPitch: -0.55 * wu }; briggsAirborne = true;
      bExpr = 'grit_teeth';
      placeBurstSwarm(brickSwarm, [0.4, 1.6, 0], (rawT - 28.5) % 2.4, 2.4, 34, 5.2, 3.8, 7.5, 1.05);
      setCamera([lerp(-0.5, 0.2, u), lerp(1.9, 2.2, wu), 7.6], [0.2, 1.85, -0.2], 54, 0.06, 0.03, rawT);
    } else {
      // Mid-air flying grapple & kick duel (31.6 – 34.8)!
      const au = clamp((t - 31.6) / 3.2, 0, 1);
      const jump = Math.sin(au * Math.PI);
      gPos = [lerp(-1.4, 1.0, au), jump * 2.1, 0];
      bPos = [lerp(1.4, -1.1, au), Math.sin(clamp(au * 1.15, 0, 1) * Math.PI) * 2.25, 0];
      gYaw = gPos[0] < bPos[0] ? Math.PI / 2 : -Math.PI / 2;
      bYaw = -gYaw;
      gPoseA = 'divingPunch'; gPoseB = 'highRoundhouse'; gU = au; gOpts = { airborne: jump > 0.1 }; garyAirborne = jump > 0.1;
      bPoseA = 'highRoundhouse'; bPoseB = 'divingPunch'; bU = au; bOpts = { airborne: jump > 0.1 }; briggsAirborne = jump > 0.1;
      gExpr = 'grit_teeth'; bExpr = 'smirk_cocky';
      placeBurstSwarm(brickSwarm, [0, 1.5, 0], rawT - 31.6, 3.2, 24, 5.5, 3.2, 6.5, 0.9);
      setCamera([0.0, 2.1, 8.2], [0.0, 1.8 + jump * 0.8, 0], 54, -0.05, 0, rawT);
    }

  } else if (rawT < 38.20) {
    // Shot 11: SIGNATURE SAKUGA #2 — Breakdance One-Hand Crescent Kick -> Chair & Paint Splash -> Chair Punch Shatter!
    if (t < 35.60) {
      const bu = clamp((t - 34.80) / 0.80, 0, 1);
      bPos = [0.2, 0, 0]; bYaw = Math.PI / 2;
      bPoseA = 'guardStance'; bPoseB = 'breakdanceHandKick'; bU = easeOutCubic(Math.min(1, bu * 2.6));
      bExpr = 'smirk_cocky';
      const ku = smoothstep(35.08, 35.58, t);
      gPos = [lerp(1.75, 4.15, ku) + vib, Math.sin(ku * Math.PI) * 0.75, 0.1]; gYaw = -Math.PI / 2;
      gPoseA = 'guardStance'; gPoseB = 'launchedAir'; gU = ku; garyAirborne = ku > 0.1 && ku < 0.9;
      gExpr = 'impact_flinch';
      smearArcB.visible = rawT >= 34.95 && rawT <= 35.35;
      smearArcB.position.set(1.0, 1.65, 0.1); smearArcB.rotation.set(0.2, 0, -0.2);
      smearMatB.uniforms.uTime.value = rawT; smearMatB.uniforms.uOpacity.value = 0.95;
      if (propChair && ku > 0.45) {
        propChair.position.set(4.15 + (ku - 0.45) * 0.9, (ku - 0.45) * 0.5, 0.25);
        propChair.rotation.set(0, -0.45, -(ku - 0.45) * 1.4);
      }
      setCamera([2.1, 1.65, 8.2], [2.1, 1.45, 0.1], 54, 0, hs.active ? 0.14 : 0, rawT);
    } else if (t < 37.18) {
      // Paint bucket explodes white paint across left doorway; Gary catches & hurls chair at Briggs!
      const cu = clamp((t - 35.60) / 1.58, 0, 1);
      bPos = [lerp(0.2, 1.45, cu), 0, 0]; bYaw = Math.PI / 2;
      bPoseA = 'guardStance'; bPoseB = 'dragonPunchImpact'; bU = smoothstep(0.65, 1.0, cu); bOpts = { sprintSpeed: 12, sprintAmp: cu < 0.7 ? 1 : 0 };
      gPos = [4.55, 0, 0.1]; gYaw = -Math.PI / 2;
      gPoseA = 'overheadHurl'; gPoseB = 'pitcherRelease'; gU = smoothstep(0.45, 0.85, cu);
      gExpr = 'battle_scream'; bExpr = 'grit_teeth';
      // Paint splash ribbon + knocked bucket!
      paintSplashMesh.visible = true;
      paintSplashMesh.position.set(-2.4, 1.45, -1.8);
      paintSplashMat.uniforms.uTime.value = rawT;
      paintSplashMat.uniforms.uProgress.value = clamp(cu * 1.4, 0, 1);
      paintSplashMat.uniforms.uOpacity.value = 0.92;
      if (propBucket) { propBucket.position.set(5.3, 0.35, 0.8); propBucket.rotation.set(1.4, 0.5, 1.2); }
      if (propChair) {
        const fly = smoothstep(0.42, 0.98, cu);
        propChair.position.set(lerp(4.1, 2.25, fly), lerp(1.6, 1.55, fly) + Math.sin(fly * Math.PI) * 0.55, 0.1);
        propChair.rotation.set(fly * 3.8, -0.45, fly * 4.5);
      }
      setCamera([2.4, 1.65, 8.4], [2.4, 1.45, 0], 54, 0, 0, rawT);
    } else {
      // 37.18s: Briggs punches STRAIGHT THROUGH flying wooden chair — shattering into 20 wood planks!
      const su = clamp((t - 37.18) / 1.02, 0, 1);
      bPos = [lerp(1.55, 2.15, su) + vib, 0, 0]; bYaw = Math.PI / 2;
      bPoseA = 'dragonPunchImpact'; bExpr = 'battle_scream';
      gPos = [lerp(4.55, 5.2, su), 0, 0.1]; gYaw = -Math.PI / 2;
      gPoseA = 'guardStance'; gExpr = 'shock_wide';
      if (propChair) propChair.visible = false;
      placeBurstSwarm(woodSplinterSwarm, [2.45, 1.6, 0.1], rawT - 37.18, 1.05, 20, 5.4, 3.6, 11.0, 1.25);
      placeBurstSwarm(sparkSwarm, [2.45, 1.6, 0.1], rawT - 37.18, 0.4, 24, 3.5, 2.4, 10, 1.0);
      setCamera([2.8, 1.65, 7.6], [2.8, 1.55, 0], 54, 0.05, hs.active ? 0.14 : 0, rawT);
    }

  } else if (rawT < 43.50) {
    // Shot 12: SIGNATURE SAKUGA #3 — Rapid Palm Blur -> Sand-Mound Blinding Kick -> Briggs Grit-Squint Macro CU!
    if (t < 39.80) {
      const pu = clamp((t - 38.20) / 1.60, 0, 1);
      bPos = [lerp(-0.2, -1.8, pu), 0, 0]; bYaw = -Math.PI / 2;
      bPoseA = 'cqcStrikeA'; bPoseB = 'cqcStrikeB'; bU = 0.5 + 0.5 * Math.sin(t * 28.0);
      bExpr = 'battle_scream';
      gPos = [lerp(-2.4, -4.2, pu), 0, 0.2]; gYaw = Math.PI / 2;
      gPoseA = 'guardStance'; gOpts = { sprintSpeed: 13, sprintAmp: 0.9 }; gExpr = 'focus_glare';
      smearArcA.visible = true; smearArcA.position.set(bPos[0] - 0.85, 1.72, 0);
      smearMatA.uniforms.uTime.value = rawT * 2.0; smearMatA.uniforms.uOpacity.value = 0.90;
      setCamera([lerp(-0.8, -2.6, pu), 1.75, 5.4], [bPos[0] - 0.3, 1.75, 0], 52, -0.04, 0, rawT);
    } else if (t < 41.70) {
      // Gary stomps sand mound & kicks a colossal blinding sand wave into Briggs' face!
      const su = clamp((t - 39.80) / 1.90, 0, 1);
      gPos = [-4.2, 0, 0.3]; gYaw = Math.PI / 2;
      gPoseA = 'guardStance'; gPoseB = 'sandScoopKick'; gU = smoothstep(0.15, 0.42, su); gExpr = 'battle_scream';
      bPos = [-1.4, 0, 0.2]; bYaw = -Math.PI / 2;
      bPoseA = 'guardStance'; bPoseB = 'blindedRecoil'; bU = smoothstep(0.40, 0.72, su); bExpr = 'dust_squint';
      if (t >= 40.35) {
        const wu = clamp((t - 40.35) / 1.35, 0, 1);
        dustWaveMesh.visible = true;
        dustWaveMesh.position.set(lerp(-3.2, -1.1, wu), lerp(0.8, 1.85, wu), 0.25);
        dustWaveMesh.scale.set(0.75 + wu * 0.9, 0.9 + wu * 1.1, 0.75 + wu * 0.9);
        dustWaveMat.uniforms.uTime.value = rawT;
        dustWaveMat.uniforms.uOpacity.value = 0.92 * (1 - smoothstep(0.7, 1.0, wu));
      }
      setCamera([-2.6, 1.55, 6.8], [-2.5, 1.45, 0.2], 54, 0.04, 0, rawT);
    } else {
      // Extreme macro close-up of Briggs squinting & wincing as gritty dust & sweat fly past!
      const cu = clamp((t - 41.70) / 1.80, 0, 1);
      bPos = [-1.4, 0, 0.2]; bYaw = -Math.PI * 0.28;
      bPoseA = 'blindedRecoil'; bExpr = 'dust_squint';
      gPos = [-4.2, 0, 0.3];
      placeBurstSwarm(sparkSwarm, [-1.8, 2.25, 0.9], (rawT - 41.7) * 0.6, 1.8, 28, 1.8, 0.8, 4, 0.45);
      setCamera([lerp(-2.4, -2.15, cu), 2.26, lerp(1.95, 1.72, cu)], [-1.42, 2.24, 0.22], 36, -0.05, 0.02, rawT);
    }

  } else if (rawT < 47.50) {
    // Shot 13: Blind parries -> Gary's Iconic Slow-Mo Sneaker Vertical Vault Straight Over Briggs' Head!
    if (t < 45.35) {
      const pu = clamp((t - 43.50) / 1.85, 0, 1);
      gPos = [lerp(-3.8, -1.6, pu), 0, 0]; bPos = [0.2, 0, 0];
      gPoseA = 'cqcStrikeA'; gPoseB = 'cqcStrikeB'; gU = 0.5 + 0.5 * Math.sin(t * 16); gExpr = 'focus_glare';
      bPoseA = 'blindedRecoil'; bPoseB = 'guardStance'; bU = pu; bExpr = 'dust_squint';
      setCamera([-1.2, 1.7, 6.4], [-1.0, 1.65, 0], 54, 0, 0, rawT);
    } else {
      const vu = clamp((t - 45.35) / 2.15, 0, 1);
      const arc = evalBounceArc(t, 45.35, 2.15, [-1.4, 0, 0], [1.9, 0, 0], 3.15, 0);
      gPos = [arc.x, arc.y, arc.z]; gYaw = Math.PI / 2;
      gPoseA = 'verticalHeadVault'; gOpts = { airborne: true }; garyAirborne = true; gExpr = 'focus_glare';
      bPos = [0.2, 0, 0]; bYaw = -Math.PI / 2 + vu * 1.4;
      bPoseA = 'guardStance'; bExpr = 'shock_wide';
      // Slow-mo side close-up framing Gary's sneakers sailing inches above Briggs' startled head!
      setCamera([0.25, 2.38, lerp(3.6, 3.1, Math.sin(vu * Math.PI))], [0.2, 2.42, 0], 46, -0.06, 0, rawT);
    }

  } else if (rawT < 53.80) {
    // Shot 14: SIGNATURE SAKUGA #4 — Folding Metal Table Hurl & Split Shatter + Step-Ladder Dropkick Hurl!
    if (t < 49.38) {
      const tu = clamp((t - 47.50) / 1.88, 0, 1);
      gPos = [-2.6, 0, 0]; gYaw = Math.PI / 2;
      gPoseA = 'guardStance'; gPoseB = 'splitDuck'; gU = smoothstep(0.68, 0.98, tu); gExpr = 'grit_teeth';
      bPos = [2.4, 0, -0.2]; bYaw = -Math.PI / 2;
      bPoseA = 'overheadHurl'; bPoseB = 'pitcherRelease'; bU = smoothstep(0.45, 0.85, tu); bExpr = 'battle_scream';
      if (propTable) {
        const fly = smoothstep(0.50, 0.98, tu);
        propTable.position.set(lerp(2.4, -1.8, fly), lerp(1.9, 1.55, fly) + Math.sin(fly * Math.PI) * 0.7, -0.1);
        propTable.rotation.set(fly * 1.8, 0, fly * 2.2);
      }
      setCamera([0.0, 1.85, 8.6], [0.0, 1.55, -0.6], 54, 0, 0, rawT);
    } else if (t < 50.80) {
      // Metal folding table explodes into tumbling left/right split halves over split-ducking Gary!
      const eu = clamp((t - 49.38) / 1.42, 0, 1);
      gPos = [-2.4, 0, 0]; gPoseA = 'splitDuck'; gPoseB = 'guardStance'; gU = smoothstep(0.45, 1.0, eu); gExpr = 'grit_teeth';
      bPos = [lerp(2.4, 1.5, eu), Math.sin(eu * Math.PI) * 1.4, -0.2]; briggsAirborne = eu < 0.85;
      bPoseA = 'verticalHeadVault'; bPoseB = 'guardStance'; bU = eu; bExpr = 'smirk_cocky';
      if (propTable) propTable.visible = false;
      if (splitTableL && splitTableR) {
        splitTableL.visible = splitTableR.visible = true;
        splitTableL.position.set(-2.2 - eu * 2.6, 1.5 + Math.sin(eu * Math.PI) * 1.4, -0.3);
        splitTableL.rotation.set(eu * 4, eu * 2, eu * 5);
        splitTableR.position.set(-1.6 + eu * 1.8, 1.6 + Math.sin(eu * Math.PI) * 1.7, 0.3);
        splitTableR.rotation.set(-eu * 3.5, eu * 3, -eu * 4.2);
      }
      placeBurstSwarm(brickSwarm, [-1.9, 1.5, 0], rawT - 49.38, 1.35, 22, 4.8, 3.2, 9, 0.85);
      setCamera([0.0, 1.85, 8.8], [0.0, 1.55, -0.6], 54, 0.04, hs.active ? 0.14 : 0, rawT);
    } else {
      // Center ladder square-up -> high-kick trade -> Briggs dropkick -> Gary HURLS BRIGGS SKY-HIGH!
      const lu = clamp((t - 50.80) / 3.00, 0, 1);
      if (propTable) propTable.visible = false;
      if (t < 52.80) {
        gPos = [-1.05, 0, 0]; bPos = [1.05, 0, 0];
        const ku = 0.5 + 0.5 * Math.sin((t - 50.8) * 7.5);
        gPoseA = 'highRoundhouse'; gPoseB = 'cqcStrikeA'; gU = ku; gExpr = 'battle_scream';
        bPoseA = 'cqcStrikeB'; bPoseB = 'highRoundhouse'; bU = ku; bExpr = 'grit_teeth';
        setCamera([0.0, 1.75, 7.6], [0.0, 1.55, -0.8], 54, 0, 0, rawT);
      } else {
        const hu = clamp((t - 52.80) / 1.00, 0, 1);
        gPos = [-1.6, 0, 0]; gPoseA = 'guardStance'; gPoseB = 'overheadHurl'; gU = smoothstep(0.25, 0.72, hu); gExpr = 'battle_scream';
        bPos = [lerp(1.6, 0.4, hu), lerp(0.8, 4.55, easeOutCubic(hu)), -1.2];
        bPoseA = 'divingPunch'; bPoseB = 'launchedAir'; bU = smoothstep(0.35, 0.85, hu);
        bOpts = { airborne: true, extraPitch: hu * 2.4 }; briggsAirborne = true; bExpr = 'shock_wide';
        setCamera([0.0, lerp(1.6, 2.4, hu), 8.2], [0.0, lerp(1.6, 3.6, hu), -1.0], 54, -0.04, 0, rawT);
      }
    }

  } else if (rawT < 55.00) {
    // Shot 15: ICONIC Ceiling-Girder One-Hand Handstand & Dive Back Past Step-Ladder!
    const u = clamp((t - 53.80) / 1.20, 0, 1);
    if (propTable) propTable.visible = false;
    gPos = [-2.2, 0, 0.6]; gYaw = Math.PI * 0.4; gPoseA = 'guardStance'; gExpr = 'shock_wide';
    if (u < 0.55) {
      bPos = [0.65, 3.85, -1.9]; bYaw = 0;
      bPoseA = 'ceilingOneHandstand'; bOpts = { airborne: true }; briggsAirborne = true;
      bExpr = 'smirk_cocky';
    } else {
      const du = (u - 0.55) / 0.45;
      bPos = [lerp(0.65, 0.2, du), lerp(3.85, 0.35, du * du), lerp(-1.9, 0.2, du)];
      bPoseA = 'ceilingOneHandstand'; bPoseB = 'divingPunch'; bU = du;
      bOpts = { airborne: true }; briggsAirborne = true; bExpr = 'battle_scream';
    }
    setCamera([0.0, 1.45, 7.6], [0.3, lerp(3.35, 1.75, smoothstep(0.5, 1.0, u)), -1.4], 54, 0.05, 0, rawT);

  } else if (rawT < 61.40) {
    // Shot 16: SIGNATURE SAKUGA #5 — 360-Orbit Wing Chun CQC Wrist-Parry, Elbow & Knee Flurry!
    const u = clamp((t - 55.00) / 6.40, 0, 1);
    if (propTable) propTable.visible = false;
    const flurry = 0.5 + 0.5 * Math.sin(t * 22.0);
    if (t < 59.80) {
      gPos = [-0.72, 0, 0]; bPos = [0.72, 0, 0];
      gPoseA = 'cqcStrikeA'; gPoseB = 'cqcStrikeB'; gU = flurry; gExpr = 'grit_teeth';
      bPoseA = 'cqcStrikeB'; bPoseB = 'cqcStrikeA'; bU = flurry; bExpr = 'focus_glare';
      // Rapid alternating multi-hand 3D smear arcs!
      smearArcA.visible = true;
      smearArcA.position.set(0.0, 1.65 + Math.sin(t * 18) * 0.25, 0.15);
      smearArcA.rotation.set(t * 14, t * 9, 0.3);
      smearMatA.uniforms.uTime.value = rawT * 2.5; smearMatA.uniforms.uOpacity.value = 0.86;
      smearArcB.visible = true;
      smearArcB.position.set(0.0, 1.55 - Math.sin(t * 18) * 0.25, -0.15);
      smearArcB.rotation.set(-t * 12, -t * 11, -0.3);
      smearMatB.uniforms.uTime.value = rawT * 2.5; smearMatB.uniforms.uOpacity.value = 0.72;
      placeBurstSwarm(sparkSwarm, [0, 1.65, 0], (rawT - 55.0) % 0.65, 0.65, 16, 2.2, 1.4, 12, 0.75);
      // Continuous sweeping 360-degree kinetic CQC camera orbit!
      const ang = u * Math.PI * 2.15;
      setCamera([Math.sin(ang) * 4.4, 1.82 + Math.sin(ang * 2) * 0.22, Math.cos(ang) * 4.4], [0.0, 1.68, 0], 50, Math.sin(ang) * 0.06, 0.02, rawT);
    } else {
      // 59.80s: Briggs shoves Gary spinning backward across floor
      const su = clamp((t - 59.80) / 1.60, 0, 1);
      bPos = [0.72, 0, 0]; bPoseA = 'dragonPunchImpact'; bExpr = 'smirk_cocky';
      gPos = [lerp(-0.75, -3.4, easeOutCubic(su)), 0, 0]; gYaw = Math.PI / 2 + su * Math.PI * 2.0;
      gPoseA = 'skidSlide'; gExpr = 'impact_flinch';
      setCamera([-1.2, 1.75, 5.8], [lerp(0.0, -2.5, su), 1.6, 0], 54, -0.05, 0, rawT);
    }

  } else if (rawT < 65.80) {
    // Shot 17: Briggs Blazing NEON EMERALD EYES (1:02!) -> Sky Fist-vs-Claw -> Crimson Chest Palm Shockwave!
    if (propTable) propTable.visible = false;
    if (t < 62.90) {
      gPos = [-3.2, 0, 0]; gPoseA = 'guardStance';
      bPos = [0.9, 0, 0]; bYaw = -Math.PI * 0.35;
      bPoseA = 'violetForearmRaise'; bExpr = 'briggs_emerald_eyes';
      bFaceOpts = { ...bFaceOpts, emeraldGlow: smoothstep(61.7, 62.2, t) };
      fxLightB.position.set(bPos[0] - 0.3, 2.35, 1.2); fxLightB.color.setHex(0x38ffb4); fxLightB.intensity = 9.0 * smoothstep(61.7, 62.2, t);
      setCamera([-0.15, 2.32, 2.15], [bPos[0], 2.30, 0], 40, -0.05, 0, rawT);
    } else if (t < 64.65) {
      const cu = clamp((t - 62.90) / 1.75, 0, 1);
      gPos = [lerp(-2.2, -0.78, cu), 0, 0]; bPos = [0.78, 0, 0];
      gPoseA = 'dragonPunchImpact'; gExpr = 'battle_scream';
      bPoseA = 'cqcStrikeB'; bPoseB = 'dragonPunchImpact'; bU = cu; bExpr = 'briggs_emerald_eyes';
      bFaceOpts = { ...bFaceOpts, emeraldGlow: 0.7 };
      setCamera([0.0, 1.92, 4.4], [0.0, 1.85, 0], 50, 0.05, 0, rawT);
    } else {
      // 64.75s: POINT-BLANK CRIMSON-ORANGE CHEST PALM CANNON + TRIPLE CONCENTRIC SHOCKWAVE RINGS!
      const pu = clamp((t - 64.65) / 1.15, 0, 1);
      bPos = [0.65, 0, 0]; bPoseA = 'dragonPunchImpact'; bExpr = 'smirk_cocky';
      gPos = [lerp(-0.78, -4.4, easeOutCubic(pu)) + vib, lerp(0.1, 1.7, pu), 0];
      gPoseA = 'launchedAir'; gOpts = { airborne: true }; garyAirborne = true; gExpr = 'shock_wide';
      shockRingMesh.visible = true;
      shockRingMesh.position.set(lerp(-0.4, -1.8, pu), 1.68, 0.35);
      shockRingMesh.lookAt(camera.position);
      shockRingMesh.scale.setScalar(0.55 + pu * 2.2);
      shockRingMat.uniforms.uColor.value.setHex(0xff3a1e);
      shockRingMat.uniforms.uOpacity.value = 1.0 - pu * 0.75;
      shockRingMat.uniforms.uRings.value = 3.0; // TRIPLE CONCENTRIC RINGS!
      fxLightCrimson.position.set(-0.4, 1.7, 1.5); fxLightCrimson.intensity = 14.0 * (1 - pu);
      setCamera([lerp(-0.2, -2.0, pu), 1.75, 5.4], [lerp(-0.3, -2.6, pu), 1.68, 0], 52, -0.07, hs.active ? 0.16 : 0.04, rawT);
    }

  } else if (rawT < 68.50) {
    // Shot 18: Gary rockets across warehouse blasting HUMAN-SILHOUETTE WALL CRATER on rightCrashWall (X = +12.5)!
    const u = clamp((t - 65.80) / 2.70, 0, 1);
    if (propTable) propTable.visible = false;
    bPos = [-2.0, 0, 0]; bYaw = Math.PI / 2; bPoseA = 'guardStance';
    if (t < 66.95) {
      const fu = clamp((t - 65.80) / 1.15, 0, 1);
      gPos = [lerp(2.0, 12.1, fu), lerp(1.4, 1.85, Math.sin(fu * Math.PI)), 0]; gYaw = -Math.PI / 2;
      gPoseA = 'launchedAir'; gOpts = { airborne: true }; garyAirborne = true; gExpr = 'impact_flinch';
    } else {
      const du = clamp((t - 66.95) / 1.55, 0, 1);
      gPos = [lerp(12.0, 8.6, easeOutCubic(du)) + vib, lerp(1.65, 0.0, smoothstep(0.0, 0.42, du)), 0]; gYaw = -Math.PI / 2;
      gPoseA = 'launchedAir'; gPoseB = 'guardStance'; gU = smoothstep(0.35, 0.92, du);
      garyAirborne = du < 0.42; gExpr = 'grit_teeth';
      placeBurstSwarm(brickSwarm, [12.3, 1.85, 0], rawT - 66.95, 1.55, 38, 5.8, 3.8, 8.5, 1.1);
    }
    setCamera([lerp(4.2, 6.2, u), 2.1, 9.2], [lerp(7.5, 10.8, smoothstep(0.15, 0.55, u)), 1.75, 0], 54, 0, rawT >= 66.94 && rawT <= 67.30 ? 0.16 : 0, rawT);

  // =========================================================================
  // ACT 4 (1:08.5 – 1:23.2): CRIMSON LASER WIRE -> DARK BLACKOUT ONI PUPPET
  //                          EMERALD CRESCENT BLADES -> CUBE GAUNTLET -> SUNSET RETURN
  // =========================================================================
  } else if (rawT < 72.30) {
    // Shot 19: Crimson Laser Wire slices diagonally across Gary's shocked eyes -> Briggs' two-finger control!
    if (propTable) propTable.visible = false;
    gPos = [7.2, 0, 0]; gYaw = -Math.PI * 0.25;
    gPoseA = 'guardStance'; gExpr = 'shock_wide';
    gFaceOpts = { ...gFaceOpts, crimsonTint: 1.0 };
    bPos = [-3.2, 0, 0]; bYaw = Math.PI * 0.35;
    bPoseA = 'twoFingerSlice'; bExpr = 'smirk_cocky';

    crimsonWhipMat.uniforms.uTime.value = rawT; crimsonWhipMat.uniforms.uOpacity.value = 1.0;
    fxLightCrimson.position.set(6.4, 2.2, 1.4); fxLightCrimson.intensity = 15.0;

    if (t < 70.75) {
      // Extreme tight close-up: glowing Crimson Laser Wire slicing RIGHT ACROSS Gary's wide eyes!
      placeBeamBetween(crimsonWhipMesh, [5.6, 2.10, 0.85], [8.6, 2.48, 0.85], 0.11);
      setCamera([6.35, 2.34, 2.05], [7.18, 2.30, 0.0], 38, -0.06, 0.015, rawT);
    } else {
      // Cut to Briggs across warehouse controlling the taut Crimson Laser Wire with two fingers!
      placeBeamBetween(crimsonWhipMesh, [-2.3, 1.98, 0.25], [4.6, 0.85, 0.0], 0.10);
      fxLightCrimson.position.set(-2.3, 2.0, 1.2);
      setCamera([-1.2, 1.95, 3.6], [-2.8, 1.92, 0.1], 46, 0.04, 0, rawT);
    }

  } else if (rawT < 76.50) {
    // Shot 20: DARK TEAL-BLACK BLACKOUT — Horned Shadow-Cat Oni Puppet Unleashes 8 Giant Neon Emerald Slashes!
    const u = clamp((t - 72.30) / 4.20, 0, 1);
    if (propTable) propTable.visible = false;
    gPos = [5.8, 0, 0]; gYaw = -Math.PI / 2; gPoseA = 'guardStance'; gExpr = 'shock_wide';
    bPos = [-5.4, 0, -1.2]; bYaw = Math.PI / 2; bPoseA = 'twoFingerSlice';

    // Horned Oni Puppet skids into frame tethered by crimson wire & wildly slashes emerald blades!
    if (propOni) {
      propOni.visible = true;
      const ox = lerp(-2.2, 0.6, smoothstep(0.0, 0.25, u)) + Math.sin(t * 14) * 0.18;
      const oy = Math.abs(Math.sin(t * 11)) * 0.32;
      propOni.position.set(ox, oy, 0.0);
      propOni.rotation.set(0.15 * Math.sin(t * 16), Math.PI / 2 + Math.sin(t * 12) * 0.45, Math.cos(t * 14) * 0.18);
      if (oniShadow) { oniShadow.visible = true; oniShadow.position.set(ox, 0.008, 0); }
      crimsonWhipMat.uniforms.uTime.value = rawT; crimsonWhipMat.uniforms.uOpacity.value = 0.92;
      placeBeamBetween(crimsonWhipMesh, [bPos[0] + 0.7, 1.95, bPos[2]], [ox - 0.35, oy + 0.75, 0], 0.08);
    }

    // 6 Giant Neon Emerald Crescent Energy Blades rocketing across the dark teal warehouse!
    for (let i = 0; i < emeraldBlades.length; i++) {
      const eb = emeraldBlades[i];
      const bu = ((rawT - 72.6 + i * 0.28) % 1.15) / 1.15;
      eb.mesh.visible = rawT >= 72.75;
      eb.mesh.position.set(lerp(0.8, 6.2, bu), 1.15 + Math.sin(i * 2.1) * 0.95, (i - 2.5) * 0.42);
      eb.mesh.rotation.set(0.4 + i * 0.55, 0.1, -0.3 + i * 0.42);
      eb.mesh.scale.setScalar(0.85 + bu * 0.75);
      eb.mat.uniforms.uTime.value = rawT;
      eb.mat.uniforms.uOpacity.value = Math.sin(bu * Math.PI) * 1.0;
    }
    fxLightB.position.set(lerp(1.0, 4.5, u), 2.0, 1.8); fxLightB.color.setHex(0x32ffb4); fxLightB.intensity = 16.0;

    // Cross emerald detonation at 75.55s shattering glowing emerald-edged concrete cubes!
    if (rawT >= 75.0) {
      placeBurstSwarm(emeraldCubeSwarm, [3.8, 1.8, 0], rawT - 75.0, 2.2, 32, 6.2, 3.6, 5.5, 1.05);
    }
    if (rawT < 75.15) {
      setCamera([lerp(2.4, 2.9, u), 1.52, lerp(4.6, 5.2, u)], [0.4, 1.25, 0], 54, -0.07, 0.03, rawT);
    } else {
      setCamera([1.8, 1.8, 6.8], [3.6, 1.75, 0], 56, 0.08, hs.active ? 0.16 : 0.05, rawT);
    }

  } else if (rawT < 81.40) {
    // Shot 21: EMERALD CUBE GAUNTLET — Gary sprints, executes HORIZONTAL SUPERMAN DIVE-ROLL (1:19!) & mid-air vault!
    const u = clamp((t - 76.50) / 4.90, 0, 1);
    if (propTable) propTable.visible = false;
    bPos = [-6.5, 0, -1.2]; bYaw = Math.PI / 2; bPoseA = 'twoFingerSlice';

    const gx = lerp(6.2, -0.8, u);
    if (t < 78.55) {
      // Sprinting straight through floating emerald-edged concrete cube storm!
      gPos = [gx, 0, 0]; gYaw = -Math.PI / 2;
      gPoseA = 'guardStance'; gOpts = { sprintSpeed: 15.0, sprintAmp: 1.0 }; gExpr = 'grit_teeth';
    } else if (t < 79.65) {
      // ICONIC HORIZONTAL SUPERMAN DIVE-ROLL inches under a blazing emerald laser!
      const du = clamp((t - 78.55) / 1.10, 0, 1);
      gPos = [gx, 0.65 + Math.sin(du * Math.PI) * 0.45, 0]; gYaw = -Math.PI / 2;
      gPoseA = 'supermanDiveRoll'; gOpts = { airborne: true }; garyAirborne = true; gExpr = 'battle_scream';
    } else {
      // Deflect & acrobatic mid-air vault over ground-skimming emerald crescent!
      const vu = clamp((t - 79.65) / 1.75, 0, 1);
      gPos = [gx, Math.sin(vu * Math.PI) * 2.15, 0]; gYaw = -Math.PI / 2;
      gPoseA = 'verticalHeadVault'; gPoseB = 'highRoundhouse'; gU = vu;
      gOpts = { airborne: true, extraPitch: -vu * 1.4 }; garyAirborne = true; gExpr = 'battle_scream';
    }

    // Floating emerald-edged sliced concrete cubes + whistling emerald slashes!
    placeBurstSwarm(emeraldCubeSwarm, [gx + 0.5, 1.9, 0], (rawT - 76.5) * 0.42, 3.0, 32, 5.5, 2.8, 3.2, 0.92);
    for (let i = 0; i < 4; i++) {
      const eb = emeraldBlades[i];
      const bu = ((rawT - 76.5 + i * 0.35) % 0.95) / 0.95;
      eb.mesh.visible = true;
      eb.mesh.position.set(lerp(gx - 3.5, gx + 4.0, bu), 1.65 + (i % 2 === 0 ? 0.55 : -0.75), (i - 1.5) * 0.55);
      eb.mesh.rotation.set(0.2 + i * 0.4, 0, 0.15);
      eb.mat.uniforms.uTime.value = rawT; eb.mat.uniforms.uOpacity.value = 0.95;
    }
    fxLightB.position.set(gx, 2.1, 2.2); fxLightB.color.setHex(0x32ffb4); fxLightB.intensity = 15.0;
    setCamera([gx - 1.8, 1.68, 6.2], [gx, 1.55, 0], 54, -0.06, 0.03, rawT);

  } else if (rawT < 83.20) {
    // Shot 22: SUNSET RESTORATION — Gary kicks crimson tether, Oni Puppet tumbles head-over-heels back across golden dust!
    const u = clamp((t - 81.40) / 1.80, 0, 1);
    if (propTable) propTable.visible = false;
    gPos = [-1.4, 0, 0]; gYaw = -Math.PI / 2;
    gPoseA = 'highRoundhouse'; gPoseB = 'guardStance'; gU = smoothstep(0.25, 0.85, u); gExpr = 'focus_glare';
    bPos = [-7.4, 0, 0]; bYaw = Math.PI / 2; bPoseA = 'guardStance';

    if (propOni) {
      propOni.visible = true;
      const arc = evalBounceArc(t, 81.50, 1.65, [-2.2, 0.8, 0], [-6.8, 0.2, 0], 2.1, 1, 0.45);
      propOni.position.set(arc.x, arc.y, arc.z);
      propOni.rotation.set(u * 12.0, Math.PI / 2, u * 9.5);
      crimsonWhipMat.uniforms.uTime.value = rawT; crimsonWhipMat.uniforms.uOpacity.value = 0.95;
      placeBeamBetween(crimsonWhipMesh, [bPos[0] + 0.6, 1.9, 0], [arc.x, arc.y + 0.6, 0], 0.09);
    }
    placeBurstSwarm(brickSwarm, [-4.5, 0.5, 0], rawT - 81.5, 1.7, 22, 4.5, 2.2, 8.0, 0.85);
    setCamera([lerp(-2.5, -4.8, u), 1.95, 6.8], [lerp(-2.8, -5.6, u), 1.45, 0], 54, 0.04, 0, rawT);

  // =========================================================================
  // ACT 5 (1:23.2 – 1:41.7): GOLDEN DUST TORNADO -> RADIAL CHARGE ->
  //                          MUTUAL CROSS-PUNCH -> 0.55s SILENCE ->
  //                          DRAGON PUNCH & MEDALLION SHATTER -> 5-BARREL OIL-DRUM KO!
  // =========================================================================
  } else if (rawT < 86.20) {
    // Shot 23: Colossal Golden Dust Tornado + Gary turning over shoulder roaring against fiery orange radial speed lines!
    if (propTable) propTable.visible = false;
    if (t < 84.55) {
      const tu = clamp((t - 83.20) / 1.35, 0, 1);
      gPos = [1.8, 0, 1.2]; gYaw = -Math.PI * 0.58; gPoseA = 'guardStance'; gExpr = 'grit_teeth';
      bPos = [-2.6, 1.45 + Math.sin(tu * Math.PI) * 1.15, -1.2]; bYaw = Math.PI * 0.45 + tu * 2.5;
      bPoseA = 'divingPunch'; bOpts = { airborne: true }; briggsAirborne = true; bExpr = 'battle_scream';
      tornadoMesh.visible = true; tornadoMesh.position.set(-2.6, 3.2, -1.4);
      tornadoMat.uniforms.uTime.value = rawT; tornadoMat.uniforms.uOpacity.value = 0.92;
      setCamera([3.6, 2.15, 5.2], [-1.2, 2.15, -0.4], 54, -0.04, 0.03, rawT);
    } else {
      // Iconic Gary turning head over shoulder roaring against blazing orange radial speed lines (1:25–1:26)!
      const ru = clamp((t - 84.55) / 1.65, 0, 1);
      gPos = [1.8, 0, 0]; gYaw = Math.PI * 0.18;
      gPoseA = 'guardStance'; gPoseB = 'dragonPunchCoil'; gU = ru;
      gExpr = ru < 0.42 ? 'grit_teeth' : 'battle_scream';
      speedDomeMesh.visible = true; speedDomeMesh.position.set(1.8, 2.2, -3.5);
      speedDomeMat.uniforms.uTime.value = rawT; speedDomeMat.uniforms.uOpacity.value = 0.94;
      setCamera([1.35, 2.28, lerp(2.35, 1.98, ru)], [1.82, 2.25, 0], 40, -0.06, 0.025, rawT);
    }

  } else if (rawT < 88.80) {
    // Shot 24: Briggs rockets out (Gold Medallion lifting in front!) -> MASSIVE FORESHORTENED FIST PUNCH TOWARD CAMERA!
    const u = clamp((t - 86.20) / 2.60, 0, 1);
    if (propTable) propTable.visible = false;
    gPos = [4.0, 0, 0];
    bPos = [-1.6, 0.35 * (1 - u), 0]; bYaw = -0.18;
    bPoseA = 'dragonPunchCoil'; bPoseB = 'dragonPunchImpact'; bU = smoothstep(0.32, 0.72, u);
    bOpts = { airborne: u < 0.35 }; briggsAirborne = u < 0.35;
    bExpr = 'battle_scream';

    speedDomeMesh.visible = true; speedDomeMesh.position.set(-1.6, 2.1, -3.8);
    speedDomeMat.uniforms.uTime.value = rawT; speedDomeMat.uniforms.uOpacity.value = 0.96;

    // Gold Medallion visibly floating/swinging forward during Briggs' charge (1:26.5!)
    if (propMedallion) {
      propMedallion.visible = true; propMedallion.scale.setScalar(0.95);
      propMedallion.position.set(-1.45, 1.92 + Math.sin(u * Math.PI) * 0.25, 0.65);
      propMedallion.rotation.set(0.35, 0.2, -0.4);
    }
    if (u < 0.40) {
      setCamera([-1.5, 2.26, 2.25], [-1.6, 2.22, 0], 42, 0.06, 0.02, rawT);
    } else {
      // Extreme wide-angle 70-deg forced-perspective fist punch straight into camera!
      const pu = (u - 0.40) / 0.60;
      setCamera([-1.42, 1.92, lerp(2.65, 1.55, pu)], [-1.62, 1.96, 0], 68, -0.08, 0.04, rawT);
    }

  } else if (rawT < 90.80) {
    // Shot 25: SIGNATURE SAKUGA #6 — Mutual Simultaneous Cross-Punch -> Jacket Back-Bulge Shockwave -> Skid!
    if (propTable) propTable.visible = false;
    if (t < 89.65) {
      gPos = [-0.88 + vib, 0, 0]; gYaw = Math.PI / 2; gPoseA = 'dragonPunchImpact'; gExpr = 'battle_scream';
      bPos = [0.88 - vib, 0, 0];  bYaw = -Math.PI / 2; bPoseA = 'dragonPunchImpact'; bExpr = 'battle_scream';
      shockWhiteMesh.visible = true; shockWhiteMesh.position.set(0, 1.65, 0.2);
      shockWhiteMesh.lookAt(camera.position);
      const su = clamp((rawT - 88.80) / 0.85, 0, 1);
      shockWhiteMesh.scale.setScalar(0.55 + su * 2.1);
      shockWhiteMat.uniforms.uOpacity.value = 1.0 - su * 0.6;
      placeBurstSwarm(sparkSwarm, [0, 1.68, 0.2], rawT - 88.80, 0.85, 36, 4.4, 2.8, 12, 1.15);
      // Iconic symmetrical wide shot silhouetted against blazing sunset windows!
      setCamera([0.0, 1.65, 5.6], [0.0, 1.62, 0], 54, 0, hs.active ? 0.16 : 0.03, rawT);
    } else if (t < 90.30) {
      // Behind-Gary Jacket Back-Bulge White Shockwave (1:30.0!)
      const bu = clamp((t - 89.65) / 0.65, 0, 1);
      gPos = [-0.88, 0, 0]; gYaw = Math.PI / 2; gPoseA = 'impact_flinch' ? 'dragonPunchImpact' : 'guardStance'; gExpr = 'impact_flinch';
      bPos = [0.88, 0, 0]; bYaw = -Math.PI / 2; bPoseA = 'dragonPunchImpact';
      jacketBulgeMesh.visible = true;
      jacketBulgeMesh.position.set(-1.35, 1.72, 0.0);
      jacketBulgeMesh.scale.setScalar(0.55 + Math.sin(bu * Math.PI) * 1.15);
      shockWhiteMesh.visible = true; shockWhiteMesh.position.set(-1.45, 1.72, 0);
      shockWhiteMesh.rotation.y = Math.PI / 2; shockWhiteMesh.scale.setScalar(0.4 + bu * 1.8);
      shockWhiteMat.uniforms.uOpacity.value = 1.0 - bu;
      setCamera([-3.8, 1.82, 1.9], [-0.9, 1.70, 0], 48, 0.05, 0.08, rawT);
    } else {
      // Twin dusty skid back with trailing crimson wire!
      const ku = clamp((t - 90.30) / 0.50, 0, 1);
      gPos = [lerp(-0.9, -2.0, ku), 0, 0]; gPoseA = 'skidSlide'; gExpr = 'grit_teeth';
      bPos = [lerp(0.9, 2.0, ku), 0, 0]; bPoseA = 'skidSlide'; bExpr = 'grit_teeth';
      crimsonWhipMat.uniforms.uTime.value = rawT; crimsonWhipMat.uniforms.uOpacity.value = 0.85;
      placeBeamBetween(crimsonWhipMesh, [-6.5, 2.8, -1.5], [bPos[0], 1.5, 0], 0.08);
      setCamera([0, 1.65, 6.8], [0, 1.5, 0], 54, 0, 0, rawT);
    }

  } else if (rawT < 93.60) {
    // Shot 26: 0.55s DEAD SILENCE (91.60–92.15) -> Gary Coils & Drives POINT-BLANK DRAGON GUT-PUNCH / UPPERCUT!
    if (propTable) propTable.visible = false;
    if (t < 92.20) {
      const cu = clamp((t - 90.80) / 1.40, 0, 1);
      gPos = [-1.4, 0, 0]; gYaw = Math.PI * 0.45;
      gPoseA = 'guardStance'; gPoseB = 'dragonPunchCoil'; gU = easeInOutCubic(cu);
      gExpr = 'grit_teeth';
      bPos = [1.4, 0, 0]; bYaw = -Math.PI / 2; bPoseA = 'guardStance'; bExpr = 'focus_glare';
      // Diagonal crimson laser streak lingering in foreground at 91.0s!
      if (t < 91.55) {
        crimsonWhipMat.uniforms.uTime.value = rawT; crimsonWhipMat.uniforms.uOpacity.value = 0.9;
        placeBeamBetween(crimsonWhipMesh, [-3.0, 2.8, 1.3], [0.5, 0.7, 1.3], 0.07);
      }
      setCamera([-1.55, 1.98, lerp(3.4, 2.7, cu)], [-1.2, 1.92, 0], 46, -0.05, 0, rawT);
    } else if (t < 92.95) {
      // Explosive foreshortened fist driving forward!
      const fu = clamp((t - 92.20) / 0.75, 0, 1);
      gPos = [lerp(-1.4, -0.55, easeOutCubic(fu)), 0, 0]; gYaw = Math.PI / 2;
      gPoseA = 'dragonPunchCoil'; gPoseB = 'dragonPunchImpact'; gU = easeOutCubic(fu);
      gExpr = 'battle_scream';
      bPos = [0.92, 0, 0]; bYaw = -Math.PI / 2; bPoseA = 'guardStance'; bExpr = 'shock_wide';
      setCamera([lerp(-0.9, 0.1, fu), 1.88, 3.6], [lerp(-0.4, 0.6, fu), 1.85, 0], 56, 0.08, 0.03, rawT);
    } else {
      // 92.95s: POINT-BLANK DRAGON GUT-PUNCH IMPACT!
      const iu = clamp((t - 92.95) / 0.65, 0, 1);
      gPos = [-0.55 + vib, 0, 0]; gYaw = Math.PI / 2; gPoseA = 'dragonPunchImpact'; gExpr = 'battle_scream';
      bPos = [0.85 - vib, 0.15 + iu * 0.45, 0]; bYaw = -Math.PI / 2;
      bPoseA = 'launchedAir'; bOpts = { airborne: true }; briggsAirborne = true;
      bExpr = 'shock_wide';
      shockWhiteMesh.visible = true; shockWhiteMesh.position.set(0.35, 1.72, 0.35);
      shockWhiteMesh.lookAt(camera.position); shockWhiteMesh.scale.setScalar(0.5 + iu * 2.2);
      shockWhiteMat.uniforms.uOpacity.value = 1.0 - iu * 0.5;
      placeBurstSwarm(sparkSwarm, [0.35, 1.75, 0.25], rawT - 92.95, 0.65, 42, 4.6, 3.0, 14, 1.25);
      setCamera([0.25, 1.92, 3.85], [0.45, 1.88, 0], 50, -0.09, hs.active ? 0.18 : 0.06, rawT);
    }

  } else if (rawT < 96.80) {
    // Shot 27: ICONIC PILLAR-FRAMED 0.25x SLOW-MO LAUNCH — Concrete Slabs Heave & GOLD MEDALLION SHATTERS!
    const u = clamp((t - 93.60) / 3.20, 0, 1);
    if (propTable) propTable.visible = false;
    gPos = [-0.55, 0, 0]; gYaw = Math.PI / 2; gPoseA = 'dragonPunchImpact'; gExpr = 'battle_scream';
    bPos = [lerp(0.85, 1.75, u), lerp(0.55, 1.85, easeOutCubic(u)), 0]; bYaw = -Math.PI / 2;
    bPoseA = 'launchedAir'; bOpts = { airborne: true, extraPitch: -0.35 - u * 0.5 }; briggsAirborne = true;
    bExpr = 'shock_wide';

    // Dark foreground concrete column framing right edge (iconic 1:34–1:36.5 depth composition!)
    act5OccludePillar.visible = true;
    act5OccludePillar.position.set(lerp(2.6, 2.2, u), 2.8, 3.4);

    // Rising slow-mo concrete floor slabs heaving skyward around both fighters!
    placeBurstSwarm(brickSwarm, [0.4, 0.35, 0], (rawT - 93.6) * 0.28, 1.4, 24, 3.8, 3.2, 2.2, 1.65);

    // Briggs' Gold & Jade Medallion snaps off his chest at 95.35s and shatters into 4 spinning shards!
    if (rawT < 95.35) {
      if (propMedallion) {
        propMedallion.visible = true; propMedallion.scale.setScalar(1.1);
        propMedallion.position.set(bPos[0] - 0.15, bPos[1] + 1.42, 0.45);
        propMedallion.rotation.set(u * 2.5, u * 1.8, u * 3.0);
      }
    } else {
      const su = clamp((rawT - 95.35) / 1.45, 0, 1);
      const dirs = [[-1.6, 1.4, 0.9], [1.8, 1.6, 0.6], [-1.2, -0.7, 1.1], [1.5, -0.5, -0.6]];
      for (let i = 0; i < medallionShards.length; i++) {
        medallionShards[i].visible = true;
        medallionShards[i].position.set(
          bPos[0] + dirs[i][0] * su * 1.4,
          bPos[1] + 1.45 + dirs[i][1] * su * 1.2 - 0.8 * su * su,
          0.45 + dirs[i][2] * su,
        );
        medallionShards[i].rotation.set(su * 10 + i, su * 12, i * 1.5);
      }
      placeBurstSwarm(sparkSwarm, [bPos[0], bPos[1] + 1.45, 0.45], rawT - 95.35, 1.2, 32, 3.2, 2.4, 9, 0.9);
    }
    setCamera([lerp(0.3, 0.65, u), 1.72, 5.4], [0.45, 1.75, 0], 54, -0.04, 0, rawT);

  } else {
    // Shot 28: SUPERSONIC SHOCK-CONE LAUNCH -> FLOOR-SKIPPING BOUNCE -> 5-BARREL STEEL OIL-DRUM KO!
    if (propTable) propTable.visible = false;
    gPos = [-0.55, 0, 0]; gYaw = Math.PI / 2; gPoseA = 'dragonPunchImpact'; gExpr = 'focus_glare';

    if (t < 97.80) {
      // Overhead top-down tracking shot: supersonic white shock cone blasting Briggs away!
      const lu = clamp((t - 96.80) / 1.00, 0, 1);
      bPos = [lerp(1.75, 5.2, lu), lerp(1.5, 1.1, lu), 0]; bYaw = -Math.PI / 2;
      bPoseA = 'launchedAir'; bOpts = { airborne: true, extraPitch: -1.1 }; briggsAirborne = true;
      dustWaveMesh.visible = true;
      dustWaveMesh.position.set(bPos[0] - 0.6, 1.15, 0);
      dustWaveMesh.scale.set(1.25, 1.55, 1.25);
      dustWaveMat.uniforms.uTime.value = rawT * 1.8; dustWaveMat.uniforms.uOpacity.value = 0.92;
      setCamera([lerp(0.4, 2.2, lu), 7.8, 3.8], [lerp(0.8, 3.2, lu), 0.9, 0], 54, 0, 0.04, rawT);
    } else if (t < 99.45) {
      // Ground-level sunset silhouette: Briggs skipping/bouncing end-over-end across concrete floor!
      const su = clamp((t - 97.80) / 1.65, 0, 1);
      const arc = evalBounceArc(t, 97.80, 1.65, [5.0, 1.1, 0], [9.4, 0.5, 0], 2.15, 2, 0.52);
      bPos = [arc.x, arc.y, arc.z]; bYaw = -Math.PI / 2;
      bPoseA = 'launchedAir'; bOpts = { airborne: true, extraPitch: -su * Math.PI * 5.0 }; briggsAirborne = true;
      bExpr = 'impact_flinch';
      placeBurstSwarm(brickSwarm, [arc.x - 0.4, 0.25, 0], (rawT - 97.8) % 0.65, 0.65, 20, 3.6, 2.2, 9, 0.85);
      setCamera([arc.x, 1.12, 5.4], [arc.x, 1.18, 0], 54, 0.04, 0.04, rawT);
    } else {
      // 99.55s–101.70s: 5-BARREL STEEL OIL-DRUM KO PINBALL CRASH -> STILLNESS -> FADE TO BLACK!
      const ku = clamp((t - 99.45) / 2.25, 0, 1);
      const cu = clamp((t - 99.45) / 1.05, 0, 1);
      bPos = [lerp(9.4, 11.4, easeOutCubic(cu)) + vib, lerp(0.65, 0.0, smoothstep(0.15, 0.72, cu)), 0.1];
      bYaw = -Math.PI * 0.65;
      bPoseA = 'launchedAir'; bPoseB = 'koOilDrumSlump'; bU = smoothstep(0.25, 0.78, cu);
      briggsAirborne = cu < 0.65; bExpr = 'impact_flinch';

      // All 5 Cycles-baked Steel Oil Drums violently knocked flying, denting & tumbling over Briggs!
      const drumTargets = [
        { p0: [9.4, 0, -0.9],  p1: [8.6, 0.32, -1.8], rot: [1.55, 0.4, 1.4], pk: 1.5 },
        { p0: [10.1, 0, 0.3],  p1: [11.6, 0.32, 1.3], rot: [1.57, 1.1, -1.8], pk: 2.2 },
        { p0: [10.7, 0, -0.6], p1: [11.3, 0.62, -0.1],rot: [1.45, -0.8, 1.9], pk: 2.6 }, // tumbles right on top!
        { p0: [11.2, 0, 0.7],  p1: [12.1, 0.32, 1.8], rot: [-1.55, 0.6, 1.2], pk: 1.8 },
        { p0: [9.9, 0, -1.6],  p1: [10.8, 0.32, -2.1],rot: [1.57, -1.2, 0.9], pk: 1.1 },
      ];
      for (let i = 0; i < oilDrums.length; i++) {
        const dt = drumTargets[i];
        const da = evalBounceArc(t, 99.50, 1.25, dt.p0, dt.p1, dt.pk, 1, 0.35);
        oilDrums[i].position.set(da.x, da.y, da.z);
        oilDrums[i].rotation.set(dt.rot[0] * da.u, dt.rot[1] * da.u, dt.rot[2] * da.u);
      }
      placeBurstSwarm(brickSwarm, [10.8, 1.0, 0], rawT - 99.50, 1.6, 26, 4.4, 2.8, 7.5, 0.95);
      placeBurstSwarm(sparkSwarm, [10.3, 0.9, 0.2], rawT - 99.50, 0.55, 28, 3.8, 2.4, 12, 1.1);
      setCamera([lerp(9.2, 10.2, ku), lerp(1.65, 1.85, ku), lerp(5.8, 6.6, ku)], [10.8, 0.95, 0.0], 54, -0.04 * (1 - ku), rawT < 99.95 ? 0.16 : 0, rawT);
    }
  }

  // Apply transforms, 19-pivot martial-arts poses, zero-oval action faces & grounded contact shadows!
  garyRig.root.position.set(gPos[0], gPos[1], gPos[2]);
  garyRig.root.rotation.set(0, gYaw, 0);
  applyCombatPose(garyRig, gPoseA, gPoseB, gU, rawT, { ...gOpts, airborne: garyAirborne, phaseOffset: 0.4 });
  updateFace(garyFace, 'gary', gExpr, gExpr, 0, rawT, gFaceOpts);

  briggsRig.root.position.set(bPos[0], bPos[1], bPos[2]);
  briggsRig.root.rotation.set(0, bYaw, 0);
  applyCombatPose(briggsRig, bPoseA, bPoseB, bU, rawT, { ...bOpts, airborne: briggsAirborne, phaseOffset: 2.1 });
  updateFace(briggsFace, 'briggs', bExpr, bExpr, 0, rawT, bFaceOpts);

  if (garyShadow) {
    garyShadow.position.set(gPos[0], 0.008, gPos[2]);
    garyShadow.scale.setScalar(clamp(1.0 - gPos[1] * 0.18, 0.35, 1.15));
    garyShadow.material.opacity = clamp(0.85 - gPos[1] * 0.22, 0.15, 0.85);
  }
  if (briggsShadow) {
    briggsShadow.position.set(bPos[0], 0.008, bPos[2]);
    briggsShadow.scale.setScalar(clamp(1.0 - bPos[1] * 0.18, 0.35, 1.15));
    briggsShadow.material.opacity = clamp(0.85 - bPos[1] * 0.22, 0.15, 0.85);
  }

  // Track dynamic sunKey shadow frustum cleanly around the active combat center!
  const midX = clamp((gPos[0] + bPos[0]) * 0.5, -10, 10);
  sunKey.target.position.set(midX, 1.2, 0);
  sunKey.position.set(midX - 15, 15, -17);
  sunKey.target.updateMatrixWorld();
}

function renderComposite(t) {
  updateSceneAt(t);
  composer.render();
  outCtx.drawImage(glCanvas, 0, 0, W, H);
}

// ============================================================================
// 7. AUTOMATED SIGHTLINE, GROUNDING & ANTI-GHOST TELEMETRY GUARD
// ============================================================================
function auditSightlineAndRigs(t) {
  updateSceneAt(t);
  const issues = [];
  if (!Number.isFinite(camera.position.x) || !Number.isFinite(camera.position.y)) {
    issues.push('CAMERA_NAN');
  }
  // Grounded sole check (whenever fighter is not explicitly airborne)
  if (!garyAirborne) {
    const gr = auditRigGrounding(garyRig, 0.0, 'gary');
    if (!gr.ok) issues.push(...gr.issues);
  }
  if (!briggsAirborne) {
    const br = auditRigGrounding(briggsRig, 0.0, 'briggs');
    if (!br.ok) issues.push(...br.issues);
  }
  // Anti-ghost torso separation guard (allows 0.90m tight Wing-Chun/cross-punch CQC without torso clipping!)
  const dx = garyRig.root.position.x - briggsRig.root.position.x;
  const dz = garyRig.root.position.z - briggsRig.root.position.z;
  const dy = Math.abs(garyRig.root.position.y - briggsRig.root.position.y);
  const distXZ = Math.hypot(dx, dz);
  if (distXZ < 0.88 && dy < 1.2) {
    issues.push(`GHOST_OVERLAP(gary+briggs:${distXZ.toFixed(2)}m)`);
  }
  return { clear: issues.length === 0, reason: issues.join('; ') };
}

// ============================================================================
// 8. ASYNC ASSET INITIALIZATION (ALL 11 CYCLES PBR PROPS + v9 RIGS)
// ============================================================================
const loader = new GLTFLoader();
const loadGlb = (url) => new Promise((res, rej) => loader.load(url, (g) => res(g.scene), undefined, rej));

async function init() {
  try {
    const evRes = await fetch('/projects/gary-vs-briggs-warehouse/fight_events.json');
    fightData = await evRes.json();

    const [
      garyScn, briggsScn,
      pillarGlb, rubbleGlb, palletGlb, chairGlb, bucketGlb,
      tableGlb, ladderGlb, bottleGlb, oniGlb, medallionGlb, drumGlb,
    ] = await Promise.all([
      loadGlb('/assets/characters/gary_v9.glb'),
      loadGlb('/assets/characters/briggs_v9.glb'),
      loadGlb('/assets/props/env_warehouse_pillar_bay_v12.glb'),
      loadGlb('/assets/props/prop_cracked_wall_rubble_v12.glb'),
      loadGlb('/assets/props/prop_wooden_pallet_v12.glb'),
      loadGlb('/assets/props/prop_warehouse_chair_v12.glb'),
      loadGlb('/assets/props/prop_paint_bucket_v12.glb'),
      loadGlb('/assets/props/prop_metal_folding_table_v12.glb'),
      loadGlb('/assets/props/prop_aluminum_stepladder_v12.glb'),
      loadGlb('/assets/props/prop_soda_bottle_green_v12.glb'),
      loadGlb('/assets/props/prop_briggs_oni_puppet_v12.glb'),
      loadGlb('/assets/props/prop_briggs_medallion_shatter_v12.glb'),
      loadGlb('/assets/props/prop_oil_drum_dented_v12.glb'),
    ]);

    // 1. Tile 12 structural concrete warehouse pillars along Z = -5.6 and Z = +6.8 (clear fight lane!)
    propPillar = pillarGlb;
    const pillarXs = [-14, -8, -2, 4, 10, 14];
    for (const px of pillarXs) {
      for (const pz of [-5.6, 6.8]) {
        const p = pillarGlb.clone(true);
        p.position.set(px, 0, pz);
        enableShadows(p, true, true);
        warehouseGroup.add(p);
      }
    }
    // Falling cracked concrete column for Act 3 wall-run (0:30.5–0:31.5)
    fallingColumn = pillarGlb.clone(true);
    fallingColumn.scale.set(0.68, 0.56, 0.68);
    fallingColumn.visible = false;
    enableShadows(fallingColumn, true, true);
    scene.add(fallingColumn);

    // 2. Rubble mounds along walls
    propRubble = rubbleGlb;
    for (const [rx, rz, ry, sc] of [[-9.6, -0.4, 0.4, 1.15], [-6.2, -4.6, 1.2, 1.0], [11.8, -1.8, -0.6, 1.25], [6.4, -4.8, 2.1, 0.95]]) {
      const r = rubbleGlb.clone(true);
      r.position.set(rx, 0, rz); r.rotation.y = ry; r.scale.setScalar(sc);
      enableShadows(r, true, true);
      warehouseGroup.add(r);
      rubbleMounds.push(r);
    }

    // 3. Stacked wooden shipping pallets (Act 1-3 iconic background landmark!)
    propPallet = palletGlb;
    for (let k = 0; k < 3; k++) {
      const pl = palletGlb.clone(true);
      pl.position.set(2.8, k * 0.17, -3.2);
      pl.rotation.y = 0.08 * (k - 1);
      enableShadows(pl, true, true);
      warehouseGroup.add(pl);
    }

    // 4. Hero interactive props: Chair, Paint Bucket, Folding Table (+ split halves), Step-Ladder
    propChair = chairGlb; enableShadows(propChair, true, true); scene.add(propChair);
    propBucket = bucketGlb; enableShadows(propBucket, true, true); scene.add(propBucket);
    propTable = tableGlb; enableShadows(propTable, true, true); scene.add(propTable);
    splitTableL = tableGlb.clone(true); splitTableL.scale.set(0.52, 1.0, 1.0); splitTableL.visible = false; scene.add(splitTableL);
    splitTableR = tableGlb.clone(true); splitTableR.scale.set(0.52, 1.0, 1.0); splitTableR.visible = false; scene.add(splitTableR);
    propLadder = ladderGlb; enableShadows(propLadder, true, true); scene.add(propLadder);

    // 5. Standing/tipped green bottles around Act 1 crouch + hero thrown bottle
    propBottle = bottleGlb;
    for (const [bx, bz, tip] of [[-7.2, 0.85, 0], [-7.7, 1.15, 0], [-6.8, 1.35, 1.48], [-8.1, -0.75, 0], [-6.4, -0.55, 0]]) {
      const b = bottleGlb.clone(true);
      b.scale.setScalar(1.25);
      b.position.set(bx, tip > 0 ? 0.08 : 0.0, bz);
      if (tip > 0) b.rotation.z = tip;
      enableShadows(b, true, true);
      warehouseGroup.add(b);
      floorBottles.push(b);
    }
    heroBottle = bottleGlb.clone(true);
    heroBottle.visible = false;
    enableShadows(heroBottle, true, true);
    scene.add(heroBottle);

    // 6. Horned Shadow-Cat Oni Puppet (Act 4) & Gold-Jade Medallion (Act 5)
    propOni = oniGlb; propOni.scale.setScalar(1.12); propOni.visible = false;
    enableShadows(propOni, true, true);
    applyAnimeRimLight(propOni, { color: '#46ffc0', intensity: 0.42, power: 2.6 });
    scene.add(propOni);
    oniShadow = makeContactShadowDisc(); oniShadow.scale.setScalar(0.75); oniShadow.visible = false; scene.add(oniShadow);

    propMedallion = medallionGlb; propMedallion.visible = false;
    enableShadows(propMedallion, true, true);
    scene.add(propMedallion);

    // 7. Cluster of 5 Cycles-baked Steel 55-Gallon Oil Drums for Act 5 KO!
    propOilDrum = drumGlb;
    for (let i = 0; i < 5; i++) {
      const d = drumGlb.clone(true);
      enableShadows(d, true, true);
      scene.add(d);
      oilDrums.push(d);
    }

    // 8. Bind 19-pivot articulated Gary & Briggs rigs + zero-oval combat faces + Fresnel rims!
    garyScn.scale.setScalar(CHAR_SCALE); enableShadows(garyScn, true, true); scene.add(garyScn);
    briggsScn.scale.setScalar(CHAR_SCALE); enableShadows(briggsScn, true, true); scene.add(briggsScn);

    garyRig = bindV9ArticulatedRig(garyScn, { scale: CHAR_SCALE });
    briggsRig = bindV9ArticulatedRig(briggsScn, { scale: CHAR_SCALE });
    garyFace = attachActionFace(garyRig, 'gary');
    briggsFace = attachActionFace(briggsRig, 'briggs');

    applyAnimeRimLight(garyScn, { color: '#ffd898', intensity: 0.36, power: 2.8 });
    applyAnimeRimLight(briggsScn, { color: '#d87aff', intensity: 0.38, power: 2.8 });

    garyShadow = makeContactShadowDisc(); scene.add(garyShadow);
    briggsShadow = makeContactShadowDisc(); scene.add(briggsShadow);

    // Expose deterministic Puppeteer render & 36-frame Gate 2 Ultra QA hooks
    window.renderFramePng = (t) => { renderComposite(t); return outCanvas.toDataURL('image/png').split(',')[1]; };
    window.renderFrameJpg = (t, q = 0.92) => { renderComposite(t); return outCanvas.toDataURL('image/jpeg', q).split(',')[1]; };
    window.auditCameraSightline = (t) => auditSightlineAndRigs(t);
    window.auditCameraSweep = (n = 200) => {
      const issues = [];
      let clear = 0;
      for (let i = 0; i < n; i++) {
        const ts = (i / Math.max(1, n - 1)) * (fightData.duration - 0.05);
        const r = auditSightlineAndRigs(ts);
        if (r.clear) clear++;
        else issues.push(`t=${ts.toFixed(2)}s: ${r.reason}`);
      }
      return { total: n, clear, issues };
    };
    window.getGate2Picks = () => ({
      acts1_2: [
        ['01 Violet Leg Kick',       0.50],
        ['02 Wall Crash Crater',     2.98],
        ['03 3-Pt Crouch+Bottles',   4.20],
        ['04 Gary Glare CU',         7.50],
        ['05 Briggs Violet Aura',   10.20],
        ['06 Pitcher Bottle Throw', 14.55],
        ['07 Beam Slice Flash',     17.54],
        ['08 Solarized Shatter',    18.10],
        ['09 Lying Up-Kick Hit',    20.98],
      ],
      act3: [
        ['10 Pallet Violet Clash',  26.10],
        ['11 Low Sweep Launch',     28.10],
        ['12 Pillar Wall-Run',      31.05],
        ['13 Breakdance Chair Kick',35.12],
        ['14 Paint Splash+Throw',   35.85],
        ['15 Chair Punch Shatter',  37.22],
        ['16 Sand-Wave Blind Kick', 40.55],
        ['17 Briggs Dust-Squint',   42.50],
        ['18 Slow-Mo Head Vault',   46.20],
      ],
      act4: [
        ['19 Folding Table Split',  49.42],
        ['20 Ceiling Handstand',    54.05],
        ['21 Wing Chun CQC Smear',  57.80],
        ['22 Briggs Emerald Eyes',  62.25],
        ['23 Chest Palm Shockwave', 64.80],
        ['24 Wall Silhouette Hole', 67.10],
        ['25 Crimson Wire Eyes',    69.60],
        ['26 Dark Oni Emerald',     74.20],
        ['27 Superman Dive-Roll',   79.05],
      ],
      act5: [
        ['28 Sunset Oni Tumble',    82.65],
        ['29 Golden Dust Tornado',  84.00],
        ['30 Gary Speed-Line Roar', 85.60],
        ['31 Briggs Fist Zoom',     87.80],
        ['32 Mutual Cross-Punch',   88.95],
        ['33 Jacket Back Bulge',    90.05],
        ['34 Dragon Gut-Punch',     92.98],
        ['35 Medallion Shatter',    95.55],
        ['36 5-Barrel Oil-Drum KO', 99.65],
      ],
    });

    window.SCENE_READY = true;
  } catch (err) {
    console.error(err);
    window.SCENE_ERROR = String(err && err.stack ? err.stack : err);
  }
}

init();
